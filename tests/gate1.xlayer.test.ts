import { describe, expect, it } from "vitest";
import { getAddress } from "viem";
import {
  IllFormedNetlistError,
  OP_LATCH,
  OP_NAND,
  TAPEOUT_XLAYER,
  TapeOutXLayerAdapter,
  VERIFIED_XLAYER_CIRCUITS,
  XLAYER_CHAIN_ID,
  bitsToUint,
  encodeNetlist,
  evaluateBeat,
  loadCircuit,
  packBits,
  packBitsHex,
  uintToBits,
  unpackBits,
  unpackBitsHex,
  type Bit,
} from "../src/tapeout/index.js";
import {
  executeCircuitBackedTransition,
  expectedBoundedCounterStep,
  loadPrimaryAdder8Circuit,
} from "../src/models/boundedCounterTransition.js";

describe("Gate 0 / TAP-02 local netlist & bit-packing conformance", () => {
  it("packs and unpacks bits LSB-first with lenient padding matching EVM contracts", () => {
    const bits: Bit[] = [1, 0, 1, 1, 0, 0, 1, 0, 1]; // 0b01001101 = 0x4d, second byte 0x01
    const packed = packBits(bits);
    expect(Array.from(packed)).toEqual([0x4d, 0x01]);
    expect(unpackBits(packed, 9)).toEqual(bits);

    // Missing bytes read as 0; extra high bits and extra bytes ignored (TAP-02 §5)
    expect(unpackBits(new Uint8Array([]), 4)).toEqual([0, 0, 0, 0]);
    expect(unpackBits(new Uint8Array([0xff, 0xff]), 3)).toEqual([1, 1, 1]);
  });

  it("evaluates a forward-referencing LATCH toggle circuit (q' = q XOR en)", async () => {
    // Signal 0=0, 1=1, 2=en, 3=LATCH(d=7), 4=NAND(3,2), 5=NAND(3,4), 6=NAND(2,4), 7=NAND(5,6)
    const raw = encodeNetlist([
      { op: OP_LATCH, d: 7, nOut: 1, firstOut: 3 },
      { op: OP_NAND, a: 3, b: 2, nOut: 1, firstOut: 4 },
      { op: OP_NAND, a: 3, b: 4, nOut: 1, firstOut: 5 },
      { op: OP_NAND, a: 2, b: 4, nOut: 1, firstOut: 6 },
      { op: OP_NAND, a: 5, b: 6, nOut: 1, firstOut: 7 },
    ]);
    const circuit = await loadCircuit(raw, 1, 1);
    expect(circuit.nState).toBe(1);
    expect(circuit.nGates).toBe(5);

    let state: Bit[] = [0];
    const inputs: Bit[] = [1, 1, 0, 1];
    const observedStates: Bit[] = [];
    for (const en of inputs) {
      const res = evaluateBeat(circuit, state, [en]);
      state = res.newState;
      observedStates.push(state[0]!);
    }
    expect(observedStates).toEqual([1, 0, 0, 1]);
  });

  it("rejects ill-formed netlists per TAP-02 §3", async () => {
    // Unknown opcode
    await expect(
      loadCircuit(new Uint8Array([0xff]), 0, 1),
    ).rejects.toBeInstanceOf(IllFormedNetlistError);

    // Truncated NAND record
    await expect(
      loadCircuit(new Uint8Array([OP_NAND, 0x00, 0x00]), 2, 1),
    ).rejects.toBeInstanceOf(IllFormedNetlistError);

    // NAND forward reference (signal 4 not produced yet at firstOut=4)
    const forwardNand = encodeNetlist([
      { op: OP_NAND, a: 2, b: 4, nOut: 1, firstOut: 4 },
    ]);
    await expect(loadCircuit(forwardNand, 2, 1)).rejects.toThrow(
      /future signal/,
    );

    // nOut = 0
    const singleNand = encodeNetlist([
      { op: OP_NAND, a: 2, b: 3, nOut: 1, firstOut: 4 },
    ]);
    await expect(loadCircuit(singleNand, 2, 0)).rejects.toThrow(/no outputs/);
  });
});

