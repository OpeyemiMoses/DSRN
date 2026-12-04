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
 * Second DSRN demonstration: Checkout & Ledger Balance Desynchronization.
 *
 * Proves DSRN's domain-neutral architecture by running a completely different
 * backend domain (e-commerce stock, wallet balance, and order settlement)
 * through the exact same Replay Engine, Capsule v1 format, and live X Layer
 * TapeOut CPU[41] #6 (8-bit full adder with carry-in, 72 NAND gates).
 *
 * Realistic backend bug: on a payment-gateway timeout retry, `nodeB` applies
 * an `order.charged` event twice without an idempotency key, double-charging
 * `walletBalance` and double-counting `settledOrders` while `nodeA` and the
 * TapeOut reference model apply it exactly once.
 */

export interface LedgerNodeState extends JsonObject {
  stock: number; // 0..255
  reserved: number; // 0..255
  walletBalance: number; // 0..255 (credits)
  settledOrders: number; // 0..255
}

export interface LedgerCheckoutState extends JsonObject {
  authoritative: LedgerNodeState;
  nodes: {
    nodeA: LedgerNodeState;
    nodeB: LedgerNodeState;
  };
}

export interface LedgerEventPayload extends JsonObject {
  qty?: number;
  amount?: number;
  duplicateDeliveryOnNodeB?: boolean;
}

function clampU8(value: number): number {
  if (value < 0) return 0;
  if (value > 255) return 255;
  return value;
}

function applyLedgerLocal(
  view: LedgerNodeState,
  event: NormalizedEvent<LedgerEventPayload>,
): LedgerNodeState {
  const next: LedgerNodeState = { ...view };
  const p = event.payload;

  switch (event.type) {
    case "inventory.restocked": {
      if (typeof p.qty === "number") next.stock = clampU8(next.stock + p.qty);
      break;
    }
    case "cart.reserved": {
      if (typeof p.qty === "number") {
        next.stock = clampU8(next.stock - p.qty);
        next.reserved = clampU8(next.reserved + p.qty);
      }
      break;
    }
    case "order.charged": {
      if (typeof p.amount === "number") {
        next.walletBalance = clampU8(next.walletBalance - p.amount);
      }
      if (typeof p.qty === "number") {
        next.reserved = clampU8(next.reserved - p.qty);
        next.settledOrders = clampU8(next.settledOrders + 1);
      }
      break;
    }
    case "wallet.topup": {
      if (typeof p.amount === "number") {
        next.walletBalance = clampU8(next.walletBalance + p.amount);
      }
      break;
    }
    case "order.refunded": {
      if (typeof p.amount === "number") {
        next.walletBalance = clampU8(next.walletBalance + p.amount);
      }
      if (typeof p.qty === "number") {
        next.stock = clampU8(next.stock + p.qty);
        next.settledOrders = clampU8(next.settledOrders - 1);
      }
      break;
    }
    default:
      throw new Error(`Unsupported ledger event type: ${event.type}`);
  }

  return next;
}

type LedgerNumericField =
  | "stock"
  | "reserved"
  | "walletBalance"
  | "settledOrders";

async function applyLedgerViaTapeOut(
  view: LedgerNodeState,
  event: NormalizedEvent<LedgerEventPayload>,
  ctx: ReferenceStepContext,
): Promise<{ nextView: LedgerNodeState; traces: TapeOutEvaluationTrace[] }> {
  const next: LedgerNodeState = { ...view };
  const traces: TapeOutEvaluationTrace[] = [];
  const p = event.payload;

  const evalField = async (
    field: LedgerNumericField,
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
    case "inventory.restocked": {
      if (typeof p.qty === "number" && p.qty !== 0)
        await evalField("stock", p.qty);
      break;
    }
    case "cart.reserved": {
      if (typeof p.qty === "number" && p.qty !== 0) {
        await evalField("stock", -p.qty);
        await evalField("reserved", p.qty);
      }
      break;
    }
    case "order.charged": {
      if (typeof p.amount === "number" && p.amount !== 0) {
        await evalField("walletBalance", -p.amount);
      }
      if (typeof p.qty === "number" && p.qty !== 0) {
        await evalField("reserved", -p.qty);
        await evalField("settledOrders", 1);
      }
      break;
    }
    case "wallet.topup": {
      if (typeof p.amount === "number" && p.amount !== 0) {
        await evalField("walletBalance", p.amount);
      }
      break;
    }
    case "order.refunded": {
      if (typeof p.amount === "number" && p.amount !== 0) {
        await evalField("walletBalance", p.amount);
      }
      if (typeof p.qty === "number" && p.qty !== 0) {
        await evalField("stock", p.qty);
        await evalField("settledOrders", -1);
      }
      break;
    }
    default:
      throw new Error(`Unsupported ledger event type: ${event.type}`);
  }

  return { nextView: next, traces };
}

