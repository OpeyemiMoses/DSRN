import { NextResponse } from "next/server";
import {
  capsuleIdToBytes32,
  verifyCapsule,
  type ReplayCapsuleV1,
} from "@dsrn/capsule/index";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { capsuleJson?: string };
    if (typeof body.capsuleJson !== "string" || !body.capsuleJson.trim()) {
      return NextResponse.json(
        { ok: false, error: "capsuleJson must be a non-empty JSON string" },
        { status: 400 },
      );
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(body.capsuleJson);
    } catch (err) {
      return NextResponse.json({
        ok: true,
        verification: {
          valid: false,
          schemaValid: false,
          hashMatches: false,
          expectedHash: null,
          computedHash: null,
          errors: [
            `Malformed JSON: ${err instanceof Error ? err.message : String(err)}`,
          ],
        },
        capsule: null,
        capsuleIdBytes32: null,
      });
    }

    const verification = verifyCapsule(parsed);
    const capsule = verification.schemaValid
      ? (parsed as ReplayCapsuleV1)
      : null;
    const capsuleIdBytes32 = capsule
      ? capsuleIdToBytes32(capsule.capsule_id)
      : null;

    return NextResponse.json({
      ok: true,
      verification,
      capsule,
      capsuleIdBytes32,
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

