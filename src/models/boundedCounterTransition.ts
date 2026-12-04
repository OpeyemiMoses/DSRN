import {
  VERIFIED_XLAYER_CIRCUITS,
  XLAYER_CHAIN_ID,
} from "../tapeout/constants.js";
import {
  bitsToUint,
  evaluatePackedStep,
  packBitsHex,
  uintToBits,
  unpackBitsHex,
  type Bit,
} from "../tapeout/tap02.js";
import type {
  LoadedOnChainCircuit,
  TapeOutXLayerAdapter,
} from "../tapeout/adapter.js";

/**
 * Smallest circuit-backed deterministic state transition for DSRN Gate 1:
 *   S(t+1) = F(S(t), E(t))
 *
 * Models a bounded 8-bit state register (0..255) — directly reusable for
 * player coordinates (x, y) and inventory item counts in Gate 2's multiplayer
 * game-state desynchronization demo.
 *
 * Backed by the real, live X Layer TapeOut 8-bit full adder with carry-in:
 *   Processor CPU[41]: 0xeab9f1fba310dbfd80cd2090679c80f155257f88
 *   Circuit #6:        nIn=17 (a[7:0], b[7:0], cin), nOut=9 (sum[7:0], cout)
 *
 * Encoding:
 *   - delta >= 0: a = current, b = delta, cin = 0
 *       -> overflow iff cout == 1
 *       -> saturating nextValue = overflow ? 255 : sum8
 *   - delta < 0:  two's-complement subtraction: a = current, b = (~abs(delta)) & 0xff, cin = 1
 *       -> noUnderflow iff cout == 1 (underflow iff cout == 0)
 *       -> saturating nextValue = underflow ? 0 : sum8
 */

export interface BoundedCounterEvent {
  eventId: string;
  delta: number; // integer in [-255, 255]
}

export interface EncodedAdderInput {
  a: number;
  b: number;
  cin: Bit;
  isSubtraction: boolean;
  inputsHex: `0x${string}`;
}

export interface DecodedAdderTransition {
  rawSum8: number;
  carryOut: Bit;
  overflow: boolean;
  underflow: boolean;
  clamped: boolean;
  nextValue: number;
}

export interface CircuitBackedTransitionProof {
  eventId: string;
  previousValue: number;
  delta: number;
  encodedInput: EncodedAdderInput;
  onChainOutputHex: `0x${string}`;
  localOutputHex: `0x${string}`;
  onChainTransition: DecodedAdderTransition;
  localTransition: DecodedAdderTransition;
  outputsMatchBitForBit: boolean;
  referenceModel: {
    kind: "tapeout-circuit";
    chainId: number;
    processor: `0x${string}`;
    circuitId: string;
    blockNumber: string;
    circuitImplementation: `0x${string}`;
  };
}

export function encodeBoundedDeltaForAdder8(
  currentValue: number,
  delta: number,
): EncodedAdderInput {
  if (!Number.isInteger(currentValue) || currentValue < 0 || currentValue > 255) {
    throw new RangeError(`currentValue must be an integer in [0, 255], got ${currentValue}`);
  }
  if (!Number.isInteger(delta) || delta < -255 || delta > 255) {
    throw new RangeError(`delta must be an integer in [-255, 255], got ${delta}`);
  }

  const isSubtraction = delta < 0;
  const a = currentValue;
  const b = isSubtraction ? (~Math.abs(delta)) & 0xff : delta;
  const cin: Bit = isSubtraction ? 1 : 0;

  const bits: Bit[] = [...uintToBits(a, 8), ...uintToBits(b, 8), cin];
  const inputsHex = packBitsHex(bits);

  return { a, b, cin, isSubtraction, inputsHex };
}