export class LedgerCheckoutAdapter
  implements ScenarioAdapter<LedgerCheckoutState, LedgerEventPayload>
{
  readonly adapterName = "dsrn-ledger-adapter";
  readonly adapterVersion = "0.1.0";

  readonly scenario: ScenarioDescriptor = {
    type: "application-state",
    domain: "ledger-checkout",
    schema: "dsrn.ledger-checkout.v1",
    name: "Checkout Payment Retry Double-Charge",
    description:
      "Two backend checkout replicas process stock reservations and payments; nodeB applies a retried order.charged webhook twice without an idempotency lock, double-charging the customer wallet.",
  };

  readonly referenceModel: ReferenceModelDescriptor = {
    kind: "tapeout-circuit",
    chain_id: XLAYER_CHAIN_ID,
    processor: VERIFIED_XLAYER_CIRCUITS.adder8.processor,
    circuit_id: Number(VERIFIED_XLAYER_CIRCUITS.adder8.circuitId),
    model_version: "1",
  };

  cloneState(state: LedgerCheckoutState): LedgerCheckoutState {
    return {
      authoritative: { ...state.authoritative },
      nodes: {
        nodeA: { ...state.nodes.nodeA },
        nodeB: { ...state.nodes.nodeB },
      },
    };
  }

  applyObserved(
    state: LedgerCheckoutState,
    event: NormalizedEvent<LedgerEventPayload>,
  ): LedgerCheckoutState {
    const nextAuth = applyLedgerLocal(state.authoritative, event);
    const nextA = applyLedgerLocal(state.nodes.nodeA, event);
    let nextB = applyLedgerLocal(state.nodes.nodeB, event);

    if (event.payload.duplicateDeliveryOnNodeB === true) {
      nextB = applyLedgerLocal(nextB, event);
    }

    return {
      authoritative: nextAuth,
      nodes: {
        nodeA: nextA,
        nodeB: nextB,
      },
    };
  }

  async applyReference(
    state: LedgerCheckoutState,
    event: NormalizedEvent<LedgerEventPayload>,
    ctx: ReferenceStepContext,
  ): Promise<{
    nextState: LedgerCheckoutState;
    traces: TapeOutEvaluationTrace[];
  }> {
    const { nextView, traces } = await applyLedgerViaTapeOut(
      state.authoritative,
      event,
      ctx,
    );

    return {
      nextState: {
        authoritative: { ...nextView },
        nodes: {
          nodeA: { ...nextView },
          nodeB: { ...nextView },
        },
      },
      traces,
    };
  }

  evaluateAssertions(
    expectedState: LedgerCheckoutState,
    observedState: LedgerCheckoutState,
    event: NormalizedEvent<LedgerEventPayload>,
  ): AssertionResult[] {
    const aMatches =
      JSON.stringify(observedState.nodes.nodeA) ===
      JSON.stringify(expectedState.authoritative);
    const bMatches =
      JSON.stringify(observedState.nodes.nodeB) ===
      JSON.stringify(expectedState.authoritative);
    const replicasConsistent =
      JSON.stringify(observedState.nodes.nodeA) ===
      JSON.stringify(observedState.nodes.nodeB);

    return [
      {
        id: "nodeA-matches-reference",
        description:
          "Checkout replica nodeA must match the TapeOut authoritative ledger",
        passed: aMatches,
        path: "nodes.nodeA",
        message: aMatches
          ? undefined
          : `nodeA diverged from TapeOut reference after ${event.event_id}`,
      },
      {
        id: "nodeB-matches-reference",
        description:
          "Checkout replica nodeB must match the TapeOut authoritative ledger",
        passed: bMatches,
        path: "nodes.nodeB",
        message: bMatches
          ? undefined
          : `nodeB diverged from TapeOut reference after ${event.event_id}`,
      },
      {
        id: "replicas-in-sync",
        description: "nodeA and nodeB must agree on stock, wallet, and orders",
        passed: replicasConsistent,
        path: "nodes",
        message: replicasConsistent
          ? undefined
          : `nodeA and nodeB drifted out of sync at step ${event.sequence} (${event.event_id})`,
      },
    ];
  }

  explainDivergence(
    snapshot: ReplayStepSnapshot<LedgerCheckoutState>,
  ): string {
    const fields = snapshot.diffs
      .map(
        (d) =>
          `${d.path} (expected ${JSON.stringify(d.expected)}, observed ${JSON.stringify(d.observed)})`,
      )
      .join("; ");

    const retryHint =
      snapshot.event.payload.duplicateDeliveryOnNodeB === true
        ? " Cause: nodeB processed a retried webhook twice without an idempotency lock."
        : "";

    return `First ledger divergence occurred at event #${snapshot.sequence} (${snapshot.event.event_id}, type "${snapshot.event.type}"). Differing fields: ${fields}.${retryHint}`;
  }

  describeProvenance() {
    return {
      observed_fields: [
        "initial_state.nodes.nodeA",
        "initial_state.nodes.nodeB",
        "events[*].event_id",
        "events[*].type",
        "events[*].payload",
        "observed.nodes.nodeA",
        "observed.nodes.nodeB",
      ],
      reconstructed_fields: [
        "expected.authoritative",
        "expected.nodes.nodeA",
        "expected.nodes.nodeB",
      ],
      assumptions: [
        "Both checkout replicas begin from identical stock, wallet, and order balances",
        "Balances use bounded 8-bit unsigned saturating arithmetic (0..255) checked by TapeOut X Layer CPU[41] #6",
        "Webhook events replay in explicit sequential order without external DB locks or network timing",
      ],
      allConditionsCapturedForExactReplay: false,
    };
  }
}

