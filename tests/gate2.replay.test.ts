import { describe, expect, it } from "vitest";
import {
  classifyReproducibility,
  diffStates,
  runReplay,
  validateEventSequence,
} from "../src/core/index.js";
import { createBuiltinMultiplayerDesyncScenario } from "../src/demos/multiplayerGame.js";
import { createBuiltinLedgerCheckoutScenario } from "../src/demos/ledgerCheckout.js";
import {
  GenericStateAdapter,
  UNIVERSAL_SCENARIO_PRESETS,
} from "../src/core/genericAdapter.js";
import { TapeOutXLayerAdapter } from "../src/tapeout/adapter.js";
import { loadPrimaryAdder8Circuit } from "../src/models/boundedCounterTransition.js";

describe("Gate 2 — Replay core & deterministic multiplayer desynchronization", () => {
  it("runs the built-in desync scenario LIVE against X Layer TapeOut CPU[41] #6 and pinpoints first divergence", async () => {
    const { adapter, initialState, events } =
      createBuiltinMultiplayerDesyncScenario();
    const xlayer = new TapeOutXLayerAdapter();
    const loadedAdder8 = await loadPrimaryAdder8Circuit(xlayer);

    const result = await runReplay(adapter, initialState, events, {
      mode: "xlayer-live",
      adapter: xlayer,
      loadedAdder8,
    });

    // Every single numeric state update ran on live X Layer AND matched local TAP-02 bit-for-bit
    expect(result.executionMode).toBe("xlayer-live");
    expect(result.tapeoutTraces.length).toBe(12);
    for (const trace of result.tapeoutTraces) {
      expect(trace.chainId).toBe(196);
      expect(trace.onChainOutputHex).toBeDefined();
      expect(trace.verifiedBitForBit).toBe(true);
    }

    // 6 ordered per-event snapshots
    expect(result.snapshots).toHaveLength(6);
    expect(result.snapshots[0]!.diverged).toBe(false);
    expect(result.snapshots[1]!.diverged).toBe(false);
    expect(result.snapshots[2]!.diverged).toBe(false);
    expect(result.snapshots[3]!.diverged).toBe(true);

    // First divergence pinpointed at sequence 4 (event-4: inventory.used)
    expect(result.divergence.hasDivergence).toBe(true);
    expect(result.divergence.firstDivergentSequence).toBe(4);
    expect(result.divergence.firstDivergentEventId).toBe("event-4");
    expect(result.divergence.firstDivergentEventType).toBe("inventory.used");
    expect(result.divergence.differingFields).toEqual([
      { path: "clients.clientB.potions", expected: 4, observed: 3 },
      { path: "clients.clientB.score", expected: 55, observed: 65 },
    ]);
    expect(result.divergence.failedAssertions.map((a) => a.id)).toEqual([
      "clientB-matches-reference",
      "clients-in-sync",
    ]);
    expect(result.divergence.explanation).toContain("event #4 (event-4");
    expect(result.divergence.explanation).toContain("duplicate delivery");

    // Final expected vs observed state checks
    expect(result.finalExpectedState.authoritative).toEqual({
      x: 12,
      y: 17,
      coins: 30,
      potions: 4,
      score: 60,
    });
    expect(result.finalObservedState.clients.clientA).toEqual(
      result.finalExpectedState.authoritative,
    );
    expect(result.finalObservedState.clients.clientB).toEqual({
      x: 12,
      y: 17,
      coins: 30,
      potions: 3,
      score: 70,
    });

    // Strict reproducibility classification (never claims "exact")
    expect(result.divergence.reproducibility.level).toBe("model-verified");
    expect(
      result.divergence.reproducibility.observed_fields.length,
    ).toBeGreaterThan(0);
    expect(
      result.divergence.reproducibility.reconstructed_fields.length,
    ).toBeGreaterThan(0);
    expect(
      result.divergence.reproducibility.assumptions.length,
    ).toBeGreaterThan(0);
  });

  it("reports zero divergence when the duplicate-delivery bug is removed and replays deterministically", async () => {
    const { adapter, initialState, events } =
      createBuiltinMultiplayerDesyncScenario();
    const cleanEvents = events.map((e) => ({
      ...e,
      payload: { ...e.payload, duplicateDeliveryOnClientB: false },
    }));

    const xlayer = new TapeOutXLayerAdapter();
    const loadedAdder8 = await loadPrimaryAdder8Circuit(xlayer);

    const run1 = await runReplay(adapter, initialState, cleanEvents, {
      mode: "local-tap02",
      adapter: xlayer,
      loadedAdder8,
    });
    const run2 = await runReplay(adapter, initialState, cleanEvents, {
      mode: "local-tap02",
      adapter: xlayer,
      loadedAdder8,
    });

    expect(run1.divergence.hasDivergence).toBe(false);
    expect(run1.divergence.firstDivergentSequence).toBeNull();
    expect(run1.finalExpectedState).toEqual(run1.finalObservedState);
    expect(run1.snapshots).toEqual(run2.snapshots);
  });

  it("enforces reproducibility guardrails, sorted diffs, and event sequence integrity", () => {
    // Never claims "exact" when reconstructed fields or assumptions exist
    const partial = classifyReproducibility({
      observed_fields: ["events"],
      reconstructed_fields: ["expected"],
      assumptions: ["fixed clock"],
      allConditionsCapturedForExactReplay: true,
    });
    expect(partial.level).toBe("model-verified");

    const exact = classifyReproducibility({
      observed_fields: ["initial_state", "events", "observed"],
      reconstructed_fields: [],
      assumptions: [],
      allConditionsCapturedForExactReplay: true,
    });
    expect(exact.level).toBe("exact");

    // Sorted deterministic diff paths
    const diffs = diffStates({ b: 2, a: 1 }, { a: 9, b: 2 });
    expect(diffs).toEqual([{ path: "a", expected: 1, observed: 9 }]);

    // Reject non-monotonic sequence and duplicate event IDs
    expect(() =>
      validateEventSequence([
        { sequence: 2, event_id: "e1", type: "x", payload: {} },
      ]),
    ).toThrow(/Non-monotonic/);
    expect(() =>
      validateEventSequence([
        { sequence: 1, event_id: "dup", type: "x", payload: {} },
        { sequence: 2, event_id: "dup", type: "x", payload: {} },
      ]),
    ).toThrow(/Duplicate event_id/);
  });

  it("runs the second domain adapter (Checkout & Ledger Double-Charge) on the same Replay Engine & X Layer TapeOut circuit", async () => {
    const { adapter, initialState, events } =
      createBuiltinLedgerCheckoutScenario();
    const xlayer = new TapeOutXLayerAdapter();
    const loadedAdder8 = await loadPrimaryAdder8Circuit(xlayer);

    const result = await runReplay(adapter, initialState, events, {
      mode: "local-tap02",
      adapter: xlayer,
      loadedAdder8,
    });

    expect(result.scenario.schema).toBe("dsrn.ledger-checkout.v1");
    expect(result.divergence.hasDivergence).toBe(true);
    expect(result.divergence.firstDivergentSequence).toBe(3);
    expect(result.divergence.firstDivergentEventId).toBe("tx-3");
    expect(result.divergence.differingFields).toEqual([
      { path: "nodes.nodeB.settledOrders", expected: 1, observed: 2 },
      { path: "nodes.nodeB.walletBalance", expected: 85, observed: 50 },
    ]);
    expect(result.divergence.reproducibility.level).toBe("model-verified");
  });

  it("runs arbitrary user-defined domains via GenericStateAdapter (dropped event & explicit observed app override)", async () => {
    const xlayer = new TapeOutXLayerAdapter();
    const loadedAdder8 = await loadPrimaryAdder8Circuit(xlayer);

    // Preset 1: API Rate Limiter with dropped refill event at step 2
    const rateLimiter = UNIVERSAL_SCENARIO_PRESETS[0]!;
    const rlAdapter = new GenericStateAdapter({
      domain: rateLimiter.domain,
      name: rateLimiter.name,
    });
    const rlRes = await runReplay(
      rlAdapter,
      rateLimiter.initialState,
      rateLimiter.events,
      { mode: "local-tap02", adapter: xlayer, loadedAdder8 },
    );
    expect(rlRes.scenario.schema).toBe("dsrn.custom-state.v1");
    expect(rlRes.divergence.hasDivergence).toBe(true);
    expect(rlRes.divergence.firstDivergentSequence).toBe(2);
    expect(rlRes.divergence.differingFields).toEqual([
      { path: "values.quota", expected: 65, observed: 35 },
    ]);

    // Preset 2: IoT Drone Thermal sensor bug with explicit observed_values override at step 2
    const iot = UNIVERSAL_SCENARIO_PRESETS[1]!;
    const iotAdapter = new GenericStateAdapter({
      domain: iot.domain,
      name: iot.name,
    });
    const iotRes = await runReplay(
      iotAdapter,
      iot.initialState,
      iot.events,
      { mode: "local-tap02", adapter: xlayer, loadedAdder8 },
    );
    expect(iotRes.divergence.hasDivergence).toBe(true);
    expect(iotRes.divergence.firstDivergentSequence).toBe(2);
    expect(iotRes.divergence.differingFields).toEqual([
      { path: "values.tempC", expected: 64, observed: 78 },
      { path: "values.warnings", expected: 0, observed: 1 },
    ]);
  });
});
