import { randomUUID } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import {
  diffStates,
  runReplay,
  type ReplayOptions,
} from "../core/index.js";
import type {
  JsonObject,
  ReplayResult,
  ScenarioAdapter,
} from "../core/types.js";
import { canonicalizeJson, hashCanonicalJson } from "./canonical.js";
import {
  CAPSULE_CANONICALIZATION,
  CAPSULE_FORMAT,
  CAPSULE_HASH_ALGORITHM,
  CAPSULE_VERSION,
  validateCapsuleSchema,
  type ReplayCapsuleV1,
} from "./schema.js";

export interface BuildCapsuleOptions {
  capsuleId?: string;
  parentCapsuleId?: string | null;
  createdAt?: string;
}

export interface CapsuleVerificationReport {
  valid: boolean;
  schemaValid: boolean;
  hashMatches: boolean;
  expectedHash: `0x${string}` | null;
  computedHash: `0x${string}` | null;
  errors: string[];
}

export interface CapsuleReplayVerificationReport<
  TState extends JsonObject = JsonObject,
> {
  integrity: CapsuleVerificationReport;
  deterministicMatch: boolean;
  expectedStateDiffs: ReturnType<typeof diffStates>;
  observedStateDiffs: ReturnType<typeof diffStates>;
  divergenceMatches: boolean;
  replayResult: ReplayResult<TState>;
}

/**
 * Strip `integrity.manifest_hash` from a capsule object so the remaining manifest
 * can be canonically hashed and independently verified.
 */
export function extractHashableManifest(
  capsule: Omit<ReplayCapsuleV1, "integrity"> & {
    integrity: Omit<ReplayCapsuleV1["integrity"], "manifest_hash"> & {
      manifest_hash?: `0x${string}`;
    };
  },
): Record<string, unknown> {
  const { integrity, ...rest } = capsule;
  return {
    ...rest,
    integrity: {
      hash_algorithm: integrity.hash_algorithm,
      canonicalization: integrity.canonicalization,
    },
  };
}

export function computeCapsuleManifestHash(
  capsule: Omit<ReplayCapsuleV1, "integrity"> & {
    integrity: Omit<ReplayCapsuleV1["integrity"], "manifest_hash"> & {
      manifest_hash?: `0x${string}`;
    };
  },
): `0x${string}` {
  return hashCanonicalJson(extractHashableManifest(capsule));
}

export function buildCapsuleFromReplay<
  TState extends JsonObject,
  TPayload extends JsonObject,
>(
  replay: ReplayResult<TState>,
  options: BuildCapsuleOptions = {},
): ReplayCapsuleV1<TState, TPayload> {
  const finalSnapshot = replay.snapshots[replay.snapshots.length - 1];
  const assertions = finalSnapshot ? finalSnapshot.assertions : [];

  const unsignedCapsule = {
    format: CAPSULE_FORMAT,
    version: CAPSULE_VERSION,
    capsule_id: options.capsuleId ?? randomUUID(),
    parent_capsule_id: options.parentCapsuleId ?? null,
    created_at: options.createdAt ?? new Date().toISOString(),
    scenario: replay.scenario,
    initial_state: replay.initialState,
    events: replay.events as ReplayCapsuleV1<TState, TPayload>["events"],
    environment: replay.environment,
    assertions,
    expected: replay.finalExpectedState,
    observed: replay.finalObservedState,
    divergence_summary: {
      has_divergence: replay.divergence.hasDivergence,
      first_divergent_sequence: replay.divergence.firstDivergentSequence,
      first_divergent_event_id: replay.divergence.firstDivergentEventId,
      first_divergent_event_type: replay.divergence.firstDivergentEventType,
      explanation: replay.divergence.explanation,
      differing_fields: replay.divergence.differingFields,
    },
    reference_model: replay.referenceModel,
    reproducibility: replay.divergence.reproducibility,
    integrity: {
      hash_algorithm: CAPSULE_HASH_ALGORITHM,
      canonicalization: CAPSULE_CANONICALIZATION,
    },
  };

  const manifest_hash = computeCapsuleManifestHash(unsignedCapsule);

  const capsule: ReplayCapsuleV1<TState, TPayload> = {
    ...unsignedCapsule,
    integrity: {
      hash_algorithm: CAPSULE_HASH_ALGORITHM,
      canonicalization: CAPSULE_CANONICALIZATION,
      manifest_hash,
    },
  };

  const validation = validateCapsuleSchema(capsule);
  if (!validation.valid) {
    throw new Error(
      `Generated capsule failed schema validation: ${validation.errors.join("; ")}`,
    );
  }

  return capsule;
}

