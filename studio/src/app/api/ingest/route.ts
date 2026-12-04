import { NextResponse } from "next/server";
import {
  buildCapsuleFromReplay,
  capsuleIdToBytes32,
  redactSensitiveData,
} from "@dsrn/capsule/index";
import {
  GenericStateAdapter,
  normalizeAssertionRules,
  runReplay,
  type GenericEventPayload,
  type GenericRegisterState,
} from "@dsrn/core/index";
import { parseRawAppLogTrace } from "@/lib/logParser";
import { getCachedAdder32Circuit, getXLayerAdapter } from "@/lib/server";
import {
  buildServerMarkdownReport,
  buildServerShareableReplayUrl,
} from "@/lib/serverShare";

export const dynamic = "force-dynamic";

/**
 * POST /api/ingest
 *
 * Language-agnostic HTTP ingestion endpoint for ANY backend or client service
 * (Python, Go, Rust, Node, Bash/curl, CI pipelines).
 *
 * Accepts raw JSON state/event traces (structured object, JSON array, or NDJSON text),
 * evaluates every transition live against X Layer TapeOut CPU[41] #6, packages a
 * canonical SHA-256 Replay Capsule v1, and returns:
 *   - `replayUrl`: stateless clickable `/replay#capsule=...` link for Slack/Sentry/GitHub
 *   - `markdownReport`: ready-to-paste GitHub/Linear executable bug ticket
 *   - `divergence`: exact first divergent event + failed assertions
 *   - `capsule`: full Replay Capsule v1 JSON manifest
 */
export async function POST(request: Request) {
  try {
    const contentType = request.headers.get("content-type") || "";
    const rawBody = await request.text();
    if (!rawBody.trim()) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Empty request body. Send JSON ({ domain, name, initialState, events, assertions? }) or NDJSON log lines.",
        },
        { status: 400 },
      );
    }

    let mode: "xlayer-live" | "local-tap02" = "xlayer-live";
    let capsuleId: string | undefined;
    let parentCapsuleId: string | null = null;
    let redactedFields: string[] = [];
    let unavailableFields: string[] = [];

    if (contentType.includes("application/json")) {
      try {
        const peek = JSON.parse(rawBody) as Record<string, unknown>;
        if (peek && typeof peek === "object" && !Array.isArray(peek)) {
          const redaction = redactSensitiveData(peek);
          redactedFields = redaction.redactedPaths.map(
            (p) => `${p} (removed during capture)`,
          );
          if (peek.mode === "local-tap02") mode = "local-tap02";
          if (typeof peek.capsuleId === "string" && peek.capsuleId.trim()) {
            capsuleId = peek.capsuleId.trim();
          }
          if (
            typeof peek.parentCapsuleId === "string" &&
            peek.parentCapsuleId.trim()
          ) {
            parentCapsuleId = peek.parentCapsuleId.trim();
          }
          if (Array.isArray(peek.unavailableFields)) {
            unavailableFields = peek.unavailableFields
              .filter((x): x is string => typeof x === "string" && x.trim().length > 0)
              .map((x) => x.trim());
          }
        }
      } catch {
        // Fallback to NDJSON parsing below
      }
    }

    const parsed = parseRawAppLogTrace(rawBody);
    const xlayer = getXLayerAdapter();
    const loadedAdder32 = await getCachedAdder32Circuit(xlayer);

    const adapter = new GenericStateAdapter({
      domain: parsed.domain,
      name: parsed.name,
      description: parsed.description,
      assertionRules: normalizeAssertionRules(parsed.assertionRules),
      redactedFields,
      unavailableFields,
    });

    const replay = await runReplay(
      adapter,
      { values: parsed.initialValues },
      parsed.events,
      {
        mode,
        adapter: xlayer,
        loadedAdder32,
      },
    );

    const capsule = buildCapsuleFromReplay<
      GenericRegisterState,
      GenericEventPayload
    >(replay, {
      capsuleId,
      parentCapsuleId,
    });

    const url = new URL(request.url);
    const origin =
      request.headers.get("origin") || `${url.protocol}//${url.host}`;
    const replayUrl = buildServerShareableReplayUrl(capsule, origin);
    const markdownReport = buildServerMarkdownReport(capsule, replayUrl);

    return NextResponse.json({
      ok: true,
      capsuleId: capsule.capsule_id,
      capsuleIdBytes32: capsuleIdToBytes32(capsule.capsule_id),
      manifestHash: capsule.integrity.manifest_hash,
      replayUrl,
      markdownReport,
      divergence: {
        hasDivergence: replay.divergence.hasDivergence,
        firstDivergentSequence: replay.divergence.firstDivergentSequence,
        firstDivergentEventId: replay.divergence.firstDivergentEventId,
        explanation: replay.divergence.explanation,
        differingFields: replay.divergence.differingFields,
        failedAssertions: replay.divergence.failedAssertions,
      },
      tapeout: {
        chainId: replay.referenceModel.chain_id,
        processor: replay.referenceModel.processor,
        circuitId: replay.referenceModel.circuit_id,
        blockNumber: replay.referenceModel.block_number,
        mode: replay.executionMode,
        evaluations: replay.tapeoutTraces.length,
      },
      capsule,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      },
      { status: 400 },
    );
  }
}
