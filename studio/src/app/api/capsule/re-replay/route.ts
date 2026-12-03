import { NextResponse } from "next/server";
import {
  verifyAndReplayCapsule,
  verifyCapsule,
  type ReplayCapsuleV1,
} from "@dsrn/capsule/index";
import {
  MultiplayerGameAdapter,
  type GameEventPayload,
  type MultiplayerGameState,
} from "@dsrn/demos/multiplayerGame";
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

    const capsule = body.capsule as ReplayCapsuleV1<
      MultiplayerGameState,
      GameEventPayload
    >;
    if (capsule.scenario.schema !== "dsrn.game-state.v1") {
      return NextResponse.json(
        {
          ok: false,
          error: `Unsupported scenario schema "${capsule.scenario.schema}" in Studio MVP (supported: dsrn.game-state.v1)`,
        },
        { status: 400 },
      );
    }

    const mode = body.mode === "local-tap02" ? "local-tap02" : "xlayer-live";
    const xlayer = getXLayerAdapter();
    const loadedAdder8 = await getCachedAdder8Circuit(xlayer);
    const adapter = new MultiplayerGameAdapter();

    const report = await verifyAndReplayCapsule(capsule, adapter, {
      mode,
      adapter: xlayer,
      loadedAdder8,
    });

    return NextResponse.json({
      ok: true,
      report,
    });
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
