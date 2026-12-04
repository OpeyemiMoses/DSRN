import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { NextResponse } from "next/server";
import { capsuleIdToBytes32 } from "@dsrn/capsule/canonical";
import type { ReplayCapsuleV1 } from "@dsrn/capsule/schema";

export const dynamic = "force-dynamic";

/**
 * Serves the real Replay Capsule v1 published to X Layer mainnet at block #77602759
 * so judges and users can load & verify it in one click without searching local files.
 */
export async function GET() {
  try {
    const capsulePath = resolve(
      process.cwd(),
      "..",
      "fixtures",
      "demo-capsule-v1.json",
    );
    const proofPath = resolve(
      process.cwd(),
      "..",
      "fixtures",
      "xlayer-e2e-proof.json",
    );

    if (!existsSync(capsulePath)) {
      return NextResponse.json(
        { ok: false, error: "Published demo capsule fixture not found." },
        { status: 404 },
      );
    }

    const capsule = JSON.parse(
      readFileSync(capsulePath, "utf8"),
    ) as ReplayCapsuleV1;
    const proof = existsSync(proofPath)
      ? JSON.parse(readFileSync(proofPath, "utf8"))
      : null;

    return NextResponse.json({
      ok: true,
      capsule,
      capsuleIdBytes32: capsuleIdToBytes32(capsule.capsule_id),
      proof,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 },
    );
  }
}