describe("Gate 1 — Live TapeOut integration on X Layer mainnet (Chain 196)", () => {
  const adapter = new TapeOutXLayerAdapter();

  it("confirms X Layer chain ID 196, factory/beacon addresses, and enumerates live processors", async () => {
    const deployment = await adapter.inspectDeployment();

    expect(deployment.chainId).toBe(XLAYER_CHAIN_ID);
    expect(deployment.blockNumber).toBeGreaterThan(77_000_000n);
    expect(getAddress(deployment.processorFactory)).toBe(
      getAddress(TAPEOUT_XLAYER.processorFactory),
    );
    expect(getAddress(deployment.circuitBeacon)).toBe(
      getAddress(TAPEOUT_XLAYER.circuitBeacon),
    );
    expect(getAddress(deployment.circuitImplementation)).toBe(
      getAddress(TAPEOUT_XLAYER.expectedCircuitImplementation),
    );
    expect(deployment.cpuCount).toBeGreaterThanOrEqual(481);

    const sampled = await adapter.enumerateProcessors(
      [0, 1, 2, 41],
      deployment.blockNumber,
    );
    expect(sampled).toHaveLength(4);
    expect(getAddress(sampled[3]!.address)).toBe(
      getAddress(VERIFIED_XLAYER_CIRCUITS.adder8.processor),
    );
    expect(sampled[3]!.circuitCount).toBeGreaterThanOrEqual(14);
    expect(sampled[3]!.tapeoutFeeWei).toBeGreaterThan(0n);
  });

  it("verifies CPU[41] #6 (8-bit full adder) on X Layer matches local TAP-02 evaluator bit-for-bit", async () => {
    const adder8 = await loadPrimaryAdder8Circuit(adapter);

    expect(adder8.chainId).toBe(XLAYER_CHAIN_ID);
    expect(adder8.reencodedMatches).toBe(true);
    expect(adder8.info).toEqual({
      nIn: 17,
      nOut: 9,
      nState: 0,
      gateCount: 72,
    });

    const testCases: Array<[number, number, Bit]> = [
      [0, 0, 0],
      [3, 5, 0],
      [10, 25, 0],
      [255, 1, 0],
      [100, 50, 1],
      [255, 255, 1],
      [42, ~17 & 0xff, 1], // 42 - 17 = 25, carryOut = 1 (no underflow)
      [5, ~12 & 0xff, 1], // 5 - 12 -> wrap 249, carryOut = 0 (underflow)
    ];

    for (const [a, b, cin] of testCases) {
      const inputsHex = packBitsHex([
        ...uintToBits(a, 8),
        ...uintToBits(b, 8),
        cin,
      ]);
      const evalCheck = await adapter.verifyVector(
        adder8,
        inputsHex,
        "0x",
        "eval",
      );
      expect(evalCheck.matches).toBe(true);

      const outBits = unpackBitsHex(evalCheck.onChainOutputsHex, 9);
      const total = bitsToUint(outBits);
      expect(total).toBe(a + b + cin);
    }

    // Also verify step() agrees with eval() on the stateless circuit
    const sampleInput = packBitsHex([
      ...uintToBits(19, 8),
      ...uintToBits(23, 8),
      0,
    ]);
    const stepCheck = await adapter.verifyVector(
      adder8,
      sampleInput,
      "0x",
      "step",
    );
    expect(stepCheck.matches).toBe(true);
    expect(stepCheck.onChainNewStateHex).toBe("0x");
  });

  it("executes a multi-step circuit-backed state transition S(t+1) = F(S(t), E(t)) on X Layer", async () => {
    const adder8 = await loadPrimaryAdder8Circuit(adapter);

    const events = [
      { eventId: "evt-1-pickup", delta: 10 },
      { eventId: "evt-2-move-right", delta: 25 },
      { eventId: "evt-3-spend-ammo", delta: -12 },
      { eventId: "evt-4-overflow-clamp", delta: 240 },
      { eventId: "evt-5-drop-to-zero", delta: -255 },
      { eventId: "evt-6-underflow-clamp", delta: -7 },
    ];

    let current = 0;
    for (const event of events) {
      const proof = await executeCircuitBackedTransition(
        adapter,
        adder8,
        current,
        event,
      );
      const expected = expectedBoundedCounterStep(current, event.delta);

      expect(proof.outputsMatchBitForBit).toBe(true);
      expect(proof.onChainTransition.nextValue).toBe(expected.nextValue);
      expect(proof.onChainTransition.overflow).toBe(expected.overflow);
      expect(proof.onChainTransition.underflow).toBe(expected.underflow);
      expect(proof.localTransition).toEqual(proof.onChainTransition);

      current = proof.onChainTransition.nextValue;
    }

    expect(current).toBe(0);
  });

  it("verifies CPU[41] #9 (4-bit ALU) across AND/OR/XOR/ADD against live X Layer", async () => {
    const alu4 = await adapter.loadCircuitFromChain(
      VERIFIED_XLAYER_CIRCUITS.alu4.processor,
      VERIFIED_XLAYER_CIRCUITS.alu4.circuitId,
    );

    expect(alu4.reencodedMatches).toBe(true);
    expect(alu4.info).toEqual({
      nIn: 10,
      nOut: 5,
      nState: 0,
      gateCount: 137,
    });

    const cases: Array<{ a: number; b: number; op: number; expected: number }> = [
      { a: 5, b: 3, op: 0, expected: 5 & 3 },
      { a: 5, b: 3, op: 1, expected: 5 | 3 },
      { a: 5, b: 3, op: 2, expected: 5 ^ 3 },
      { a: 5, b: 3, op: 3, expected: 5 + 3 },
      { a: 15, b: 2, op: 3, expected: 17 },
    ];

    for (const c of cases) {
      const inputsHex = packBitsHex([
        ...uintToBits(c.a, 4),
        ...uintToBits(c.b, 4),
        ...uintToBits(c.op, 2),
      ]);
      const res = await adapter.verifyVector(alu4, inputsHex, "0x", "eval");
      expect(res.matches).toBe(true);
      const outBits = unpackBitsHex(res.onChainOutputsHex, 5);
      expect(bitsToUint(outBits)).toBe(c.expected);
    }
  });

  it("verifies CPU[2] #10 (stateful REF + LATCH circuit) via step() and confirms eval() reverts", async () => {
    const stateful = await adapter.loadCircuitFromChain(
      VERIFIED_XLAYER_CIRCUITS.statefulRefLatch.processor,
      VERIFIED_XLAYER_CIRCUITS.statefulRefLatch.circuitId,
    );

    expect(stateful.reencodedMatches).toBe(true);
    expect(stateful.info).toEqual({
      nIn: 0,
      nOut: 1,
      nState: 2,
      gateCount: 10,
    });
    expect(stateful.refClosure).toHaveLength(1);

    // Per TAP-02 §6, calling eval() on a circuit with nState > 0 must revert ("has latch: use step")
    await expect(
      adapter.evalOnChain(
        stateful.processor,
        stateful.circuitId,
        "0x",
        stateful.blockNumber,
      ),
    ).rejects.toThrow(/has latch: use step/i);

    let stateHex: `0x${string}` = "0x00";
    const observedOutputs: `0x${string}`[] = [];
    for (let beat = 0; beat < 5; beat++) {
      const check = await adapter.verifyVector(
        stateful,
        "0x",
        stateHex,
        "step",
      );
      expect(check.matches).toBe(true);
      expect(check.onChainNewStateHex).toBeDefined();
      observedOutputs.push(check.onChainOutputsHex);
      stateHex = check.onChainNewStateHex!;
    }
    expect(observedOutputs).toHaveLength(5);
  });
});
