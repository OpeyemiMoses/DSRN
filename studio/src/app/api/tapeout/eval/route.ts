import { NextResponse } from "next/server";
import { VERIFIED_XLAYER_CIRCUITS, XLAYER_CHAIN_ID } from "@dsrn/tapeout/constants";
import {
  bitsToUint,
  evaluatePackedStep,
  packBitsHex,
  uintToBits,
  unpackBitsHex,
  type Bit,
} from "@dsrn/tapeout/tap02";
import {
  decodeAdder32TransitionOutput,
  encodeBoundedDeltaForAdder32,
} from "@dsrn/models/boundedCounterTransition";
import {
  getCachedAdder32Circuit,
  getCachedAdder8Circuit,
  getCachedAlu4Circuit,
  getCachedStatefulRefLatchCircuit,
  getXLayerAdapter,
} from "@/lib/server";

export const dynamic = "force-dynamic";

/**
 * Live interactive TapeOut Circuit Lab endpoint.
 * Executes real read-only `eval()` / `step()` calls on X Layer mainnet (Chain ID 196)
 * against any of our 3 verified circuits (CPU[41] #6 Adder8, CPU[41] #9 ALU4,
 * CPU[2] #10 Stateful REF+LATCH) and cross-checks bit-for-bit against local TAP-02.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      circuit: "adder32" | "adder8" | "alu4" | "statefulRefLatch";
      a?: number;
      b?: number;
      delta?: number;
      cin?: number;
      op?: number;
      stateHex?: `0x${string}`;
      verifyEvalRevert?: boolean;
    };

    const adapter = getXLayerAdapter();

    if (body.circuit === "adder32") {
      const a = Math.max(0, Math.min(2_147_483_647, Math.trunc(body.a ?? 149_900)));
      const delta = Math.max(
        -2_147_483_647,
        Math.min(2_147_483_647, Math.trunc(body.delta ?? -35_000)),
      );
      const loaded = await getCachedAdder32Circuit(adapter);
      const encoded = encodeBoundedDeltaForAdder32(a, delta);
      const onChainOutputHex = await adapter.evalOnChain(
        loaded.processor,
        loaded.circuitId,
        encoded.inputsHex,
        loaded.blockNumber,
      );
      const local = evaluatePackedStep(loaded.circuit, "0x", encoded.inputsHex);
      const decoded = decodeAdder32TransitionOutput(
        onChainOutputHex,
        encoded.isSubtraction,
      );

      return NextResponse.json({
        ok: true,
        circuit: "adder32",
        chainId: XLAYER_CHAIN_ID,
        processor: loaded.processor,
        circuitId: loaded.circuitId.toString(),
        gateCount: loaded.info.gateCount,
        blockNumber: loaded.blockNumber.toString(),
        tapeoutTxHash: VERIFIED_XLAYER_CIRCUITS.adder32.tapeoutTxHash,
        inputs: {
          a,
          delta,
          isSubtraction: encoded.isSubtraction,
          cin: encoded.cin,
          inputsHex: encoded.inputsHex,
        },
        outputs: {
          nextValue: decoded.nextValue,
          rawSum32: decoded.rawSum8,
          carryOut: decoded.carryOut,
          overflow: decoded.overflow,
          underflow: decoded.underflow,
          onChainOutputHex,
          localOutputHex: local.outputsHex,
          matchesBitForBit:
            onChainOutputHex.toLowerCase() === local.outputsHex.toLowerCase(),
        },
      });
    }

    if (body.circuit === "adder8") {
      const a = Math.max(0, Math.min(255, Math.trunc(body.a ?? 10)));
      const b = Math.max(0, Math.min(255, Math.trunc(body.b ?? 25)));
      const cin: Bit = body.cin ? 1 : 0;

      const loaded = await getCachedAdder8Circuit(adapter);
      const inputBits: Bit[] = [...uintToBits(a, 8), ...uintToBits(b, 8), cin];
      const inputsHex = packBitsHex(inputBits);

      const onChainOutputHex = await adapter.evalOnChain(
        loaded.processor,
        loaded.circuitId,
        inputsHex,
        loaded.blockNumber,
      );
      const local = evaluatePackedStep(loaded.circuit, "0x", inputsHex);
      const outputBits = unpackBitsHex(onChainOutputHex, 9);
      const sum8 = bitsToUint(outputBits.slice(0, 8));
      const carryOut = outputBits[8]!;

      return NextResponse.json({
        ok: true,
        circuit: "adder8",
        chainId: XLAYER_CHAIN_ID,
        processor: loaded.processor,
        circuitId: loaded.circuitId.toString(),
        gateCount: loaded.info.gateCount,
        blockNumber: loaded.blockNumber.toString(),
        inputs: { a, b, cin, inputBits, inputsHex },
        outputs: {
          sum8,
          carryOut,
          total: sum8 + carryOut * 256,
          outputBits,
          onChainOutputHex,
          localOutputHex: local.outputsHex,
          matchesBitForBit:
            onChainOutputHex.toLowerCase() === local.outputsHex.toLowerCase(),
        },
      });
    }

    if (body.circuit === "alu4") {
      const a = Math.max(0, Math.min(15, Math.trunc(body.a ?? 5)));
      const b = Math.max(0, Math.min(15, Math.trunc(body.b ?? 3)));
      const op = Math.max(0, Math.min(3, Math.trunc(body.op ?? 3)));

      const loaded = await getCachedAlu4Circuit(adapter);
      const inputBits: Bit[] = [
        ...uintToBits(a, 4),
        ...uintToBits(b, 4),
        ...uintToBits(op, 2),
      ];
      const inputsHex = packBitsHex(inputBits);
      const onChainOutputHex = await adapter.evalOnChain(
        loaded.processor,
        loaded.circuitId,
        inputsHex,
        loaded.blockNumber,
      );
      const local = evaluatePackedStep(loaded.circuit, "0x", inputsHex);
      const outputBits = unpackBitsHex(onChainOutputHex, 5);
      const opNames = ["AND", "OR", "XOR", "ADD"] as const;

      return NextResponse.json({
        ok: true,
        circuit: "alu4",
        chainId: XLAYER_CHAIN_ID,
        processor: loaded.processor,
        circuitId: loaded.circuitId.toString(),
        gateCount: loaded.info.gateCount,
        blockNumber: loaded.blockNumber.toString(),
        inputs: { a, b, op, opName: opNames[op], inputBits, inputsHex },
        outputs: {
          result4: bitsToUint(outputBits.slice(0, 4)),
          carryBit: outputBits[4]!,
          total: bitsToUint(outputBits),
          outputBits,
          onChainOutputHex,
          localOutputHex: local.outputsHex,
          matchesBitForBit:
            onChainOutputHex.toLowerCase() === local.outputsHex.toLowerCase(),
        },
      });
    }

    if (body.circuit === "statefulRefLatch") {
      const stateHex: `0x${string}` =
        body.stateHex && /^0x[0-9a-fA-F]*$/.test(body.stateHex)
          ? body.stateHex
          : "0x00";
      const loaded = await getCachedStatefulRefLatchCircuit(adapter);

      if (body.verifyEvalRevert) {
        let reverted = false;
        let revertReason = "";
        try {
          await adapter.evalOnChain(
            loaded.processor,
            loaded.circuitId,
            "0x",
            loaded.blockNumber,
          );
        } catch (err) {
          reverted = true;
          revertReason = err instanceof Error ? err.message : String(err);
        }
        return NextResponse.json({
          ok: true,
          circuit: "statefulRefLatch",
          chainId: XLAYER_CHAIN_ID,
          processor: loaded.processor,
          circuitId: loaded.circuitId.toString(),
          blockNumber: loaded.blockNumber.toString(),
          evalRevertCheck: {
            reverted,
            hasLatchMessage: revertReason.toLowerCase().includes("has latch"),
            reason: revertReason.slice(0, 260),
          },
        });
      }
      const onChain = await adapter.stepOnChain(
        loaded.processor,
        loaded.circuitId,
        stateHex,
        "0x",
        loaded.blockNumber,
      );
      const local = evaluatePackedStep(loaded.circuit, stateHex, "0x");

      return NextResponse.json({
        ok: true,
        circuit: "statefulRefLatch",
        chainId: XLAYER_CHAIN_ID,
        processor: loaded.processor,
        circuitId: loaded.circuitId.toString(),
        gateCount: loaded.info.gateCount,
        nState: loaded.info.nState,
        blockNumber: loaded.blockNumber.toString(),
        refTarget: loaded.refClosure[0]
          ? `${loaded.refClosure[0].processor} #${loaded.refClosure[0].circuitId.toString()}`
          : null,
        inputs: {
          stateHex,
          stateBits: unpackBitsHex(stateHex, loaded.info.nState),
        },
        outputs: {
          onChainNewStateHex: onChain.newStateHex,
          localNewStateHex: local.newStateHex,
          newStateBits: unpackBitsHex(onChain.newStateHex, loaded.info.nState),
          onChainOutputHex: onChain.outputsHex,
          localOutputHex: local.outputsHex,
          outputBits: unpackBitsHex(onChain.outputsHex, loaded.info.nOut),
          matchesBitForBit:
            onChain.newStateHex.toLowerCase() ===
              local.newStateHex.toLowerCase() &&
            onChain.outputsHex.toLowerCase() === local.outputsHex.toLowerCase(),
        },
      });
    }

    return NextResponse.json(
      { ok: false, error: `Unknown circuit "${String(body.circuit)}"` },
      { status: 400 },
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 },
    );
  }
}
