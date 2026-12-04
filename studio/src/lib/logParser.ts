import type {
  GenericEventPayload,
  StateMutation,
} from "@dsrn/core/genericAdapter";
import type { StateAssertionRule } from "@dsrn/core/assertions";
import type { NormalizedEvent } from "@dsrn/core/types";

export interface ParsedAppTrace {
  domain: string;
  name: string;
  description: string;
  initialValues: Record<string, number>;
  events: NormalizedEvent<GenericEventPayload>[];
  assertionRules: StateAssertionRule[];
}

const MAX_U31 = 2_147_483_647;

function clampU8(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(MAX_U31, Math.trunc(n)));
}

function clampDelta(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(-MAX_U31, Math.min(MAX_U31, Math.trunc(n)));
}

function extractNumericRecord(obj: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return out;
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    if (typeof v === "number" && Number.isFinite(v)) {
      out[k.trim()] = clampU8(v);
    }
  }
  return out;
}

/**
 * Parse raw developer application logs into a DSRN custom scenario.
 *
 * Accepts ANY of these real-world shapes:
 * 1. Structured trace object:
 *    { domain?, name?, initialState / initialValues: { balance: 100 }, events: [...], assertions?: [...] }
 * 2. Raw JSON array of log entries (or newline-delimited NDJSON):
 *    [
 *      { event: "init", state: { balance: 100 } },
 *      { id: "tx-1", type: "debit", field: "balance", delta: -25, observed: { balance: 50 } }
 *    ]
 * 3. State-snapshot log array where each entry has `expected` / `observed` or `delta` / `mutations`.
 */
export function parseRawAppLogTrace(rawText: string): ParsedAppTrace {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error("Paste a JSON trace or newline-delimited event log first.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    // Try NDJSON (one JSON object per line, e.g. stdout / structured server logs)
    const lines = trimmed
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      throw new Error("Could not parse JSON or NDJSON log lines.");
    }
    try {
      parsed = lines.map((line) => JSON.parse(line));
    } catch (err) {
      throw new Error(
        `Invalid JSON / NDJSON log format: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  let domain = "app-trace";
  let name = "Imported Application Trace";
  let description = "Captured from raw application log trace.";
  let initialValues: Record<string, number> = {};
  let rawEvents: unknown[] = [];
  let assertionRules: StateAssertionRule[] = [];

  if (Array.isArray(parsed)) {
    const arr = parsed as Record<string, unknown>[];
    if (arr.length === 0) {
      throw new Error("Log array is empty. Include at least one event entry.");
    }
    const first = arr[0] ?? {};
    const firstType = String(first.type ?? first.event ?? "").toLowerCase();
    if (
      firstType === "init" ||
      firstType === "initial" ||
      firstType === "start" ||
      (first.initialState && !first.delta && !first.mutations)
    ) {
      initialValues = extractNumericRecord(
        first.initialState ?? first.state ?? first.values ?? first,
      );
      rawEvents = arr.slice(1);
    } else {
      // Infer initial state from first entry's `before` or `initialState` or zeroed fields
      initialValues = extractNumericRecord(
        first.initialState ?? first.before ?? first.prevState,
      );
      rawEvents = arr;
    }
  } else if (parsed && typeof parsed === "object") {
    const obj = parsed as Record<string, unknown>;
    if (typeof obj.domain === "string" && obj.domain.trim()) {
      domain = obj.domain.trim();
    }
    if (typeof obj.name === "string" && obj.name.trim()) {
      name = obj.name.trim();
    }
    if (typeof obj.description === "string" && obj.description.trim()) {
      description = obj.description.trim();
    }
    initialValues = extractNumericRecord(
      obj.initialValues ?? obj.initialState ?? obj.initial_state ?? obj.state,
    );
    if (Array.isArray(obj.events)) {
      rawEvents = obj.events;
    } else if (Array.isArray(obj.logs)) {
      rawEvents = obj.logs;
    } else if (Array.isArray(obj.trace)) {
      rawEvents = obj.trace;
    }
    if (Array.isArray(obj.assertions)) {
      assertionRules = obj.assertions as StateAssertionRule[];
    } else if (Array.isArray(obj.assertionRules)) {
      assertionRules = obj.assertionRules as StateAssertionRule[];
    }
  } else {
    throw new Error("Trace root must be a JSON object or array of log entries.");
  }

  if (rawEvents.length === 0) {
    throw new Error(
      "No events found in trace. Provide an `events` array or at least one event entry after `init`.",
    );
  }

  const events: NormalizedEvent<GenericEventPayload>[] = rawEvents.map(
    (entry, idx) => {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
        throw new Error(`Event at index ${idx} must be a JSON object.`);
      }
      const e = entry as Record<string, unknown>;
      const payload =
        e.payload && typeof e.payload === "object" && !Array.isArray(e.payload)
          ? (e.payload as Record<string, unknown>)
          : e;

      const mutations: StateMutation[] = [];
      if (Array.isArray(payload.mutations)) {
        for (const m of payload.mutations) {
          if (m && typeof m === "object") {
            const mr = m as Record<string, unknown>;
            if (typeof mr.field === "string" && mr.field.trim()) {
              mutations.push({
                field: mr.field.trim(),
                delta: clampDelta(Number(mr.delta) || 0),
              });
            }
          }
        }
      } else if (typeof payload.field === "string" && payload.field.trim()) {
        mutations.push({
          field: payload.field.trim(),
          delta: clampDelta(Number(payload.delta ?? payload.amount) || 0),
        });
      } else if (
        payload.changes &&
        typeof payload.changes === "object" &&
        !Array.isArray(payload.changes)
      ) {
        for (const [k, v] of Object.entries(
          payload.changes as Record<string, unknown>,
        )) {
          if (typeof v === "number" && Number.isFinite(v)) {
            mutations.push({ field: k.trim(), delta: clampDelta(v) });
          }
        }
      }

      // Ensure any mutated field exists in initialValues (default 0 if omitted)
      for (const m of mutations) {
        if (!(m.field in initialValues)) {
          initialValues[m.field] = 0;
        }
      }

      const observed_values = extractNumericRecord(
        payload.observed_values ??
          payload.observed ??
          e.observed ??
          e.actualState ??
          e.actual,
      );

      for (const k of Object.keys(observed_values)) {
        if (!(k in initialValues)) {
          initialValues[k] = 0;
        }
      }

      const rawFault = String(payload.fault ?? e.fault ?? "none").toLowerCase();
      const fault: "none" | "duplicate" | "drop" =
        rawFault === "duplicate" || rawFault === "drop" ? rawFault : "none";

      return {
        sequence: idx + 1,
        event_id: String(e.event_id ?? e.id ?? `evt-${idx + 1}`).trim(),
        type: String(e.type ?? e.event ?? e.action ?? "state.updated").trim(),
        payload: {
          mutations,
          fault,
          ...(Object.keys(observed_values).length > 0
            ? { observed_values }
            : {}),
        },
        provenance: "observed",
      };
    },
  );

  if (Object.keys(initialValues).length === 0) {
    throw new Error(
      "Could not detect any numeric state fields (0–255). Include `initialState` or numeric `field`/`delta` entries.",
    );
  }

  return {
    domain,
    name,
    description,
    initialValues,
    events,
    assertionRules,
  };
}
