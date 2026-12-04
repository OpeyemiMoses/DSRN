"use client";

import React, { useState } from "react";
import { Check, LogOut, RefreshCw, Trash2, Wallet } from "lucide-react";
import { TapeOutMark, XLayerMark } from "@/components/PartnerLogos";
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CopyButton,
  ErrorBanner,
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
    walletError,
    walletAvailable,
    connectWallet,
    disconnectWallet,
    switchToXLayer,
    capsules,
    clearCapsules,
  } = useStudio();

  const [addrInput, setAddrInput] = useState(registryOverride);
  const [savedNotice, setSavedNotice] = useState(false);
  const [addrError, setAddrError] = useState<string | null>(null);

  const handleSaveRegistry = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = addrInput.trim();
    if (trimmed && !/^0x[0-9a-fA-F]{40}$/.test(trimmed)) {
      setAddrError("Must be empty or a valid 0x-prefixed 40-hex-char address.");
      return;
    }
    setAddrError(null);
    setRegistryOverride(trimmed);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[{ label: "Studio", href: "/studio" }, { label: "Settings" }]}
      />

      <div className="border-b border-[#2A2720] pb-6">
        <h1 className="text-2xl font-bold text-[#F5F1E8] sm:text-3xl">
          Network, Registry & Workspace Settings
        </h1>
        <p className="mt-1 text-sm text-[#A5A195]">
          View the live X Layer &amp; TapeOut contracts DSRN connects to,
          configure a custom registry address if needed, connect your wallet for
          publishing, or clear local session capsules.
        </p>
      </div>

      <div className="mt-6 space-y-6">
        {/* X Layer & TapeOut Live Config */}
        <Card className="p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-[#F5F1E8]">
              <XLayerMark size={14} className="text-[#F5F1E8]" />
              <TapeOutMark size={15} className="text-[#FFBD45]" />
              X Layer Mainnet &amp; TapeOut Contracts
            </h2>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => void refreshStatus()}
              loading={statusLoading}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh Live Reads
            </Button>
          </div>

          {status ? (
            <dl className="mt-4 space-y-2.5 font-mono text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2A2720] pb-2">
                <dt className="text-[#A5A195]">Chain ID / Live Block</dt>
                <dd className="text-[#F5F1E8]">
                  {status.network.chainId} · #{status.network.blockNumber}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2A2720] pb-2">
                <dt className="text-[#A5A195]">Processor Factory</dt>
                <dd className="flex items-center gap-2 text-[#D4D4E2] break-all">
                  <span>{status.network.processorFactory}</span>
                  <CopyButton value={status.network.processorFactory} label="" />
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2A2720] pb-2">
                <dt className="text-[#A5A195]">Circuit Beacon</dt>
                <dd className="flex items-center gap-2 text-[#D4D4E2] break-all">
                  <span>{status.network.circuitBeacon}</span>
                  <CopyButton value={status.network.circuitBeacon} label="" />
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2A2720] pb-2">
                <dt className="text-[#A5A195]">Circuit Implementation</dt>
                <dd className="text-[#D4D4E2] break-all">
                  {status.network.circuitImplementation}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <dt className="text-[#A5A195]">Factory Seal Status</dt>
                <dd>
                  <Badge tone={status.network.factoryIsSealed ? "success" : "warning"}>
                    {status.network.factoryIsSealed ? "Sealed" : "Not sealed (isSealed = false)"}
                  </Badge>
                </dd>
              </div>
            </dl>
          ) : (
            <div className="mt-4 h-36 animate-pulse rounded-lg bg-[#1B1A16]" />
          )}
        </Card>

        {/* Custom Registry Address Override */}
        <Card className="p-5">
          <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-[#F5F1E8]">
            <XLayerMark size={14} className="text-[#F5F1E8]" />
            X Layer DsrnRegistry Contract Address
          </h2>
          <p className="mt-1 text-xs text-[#A5A195]">
            Automatically reads `NEXT_PUBLIC_DSRN_REGISTRY_ADDRESS` or
            `fixtures/xlayer-registry-deployment.json`. You can set a local
            override below after deploying `DsrnRegistry.sol`.
          </p>

          <form onSubmit={handleSaveRegistry} className="mt-4 space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={addrInput}
                onChange={(e) => setAddrInput(e.target.value)}
                placeholder="0x... (leave blank to use default config)"
                className="h-9 flex-1 rounded-lg border border-[#302D25] bg-[#0A0A09] px-3 font-mono text-xs text-[#F5F1E8] placeholder:text-[#5A5A70] focus:border-[#F2A900] focus:outline-none"
              />
              <Button type="submit" size="sm">
                {savedNotice ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Saved
                  </>
                ) : (
                  "Save Override"
                )}
              </Button>
            </div>
            {addrError && <p className="text-xs text-[#FCA5A5]">{addrError}</p>}
            <div className="font-mono text-xs text-[#A5A195]">
              Active Registry:{" "}
              <span className="text-[#FFBD45]">
                {effectiveRegistryAddress ?? "Not deployed / not configured"}
              </span>
            </div>
          </form>
        </Card>

        {/* Browser Wallet Connection */}
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-[#F5F1E8]">
            Browser Wallet (Signing X Layer Publications)
          </h2>
          <p className="mt-1 text-xs text-[#A5A195]">
            Running TapeOut circuit evaluations and checking Capsule v1 files
            requires no transaction. Connect OKX Wallet or MetaMask on Chain ID
            196 to sign transactions and anchor capsule proofs on X Layer.
          </p>

          {walletError && (
            <div className="mt-3">
              <ErrorBanner title="Wallet error" message={walletError} />
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-3">
            {walletAddress ? (
              <>
                <Badge tone="violet">{walletAddress}</Badge>
                <Badge tone={walletChainId === 196 ? "success" : "warning"}>
                  Chain ID: {walletChainId ?? "Unknown"}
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
                <Button
                  size="sm"
                  variant="danger"
                  onClick={disconnectWallet}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Disconnect Wallet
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
                  Connect Browser Wallet
                </Button>
                {!walletAvailable && (
                  <span className="text-xs text-[#A5A195]">
                    No injected EIP-1193 wallet detected in this browser.
                  </span>
                )}
              </>
            )}
          </div>
        </Card>

        {/* Local Session Storage */}
        <Card className="p-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-sm font-semibold text-[#F5F1E8]">
                Local Workspace Storage
              </h2>
              <p className="mt-0.5 text-xs text-[#A5A195]">
                Currently storing {capsules.length} Replay Capsule(s) in browser
                `localStorage`. No database or auth account is used.
              </p>
            </div>
            <Button
              size="sm"
              variant="danger"
              disabled={capsules.length === 0}
              onClick={clearCapsules}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Local Capsules
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
