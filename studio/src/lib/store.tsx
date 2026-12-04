"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { Address } from "viem";
import type {
  StoredCapsuleEntry,
  StudioStatusPayload,
} from "@/lib/studioTypes";
import {
  connectBrowserWallet,
  ensureXLayerChain,
  hasInjectedWallet,
} from "@/lib/wallet";

const STORAGE_CAPSULES_KEY = "dsrn.studio.capsules.v1";
const STORAGE_REGISTRY_KEY = "dsrn.studio.registryOverride.v1";

interface StudioContextValue {
  status: StudioStatusPayload | null;
  statusLoading: boolean;
  statusError: string | null;
  refreshStatus: () => Promise<void>;

  capsules: StoredCapsuleEntry[];
  saveCapsule: (entry: StoredCapsuleEntry) => void;
  markCapsulePublished: (
    capsuleId: string,
    txHash: `0x${string}`,
    registryAddress: `0x${string}`,
  ) => void;
  removeCapsule: (capsuleId: string) => void;
  clearCapsules: () => void;
  getCapsuleById: (capsuleId: string) => StoredCapsuleEntry | undefined;

  effectiveRegistryAddress: `0x${string}` | null;
  registryOverride: string;
  setRegistryOverride: (addr: string) => void;

  walletAddress: Address | null;
  walletChainId: number | null;
  walletError: string | null;
  walletAvailable: boolean;
  connectWallet: () => Promise<void>;
  disconnectWallet: () => void;
  switchToXLayer: () => Promise<void>;
}

const StudioContext = createContext<StudioContextValue | null>(null);

