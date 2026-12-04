"use client";

import {
  createPublicClient,
  createWalletClient,
  custom,
  getAddress,
  http,
  zeroHash,
  type Address,
} from "viem";
import { DSRN_REGISTRY_ABI } from "@dsrn/registry/abi";
import { xLayer, XLAYER_CHAIN_ID } from "@dsrn/tapeout/constants";
import type { ReplayCapsuleV1 } from "@dsrn/capsule/schema";

export interface Eip1193Provider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: string, listener: (...args: unknown[]) => void) => void;
  removeListener?: (
    event: string,
    listener: (...args: unknown[]) => void,
  ) => void;
  isOkxWallet?: boolean;
  isOKExWallet?: boolean;
  isPhantom?: boolean;
  isMetaMask?: boolean;
  isRabby?: boolean;
  isCoinbaseWallet?: boolean;
  providers?: Eip1193Provider[];
}

export interface DetectedWalletProvider {
  id: string;
  name: string;
  rdns: string;
  icon?: string;
  provider: Eip1193Provider;
  isOkx: boolean;
}

interface Eip6963ProviderDetail {
  info: {
    uuid: string;
    name: string;
    icon?: string;
    rdns: string;
  };
  provider: Eip1193Provider;
}

interface Eip6963AnnounceEvent extends Event {
  detail: Eip6963ProviderDetail;
}

declare global {
  interface Window {
    ethereum?: Eip1193Provider;
    okxwallet?: Eip1193Provider;
  }
}

const STORAGE_PROVIDER_ID_KEY = "dsrn.wallet.providerId";

const eip6963Registry = new Map<string, DetectedWalletProvider>();
let discoveryInitialized = false;
let activeWallet: DetectedWalletProvider | null = null;
const discoveryListeners = new Set<() => void>();

function notifyDiscoveryListeners(): void {
  for (const listener of discoveryListeners) {
    listener();
  }
}

function isOkxMatch(rdns: string, name: string, provider?: Eip1193Provider): boolean {
  const r = rdns.toLowerCase();
  const n = name.toLowerCase();
  return (
    r.includes("okex") ||
    r.includes("okx") ||
    n.includes("okx") ||
    n.includes("okex") ||
    Boolean(provider?.isOkxWallet || provider?.isOKExWallet)
  );
}

function inferLegacyWalletMeta(provider: Eip1193Provider): {
  id: string;
  name: string;
  rdns: string;
  isOkx: boolean;
} {
  if (provider.isOkxWallet || provider.isOKExWallet) {
    return {
      id: "com.okex.wallet",
      name: "OKX Wallet",
      rdns: "com.okex.wallet",
      isOkx: true,
    };
  }
  if (provider.isRabby) {
    return { id: "io.rabby", name: "Rabby Wallet", rdns: "io.rabby", isOkx: false };
  }
  if (provider.isPhantom) {
    return { id: "app.phantom", name: "Phantom", rdns: "app.phantom", isOkx: false };
  }
  if (provider.isCoinbaseWallet) {
    return {
      id: "com.coinbase.wallet",
      name: "Coinbase Wallet",
      rdns: "com.coinbase.wallet",
      isOkx: false,
    };
  }
  if (provider.isMetaMask) {
    return { id: "io.metamask", name: "MetaMask", rdns: "io.metamask", isOkx: false };
  }
  return {
    id: "injected.ethereum",
    name: "Browser Wallet",
    rdns: "injected.ethereum",
    isOkx: false,
  };
}

function walletSortRank(w: DetectedWalletProvider): number {
  if (w.isOkx) return 0;
  const r = w.rdns.toLowerCase();
  if (r.includes("metamask")) return 1;
  if (r.includes("rabby")) return 2;
  if (r.includes("coinbase")) return 3;
  if (r.includes("phantom")) return 4;
  return 5;
}

/**
 * Starts EIP-6963 multi-wallet discovery so OKX Wallet, MetaMask, Phantom, Rabby,
 * etc. are all detected cleanly even when Phantom hijacks `window.ethereum`.
 */
