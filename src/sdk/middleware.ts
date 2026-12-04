import type { StateAssertionRule } from "../core/assertions.js";
import type { StateMutation } from "../core/genericAdapter.js";
import type { ReplayCapsuleV1 } from "../capsule/schema.js";
import { createCapsuleRecorder, type CapsuleRecorder } from "./index.js";

export interface DsrnCaptureContext {
  recorder: CapsuleRecorder;
  recordStep: (step: {
    event_id?: string;
    type: string;
    mutations: StateMutation[];
    observed?: Record<string, number>;
    fault?: "none" | "duplicate" | "drop";
  }) => void;
}

export interface DsrnCaptureWrapperOptions {
  domain: string;
  name: string;
  description?: string;
  initialState: Record<string, number>;
  assertions?: StateAssertionRule[];
  mode?: "xlayer-live" | "local-tap02";
  /**
   * Optional HTTP ingest URL (e.g. "http://localhost:3142/api/ingest").
   * When provided and capture triggers, posts the trace over HTTP and returns
   * the remote replayUrl + capsule. Otherwise finalizes locally using the SDK.
   */
  ingestUrl?: string;
  /**
   * Capture only when the wrapped handler throws or records a divergence ("on-error"),
   * or always package a Replay Capsule ("always"). Default: "always".
   */
  capturePolicy?: "always" | "on-error";
}

export interface DsrnCaptureResult<TResult> {
  result?: TResult;
  error?: unknown;
  captured: boolean;
  capsule?: ReplayCapsuleV1;
  replayUrl?: string;
  hasDivergence?: boolean;
}

/**
 * Drop-in wrapper for Node.js / Express / Next.js service handlers.
 * Records deterministic state transitions and automatically packages a
 * canonical Replay Capsule v1 (locally or via POST /api/ingest).
 */
export async function withDsrnCapture<TResult>(
  options: DsrnCaptureWrapperOptions,
  handler: (ctx: DsrnCaptureContext) => Promise<TResult> | TResult,
): Promise<DsrnCaptureResult<TResult>> {
  const recorder = createCapsuleRecorder({
    domain: options.domain,
    name: options.name,
    description: options.description,
    initialState: options.initialState,
    assertions: options.assertions,
  });

  const rawEventsForIngest: Array<{
    event_id?: string;
    type: string;
    mutations: StateMutation[];
    observed?: Record<string, number>;
    fault?: "none" | "duplicate" | "drop";
  }> = [];

  const ctx: DsrnCaptureContext = {
    recorder,
    recordStep: (step) => {
      rawEventsForIngest.push(step);
      recorder.record(step);
    },
  };

  let result: TResult | undefined;
  let caughtError: unknown;
  let threw = false;

  try {
    result = await handler(ctx);
  } catch (err) {
    threw = true;
    caughtError = err;
  }

  const policy = options.capturePolicy ?? "always";
  const shouldCapture =
    rawEventsForIngest.length > 0 && (policy === "always" || threw);

  if (!shouldCapture) {
    return {
      result,
      error: caughtError,
      captured: false,
    };
  }

  if (options.ingestUrl) {
    const res = await fetch(options.ingestUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        domain: options.domain,
        name: options.name,
        description: options.description,
        mode: options.mode ?? "xlayer-live",
        initialState: options.initialState,
        events: rawEventsForIngest,
        assertions: options.assertions ?? [],
      }),
    });
    const data = (await res.json()) as {
      ok: boolean;
      error?: string;
      capsule?: ReplayCapsuleV1;
      replayUrl?: string;
      divergence?: { hasDivergence: boolean };
    };
    if (!res.ok || !data.ok || !data.capsule) {
      throw new Error(data.error || `DSRN ingest failed with HTTP ${res.status}`);
    }
    return {
      result,
      error: caughtError,
      captured: true,
      capsule: data.capsule,
      replayUrl: data.replayUrl,
      hasDivergence: data.divergence?.hasDivergence ?? false,
    };
  }

  const finalized = await recorder.finalize({
    mode: options.mode ?? "local-tap02",
  });

  return {
    result,
    error: caughtError,
    captured: true,
    capsule: finalized.capsule,
    hasDivergence: finalized.replay.divergence.hasDivergence,
  };
}