export function decodeAdder8TransitionOutput(
  outputHex: `0x${string}`,
  isSubtraction: boolean,
): DecodedAdderTransition {
  const outBits = unpackBitsHex(outputHex, 9);
  const rawSum8 = bitsToUint(outBits.slice(0, 8));
  const carryOut = outBits[8]!;

  if (isSubtraction) {
    const underflow = carryOut === 0;
    return {
      rawSum8,
      carryOut,
      overflow: false,
      underflow,
      clamped: underflow,
      nextValue: underflow ? 0 : rawSum8,
    };
  }

  const overflow = carryOut === 1;
  return {
    rawSum8,
    carryOut,
    overflow,
    underflow: false,
    clamped: overflow,
    nextValue: overflow ? 255 : rawSum8,
  };
}

/**
 * Pure TypeScript specification of the bounded transition rule for cross-checking.
 */
export function expectedBoundedCounterStep(
  currentValue: number,
  delta: number,
): { nextValue: number; overflow: boolean; underflow: boolean } {
  const unbounded = currentValue + delta;
  if (unbounded > 255) {
    return { nextValue: 255, overflow: true, underflow: false };
  }
  if (unbounded < 0) {
    return { nextValue: 0, overflow: false, underflow: true };
  }
  return { nextValue: unbounded, overflow: false, underflow: false };
}

/**
 * Execute one bounded state transition against BOTH the real X Layer TapeOut
 * 8-bit adder circuit (`eval`) and the local TAP-02 netlist evaluator, returning
 * a full bit-for-bit proof record.
 */
export async function executeCircuitBackedTransition(
  adapter: TapeOutXLayerAdapter,
  loadedAdder8: LoadedOnChainCircuit,
  currentValue: number,
  event: BoundedCounterEvent,
): Promise<CircuitBackedTransitionProof> {
  const encodedInput = encodeBoundedDeltaForAdder8(currentValue, event.delta);

  const [onChainOutputHex, localEval] = await Promise.all([
    adapter.evalOnChain(
      loadedAdder8.processor,
      loadedAdder8.circuitId,
      encodedInput.inputsHex,
      loadedAdder8.blockNumber,
    ),
    Promise.resolve(
      evaluatePackedStep(loadedAdder8.circuit, "0x", encodedInput.inputsHex),
    ),
  ]);

  const onChainTransition = decodeAdder8TransitionOutput(
    onChainOutputHex,
    encodedInput.isSubtraction,
  );
  const localTransition = decodeAdder8TransitionOutput(
    localEval.outputsHex,
    encodedInput.isSubtraction,
  );

  const outputsMatchBitForBit =
    onChainOutputHex.toLowerCase() === localEval.outputsHex.toLowerCase();

  return {
    eventId: event.eventId,
    previousValue: currentValue,
    delta: event.delta,
    encodedInput,
    onChainOutputHex,
    localOutputHex: localEval.outputsHex,
    onChainTransition,
    localTransition,
    outputsMatchBitForBit,
    referenceModel: {
      kind: "tapeout-circuit",
      chainId: XLAYER_CHAIN_ID,
      processor: loadedAdder8.processor,
      circuitId: loadedAdder8.circuitId.toString(),
      blockNumber: loadedAdder8.blockNumber.toString(),
      circuitImplementation: loadedAdder8.circuitImplementation,
    },
  };
}

export async function loadPrimaryAdder8Circuit(
  adapter: TapeOutXLayerAdapter,
  blockNumber?: bigint,
): Promise<LoadedOnChainCircuit> {
  return adapter.loadCircuitFromChain(
    VERIFIED_XLAYER_CIRCUITS.adder8.processor,
    VERIFIED_XLAYER_CIRCUITS.adder8.circuitId,
    { blockNumber },
  );
}

/**
 * DSRN 32-bit Ripple-Carry State Transition Circuit (`CPU[41] #16`, 288 NAND gates).
 * Taped out natively by DSRN on X Layer Mainnet (block #77621218) by composing
 * 4x REF to CPU[41] #6 with hardware ripple-carry propagation across all 4 bytes.
 * Supports real production integers up to 2,147,483,647 (e.g. $21.47M in cents).
 */
