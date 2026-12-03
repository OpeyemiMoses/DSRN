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

interface Eip1193Provider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: string, listener: (...args: unknown[]) => void) => void;
  removeListener?: (
    event: string,
    listener: (...args: unknown[]) => void,
  ) => void;
}

declare global {
  interface Window {
    ethereum?: Eip1193Provider;
  }
}

export function hasInjectedWallet(): boolean {
  return typeof window !== "undefined" && Boolean(window.ethereum);
}

export async function connectBrowserWallet(): Promise<{
  address: Address;
  chainId: number;
}> {
  if (!hasInjectedWallet() || !window.ethereum) {
    throw new Error(
      "No EVM browser wallet detected. Install OKX Wallet or MetaMask to sign X Layer transactions.",
    );
  }

  const accounts = (await window.ethereum.request({
    method: "eth_requestAccounts",
  })) as string[];

  if (!accounts || accounts.length === 0) {
    throw new Error("Wallet connection returned no accounts.");
  }

  const chainHex = (await window.ethereum.request({
    method: "eth_chainId",
  })) as string;

  return {
    address: getAddress(accounts[0]!),
    chainId: Number.parseInt(chainHex, 16),
  };
}

export async function ensureXLayerChain(): Promise<void> {
  if (!hasInjectedWallet() || !window.ethereum) {
    throw new Error("No EVM browser wallet detected.");
  }
  const targetHex = `0x${XLAYER_CHAIN_ID.toString(16)}`;
  try {
    await window.ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: targetHex }],
    });
  } catch (err: unknown) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? (err as { code?: number }).code
        : undefined;
    if (code === 4902) {
      await window.ethereum.request({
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
  if (!hasInjectedWallet() || !window.ethereum) {
    throw new Error("No EVM browser wallet detected.");
  }

  await ensureXLayerChain();
  const { address: account } = await connectBrowserWallet();

  const walletClient = createWalletClient({
    account,
    chain: xLayer,
    transport: custom(window.ethereum),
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
