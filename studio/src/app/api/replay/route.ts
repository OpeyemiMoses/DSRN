import { NextResponse } from "next/server";
import {
  buildCapsuleFromReplay,
  capsuleIdToBytes32,
} from "@dsrn/capsule/index";
import { runReplay } from "@dsrn/core/index";
import {
  createBuiltinMultiplayerDesyncScenario,
  type GameEventPayload,
  type MultiplayerGameState,
} from "@dsrn/demos/multiplayerGame";
import { getCachedAdder8Circuit, getXLayerAdapter } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      injectDesyncBug?: boolean;
      mode?: "xlayer-live" | "local-tap02";
      capsuleId?: string;
      parentCapsuleId?: string | null;
    };

    const injectDesyncBug = body.injectDesyncBug !== false;
    const mode = body.mode === "local-tap02" ? "local-tap02" : "xlayer-live";

    const { adapter, initialState, events } =
      createBuiltinMultiplayerDesyncScenario();
    const scenarioEvents = injectDesyncBug
      ? events
      : events.map((e) => ({
          ...e,
          payload: { ...e.payload, duplicateDeliveryOnClientB: false },
        }));

    const xlayer = getXLayerAdapter();
    const loadedAdder8 = await getCachedAdder8Circuit(xlayer);

    const replay = await runReplay(adapter, initialState, scenarioEvents, {
      mode,
      adapter: xlayer,
      loadedAdder8,
    });

    const capsule = buildCapsuleFromReplay<
      MultiplayerGameState,
      GameEventPayload
    >(replay, {
      capsuleId: body.capsuleId?.trim() || undefined,
      parentCapsuleId: body.parentCapsuleId?.trim() || null,
    });

    return NextResponse.json({
      ok: true,
      replay,
      capsule,
      capsuleIdBytes32: capsuleIdToBytes32(capsule.capsule_id),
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
