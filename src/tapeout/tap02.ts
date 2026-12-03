/**
 * TAP-02 conforming TapeOut netlist decoder, encoder, validator, bit-packing,
 * and one-beat evaluator.
 *
 * Implements TAP-02 (Circuit Netlist Format and Evaluation Semantics, Draft):
 *  - §2 Signals & record encoding (NAND=0x00, LATCH=0x01, REF=0x02)
 *  - §3 Well-formedness validation
 *  - §4 State layout & one-beat evaluation
 *  - §5 LSB-first bit packing & lenient unpacking
 *  - §7 Safety bounds (max gates & max REF depth)
 */

export const OP_NAND = 0x00 as const;
export const OP_LATCH = 0x01 as const;
export const OP_REF = 0x02 as const;

export const MAX_SIGNALS = 1 << 24;
export const MAX_PINS = 1 << 16;
export const MAX_GATES = 0xffffffff;

export const DEFAULT_MAX_EVAL_GATES = 100_000;
export const DEFAULT_MAX_REF_DEPTH = 16;

export type Bit = 0 | 1;

export class IllFormedNetlistError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "IllFormedNetlistError";
  }
}

export interface NandElement {
  op: typeof OP_NAND;
  a: number;
  b: number;
  nOut: 1;
  firstOut: number;
}

export interface LatchElement {
  op: typeof OP_LATCH;
  d: number;
  nOut: 1;
  firstOut: number;
}

export interface RefElement {
  op: typeof OP_REF;
  cpu: `0x${string}`;
  circuitId: bigint;
  ins: number[];
  nOut: number;
  firstOut: number;
}

export type NetlistElement = NandElement | LatchElement | RefElement;

export interface Tap02Circuit {
  nIn: number;
  nOut: number;
  elements: NetlistElement[];
  nSignals: number;
  nState: number;
  nGates: number;
  stateBase: number[];
  subs: Map<string, Tap02Circuit>;
}

export type RefResolver = (
  cpu: `0x${string}`,
  circuitId: bigint,
  depth: number,
) => Promise<Tap02Circuit | null> | Tap02Circuit | null;

export interface LoadCircuitOptions {
  resolveRef?: RefResolver;
  maxGates?: number;
  maxRefDepth?: number;
  depth?: number;
}

export function refKey(cpu: `0x${string}`, circuitId: bigint): string {
  return `${cpu.toLowerCase()}:${circuitId.toString()}`;
}

export function hexToBytes(hex: `0x${string}`): Uint8Array {
  const clean = hex.startsWith("0x") ? hex.slice(2) : hex;
  if (clean.length % 2 !== 0) {
    throw new Error(`Odd-length hex string: ${hex.length}`);
  }
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

export function bytesToHex(bytes: Uint8Array): `0x${string}` {
  let out = "0x";
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i]!.toString(16).padStart(2, "0");
  }
  return out as `0x${string}`;
}

function readU24BE(data: Uint8Array, offset: number): number {
  return (data[offset]! << 16) | (data[offset + 1]! << 8) | data[offset + 2]!;
}

function readU64BE(data: Uint8Array, offset: number): bigint {
  let v = 0n;
  for (let i = 0; i < 8; i++) {
    v = (v << 8n) | BigInt(data[offset + i]!);
  }
  return v;
}

function writeU24BE(out: number[], value: number): void {
  out.push((value >>> 16) & 0xff, (value >>> 8) & 0xff, value & 0xff);
}

function writeU64BE(out: number[], value: bigint): void {
  for (let shift = 56n; shift >= 0n; shift -= 8n) {
    out.push(Number((value >> shift) & 0xffn));
  }
}

/**
 * Decode a raw TAP-02 netlist byte sequence (Specification §2).
 * Checks record bounds before reading every field (§7 requirement 2).
 */
export function decodeNetlist(
  data: Uint8Array,
  nIn: number,
): NetlistElement[] {
  let pos = 0;
  let nextSignal = 2 + nIn;
  const elements: NetlistElement[] = [];

  const ensureBytes = (count: number) => {
    if (pos + count > data.length) {
      throw new IllFormedNetlistError(
        `truncated record at byte ${pos} (needed ${count}, remaining ${data.length - pos})`,
      );
    }
  };

  while (pos < data.length) {
    ensureBytes(1);
    const op = data[pos++]!;

    if (op === OP_NAND) {
      ensureBytes(6);
      const a = readU24BE(data, pos);
      const b = readU24BE(data, pos + 3);
      pos += 6;
      elements.push({ op: OP_NAND, a, b, nOut: 1, firstOut: nextSignal });
      nextSignal += 1;
    } else if (op === OP_LATCH) {
      ensureBytes(3);
      const d = readU24BE(data, pos);
      pos += 3;
      elements.push({ op: OP_LATCH, d, nOut: 1, firstOut: nextSignal });
      nextSignal += 1;
    } else if (op === OP_REF) {
      ensureBytes(30);
      const cpu = bytesToHex(data.subarray(pos, pos + 20));
      pos += 20;
      const circuitId = readU64BE(data, pos);
      pos += 8;
      const nIns = data[pos++]!;
      const nOuts = data[pos++]!;
      ensureBytes(nIns * 3);
      const ins: number[] = new Array(nIns);
      for (let i = 0; i < nIns; i++) {
        ins[i] = readU24BE(data, pos);
        pos += 3;
      }
      elements.push({
        op: OP_REF,
        cpu,
        circuitId,
        ins,
        nOut: nOuts,
        firstOut: nextSignal,
      });
      nextSignal += nOuts;
    } else {
      throw new IllFormedNetlistError(
        `bad opcode 0x${op.toString(16).padStart(2, "0")} at byte ${pos - 1}`,
      );
    }
  }

  return elements;
}

