"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Database,
  ExternalLink,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { XLayerMark } from "@/components/PartnerLogos";
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CopyButton,
  EmptyState,
  ErrorBanner,
  UnavailableState,
  truncateHex,
} from "@/components/ui";
import { useStudio } from "@/lib/store";
import type { OnChainRecordView } from "@/lib/studioTypes";

export default function RegistryExplorerPage() {
  const {
    effectiveRegistryAddress,
    setRegistryOverride,
    walletAddress,
    walletChainId,
    connectWallet,
    switchToXLayer,
  } = useStudio();

  const [addressInput, setAddressInput] = useState(
    effectiveRegistryAddress ?? "",
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deployed, setDeployed] = useState(false);
  const [activeAddr, setActiveAddr] = useState<string | null>(
    effectiveRegistryAddress,
  );
  const [records, setRecords] = useState<OnChainRecordView[]>([]);
  const [query, setQuery] = useState("");

  useEffect(() => {
    setAddressInput(effectiveRegistryAddress ?? "");
  }, [effectiveRegistryAddress]);

  const fetchRecords = useCallback(async (addr?: string | null) => {
    setLoading(true);
    setError(null);
    try {
      const qs = addr ? `?address=${encodeURIComponent(addr)}` : "";
      const res = await fetch(`/api/registry/list${qs}`, { cache: "no-store" });
      const data = await res.json();
      if (!data.ok && data.error) {
        setError(data.error);
        setDeployed(false);
        setRecords([]);
        return;
      }
      setDeployed(Boolean(data.deployed));
      setActiveAddr(data.registryAddress ?? null);
      setRecords(Array.isArray(data.records) ? data.records : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchRecords(effectiveRegistryAddress);
  }, [effectiveRegistryAddress, fetchRecords]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return records;
    return records.filter(
      (r) =>
        r.capsuleIdBytes32.toLowerCase().includes(q) ||
        r.manifestHash.toLowerCase().includes(q) ||
        r.publisher.toLowerCase().includes(q) ||
        r.processor.toLowerCase().includes(q),
    );
  }, [records, query]);

  const handleLoadCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = addressInput.trim();
    if (trimmed && !/^0x[0-9a-fA-F]{40}$/.test(trimmed)) {
      setError("Enter a valid 0x-prefixed 40-hex-char EVM contract address.");
      return;
    }
    setRegistryOverride(trimmed);
    void fetchRecords(trimmed || null);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Studio", href: "/studio" },
          { label: "X Layer Registry" },
        ]}
      />

      <div className="flex flex-col justify-between gap-4 border-b border-[#1E1E2D] pb-6 lg:flex-row lg:items-end">
        <div>
          <div className="flex items-center gap-3 font-mono text-xs">
            <span className="inline-flex items-center gap-1.5 text-[#E8E8F2]">
              <XLayerMark size={13} className="text-[#F4F4F8]" />
              X Layer Mainnet (196)
            </span>
            <span className="text-[#44445C]">·</span>
            <span className={deployed ? "text-[#10B981]" : "text-[#F59E0B]"}>
              {deployed ? "Contract Live" : "Awaiting Mainnet Deploy"}
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-bold text-[#F4F4F8] sm:text-3xl">
            X Layer Proof Registry
          </h1>
          <p className="mt-1 text-sm text-[#A1A1B5]">
            Public onchain record of Replay Capsule fingerprints, TapeOut
            circuit references, and version history published to X Layer—keeping
            private app files offchain.
          </p>
        </div>

        <form
          onSubmit={handleLoadCustom}
          className="flex flex-wrap items-center gap-2"
        >
          <input
            type="text"
            value={addressInput}
            onChange={(e) => setAddressInput(e.target.value)}
            placeholder="0x... DsrnRegistry address"
            className="h-9 w-full rounded-lg border border-[#232334] bg-[#111118] px-3 font-mono text-xs text-[#F4F4F8] placeholder:text-[#6F6F85] focus:border-[#8B5CF6] focus:outline-none sm:w-72"
          />
          <Button type="submit" size="sm" variant="secondary" loading={loading}>
            Load
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => void fetchRecords(activeAddr)}
            loading={loading}
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
        </form>
      </div>

      {error && (
        <div className="mt-6">
          <ErrorBanner title="Registry query error" message={error} />
        </div>
      )}

      {!deployed && !loading ? (
        <div className="mt-6 space-y-5">
          <UnavailableState
            title="DsrnRegistry is not deployed to X Layer mainnet yet"
            description="DsrnRegistry.sol is compiled with 0 warnings and verified locally (6/6 Foundry unit & fuzz tests + live-TapeOut Anvil E2E). No synthetic or mocked registry records are displayed. Once you fund a deployer wallet with OKB (~0.000056 OKB estimated gas at 0.021 gwei), deploy and populate it with the commands below."
            action={
              <div className="space-y-3">
                <pre className="overflow-x-auto rounded-lg border border-[#2A2A3E] bg-[#0B0B0F] p-3 font-mono text-xs text-[#DDD6FE]">
{`DEPLOYER_PRIVATE_KEY=0x... npm run deploy:xlayer
DEPLOYER_PRIVATE_KEY=0x... npm run e2e:xlayer`}
                </pre>
                <div className="flex flex-wrap gap-2">
                  <Link href="/replay">
                    <Button size="sm">Run Live TapeOut Replay Now</Button>
                  </Link>
                  <Link href="/docs">
                    <Button size="sm" variant="secondary">
                      Read Registry Spec
                    </Button>
                  </Link>
                </div>
              </div>
            }
          />
        </div>
      ) : deployed && records.length === 0 && !loading ? (
        <div className="mt-6">
          <EmptyState
            icon={<Database className="h-5 w-5" />}
            title="Registry contract is live with 0 published capsules"
            description={`Connected to ${activeAddr} on X Layer (196). Capture a Replay Capsule and publish its commitment from the Verify & Publish page.`}
            action={
              <Link href="/verify">
                <Button size="sm">Publish First Capsule</Button>
              </Link>
            }
          />
        </div>
      ) : deployed ? (
        <div className="mt-6 space-y-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#A1A1B5]">
              <span>Contract: {activeAddr}</span>
              {activeAddr && (
                <a
                  href={`https://www.oklink.com/xlayer/address/${activeAddr}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#C4B5FD] hover:underline"
                >
                  OKLink <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!walletAddress ? (
                <Button
                  size="sm"
                  onClick={() => void connectWallet()}
                >
                  <Wallet className="h-3.5 w-3.5" />
                  Connect Wallet to Anchor
                </Button>
              ) : walletChainId !== 196 ? (
                <Button
                  size="sm"
                  onClick={() => void switchToXLayer()}
                >
                  Switch to X Layer (196)
                </Button>
              ) : (
                <Link href="/verify">
                  <Button size="sm">
                    <Send className="h-3.5 w-3.5" />
                    Anchor New Capsule
                  </Button>
                </Link>
              )}

              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6F6F85]" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter by hash, ID, publisher..."
                  className="h-9 w-full rounded-lg border border-[#232334] bg-[#111118] pl-9 pr-3 text-xs text-[#F4F4F8] placeholder:text-[#6F6F85] focus:border-[#8B5CF6] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {filtered.map((rec) => (
              <Card key={rec.capsuleIdBytes32} className="p-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 space-y-1 font-mono text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-[#10B981]" />
                      <span className="font-semibold text-[#F4F4F8]">
                        {truncateHex(rec.capsuleIdBytes32, 14, 10)}
                      </span>
                      <Badge tone="violet">v{rec.capsuleVersion}</Badge>
                      <Badge tone="neutral">
                        circuit #{rec.circuitId} · model v{rec.modelVersion}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[#8E8EA3]">
                      <span>
                        manifest: {truncateHex(rec.manifestHash, 12, 8)}
                      </span>
                      <span>
                        publisher: {truncateHex(rec.publisher, 8, 6)}
                      </span>
                      <span>block: #{rec.blockNumber}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <CopyButton value={rec.manifestHash} label="Copy Hash" />
                    <Link
                      href={
                        rec.manifestHash.toLowerCase() ===
                        "0x9f788c7a2539ff90a33ac2d407327d4d5ce15e9e76009659974490fdabdc3a6f"
                          ? "/verify?demo=published"
                          : "/verify"
                      }
                    >
                      <Button size="sm">
                        {rec.manifestHash.toLowerCase() ===
                        "0x9f788c7a2539ff90a33ac2d407327d4d5ce15e9e76009659974490fdabdc3a6f"
                          ? "Load & Verify Live Capsule"
                          : "Verify Offchain JSON"}
                      </Button>
                    </Link>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