export function startWalletDiscovery(onChange?: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  if (onChange) {
    discoveryListeners.add(onChange);
  }

  if (!discoveryInitialized) {
    discoveryInitialized = true;
    window.addEventListener("eip6963:announceProvider", (rawEvent: Event) => {
      const event = rawEvent as Eip6963AnnounceEvent;
      const detail = event.detail;
      if (!detail?.provider || !detail.info?.rdns) return;
      const rdns = detail.info.rdns;
      const name = detail.info.name || rdns;
      eip6963Registry.set(rdns, {
        id: rdns,
        name,
        rdns,
        icon: detail.info.icon,
        provider: detail.provider,
        isOkx: isOkxMatch(rdns, name, detail.provider),
      });
      notifyDiscoveryListeners();
    });
  }

  window.dispatchEvent(new Event("eip6963:requestProvider"));

  return () => {
    if (onChange) {
      discoveryListeners.delete(onChange);
    }
  };
}

/**
 * Returns every detected EVM browser wallet (EIP-6963 + dedicated `window.okxwallet`
 * + legacy `window.ethereum.providers` / `window.ethereum`), deduplicated and
 * sorted with OKX Wallet first.
 */
export function getDetectedWallets(): DetectedWalletProvider[] {
  if (typeof window === "undefined") return [];

  const list: DetectedWalletProvider[] = [];
  const seenIds = new Set<string>();
  const seenProviders = new Set<Eip1193Provider>();

  const pushUnique = (entry: DetectedWalletProvider) => {
    if (seenProviders.has(entry.provider)) return;
    if (seenIds.has(entry.id)) return;
    seenIds.add(entry.id);
    seenProviders.add(entry.provider);
    list.push(entry);
  };

  // 1. EIP-6963 announced providers (most reliable, includes real icons & avoids hijacking)
  for (const entry of eip6963Registry.values()) {
    pushUnique(entry);
  }

  // 2. Dedicated OKX Wallet injection (`window.okxwallet`) — immune to Phantom hijacking `window.ethereum`
  if (window.okxwallet && typeof window.okxwallet.request === "function") {
    const alreadyHasOkx = list.some((w) => w.isOkx);
    if (!alreadyHasOkx) {
      pushUnique({
        id: "com.okex.wallet",
        name: "OKX Wallet",
        rdns: "com.okex.wallet",
        provider: window.okxwallet,
        isOkx: true,
      });
    }
  }

  // 3. Legacy `window.ethereum.providers` array (multi-wallet environments)
  if (window.ethereum && Array.isArray(window.ethereum.providers)) {
    for (const p of window.ethereum.providers) {
      if (!p || typeof p.request !== "function") continue;
      const meta = inferLegacyWalletMeta(p);
      pushUnique({ ...meta, provider: p });
    }
  }

  // 4. Legacy single `window.ethereum` fallback
  if (window.ethereum && typeof window.ethereum.request === "function") {
    const meta = inferLegacyWalletMeta(window.ethereum);
    pushUnique({ ...meta, provider: window.ethereum });
  }

  return list.sort((a, b) => walletSortRank(a) - walletSortRank(b));
}

export function hasInjectedWallet(): boolean {
  return getDetectedWallets().length > 0;
}

