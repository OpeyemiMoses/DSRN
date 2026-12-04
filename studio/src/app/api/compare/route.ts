import { NextResponse } from "next/server";
import { verifyCapsule, type ReplayCapsuleV1 } from "@dsrn/capsule/index";
import { compareEnvironments } from "@dsrn/sdk/index";
import type { NormalizedEvent } from "@dsrn/core/types";
import { getCachedAdder8Circuit, getXLayerAdapter } from "@/lib/server";

export const dynamic = "force-dynamic";

/**
 * POST /api/compare
 *
 * Level 3 Reproducibility (DSRN.md §9): Cross-Environment Comparison & Fix Regression.
 * Runs the exact same ordered events from an existing Replay Capsule against:
 *   - Environment A (Original Recorded Build)
 *   - Environment B (Candidate Patched Build — fault-free / custom events)
 * both checked live against X Layer TapeOut CPU[41] #6, and returns a verified
 * linked child Replay Capsule v1 (`parent_capsule_id = capsule.capsule_id`).
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      capsule?: unknown;
      mode?: "xlayer-live" | "local-tap02";
      envALabel?: string;
      envBLabel?: string;
      candidateEvents?: NormalizedEvent[];
      childCapsuleId?: string;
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

    const comparison = await compareEnvironments({
      capsule: body.capsule as ReplayCapsuleV1,
      envALabel: body.envALabel,
      envBLabel: body.envBLabel,
      candidateEvents: body.candidateEvents,
      childCapsuleId: body.childCapsuleId,
      replayOptions: {
        mode,
        adapter: xlayer,
        loadedAdder8,
      },
    });

    return NextResponse.json({
      ok: true,
      comparison,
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
