"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  ExternalLink,
  LogOut,
  RefreshCw,
  Trash2,
  Wallet,
} from "lucide-react";
import { TapeOutMark, XLayerMark } from "@/components/PartnerLogos";
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CopyButton,
  ErrorBanner,
  truncateHex,
} from "@/components/ui";
import { useStudio } from "@/lib/store";

export default function SettingsPage() {
  const {
    status,
    statusLoading,
    refreshStatus,
    effectiveRegistryAddress,
    registryOverride,
    setRegistryOverride,
    walletAddress,
    walletChainId,
    walletName,
    walletError,
    walletAvailable,
    detectedWallets,
    openWalletPicker,
    connectWallet,
    disconnectWallet,
    switchToXLayer,
    capsules,
    clearCapsules,
  } = useStudio();

  const [showAdvanced, setShowAdvanced] = useState(Boolean(registryOverride));
  const [addrInput, setAddrInput] = useState(registryOverride);
  const [savedNotice, setSavedNotice] = useState(false);
  const [addrError, setAddrError] = useState<string | null>(null);

  const handleSaveRegistry = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = addrInput.trim();
    if (trimmed && !/^0x[0-9a-fA-F]{40}$/.test(trimmed)) {
      setAddrError(
        "Enter a valid 0x-prefixed 40-hex-character address, or leave blank to use default.",
      );
      return;
    }
    setAddrError(null);
    setRegistryOverride(trimmed);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleExportAll = () => {
    if (capsules.length === 0) return;
    const bundle = capsules.map((c) => c.capsule);
    const blob = new Blob([JSON.stringify(bundle, null, 2) + "\n"], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `dsrn-workspace-capsules-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8 sm:py-12">
      <Breadcrumbs
        items={[{ label: "Studio", href: "/studio" }, { label: "Settings" }]}
      />

      <div className="border-b border-[#2A2720] pb-8">
        <h1 className="text-2xl font-bold text-[#F5F1E8] sm:text-3xl">
          Workspace Settings
        </h1>
        <p className="mt-2.5 text-sm leading-6 text-[#A5A195]">
          Manage your connected wallet, local session capsules, and X Layer
          network connection.
        </p>
      </div>

      <div className="mt-8 space-y-6">
        {/* 1. Browser Wallet */}
        <Card className="p-6">
          <h2 className="text-sm font-semibold text-[#F5F1E8]">
            Wallet Connection
          </h2>
          <p className="mt-1 text-xs leading-5 text-[#A5A195]">
            Running replays and verifying Replay Capsules requires no wallet.
            Connect OKX Wallet or MetaMask on X Layer (Chain 196) only when you
            want to publish proofs onchain.
          </p>

          {walletError && (
            <div className="mt-3">
              <ErrorBanner title="Wallet error" message={walletError} />
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-3">
            {walletAddress ? (
              <>
                {walletName && <Badge tone="neutral">{walletName}</Badge>}
                <Badge tone="violet">{truncateHex(walletAddress, 10, 8)}</Badge>
                <Badge tone={walletChainId === 196 ? "success" : "warning"}>
                  {walletChainId === 196
                    ? "X Layer (196)"
                    : `Chain ${walletChainId ?? "Unknown"}`}
                </Badge>
                {walletChainId !== 196 && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => void switchToXLayer()}
                  >
                    Switch to X Layer (196)
                  </Button>
                )}
                {detectedWallets.length > 1 && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={openWalletPicker}
                  >
                    Switch Wallet
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="danger"
                  onClick={disconnectWallet}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Disconnect
                </Button>
              </>
            ) : (
              <>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => void connectWallet()}
                >
                  <Wallet className="h-3.5 w-3.5" />
                  Connect Wallet
                </Button>
                {!walletAvailable && (
                  <span className="text-xs text-[#8E897C]">
                    No browser wallet extension detected.
                  </span>
                )}
              </>
            )}
          </div>
        </Card>

        {/* 2. Local Workspace Storage */}
        <Card className="p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-sm font-semibold text-[#F5F1E8]">
                Local Workspace Data
              </h2>
              <p className="mt-1 text-xs leading-5 text-[#A5A195]">
                Storing{" "}
                <span className="font-mono text-[#F5F1E8]">
                  {capsules.length}
                </span>{" "}
                Replay Capsule{capsules.length === 1 ? "" : "s"} privately in
                this browser. Nothing is uploaded to a central server.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="secondary"
                disabled={capsules.length === 0}
                onClick={handleExportAll}
              >
                <Download className="h-3.5 w-3.5" />
                Export All
              </Button>
              <Button
                size="sm"
                variant="danger"
                disabled={capsules.length === 0}
                onClick={clearCapsules}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear Session
              </Button>
            </div>
          </div>
        </Card>

        {/* 3. Connected Network Summary */}
        <Card className="p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-[#F5F1E8]">
              <XLayerMark size={14} className="text-[#F5F1E8]" />
              Network &amp; Active Registry
            </h2>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => void refreshStatus()}
              loading={statusLoading}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </Button>
          </div>

          <dl className="mt-4 space-y-3 font-mono text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#24221C] pb-2.5">
              <dt className="text-[#A5A195]">Network</dt>
              <dd className="flex items-center gap-2 text-[#F5F1E8]">
                <span>X Layer Mainnet (196)</span>
                {status?.network.blockNumber && (
                  <span className="text-[#25B47A]">
                    · Block #{status.network.blockNumber}
                  </span>
                )}
              </dd>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#24221C] pb-2.5">
              <dt className="text-[#A5A195]">Reference Circuit</dt>
              <dd className="inline-flex items-center gap-1.5 text-[#FFBD45]">
                <TapeOutMark size={13} className="text-[#F2A900]" />
                <span>DSRN CPU[41] #16 (32-bit · 288 NAND)</span>
              </dd>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <dt className="text-[#A5A195]">Proof Registry</dt>
              <dd className="flex flex-wrap items-center gap-2 text-[#D4CFC4]">
                {effectiveRegistryAddress ? (
                  <>
                    <span>{truncateHex(effectiveRegistryAddress, 10, 8)}</span>
                    <CopyButton value={effectiveRegistryAddress} label="" />
                    <a
                      href={`https://www.oklink.com/xlayer/address/${effectiveRegistryAddress}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#FFBD45] hover:underline"
                    >
                      OKLink
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </>
                ) : (
                  <span className="text-[#787366]">Not configured</span>
                )}
              </dd>
            </div>
          </dl>

          {/* Collapsed Advanced Custom Registry Override */}
          <div className="mt-4 border-t border-[#24221C] pt-3">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs text-[#8E897C] transition-colors hover:text-[#F5F1E8] cursor-pointer"
            >
              {showAdvanced ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
              <span>
                Advanced: Use a custom registry contract
                {registryOverride ? " (active)" : ""}
              </span>
            </button>

            {showAdvanced && (
              <form onSubmit={handleSaveRegistry} className="mt-3 space-y-2.5">
                <p className="text-xs text-[#8E897C]">
                  Optional: point this browser to a self-hosted DSRN Registry
                  contract on X Layer, or clear to use the default mainnet
                  registry. Full protocol contract addresses are documented in{" "}
                  <Link
                    href="/docs/tapeout-architecture"
                    className="text-[#FFBD45] hover:underline"
                  >
                    Docs
                  </Link>
                  .
                </p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={addrInput}
                    onChange={(e) => setAddrInput(e.target.value)}
                    placeholder="0x... (leave blank for default)"
                    className="h-9 flex-1 rounded-lg border border-[#302D25] bg-[#0A0A09] px-3 font-mono text-xs text-[#F5F1E8] placeholder:text-[#787366] focus:border-[#F2A900] focus:outline-none"
                  />
                  <Button type="submit" size="sm" variant="secondary">
                    {savedNotice ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#25B47A]" />
                        Saved
                      </>
                    ) : (
                      "Apply"
                    )}
                  </Button>
                </div>
                {addrError && (
                  <p className="text-xs text-[#FCA5A5]">{addrError}</p>
                )}
              </form>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