/**
 * Re-encode decoded netlist elements back to exact TAP-02 wire bytes (§2).
 */
export function encodeNetlist(elements: NetlistElement[]): Uint8Array {
  const out: number[] = [];
  for (const el of elements) {
    out.push(el.op);
    if (el.op === OP_NAND) {
      writeU24BE(out, el.a);
      writeU24BE(out, el.b);
    } else if (el.op === OP_LATCH) {
      writeU24BE(out, el.d);
    } else {
      const cpuBytes = hexToBytes(el.cpu);
      if (cpuBytes.length !== 20) {
        throw new IllFormedNetlistError(`REF cpu must be 20 bytes, got ${cpuBytes.length}`);
      }
      for (let i = 0; i < 20; i++) out.push(cpuBytes[i]!);
      writeU64BE(out, el.circuitId);
      out.push(el.ins.length & 0xff, el.nOut & 0xff);
      for (const s of el.ins) {
        writeU24BE(out, s);
      }
    }
  }
  return Uint8Array.from(out);
}

/**
 * Decode and validate a netlist according to TAP-02 §3 and §7 bounds.
 */
export async function loadCircuit(
  data: Uint8Array,
  nIn: number,
  nOut: number,
  options: LoadCircuitOptions = {},
): Promise<Tap02Circuit> {
  const maxGates = options.maxGates ?? DEFAULT_MAX_EVAL_GATES;
  const maxRefDepth = options.maxRefDepth ?? DEFAULT_MAX_REF_DEPTH;
  const depth = options.depth ?? 0;

  if (depth > maxRefDepth) {
    throw new IllFormedNetlistError(`REF nesting depth exceeds limit (${maxRefDepth})`);
  }

  if (!Number.isInteger(nIn) || !Number.isInteger(nOut)) {
    throw new IllFormedNetlistError("nIn and nOut must be integers");
  }
  if (nOut === 0) {
    throw new IllFormedNetlistError("no outputs");
  }
  if (nIn < 0 || nIn > MAX_PINS || nOut < 1 || nOut > MAX_PINS) {
    throw new IllFormedNetlistError("too many pins");
  }

  const elements = decodeNetlist(data, nIn);
  let producedSignals = 0;
  for (const el of elements) {
    producedSignals += el.nOut;
  }

  const nSignals = 2 + nIn + producedSignals;
  if (nSignals > MAX_SIGNALS) {
    throw new IllFormedNetlistError("more than 2^24 signals");
  }
  if (producedSignals < nOut) {
    throw new IllFormedNetlistError("too few signals for outputs");
  }

  const subs = new Map<string, Tap02Circuit>();
  const stateBase: number[] = [];
  let nState = 0;
  let nGates = 0;

  for (const el of elements) {
    if (el.op === OP_NAND) {
      if (el.a >= el.firstOut || el.b >= el.firstOut) {
        throw new IllFormedNetlistError("NAND: future signal");
      }
      stateBase.push(nState);
      nGates += 1;
    } else if (el.op === OP_LATCH) {
      if (el.d >= nSignals) {
        throw new IllFormedNetlistError("LATCH d out of range");
      }
      stateBase.push(nState);
      nState += 1;
      nGates += 1;
    } else {
      for (const s of el.ins) {
        if (s >= el.firstOut) {
          throw new IllFormedNetlistError("REF: future signal");
        }
      }
      stateBase.push(nState);
      if (!options.resolveRef) {
        throw new IllFormedNetlistError("REF without a resolver");
      }
      const key = refKey(el.cpu, el.circuitId);
      let sub = subs.get(key);
      if (!sub) {
        const resolved = await options.resolveRef(el.cpu, el.circuitId, depth + 1);
        if (!resolved) {
          throw new IllFormedNetlistError("REF: target not a registered CPU or circuit missing");
        }
        sub = resolved;
        subs.set(key, sub);
      }
      if (sub.nIn !== el.ins.length || sub.nOut !== el.nOut) {
        throw new IllFormedNetlistError("REF: pin mismatch");
      }
      if (sub.nState > MAX_SIGNALS) {
        throw new IllFormedNetlistError("REF size");
      }
      nState += sub.nState;
      nGates += sub.nGates;
    }

    if (nState > MAX_SIGNALS || nGates > MAX_GATES) {
      throw new IllFormedNetlistError("size overflow");
    }
    if (nGates > maxGates) {
      throw new IllFormedNetlistError(`gate count (${nGates}) exceeds safety bound (${maxGates})`);
    }
  }

  return {
    nIn,
    nOut,
    elements,
    nSignals,
    nState,
    nGates,
    stateBase,
    subs,
  };
}

