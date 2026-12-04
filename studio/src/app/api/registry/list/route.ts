import { NextResponse } from "next/server";
import { getAddress, type Address } from "viem";
import { DsrnRegistryClient } from "@dsrn/registry/client";
import { createXLayerPublicClient } from "@dsrn/tapeout/adapter";
import { readRegistryConfig } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const overrideAddr = url.searchParams.get("address")?.trim();
    const config = readRegistryConfig();
    const targetAddrRaw = overrideAddr || config.address;

    if (!targetAddrRaw || !/^0x[0-9a-fA-F]{40}$/.test(targetAddrRaw)) {
      return NextResponse.json({
        ok: true,
        deployed: false,
        registryAddress: null,
        records: [],
      });
    }

    const registryAddress: Address = getAddress(targetAddrRaw);
    const publicClient = createXLayerPublicClient();
    const code = await publicClient.getCode({ address: registryAddress });
    if (!code || code === "0x") {
      return NextResponse.json({
        ok: false,
        deployed: false,
        registryAddress,
        error: `No contract bytecode found at ${registryAddress} on X Layer (196).`,
        records: [],
      });
    }

    const registry = new DsrnRegistryClient({
      address: registryAddress,
      publicClient,
    });

    const ids = await registry.listCapsuleIds();
    const records = await Promise.all(
      ids.map(async (id) => {
        const [rec, proof] = await Promise.all([
          registry.getCapsule(id),
          registry.getVerificationProofByBytes32(id),
        ]);
        return {
          capsuleIdBytes32: rec.capsuleIdBytes32,
          publisher: rec.publisher,
          manifestHash: rec.manifestHash,
          processor: rec.processor,
          circuitId: rec.circuitId.toString(),
          modelVersion: rec.modelVersion,
          parentCapsuleId: rec.parentCapsuleId,
          publishedAt: rec.publishedAt.toString(),
          blockNumber: rec.blockNumber.toString(),
          capsuleVersion: rec.capsuleVersion,
          tapeoutChainId: rec.tapeoutChainId.toString(),
          onChainProof: proof,
        };
      }),
    );

    return NextResponse.json({
      ok: true,
      deployed: true,
      registryAddress,
      records,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        deployed: false,
        error: err instanceof Error ? err.message : String(err),
        records: [],
      },
      { status: 500 },
    );
  }
}