export function createBuiltinLedgerCheckoutScenario(): {
  adapter: LedgerCheckoutAdapter;
  initialState: LedgerCheckoutState;
  events: NormalizedEvent<LedgerEventPayload>[];
} {
  const startView: LedgerNodeState = {
    stock: 25,
    reserved: 0,
    walletBalance: 120,
    settledOrders: 0,
  };

  const initialState: LedgerCheckoutState = {
    authoritative: { ...startView },
    nodes: {
      nodeA: { ...startView },
      nodeB: { ...startView },
    },
  };

  const events: NormalizedEvent<LedgerEventPayload>[] = [
    {
      sequence: 1,
      event_id: "tx-1",
      type: "inventory.restocked",
      payload: { qty: 15 },
      provenance: "observed",
    },
    {
      sequence: 2,
      event_id: "tx-2",
      type: "cart.reserved",
      payload: { qty: 4 },
      provenance: "observed",
    },
    {
      sequence: 3,
      event_id: "tx-3",
      type: "order.charged",
      payload: { qty: 4, amount: 35, duplicateDeliveryOnNodeB: true },
      provenance: "observed",
    },
    {
      sequence: 4,
      event_id: "tx-4",
      type: "wallet.topup",
      payload: { amount: 20 },
      provenance: "observed",
    },
    {
      sequence: 5,
      event_id: "tx-5",
      type: "cart.reserved",
      payload: { qty: 2 },
      provenance: "observed",
    },
    {
      sequence: 6,
      event_id: "tx-6",
      type: "order.charged",
      payload: { qty: 2, amount: 18 },
      provenance: "observed",
    },
  ];

  return {
    adapter: new LedgerCheckoutAdapter(),
    initialState,
    events,
  };
}
