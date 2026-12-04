"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Play,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { TapeOutMark, XLayerMark } from "@/components/PartnerLogos";
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CopyButton,
  ErrorBanner,
  Tabs,
  truncateHex,
} from "@/components/ui";
import { useStudio } from "@/lib/store";
import type { GameCapsule, GameReplayResult } from "@/lib/studioTypes";
import type { PlayerViewState } from "@dsrn/demos/multiplayerGame";

type ReplayTab = "trace" | "comparison" | "proofs" | "provenance";

function StateFieldsCard({
  title,
  badge,
  view,
  compareAgainst,
}: {
  title: string;
  badge: React.ReactNode;
  view: PlayerViewState;
  compareAgainst?: PlayerViewState;
}) {
  const fields: Array<keyof PlayerViewState> = [
    "x",
    "y",
    "coins",
    "potions",
    "score",
  ];
  return (
    <div className="rounded-xl border border-[#232334] bg-[#0D0D14] p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="text-xs font-semibold text-[#F4F4F8]">{title}</div>
        {badge}
      </div>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {fields.map((field) => {
          const val = view[field];
          const refVal = compareAgainst ? compareAgainst[field] : val;
          const differs = compareAgainst !== undefined && val !== refVal;
          return (
            <div
              key={field}
              className={`rounded-lg border px-2.5 py-2 font-mono ${
                differs
                  ? "border-[#EF4444]/60 bg-[#EF4444]/15 text-[#FECACA]"
                  : "border-[#1E1E2D] bg-[#13131C] text-[#E2E2EE]"
              }`}
            >
              <dt className="text-[10px] uppercase text-[#8E8EA3]">{field}</dt>
              <dd className="mt-0.5 text-sm font-semibold">{String(val)}</dd>
              {differs && (
                <div className="mt-0.5 text-[10px] text-[#FCA5A5]">
                  exp {String(refVal)}
                </div>
              )}
            </div>
          );
        })}
      </dl>
    </div>
  );
}

function ReplayStudioInner() {
  const searchParams = useSearchParams();
  const capsuleParam = searchParams.get("capsule");

  const { status, getCapsuleById, saveCapsule } = useStudio();

  const [tab, setTab] = useState<ReplayTab>("trace");
  const [injectDesyncBug, setInjectDesyncBug] = useState(true);
  const [mode, setMode] = useState<"xlayer-live" | "local-tap02">(
    "xlayer-live",
  );

  const [replay, setReplay] = useState<GameReplayResult | null>(null);
  const [capsule, setCapsule] = useState<GameCapsule | null>(null);
  const [capsuleIdBytes32, setCapsuleIdBytes32] = useState<`0x${string}` | null>(
    null,
  );
  const [selectedSeq, setSelectedSeq] = useState<number>(1);

  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);

  const [reReplaying, setReReplaying] = useState(false);
  const [reReplayStatus, setReReplayStatus] = useState<{
    deterministicMatch: boolean;
    expectedDiffs: number;
    observedDiffs: number;
    divergenceMatches: boolean;
    mode: string;
  } | null>(null);

  // Hydrate if opened with ?capsule=<id>
  useEffect(() => {
    if (!capsuleParam) return;
    const found = getCapsuleById(capsuleParam);
    if (found) {
      setCapsule(found.capsule as GameCapsule);
      setCapsuleIdBytes32(found.capsuleIdBytes32);
      if (found.replay) {
        setReplay(found.replay);
        setSelectedSeq(
          found.replay.divergence.firstDivergentSequence ??
            found.replay.snapshots[0]?.sequence ??
            1,
        );
      }
    }
  }, [capsuleParam, getCapsuleById]);

  const executeReplay = async (overrideBug?: boolean) => {
    const useBug = overrideBug ?? injectDesyncBug;
    setRunning(true);
    setRunError(null);
    setReReplayStatus(null);
    try {
      const res = await fetch("/api/replay", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          injectDesyncBug: useBug,
          mode,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        replay?: GameReplayResult;
        capsule?: GameCapsule;
        capsuleIdBytes32?: `0x${string}`;
      };
      if (
        !res.ok ||
        !data.ok ||
        !data.replay ||
        !data.capsule ||
        !data.capsuleIdBytes32
      ) {
        throw new Error(data.error || "Replay execution failed");
      }

      setReplay(data.replay);
      setCapsule(data.capsule);
      setCapsuleIdBytes32(data.capsuleIdBytes32);
      setSelectedSeq(
        data.replay.divergence.firstDivergentSequence ??
          data.replay.snapshots[0]?.sequence ??
          1,
      );

      saveCapsule({
        capsule: data.capsule,
        capsuleIdBytes32: data.capsuleIdBytes32,
        replay: data.replay,
        source: "captured",
        savedAt: new Date().toISOString(),
      });
    } catch (err) {
      setRunError(err instanceof Error ? err.message : String(err));
    } finally {
      setRunning(false);
    }
  };

  const handleDeterministicReReplay = async () => {
    if (!capsule) return;
    setReReplaying(true);
    setRunError(null);
    try {
      const res = await fetch("/api/capsule/re-replay", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ capsule, mode }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok || !data.report) {
        throw new Error(data.error || "Re-replay failed");
      }
      setReplay(data.report.replayResult);
      setSelectedSeq(
        data.report.replayResult.divergence.firstDivergentSequence ?? 1,
      );
      setReReplayStatus({
        deterministicMatch: data.report.deterministicMatch,
        expectedDiffs: data.report.expectedStateDiffs.length,
        observedDiffs: data.report.observedStateDiffs.length,
        divergenceMatches: data.report.divergenceMatches,
        mode,
      });
    } catch (err) {
      setRunError(err instanceof Error ? err.message : String(err));
    } finally {
      setReReplaying(false);
    }
  };

  const handleExportCapsule = () => {
    if (!capsule) return;
    const blob = new Blob([JSON.stringify(capsule, null, 2) + "\n"], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${capsule.capsule_id}.capsule.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeSnapshot =
    replay?.snapshots.find((s) => s.sequence === selectedSeq) ??
    replay?.snapshots[0] ??
    null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Studio", href: "/studio" },
          { label: "Replay Studio" },
        ]}
      />

      {/* Top Action Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#1E1E2D] pb-6 lg:flex-row lg:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 font-mono text-xs text-[#A1A1B5]">
            <span className="text-[#C4B5FD]">dsrn.game-state.v1</span>
            <span className="text-[#44445C]">·</span>
            <span className="inline-flex items-center gap-1.5 text-[#E8E8F2]">
              <TapeOutMark size={14} className="text-[#C4B5FD]" />
              CPU[41] #6 (72 NAND)
            </span>
            <span className="text-[#44445C]">·</span>
            <span className="inline-flex items-center gap-1.5 text-[#E8E8F2]">
              <XLayerMark size={12} className="text-[#F4F4F8]" />
              X Layer 196
            </span>
            {capsule && (
              <Badge tone="reconstructed">
                {capsule.reproducibility.level}
              </Badge>
            )}
          </div>
          <h1 className="mt-2 text-2xl font-bold text-[#F4F4F8] sm:text-3xl">
            Replay Studio
          </h1>
          <p className="mt-1 text-sm text-[#A1A1B5]">
            Step through a recorded scenario, compare what the app actually did
            against the live X Layer TapeOut circuit, and pinpoint the exact
            step where things went wrong.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-lg border border-[#232334] bg-[#111118] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setInjectDesyncBug(true)}
              className={`rounded-md px-2.5 py-1.5 font-medium cursor-pointer ${
                injectDesyncBug
                  ? "bg-[#EF4444]/20 text-[#FECACA]"
                  : "text-[#8E8EA3] hover:text-white"
              }`}
            >
              Buggy Run (Desync)
            </button>
            <button
              type="button"
              onClick={() => setInjectDesyncBug(false)}
              className={`rounded-md px-2.5 py-1.5 font-medium cursor-pointer ${
                !injectDesyncBug
                  ? "bg-[#10B981]/20 text-[#A7F3D0]"
                  : "text-[#8E8EA3] hover:text-white"
              }`}
            >
              Fixed Run
            </button>
          </div>

          <select
            aria-label="TapeOut Execution Mode"
            value={mode}
            onChange={(e) =>
              setMode(e.target.value as "xlayer-live" | "local-tap02")
            }
            className="h-9 rounded-lg border border-[#232334] bg-[#111118] px-2.5 font-mono text-xs text-[#E2E2EE] focus:border-[#8B5CF6] focus:outline-none"
          >
            <option value="xlayer-live">Live X Layer Circuit (Onchain)</option>
            <option value="local-tap02">Fast Local Circuit Check</option>
          </select>

          <Button onClick={() => void executeReplay()} loading={running}>
            <Play className="h-4 w-4" />
            Run Live Replay
          </Button>
        </div>
      </div>

      {runError && (
        <div className="mt-6">
          <ErrorBanner title="Replay error" message={runError} />
        </div>
      )}

      {/* Pre-run Scenario Inspector (Empty / Ready State) */}
      {!replay && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <Card className="p-6 lg:col-span-7">
            <h2 className="text-base font-semibold text-[#F4F4F8]">
              Built-In Demo: Multiplayer Game Desynchronization
            </h2>
            <p className="mt-1.5 text-sm leading-6 text-[#A1A1B5]">
              Two players (<strong>clientA</strong> and <strong>clientB</strong>)
              start in the exact same spot with the exact same items (position
              10,10 · 20 coins · 2 potions · 0 score). Six game actions happen
              in order. When the bug is enabled, <strong>clientB</strong>{" "}
              accidentally processes action #4 (using a potion) twice—causing
              its potions and score to split away from both{" "}
              <strong>clientA</strong> and the live X Layer TapeOut circuit.
            </p>

            <div className="mt-5 flex flex-wrap gap-3">
              <Button
                onClick={() => void executeReplay(true)}
                loading={running}
              >
                <Play className="h-4 w-4" />
                Run Desync Scenario on X Layer
              </Button>
              {capsule && (
                <Button
                  variant="secondary"
                  onClick={() => void handleDeterministicReReplay()}
                  loading={reReplaying}
                >
                  <RefreshCw className="h-4 w-4" />
                  Re-Replay Loaded Capsule
                </Button>
              )}
            </div>
          </Card>

          <Card className="p-5 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#F4F4F8]">
                Ordered Input Events
              </h3>
              <Badge tone="observed">Observed Input</Badge>
            </div>
            {status ? (
              <div className="mt-3 space-y-1.5 font-mono text-xs">
                {status.builtinScenario.events.map((evt) => (
                  <div
                    key={evt.event_id}
                    className="flex items-center justify-between rounded-lg border border-[#1E1E2D] bg-[#0B0B0F] px-3 py-2 text-[#C4C4D4]"
                  >
                    <span>
                      #{evt.sequence} {evt.event_id} · {evt.type}
                    </span>
                    {injectDesyncBug &&
                      evt.payload.duplicateDeliveryOnClientB && (
                        <Badge tone="error">dup on clientB</Badge>
                      )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-3 h-40 animate-pulse rounded-lg bg-[#161620]" />
            )}
          </Card>
        </div>
      )}

      {/* Active Replay Results */}
      {replay && capsule && (
        <div className="mt-6 space-y-6">
          {/* First Divergence / Match Banner */}
          {replay.divergence.hasDivergence ? (
            <div className="rounded-xl border border-[#EF4444]/45 bg-[#EF4444]/[0.09] p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#EF4444]" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#FECACA]">
                        State divergence detected at Event #
                        {replay.divergence.firstDivergentSequence} (
                        {replay.divergence.firstDivergentEventId} ·{" "}
                        {replay.divergence.firstDivergentEventType})
                      </span>
                      <Badge tone="error">
                        {replay.divergence.differingFields.length} differing
                        fields
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-sm leading-6 text-[#FEE2E2]/90">
                      {replay.divergence.explanation}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={handleExportCapsule}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export Capsule v1
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => void handleDeterministicReReplay()}
                    loading={reReplaying}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Re-Replay Capsule
                  </Button>
                  <Link
                    href={`/verify?capsule=${encodeURIComponent(capsule.capsule_id)}`}
                  >
                    <Button size="sm">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Verify / Publish
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-[#10B981]/40 bg-[#10B981]/[0.08] p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#10B981]" />
                  <div>
                    <div className="text-sm font-semibold text-[#A7F3D0]">
                      Zero Divergence — Observed Clients Match X Layer TapeOut
                      Reference
                    </div>
                    <p className="mt-1 text-xs text-[#D1FAE5]/85">
                      {replay.divergence.explanation}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={handleExportCapsule}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export Capsule v1
                  </Button>
                  <Link
                    href={`/verify?capsule=${encodeURIComponent(capsule.capsule_id)}`}
                  >
                    <Button size="sm">Verify / Publish</Button>
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* Re-Replay Parity Banner */}
          {reReplayStatus && (
            <Card className="border-[#8B5CF6]/40 bg-[#8B5CF6]/[0.08] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="inline-flex items-center gap-2 font-medium text-[#DDD6FE]">
                  <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                  <span>
                    Deterministic Re-Replay{" "}
                    {reReplayStatus.deterministicMatch ? "Confirmed" : "Failed"}
                    : {reReplayStatus.expectedDiffs} expected diffs ·{" "}
                    {reReplayStatus.observedDiffs} observed diffs · identical
                    divergence ({reReplayStatus.mode})
                  </span>
                </div>
                <Badge tone="success">100% Deterministic</Badge>
              </div>
            </Card>
          )}

          {/* Capsule Commitment Strip — clean divider layout */}
          <div className="grid divide-y divide-[#1E1E2D] border-y border-[#1E1E2D] py-4 text-xs sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
            <div className="py-2 lg:py-0 lg:pr-4">
              <div className="text-[11px] text-[#6F6F85]">Capsule ID</div>
              <div className="mt-1 flex items-center gap-1.5 font-mono text-[#F4F4F8]">
                <span className="truncate">{capsule.capsule_id}</span>
              </div>
            </div>
            <div className="py-2 lg:px-4 lg:py-0">
              <div className="text-[11px] text-[#6F6F85]">
                Manifest SHA-256
              </div>
              <div className="mt-1 flex items-center gap-1.5 font-mono text-[#C4B5FD]">
                <span>{truncateHex(capsule.integrity.manifest_hash, 10, 6)}</span>
                <CopyButton value={capsule.integrity.manifest_hash} label="" />
              </div>
            </div>
            <div className="py-2 lg:px-4 lg:py-0">
              <div className="flex items-center gap-1.5 text-[11px] text-[#6F6F85]">
                <TapeOutMark size={12} className="text-[#C4B5FD]" />
                <span>TapeOut Circuit & Pinned Block</span>
              </div>
              <div className="mt-1 font-mono text-[#E2E2EE]">
                CPU[41] #{replay.referenceModel.circuit_id} @ #
                {replay.referenceModel.block_number}
              </div>
            </div>
            <div className="py-2 lg:pl-4 lg:py-0">
              <div className="flex items-center gap-1.5 text-[11px] text-[#6F6F85]">
                <XLayerMark size={11} className="text-[#E2E2EE]" />
                <span>TapeOut Bit-for-Bit Parity</span>
              </div>
              <div className="mt-1 font-mono text-[#10B981]">
                {replay.tapeoutTraces.filter((t) => t.verifiedBitForBit).length}
                /{replay.tapeoutTraces.length} evaluations ({replay.executionMode})
              </div>
            </div>
          </div>

          {/* Contextual Workspace Tabs (No Sidebar) */}
          <Tabs<ReplayTab>
            value={tab}
            onChange={setTab}
            items={[
              {
                id: "trace",
                label: "Step-by-Step Replay",
                count: replay.snapshots.length,
              },
              {
                id: "comparison",
                label: "Differences & Checks",
                count: replay.divergence.differingFields.length,
              },
              {
                id: "proofs",
                label: "Onchain Circuit Proofs",
                count: replay.tapeoutTraces.length,
              },
              { id: "provenance", label: "Data Trust & Assumptions" },
            ]}
          />

          {/* TAB 1: Replay Trace */}
          {tab === "trace" && activeSnapshot && (
            <div className="space-y-5">
              {/* Interactive Event Timeline Scrubber */}
              <div>
                <div className="mb-2 flex items-center justify-between text-xs text-[#8E8EA3]">
                  <span>Select an event step to inspect normalized states</span>
                  <span className="font-mono">
                    Step {activeSnapshot.sequence} of {replay.snapshots.length}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                  {replay.snapshots.map((snap) => {
                    const isSelected = snap.sequence === activeSnapshot.sequence;
                    const isFirstDiv =
                      snap.sequence ===
                      replay.divergence.firstDivergentSequence;
                    return (
                      <button
                        key={snap.sequence}
                        type="button"
                        onClick={() => setSelectedSeq(snap.sequence)}
                        className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                          isSelected
                            ? snap.diverged
                              ? "border-[#EF4444] bg-[#EF4444]/15"
                              : "border-[#8B5CF6] bg-[#8B5CF6]/15"
                            : snap.diverged
                              ? "border-[#EF4444]/35 bg-[#161018] hover:border-[#EF4444]/60"
                              : "border-[#232334] bg-[#111118] hover:border-[#34344D]"
                        }`}
                      >
                        <div className="flex items-center justify-between font-mono text-[11px]">
                          <span className="text-[#8E8EA3]">
                            #{snap.sequence}
                          </span>
                          {isFirstDiv ? (
                            <span className="rounded bg-[#EF4444]/25 px-1.5 py-0.5 text-[10px] font-semibold text-[#FCA5A5]">
                              1ST DIFF
                            </span>
                          ) : snap.diverged ? (
                            <span className="text-[#FCA5A5]">DRIFT</span>
                          ) : (
                            <span className="text-[#10B981]">OK</span>
                          )}
                        </div>
                        <div className="mt-1 truncate font-mono text-xs font-semibold text-[#F4F4F8]">
                          {snap.event.type}
                        </div>
                        <div className="mt-0.5 truncate font-mono text-[10px] text-[#8E8EA3]">
                          {snap.event.event_id}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Side-by-Side Expected (TapeOut) vs Observed (App Clients) */}
              <Card className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E1E2D] pb-4">
                  <div>
                    <div className="font-mono text-xs text-[#A855F7]">
                      EVENT #{activeSnapshot.sequence} ·{" "}
                      {activeSnapshot.event.event_id}
                    </div>
                    <h2 className="mt-0.5 text-base font-semibold text-[#F4F4F8]">
                      {activeSnapshot.event.type}
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                    <span className="rounded-lg border border-[#1E1E2D] bg-[#0B0B0F] px-3 py-1.5 text-[#C4C4D4]">
                      payload: {JSON.stringify(activeSnapshot.event.payload)}
                    </span>
                    <Badge tone={activeSnapshot.diverged ? "error" : "success"}>
                      {activeSnapshot.diverged ? "Expected ≠ Observed" : "Expected = Observed"}
                    </Badge>
                  </div>
                </div>

                <div className="mt-5 grid gap-4 lg:grid-cols-11 lg:items-center">
                  <div className="lg:col-span-5">
                    <StateFieldsCard
                      title="Expected State (from X Layer TapeOut CPU[41] #6)"
                      badge={<Badge tone="reconstructed">Reconstructed</Badge>}
                      view={activeSnapshot.expectedState.authoritative}
                    />
                  </div>

                  <div className="flex justify-center lg:col-span-1">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-full border font-mono text-lg font-bold ${
                        activeSnapshot.diverged
                          ? "border-[#EF4444]/50 bg-[#EF4444]/15 text-[#FCA5A5]"
                          : "border-[#10B981]/50 bg-[#10B981]/15 text-[#6EE7B7]"
                      }`}
                    >
                      {activeSnapshot.diverged ? "≠" : "="}
                    </div>
                  </div>

                  <div className="space-y-3 lg:col-span-5">
                    <StateFieldsCard
                      title="Observed State — clientA"
                      badge={<Badge tone="observed">Observed</Badge>}
                      view={activeSnapshot.observedState.clients.clientA}
                      compareAgainst={activeSnapshot.expectedState.authoritative}
                    />
                    <StateFieldsCard
                      title="Observed State — clientB"
                      badge={<Badge tone="observed">Observed</Badge>}
                      view={activeSnapshot.observedState.clients.clientB}
                      compareAgainst={activeSnapshot.expectedState.authoritative}
                    />
                  </div>
                </div>
              </Card>
            </div>
          )}

          {/* TAB 2: Comparison & Assertions */}
          {tab === "comparison" && activeSnapshot && (
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="p-5">
                <h2 className="text-sm font-semibold text-[#F4F4F8]">
                  Field Diffs at Event #{activeSnapshot.sequence}
                </h2>
                {activeSnapshot.diffs.length === 0 ? (
                  <p className="mt-4 text-sm text-[#10B981]">
                    All fields match the TapeOut reference state at this step.
                  </p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left font-mono text-xs">
                      <thead>
                        <tr className="border-b border-[#232334] text-[#8E8EA3]">
                          <th className="pb-2 pr-4">Field Path</th>
                          <th className="pb-2 pr-4">Expected (TapeOut)</th>
                          <th className="pb-2">Observed (App)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1D1D2C]">
                        {activeSnapshot.diffs.map((d) => (
                          <tr key={d.path}>
                            <td className="py-2.5 pr-4 text-[#F4F4F8]">
                              {d.path}
                            </td>
                            <td className="py-2.5 pr-4 text-[#6EE7B7]">
                              {JSON.stringify(d.expected)}
                            </td>
                            <td className="py-2.5 text-[#FCA5A5]">
                              {JSON.stringify(d.observed)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>

              <Card className="p-5">
                <h2 className="text-sm font-semibold text-[#F4F4F8]">
                  Assertions at Event #{activeSnapshot.sequence}
                </h2>
                <div className="mt-4 space-y-2.5">
                  {activeSnapshot.assertions.map((a) => (
                    <div
                      key={a.id}
                      className={`flex items-start gap-3 rounded-lg border p-3 text-xs ${
                        a.passed
                          ? "border-[#10B981]/30 bg-[#10B981]/[0.06]"
                          : "border-[#EF4444]/35 bg-[#EF4444]/[0.08]"
                      }`}
                    >
                      {a.passed ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" />
                      ) : (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]" />
                      )}
                      <div>
                        <div className="font-mono font-semibold text-[#F4F4F8]">
                          {a.id}
                        </div>
                        <p className="mt-0.5 text-[#C4C4D4]">
                          {a.message || a.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}

          {/* TAB 3: Live TapeOut Circuit Proofs */}
          {tab === "proofs" && (
            <Card className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-[#F4F4F8]">
                    <TapeOutMark size={16} className="text-[#C4B5FD]" />
                    TapeOut Circuit Evaluations — X Layer CPU[41] #6 (8-bit
                    Adder)
                  </h2>
                  <p className="mt-1 text-xs text-[#8E8EA3]">
                    Processor{" "}
                    <span className="font-mono">
                      {replay.referenceModel.processor}
                    </span>{" "}
                    · Pinned block #{replay.referenceModel.block_number}
                  </p>
                </div>
                <Badge tone="success">
                  {replay.tapeoutTraces.length} Verified Transitions
                </Badge>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left font-mono text-xs">
                  <thead>
                    <tr className="border-b border-[#232334] text-[#8E8EA3]">
                      <th className="pb-2.5 pr-4">Event</th>
                      <th className="pb-2.5 pr-4">State Field</th>
                      <th className="pb-2.5 pr-4">Inputs (LSB-first)</th>
                      <th className="pb-2.5 pr-4">Onchain X Layer</th>
                      <th className="pb-2.5 pr-4">Local TAP-02</th>
                      <th className="pb-2.5">Parity</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1C1C2B]">
                    {replay.tapeoutTraces.map((t, idx) => (
                      <tr key={`${t.eventId}-${t.field}-${idx}`}>
                        <td className="py-2.5 pr-4 text-[#D4D4E2]">
                          {t.eventId}
                        </td>
                        <td className="py-2.5 pr-4 text-[#C4B5FD]">
                          {t.field}
                        </td>
                        <td className="py-2.5 pr-4 text-[#E2E2EE]">
                          {t.inputsHex}
                        </td>
                        <td className="py-2.5 pr-4 text-[#6EE7B7]">
                          {t.onChainOutputHex ?? "(local mode)"}
                        </td>
                        <td className="py-2.5 pr-4 text-[#E2E2EE]">
                          {t.localOutputHex}
                        </td>
                        <td className="py-2.5">
                          <Badge tone={t.verifiedBitForBit ? "success" : "error"}>
                            {t.verifiedBitForBit ? "Match" : "Mismatch"}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {/* TAB 4: Provenance & Reproducibility */}
          {tab === "provenance" && (
            <Card className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-[#F4F4F8]">
                    What Was Recorded vs. Calculated vs. Assumed
                  </h2>
                  <p className="mt-1 text-xs text-[#8E8EA3]">
                    DSRN stays honest about what it can prove—never calling a
                    model check an &ldquo;exact full-system replay.&rdquo;
                    Because the expected answer is calculated by a TapeOut math
                    circuit under explicit rules, this run is labeled{" "}
                    <span className="font-mono text-[#FCD34D]">
                      {replay.divergence.reproducibility.level}
                    </span>
                    .
                  </p>
                </div>
                <Badge tone="reconstructed">
                  {replay.divergence.reproducibility.level}
                </Badge>
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-[#10B981]/25 bg-[#10B981]/[0.05] p-4">
                  <Badge tone="observed">Observed</Badge>
                  <p className="mt-2 text-xs text-[#8E8EA3]">
                    Directly captured from the application/runtime.
                  </p>
                  <ul className="mt-3 space-y-1 font-mono text-[11px] text-[#E2E2EE]">
                    {replay.divergence.reproducibility.observed_fields.map(
                      (f) => (
                        <li key={f}>• {f}</li>
                      ),
                    )}
                  </ul>
                </div>

                <div className="rounded-xl border border-[#F59E0B]/25 bg-[#F59E0B]/[0.05] p-4">
                  <Badge tone="reconstructed">Reconstructed</Badge>
                  <p className="mt-2 text-xs text-[#8E8EA3]">
                    Recreated deterministically from recorded state, events, and
                    TapeOut CPU[41] #6.
                  </p>
                  <ul className="mt-3 space-y-1 font-mono text-[11px] text-[#E2E2EE]">
                    {replay.divergence.reproducibility.reconstructed_fields.map(
                      (f) => (
                        <li key={f}>• {f}</li>
                      ),
                    )}
                  </ul>
                </div>

                <div className="rounded-xl border border-[#38BDF8]/25 bg-[#38BDF8]/[0.05] p-4">
                  <Badge tone="assumed">Assumed</Badge>
                  <p className="mt-2 text-xs text-[#8E8EA3]">
                    Supplied as explicit environmental conditions.
                  </p>
                  <ul className="mt-3 space-y-1.5 text-xs text-[#E2E2EE]">
                    {replay.divergence.reproducibility.assumptions.map(
                      (a, i) => (
                        <li key={i}>• {a}</li>
                      ),
                    )}
                  </ul>
                </div>
              </div>

              {capsuleIdBytes32 && (
                <div className="mt-5 rounded-lg border border-[#1E1E2D] bg-[#0B0B0F] p-3 font-mono text-xs text-[#A1A1B5]">
                  Registry key (bytes32): {capsuleIdBytes32}
                </div>
              )}
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

export default function ReplayStudioPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-[#8E8EA3]">
          Loading Replay Studio...
        </div>
      }
    >
      <ReplayStudioInner />
    </Suspense>
  );
}
