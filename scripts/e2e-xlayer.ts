import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  createWalletClient,
  fallback,
  getAddress,
  http,
  type Address,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import {
  buildCapsuleFromReplay,
  exportCapsuleToFile,
  importCapsuleFromFile,
  verifyAndReplayCapsule,
  type ReplayCapsuleV1,
} from "../src/capsule/index.js";
import { runReplay } from "../src/core/index.js";
import {
  createBuiltinMultiplayerDesyncScenario,
  type GameEventPayload,
  type MultiplayerGameState,
} from "../src/demos/multiplayerGame.js";
import { DsrnRegistryClient } from "../src/registry/index.js";
import {
  TapeOutXLayerAdapter,
  createXLayerPublicClient,
  getConfiguredRpcUrls,
} from "../src/tapeout/adapter.js";
import { XLAYER_CHAIN_ID, xLayer } from "../src/tapeout/constants.js";
import { loadPrimaryAdder8Circuit } from "../src/models/boundedCounterTransition.js";

function resolveRegistryAddress(): Address {
  const envAddr = process.env.DSRN_REGISTRY_ADDRESS?.trim();
  if (envAddr) return getAddress(envAddr);

  const deploymentFile = resolve("fixtures/xlayer-registry-deployment.json");
  if (existsSync(deploymentFile)) {
    const parsed = JSON.parse(readFileSync(deploymentFile, "utf8")) as {
      registryAddress?: string;
    };
    if (parsed.registryAddress) return getAddress(parsed.registryAddress);
  }
  throw new Error(
    "Missing DSRN_REGISTRY_ADDRESS env var and fixtures/xlayer-registry-deployment.json not found. Run npm run deploy:xlayer first.",
  );
}

async function main() {
  const pk = process.env.DEPLOYER_PRIVATE_KEY?.trim() as
    | `0x${string}`
    | undefined;
  if (!pk || !/^0x[0-9a-fA-F]{64}$/.test(pk)) {
    throw new Error(
      "Missing or invalid DEPLOYER_PRIVATE_KEY env var (expected 0x-prefixed 32-byte hex).",
    );
  }

  const registryAddress = resolveRegistryAddress();
  const account = privateKeyToAccount(pk);
  const publicClient = createXLayerPublicClient();
  const urls = getConfiguredRpcUrls();
  const walletClient = createWalletClient({
    account,
    chain: xLayer,
    transport: fallback(
      urls.map((url) => http(url, { timeout: 20_000, retryCount: 2 })),
      { rank: false },
    ),
  });

  const xlayer = new TapeOutXLayerAdapter();
  const loadedAdder8 = await loadPrimaryAdder8Circuit(xlayer);
  const { adapter, initialState, events } =
    createBuiltinMultiplayerDesyncScenario();

  console.log(
    `1. Running live X Layer TapeOut replay via CPU[41] #6 at block ${loadedAdder8.blockNumber}...`,
  );
  const replay = await runReplay(adapter, initialState, events, {
    mode: "xlayer-live",
    adapter: xlayer,
    loadedAdder8,
  });

  console.log(
    `   First divergence: event #${replay.divergence.firstDivergentSequence} (${replay.divergence.firstDivergentEventId})`,
  );

  const capsuleId = `dsrn-xlayer-demo-${Date.now()}`;
  const capsule = buildCapsuleFromReplay<
    MultiplayerGameState,
    GameEventPayload
  >(replay, { capsuleId });

  const capsulePath = resolve("fixtures/demo-capsule-v1.json");
  exportCapsuleToFile(capsule, capsulePath);
  const { capsule: imported } = importCapsuleFromFile(capsulePath);
  console.log(
    `2. Exported & re-imported Capsule v1 (${capsulePath}), manifestHash=${imported.integrity.manifest_hash}`,
  );

  const registry = new DsrnRegistryClient({
    address: registryAddress,
    publicClient,
    walletClient,
  });

  console.log(`3. Publishing capsule commitment to X Layer DsrnRegistry (${registryAddress})...`);
  const published = await registry.publishCapsule(imported);
  console.log(`   Tx hash: ${published.txHash} (block ${published.blockNumber})`);

  console.log("4. Reading back from X Layer and independently verifying...");
  const regVerification =
    await registry.verifyCapsuleAgainstRegistry(imported);
  if (!regVerification.verified) {
    throw new Error(
      `Registry verification failed: ${regVerification.errors.join("; ")}`,
    );
  }

  console.log("5. Re-replaying imported capsule against live X Layer TapeOut...");
  const reReplay = await verifyAndReplayCapsule(
    imported as ReplayCapsuleV1<MultiplayerGameState, GameEventPayload>,
    adapter,
    {
      mode: "xlayer-live",
      adapter: xlayer,
      loadedAdder8,
    },
  );
  if (!reReplay.deterministicMatch) {
    throw new Error("Re-replay did not deterministically match imported capsule");
  }

  const proof = {
    verifiedAt: new Date().toISOString(),
    chainId: XLAYER_CHAIN_ID,
    registryAddress,
    capsuleId: imported.capsule_id,
    capsuleIdBytes32: published.capsuleIdBytes32,
    manifestHash: imported.integrity.manifest_hash,
    publishTxHash: published.txHash,
    publishBlockNumber: published.blockNumber.toString(),
    tapeoutProcessor: imported.reference_model.processor,
    tapeoutCircuitId: imported.reference_model.circuit_id,
    tapeoutPinnedBlock: imported.reference_model.block_number,
    registryVerification: {
      verified: regVerification.verified,
      checks: regVerification.checks,
    },
    reReplayDeterministicMatch: reReplay.deterministicMatch,
  };

  const proofPath = resolve("fixtures/xlayer-e2e-proof.json");
  writeFileSync(proofPath, JSON.stringify(proof, null, 2) + "\n", "utf8");
  console.log(`Live X Layer E2E verified! Saved proof to ${proofPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