export function setActiveWalletProvider(wallet: DetectedWalletProvider | null): void {
  activeWallet = wallet;
  if (typeof window === "undefined") return;
  try {
    if (wallet) {
      sessionStorage.setItem(STORAGE_PROVIDER_ID_KEY, wallet.id);
    } else {
      sessionStorage.removeItem(STORAGE_PROVIDER_ID_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function getActiveWalletProvider(): DetectedWalletProvider | null {
  const wallets = getDetectedWallets();
  if (wallets.length === 0) return null;

  if (activeWallet) {
    const match = wallets.find(
      (w) => w.id === activeWallet!.id || w.provider === activeWallet!.provider,
    );
    if (match) return match;
  }

  if (typeof window !== "undefined") {
    try {
      const savedId = sessionStorage.getItem(STORAGE_PROVIDER_ID_KEY);
      if (savedId) {
        const saved = wallets.find((w) => w.id === savedId);
        if (saved) {
          activeWallet = saved;
          return saved;
        }
      }
    } catch {
      // ignore
    }
  }

  // Default preference: OKX Wallet first (since wallets are sorted with OKX at index 0)
  return wallets[0] ?? null;
}

export async function connectBrowserWallet(
  chosen?: DetectedWalletProvider,
): Promise<{
  address: Address;
  chainId: number;
  wallet: DetectedWalletProvider;
}> {
  const wallet = chosen ?? getActiveWalletProvider();
  if (!wallet) {
    throw new Error(
      "No EVM browser wallet detected. Install OKX Wallet or MetaMask to sign X Layer transactions.",
    );
  }

  setActiveWalletProvider(wallet);

  const accounts = (await wallet.provider.request({
    method: "eth_requestAccounts",
  })) as string[];

  if (!accounts || accounts.length === 0) {
    throw new Error(`${wallet.name} connection returned no accounts.`);
  }

  const chainHex = (await wallet.provider.request({
    method: "eth_chainId",
  })) as string;

  return {
    address: getAddress(accounts[0]!),
    chainId: Number.parseInt(chainHex, 16),
    wallet,
  };
}

export async function ensureXLayerChain(
  chosen?: DetectedWalletProvider,
): Promise<void> {
  const wallet = chosen ?? getActiveWalletProvider();
  if (!wallet) {
    throw new Error("No EVM browser wallet detected.");
  }
  const targetHex = `0x${XLAYER_CHAIN_ID.toString(16)}`;
  try {
    await wallet.provider.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: targetHex }],
    });
  } catch (err: unknown) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? (err as { code?: number }).code
        : undefined;
    if (code === 4902) {
      await wallet.provider.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: targetHex,
            chainName: "X Layer Mainnet",
            nativeCurrency: { name: "OKB", symbol: "OKB", decimals: 18 },
            rpcUrls: ["https://rpc.xlayer.tech", "https://xlayer.drpc.org"],
            blockExplorerUrls: ["https://www.oklink.com/xlayer"],
          },
        ],
      });
    } else {
      throw err;
    }
  }
}

export async function publishCapsuleWithBrowserWallet(params: {
  registryAddress: Address;
  capsule: ReplayCapsuleV1;
  capsuleIdBytes32: `0x${string}`;
  parentCapsuleIdBytes32?: `0x${string}`;
}): Promise<{ txHash: `0x${string}`; blockNumber: string }> {
  const wallet = getActiveWalletProvider();
  if (!wallet) {
    throw new Error("No EVM browser wallet detected.");
  }

  await ensureXLayerChain(wallet);
  const { address: account } = await connectBrowserWallet(wallet);

  const walletClient = createWalletClient({
    account,
    chain: xLayer,
    transport: custom(wallet.provider),
  });

  const publicClient = createPublicClient({
    chain: xLayer,
    transport: http("https://xlayer.drpc.org"),
  });

  const modelVersion = Number.parseInt(
    params.capsule.reference_model.model_version,
    10,
  );

  const txHash = await walletClient.writeContract({
    address: getAddress(params.registryAddress),
    abi: DSRN_REGISTRY_ABI,
    functionName: "publishCapsule",
    args: [
      params.capsuleIdBytes32,
      params.capsule.integrity.manifest_hash,
      getAddress(params.capsule.reference_model.processor),
      BigInt(params.capsule.reference_model.circuit_id),
      modelVersion,
      params.parentCapsuleIdBytes32 ?? zeroHash,
    ],
    account,
    chain: xLayer,
  });

  const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
  if (receipt.status !== "success") {
    throw new Error(`publishCapsule transaction reverted (${txHash})`);
  }

  return {
    txHash,
    blockNumber: receipt.blockNumber.toString(),
  };
}
