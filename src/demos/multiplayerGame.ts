import {
  VERIFIED_XLAYER_CIRCUITS,
  XLAYER_CHAIN_ID,
} from "../tapeout/constants.js";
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
} from "../core/types.js";

/**
 * First DSRN demonstration: deterministic multiplayer game-state desynchronization.
 *
 * Two client views (clientA and clientB) and one authoritative/shared reference view
 * start from identical player position & inventory state.
 * Every numeric transition in the authoritative reference model is evaluated via
 * X Layer TapeOut CPU[41] #6 (8-bit full adder with carry-in, 72 pure NAND gates).
 *
 * The demo application implementation intentionally simulates a realistic netcode bug
 * on clientB: when a packet arrives with `duplicateDeliveryOnClientB: true` (e.g., an
 * un-deduplicated UDP/WebSocket retry), clientB applies the mutation twice while
 * clientA and the authoritative TapeOut model apply it exactly once.
 */

export interface PlayerViewState extends JsonObject {
  x: number; // 0..255
  y: number; // 0..255
  coins: number; // 0..255
  potions: number; // 0..255
  score: number; // 0..255
}

export interface MultiplayerGameState extends JsonObject {
  authoritative: PlayerViewState;
  clients: {
    clientA: PlayerViewState;
    clientB: PlayerViewState;
  };
}

export interface GameEventPayload extends JsonObject {
  dx?: number;
  dy?: number;
  item?: "coins" | "potions";
  qty?: number;
  scoreDelta?: number;
  duplicateDeliveryOnClientB?: boolean;
}

function clampU8(value: number): number {
  if (value < 0) return 0;
  if (value > 255) return 255;
  return value;
}

function applyDeltaLocal(
  view: PlayerViewState,
  event: NormalizedEvent<GameEventPayload>,
): PlayerViewState {
  const next: PlayerViewState = { ...view };
  const p = event.payload;

  switch (event.type) {
    case "player.moved": {
      if (typeof p.dx === "number") next.x = clampU8(next.x + p.dx);
      if (typeof p.dy === "number") next.y = clampU8(next.y + p.dy);
      break;
    }
    case "inventory.picked_up": {
      if (p.item === "coins" && typeof p.qty === "number") {
        next.coins = clampU8(next.coins + p.qty);
      } else if (p.item === "potions" && typeof p.qty === "number") {
        next.potions = clampU8(next.potions + p.qty);
      }
      if (typeof p.scoreDelta === "number") {
        next.score = clampU8(next.score + p.scoreDelta);
      }
      break;
    }
    case "inventory.used":
    case "inventory.spent": {
      if (p.item === "coins" && typeof p.qty === "number") {
        next.coins = clampU8(next.coins - p.qty);
      } else if (p.item === "potions" && typeof p.qty === "number") {
        next.potions = clampU8(next.potions - p.qty);
      }
      if (typeof p.scoreDelta === "number") {
        next.score = clampU8(next.score + p.scoreDelta);
      }
      break;
    }
    default:
      throw new Error(`Unsupported game event type: ${event.type}`);
  }

  return next;
}

async function applyDeltaViaTapeOut(
  view: PlayerViewState,
  event: NormalizedEvent<GameEventPayload>,
  ctx: ReferenceStepContext,
): Promise<{ nextView: PlayerViewState; traces: TapeOutEvaluationTrace[] }> {
  const next: PlayerViewState = { ...view };
  const traces: TapeOutEvaluationTrace[] = [];
  const p = event.payload;

type PlayerNumericField = "x" | "y" | "coins" | "potions" | "score";

  const evalField = async (
    field: PlayerNumericField,
    delta: number,
  ): Promise<void> => {
    const res = await ctx.evaluateAdder8(
      event.event_id,
      `authoritative.${field}`,
      next[field],
      delta,
    );
    next[field] = res.nextValue;
    traces.push(res.trace);
  };

  switch (event.type) {
    case "player.moved": {
      if (typeof p.dx === "number" && p.dx !== 0) await evalField("x", p.dx);
      if (typeof p.dy === "number" && p.dy !== 0) await evalField("y", p.dy);
      break;
    }
    case "inventory.picked_up": {
      if (p.item === "coins" && typeof p.qty === "number" && p.qty !== 0) {
        await evalField("coins", p.qty);
      } else if (
        p.item === "potions" &&
        typeof p.qty === "number" &&
        p.qty !== 0
      ) {
        await evalField("potions", p.qty);
      }
      if (typeof p.scoreDelta === "number" && p.scoreDelta !== 0) {
        await evalField("score", p.scoreDelta);
      }
      break;
    }
    case "inventory.used":
    case "inventory.spent": {
      if (p.item === "coins" && typeof p.qty === "number" && p.qty !== 0) {
        await evalField("coins", -p.qty);
      } else if (
        p.item === "potions" &&
        typeof p.qty === "number" &&
        p.qty !== 0
      ) {
        await evalField("potions", -p.qty);
      }
      if (typeof p.scoreDelta === "number" && p.scoreDelta !== 0) {
        await evalField("score", p.scoreDelta);
      }
      break;
    }
    default:
      throw new Error(`Unsupported game event type: ${event.type}`);
  }

  return { nextView: next, traces };
}

