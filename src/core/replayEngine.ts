import {
  TapeOutXLayerAdapter,
  type LoadedOnChainCircuit,
} from "../tapeout/adapter.js";
import {
  decodeAdder32TransitionOutput,
  decodeAdder8TransitionOutput,
  encodeBoundedDeltaForAdder32,
  encodeBoundedDeltaForAdder8,
  loadDsrnAdder32Circuit,
  loadPrimaryAdder8Circuit,
} from "../models/boundedCounterTransition.js";
import { evaluatePackedStep } from "../tapeout/tap02.js";
import { classifyReproducibility, diffStates } from "./comparison.js";
import type {
  DivergenceReport,
  JsonObject,
  NormalizedEvent,
  ReferenceStepContext,
  ReplayResult,
  ReplayStepSnapshot,
  ScenarioAdapter,
  TapeOutEvaluationTrace,
} from "./types.js";

export interface ReplayOptions {
  /**
   * "xlayer-live": executes every TapeOut reference evaluation on live X Layer
   *                mainnet (`eth_call`) AND cross-checks against local TAP-02.
   * "local-tap02": evaluates using the exact netlist previously fetched from
   *                X Layer via the local TAP-02 simulator (useful for rapid
   *                offline regression runs after Gate 1 verification).
   */
  mode?: "xlayer-live" | "local-tap02";
  adapter?: TapeOutXLayerAdapter;
  loadedAdder8?: LoadedOnChainCircuit;
  loadedAdder32?: LoadedOnChainCircuit;
  blockNumber?: bigint;
}

export function validateEventSequence(events: readonly NormalizedEvent[]): void {
  const seenIds = new Set<string>();
  for (let i = 0; i < events.length; i++) {
    const evt = events[i]!;
    const expectedSeq = i + 1;
    if (evt.sequence !== expectedSeq) {
      throw new Error(
        `Non-monotonic event sequence at index ${i}: expected ${expectedSeq}, got ${evt.sequence}`,
      );
    }
    if (!evt.event_id || evt.event_id.trim() === "") {
      throw new Error(`Empty event_id at sequence ${evt.sequence}`);
    }
    if (seenIds.has(evt.event_id)) {
      throw new Error(`Duplicate event_id "${evt.event_id}" in scenario input`);
    }
    seenIds.add(evt.event_id);
  }
}

export async function runReplay<
  TState extends JsonObject,
  TPayload extends JsonObject,
