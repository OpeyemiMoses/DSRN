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
  getActiveWalletProvider,
  getDetectedWallets,
  setActiveWalletProvider,
  startWalletDiscovery,
  type DetectedWalletProvider,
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
  walletName: string | null;
  walletError: string | null;
  walletAvailable: boolean;
  detectedWallets: DetectedWalletProvider[];
  walletPickerOpen: boolean;
  openWalletPicker: () => void;
  closeWalletPicker: () => void;
  connectWallet: () => Promise<void>;
  connectWalletWithProvider: (wallet: DetectedWalletProvider) => Promise<void>;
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
  const [walletName, setWalletName] = useState<string | null>(null);
  const [activeProvider, setActiveProvider] =
    useState<DetectedWalletProvider | null>(null);
  const [walletError, setWalletError] = useState<string | null>(null);
  const [detectedWallets, setDetectedWallets] = useState<
    DetectedWalletProvider[]
  >([]);
  const [walletPickerOpen, setWalletPickerOpen] = useState(false);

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

  // Hydrate local workspace storage & discover EIP-6963 / OKX / injected wallets
  useEffect(() => {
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

    const syncWallets = () => {
      const list = getDetectedWallets();
      setDetectedWallets(list);
    };

    const stopDiscovery = startWalletDiscovery(syncWallets);
    syncWallets();

    // Silently restore previously connected wallet (using saved providerId / OKX first)
    const timer = window.setTimeout(() => {
      syncWallets();
      if (sessionStorage.getItem("dsrn.wallet.disconnected") === "1") return;
      const preferred = getActiveWalletProvider();
      if (!preferred) return;
      void (async () => {
        try {
          const accounts = (await preferred.provider.request({
            method: "eth_accounts",
          })) as string[];
          if (accounts && accounts.length > 0 && accounts[0]) {
            const chainHex = (await preferred.provider.request({
              method: "eth_chainId",
            })) as string;
            setActiveWalletProvider(preferred);
            setActiveProvider(preferred);
            setWalletName(preferred.name);
            setWalletAddress(accounts[0] as Address);
            setWalletChainId(Number.parseInt(chainHex, 16));
          }
        } catch {
          // ignore silent restore errors
        }
      })();
    }, 150);

    return () => {
      window.clearTimeout(timer);
      stopDiscovery();
    };
  }, [refreshStatus]);

  // Subscribe to accountsChanged / chainChanged on the actively selected wallet provider
  useEffect(() => {
    if (!activeProvider) return;
    const eth = activeProvider.provider;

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
  }, [activeProvider]);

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

  const openWalletPicker = useCallback(() => {
    setWalletError(null);
    setDetectedWallets(getDetectedWallets());
    setWalletPickerOpen(true);
  }, []);

  const closeWalletPicker = useCallback(() => {
    setWalletPickerOpen(false);
  }, []);

  const connectWalletWithProvider = useCallback(
    async (wallet: DetectedWalletProvider) => {
      setWalletError(null);
      try {
        sessionStorage.removeItem("dsrn.wallet.disconnected");
        const res = await connectBrowserWallet(wallet);
        setActiveProvider(res.wallet);
        setWalletName(res.wallet.name);
        setWalletAddress(res.address);
        setWalletChainId(res.chainId);
        setWalletPickerOpen(false);

        if (res.chainId !== 196) {
          try {
            await ensureXLayerChain(res.wallet);
            const refreshed = await connectBrowserWallet(res.wallet);
            setWalletAddress(refreshed.address);
            setWalletChainId(refreshed.chainId);
          } catch {
            // Keep connected state so user sees Switch to X Layer (196) prompt
          }
        }
      } catch (err) {
        setWalletError(err instanceof Error ? err.message : String(err));
      }
    },
    [],
  );

  const connectWallet = useCallback(async () => {
    setWalletError(null);
    const list = getDetectedWallets();
    setDetectedWallets(list);

    if (list.length === 0) {
      setWalletPickerOpen(true);
      return;
    }

    // When multiple extensions exist (e.g. OKX Wallet + Phantom), let user pick cleanly
    if (list.length > 1) {
      setWalletPickerOpen(true);
      return;
    }

    // Single wallet detected -> connect directly
    await connectWalletWithProvider(list[0]!);
  }, [connectWalletWithProvider]);

  const disconnectWallet = useCallback(() => {
    setWalletAddress(null);
    setWalletChainId(null);
    setWalletName(null);
    setActiveProvider(null);
    setActiveWalletProvider(null);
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
      const target = activeProvider ?? getActiveWalletProvider();
      if (!target) {
        throw new Error("No wallet connected.");
      }
      await ensureXLayerChain(target);
      const res = await connectBrowserWallet(target);
      setActiveProvider(res.wallet);
      setWalletName(res.wallet.name);
      setWalletAddress(res.address);
      setWalletChainId(res.chainId);
    } catch (err) {
      setWalletError(err instanceof Error ? err.message : String(err));
    }
  }, [activeProvider]);

  const effectiveRegistryAddress = useMemo<`0x${string}` | null>(() => {
    if (/^0x[0-9a-fA-F]{40}$/.test(registryOverride)) {
      return registryOverride as `0x${string}`;
    }
    return status?.registry.address ?? null;
  }, [registryOverride, status]);

  const walletAvailable = detectedWallets.length > 0;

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
      walletName,
      walletError,
      walletAvailable,
      detectedWallets,
      walletPickerOpen,
      openWalletPicker,
      closeWalletPicker,
      connectWallet,
      connectWalletWithProvider,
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
      walletName,
      walletError,
      walletAvailable,
      detectedWallets,
      walletPickerOpen,
      openWalletPicker,
      closeWalletPicker,
      connectWallet,
      connectWalletWithProvider,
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
