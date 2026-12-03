import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  TapeOutXLayerAdapter,
  VERIFIED_XLAYER_CIRCUITS,
  bitsToUint,
  packBitsHex,
  uintToBits,
  unpackBitsHex,
  type Bit,
} from "../src/tapeout/index.js";
import {
  executeCircuitBackedTransition,
  expectedBoundedCounterStep,
  loadPrimaryAdder8Circuit,
} from "../src/models/boundedCounterTransition.js";

async function main() {
  const adapter = new TapeOutXLayerAdapter();
  const deployment = await adapter.inspectDeployment();
  const sampleProcessors = await adapter.enumerateProcessors(
    [0, 1, 2, 3, 39, 40, 41, 44],
    deployment.blockNumber,
  );

  // 1. Primary 8-bit adder circuit (CPU[41] #6) + bounded state transition sequence
  const adder8 = await loadPrimaryAdder8Circuit(adapter, deployment.blockNumber);

  const transitionEvents = [
    { eventId: "evt-1-spawn-pickup", delta: 10 },
    { eventId: "evt-2-collect-bundle", delta: 25 },
    { eventId: "evt-3-consume-items", delta: -12 },
    { eventId: "evt-4-large-grant-clamp", delta: 240 },
    { eventId: "evt-5-drop-underflow-clamp", delta: -255 },
    { eventId: "evt-6-underflow-below-zero", delta: -5 },
  ];

  let state = 0;
  const transitionProofs = [];
  for (const evt of transitionEvents) {
    const proof = await executeCircuitBackedTransition(
      adapter,
      adder8,
      state,
      evt,
    );
    const expected = expectedBoundedCounterStep(state, evt.delta);
    if (
      !proof.outputsMatchBitForBit ||
      proof.onChainTransition.nextValue !== expected.nextValue
    ) {
      throw new Error(`Mismatch on transition ${evt.eventId}`);
    }
    transitionProofs.push(proof);
    state = proof.onChainTransition.nextValue;
  }

  // 2. 4-bit ALU circuit (CPU[41] #9) across all 4 opcodes
  const alu4 = await adapter.loadCircuitFromChain(
    VERIFIED_XLAYER_CIRCUITS.alu4.processor,
    VERIFIED_XLAYER_CIRCUITS.alu4.circuitId,
    { blockNumber: deployment.blockNumber },
  );
  const aluVectors = [];
  for (const [opName, opCode] of [
    ["AND", 0],
    ["OR", 1],
    ["XOR", 2],
    ["ADD", 3],
  ] as const) {
    const bits: Bit[] = [
      ...uintToBits(5, 4),
      ...uintToBits(3, 4),
      ...uintToBits(opCode, 2),
    ];
    const inputsHex = packBitsHex(bits);
    const res = await adapter.verifyVector(alu4, inputsHex, "0x", "eval");
    if (!res.matches) {
      throw new Error(`ALU mismatch on ${opName}`);
    }
    const outBits = unpackBitsHex(res.onChainOutputsHex, 5);
    aluVectors.push({
      opName,
      a: 5,
      b: 3,
      result4: bitsToUint(outBits.slice(0, 4)),
      carryBit: outBits[4],
      ...res,
    });
  }

  // 3. Stateful REF + LATCH circuit (CPU[2] #10) via step() across 5 beats
  const stateful = await adapter.loadCircuitFromChain(
    VERIFIED_XLAYER_CIRCUITS.statefulRefLatch.processor,
    VERIFIED_XLAYER_CIRCUITS.statefulRefLatch.circuitId,
    { blockNumber: deployment.blockNumber },
  );
  let latchState: `0x${string}` = "0x00";
  const statefulBeats = [];
  for (let beat = 0; beat < 5; beat++) {
    const res = await adapter.verifyVector(stateful, "0x", latchState, "step");
    if (!res.matches || !res.onChainNewStateHex) {
      throw new Error(`Stateful REF+LATCH mismatch at beat ${beat}`);
    }
    statefulBeats.push({ beat, ...res });
    latchState = res.onChainNewStateHex;
  }

  const proofSnapshot = {
    generatedAt: new Date().toISOString(),
    gate: "Gate 1 — TapeOut proof of integration on X Layer",
    deployment: {
      ...deployment,
      blockNumber: deployment.blockNumber.toString(),
      transistorMintPriceWei: deployment.transistorMintPriceWei.toString(),
      transistorProtocolFeeWei: deployment.transistorProtocolFeeWei.toString(),
    },
    sampledProcessors: sampleProcessors.map((p) => ({
      ...p,
      nextId: p.nextId.toString(),
      tapeoutFeeWei: p.tapeoutFeeWei.toString(),
    })),
    circuits: {
      adder8: {
        processor: adder8.processor,
        circuitId: adder8.circuitId.toString(),
        info: adder8.info,
        netlistByteLength: (adder8.netlistHex.length - 2) / 2,
        reencodedMatches: adder8.reencodedMatches,
        transitionProofs,
      },
      alu4: {
        processor: alu4.processor,
        circuitId: alu4.circuitId.toString(),
        info: alu4.info,
        netlistByteLength: (alu4.netlistHex.length - 2) / 2,
        reencodedMatches: alu4.reencodedMatches,
        vectors: aluVectors,
      },
      statefulRefLatch: {
        processor: stateful.processor,
        circuitId: stateful.circuitId.toString(),
        info: stateful.info,
        netlistByteLength: (stateful.netlistHex.length - 2) / 2,
        reencodedMatches: stateful.reencodedMatches,
        refClosure: stateful.refClosure.map((r) => ({
          processor: r.processor,
          circuitId: r.circuitId.toString(),
          info: r.info,
        })),
        beats: statefulBeats,
      },
    },
  };

  const outPath = resolve("fixtures/gate1-xlayer-proof.json");
  writeFileSync(outPath, JSON.stringify(proofSnapshot, null, 2) + "\n", "utf8");

  console.log(`Wrote live Gate 1 X Layer proof snapshot to ${outPath}`);
  console.log(
    `Block=${deployment.blockNumber} | ChainId=${deployment.chainId} | Processors=${deployment.cpuCount}`,
  );
  console.log(
    `Adder8 transitions verified: ${transitionProofs.length}/${transitionProofs.length} | ALU4: ${aluVectors.length}/${aluVectors.length} | Stateful REF+LATCH beats: ${statefulBeats.length}/${statefulBeats.length}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
