import {
  VERIFIED_XLAYER_CIRCUITS,
  XLAYER_CHAIN_ID,
} from "../tapeout/constants.js";
import {
  evaluateStateAssertionRules,
  normalizeAssertionRules,
  type StateAssertionRule,
} from "./assertions.js";
import type {
  AssertionResult,
  JsonObject,
  NormalizedEvent,
  ReferenceModelDescriptor,
  ReferenceStepContext,
  ReplayStepSnapshot,
  ScenarioAdapter,
  ScenarioDescriptor,
  TapeOutEvaluationTrace,
} from "./types.js";

/**
 * Universal domain-independent ScenarioAdapter (`dsrn.custom-state.v1`).
 *
 * Allows ANY developer or application — regardless of industry (API rate limiters,
 * IoT controllers, billing ledgers, games, workflows, vaults, queues) — to supply:
 *   1. Arbitrary bounded numeric state registers (`0..255`), e.g. { quota: 100, retries: 0 }
 *   2. Ordered events with declarative state mutations (`{ field, delta }[]`)
 *   3. Real observed behavior from their application runtime:
 *        - exact `observed_values` captured from app logs/telemetry at that step, OR
 *        - `fault: "duplicate" | "drop"` to reproduce packet retry / dropped message bugs
 *
 * Every expected register update executes through live X Layer TapeOut CPU[41] #6
 * (72-gate 8-bit full adder with carry-in), proving DSRN works for ANY deterministic
 * state machine — not just hardcoded demos.
 */

export interface StateMutation extends JsonObject {
  field: string;
  delta: number; // integer in [-255, 255]
}

export interface GenericEventPayload extends JsonObject {
  mutations: StateMutation[];
  /**
   * Optional actual values observed from the user's application at this step.
   * When provided, overrides the observed state for those keys so DSRN can
   * pinpoint real-world app divergence (wrong calculation, stale read, race, etc.).
   */
  observed_values?: Record<string, number>;
  /**
   * Optional fault injection shorthand:
   *  - "duplicate": observed app applies mutations twice (missing idempotency)
   *  - "drop": observed app drops/skips this event entirely
   */
  fault?: "none" | "duplicate" | "drop";
}

export interface GenericRegisterState extends JsonObject {
  values: Record<string, number>;
}

const MAX_U31 = 2_147_483_647;

function clampU31(value: number): number {
  if (value < 0) return 0;
  if (value > MAX_U31) return MAX_U31;
  return Math.trunc(value);
}

function applyMutationsLocal(
  values: Record<string, number>,
  mutations: readonly StateMutation[],
): Record<string, number> {
  const next = { ...values };
  for (const m of mutations) {
    const current = typeof next[m.field] === "number" ? next[m.field]! : 0;
    next[m.field] = clampU31(current + m.delta);
  }
  return next;
}

