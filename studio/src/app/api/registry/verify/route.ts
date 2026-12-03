import { NextResponse } from "next/server";
import { getAddress, type Address } from "viem";
import { verifyCapsule, type ReplayCapsuleV1 } from "@dsrn/capsule/index";
import { DsrnRegistryClient } from "@dsrn/registry/client";
import { createXLayerPublicClient } from "@dsrn/tapeout/adapter";
import { readRegistryConfig } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      capsule?: unknown;
      registryAddress?: string;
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

    const config = readRegistryConfig();
    const targetAddrRaw = body.registryAddress?.trim() || config.address;
    if (!targetAddrRaw || !/^0x[0-9a-fA-F]{40}$/.test(targetAddrRaw)) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "No DsrnRegistry address deployed or configured on X Layer yet. Deploy DsrnRegistry once funded with OKB.",
        },
        { status: 400 },
      );
    }

    const registryAddress: Address = getAddress(targetAddrRaw);
    const publicClient = createXLayerPublicClient();
    const registry = new DsrnRegistryClient({
      address: registryAddress,
      publicClient,
    });

    const report = await registry.verifyCapsuleAgainstRegistry(
      body.capsule as ReplayCapsuleV1,
    );

    return NextResponse.json({
      ok: true,
      registryAddress,
      report: {
        ...report,
        onChainRecord: report.onChainRecord
          ? {
              ...report.onChainRecord,
              circuitId: report.onChainRecord.circuitId.toString(),
              publishedAt: report.onChainRecord.publishedAt.toString(),
              blockNumber: report.onChainRecord.blockNumber.toString(),
              tapeoutChainId: report.onChainRecord.tapeoutChainId.toString(),
            }
          : null,
      },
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
