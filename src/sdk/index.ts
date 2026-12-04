import {
  buildCapsuleFromReplay,
  capsuleIdToBytes32,
  computeCapsuleManifestHash,
  type BuildCapsuleOptions,
  type ReplayCapsuleV1,
} from "../capsule/index.js";
import {
  diffStates,
  GenericStateAdapter,
  normalizeAssertionRules,
  runReplay,
  type GenericEventPayload,
  type GenericRegisterState,
  type JsonObject,
  type NormalizedEvent,
  type ReplayOptions,
  type ReplayResult,
  type ScenarioAdapter,
  type StateAssertionRule,
  type StateDiffEntry,
  type StateMutation,
} from "../core/index.js";
import {
  LedgerCheckoutAdapter,
  type LedgerCheckoutState,
  type LedgerEventPayload,
} from "../demos/ledgerCheckout.js";
import {
  MultiplayerGameAdapter,
  type GameEventPayload,
  type MultiplayerGameState,
} from "../demos/multiplayerGame.js";

/**
 * Drop-in universal developer SDK for DSRN (`Capture → Package → Replay → Compare → Verify → Reuse`).
 *
 * Works with ANY stateful application in 5 lines of TypeScript:
 *
 * ```ts
 * const recorder = createCapsuleRecorder({
 *   domain: "billing-api",
 *   name: "Invoice debit reconciliation",
 *   initialState: { balance: 100, retries: 0 },
 *   assertions: [{ id: "no-overdraft", field: "balance", op: "gte", value: 0, description: "Balance stays >= 0" }],
 * });
 * recorder.record({ event_id: "tx-1", type: "invoice.charged", mutations: [{ field: "balance", delta: -40 }], observed: { balance: 20 } });
 * const { capsule, replay } = await recorder.finalize({ mode: "xlayer-live" });
 * ```
 */

export interface RecorderConfig {
  domain: string;
  name: string;
  description?: string;
  initialState: Record<string, number>;
  assertions?: StateAssertionRule[];
}

export interface RecordedStepInput {
  event_id?: string;
  type: string;
  mutations: StateMutation[];
  /** Actual runtime state observed from the application after applying this event */
  observed?: Record<string, number>;
  /** Optional simulated transport/delivery fault when reproducing message bugs */
  fault?: "none" | "duplicate" | "drop";
}

export interface FinalizeRecorderOptions extends ReplayOptions, BuildCapsuleOptions {}

export interface CapsuleRecorder {
  record(step: RecordedStepInput): CapsuleRecorder;
  getEvents(): NormalizedEvent<GenericEventPayload>[];
  finalize(options?: FinalizeRecorderOptions): Promise<{
    replay: ReplayResult<GenericRegisterState>;
    capsule: ReplayCapsuleV1<GenericRegisterState, GenericEventPayload>;
    capsuleIdBytes32: `0x${string}`;
  }>;
}

const MAX_U31 = 2_147_483_647;

export function createCapsuleRecorder(config: RecorderConfig): CapsuleRecorder {
  const cleanInitial: Record<string, number> = {};
  for (const [k, v] of Object.entries(config.initialState)) {
    const key = k.trim();
    if (!key) continue;
    cleanInitial[key] = Math.max(0, Math.min(MAX_U31, Math.trunc(Number(v) || 0)));
  }
  if (Object.keys(cleanInitial).length === 0) {
    throw new Error(
      "createCapsuleRecorder requires at least one numeric field in initialState.",
    );
  }

  const assertionRules = normalizeAssertionRules(config.assertions);
  const recordedEvents: NormalizedEvent<GenericEventPayload>[] = [];

  const recorder: CapsuleRecorder = {
    record(step: RecordedStepInput) {
      const seq = recordedEvents.length + 1;
      const cleanObserved: Record<string, number> = {};
      if (step.observed) {
        for (const [k, v] of Object.entries(step.observed)) {
          if (typeof v === "number" && Number.isFinite(v)) {
            cleanObserved[k] = Math.max(0, Math.min(MAX_U31, Math.trunc(v)));
          }
        }
      }
      recordedEvents.push({
        sequence: seq,
        event_id: step.event_id?.trim() || `evt-${seq}`,
        type: step.type.trim() || "state.updated",
        payload: {
          mutations: step.mutations.map((m) => ({
            field: m.field.trim(),
            delta: Math.max(-MAX_U31, Math.min(MAX_U31, Math.trunc(Number(m.delta) || 0))),
          })),
          fault:
            step.fault === "duplicate" || step.fault === "drop"
              ? step.fault
              : "none",
          ...(Object.keys(cleanObserved).length > 0
            ? { observed_values: cleanObserved }
            : {}),
        },
        provenance: "observed",
      });
      return recorder;
    },

    getEvents() {
      return structuredClone(recordedEvents);
    },

    async finalize(options: FinalizeRecorderOptions = {}) {
      if (recordedEvents.length === 0) {
        throw new Error(
          "Cannot finalize a Replay Capsule with zero recorded events.",
        );
      }

      const adapter = new GenericStateAdapter({
        domain: config.domain,
        name: config.name,
        description: config.description,
        assertionRules,
      });

      const replay = await runReplay(
        adapter,
        { values: { ...cleanInitial } },
        recordedEvents,
        options,
      );

      const capsule = buildCapsuleFromReplay<
        GenericRegisterState,
        GenericEventPayload
      >(replay, {
        capsuleId: options.capsuleId,
        parentCapsuleId: options.parentCapsuleId,
        createdAt: options.createdAt,
      });

      return {
        replay,
        capsule,
        capsuleIdBytes32: capsuleIdToBytes32(capsule.capsule_id),
      };
    },
  };

  return recorder;
}

