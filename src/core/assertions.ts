import type { AssertionResult, JsonObject, JsonValue } from "./types.js";

export type AssertionOperator = "gte" | "lte" | "gt" | "lt" | "eq" | "neq";

export interface StateAssertionRule extends JsonObject {
  id: string;
  description: string;
  /** Field name (e.g. "tokens") or dot-path (e.g. "values.tokens", "clients.clientB.score") */
  field: string;
  op: AssertionOperator;
  value: number;
  /** Which state view to check (defaults to "observed") */
  target?: "observed" | "expected";
}

const OP_LABELS: Record<AssertionOperator, string> = {
  gte: ">=",
  lte: "<=",
  gt: ">",
  lt: "<",
  eq: "==",
  neq: "!=",
};

/**
 * Resolve a numeric value from a state object using either a full dot-path
 * ("values.tokens", "nodes.nodeB.balance") or shorthand register name ("tokens" -> state.values.tokens).
 */
export function resolveNumericField(
  state: JsonObject,
  fieldPath: string,
): { path: string; value: number | undefined } {
  const trimmed = fieldPath.trim();
  if (!trimmed) return { path: trimmed, value: undefined };

  const tryPath = (parts: string[]): number | undefined => {
    let cursor: JsonValue | undefined = state;
    for (const part of parts) {
      if (
        typeof cursor !== "object" ||
        cursor === null ||
        Array.isArray(cursor)
      ) {
        return undefined;
      }
      cursor = (cursor as JsonObject)[part];
    }
    return typeof cursor === "number" && Number.isFinite(cursor)
      ? cursor
      : undefined;
  };

  const directParts = trimmed.split(".");
  const directVal = tryPath(directParts);
  if (directVal !== undefined) {
    return { path: trimmed, value: directVal };
  }

  // Shorthand support for GenericRegisterState (`values.<field>`)
  if (!trimmed.startsWith("values.")) {
    const nestedVal = tryPath(["values", ...directParts]);
    if (nestedVal !== undefined) {
      return { path: `values.${trimmed}`, value: nestedVal };
    }
  }

  return { path: trimmed, value: undefined };
}

export function evaluateRuleOp(
  actual: number,
  op: AssertionOperator,
  expected: number,
): boolean {
  switch (op) {
    case "gte":
      return actual >= expected;
    case "lte":
      return actual <= expected;
    case "gt":
      return actual > expected;
    case "lt":
      return actual < expected;
    case "eq":
      return actual === expected;
    case "neq":
      return actual !== expected;
  }
}

export function evaluateStateAssertionRules(
  rules: readonly StateAssertionRule[],
  expectedState: JsonObject,
  observedState: JsonObject,
  eventSeq: number,
  eventId: string,
): AssertionResult[] {
  return rules.map((rule) => {
    const target = rule.target === "expected" ? "expected" : "observed";
    const source = target === "expected" ? expectedState : observedState;
    const { path, value } = resolveNumericField(source, rule.field);
    const opSymbol = OP_LABELS[rule.op] ?? rule.op;

    if (value === undefined) {
      return {
        id: rule.id,
        description:
          rule.description || `${target}.${path} ${opSymbol} ${rule.value}`,
        passed: false,
        path,
        message: `Field "${rule.field}" not found in ${target} state at event #${eventSeq} (${eventId})`,
      };
    }

    const passed = evaluateRuleOp(value, rule.op, rule.value);
    return {
      id: rule.id,
      description:
        rule.description || `${target}.${path} ${opSymbol} ${rule.value}`,
      passed,
      path,
      message: passed
        ? undefined
        : `Assertion failed at event #${eventSeq} (${eventId}): ${target}.${path} was ${value}, expected ${opSymbol} ${rule.value}`,
    };
  });
}

export function normalizeAssertionRules(
  raw: unknown,
): StateAssertionRule[] {
  if (!Array.isArray(raw)) return [];
  const validOps = new Set<AssertionOperator>([
    "gte",
    "lte",
    "gt",
    "lt",
    "eq",
    "neq",
  ]);
  const out: StateAssertionRule[] = [];
  raw.forEach((item, idx) => {
    if (!item || typeof item !== "object") return;
    const r = item as Record<string, unknown>;
    const field = typeof r.field === "string" ? r.field.trim() : "";
    const op = typeof r.op === "string" ? (r.op as AssertionOperator) : "gte";
    const value = Number(r.value);
    if (!field || !validOps.has(op) || !Number.isFinite(value)) return;
    const id =
      typeof r.id === "string" && r.id.trim()
        ? r.id.trim()
        : `invariant-${idx + 1}`;
    const target = r.target === "expected" ? "expected" : "observed";
    const description =
      typeof r.description === "string" && r.description.trim()
        ? r.description.trim()
        : `${field} ${OP_LABELS[op]} ${value}`;
    out.push({ id, description, field, op, value, target });
  });
  return out;
}
