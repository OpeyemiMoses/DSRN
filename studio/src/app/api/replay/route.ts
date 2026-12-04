import { NextResponse } from "next/server";
import {
  buildCapsuleFromReplay,
  capsuleIdToBytes32,
} from "@dsrn/capsule/index";
import {
  createWithdrawalReferenceScenario,
  GenericStateAdapter,
  normalizeAssertionRules,
  runReplay,
  type GenericEventPayload,
  type GenericRegisterState,
  type StateAssertionRule,
} from "@dsrn/core/index";
import type { NormalizedEvent } from "@dsrn/core/types";
import {
  createBuiltinMultiplayerDesyncScenario,
  type GameEventPayload,
  type MultiplayerGameState,
} from "@dsrn/demos/multiplayerGame";
import {
  createBuiltinLedgerCheckoutScenario,
  type LedgerCheckoutState,
  type LedgerEventPayload,
} from "@dsrn/demos/ledgerCheckout";
import {
  getCachedAdder32Circuit,
  getCachedAdder8Circuit,
  getXLayerAdapter,
} from "@/lib/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      domain?: "game-state" | "ledger-checkout" | "withdrawal" | "custom";
      injectDesyncBug?: boolean;
      mode?: "xlayer-live" | "local-tap02";
      capsuleId?: string;
      parentCapsuleId?: string | null;
      customEvents?: NormalizedEvent[];
      // Universal custom scenario payload (when domain === "custom")
      customScenario?: {
        domain?: string;
        name?: string;
        description?: string;
        initialValues: Record<string, number>;
        events: NormalizedEvent<GenericEventPayload>[];
        assertionRules?: StateAssertionRule[];
      };
    };

    const mode = body.mode === "local-tap02" ? "local-tap02" : "xlayer-live";
    const xlayer = getXLayerAdapter();

    if (body.domain === "withdrawal") {
      const loadedAdder32 = await getCachedAdder32Circuit(xlayer);
      const { adapter, initialState, events } =
        createWithdrawalReferenceScenario();
      const replay = await runReplay(adapter, initialState, events, {
        mode,
        adapter: xlayer,
        loadedAdder32,
      });
      const capsule = buildCapsuleFromReplay<
        GenericRegisterState,
        GenericEventPayload
      >(replay, {
        capsuleId: body.capsuleId?.trim() || "withdrawal-rcap-ref",
        parentCapsuleId: body.parentCapsuleId?.trim() || null,
      });
      return NextResponse.json({
        ok: true,
        domain: "withdrawal",
        replay,
        capsule,
        capsuleIdBytes32: capsuleIdToBytes32(capsule.capsule_id),
      });
    }

    if (body.domain === "custom") {
      const loadedAdder32 = await getCachedAdder32Circuit(xlayer);
      if (
        !body.customScenario ||
        !body.customScenario.initialValues ||
        !Array.isArray(body.customScenario.events) ||
        body.customScenario.events.length === 0
      ) {
        return NextResponse.json(
          {
            ok: false,
            error:
              "Custom scenario requires initialValues (non-empty object) and at least one event.",
          },
          { status: 400 },
        );
      }

      const MAX_U31 = 2_147_483_647;
      const cleanValues: Record<string, number> = {};
      for (const [k, v] of Object.entries(body.customScenario.initialValues)) {
        const key = k.trim();
        if (!key) continue;
        cleanValues[key] = Math.max(0, Math.min(MAX_U31, Math.trunc(Number(v) || 0)));
      }
      if (Object.keys(cleanValues).length === 0) {
        return NextResponse.json(
          { ok: false, error: "Define at least one state register field." },
          { status: 400 },
        );
      }

      const initialState: GenericRegisterState = { values: cleanValues };
      const normalizedEvents: NormalizedEvent<GenericEventPayload>[] =
        body.customScenario.events.map((e, i) => ({
          sequence: i + 1,
          event_id: String(e.event_id?.trim() || `evt-${i + 1}`),
          type: String(e.type?.trim() || "state.updated"),
          payload: {
            mutations: Array.isArray(e.payload?.mutations)
              ? e.payload.mutations.map((m) => ({
                  field: String(m.field),
                  delta: Math.max(
                    -MAX_U31,
                    Math.min(MAX_U31, Math.trunc(Number(m.delta) || 0)),
                  ),
                }))
              : [],
            fault:
              e.payload?.fault === "duplicate" || e.payload?.fault === "drop"
                ? e.payload.fault
                : "none",
            ...(e.payload?.observed_values &&
            Object.keys(e.payload.observed_values).length > 0
              ? { observed_values: e.payload.observed_values }
              : {}),
          },
          provenance: "observed",
        }));

      const assertionRules = normalizeAssertionRules(
        body.customScenario.assertionRules,
      );

      const adapter = new GenericStateAdapter({
        domain: body.customScenario.domain || "custom",
        name: body.customScenario.name || "Custom Application Scenario",
        description: body.customScenario.description,
        assertionRules,
      });

      const replay = await runReplay(adapter, initialState, normalizedEvents, {
        mode,
        adapter: xlayer,
        loadedAdder32,
      });

      const capsule = buildCapsuleFromReplay<
        GenericRegisterState,
        GenericEventPayload
      >(replay, {
        capsuleId: body.capsuleId?.trim() || undefined,
        parentCapsuleId: body.parentCapsuleId?.trim() || null,
      });

      return NextResponse.json({
        ok: true,
        domain: "custom",
        replay,
        capsule,
        capsuleIdBytes32: capsuleIdToBytes32(capsule.capsule_id),
      });
    }

    const loadedAdder8 = await getCachedAdder8Circuit(xlayer);
    const domain =
      body.domain === "ledger-checkout" ? "ledger-checkout" : "game-state";
    const injectDesyncBug = body.injectDesyncBug !== false;

    if (domain === "ledger-checkout") {
      const { adapter, initialState, events } =
        createBuiltinLedgerCheckoutScenario();

      const scenarioEvents: NormalizedEvent<LedgerEventPayload>[] =
        Array.isArray(body.customEvents) && body.customEvents.length > 0
          ? body.customEvents.map((e, i) => ({
              sequence: i + 1,
              event_id: String(e.event_id || `tx-${i + 1}`),
              type: String(e.type),
              payload: (e.payload ?? {}) as LedgerEventPayload,
              provenance: "observed",
            }))
          : injectDesyncBug
            ? events
            : events.map((e) => ({
                ...e,
                payload: { ...e.payload, duplicateDeliveryOnNodeB: false },
              }));

      const replay = await runReplay(adapter, initialState, scenarioEvents, {
        mode,
        adapter: xlayer,
        loadedAdder8,
      });

      const capsule = buildCapsuleFromReplay<
        LedgerCheckoutState,
        LedgerEventPayload
      >(replay, {
        capsuleId: body.capsuleId?.trim() || undefined,
        parentCapsuleId: body.parentCapsuleId?.trim() || null,
      });

      return NextResponse.json({
        ok: true,
        domain,
        replay,
        capsule,
        capsuleIdBytes32: capsuleIdToBytes32(capsule.capsule_id),
      });
    }

    // Default: multiplayer game-state domain
    const { adapter, initialState, events } =
      createBuiltinMultiplayerDesyncScenario();

    const scenarioEvents: NormalizedEvent<GameEventPayload>[] =
      Array.isArray(body.customEvents) && body.customEvents.length > 0
        ? body.customEvents.map((e, i) => ({
            sequence: i + 1,
            event_id: String(e.event_id || `event-${i + 1}`),
            type: String(e.type),
            payload: (e.payload ?? {}) as GameEventPayload,
            provenance: "observed",
          }))
        : injectDesyncBug
          ? events
          : events.map((e) => ({
              ...e,
              payload: { ...e.payload, duplicateDeliveryOnClientB: false },
            }));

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
      domain,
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