/**
 * Resolve the matching ScenarioAdapter for any Replay Capsule v1 schema.
 * Restores user-defined assertion rules from `capsule.scenario.assertion_rules`.
 */
export function resolveAdapterForCapsule(
  capsule: ReplayCapsuleV1,
): ScenarioAdapter<JsonObject, JsonObject> {
  if (capsule.scenario.schema === "dsrn.ledger-checkout.v1") {
    return new LedgerCheckoutAdapter() as unknown as ScenarioAdapter<
      JsonObject,
      JsonObject
    >;
  }
  if (capsule.scenario.schema === "dsrn.custom-state.v1") {
    const assertionRules = normalizeAssertionRules(
      capsule.scenario.assertion_rules,
    );
    return new GenericStateAdapter({
      ...capsule.scenario,
      assertionRules,
    }) as unknown as ScenarioAdapter<JsonObject, JsonObject>;
  }
  return new MultiplayerGameAdapter() as unknown as ScenarioAdapter<
    JsonObject,
    JsonObject
  >;
}

/**
 * Produce clean/patched candidate events for a capsule by clearing recorded
 * transport faults and erroneous observed overrides — modeling a patched build
 * (`v1.1-fixed`) tested against the exact same production incident capsule.
 */
export function buildPatchedCandidateEvents(
  capsule: ReplayCapsuleV1,
): NormalizedEvent[] {
  const schema = capsule.scenario.schema;
  return capsule.events.map((evt) => {
    const payload = structuredClone(evt.payload);
    if (schema === "dsrn.game-state.v1") {
      (payload as GameEventPayload).duplicateDeliveryOnClientB = false;
    } else if (schema === "dsrn.ledger-checkout.v1") {
      (payload as LedgerEventPayload).duplicateDeliveryOnNodeB = false;
    } else if (schema === "dsrn.custom-state.v1") {
      const p = payload as GenericEventPayload;
      p.fault = "none";
      delete p.observed_values;
    }
    return {
      ...evt,
      payload,
    };
  });
}

export interface CrossEnvironmentStepDiff {
  sequence: number;
  eventId: string;
  eventType: string;
  envADiverged: boolean;
  envBDiverged: boolean;
  envABetweenBDiffs: StateDiffEntry[];
  envAFailedAssertions: number;
  envBFailedAssertions: number;
}

export interface CrossEnvironmentComparisonReport {
  originalCapsuleId: string;
  schema: string;
  envALabel: string;
  envBLabel: string;
  envAReplay: ReplayResult<JsonObject>;
  envBReplay: ReplayResult<JsonObject>;
  stepComparisons: CrossEnvironmentStepDiff[];
  finalCrossEnvDiffs: StateDiffEntry[];
  /** True when Environment B (candidate build) resolves all divergence and passes every assertion */
  regressionFixed: boolean;
  summary: string;
  /** Child Replay Capsule v1 linked to `originalCapsule.capsule_id` with `reproducibility.level = "cross-environment"` */
  childCapsule: ReplayCapsuleV1;
  childCapsuleIdBytes32: `0x${string}`;
}