export class GenericStateAdapter
  implements ScenarioAdapter<GenericRegisterState, GenericEventPayload>
{
  readonly adapterName = "dsrn-universal-adapter";
  readonly adapterVersion = "0.1.0";
  readonly scenario: ScenarioDescriptor;
  readonly assertionRules: StateAssertionRule[];
  readonly redactedFields: string[];
  readonly unavailableFields: string[];

  readonly referenceModel: ReferenceModelDescriptor = {
    kind: "tapeout-circuit",
    chain_id: XLAYER_CHAIN_ID,
    processor: VERIFIED_XLAYER_CIRCUITS.adder32.processor,
    circuit_id: Number(VERIFIED_XLAYER_CIRCUITS.adder32.circuitId),
    model_version: "2",
  };

  constructor(
    descriptor?: Partial<ScenarioDescriptor> & {
      assertionRules?: StateAssertionRule[];
      redactedFields?: string[];
      unavailableFields?: string[];
    },
  ) {
    this.assertionRules = normalizeAssertionRules(descriptor?.assertionRules);
    this.redactedFields = descriptor?.redactedFields ?? [];
    this.unavailableFields = descriptor?.unavailableFields ?? [];
    this.scenario = {
      type: descriptor?.type?.trim() || "application-state",
      domain: descriptor?.domain?.trim() || "custom",
      schema: descriptor?.schema?.trim() || "dsrn.custom-state.v1",
      name: descriptor?.name?.trim() || "Custom Application Scenario",
      description:
        descriptor?.description?.trim() ||
        "User-defined deterministic 32-bit state scenario verified against DSRN's X Layer TapeOut circuit CPU[41] #16.",
      ...(this.assertionRules.length > 0
        ? { assertion_rules: this.assertionRules }
        : {}),
    };
  }

  cloneState(state: GenericRegisterState): GenericRegisterState {
    return {
      values: { ...state.values },
    };
  }

  applyObserved(
    state: GenericRegisterState,
    event: NormalizedEvent<GenericEventPayload>,
  ): GenericRegisterState {
    const mutations = Array.isArray(event.payload.mutations)
      ? event.payload.mutations
      : [];
    const fault = event.payload.fault ?? "none";

    let nextValues: Record<string, number>;
    if (fault === "drop") {
      nextValues = { ...state.values };
    } else if (fault === "duplicate") {
      nextValues = applyMutationsLocal(
        applyMutationsLocal(state.values, mutations),
        mutations,
      );
    } else {
      nextValues = applyMutationsLocal(state.values, mutations);
    }

    // Apply explicit observed runtime values captured from user's actual app/logs
    if (
      event.payload.observed_values &&
      typeof event.payload.observed_values === "object"
    ) {
      for (const [field, val] of Object.entries(event.payload.observed_values)) {
        if (typeof val === "number" && Number.isFinite(val)) {
          nextValues[field] = clampU31(val);
        }
      }
    }

    return { values: nextValues };
  }

  async applyReference(
    state: GenericRegisterState,
    event: NormalizedEvent<GenericEventPayload>,
    ctx: ReferenceStepContext,
  ): Promise<{
    nextState: GenericRegisterState;
    traces: TapeOutEvaluationTrace[];
  }> {
    const nextValues = { ...state.values };
    const traces: TapeOutEvaluationTrace[] = [];
    const mutations = Array.isArray(event.payload.mutations)
      ? event.payload.mutations
      : [];

    for (const m of mutations) {
      if (typeof m.delta !== "number" || m.delta === 0) continue;
      const current =
        typeof nextValues[m.field] === "number" ? nextValues[m.field]! : 0;
      const res = await ctx.evaluateAdder32(
        event.event_id,
        `values.${m.field}`,
        current,
        m.delta,
      );
      nextValues[m.field] = res.nextValue;
      traces.push(res.trace);
    }

    return {
      nextState: { values: nextValues },
      traces,
    };
  }

  evaluateAssertions(
    expectedState: GenericRegisterState,
    observedState: GenericRegisterState,
    event: NormalizedEvent<GenericEventPayload>,
  ): AssertionResult[] {
    const allFields = Array.from(
      new Set([
        ...Object.keys(expectedState.values),
        ...Object.keys(observedState.values),
      ]),
    ).sort();

    const mismatched = allFields.filter(
      (f) => expectedState.values[f] !== observedState.values[f],
    );

    const baseAssertion: AssertionResult = {
      id: "observed-matches-tapeout-reference",
      description:
        "Observed application state must match DSRN's 32-bit TapeOut CPU[41] #16 reference transition",
      passed: mismatched.length === 0,
      path: "values",
      message:
        mismatched.length === 0
          ? undefined
          : `Diverged on field(s) [${mismatched.join(", ")}] at event #${event.sequence} (${event.event_id})`,
    };

    const customResults = evaluateStateAssertionRules(
      this.assertionRules,
      expectedState,
      observedState,
      event.sequence,
      event.event_id,
    );

    return [baseAssertion, ...customResults];
  }

  explainDivergence(
    snapshot: ReplayStepSnapshot<GenericRegisterState>,
  ): string {
    const fields = snapshot.diffs
      .map(
        (d) =>
          `${d.path} (expected ${JSON.stringify(d.expected)}, observed ${JSON.stringify(d.observed)})`,
      )
      .join("; ");

    const fault = snapshot.event.payload.fault;
    const hasOverride =
      snapshot.event.payload.observed_values &&
      Object.keys(snapshot.event.payload.observed_values).length > 0;

    const hint = hasOverride
      ? " Cause: recorded application output diverged from the declared transition rule."
      : fault === "duplicate"
        ? " Cause: application processed this event twice without deduplication."
        : fault === "drop"
          ? " Cause: application dropped or skipped this event."
          : "";

    const failedCustom = snapshot.assertions
      .filter((a) => !a.passed && a.id !== "observed-matches-tapeout-reference")
      .map((a) => a.message || a.description)
      .join(" | ");

    const parts: string[] = [];
    if (fields) parts.push(`Differing fields: ${fields}.`);
    if (failedCustom) parts.push(`Failed invariants: ${failedCustom}.`);

    return `First divergence at event #${snapshot.sequence} (${snapshot.event.event_id}, "${snapshot.event.type}"). ${parts.join(" ")}${hint}`;
  }

  describeProvenance() {
    return {
      observed_fields: [
        "initial_state.values",
        "events[*].event_id",
        "events[*].type",
        "events[*].payload",
        "observed.values",
      ],
      reconstructed_fields: ["expected.values (TapeOut CPU[41] #16)"],
      ...(this.redactedFields.length > 0
        ? { redacted_fields: [...this.redactedFields] }
        : {}),
      ...(this.unavailableFields.length > 0
        ? { unavailable_fields: [...this.unavailableFields] }
        : {}),
      assumptions: [
        "State registers use bounded 32-bit unsigned saturating arithmetic (0..2,147,483,647) evaluated by DSRN's TapeOut X Layer CPU[41] #16 (288 NAND)",
        "Events execute sequentially without external I/O, unrecorded clocks, or hidden randomness",
      ],
      allConditionsCapturedForExactReplay: false,
    };
  }
}