export function StudioProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<StudioStatusPayload | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [statusError, setStatusError] = useState<string | null>(null);

  const [capsules, setCapsules] = useState<StoredCapsuleEntry[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const [registryOverride, setRegistryOverrideState] = useState("");

  const [walletAddress, setWalletAddress] = useState<Address | null>(null);
  const [walletChainId, setWalletChainId] = useState<number | null>(null);
  const [walletError, setWalletError] = useState<string | null>(null);
  const [walletAvailable, setWalletAvailable] = useState(false);

  const refreshStatus = useCallback(async () => {
    setStatusLoading(true);
    setStatusError(null);
    try {
      const res = await fetch("/api/status", { cache: "no-store" });
      const data = (await res.json()) as StudioStatusPayload;
      if (!res.ok || !data.ok) {
        throw new Error(data.error || `Status request failed (${res.status})`);
      }
      setStatus(data);
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : String(err));
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    const available = hasInjectedWallet();
    setWalletAvailable(available);
    try {
      const raw = localStorage.getItem(STORAGE_CAPSULES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StoredCapsuleEntry[];
        if (Array.isArray(parsed)) setCapsules(parsed);
      }
      const savedReg = localStorage.getItem(STORAGE_REGISTRY_KEY);
      if (savedReg) setRegistryOverrideState(savedReg);
    } catch {
      // ignore corrupted storage
    }
    setHydrated(true);
    void refreshStatus();

    if (!available || !window.ethereum) return;
    const eth = window.ethereum;

    // Silently restore an already-connected wallet unless user explicitly disconnected
    void (async () => {
      try {
        if (sessionStorage.getItem("dsrn.wallet.disconnected") === "1") return;
        const accounts = (await eth.request({
          method: "eth_accounts",
        })) as string[];
        if (accounts && accounts.length > 0 && accounts[0]) {
          const chainHex = (await eth.request({
            method: "eth_chainId",
          })) as string;
          setWalletAddress(accounts[0] as Address);
          setWalletChainId(Number.parseInt(chainHex, 16));
        }
      } catch {
        // ignore silent restore errors
      }
    })();

    const onAccountsChanged = (accs: unknown) => {
      const list = Array.isArray(accs) ? (accs as string[]) : [];
      if (list.length === 0 || !list[0]) {
        setWalletAddress(null);
      } else {
        setWalletAddress(list[0] as Address);
      }
    };
    const onChainChanged = (chainHex: unknown) => {
      if (typeof chainHex === "string") {
        setWalletChainId(Number.parseInt(chainHex, 16));
      }
    };

    eth.on?.("accountsChanged", onAccountsChanged);
    eth.on?.("chainChanged", onChainChanged);
    return () => {
      eth.removeListener?.("accountsChanged", onAccountsChanged);
      eth.removeListener?.("chainChanged", onChainChanged);
    };
  }, [refreshStatus]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_CAPSULES_KEY, JSON.stringify(capsules));
    } catch {
      // ignore storage quota errors
    }
  }, [capsules, hydrated]);

  const setRegistryOverride = useCallback((addr: string) => {
    const trimmed = addr.trim();
    setRegistryOverrideState(trimmed);
    try {
      if (trimmed) {
        localStorage.setItem(STORAGE_REGISTRY_KEY, trimmed);
      } else {
        localStorage.removeItem(STORAGE_REGISTRY_KEY);
      }
    } catch {
      // ignore
    }
  }, []);

  const saveCapsule = useCallback((entry: StoredCapsuleEntry) => {
    setCapsules((prev) => {
      const filtered = prev.filter(
        (c) => c.capsule.capsule_id !== entry.capsule.capsule_id,
      );
      return [entry, ...filtered];
    });
  }, []);

  const markCapsulePublished = useCallback(
    (
      capsuleId: string,
      txHash: `0x${string}`,
      registryAddress: `0x${string}`,
    ) => {
      setCapsules((prev) =>
        prev.map((c) =>
          c.capsule.capsule_id === capsuleId
            ? {
                ...c,
                publishedTxHash: txHash,
                publishedRegistry: registryAddress,
              }
            : c,
        ),
      );
    },
    [],
  );

  const removeCapsule = useCallback((capsuleId: string) => {
    setCapsules((prev) =>
      prev.filter((c) => c.capsule.capsule_id !== capsuleId),
    );
  }, []);

  const clearCapsules = useCallback(() => {
    setCapsules([]);
  }, []);

  const getCapsuleById = useCallback(
    (capsuleId: string) =>
      capsules.find((c) => c.capsule.capsule_id === capsuleId),
    [capsules],
  );

  const connectWallet = useCallback(async () => {
    setWalletError(null);
    try {
      sessionStorage.removeItem("dsrn.wallet.disconnected");
      const res = await connectBrowserWallet();
      setWalletAddress(res.address);
      setWalletChainId(res.chainId);
      if (res.chainId !== 196) {
        try {
          await ensureXLayerChain();
          const refreshed = await connectBrowserWallet();
          setWalletAddress(refreshed.address);
          setWalletChainId(refreshed.chainId);
        } catch {
          // Keep connected state so user sees Switch to X Layer (196) prompt
        }
      }
    } catch (err) {
      setWalletError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  const disconnectWallet = useCallback(() => {
    setWalletAddress(null);
    setWalletChainId(null);
    setWalletError(null);
    try {
      sessionStorage.setItem("dsrn.wallet.disconnected", "1");
    } catch {
      // ignore
    }
  }, []);

  const switchToXLayer = useCallback(async () => {
    setWalletError(null);
    try {
      await ensureXLayerChain();
      const res = await connectBrowserWallet();
      setWalletAddress(res.address);
      setWalletChainId(res.chainId);
    } catch (err) {
      setWalletError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  const effectiveRegistryAddress = useMemo<`0x${string}` | null>(() => {
    if (/^0x[0-9a-fA-F]{40}$/.test(registryOverride)) {
      return registryOverride as `0x${string}`;
    }
    return status?.registry.address ?? null;
  }, [registryOverride, status]);

  const value = useMemo<StudioContextValue>(
    () => ({
      status,
      statusLoading,
      statusError,
      refreshStatus,
      capsules,
      saveCapsule,
      markCapsulePublished,
      removeCapsule,
      clearCapsules,
      getCapsuleById,
      effectiveRegistryAddress,
      registryOverride,
      setRegistryOverride,
      walletAddress,
      walletChainId,
      walletError,
      walletAvailable,
      connectWallet,
      disconnectWallet,
      switchToXLayer,
    }),
    [
      status,
      statusLoading,
      statusError,
      refreshStatus,
      capsules,
      saveCapsule,
      markCapsulePublished,
      removeCapsule,
      clearCapsules,
      getCapsuleById,
      effectiveRegistryAddress,
      registryOverride,
      setRegistryOverride,
      walletAddress,
      walletChainId,
      walletError,
      walletAvailable,
      connectWallet,
      disconnectWallet,
      switchToXLayer,
    ],
  );

  return (
    <StudioContext.Provider value={value}>{children}</StudioContext.Provider>
  );
}

export function useStudio(): StudioContextValue {
  const ctx = useContext(StudioContext);
  if (!ctx) {
    throw new Error("useStudio must be used inside StudioProvider");
  }
  return ctx;
}