export const MAX_U31_VALUE = 2_147_483_647;

function uint32ToBitsLE(value: number): Bit[] {
  const u = value >>> 0;
  const bits: Bit[] = [];
  for (let i = 0; i < 32; i++) {
    bits.push(((u >>> i) & 1) as Bit);
  }
  return bits;
}

export function encodeBoundedDeltaForAdder32(
  currentValue: number,
  delta: number,
): EncodedAdderInput {
  if (
    !Number.isInteger(currentValue) ||
    currentValue < 0 ||
    currentValue > MAX_U31_VALUE
  ) {
    throw new RangeError(
      `currentValue must be an integer in [0, ${MAX_U31_VALUE}], got ${currentValue}`,
    );
  }
  if (
    !Number.isInteger(delta) ||
    delta < -MAX_U31_VALUE ||
    delta > MAX_U31_VALUE
  ) {
    throw new RangeError(
      `delta must be an integer in [-${MAX_U31_VALUE}, ${MAX_U31_VALUE}], got ${delta}`,
    );
  }

  const isSubtraction = delta < 0;
  const a = currentValue >>> 0;
  const b = isSubtraction ? (~(Math.abs(delta) >>> 0)) >>> 0 : delta >>> 0;
  const cin: Bit = isSubtraction ? 1 : 0;

  const bits: Bit[] = [...uint32ToBitsLE(a), ...uint32ToBitsLE(b), cin];
  const inputsHex = packBitsHex(bits);

  return { a, b, cin, isSubtraction, inputsHex };
}

export function decodeAdder32TransitionOutput(
  outputHex: `0x${string}`,
  isSubtraction: boolean,
): DecodedAdderTransition {
  const bits = unpackBitsHex(outputHex, 36);
  // Output layout from 4x REF(adder8): [s0..7, c1, s8..15, c2, s16..23, c3, s24..31, cout]
  const sumBits: Bit[] = [
    ...bits.slice(0, 8),
    ...bits.slice(9, 17),
    ...bits.slice(18, 26),
    ...bits.slice(27, 35),
  ];
  let sumBig = 0n;
  for (let i = 0; i < 32; i++) {
    if (sumBits[i] === 1) sumBig |= 1n << BigInt(i);
  }
  const rawSum = Number(sumBig);
  const carryOut = bits[35]!;

  if (isSubtraction) {
    const underflow = carryOut === 0;
    return {
      rawSum8: rawSum,
      carryOut,
      overflow: false,
      underflow,
      clamped: underflow,
      nextValue: underflow ? 0 : Math.min(MAX_U31_VALUE, rawSum),
    };
  }

  const overflow = carryOut === 1 || rawSum > MAX_U31_VALUE;
  return {
    rawSum8: rawSum,
    carryOut,
    overflow,
    underflow: false,
    clamped: overflow,
    nextValue: overflow ? MAX_U31_VALUE : rawSum,
  };
}

export function encodeObservedValueAsAdder32Output(
  observedValue: number,
  carryOut: Bit = 1,
): `0x${string}` {
  const clamped = Math.max(0, Math.min(MAX_U31_VALUE, Math.trunc(observedValue)));
  const bits = uint32ToBitsLE(clamped);
  const packed: Bit[] = [
    ...bits.slice(0, 8),
    0,
    ...bits.slice(8, 16),
    0,
    ...bits.slice(16, 24),
    0,
    ...bits.slice(24, 32),
    carryOut,
  ];
  return packBitsHex(packed);
}

export async function loadDsrnAdder32Circuit(
  adapter: TapeOutXLayerAdapter,
  blockNumber?: bigint,
): Promise<LoadedOnChainCircuit> {
  return adapter.loadCircuitFromChain(
    VERIFIED_XLAYER_CIRCUITS.adder32.processor,
    VERIFIED_XLAYER_CIRCUITS.adder32.circuitId,
    { blockNumber },
  );
}