/**
 * Evaluate one beat of a well-formed TAP-02 circuit (Specification §4).
 */
export function evaluateBeat(
  circuit: Tap02Circuit,
  state: readonly Bit[],
  inputs: readonly Bit[],
): { newState: Bit[]; outputs: Bit[] } {
  if (state.length !== circuit.nState) {
    throw new Error(`Expected ${circuit.nState} state bits, got ${state.length}`);
  }
  if (inputs.length !== circuit.nIn) {
    throw new Error(`Expected ${circuit.nIn} input bits, got ${inputs.length}`);
  }

  const signals: Bit[] = new Array(circuit.nSignals);
  signals[0] = 0;
  signals[1] = 1;
  for (let i = 0; i < circuit.nIn; i++) {
    signals[2 + i] = inputs[i]!;
  }

  const newState: Bit[] = [...state];
  let sigIdx = 2 + circuit.nIn;

  for (let i = 0; i < circuit.elements.length; i++) {
    const el = circuit.elements[i]!;
    const base = circuit.stateBase[i]!;

    if (el.op === OP_NAND) {
      signals[sigIdx++] = (1 - (signals[el.a]! & signals[el.b]!)) as Bit;
    } else if (el.op === OP_LATCH) {
      signals[sigIdx++] = state[base]!;
    } else {
      const sub = circuit.subs.get(refKey(el.cpu, el.circuitId));
      if (!sub) {
        throw new Error(`Missing resolved REF subcircuit ${refKey(el.cpu, el.circuitId)}`);
      }
      const subState = state.slice(base, base + sub.nState);
      const subInputs: Bit[] = el.ins.map((s) => signals[s]!);
      const subResult = evaluateBeat(sub, subState, subInputs);
      for (let k = 0; k < sub.nState; k++) {
        newState[base + k] = subResult.newState[k]!;
      }
      for (let k = 0; k < sub.nOut; k++) {
        signals[sigIdx++] = subResult.outputs[k]!;
      }
    }
  }

  for (let i = 0; i < circuit.elements.length; i++) {
    const el = circuit.elements[i]!;
    if (el.op === OP_LATCH) {
      newState[circuit.stateBase[i]!] = signals[el.d]!;
    }
  }

  const outputs = signals.slice(circuit.nSignals - circuit.nOut);
  return { newState, outputs };
}

/**
 * Pack bits LSB-first into ceil(n / 8) bytes with zero-padded high bits (TAP-02 §5).
 */
export function packBits(bits: readonly Bit[]): Uint8Array {
  const out = new Uint8Array(Math.ceil(bits.length / 8));
  for (let i = 0; i < bits.length; i++) {
    if (bits[i]) {
      out[i >> 3]! |= 1 << (i & 7);
    }
  }
  return out;
}

/**
 * Unpack `count` bits LSB-first, leniently treating missing bytes as 0
 * and ignoring extra bytes/padding bits to match the deployed EVM evaluator (TAP-02 §5).
 */
export function unpackBits(data: Uint8Array, count: number): Bit[] {
  const bits: Bit[] = new Array(count);
  for (let i = 0; i < count; i++) {
    const byteIndex = i >> 3;
    bits[i] =
      byteIndex < data.length ? (((data[byteIndex]! >> (i & 7)) & 1) as Bit) : 0;
  }
  return bits;
}

export function packBitsHex(bits: readonly Bit[]): `0x${string}` {
  return bytesToHex(packBits(bits));
}

export function unpackBitsHex(hex: `0x${string}`, count: number): Bit[] {
  return unpackBits(hexToBytes(hex), count);
}

export function uintToBits(value: number, width: number): Bit[] {
  if (!Number.isInteger(value) || value < 0 || value >= 2 ** width) {
    throw new RangeError(`Value ${value} out of unsigned ${width}-bit range`);
  }
  const bits: Bit[] = new Array(width);
  for (let i = 0; i < width; i++) {
    bits[i] = ((value >>> i) & 1) as Bit;
  }
  return bits;
}

export function bitsToUint(bits: readonly Bit[]): number {
  let value = 0;
  for (let i = 0; i < bits.length; i++) {
    if (bits[i]) {
      value += 2 ** i;
    }
  }
  return value;
}

/**
 * Convenience wrapper for evaluating packed hex inputs & state locally.
 */
export function evaluatePackedStep(
  circuit: Tap02Circuit,
  stateHex: `0x${string}`,
  inputsHex: `0x${string}`,
): { newStateHex: `0x${string}`; outputsHex: `0x${string}` } {
  const stateBits = unpackBitsHex(stateHex, circuit.nState);
  const inputBits = unpackBitsHex(inputsHex, circuit.nIn);
  const { newState, outputs } = evaluateBeat(circuit, stateBits, inputBits);
  return {
    newStateHex: packBitsHex(newState),
    outputsHex: packBitsHex(outputs),
  };
}
