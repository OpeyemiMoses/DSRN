import { spawn, type ChildProcess } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  createPublicClient,
  createWalletClient,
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
import {
  DsrnRegistryClient,
  deployDsrnRegistry,
} from "../src/registry/index.js";
import { TapeOutXLayerAdapter } from "../src/tapeout/adapter.js";
import { xLayer } from "../src/tapeout/constants.js";
import { loadPrimaryAdder8Circuit } from "../src/models/boundedCounterTransition.js";

// Standard Foundry Anvil default account #0 (local ephemeral test chain only)
const ANVIL_TEST_PK =
  "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80" as const;
const ANVIL_PORT = 18545;
const ANVIL_URL = `http://127.0.0.1:${ANVIL_PORT}`;

async function waitForAnvil(url: string, timeoutMs = 10_000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "eth_chainId",
          params: [],
        }),
      });
      if (res.ok) return;
    } catch {
      // retry until ready
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Anvil failed to start on ${url} within ${timeoutMs}ms`);
}

describe("Gate 4 (Pre-OKB E2E) — Live X Layer TapeOut + Compiled DsrnRegistry on local Anvil (chainId 196)", () => {
  let anvilProc: ChildProcess | null = null;
  let registryAddress: Address;

  beforeAll(async () => {
    const anvilBin = join(homedir(), ".foundry", "bin", "anvil");
    anvilProc = spawn(
      anvilBin,
      ["--port", String(ANVIL_PORT), "--chain-id", "196", "--silent"],
      { stdio: "ignore" },
    );
    await waitForAnvil(ANVIL_URL);

    const account = privateKeyToAccount(ANVIL_TEST_PK);
    const publicClient = createPublicClient({
      chain: xLayer,
      transport: http(ANVIL_URL),
    });
    const walletClient = createWalletClient({
      account,
      chain: xLayer,
      transport: http(ANVIL_URL),
    });

    const deployed = await deployDsrnRegistry(walletClient, publicClient);
    registryAddress = deployed.address;
  });

  afterAll(() => {
    if (anvilProc && !anvilProc.killed) {
      anvilProc.kill("SIGTERM");
    }
  });

  it("executes the complete Capture -> Replay (live X Layer TapeOut) -> Capsule v1 -> Publish -> Read-back -> Verify -> Re-Replay journey", async () => {
    const account = privateKeyToAccount(ANVIL_TEST_PK);
    const localPublicClient = createPublicClient({
      chain: xLayer,
      transport: http(ANVIL_URL),
    });
    const localWalletClient = createWalletClient({
      account,
      chain: xLayer,
      transport: http(ANVIL_URL),
    });
    const registry = new DsrnRegistryClient({
      address: registryAddress,
      publicClient: localPublicClient,
      walletClient: localWalletClient,
    });

    // 1. Run built-in multiplayer desync scenario LIVE against X Layer mainnet TapeOut CPU[41] #6
    const { adapter, initialState, events } =
      createBuiltinMultiplayerDesyncScenario();
    const xlayer = new TapeOutXLayerAdapter();
    const loadedAdder8 = await loadPrimaryAdder8Circuit(xlayer);

    const liveReplay = await runReplay(adapter, initialState, events, {
      mode: "xlayer-live",
      adapter: xlayer,
      loadedAdder8,
    });
    expect(liveReplay.divergence.hasDivergence).toBe(true);
    expect(liveReplay.divergence.firstDivergentSequence).toBe(4);
    expect(liveReplay.tapeoutTraces.every((t) => t.verifiedBitForBit)).toBe(
      true,
    );

    // 2. Build Capsule v1, export to disk, and re-import with hash verification
    const capsuleV1 = buildCapsuleFromReplay<
      MultiplayerGameState,
      GameEventPayload
    >(liveReplay, {
      capsuleId: "dsrn-e2e-multiplayer-desync-root",
    });

    const tmpDir = mkdtempSync(join(tmpdir(), "dsrn-e2e-"));
    try {
      const capsulePath = join(tmpDir, "capsule-v1.json");
      exportCapsuleToFile(capsuleV1, capsulePath);
      const { capsule: importedCapsule, verification } =
        importCapsuleFromFile(capsulePath);
      expect(verification.valid).toBe(true);

      // 3. Publish commitment to compiled DsrnRegistry
      const published = await registry.publishCapsule(importedCapsule);
      expect(published.txHash).toMatch(/^0x[0-9a-f]{64}$/);
      expect(published.manifestHash).toBe(
        importedCapsule.integrity.manifest_hash,
      );

      // 4. Duplicate capsule ID must revert
      await expect(registry.publishCapsule(importedCapsule)).rejects.toThrow();

      // 5. Read back and independently verify imported capsule against onchain commitment
      const regVerification =
        await registry.verifyCapsuleAgainstRegistry(importedCapsule);
      expect(regVerification.verified).toBe(true);
      expect(regVerification.existsOnChain).toBe(true);
      expect(regVerification.checks).toEqual({
        manifestHashMatches: true,
        processorMatches: true,
        circuitIdMatches: true,
        modelVersionMatches: true,
        chainIdMatches: true,
      });
      expect(regVerification.onChainRecord?.capsuleVersion).toBe(1);
      expect(regVerification.onChainRecord?.tapeoutChainId).toBe(196n);

      // 6. Tampered offchain capsule must fail independent registry verification
      const tampered = structuredClone(importedCapsule);
      (
        tampered.observed as unknown as MultiplayerGameState
      ).clients.clientB.potions = 99;
      const tamperedCheck =
        await registry.verifyCapsuleAgainstRegistry(tampered);
      expect(tamperedCheck.verified).toBe(false);
      expect(tamperedCheck.checks.manifestHashMatches).toBe(false);

      // 7. Publish child v2 regression capsule (fixed scenario referencing root parent)
      const fixedEvents = events.map((e) => ({
        ...e,
        payload: { ...e.payload, duplicateDeliveryOnClientB: false },
      }));
      const fixedReplay = await runReplay(adapter, initialState, fixedEvents, {
        mode: "local-tap02",
        adapter: xlayer,
        loadedAdder8,
      });
      const capsuleV2 = buildCapsuleFromReplay<
        MultiplayerGameState,
        GameEventPayload
      >(fixedReplay, {
        capsuleId: "dsrn-e2e-multiplayer-desync-fixed-v2",
        parentCapsuleId: importedCapsule.capsule_id,
      });
      await registry.publishCapsule(capsuleV2);
      const childRecord = await registry.getCapsule(capsuleV2.capsule_id);
      expect(childRecord.capsuleVersion).toBe(2);
      expect(childRecord.parentCapsuleId).toBe(published.capsuleIdBytes32);
      expect(await registry.listCapsuleIds()).toHaveLength(2);

      // 8. Independently re-replay the imported capsule and confirm identical deterministic result
      const reReplay = await verifyAndReplayCapsule(
        importedCapsule as ReplayCapsuleV1<
          MultiplayerGameState,
          GameEventPayload
        >,
        adapter,
        {
          mode: "local-tap02",
          adapter: xlayer,
          loadedAdder8,
        },
      );
      expect(reReplay.deterministicMatch).toBe(true);
      expect(reReplay.divergenceMatches).toBe(true);
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