/**
 * Level 3 Reproducibility (DSRN.md §9): Cross-Environment Comparison & Fix Regression.
 *
 * Replays the exact same ordered events from an existing Replay Capsule against:
 *   - Environment A: the original recorded build (with the captured bug)
 *   - Environment B: a candidate/patched build (default: faults/overrides resolved, or custom events)
 * both checked against the live X Layer TapeOut reference circuit, then packages a
 * linked child Replay Capsule (`parent_capsule_id = capsule.capsule_id`) so teams can
 * verify and anchor regression fixes on X Layer.
 */
export async function compareEnvironments(params: {
  capsule: ReplayCapsuleV1;
  envALabel?: string;
  envBLabel?: string;
  candidateEvents?: NormalizedEvent[];
  childCapsuleId?: string;
  replayOptions?: ReplayOptions;
}): Promise<CrossEnvironmentComparisonReport> {
  const { capsule } = params;
  const adapter = resolveAdapterForCapsule(capsule);
  const envALabel = params.envALabel?.trim() || "Environment A (Recorded Build)";
  const envBLabel = params.envBLabel?.trim() || "Environment B (Candidate Fix)";

  const envAReplay = await runReplay(
    adapter,
    capsule.initial_state,
    capsule.events,
    params.replayOptions,
  );

  const candidateEvents =
    params.candidateEvents ?? buildPatchedCandidateEvents(capsule);

  const envBReplay = await runReplay(
    adapter,
    capsule.initial_state,
    candidateEvents,
    params.replayOptions,
  );

  const stepComparisons: CrossEnvironmentStepDiff[] = envAReplay.snapshots.map(
    (snapA, idx) => {
      const snapB = envBReplay.snapshots[idx]!;
      return {
        sequence: snapA.sequence,
        eventId: snapA.event.event_id,
        eventType: snapA.event.type,
        envADiverged: snapA.diverged,
        envBDiverged: snapB.diverged,
        envABetweenBDiffs: diffStates(
          snapA.observedState,
          snapB.observedState,
        ),
        envAFailedAssertions: snapA.assertions.filter((a) => !a.passed).length,
        envBFailedAssertions: snapB.assertions.filter((a) => !a.passed).length,
      };
    },
  );

  const finalCrossEnvDiffs = diffStates(
    envAReplay.finalObservedState,
    envBReplay.finalObservedState,
  );

  const regressionFixed =
    !envBReplay.divergence.hasDivergence &&
    envBReplay.divergence.failedAssertions.length === 0;

  // Build linked child capsule with reproducibility level "cross-environment"
  const rawChild = buildCapsuleFromReplay(envBReplay, {
    capsuleId: params.childCapsuleId,
    parentCapsuleId: capsule.capsule_id,
  });

  const updatedChildWithoutHash = {
    ...rawChild,
    reproducibility: {
      ...rawChild.reproducibility,
      level: "cross-environment" as const,
      assumptions: [
        ...rawChild.reproducibility.assumptions,
        `Cross-environment regression verified against parent capsule ${capsule.capsule_id} (${envALabel} vs ${envBLabel})`,
      ],
    },
  };
  const manifest_hash = computeCapsuleManifestHash(updatedChildWithoutHash);
  const childCapsule: ReplayCapsuleV1 = {
    ...updatedChildWithoutHash,
    integrity: {
      ...updatedChildWithoutHash.integrity,
      manifest_hash,
    },
  };

  const summary = regressionFixed
    ? `${envBLabel} resolved the divergence from ${envALabel} (0 divergent steps, all assertions passed against TapeOut CPU[41] #6). Linked child capsule ready with parent_capsule_id=${capsule.capsule_id}.`
    : `${envBLabel} still diverged at event #${envBReplay.divergence.firstDivergentSequence} (${envBReplay.divergence.firstDivergentEventId}). Fix is incomplete.`;

  return {
    originalCapsuleId: capsule.capsule_id,
    schema: capsule.scenario.schema,
    envALabel,
    envBLabel,
    envAReplay,
    envBReplay,
    stepComparisons,
    finalCrossEnvDiffs,
    regressionFixed,
    summary,
    childCapsule,
    childCapsuleIdBytes32: capsuleIdToBytes32(childCapsule.capsule_id),
  };
}

export {
  withDsrnCapture,
  type DsrnCaptureContext,
  type DsrnCaptureResult,
  type DsrnCaptureWrapperOptions,
} from "./middleware.js";

export type {
  GameEventPayload,
  LedgerCheckoutState,
  LedgerEventPayload,
  MultiplayerGameState,
};
