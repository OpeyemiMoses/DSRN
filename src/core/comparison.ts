import type {
  JsonObject,
  JsonValue,
  ReproducibilityLevel,
  ReproducibilityReport,
  StateDiffEntry,
} from "./types.js";

function isPlainObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Deterministic recursive diff between normalized expected and observed states.
 * Keys are visited in sorted lexicographical order so diff output is reproducible.
 */
export function diffStates(
  expected: JsonValue | undefined,
  observed: JsonValue | undefined,
  path = "",
): StateDiffEntry[] {
  if (Object.is(expected, observed)) {
    return [];
  }

  if (Array.isArray(expected) && Array.isArray(observed)) {
    const diffs: StateDiffEntry[] = [];
    const maxLen = Math.max(expected.length, observed.length);
    for (let i = 0; i < maxLen; i++) {
      const childPath = path ? `${path}[${i}]` : `[${i}]`;
      diffs.push(...diffStates(expected[i], observed[i], childPath));
    }
    return diffs;
  }

  if (isPlainObject(expected) && isPlainObject(observed)) {
    const keys = Array.from(
      new Set([...Object.keys(expected), ...Object.keys(observed)]),
    ).sort();
    const diffs: StateDiffEntry[] = [];
    for (const key of keys) {
      const childPath = path ? `${path}.${key}` : key;
      diffs.push(...diffStates(expected[key], observed[key], childPath));
    }
    return diffs;
  }

  return [
    {
      path: path || "$",
      expected,
      observed,
    },
  ];
}

/**
 * Classify reproducibility strictly per DSRN.md §3 and §9:
 * NEVER label a partial reconstruction or assumption-dependent run as "exact".
 */
export function classifyReproducibility(input: {
  observed_fields: string[];
  reconstructed_fields: string[];
  assumptions: string[];
  allConditionsCapturedForExactReplay: boolean;
  requestedLevel?: ReproducibilityLevel;
}): ReproducibilityReport {
  const hasReconstructed = input.reconstructed_fields.length > 0;
  const hasAssumptions = input.assumptions.length > 0;

  let level: ReproducibilityLevel;
  if (
    input.requestedLevel === "cross-environment"
  ) {
    level = "cross-environment";
  } else if (
    input.allConditionsCapturedForExactReplay &&
    !hasReconstructed &&
    !hasAssumptions
  ) {
    level = "exact";
  } else {
    level = "model-verified";
  }

  return {
    level,
    observed_fields: [...input.observed_fields],
    reconstructed_fields: [...input.reconstructed_fields],
    assumptions: [...input.assumptions],
  };
}
