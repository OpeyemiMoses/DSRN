"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Box,
  ExternalLink,
  Play,
  Plus,
  RefreshCw,
  Upload,
} from "lucide-react";
import { TapeOutMark, XLayerMark } from "@/components/PartnerLogos";
import { Reveal } from "@/components/MotionEffects";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  UnavailableState,
  truncateHex,
} from "@/components/ui";
import { useStudio } from "@/lib/store";
import type { GameCapsule, GameReplayResult } from "@/lib/studioTypes";

export default function StudioDashboardPage() {
  const router = useRouter();
  const {
    status,
    statusLoading,
    statusError,
    refreshStatus,
    capsules,
    saveCapsule,
    effectiveRegistryAddress,
  } = useStudio();

  const [runningQuick, setRunningQuick] = useState(false);
  const [quickError, setQuickError] = useState<string | null>(null);

  const totalCapsules = capsules.length;
  const divergedCount = capsules.filter(
    (c) => c.capsule.divergence_summary.has_divergence,
  ).length;
  const matchedCount = totalCapsules - divergedCount;

  const handleQuickRun = async () => {
    setRunningQuick(true);
    setQuickError(null);
    try {
      const res = await fetch("/api/replay", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          injectDesyncBug: true,
          mode: "xlayer-live",
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        replay?: GameReplayResult;
        capsule?: GameCapsule;
        capsuleIdBytes32?: `0x${string}`;
      };
      if (!res.ok || !data.ok || !data.capsule || !data.capsuleIdBytes32) {
        throw new Error(data.error || "Live X Layer replay failed");
      }
      saveCapsule({
        capsule: data.capsule,
        capsuleIdBytes32: data.capsuleIdBytes32,
        replay: data.replay,
        source: "captured",
        savedAt: new Date().toISOString(),
      });
      router.push(
        `/replay?capsule=${encodeURIComponent(data.capsule.capsule_id)}`,
      );
    } catch (err) {
      setQuickError(err instanceof Error ? err.message : String(err));
    } finally {
      setRunningQuick(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#1E1E2D] pb-6 sm:flex-row sm:items-end">
        <div>
          <div className="font-mono text-xs uppercase tracking-wider text-[#A855F7]">
            Engineering Workspace
          </div>
          <h1 className="mt-1 text-2xl font-bold text-[#F4F4F8] sm:text-3xl">
            DSRN Studio
          </h1>
          <p className="mt-1 text-sm text-[#A1A1B5]">
            Run live scenarios, pinpoint the exact step where app behavior went
            wrong, and package tamper-proof Replay Capsules verified on X Layer.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link href="/capsules/new">
            <Button>
              <Plus className="h-4 w-4" />
              Build Custom Scenario
            </Button>
          </Link>
          <Button
            variant="secondary"
            onClick={() => void handleQuickRun()}
            loading={runningQuick}
          >
            <Play className="h-4 w-4" />
            Run Reference Demo
          </Button>
        </div>
      </div>

      {statusError && (
        <div className="mt-6">
          <ErrorBanner
            title="X Layer RPC telemetry unavailable"
            message={statusError}
          />
        </div>
      )}
      {quickError && (
        <div className="mt-6">
          <ErrorBanner title="Replay execution failed" message={quickError} />
        </div>
      )}

      {/* Real Session Metrics — clean borderless divider bar (no clunky mini-modals) */}
      <Reveal delayMs={60}>
      <div className="mt-6 grid divide-y divide-[#1E1E2D] border-b border-[#1E1E2D] pb-6 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="py-3 sm:py-0 sm:pr-6">
          <div className="text-xs font-medium text-[#8E8EA3]">
            Session Capsules
          </div>
          <div className="mt-1.5 font-mono text-3xl font-bold text-[#F4F4F8]">
            {totalCapsules}
          </div>
          <p className="mt-1 text-xs text-[#6F6F85]">
            Capsules saved in this browser session
          </p>
        </div>

        <div className="py-3 sm:px-6 sm:py-0">
          <div className="text-xs font-medium text-[#8E8EA3]">
            Matched Replays
          </div>
          <div className="mt-1.5 font-mono text-3xl font-bold text-[#10B981]">
            {matchedCount}
          </div>
          <p className="mt-1 text-xs text-[#6F6F85]">
            Runs where app behavior matched expected rules
          </p>
        </div>

        <div className="py-3 sm:pl-6 sm:py-0">
          <div className="text-xs font-medium text-[#8E8EA3]">
            Detected Divergences
          </div>
          <div className="mt-1.5 font-mono text-3xl font-bold text-[#EF4444]">
            {divergedCount}
          </div>
          <p className="mt-1 text-xs text-[#6F6F85]">
            Bugs caught and traced to their first bad step
          </p>
        </div>
      </div>
      </Reveal>

      {/* Main Split: Session Capsules + Live X Layer Infrastructure */}
      <Reveal delayMs={140}>
      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#F4F4F8]">
              Recent Session Capsules
            </h2>
            <Link
              href="/capsules"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#C4B5FD] hover:text-white"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {capsules.length === 0 ? (
            <EmptyState
              icon={<Box className="h-5 w-5" />}
              title="No capsules captured in this session yet"
              description="Define any custom application scenario with your own state fields and assertions, import an existing .capsule.json file, or launch a built-in reference demo against X Layer TapeOut."
              action={
                <div className="flex flex-wrap justify-center gap-2.5">
                  <Link href="/capsules/new">
                    <Button size="sm">
                      <Plus className="h-3.5 w-3.5" />
                      Build Custom Scenario
                    </Button>
                  </Link>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => void handleQuickRun()}
                    loading={runningQuick}
                  >
                    <Play className="h-3.5 w-3.5" />
                    Run Reference Demo
                  </Button>
                  <Link href="/capsules/new?tab=import">
                    <Button size="sm" variant="ghost">
                      <Upload className="h-3.5 w-3.5" />
                      Import JSON
                    </Button>
                  </Link>
                </div>
              }
            />
          ) : (
            <div className="space-y-3">
              {capsules.slice(0, 6).map((entry) => {
                const c = entry.capsule;
                const diverged = c.divergence_summary.has_divergence;
                return (
                  <Card
                    key={c.capsule_id}
                    className="p-4 transition-colors hover:border-[#34344D]"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/capsules/${encodeURIComponent(c.capsule_id)}`}
                            className="truncate font-mono text-sm font-semibold text-[#F4F4F8] hover:text-[#C4B5FD]"
                          >
                            {c.capsule_id}
                          </Link>
                          <Badge tone={diverged ? "error" : "success"}>
                            {diverged
                              ? `Divergence @ #${c.divergence_summary.first_divergent_sequence}`
                              : "Matched"}
                          </Badge>
                          <Badge tone="reconstructed">
                            {c.reproducibility.level}
                          </Badge>
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-[#8E8EA3]">
                          <span>{c.scenario.schema}</span>
                          <span>
                            SHA-256: {truncateHex(c.integrity.manifest_hash, 10, 6)}
                          </span>
                          <span>CPU[41] #{c.reference_model.circuit_id}</span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <Link
                          href={`/replay?capsule=${encodeURIComponent(c.capsule_id)}`}
                        >
                          <Button size="sm" variant="secondary">
                            Replay
                          </Button>
                        </Link>
                        <Link
                          href={`/verify?capsule=${encodeURIComponent(c.capsule_id)}`}
                        >
                          <Button size="sm" variant="ghost">
                            Verify
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        {/* Live X Layer & TapeOut Infrastructure Column */}
        <div className="space-y-4 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#F4F4F8]">
              Live X Layer Infrastructure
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

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#F4F4F8]">
                <TapeOutMark size={16} className="text-[#C4B5FD]" />
                TapeOut Reference Circuit
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#10B981]">
                <XLayerMark size={12} className="text-[#F4F4F8]" />
                {status ? "X Layer 196" : "Loading..."}
              </span>
            </div>

            {status ? (
              <dl className="mt-4 space-y-2.5 text-xs">
                <div className="flex justify-between gap-2 border-b border-[#1D1D2C] pb-2">
                  <dt className="text-[#8E8EA3]">Pinned Block</dt>
                  <dd className="font-mono text-[#F4F4F8]">
                    #{status.network.blockNumber}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 border-b border-[#1D1D2C] pb-2">
                  <dt className="text-[#8E8EA3]">Processors on X Layer</dt>
                  <dd className="font-mono text-[#F4F4F8]">
                    {status.network.cpuCount}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 border-b border-[#1D1D2C] pb-2">
                  <dt className="text-[#8E8EA3]">Active Circuit</dt>
                  <dd className="font-mono text-[#C4B5FD]">
                    CPU[41] #{status.primaryCircuit.circuitId} (
                    {status.primaryCircuit.gateCount} NAND)
                  </dd>
                </div>
                <div className="flex justify-between gap-2 border-b border-[#1D1D2C] pb-2">
                  <dt className="text-[#8E8EA3]">Processor Contract</dt>
                  <dd className="font-mono text-[#D4D4E2]">
                    {truncateHex(status.primaryCircuit.processor, 10, 6)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#8E8EA3]">Factory Seal Status</dt>
                  <dd className="font-mono text-[#F59E0B]">
                    {status.network.factoryIsSealed ? "Sealed" : "Not sealed"}
                  </dd>
                </div>
              </dl>
            ) : (
              <div className="mt-4 h-32 animate-pulse rounded-lg bg-[#161620]" />
            )}
          </Card>

          {effectiveRegistryAddress ? (
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#F4F4F8]">
                  <XLayerMark size={15} className="text-[#F4F4F8]" />
                  X Layer DSRN Registry
                </div>
                <Badge tone="success">Configured</Badge>
              </div>
              <div className="mt-3 font-mono text-xs text-[#D4D4E2] break-all">
                {effectiveRegistryAddress}
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href="/registry">
                  <Button size="sm" variant="secondary">
                    Explore Registry
                  </Button>
                </Link>
                <a
                  href={`https://www.oklink.com/xlayer/address/${effectiveRegistryAddress}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-[#2A2A3E] bg-[#161620] px-3 py-1.5 text-xs text-[#C4C4D4] hover:text-white"
                >
                  OKLink
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </Card>
          ) : (
            <UnavailableState
              title="X Layer DSRN Registry not deployed yet"
              description="DsrnRegistry.sol is compiled and verified locally (6/6 Foundry tests + Anvil E2E), awaiting a funded OKB deployer wallet to broadcast on X Layer mainnet. Live TapeOut circuit evaluation and Capsule v1 verification work now."
              action={
                <div className="flex flex-wrap gap-2">
                  <Link href="/registry">
                    <Button size="sm" variant="secondary">
                      Registry Setup Guide
                    </Button>
                  </Link>
                  <Link href="/settings">
                    <Button size="sm" variant="ghost">
                      Set Custom Address
                    </Button>
                  </Link>
                </div>
              }
            />
          )}
        </div>
      </div>
      </Reveal>
    </div>
  );
}
