import type { Address } from "viem";
import type {
  AssertionResult,
  JsonObject,
  NormalizedEvent,
  ReferenceModelDescriptor,
  ReplayEnvironmentMetadata,
  ReproducibilityReport,
  ScenarioDescriptor,
  StateDiffEntry,
} from "../core/types.js";

export const CAPSULE_FORMAT = "dsrn.replay-capsule" as const;
export const CAPSULE_VERSION = "1.0.0" as const;
export const CAPSULE_HASH_ALGORITHM = "sha256" as const;
export const CAPSULE_CANONICALIZATION = "dsrn-canonical-json-v1" as const;

export interface CapsuleDivergenceSummary {
  has_divergence: boolean;
  first_divergent_sequence: number | null;
  first_divergent_event_id: string | null;
  first_divergent_event_type: string | null;
  explanation: string;
  differing_fields: StateDiffEntry[];
}

export interface CapsuleIntegrity {
  hash_algorithm: typeof CAPSULE_HASH_ALGORITHM;
  canonicalization: typeof CAPSULE_CANONICALIZATION;
  manifest_hash: `0x${string}`;
}

export interface ReplayCapsuleV1<
  TState extends JsonObject = JsonObject,
  TPayload extends JsonObject = JsonObject,
> {
  format: typeof CAPSULE_FORMAT;
  version: typeof CAPSULE_VERSION;
  capsule_id: string;
  parent_capsule_id: string | null;
  created_at: string;
  scenario: ScenarioDescriptor;
  initial_state: TState;
  events: NormalizedEvent<TPayload>[];
  environment: ReplayEnvironmentMetadata;
  assertions: AssertionResult[];
  expected: TState;
  observed: TState;
  divergence_summary: CapsuleDivergenceSummary;
  reference_model: ReferenceModelDescriptor;
  reproducibility: ReproducibilityReport;
  integrity: CapsuleIntegrity;
}

export type CapsuleValidationResult =
  | { valid: true; capsule: ReplayCapsuleV1 }
  | { valid: false; errors: string[] };

const ADDRESS_REGEX = /^0x[0-9a-fA-F]{40}$/;
const BYTES32_HEX_REGEX = /^0x[0-9a-f]{64}$/;
const REPRO_LEVELS = new Set(["exact", "model-verified", "cross-environment"]);

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function isNonEmptyString(v: unknown): v is string {
  return typeof v === "string" && v.trim().length > 0;
}

function isStringArray(v: unknown): v is string[] {
  return Array.isArray(v) && v.every((item) => typeof item === "string");
}