>(
  scenarioAdapter: ScenarioAdapter<TState, TPayload>,
  initialState: TState,
  events: readonly NormalizedEvent<TPayload>[],
  options: ReplayOptions = {},
): Promise<ReplayResult<TState>> {
  validateEventSequence(events);

  const mode = options.mode ?? "xlayer-live";
  const xlayerAdapter = options.adapter ?? new TapeOutXLayerAdapter();
  const usesAdder32 = scenarioAdapter.referenceModel.circuit_id === 16;

  let loadedAdder8: LoadedOnChainCircuit | undefined = options.loadedAdder8;
  let loadedAdder32: LoadedOnChainCircuit | undefined = options.loadedAdder32;

  const ensureAdder8 = async (): Promise<LoadedOnChainCircuit> => {
    if (!loadedAdder8) {
      loadedAdder8 = await loadPrimaryAdder8Circuit(
        xlayerAdapter,
        options.blockNumber,
      );
    }
    return loadedAdder8;
  };

  const ensureAdder32 = async (): Promise<LoadedOnChainCircuit> => {
    if (!loadedAdder32) {
      loadedAdder32 = await loadDsrnAdder32Circuit(
        xlayerAdapter,
        options.blockNumber,
      );
    }
    return loadedAdder32;
  };

  const primaryLoaded = usesAdder32
    ? await ensureAdder32()
    : await ensureAdder8();

  const ctx: ReferenceStepContext = {
    mode,
    evaluateAdder8: async (eventId, field, currentValue, delta) => {
      const circuit8 = await ensureAdder8();
      const encoded = encodeBoundedDeltaForAdder8(currentValue, delta);
      const localEval = evaluatePackedStep(
        circuit8.circuit,
        "0x",
        encoded.inputsHex,
      );

      let onChainOutputHex: `0x${string}` | undefined;
      let verifiedBitForBit = false;

      if (mode === "xlayer-live") {
        onChainOutputHex = await xlayerAdapter.evalOnChain(
          circuit8.processor,
          circuit8.circuitId,
          encoded.inputsHex,
          circuit8.blockNumber,
        );
        verifiedBitForBit =
          onChainOutputHex.toLowerCase() ===
          localEval.outputsHex.toLowerCase();
        if (!verifiedBitForBit) {
          throw new Error(
            `TapeOut live/local mismatch on ${eventId}.${field}: onchain=${onChainOutputHex} local=${localEval.outputsHex}`,
          );
        }
      }

      const decoded = decodeAdder8TransitionOutput(
        onChainOutputHex ?? localEval.outputsHex,
        encoded.isSubtraction,
      );

      const trace: TapeOutEvaluationTrace = {
        eventId,
        field,
        chainId: circuit8.chainId,
        processor: circuit8.processor,
        circuitId: circuit8.circuitId.toString(),
        blockNumber: circuit8.blockNumber.toString(),
        inputsHex: encoded.inputsHex,
        onChainOutputHex,
        localOutputHex: localEval.outputsHex,
        mode,
        verifiedBitForBit: mode === "xlayer-live" ? verifiedBitForBit : true,
      };

      return {
        nextValue: decoded.nextValue,
        overflow: decoded.overflow,
        underflow: decoded.underflow,
        trace,
      };
    },
    evaluateAdder32: async (eventId, field, currentValue, delta) => {
      const circuit32 = await ensureAdder32();
      const encoded = encodeBoundedDeltaForAdder32(currentValue, delta);
      const localEval = evaluatePackedStep(
        circuit32.circuit,
        "0x",
        encoded.inputsHex,
      );

      let onChainOutputHex: `0x${string}` | undefined;
      let verifiedBitForBit = false;

      if (mode === "xlayer-live") {
        onChainOutputHex = await xlayerAdapter.evalOnChain(
          circuit32.processor,
          circuit32.circuitId,
          encoded.inputsHex,
          circuit32.blockNumber,
        );
        verifiedBitForBit =
          onChainOutputHex.toLowerCase() ===
          localEval.outputsHex.toLowerCase();
        if (!verifiedBitForBit) {
          throw new Error(
            `TapeOut 32-bit live/local mismatch on ${eventId}.${field}: onchain=${onChainOutputHex} local=${localEval.outputsHex}`,
          );
        }
      }

      const decoded = decodeAdder32TransitionOutput(
        onChainOutputHex ?? localEval.outputsHex,
        encoded.isSubtraction,
      );

      const trace: TapeOutEvaluationTrace = {
        eventId,
        field,
        chainId: circuit32.chainId,
        processor: circuit32.processor,
        circuitId: circuit32.circuitId.toString(),
        blockNumber: circuit32.blockNumber.toString(),
        inputsHex: encoded.inputsHex,
        onChainOutputHex,
        localOutputHex: localEval.outputsHex,
        mode,
        verifiedBitForBit: mode === "xlayer-live" ? verifiedBitForBit : true,
      };

      return {
        nextValue: decoded.nextValue,
        overflow: decoded.overflow,
        underflow: decoded.underflow,
        trace,
      };
    },
  };

  let expectedState = scenarioAdapter.cloneState(initialState);
  let observedState = scenarioAdapter.cloneState(initialState);

  const snapshots: ReplayStepSnapshot<TState>[] = [];
  const allTraces: TapeOutEvaluationTrace[] = [];
  let firstDivergentSnapshot: ReplayStepSnapshot<TState> | null = null;

  for (const event of events) {
    const refStep = await scenarioAdapter.applyReference(
      scenarioAdapter.cloneState(expectedState),
      event,
      ctx,
    );
    expectedState = refStep.nextState;
    observedState = scenarioAdapter.applyObserved(
      scenarioAdapter.cloneState(observedState),
      event,
    );

    const diffs = diffStates(expectedState, observedState);
    const assertions = scenarioAdapter.evaluateAssertions(
      expectedState,
      observedState,
      event,
    );
    const hasFailedAssertion = assertions.some((a) => !a.passed);
    const diverged = diffs.length > 0 || hasFailedAssertion;

    const snapshot: ReplayStepSnapshot<TState> = {
      sequence: event.sequence,
      event,
      expectedState: scenarioAdapter.cloneState(expectedState),
      observedState: scenarioAdapter.cloneState(observedState),
      diffs,
      assertions,
      diverged,
      tapeoutTraces: refStep.traces,
    };

    allTraces.push(...refStep.traces);
    snapshots.push(snapshot);

    if (diverged && !firstDivergentSnapshot) {
      firstDivergentSnapshot = snapshot;
    }
  }

  const provenance = scenarioAdapter.describeProvenance();
  const reproducibility = classifyReproducibility(provenance);

  const divergence: DivergenceReport<TState> = firstDivergentSnapshot
    ? {
        hasDivergence: true,
        firstDivergentSequence: firstDivergentSnapshot.sequence,
        firstDivergentEventId: firstDivergentSnapshot.event.event_id,
        firstDivergentEventType: firstDivergentSnapshot.event.type,
        explanation: scenarioAdapter.explainDivergence(firstDivergentSnapshot),
        expectedState: firstDivergentSnapshot.expectedState,
        observedState: firstDivergentSnapshot.observedState,
        differingFields: firstDivergentSnapshot.diffs,
        failedAssertions: firstDivergentSnapshot.assertions.filter(
          (a) => !a.passed,
        ),
        reproducibility,
      }
    : {
        hasDivergence: false,
        firstDivergentSequence: null,
        firstDivergentEventId: null,
        firstDivergentEventType: null,
        explanation:
          "All events matched the TapeOut reference model and passed all assertions without divergence.",
        expectedState: null,
        observedState: null,
        differingFields: [],
        failedAssertions: [],
        reproducibility,
      };

  return {
    scenario: { ...scenarioAdapter.scenario },
    environment: {
      adapter: scenarioAdapter.adapterName,
      adapter_version: scenarioAdapter.adapterVersion,
      runtime: "node",
      runtime_version: process.version,
    },
    referenceModel: {
      ...scenarioAdapter.referenceModel,
      block_number: primaryLoaded.blockNumber.toString(),
      circuit_implementation: primaryLoaded.circuitImplementation,
    },
    initialState: scenarioAdapter.cloneState(initialState),
    events: events.map((e) => ({
      ...e,
      payload: structuredClone(e.payload),
    })),
    snapshots,
    finalExpectedState: expectedState,
    finalObservedState: observedState,
    divergence,
    tapeoutTraces: allTraces,
    executionMode: mode,
  };
}
