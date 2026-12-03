import { NextResponse } from "next/server";
import { createBuiltinMultiplayerDesyncScenario } from "@dsrn/demos/multiplayerGame";
import { VERIFIED_XLAYER_CIRCUITS } from "@dsrn/tapeout/constants";
import { getXLayerAdapter, readRegistryConfig } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const adapter = getXLayerAdapter();
    const deployment = await adapter.inspectDeployment();
    const {
      adapter: gameAdapter,
      initialState,
      events,
    } = createBuiltinMultiplayerDesyncScenario();
    const registry = readRegistryConfig();

    return NextResponse.json({
      ok: true,
      network: {
        chainId: deployment.chainId,
        blockNumber: deployment.blockNumber.toString(),
        processorFactory: deployment.processorFactory,
        factoryOwner: deployment.factoryOwner,
        factoryIsSealed: deployment.factoryIsSealed,
        factoryImplementation: deployment.factoryImplementation,
        circuitBeacon: deployment.circuitBeacon,
        circuitImplementation: deployment.circuitImplementation,
        cpuCount: deployment.cpuCount,
      },
      primaryCircuit: {
        label: VERIFIED_XLAYER_CIRCUITS.adder8.label,
        processorIndex: VERIFIED_XLAYER_CIRCUITS.adder8.processorIndex,
        processor: VERIFIED_XLAYER_CIRCUITS.adder8.processor,
        circuitId: VERIFIED_XLAYER_CIRCUITS.adder8.circuitId.toString(),
        nIn: VERIFIED_XLAYER_CIRCUITS.adder8.nIn,
        nOut: VERIFIED_XLAYER_CIRCUITS.adder8.nOut,
        nState: VERIFIED_XLAYER_CIRCUITS.adder8.nState,
        gateCount: VERIFIED_XLAYER_CIRCUITS.adder8.gateCount,
      },
      registry,
      builtinScenario: {
        scenario: gameAdapter.scenario,
        initialState,
        events,
        provenance: gameAdapter.describeProvenance(),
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