export function validateCapsuleSchema(input: unknown): CapsuleValidationResult {
  const errors: string[] = [];

  if (!isRecord(input)) {
    return { valid: false, errors: ["Capsule root must be a JSON object"] };
  }

  if (input.format !== CAPSULE_FORMAT) {
    errors.push(`format must be "${CAPSULE_FORMAT}"`);
  }
  if (input.version !== CAPSULE_VERSION) {
    errors.push(`version must be "${CAPSULE_VERSION}"`);
  }
  if (!isNonEmptyString(input.capsule_id)) {
    errors.push("capsule_id must be a non-empty string");
  }
  if (
    input.parent_capsule_id !== null &&
    input.parent_capsule_id !== undefined &&
    !isNonEmptyString(input.parent_capsule_id)
  ) {
    errors.push("parent_capsule_id must be null or a non-empty string");
  }
  if (
    !isNonEmptyString(input.created_at) ||
    Number.isNaN(Date.parse(input.created_at))
  ) {
    errors.push("created_at must be a valid ISO-8601 timestamp string");
  }

  // scenario
  if (!isRecord(input.scenario)) {
    errors.push("scenario must be an object");
  } else {
    if (!isNonEmptyString(input.scenario.type)) {
      errors.push("scenario.type must be a non-empty string");
    }
    if (!isNonEmptyString(input.scenario.domain)) {
      errors.push("scenario.domain must be a non-empty string");
    }
    if (!isNonEmptyString(input.scenario.schema)) {
      errors.push("scenario.schema must be a non-empty string");
    }
  }

  if (!isRecord(input.initial_state)) {
    errors.push("initial_state must be an object");
  }

  // events
  if (!Array.isArray(input.events)) {
    errors.push("events must be an array");
  } else {
    const seenIds = new Set<string>();
    input.events.forEach((evt, idx) => {
      if (!isRecord(evt)) {
        errors.push(`events[${idx}] must be an object`);
        return;
      }
      if (evt.sequence !== idx + 1) {
        errors.push(`events[${idx}].sequence must be ${idx + 1}`);
      }
      if (!isNonEmptyString(evt.event_id)) {
        errors.push(`events[${idx}].event_id must be a non-empty string`);
      } else if (seenIds.has(evt.event_id)) {
        errors.push(`events[${idx}].event_id "${evt.event_id}" is duplicated`);
      } else {
        seenIds.add(evt.event_id);
      }
      if (!isNonEmptyString(evt.type)) {
        errors.push(`events[${idx}].type must be a non-empty string`);
      }
      if (!isRecord(evt.payload)) {
        errors.push(`events[${idx}].payload must be an object`);
      }
    });
  }

  // environment
  if (!isRecord(input.environment)) {
    errors.push("environment must be an object");
  } else {
    for (const k of [
      "adapter",
      "adapter_version",
      "runtime",
      "runtime_version",
    ]) {
      if (!isNonEmptyString(input.environment[k])) {
        errors.push(`environment.${k} must be a non-empty string`);
      }
    }
  }

  if (!Array.isArray(input.assertions)) {
    errors.push("assertions must be an array");
  }
  if (!isRecord(input.expected)) {
    errors.push("expected must be an object");
  }
  if (!isRecord(input.observed)) {
    errors.push("observed must be an object");
  }

  // reference_model
  if (!isRecord(input.reference_model)) {
    errors.push("reference_model must be an object");
  } else {
    if (input.reference_model.kind !== "tapeout-circuit") {
      errors.push('reference_model.kind must be "tapeout-circuit"');
    }
    if (
      typeof input.reference_model.chain_id !== "number" ||
      !Number.isInteger(input.reference_model.chain_id) ||
      input.reference_model.chain_id <= 0
    ) {
      errors.push("reference_model.chain_id must be a positive integer");
    }
    if (
      typeof input.reference_model.processor !== "string" ||
      !ADDRESS_REGEX.test(input.reference_model.processor)
    ) {
      errors.push("reference_model.processor must be a valid EVM address");
    }
    if (
      typeof input.reference_model.circuit_id !== "number" ||
      !Number.isInteger(input.reference_model.circuit_id) ||
      input.reference_model.circuit_id <= 0
    ) {
      errors.push("reference_model.circuit_id must be a positive integer");
    }
    if (!isNonEmptyString(input.reference_model.model_version)) {
      errors.push("reference_model.model_version must be a non-empty string");
    }
  }

  // reproducibility
  if (!isRecord(input.reproducibility)) {
    errors.push("reproducibility must be an object");
  } else {
    const level = input.reproducibility.level;
    if (typeof level !== "string" || !REPRO_LEVELS.has(level)) {
      errors.push(
        'reproducibility.level must be "exact", "model-verified", or "cross-environment"',
      );
    }
    if (!isStringArray(input.reproducibility.observed_fields)) {
      errors.push("reproducibility.observed_fields must be a string array");
    }
    if (!isStringArray(input.reproducibility.reconstructed_fields)) {
      errors.push(
        "reproducibility.reconstructed_fields must be a string array",
      );
    }
    if (!isStringArray(input.reproducibility.assumptions)) {
      errors.push("reproducibility.assumptions must be a string array");
    }
    if (
      input.reproducibility.redacted_fields !== undefined &&
      !isStringArray(input.reproducibility.redacted_fields)
    ) {
      errors.push("reproducibility.redacted_fields must be a string array");
    }
    if (
      input.reproducibility.unavailable_fields !== undefined &&
      !isStringArray(input.reproducibility.unavailable_fields)
    ) {
      errors.push("reproducibility.unavailable_fields must be a string array");
    }

    // DSRN.md §3 & §9 rule: never label partial reconstruction or redacted/missing inputs as exact replay
    if (
      level === "exact" &&
      ((Array.isArray(input.reproducibility.reconstructed_fields) &&
        input.reproducibility.reconstructed_fields.length > 0) ||
        (Array.isArray(input.reproducibility.redacted_fields) &&
          input.reproducibility.redacted_fields.length > 0) ||
        (Array.isArray(input.reproducibility.unavailable_fields) &&
          input.reproducibility.unavailable_fields.length > 0) ||
        (Array.isArray(input.reproducibility.assumptions) &&
          input.reproducibility.assumptions.length > 0))
    ) {
      errors.push(
        'reproducibility.level cannot be "exact" when reconstructed_fields, redacted_fields, unavailable_fields, or assumptions are non-empty',
      );
    }
  }

  // integrity
  if (!isRecord(input.integrity)) {
    errors.push("integrity must be an object");
  } else {
    if (input.integrity.hash_algorithm !== CAPSULE_HASH_ALGORITHM) {
      errors.push(`integrity.hash_algorithm must be "${CAPSULE_HASH_ALGORITHM}"`);
    }
    if (input.integrity.canonicalization !== CAPSULE_CANONICALIZATION) {
      errors.push(
        `integrity.canonicalization must be "${CAPSULE_CANONICALIZATION}"`,
      );
    }
    if (
      typeof input.integrity.manifest_hash !== "string" ||
      !BYTES32_HEX_REGEX.test(input.integrity.manifest_hash)
    ) {
      errors.push(
        "integrity.manifest_hash must be a lowercase 0x-prefixed 32-byte hex digest",
      );
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    capsule: {
      ...(input as unknown as ReplayCapsuleV1),
      reference_model: {
        ...(input.reference_model as unknown as ReferenceModelDescriptor),
        processor: (input.reference_model as Record<string, unknown>)
          .processor as Address,
      },
    },
  };
}