export class MultiplayerGameAdapter
  implements ScenarioAdapter<MultiplayerGameState, GameEventPayload>
{
  readonly adapterName = "dsrn-game-adapter";
  readonly adapterVersion = "0.1.0";

  readonly scenario: ScenarioDescriptor = {
    type: "application-state",
    domain: "game-state",
    schema: "dsrn.game-state.v1",
    name: "Multiplayer Inventory & Position Desync",
    description:
      "Two multiplayer clients start from identical player and inventory state; clientB processes a duplicate inventory.used packet without event-ID deduplication, diverging from clientA and the TapeOut authoritative model.",
  };

  readonly referenceModel: ReferenceModelDescriptor = {
    kind: "tapeout-circuit",
    chain_id: XLAYER_CHAIN_ID,
    processor: VERIFIED_XLAYER_CIRCUITS.adder8.processor,
    circuit_id: Number(VERIFIED_XLAYER_CIRCUITS.adder8.circuitId),
    model_version: "1",
  };

  cloneState(state: MultiplayerGameState): MultiplayerGameState {
    return {
      authoritative: { ...state.authoritative },
      clients: {
        clientA: { ...state.clients.clientA },
        clientB: { ...state.clients.clientB },
      },
    };
  }

  /**
   * Demo application runtime implementation:
   * - authoritative and clientA deduplicate events by event_id
   * - clientB has a bug: if `duplicateDeliveryOnClientB` is flagged, it applies
   *   the event twice (simulating a missing idempotency check on packet retry)
   */
  applyObserved(
    state: MultiplayerGameState,
    event: NormalizedEvent<GameEventPayload>,
  ): MultiplayerGameState {
    const nextAuth = applyDeltaLocal(state.authoritative, event);
    const nextA = applyDeltaLocal(state.clients.clientA, event);
    let nextB = applyDeltaLocal(state.clients.clientB, event);

    if (event.payload.duplicateDeliveryOnClientB === true) {
      nextB = applyDeltaLocal(nextB, event);
    }

    return {
      authoritative: nextAuth,
      clients: {
        clientA: nextA,
        clientB: nextB,
      },
    };
  }

  /**
   * Authoritative deterministic reference model backed by X Layer TapeOut CPU[41] #6.
   * In the expected (non-desynchronized) state, both clientA and clientB must match
   * the TapeOut-computed authoritative state after every event.
   */
  async applyReference(
    state: MultiplayerGameState,
    event: NormalizedEvent<GameEventPayload>,
    ctx: ReferenceStepContext,
  ): Promise<{
    nextState: MultiplayerGameState;
    traces: TapeOutEvaluationTrace[];
  }> {
    const { nextView, traces } = await applyDeltaViaTapeOut(
      state.authoritative,
      event,
      ctx,
    );

    return {
      nextState: {
        authoritative: { ...nextView },
        clients: {
          clientA: { ...nextView },
          clientB: { ...nextView },
        },
      },
      traces,
    };
  }

  evaluateAssertions(
    expectedState: MultiplayerGameState,
    observedState: MultiplayerGameState,
    event: NormalizedEvent<GameEventPayload>,
  ): AssertionResult[] {
    const aMatchesAuth =
      JSON.stringify(observedState.clients.clientA) ===
      JSON.stringify(expectedState.authoritative);
    const bMatchesAuth =
      JSON.stringify(observedState.clients.clientB) ===
      JSON.stringify(expectedState.authoritative);
    const clientsConsistent =
      JSON.stringify(observedState.clients.clientA) ===
      JSON.stringify(observedState.clients.clientB);

    return [
      {
        id: "clientA-matches-reference",
        description:
          "clientA local view must match the TapeOut authoritative reference state",
        passed: aMatchesAuth,
        path: "clients.clientA",
        message: aMatchesAuth
          ? undefined
          : `clientA diverged from TapeOut reference after ${event.event_id}`,
      },
      {
        id: "clientB-matches-reference",
        description:
          "clientB local view must match the TapeOut authoritative reference state",
        passed: bMatchesAuth,
        path: "clients.clientB",
        message: bMatchesAuth
          ? undefined
          : `clientB diverged from TapeOut reference after ${event.event_id}`,
      },
      {
        id: "clients-in-sync",
        description:
          "clientA and clientB must observe identical player and inventory state",
        passed: clientsConsistent,
        path: "clients",
        message: clientsConsistent
          ? undefined
          : `clientA and clientB desynchronized at sequence ${event.sequence} (${event.event_id})`,
      },
    ];
  }

  explainDivergence(
    snapshot: ReplayStepSnapshot<MultiplayerGameState>,
  ): string {
    const fields = snapshot.diffs
      .map(
        (d) =>
          `${d.path} (expected ${JSON.stringify(d.expected)}, observed ${JSON.stringify(d.observed)})`,
      )
      .join("; ");

    const duplicateHint =
      snapshot.event.payload.duplicateDeliveryOnClientB === true
        ? " Cause: clientB processed a duplicate delivery of this event without event-ID deduplication."
        : "";

    return `First state divergence occurred at event #${snapshot.sequence} (${snapshot.event.event_id}, type "${snapshot.event.type}"). Differing fields: ${fields}.${duplicateHint}`;
  }

  describeProvenance() {
    return {
      observed_fields: [
        "initial_state.clients.clientA",
        "initial_state.clients.clientB",
        "events[*].event_id",
        "events[*].type",
        "events[*].payload",
        "observed.clients.clientA",
        "observed.clients.clientB",
      ],
      reconstructed_fields: [
        "expected.authoritative",
        "expected.clients.clientA",
        "expected.clients.clientB",
      ],
      assumptions: [
        "Both clients start from identical normalized initial player and inventory state",
        "Numeric state registers use bounded 8-bit unsigned saturating arithmetic (0..255) evaluated by TapeOut X Layer CPU[41] #6",
        "Events are replayed sequentially without unrecorded wall-clock timestamps, RNG seeds, or real socket jitter",
      ],
      allConditionsCapturedForExactReplay: false,
    };
  }
}

