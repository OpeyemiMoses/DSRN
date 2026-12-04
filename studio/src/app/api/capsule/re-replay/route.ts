import { NextResponse } from "next/server";
import {
  verifyAndReplayCapsule,
  verifyCapsule,
  type ReplayCapsuleV1,
} from "@dsrn/capsule/index";
import {
  GenericStateAdapter,
  normalizeAssertionRules,
  type GenericEventPayload,
  type GenericRegisterState,
} from "@dsrn/core/index";
import {
  MultiplayerGameAdapter,
  type GameEventPayload,
  type MultiplayerGameState,
} from "@dsrn/demos/multiplayerGame";
import {
  LedgerCheckoutAdapter,
  type LedgerCheckoutState,
  type LedgerEventPayload,
} from "@dsrn/demos/ledgerCheckout";
import { getCachedAdder8Circuit, getXLayerAdapter } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      capsule?: unknown;
      mode?: "xlayer-live" | "local-tap02";
    };

    const check = verifyCapsule(body.capsule);
    if (!check.schemaValid) {
      return NextResponse.json(
        {
          ok: false,
          error: `Invalid capsule schema: ${check.errors.join("; ")}`,
        },
        { status: 400 },
      );
    }

    const mode = body.mode === "local-tap02" ? "local-tap02" : "xlayer-live";
    const xlayer = getXLayerAdapter();
    const loadedAdder8 = await getCachedAdder8Circuit(xlayer);
    const cap = body.capsule as ReplayCapsuleV1;
    const schema = cap.scenario.schema;

    if (schema === "dsrn.game-state.v1") {
      const report = await verifyAndReplayCapsule(
        body.capsule as ReplayCapsuleV1<MultiplayerGameState, GameEventPayload>,
        new MultiplayerGameAdapter(),
        { mode, adapter: xlayer, loadedAdder8 },
      );
      return NextResponse.json({ ok: true, report });
    }

    if (schema === "dsrn.ledger-checkout.v1") {
      const report = await verifyAndReplayCapsule(
        body.capsule as ReplayCapsuleV1<
          LedgerCheckoutState,
          LedgerEventPayload
        >,
        new LedgerCheckoutAdapter(),
        { mode, adapter: xlayer, loadedAdder8 },
      );
      return NextResponse.json({ ok: true, report });
    }

    if (schema === "dsrn.custom-state.v1") {
      const assertionRules = normalizeAssertionRules(
        cap.scenario.assertion_rules,
      );
      const report = await verifyAndReplayCapsule(
        body.capsule as ReplayCapsuleV1<
          GenericRegisterState,
          GenericEventPayload
        >,
        new GenericStateAdapter({ ...cap.scenario, assertionRules }),
        { mode, adapter: xlayer, loadedAdder8 },
      );
      return NextResponse.json({ ok: true, report });
    }

    return NextResponse.json(
      {
        ok: false,
        error: `Unsupported scenario schema "${schema}" (supported: dsrn.custom-state.v1, dsrn.game-state.v1, dsrn.ledger-checkout.v1)`,
      },
      { status: 400 },
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      },
      { status: 500 },
    );
  }
}