export function verifyCapsule(input: unknown): CapsuleVerificationReport {
  const schemaResult = validateCapsuleSchema(input);
  if (!schemaResult.valid) {
    return {
      valid: false,
      schemaValid: false,
      hashMatches: false,
      expectedHash: null,
      computedHash: null,
      errors: schemaResult.errors,
    };
  }

  const capsule = schemaResult.capsule;
  const computedHash = computeCapsuleManifestHash(capsule);
  const expectedHash = capsule.integrity.manifest_hash;
  const hashMatches = computedHash.toLowerCase() === expectedHash.toLowerCase();

  return {
    valid: hashMatches,
    schemaValid: true,
    hashMatches,
    expectedHash,
    computedHash,
    errors: hashMatches
      ? []
      : [
          `Manifest hash mismatch: capsule declares ${expectedHash}, recomputed ${computedHash}`,
        ],
  };
}

export function exportCapsuleToJson(
  capsule: ReplayCapsuleV1,
  options: { pretty?: boolean } = {},
): string {
  const check = verifyCapsule(capsule);
  if (!check.valid) {
    throw new Error(`Refusing to export invalid capsule: ${check.errors.join("; ")}`);
  }
  return options.pretty
    ? JSON.stringify(capsule, null, 2) + "\n"
    : canonicalizeJson(capsule);
}

export function importCapsuleFromJson(jsonText: string): {
  capsule: ReplayCapsuleV1;
  verification: CapsuleVerificationReport;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch (err) {
    throw new Error(
      `Invalid capsule JSON: ${err instanceof Error ? err.message : String(err)}`,
    );
  }

  const verification = verifyCapsule(parsed);
  if (!verification.schemaValid) {
    throw new Error(
      `Capsule schema validation failed: ${verification.errors.join("; ")}`,
    );
  }
  if (!verification.hashMatches) {
    throw new Error(verification.errors[0] ?? "Capsule manifest hash mismatch");
  }

  return {
    capsule: parsed as ReplayCapsuleV1,
    verification,
  };
}

export function exportCapsuleToFile(
  capsule: ReplayCapsuleV1,
  filePath: string,
): void {
  const text = exportCapsuleToJson(capsule, { pretty: true });
  writeFileSync(filePath, text, "utf8");
}

export function importCapsuleFromFile(filePath: string): {
  capsule: ReplayCapsuleV1;
  verification: CapsuleVerificationReport;
} {
  const text = readFileSync(filePath, "utf8");
  return importCapsuleFromJson(text);
}

/**
 * Independently verify an imported capsule's integrity AND re-replay it through
 * the scenario adapter & TapeOut reference model to confirm identical deterministic results.
 */
export async function verifyAndReplayCapsule<
  TState extends JsonObject,
  TPayload extends JsonObject,
>(
  capsule: ReplayCapsuleV1<TState, TPayload>,
  adapter: ScenarioAdapter<TState, TPayload>,
  options: ReplayOptions = {},
): Promise<CapsuleReplayVerificationReport<TState>> {
  const integrity = verifyCapsule(capsule);
  const replayResult = await runReplay(
    adapter,
    capsule.initial_state,
    capsule.events,
    options,
  );

  const expectedStateDiffs = diffStates(
    capsule.expected,
    replayResult.finalExpectedState,
  );
  const observedStateDiffs = diffStates(
    capsule.observed,
    replayResult.finalObservedState,
  );

  const divergenceMatches =
    capsule.divergence_summary.has_divergence ===
      replayResult.divergence.hasDivergence &&
    capsule.divergence_summary.first_divergent_sequence ===
      replayResult.divergence.firstDivergentSequence &&
    capsule.divergence_summary.first_divergent_event_id ===
      replayResult.divergence.firstDivergentEventId &&
    diffStates(
      capsule.divergence_summary.differing_fields as unknown as JsonObject,
      replayResult.divergence.differingFields as unknown as JsonObject,
    ).length === 0;

  const deterministicMatch =
    integrity.valid &&
    expectedStateDiffs.length === 0 &&
    observedStateDiffs.length === 0 &&
    divergenceMatches;

  return {
    integrity,
    deterministicMatch,
    expectedStateDiffs,
    observedStateDiffs,
    divergenceMatches,
    replayResult,
  };
}
