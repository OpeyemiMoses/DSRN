import { createHash } from "node:crypto";

/**
 * Deterministic canonical JSON serialization (`dsrn-canonical-json-v1`):
 * - Object keys sorted recursively by UTF-16 code units (JCS / RFC 8785 order)
 * - Undefined object properties omitted (matching JSON.stringify)
 * - Compact output (zero extraneous whitespace)
 * - Non-finite numbers (NaN, +/-Infinity), functions, symbols, and bigints rejected
 * - Negative zero normalized to 0
 */
export function canonicalizeJson(value: unknown): string {
  if (value === null) {
    return "null";
  }

  const t = typeof value;
  if (t === "boolean") {
    return value ? "true" : "false";
  }

  if (t === "number") {
    const n = value as number;
    if (!Number.isFinite(n)) {
      throw new TypeError(`Cannot canonicalize non-finite number: ${n}`);
    }
    return Object.is(n, -0) ? "0" : JSON.stringify(n);
  }

  if (t === "string") {
    return JSON.stringify((value as string).normalize("NFC"));
  }

  if (Array.isArray(value)) {
    const items = value.map((item) => {
      if (item === undefined) {
        return "null";
      }
      return canonicalizeJson(item);
    });
    return `[${items.join(",")}]`;
  }

  if (t === "object") {
    const obj = value as Record<string, unknown>;
    const keys = Object.keys(obj)
      .filter((k) => obj[k] !== undefined)
      .sort();
    const entries = keys.map(
      (k) => `${JSON.stringify(k.normalize("NFC"))}:${canonicalizeJson(obj[k])}`,
    );
    return `{${entries.join(",")}}`;
  }

  throw new TypeError(`Unsupported value type in canonical JSON: ${t}`);
}

export function sha256Utf8Hex(input: string): `0x${string}` {
  const digest = createHash("sha256").update(input, "utf8").digest("hex");
  return `0x${digest}`;
}

export function hashCanonicalJson(value: unknown): `0x${string}` {
  return sha256Utf8Hex(canonicalizeJson(value));
}

const BYTES32_REGEX = /^0[xX][0-9a-fA-F]{64}$/;

/**
 * Derive a deterministic bytes32 registry key from a human-readable capsule_id
 * (such as a UUID). If the input is already a 32-byte hex string, normalizes it
 * to lowercase.
 */
export function capsuleIdToBytes32(capsuleId: string): `0x${string}` {
  const trimmed = capsuleId.trim();
  if (!trimmed) {
    throw new Error("capsule_id cannot be empty");
  }
  if (BYTES32_REGEX.test(trimmed)) {
    return trimmed.toLowerCase() as `0x${string}`;
  }
  return sha256Utf8Hex(trimmed);
}