/**
 * Reference Scenario: `withdrawal.rcap` ("The withdrawal failed")
 * Demonstrates how DSRN turns a 5-step stateful payment failure into an
 * executable Replay Capsule with explicit CAPTURED / RECONSTRUCTED / REDACTED / UNAVAILABLE provenance.
 * (One reference scenario only — DSRN is domain-independent across all stateful software.)
 */
export function createWithdrawalReferenceScenario(): {
  adapter: GenericStateAdapter;
  initialState: GenericRegisterState;
  events: NormalizedEvent<GenericEventPayload>[];
} {
  const assertionRules: StateAssertionRule[] = [
    {
      id: "second-withdrawal-accepted",
      field: "withdrawalsRejected",
      op: "eq",
      value: 0,
      description:
        "Valid withdrawal ($50 from $80 confirmed balance) must not be rejected",
    },
    {
      id: "non-negative-balance",
      field: "balance",
      op: "gte",
      value: 0,
      description: "Account balance must remain >= $0",
    },
  ];

  const adapter = new GenericStateAdapter({
    domain: "payments",
    name: "withdrawal.rcap — Second Withdrawal Rejection",
    description:
      "Reference scenario: starting at $0, a deposit (+$100), first withdrawal (-$30), reward (+$10), and reconciliation ($80 confirmed) succeed, then the second withdrawal (-$50) is wrongly rejected by the app while TapeOut CPU[41] #16 expects $30 accepted.",
    assertionRules,
    redactedFields: ["capture.customerId (removed during capture)"],
    unavailableFields: ["external.gatewayResponse (original fixture missing)"],
  });

  const initialState: GenericRegisterState = {
    values: {
      balance: 0,
      withdrawalsAccepted: 0,
      withdrawalsRejected: 0,
    },
  };

  const events: NormalizedEvent<GenericEventPayload>[] = [
    {
      sequence: 1,
      event_id: "evt-01-deposit",
      type: "account.deposit",
      payload: {
        mutations: [{ field: "balance", delta: 100 }],
        fault: "none",
      },
      provenance: "observed",
    },
    {
      sequence: 2,
      event_id: "evt-02-first-withdrawal",
      type: "account.withdrawal",
      payload: {
        mutations: [
          { field: "balance", delta: -30 },
          { field: "withdrawalsAccepted", delta: 1 },
        ],
        fault: "none",
      },
      provenance: "observed",
    },
    {
      sequence: 3,
      event_id: "evt-03-reward",
      type: "account.reward_distribution",
      payload: {
        mutations: [{ field: "balance", delta: 10 }],
        fault: "none",
      },
      provenance: "observed",
    },
    {
      sequence: 4,
      event_id: "evt-04-reconcile",
      type: "account.balance_reconciliation",
      payload: {
        mutations: [{ field: "balance", delta: 0 }],
        fault: "none",
      },
      provenance: "observed",
    },
    {
      sequence: 5,
      event_id: "evt-05-second-withdrawal",
      type: "account.withdrawal",
      payload: {
        mutations: [
          { field: "balance", delta: -50 },
          { field: "withdrawalsAccepted", delta: 1 },
        ],
        // Observed bug: app wrongly rejected the valid -$50 withdrawal, leaving balance=$80 and withdrawalsRejected=1
        observed_values: {
          balance: 80,
          withdrawalsAccepted: 1,
          withdrawalsRejected: 1,
        },
        fault: "none",
      },
      provenance: "observed",
    },
  ];

  return { adapter, initialState, events };
}