export function createBuiltinMultiplayerDesyncScenario(): {
  adapter: MultiplayerGameAdapter;
  initialState: MultiplayerGameState;
  events: NormalizedEvent<GameEventPayload>[];
} {
  const startView: PlayerViewState = {
    x: 10,
    y: 10,
    coins: 20,
    potions: 2,
    score: 0,
  };

  const initialState: MultiplayerGameState = {
    authoritative: { ...startView },
    clients: {
      clientA: { ...startView },
      clientB: { ...startView },
    },
  };

  const events: NormalizedEvent<GameEventPayload>[] = [
    {
      sequence: 1,
      event_id: "event-1",
      type: "player.moved",
      payload: { dx: 4, dy: 2 },
      provenance: "observed",
    },
    {
      sequence: 2,
      event_id: "event-2",
      type: "inventory.picked_up",
      payload: { item: "coins", qty: 15, scoreDelta: 30 },
      provenance: "observed",
    },
    {
      sequence: 3,
      event_id: "event-3",
      type: "inventory.picked_up",
      payload: { item: "potions", qty: 3, scoreDelta: 15 },
      provenance: "observed",
    },
    {
      sequence: 4,
      event_id: "event-4",
      type: "inventory.used",
      payload: {
        item: "potions",
        qty: 1,
        scoreDelta: 10,
        duplicateDeliveryOnClientB: true,
      },
      provenance: "observed",
    },
    {
      sequence: 5,
      event_id: "event-5",
      type: "player.moved",
      payload: { dx: -2, dy: 5 },
      provenance: "observed",
    },
    {
      sequence: 6,
      event_id: "event-6",
      type: "inventory.spent",
      payload: { item: "coins", qty: 5, scoreDelta: 5 },
      provenance: "observed",
    },
  ];

  return {
    adapter: new MultiplayerGameAdapter(),
    initialState,
    events,
  };
}
