const SENSITIVE_KEY_PATTERN =
  /(customer[_-]?id|user[_-]?id|email|phone|ssn|secret|password|passwd|api[_-]?key|access[_-]?token|auth[_-]?token|token|authorization|private[_-]?key|card[_-]?number|cvv|iban)/i;

export interface RedactionSummary<T = unknown> {
  sanitized: T;
  redactedPaths: string[];
}

/**
 * Recursively scan any raw capture payload / log object, replace values for
 * PII / secret keys with `"[REDACTED]"`, and return the exact dotted paths
 * that were stripped so Replay Capsule provenance records `REDACTED` honestly.
 */
export function redactSensitiveData<T>(input: T, prefix = ""): RedactionSummary<T> {
  const redactedPaths: string[] = [];

  const walk = (node: unknown, path: string): unknown => {
    if (Array.isArray(node)) {
      return node.map((item, idx) => walk(item, `${path}[${idx}]`));
    }
    if (node !== null && typeof node === "object") {
      const out: Record<string, unknown> = {};
      for (const [key, val] of Object.entries(node as Record<string, unknown>)) {
        const nextPath = path ? `${path}.${key}` : key;
        if (SENSITIVE_KEY_PATTERN.test(key)) {
          redactedPaths.push(nextPath);
          out[key] = "[REDACTED]";
        } else {
          out[key] = walk(val, nextPath);
        }
      }
      return out;
    }
    return node;
  };

  const sanitized = walk(input, prefix) as T;
  return {
    sanitized,
    redactedPaths: Array.from(new Set(redactedPaths)).sort(),
  };
}
