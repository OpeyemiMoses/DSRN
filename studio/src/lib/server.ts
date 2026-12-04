import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { getAddress, type Address } from "viem";
import {
  TapeOutXLayerAdapter,
  type LoadedOnChainCircuit,
} from "@dsrn/tapeout/adapter";
import { VERIFIED_XLAYER_CIRCUITS } from "@dsrn/tapeout/constants";
import {
  loadDsrnAdder32Circuit,
  loadPrimaryAdder8Circuit,
} from "@dsrn/models/boundedCounterTransition";

export interface RegistryConfigInfo {
  deployed: boolean;
  address: Address | null;
  txHash: string | null;
  blockNumber: string | null;
  explorerUrl: string | null;
  source: "env" | "fixture" | "none";
}

type CachedCircuitEntry = {
  loaded: LoadedOnChainCircuit;
  fetchedAtMs: number;
};

let cachedAdder8: CachedCircuitEntry | null = null;
let cachedAdder32: CachedCircuitEntry | null = null;
let cachedAlu4: CachedCircuitEntry | null = null;
let cachedStatefulRefLatch: CachedCircuitEntry | null = null;

const CIRCUIT_CACHE_TTL_MS = 60_000;

export function getXLayerAdapter(): TapeOutXLayerAdapter {
  return new TapeOutXLayerAdapter();
}

export async function getCachedAdder8Circuit(
  adapter: TapeOutXLayerAdapter,
  forceRefresh = false,
): Promise<LoadedOnChainCircuit> {
  const now = Date.now();
  if (
    !forceRefresh &&
    cachedAdder8 &&
    now - cachedAdder8.fetchedAtMs < CIRCUIT_CACHE_TTL_MS
  ) {
    return cachedAdder8.loaded;
  }
  const loaded = await loadPrimaryAdder8Circuit(adapter);
  cachedAdder8 = { loaded, fetchedAtMs: now };
  return loaded;
}

export async function getCachedAdder32Circuit(
  adapter: TapeOutXLayerAdapter,
  forceRefresh = false,
): Promise<LoadedOnChainCircuit> {
  const now = Date.now();
  if (
    !forceRefresh &&
    cachedAdder32 &&
    now - cachedAdder32.fetchedAtMs < CIRCUIT_CACHE_TTL_MS
  ) {
    return cachedAdder32.loaded;
  }
  const loaded = await loadDsrnAdder32Circuit(adapter);
  cachedAdder32 = { loaded, fetchedAtMs: now };
  return loaded;
}

export async function getCachedAlu4Circuit(
  adapter: TapeOutXLayerAdapter,
  forceRefresh = false,
): Promise<LoadedOnChainCircuit> {
  const now = Date.now();
  if (
    !forceRefresh &&
    cachedAlu4 &&
    now - cachedAlu4.fetchedAtMs < CIRCUIT_CACHE_TTL_MS
  ) {
    return cachedAlu4.loaded;
  }
  const loaded = await adapter.loadCircuitFromChain(
    VERIFIED_XLAYER_CIRCUITS.alu4.processor,
    VERIFIED_XLAYER_CIRCUITS.alu4.circuitId,
  );
  cachedAlu4 = { loaded, fetchedAtMs: now };
  return loaded;
}

export async function getCachedStatefulRefLatchCircuit(
  adapter: TapeOutXLayerAdapter,
  forceRefresh = false,
): Promise<LoadedOnChainCircuit> {
  const now = Date.now();
  if (
    !forceRefresh &&
    cachedStatefulRefLatch &&
    now - cachedStatefulRefLatch.fetchedAtMs < CIRCUIT_CACHE_TTL_MS
  ) {
    return cachedStatefulRefLatch.loaded;
  }
  const loaded = await adapter.loadCircuitFromChain(
    VERIFIED_XLAYER_CIRCUITS.statefulRefLatch.processor,
    VERIFIED_XLAYER_CIRCUITS.statefulRefLatch.circuitId,
  );
  cachedStatefulRefLatch = { loaded, fetchedAtMs: now };
  return loaded;
}

export function readRegistryConfig(): RegistryConfigInfo {
  const envAddr = process.env.NEXT_PUBLIC_DSRN_REGISTRY_ADDRESS?.trim();
  if (envAddr && /^0x[0-9a-fA-F]{40}$/.test(envAddr)) {
    const addr = getAddress(envAddr);
    return {
      deployed: true,
      address: addr,
      txHash: null,
      blockNumber: null,
      explorerUrl: `https://www.oklink.com/xlayer/address/${addr}`,
      source: "env",
    };
  }

  const fixturePath = resolve(
    process.cwd(),
    "..",
    "fixtures",
    "xlayer-registry-deployment.json",
  );
  if (existsSync(fixturePath)) {
    try {
      const parsed = JSON.parse(readFileSync(fixturePath, "utf8")) as {
        registryAddress?: string;
        txHash?: string;
        blockNumber?: string;
        explorerUrl?: string;
      };
      if (
        parsed.registryAddress &&
        /^0x[0-9a-fA-F]{40}$/.test(parsed.registryAddress)
      ) {
        const addr = getAddress(parsed.registryAddress);
        return {
          deployed: true,
          address: addr,
          txHash: parsed.txHash ?? null,
          blockNumber: parsed.blockNumber ?? null,
          explorerUrl:
            parsed.explorerUrl ??
            `https://www.oklink.com/xlayer/address/${addr}`,
          source: "fixture",
        };
      }
    } catch {
      // fall through
    }
  }

  // Verified live X Layer Mainnet DsrnRegistry v2 fallback when env/fixture is absent in serverless bundles
  const fallbackAddr = getAddress(
    "0x7E452B675A9BF990E838019A58C0f553F3826ff6",
  );
  return {
    deployed: true,
    address: fallbackAddr,
    txHash:
      "0xed6f30835002533025cea1ac8f64c4c503af068de3a348517997c6ebff52b271",
    blockNumber: "77621484",
    explorerUrl: `https://www.oklink.com/xlayer/address/${fallbackAddr}`,
    source: "fixture",
  };
}
