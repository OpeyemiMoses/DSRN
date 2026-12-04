import type { Address } from "viem";

export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonObject | JsonArray;
export interface JsonObject {
  [key: string]: JsonValue | undefined;
}
export type JsonArray = JsonValue[];

export type DataProvenance = "observed" | "reconstructed" | "assumed";

export type ReproducibilityLevel =
  | "exact"
  | "model-verified"
  | "cross-environment";

export interface ScenarioDescriptor {
  type: string;
  domain: string;
  schema: string;
  name?: string;
  description?: string;
  assertion_rules?: JsonObject[];
}

export interface NormalizedEvent<TPayload extends JsonObject = JsonObject> {
  sequence: number;
  event_id: string;
  type: string;
  payload: TPayload;
  provenance?: DataProvenance;
}

export interface StateDiffEntry {
  path: string;
  expected: JsonValue | undefined;
  observed: JsonValue | undefined;
}

export interface AssertionResult {
  id: string;
  description: string;
  passed: boolean;
  message?: string;
  path?: string;
}

export interface TapeOutEvaluationTrace {
  eventId: string;
  field: string;
  chainId: number;
  processor: Address;
  circuitId: string;
  blockNumber: string;
  inputsHex: `0x${string}`;
  onChainOutputHex?: `0x${string}`;
  localOutputHex: `0x${string}`;
  mode: "xlayer-live" | "local-tap02";
  verifiedBitForBit: boolean;
}

export interface ReproducibilityReport {
  level: ReproducibilityLevel;
  observed_fields: string[];
  reconstructed_fields: string[];
  redacted_fields?: string[];
  unavailable_fields?: string[];
  assumptions: string[];
}

export interface ReplayStepSnapshot<TState extends JsonObject = JsonObject> {
  sequence: number;
  event: NormalizedEvent;
  expectedState: TState;
  observedState: TState;
  diffs: StateDiffEntry[];
  assertions: AssertionResult[];
  diverged: boolean;
  tapeoutTraces: TapeOutEvaluationTrace[];
}

export interface DivergenceReport<TState extends JsonObject = JsonObject> {
  hasDivergence: boolean;
  firstDivergentSequence: number | null;
  firstDivergentEventId: string | null;
  firstDivergentEventType: string | null;
  explanation: string;
  expectedState: TState | null;
  observedState: TState | null;
  differingFields: StateDiffEntry[];
  failedAssertions: AssertionResult[];
  reproducibility: ReproducibilityReport;
}

export interface ReplayEnvironmentMetadata {
  adapter: string;
  adapter_version: string;
  runtime: string;
  runtime_version: string;
}

export interface ReferenceModelDescriptor {
  kind: "tapeout-circuit";
  chain_id: number;
  processor: Address;
  circuit_id: number;
  model_version: string;
  block_number?: string;
  circuit_implementation?: Address;
}

export interface ReplayResult<TState extends JsonObject = JsonObject> {
  scenario: ScenarioDescriptor;
  environment: ReplayEnvironmentMetadata;
  referenceModel: ReferenceModelDescriptor;
  initialState: TState;
  events: NormalizedEvent[];
  snapshots: ReplayStepSnapshot<TState>[];
  finalExpectedState: TState;
  finalObservedState: TState;
  divergence: DivergenceReport<TState>;
  tapeoutTraces: TapeOutEvaluationTrace[];
  executionMode: "xlayer-live" | "local-tap02";
}

export interface ReferenceStepContext {
  mode: "xlayer-live" | "local-tap02";
  evaluateAdder8: (
    eventId: string,
    field: string,
    currentValue: number,
    delta: number,
  ) => Promise<{
    nextValue: number;
    overflow: boolean;
    underflow: boolean;
    trace: TapeOutEvaluationTrace;
  }>;
  evaluateAdder32: (
    eventId: string,
    field: string,
    currentValue: number,
    delta: number,
  ) => Promise<{
    nextValue: number;
    overflow: boolean;
    underflow: boolean;
    trace: TapeOutEvaluationTrace;
  }>;
}

export interface ScenarioAdapter<
  TState extends JsonObject = JsonObject,
  TPayload extends JsonObject = JsonObject,
> {
  readonly adapterName: string;
  readonly adapterVersion: string;
  readonly scenario: ScenarioDescriptor;
  readonly referenceModel: ReferenceModelDescriptor;

  cloneState(state: TState): TState;

  applyObserved(
    state: TState,
    event: NormalizedEvent<TPayload>,
  ): TState;

  applyReference(
    state: TState,
    event: NormalizedEvent<TPayload>,
    ctx: ReferenceStepContext,
  ): Promise<{ nextState: TState; traces: TapeOutEvaluationTrace[] }>;

  evaluateAssertions(
    expectedState: TState,
    observedState: TState,
    event: NormalizedEvent<TPayload>,
  ): AssertionResult[];

  explainDivergence(snapshot: ReplayStepSnapshot<TState>): string;

  describeProvenance(): {
    observed_fields: string[];
    reconstructed_fields: string[];
    redacted_fields?: string[];
    unavailable_fields?: string[];
    assumptions: string[];
    allConditionsCapturedForExactReplay: boolean;
  };
}