export interface CustomScenarioPreset {
  id: string;
  label: string;
  domain: string;
  name: string;
  description: string;
  initialState: GenericRegisterState;
  events: NormalizedEvent<GenericEventPayload>[];
}

export const UNIVERSAL_SCENARIO_PRESETS: CustomScenarioPreset[] = [
  {
    id: "rate-limiter",
    label: "API Rate Limiter",
    domain: "api-infrastructure",
    name: "API Token Bucket Quota Drift",
    description:
      "An API gateway tracks remaining request quota and burst penalties; an edge worker drops a refill tick during failover, rejecting valid traffic early.",
    initialState: { values: { quota: 60, requestsServed: 0, rejected: 0 } },
    events: [
      {
        sequence: 1,
        event_id: "req-1",
        type: "api.burst_consumed",
        payload: {
          mutations: [
            { field: "quota", delta: -25 },
            { field: "requestsServed", delta: 25 },
          ],
          fault: "none",
        },
        provenance: "observed",
      },
      {
        sequence: 2,
        event_id: "req-2",
        type: "bucket.refill_tick",
        payload: {
          mutations: [{ field: "quota", delta: 30 }],
          fault: "drop",
        },
        provenance: "observed",
      },
      {
        sequence: 3,
        event_id: "req-3",
        type: "api.burst_consumed",
        payload: {
          mutations: [
            { field: "quota", delta: -20 },
            { field: "requestsServed", delta: 20 },
          ],
          fault: "none",
        },
        provenance: "observed",
      },
    ],
  },
  {
    id: "iot-battery",
    label: "IoT Thermal & Battery",
    domain: "iot-embedded",
    name: "Drone Battery & Thermal Safety Drift",
    description:
      "Telemetry controller tracks battery percentage and motor temperature; a sensor rounding bug reports 14°C higher temperature than the deterministic thermal model.",
    initialState: { values: { batteryPct: 95, tempC: 34, warnings: 0 } },
    events: [
      {
        sequence: 1,
        event_id: "tick-1",
        type: "flight.takeoff",
        payload: {
          mutations: [
            { field: "batteryPct", delta: -12 },
            { field: "tempC", delta: 14 },
          ],
          fault: "none",
        },
        provenance: "observed",
      },
      {
        sequence: 2,
        event_id: "tick-2",
        type: "flight.high_wind_climb",
        payload: {
          mutations: [
            { field: "batteryPct", delta: -18 },
            { field: "tempC", delta: 16 },
          ],
          observed_values: { tempC: 78, warnings: 1 },
          fault: "none",
        },
        provenance: "observed",
      },
      {
        sequence: 3,
        event_id: "tick-3",
        type: "flight.hover_cool",
        payload: {
          mutations: [
            { field: "batteryPct", delta: -5 },
            { field: "tempC", delta: -8 },
          ],
          fault: "none",
        },
        provenance: "observed",
      },
    ],
  },
  {
    id: "defi-vault",
    label: "Protocol Vault Accounting",
    domain: "web3-protocol",
    name: "Vault Collateral & Share Accounting Bug",
    description:
      "An offchain vault indexer tracks user deposits, fees, and shares; an off-by-one fee calculation causes observed vault shares to diverge from the reference rule.",
    initialState: { values: { collateral: 100, shares: 100, feesAccrued: 0 } },
    events: [
      {
        sequence: 1,
        event_id: "op-1",
        type: "vault.deposit",
        payload: {
          mutations: [
            { field: "collateral", delta: 50 },
            { field: "shares", delta: 48 },
            { field: "feesAccrued", delta: 2 },
          ],
          fault: "none",
        },
        provenance: "observed",
      },
      {
        sequence: 2,
        event_id: "op-2",
        type: "vault.withdraw",
        payload: {
          mutations: [
            { field: "collateral", delta: -30 },
            { field: "shares", delta: -30 },
          ],
          observed_values: { shares: 112 },
          fault: "none",
        },
        provenance: "observed",
      },
    ],
  },
];
