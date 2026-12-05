"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Download,
  Gamepad2,
  GitCompare,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Server,
  ShieldCheck,
  SlidersHorizontal,
  XCircle,
} from "lucide-react";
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
import { DsrnMascot } from "@/components/DsrnMascot";
import { TapeOutMark, XLayerMark } from "@/components/PartnerLogos";
import { MultiplayerArena } from "@/components/MultiplayerArena";
import { LedgerVisualizer } from "@/components/LedgerVisualizer";
import { GenericStateVisualizer } from "@/components/GenericStateVisualizer";
import { Interactive3DCircuit } from "@/components/Interactive3DCircuit";
import { TapeOutCircuitLab } from "@/components/TapeOutCircuitLab";
import { WhatIfDebugger } from "@/components/WhatIfDebugger";
import {
  ForensicSummaryStrip,
  TeamShareBar,
} from "@/components/TeamShareBar";
import { decodeCapsuleFromHash } from "@/lib/share";
import { useStudio } from "@/lib/store";
import type { AnyReplayResult } from "@/lib/studioTypes";
import type { ReplayCapsuleV1 } from "@dsrn/capsule/schema";
import type {
  JsonObject,
  NormalizedEvent,
  ReplayStepSnapshot,
} from "@dsrn/core/types";
import type { MultiplayerGameState } from "@dsrn/demos/multiplayerGame";
import type { LedgerCheckoutState } from "@dsrn/demos/ledgerCheckout";
import type { GenericRegisterState } from "@dsrn/core/genericAdapter";

type ReplayTab =
  | "trace"
  | "whatif"
  | "comparison"
  | "regression"
  | "proofs"
  | "provenance";
type DomainId = "game-state" | "ledger-checkout";

interface CrossEnvReportView {
  originalCapsuleId: string;
  schema: string;
  envALabel: string;
  envBLabel: string;
  envAReplay: AnyReplayResult;
  envBReplay: AnyReplayResult;
  stepComparisons: Array<{
    sequence: number;
    eventId: string;
    eventType: string;
    envADiverged: boolean;
    envBDiverged: boolean;
    envABetweenBDiffs: Array<{
      path: string;
      expected: unknown;
      observed: unknown;
    }>;
    envAFailedAssertions: number;
    envBFailedAssertions: number;
  }>;
  finalCrossEnvDiffs: Array<{
    path: string;
    expected: unknown;
    observed: unknown;
  }>;
  regressionFixed: boolean;
  summary: string;
  childCapsule: ReplayCapsuleV1;
  childCapsuleIdBytes32: `0x${string}`;
}

function GenericStateCard({
  title,
  badge,
  view,
  compareAgainst,
}: {
  title: string;
  badge: React.ReactNode;
  view: Record<string, unknown>;
  compareAgainst?: Record<string, unknown>;
}) {
  const keys = Object.keys(view);
  return (
    <div className="rounded-xl border border-[#302D25] bg-[#12120F] p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="text-xs font-semibold text-[#F5F1E8]">{title}</div>
        {badge}
      </div>
      <dl
        className={`grid grid-cols-2 gap-2 ${
          keys.length >= 5 ? "sm:grid-cols-5" : "sm:grid-cols-4"
        }`}
      >
        {keys.map((field) => {
          const val = view[field];
          const refVal = compareAgainst ? compareAgainst[field] : val;
          const differs = compareAgainst !== undefined && val !== refVal;
          return (
            <div
              key={field}
              className={`rounded-lg border px-2.5 py-2 font-mono ${
                differs
                  ? "border-[#E65B48]/60 bg-[#E65B48]/15 text-[#FECACA]"
                  : "border-[#2A2720] bg-[#171612] text-[#E2E2EE]"
              }`}
            >
              <dt className="truncate text-[10px] uppercase text-[#A5A195]">
                {field}
              </dt>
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
  const domainParam = searchParams.get("domain");

  const { status, capsules, getCapsuleById, saveCapsule } = useStudio();

  const [domain, setDomain] = useState<DomainId>(
    domainParam === "ledger-checkout" ? "ledger-checkout" : "game-state",
  );
  const [tab, setTab] = useState<ReplayTab>("trace");
  const [mode, setMode] = useState<"xlayer-live" | "local-tap02">(
    "xlayer-live",
  );
  const [showEditor, setShowEditor] = useState(false);

  // Editable event sequence so users can inject duplicate delivery or reorder events
  const [editableEvents, setEditableEvents] = useState<NormalizedEvent[]>([]);

  const [replay, setReplay] = useState<AnyReplayResult | null>(null);
  const [capsule, setCapsule] = useState<ReplayCapsuleV1 | null>(null);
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

  const [comparing, setComparing] = useState(false);
  const [compareErr, setCompareErr] = useState<string | null>(null);
  const [compareReport, setCompareReport] = useState<CrossEnvReportView | null>(
    null,
  );
  const [childSaved, setChildSaved] = useState(false);
  const [sharedLinkBanner, setSharedLinkBanner] = useState<string | null>(null);
  const [loadingSharedLink, setLoadingSharedLink] = useState(false);

  const handleRunCrossEnvCompare = async () => {
    if (!capsule) return;
    setComparing(true);
    setCompareErr(null);
    setChildSaved(false);
    try {
      const res = await fetch("/api/compare", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          capsule,
          mode,
          envALabel: "Env A · Original Recorded Build",
          envBLabel: "Env B · Candidate Fix Build",
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        comparison?: CrossEnvReportView;
      };
      if (!res.ok || !data.ok || !data.comparison) {
        throw new Error(data.error || "Cross-environment comparison failed");
      }
      setCompareReport(data.comparison);
      setTab("regression");
    } catch (err) {
      setCompareErr(err instanceof Error ? err.message : String(err));
    } finally {
      setComparing(false);
    }
  };

  const handleSaveChildFixCapsule = () => {
    if (!compareReport) return;
    saveCapsule({
      capsule: compareReport.childCapsule,
      capsuleIdBytes32: compareReport.childCapsuleIdBytes32,
      replay: compareReport.envBReplay,
      source: "captured",
      savedAt: new Date().toISOString(),
    });
    setChildSaved(true);
  };

  const dupKey =
    domain === "ledger-checkout"
      ? "duplicateDeliveryOnNodeB"
      : "duplicateDeliveryOnClientB";

  // Sync default events when status loads or domain changes
  useEffect(() => {
    if (!status) return;
    const srcEvents =
      domain === "ledger-checkout"
        ? status.ledgerScenario?.events
        : status.builtinScenario.events;
    if (srcEvents) {
      setEditableEvents(structuredClone(srcEvents) as NormalizedEvent[]);
    }
  }, [status, domain]);

  // Keyboard debugging shortcuts inside Replay Studio: ← / → step events, D jump to first divergence
  useEffect(() => {
    if (!replay || replay.snapshots.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const maxSeq = replay.snapshots[replay.snapshots.length - 1]?.sequence ?? 1;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setSelectedSeq((s) => Math.max(1, s - 1));
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setSelectedSeq((s) => Math.min(maxSeq, s + 1));
      } else if (
        e.key.toLowerCase() === "d" &&
        replay.divergence.firstDivergentSequence !== null
      ) {
        e.preventDefault();
        setSelectedSeq(replay.divergence.firstDivergentSequence);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [replay]);

  // Hydrate automatically if opened via a stateless Executable Replay Link (`/replay#capsule=...`)
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!window.location.hash.startsWith("#capsule=")) return;
    let cancelled = false;
    setLoadingSharedLink(true);
    setRunError(null);
    void (async () => {
      try {
        const rawJson = await decodeCapsuleFromHash(window.location.hash);
        if (!rawJson || cancelled) return;

        const verRes = await fetch("/api/capsule/verify", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ capsuleJson: rawJson }),
        });
        const verData = await verRes.json();
        if (!verRes.ok || !verData.ok || !verData.verification?.valid || !verData.capsule) {
          throw new Error(
            verData.verification?.errors?.join("; ") ||
              verData.error ||
              "Shared capsule link failed SHA-256 integrity verification.",
          );
        }

        const cap = verData.capsule as ReplayCapsuleV1;
        const reRes = await fetch("/api/capsule/re-replay", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ capsule: cap, mode: "xlayer-live" }),
        });
        const reData = await reRes.json();
        if (!reRes.ok || !reData.ok || !reData.report?.replayResult) {
          throw new Error(reData.error || "Live X Layer replay of shared link failed");
        }

        if (cancelled) return;
        const replayed = reData.report.replayResult as AnyReplayResult;
        if (cap.scenario.schema === "dsrn.ledger-checkout.v1") {
          setDomain("ledger-checkout");
        } else if (cap.scenario.schema === "dsrn.game-state.v1") {
          setDomain("game-state");
        }
        setCapsule(cap);
        setCapsuleIdBytes32(verData.capsuleIdBytes32 ?? null);
        setReplay(replayed);
        setSelectedSeq(
          replayed.divergence.firstDivergentSequence ??
            replayed.snapshots[0]?.sequence ??
            1,
        );
        if (verData.capsuleIdBytes32) {
          saveCapsule({
            capsule: cap,
            capsuleIdBytes32: verData.capsuleIdBytes32,
            replay: replayed,
            source: "imported",
            savedAt: new Date().toISOString(),
          });
        }
        setSharedLinkBanner(
          `Loaded executable bug report "${cap.capsule_id}" from shared link — SHA-256 verified and re-executed live on X Layer TapeOut.`,
        );
      } catch (err) {
        if (!cancelled) {
          setRunError(err instanceof Error ? err.message : String(err));
        }
      } finally {
        if (!cancelled) setLoadingSharedLink(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [saveCapsule]);

  // Hydrate if opened with ?capsule=<id>
  useEffect(() => {
    if (!capsuleParam) return;
    const found = getCapsuleById(capsuleParam);
    if (found) {
      const capDomain: DomainId =
        found.capsule.scenario.schema === "dsrn.ledger-checkout.v1"
          ? "ledger-checkout"
          : "game-state";
      setDomain(capDomain);
      setCapsule(found.capsule);
      setCapsuleIdBytes32(found.capsuleIdBytes32);
      if (found.capsule.scenario.schema !== "dsrn.custom-state.v1") {
        setEditableEvents(structuredClone(found.capsule.events));
      }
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

  const resetDefaultEvents = (withBug: boolean) => {
    if (!status) return;
    const srcEvents =
      domain === "ledger-checkout"
        ? status.ledgerScenario?.events
        : status.builtinScenario.events;
    if (!srcEvents) return;
    const cloned = structuredClone(srcEvents) as NormalizedEvent[];
    if (!withBug) {
      for (const e of cloned) {
        e.payload = { ...e.payload, [dupKey]: false };
      }
    }
    setEditableEvents(cloned);
  };

  const toggleDuplicateOnEvent = (idx: number) => {
    setEditableEvents((prev) =>
      prev.map((evt, i) => {
        if (i !== idx) return evt;
        const current = Boolean(evt.payload[dupKey]);
        return {
          ...evt,
          payload: { ...evt.payload, [dupKey]: !current },
        };
      }),
    );
  };

  const moveEvent = (idx: number, dir: -1 | 1) => {
    setEditableEvents((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const tmp = next[idx]!;
      next[idx] = next[target]!;
      next[target] = tmp;
      return next.map((e, i) => ({ ...e, sequence: i + 1 }));
    });
  };

  const executeReplay = async (overrideEvents?: NormalizedEvent[]) => {
    setRunning(true);
    setRunError(null);
    setReReplayStatus(null);
    try {
      const eventsToSend = overrideEvents ?? editableEvents;
      const res = await fetch("/api/replay", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          domain,
          mode,
          customEvents: eventsToSend.length > 0 ? eventsToSend : undefined,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        replay?: AnyReplayResult;
        capsule?: ReplayCapsuleV1;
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

  const handleSwitchDomain = (next: DomainId) => {
    setDomain(next);
    setReplay(null);
    setCapsule(null);
    setReReplayStatus(null);
    setRunError(null);
    setSelectedSeq(1);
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

  const handleRunWithdrawalRef = async () => {
    setRunning(true);
    setRunError(null);
    setReReplayStatus(null);
    setCompareReport(null);
    setChildSaved(false);
    setShowEditor(false);
    try {
      const res = await fetch("/api/replay", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ domain: "withdrawal", mode }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        replay?: AnyReplayResult;
        capsule?: ReplayCapsuleV1;
        capsuleIdBytes32?: `0x${string}`;
      };
      if (
        !res.ok ||
        !data.ok ||
        !data.replay ||
        !data.capsule ||
        !data.capsuleIdBytes32
      ) {
        throw new Error(data.error || "withdrawal.rcap replay failed");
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

  const handleExportCapsule = () => {
    if (!capsule) return;
    const blob = new Blob([JSON.stringify(capsule, null, 2) + "\n"], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${capsule.capsule_id}.rcap`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeSnapshot =
    replay?.snapshots.find((s) => s.sequence === selectedSeq) ??
    replay?.snapshots[0] ??
    null;

  const activeSchema =
    replay?.scenario.schema ??
    capsule?.scenario.schema ??
    (domain === "game-state"
      ? "dsrn.game-state.v1"
      : "dsrn.ledger-checkout.v1");
  const isCustom = activeSchema === "dsrn.custom-state.v1";
  const isGame = activeSchema === "dsrn.game-state.v1";

  const injectedBugCount = editableEvents.filter((e) =>
    Boolean(e.payload[dupKey]),
  ).length;

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-12">
      <Breadcrumbs
        items={[
          { label: "Studio", href: "/studio" },
          { label: "Replay Studio" },
        ]}
      />

      {/* Universal Scenario Bar — Custom Scenarios & Saved Capsules first, Reference Scenarios alongside */}
      <div className="mb-7 flex flex-wrap items-center gap-2.5">
        <Link
          href="/capsules/new"
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
            isCustom
              ? "border-[#F2A900] bg-[#F2A900]/15 text-[#F5F1E8]"
              : "border-dashed border-[#F2A900]/55 bg-transparent text-[#FFBD45] hover:border-[#F2A900] hover:text-white"
          }`}
        >
          <Plus className="h-3.5 w-3.5" />
          Build Custom Scenario (Any App)
        </Link>

        {capsules.length > 0 && (
          <select
            aria-label="Load saved session capsule"
            value={capsule?.capsule_id ?? ""}
            onChange={(e) => {
              const found = getCapsuleById(e.target.value);
              if (!found) return;
              setCapsule(found.capsule);
              setCapsuleIdBytes32(found.capsuleIdBytes32);
              setCompareReport(null);
              setChildSaved(false);
              if (found.replay) {
                setReplay(found.replay);
                setSelectedSeq(
                  found.replay.divergence.firstDivergentSequence ??
                    found.replay.snapshots[0]?.sequence ??
                    1,
                );
              }
            }}
            className="h-9 rounded-lg border border-[#302D25] bg-[#12120F] px-2.5 font-mono text-xs text-[#D4D4E2] focus:border-[#F2A900] focus:outline-none"
          >
            <option value="" disabled>
              Session Capsules ({capsules.length})
            </option>
            {capsules.map((c) => (
              <option key={c.capsule.capsule_id} value={c.capsule.capsule_id}>
                {c.capsule.scenario.domain} · {c.capsule.capsule_id.slice(0, 18)}
              </option>
            ))}
          </select>
        )}

        <span
          className="hidden h-4 w-px bg-[#302D25] sm:inline-block"
          aria-hidden="true"
        />

        <span className="font-mono text-[11px] uppercase tracking-wider text-[#787366]">
          Reference Scenarios:
        </span>

        <button
          type="button"
          onClick={() => void handleRunWithdrawalRef()}
          disabled={running}
          className={`group relative inline-flex items-center gap-2 rounded-lg bg-transparent px-3 py-2 font-mono text-xs font-medium transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer ${
            capsule?.capsule_id === "withdrawal-rcap-ref"
              ? "text-[#FFBD45]"
              : "text-[#A5A195] hover:text-white"
          }`}
        >
          <span className="relative inline-flex items-center gap-2">
            <span>withdrawal.rcap</span>
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute -bottom-1 left-0 right-0 h-[1.5px] origin-right bg-[#F2A900] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                capsule?.capsule_id === "withdrawal-rcap-ref"
                  ? "scale-x-100"
                  : "scale-x-0 group-hover:scale-x-100"
              }`}
            />
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setCompareReport(null);
            handleSwitchDomain("ledger-checkout");
          }}
          className={`group relative inline-flex items-center gap-2 rounded-lg bg-transparent px-3 py-2 text-xs font-medium transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer ${
            domain === "ledger-checkout" && !isCustom
              ? "text-[#FFBD45]"
              : "text-[#A5A195] hover:text-white"
          }`}
        >
          <span className="relative inline-flex items-center gap-2">
            <Server className="h-3.5 w-3.5 text-[#F2A900]" />
            Checkout Ledger
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute -bottom-1 left-0 right-0 h-[1.5px] origin-right bg-[#F2A900] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                domain === "ledger-checkout" && !isCustom
                  ? "scale-x-100"
                  : "scale-x-0 group-hover:scale-x-100"
              }`}
            />
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setCompareReport(null);
            handleSwitchDomain("game-state");
          }}
          className={`group relative inline-flex items-center gap-2 rounded-lg bg-transparent px-3 py-2 text-xs font-medium transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer ${
            domain === "game-state" && !isCustom
              ? "text-[#FFBD45]"
              : "text-[#A5A195] hover:text-white"
          }`}
        >
          <span className="relative inline-flex items-center gap-2">
            <Gamepad2 className="h-3.5 w-3.5 text-[#F2A900]" />
            Multiplayer State
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute -bottom-1 left-0 right-0 h-[1.5px] origin-right bg-[#F2A900] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                domain === "game-state" && !isCustom
                  ? "scale-x-100"
                  : "scale-x-0 group-hover:scale-x-100"
              }`}
            />
          </span>
        </button>
      </div>

      {/* Top Action Header */}
      <div className="flex flex-col justify-between gap-5 border-b border-[#2A2720] pb-8 lg:flex-row lg:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 font-mono text-xs text-[#A5A195]">
            <span className="text-[#FFBD45]">{activeSchema}</span>
            <span className="text-[#44445C]">·</span>
            <span className="inline-flex items-center gap-1.5 text-[#E8E8F2]">
              <TapeOutMark size={14} className="text-[#FFBD45]" />
              CPU[41] #{replay?.referenceModel.circuit_id ?? (isCustom ? 16 : 6)}{" "}
              ({(replay?.referenceModel.circuit_id ?? (isCustom ? 16 : 6)) === 16 ? "32-bit · 288 NAND" : "72 NAND"})
            </span>
            <span className="text-[#44445C]">·</span>
            <span className="inline-flex items-center gap-1.5 text-[#E8E8F2]">
              <XLayerMark size={12} className="text-[#F5F1E8]" />
              X Layer 196
            </span>
            {capsule && (
              <Badge tone="reconstructed">
                {capsule.reproducibility.level}
              </Badge>
            )}
          </div>
          <h1 className="mt-2 text-2xl font-bold text-[#F5F1E8] sm:text-3xl">
            Replay Studio
          </h1>
          <p className="mt-1 text-sm text-[#A5A195]">
            Step through a recorded scenario, inject or reorder bugs yourself,
            watch the visual simulation diverge, and verify every transition on
            X Layer TapeOut.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setShowEditor((s) => !s)}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {showEditor ? "Hide" : "Edit"} Events ({injectedBugCount}{" "}
            {injectedBugCount === 1 ? "bug" : "bugs"})
          </Button>

          <select
            aria-label="TapeOut Execution Mode"
            value={mode}
            onChange={(e) =>
              setMode(e.target.value as "xlayer-live" | "local-tap02")
            }
            className="h-9 rounded-lg border border-[#302D25] bg-[#12120F] px-2.5 font-mono text-xs text-[#E2E2EE] focus:border-[#F2A900] focus:outline-none"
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

      {/* Interactive Event Editor & Fault Injector */}
      {showEditor && editableEvents.length > 0 && (
        <Card className="mt-5 border-[#F2A900]/35 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2A2720] pb-3">
            <div>
              <h2 className="text-sm font-semibold text-[#F5F1E8]">
                Interactive Event Sequence &amp; Fault Injector
              </h2>
              <p className="mt-0.5 text-xs text-[#A5A195]">
                Toggle duplicate packet delivery on any step (try toggling Step
                #1 movement in Game Demo to watch Player B split positions on
                the 2D map!) or reorder events, then click Run Live Replay.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => resetDefaultEvents(true)}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Default Bug
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => resetDefaultEvents(false)}
              >
                Clear All Bugs (Fixed)
              </Button>
            </div>
          </div>

          <div className="mt-3 space-y-2">
            {editableEvents.map((evt, idx) => {
              const hasDup = Boolean(evt.payload[dupKey]);
              return (
                <div
                  key={`${evt.event_id}-${idx}`}
                  className={`flex flex-col gap-2 rounded-lg border px-3 py-2.5 font-mono text-xs sm:flex-row sm:items-center sm:justify-between ${
                    hasDup
                      ? "border-[#E65B48]/45 bg-[#E65B48]/10 text-[#FECACA]"
                      : "border-[#2A2720] bg-[#0A0A09] text-[#D4D4E2]"
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[#A5A195]">#{evt.sequence}</span>
                    <span className="font-semibold text-[#F5F1E8]">
                      {evt.event_id}
                    </span>
                    <span className="text-[#FFBD45]">{evt.type}</span>
                    <span className="text-[11px] text-[#A5A195]">
                      {JSON.stringify(
                        Object.fromEntries(
                          Object.entries(evt.payload).filter(
                            ([k]) => k !== dupKey,
                          ),
                        ),
                      )}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleDuplicateOnEvent(idx)}
                      className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                        hasDup
                          ? "border-[#E65B48]/60 bg-[#E65B48]/20 text-[#FECACA]"
                          : "border-[#38342B] bg-transparent text-[#A5A195] hover:border-[#F2A900] hover:text-white"
                      }`}
                    >
                      {hasDup ? "Duplicate Bug: ON" : "+ Inject Duplicate"}
                    </button>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveEvent(idx, -1)}
                      aria-label="Move event up"
                      className="rounded border border-[#302D25] p-1 text-[#A5A195] hover:text-white disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === editableEvents.length - 1}
                      onClick={() => moveEvent(idx, 1)}
                      aria-label="Move event down"
                      className="rounded border border-[#302D25] p-1 text-[#A5A195] hover:text-white disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {runError && (
        <div className="mt-6">
          <ErrorBanner title="Replay error" message={runError} />
        </div>
      )}

      {/* Pre-run Scenario Card */}
      {!replay && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <Card className="p-6 lg:col-span-7">
            <h2 className="text-base font-semibold text-[#F5F1E8]">
              {domain === "game-state"
                ? "Built-In Demo 1: Multiplayer Game Desynchronization"
                : "Built-In Demo 2: Checkout & Ledger Double-Charge Race"}
            </h2>
            <p className="mt-1.5 text-sm leading-6 text-[#A5A195]">
              {domain === "game-state" ? (
                <>
                  Two players (<strong>clientA</strong> and{" "}
                  <strong>clientB</strong>) start at the exact same position
                  with identical coins and potions. When a duplicate packet
                  arrives on <strong>clientB</strong> without deduplication, its
                  view splits away from both <strong>clientA</strong> and the
                  live X Layer TapeOut circuit.
                </>
              ) : (
                <>
                  Two backend checkout replicas (<strong>nodeA</strong> and{" "}
                  <strong>nodeB</strong>) process warehouse restocks, cart
                  reservations, and wallet charges on the exact same Replay
                  Engine and X Layer TapeOut <strong>CPU[41] #6</strong>{" "}
                  circuit. On a retried payment webhook (<code>tx-3</code>),{" "}
                  <strong>nodeB</strong> double-charges the customer wallet.
                </>
              )}
            </p>

            <div className="mt-5 flex flex-wrap gap-3">
              <Button onClick={() => void executeReplay()} loading={running}>
                <Play className="h-4 w-4" />
                Run Live Replay on X Layer
              </Button>
              <Button
                variant="secondary"
                onClick={() => setShowEditor(true)}
              >
                <SlidersHorizontal className="h-4 w-4" />
                Customize / Inject Own Bug
              </Button>
            </div>
          </Card>

          <Card className="p-5 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#F5F1E8]">
                Ordered Input Events
              </h3>
              <Badge tone="observed">Observed Input</Badge>
            </div>
            {editableEvents.length > 0 ? (
              <div className="mt-3 space-y-1.5 font-mono text-xs">
                {editableEvents.map((evt) => (
                  <div
                    key={`${evt.sequence}-${evt.event_id}`}
                    className="flex items-center justify-between rounded-lg border border-[#2A2720] bg-[#0A0A09] px-3 py-2 text-[#C4C4D4]"
                  >
                    <span>
                      #{evt.sequence} {evt.event_id} · {evt.type}
                    </span>
                    {Boolean(evt.payload[dupKey]) && (
                      <Badge tone="error">dup injected</Badge>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-3 h-40 animate-pulse rounded-lg bg-[#1B1A16]" />
            )}
          </Card>
        </div>
      )}

      {loadingSharedLink && (
        <div className="mt-6 rounded-xl border border-[#F2A900]/40 bg-[#F2A900]/[0.07] p-4 font-mono text-xs text-[#FFBD45]">
          Decoding shared executable bug link, verifying SHA-256 integrity, and
          re-executing live on X Layer TapeOut CPU[41] #6...
        </div>
      )}

      {sharedLinkBanner && (
        <div className="mt-6 flex items-center gap-2.5 rounded-xl border border-[#25B47A]/40 bg-[#25B47A]/[0.07] p-4 text-xs text-[#A7F3D0]">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#25B47A]" />
          <span>{sharedLinkBanner}</span>
        </div>
      )}

      {/* Active Replay Results */}
      {replay && capsule && (
        <div className="mt-8 space-y-7">
          {/* Instant Forensic Summary Strip + Team Share Bar */}
          <ForensicSummaryStrip capsule={capsule} />

          <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#302D25] bg-[#12120F]/90 px-4 py-3 lg:flex-row lg:items-center">
            <TeamShareBar capsule={capsule} />
            <div className="flex flex-wrap items-center gap-3">
              <span className="hidden font-mono text-[11px] text-[#787366] xl:inline">
                ← / → step · D first drift · ⌘K jump
              </span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => void handleDeterministicReReplay()}
                loading={reReplaying}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Verify Determinism
              </Button>
            </div>
          </div>

          {/* First Divergence / Match Banner */}
          {replay.divergence.hasDivergence ? (
            <div className="rounded-xl border border-[#E65B48]/45 bg-[#E65B48]/[0.09] p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-start gap-3">
                  <DsrnMascot
                    mood="discovering"
                    size={60}
                    className="hidden shrink-0 sm:inline-flex"
                  />
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#E65B48] sm:hidden" />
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
                    onClick={() => setTab("whatif")}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5 text-[#F2A900]" />
                    What-If Debugger
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={handleExportCapsule}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export .rcap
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
            <div className="rounded-xl border border-[#25B47A]/40 bg-[#25B47A]/[0.08] p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center gap-3">
                  <DsrnMascot
                    mood="happy"
                    size={58}
                    className="hidden shrink-0 sm:inline-flex"
                  />
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#25B47A] sm:hidden" />
                  <div>
                    <div className="text-sm font-semibold text-[#A7F3D0]">
                      Zero Divergence — Observed State Matches X Layer TapeOut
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
                    Export .rcap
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

          {reReplayStatus && (
            <Card className="border-[#F2A900]/40 bg-[#F2A900]/[0.08] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="inline-flex items-center gap-2 font-medium text-[#FFBD45]">
                  <CheckCircle2 className="h-4 w-4 text-[#25B47A]" />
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

          {/* Capsule Commitment Strip */}
          <div className="grid divide-y divide-[#2A2720] border-y border-[#2A2720] py-4 text-xs sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
            <div className="py-2 lg:py-0 lg:pr-4">
              <div className="text-[11px] text-[#787366]">Capsule ID</div>
              <div className="mt-1 truncate font-mono text-[#F5F1E8]">
                {capsule.capsule_id}
              </div>
            </div>
            <div className="py-2 lg:px-4 lg:py-0">
              <div className="text-[11px] text-[#787366]">
                Manifest SHA-256
              </div>
              <div className="mt-1 flex items-center gap-1.5 font-mono text-[#FFBD45]">
                <span>{truncateHex(capsule.integrity.manifest_hash, 10, 6)}</span>
                <CopyButton value={capsule.integrity.manifest_hash} label="" />
              </div>
            </div>
            <div className="py-2 lg:px-4 lg:py-0">
              <div className="flex items-center gap-1.5 text-[11px] text-[#787366]">
                <TapeOutMark size={12} className="text-[#FFBD45]" />
                <span>TapeOut Circuit &amp; Pinned Block</span>
              </div>
              <div className="mt-1 font-mono text-[#E2E2EE]">
                CPU[41] #{replay.referenceModel.circuit_id} @ #
                {replay.referenceModel.block_number}
              </div>
            </div>
            <div className="py-2 lg:pl-4 lg:py-0">
              <div className="flex items-center gap-1.5 text-[11px] text-[#787366]">
                <XLayerMark size={11} className="text-[#E2E2EE]" />
                <span>TapeOut Bit-for-Bit Parity</span>
              </div>
              <div className="mt-1 font-mono text-[#25B47A]">
                {replay.tapeoutTraces.filter((t) => t.verifiedBitForBit).length}
                /{replay.tapeoutTraces.length} evaluations ({replay.executionMode})
              </div>
            </div>
          </div>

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
                id: "whatif",
                label: "What-If Time-Travel",
              },
              {
                id: "comparison",
                label: "Diffs & Assertions",
                count:
                  replay.divergence.differingFields.length +
                  replay.divergence.failedAssertions.length,
              },
              {
                id: "regression",
                label: "Cross-Env & Fix Regression",
              },
              {
                id: "proofs",
                label: "Onchain Circuit Proofs & Lab",
                count: replay.tapeoutTraces.length,
              },
              { id: "provenance", label: "Data Trust & Assumptions" },
            ]}
          />

          {/* TAB 1B: Interactive What-If Time-Travel Debugger */}
          {tab === "whatif" && (
            <WhatIfDebugger
              capsule={capsule}
              replay={replay}
              mode={mode}
              onSaveAndLoadFix={(outcome) => {
                saveCapsule({
                  capsule: outcome.capsule,
                  capsuleIdBytes32: outcome.capsuleIdBytes32,
                  replay: outcome.replay,
                  source: "captured",
                  savedAt: new Date().toISOString(),
                });
                setCapsule(outcome.capsule);
                setCapsuleIdBytes32(outcome.capsuleIdBytes32);
                setReplay(outcome.replay);
                setSelectedSeq(
                  outcome.replay.divergence.firstDivergentSequence ?? 1,
                );
                setTab("trace");
              }}
            />
          )}

          {/* TAB 1: Visual Simulation + Interactive Event Scrubber + Side-by-Side State */}
          {tab === "trace" && activeSnapshot && (
            <div className="space-y-5">
              {/* Visual Simulation: 2D Arena (Game) | Ledger Bars (Checkout) | Dynamic Universal Registers (Any Custom App) */}
              {isCustom ? (
                <GenericStateVisualizer
                  scenarioName={replay.scenario.name || "Custom Scenario"}
                  domain={replay.scenario.domain}
                  snapshots={
                    replay.snapshots as ReplayStepSnapshot<GenericRegisterState>[]
                  }
                  selectedSeq={activeSnapshot.sequence}
                  firstDivergentSeq={replay.divergence.firstDivergentSequence}
                  onSelectSeq={setSelectedSeq}
                />
              ) : isGame ? (
                <MultiplayerArena
                  initialState={replay.initialState as MultiplayerGameState}
                  snapshots={
                    replay.snapshots as ReplayStepSnapshot<MultiplayerGameState>[]
                  }
                  selectedSeq={activeSnapshot.sequence}
                  firstDivergentSeq={replay.divergence.firstDivergentSequence}
                  onSelectSeq={setSelectedSeq}
                />
              ) : (
                <LedgerVisualizer
                  snapshots={
                    replay.snapshots as ReplayStepSnapshot<LedgerCheckoutState>[]
                  }
                  selectedSeq={activeSnapshot.sequence}
                  firstDivergentSeq={replay.divergence.firstDivergentSequence}
                  onSelectSeq={setSelectedSeq}
                />
              )}

              {/* Event Scrubber */}
              <div>
                <div className="mb-2 flex items-center justify-between text-xs text-[#A5A195]">
                  <span>Click any step to inspect exact expected vs. observed values</span>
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
                              ? "border-[#E65B48] bg-[#E65B48]/15"
                              : "border-[#F2A900] bg-[#F2A900]/15"
                            : snap.diverged
                              ? "border-[#E65B48]/35 bg-[#161018] hover:border-[#E65B48]/60"
                              : "border-[#302D25] bg-[#12120F] hover:border-[#464135]"
                        }`}
                      >
                        <div className="flex items-center justify-between font-mono text-[11px]">
                          <span className="text-[#A5A195]">
                            #{snap.sequence}
                          </span>
                          {isFirstDiv ? (
                            <span className="rounded bg-[#E65B48]/25 px-1.5 py-0.5 text-[10px] font-semibold text-[#FCA5A5]">
                              1ST DIFF
                            </span>
                          ) : snap.diverged ? (
                            <span className="text-[#FCA5A5]">DRIFT</span>
                          ) : (
                            <span className="text-[#25B47A]">OK</span>
                          )}
                        </div>
                        <div className="mt-1 truncate font-mono text-xs font-semibold text-[#F5F1E8]">
                          {snap.event.type}
                        </div>
                        <div className="mt-0.5 truncate font-mono text-[10px] text-[#A5A195]">
                          {snap.event.event_id}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Exact Expected vs Observed State Diff Panel */}
              <Card className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2A2720] pb-4">
                  <div>
                    <div className="font-mono text-xs text-[#F2A900]">
                      EVENT #{activeSnapshot.sequence} ·{" "}
                      {activeSnapshot.event.event_id}
                    </div>
                    <h2 className="mt-0.5 text-base font-semibold text-[#F5F1E8]">
                      {activeSnapshot.event.type}
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                    <span className="rounded-lg border border-[#2A2720] bg-[#0A0A09] px-3 py-1.5 text-[#C4C4D4]">
                      payload: {JSON.stringify(activeSnapshot.event.payload)}
                    </span>
                    <Badge tone={activeSnapshot.diverged ? "error" : "success"}>
                      {activeSnapshot.diverged
                        ? "Expected ≠ Observed"
                        : "Expected = Observed"}
                    </Badge>
                  </div>
                </div>

                {(() => {
                  if (isCustom) {
                    const expVals = (activeSnapshot.expectedState as JsonObject)
                      .values as Record<string, unknown>;
                    const obsVals = (activeSnapshot.observedState as JsonObject)
                      .values as Record<string, unknown>;
                    return (
                      <div className="mt-5 grid gap-4 lg:grid-cols-11 lg:items-center">
                        <div className="lg:col-span-5">
                          <GenericStateCard
                            title="Expected State (X Layer TapeOut CPU[41] #6)"
                            badge={
                              <Badge tone="reconstructed">Reconstructed</Badge>
                            }
                            view={expVals}
                          />
                        </div>
                        <div className="flex justify-center lg:col-span-1">
                          <div
                            className={`flex h-10 w-10 items-center justify-center rounded-full border font-mono text-lg font-bold ${
                              activeSnapshot.diverged
                                ? "border-[#E65B48]/50 bg-[#E65B48]/15 text-[#FCA5A5]"
                                : "border-[#25B47A]/50 bg-[#25B47A]/15 text-[#6EE7B7]"
                            }`}
                          >
                            {activeSnapshot.diverged ? "≠" : "="}
                          </div>
                        </div>
                        <div className="lg:col-span-5">
                          <GenericStateCard
                            title="Observed State (Your Application)"
                            badge={<Badge tone="observed">Observed</Badge>}
                            view={obsVals}
                            compareAgainst={expVals}
                          />
                        </div>
                      </div>
                    );
                  }
                  const expAuth = (activeSnapshot.expectedState as JsonObject)
                    .authoritative as Record<string, unknown>;
                  const obsGroup = isGame
                    ? ((activeSnapshot.observedState as JsonObject)
                        .clients as Record<string, Record<string, unknown>>)
                    : ((activeSnapshot.observedState as JsonObject)
                        .nodes as Record<string, Record<string, unknown>>);
                  const [firstKey, secondKey] = isGame
                    ? ["clientA", "clientB"]
                    : ["nodeA", "nodeB"];
                  return (
                    <div className="mt-5 grid gap-4 lg:grid-cols-11 lg:items-center">
                      <div className="lg:col-span-5">
                        <GenericStateCard
                          title="Expected State (X Layer TapeOut CPU[41] #6)"
                          badge={
                            <Badge tone="reconstructed">Reconstructed</Badge>
                          }
                          view={expAuth}
                        />
                      </div>

                      <div className="flex justify-center lg:col-span-1">
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-full border font-mono text-lg font-bold ${
                            activeSnapshot.diverged
                              ? "border-[#E65B48]/50 bg-[#E65B48]/15 text-[#FCA5A5]"
                              : "border-[#25B47A]/50 bg-[#25B47A]/15 text-[#6EE7B7]"
                          }`}
                        >
                          {activeSnapshot.diverged ? "≠" : "="}
                        </div>
                      </div>

                      <div className="space-y-3 lg:col-span-5">
                        <GenericStateCard
                          title={`Observed State — ${firstKey}`}
                          badge={<Badge tone="observed">Observed</Badge>}
                          view={obsGroup[firstKey!]!}
                          compareAgainst={expAuth}
                        />
                        <GenericStateCard
                          title={`Observed State — ${secondKey}`}
                          badge={<Badge tone="observed">Observed</Badge>}
                          view={obsGroup[secondKey!]!}
                          compareAgainst={expAuth}
                        />
                      </div>
                    </div>
                  );
                })()}
              </Card>
            </div>
          )}

          {/* TAB 2: Comparison & Assertions */}
          {tab === "comparison" && activeSnapshot && (
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="p-5">
                <h2 className="text-sm font-semibold text-[#F5F1E8]">
                  Field Diffs at Event #{activeSnapshot.sequence}
                </h2>
                {activeSnapshot.diffs.length === 0 ? (
                  <p className="mt-4 text-sm text-[#25B47A]">
                    All fields match the TapeOut reference state at this step.
                  </p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left font-mono text-xs">
                      <thead>
                        <tr className="border-b border-[#302D25] text-[#A5A195]">
                          <th className="pb-2 pr-4">Field Path</th>
                          <th className="pb-2 pr-4">Expected (TapeOut)</th>
                          <th className="pb-2">Observed (App)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#2A2720]">
                        {activeSnapshot.diffs.map((d) => (
                          <tr key={d.path}>
                            <td className="py-2.5 pr-4 text-[#F5F1E8]">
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
                <h2 className="text-sm font-semibold text-[#F5F1E8]">
                  Assertions at Event #{activeSnapshot.sequence}
                </h2>
                <div className="mt-4 space-y-2.5">
                  {activeSnapshot.assertions.map((a) => (
                    <div
                      key={a.id}
                      className={`flex items-start gap-3 rounded-lg border p-3 text-xs ${
                        a.passed
                          ? "border-[#25B47A]/30 bg-[#25B47A]/[0.06]"
                          : "border-[#E65B48]/35 bg-[#E65B48]/[0.08]"
                      }`}
                    >
                      {a.passed ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#25B47A]" />
                      ) : (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E65B48]" />
                      )}
                      <div>
                        <div className="font-mono font-semibold text-[#F5F1E8]">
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

          {/* TAB 3: Multi-Runtime Comparison + Level 3 Cross-Environment Regression */}
          {tab === "regression" && (
            <div className="space-y-6">
              {/* One Scenario. Multiple Runtimes Card (matching DSRN multi-implementation architecture) */}
              <Card className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#24221C] pb-4">
                  <div>
                    <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#FFBD45]">
                      One Scenario · Multiple Implementations
                    </div>
                    <h2 className="mt-1 text-base font-semibold text-[#F5F1E8]">
                      Common State &amp; Input Schema Across Independent Runtimes
                    </h2>
                    <p className="mt-1 text-xs text-[#A5A195]">
                      The same portable capsule (
                      <code className="font-mono text-[#F5F1E8]">
                        {capsule.capsule_id}.rcap
                      </code>
                      ) is evaluated independently across your recorded app
                      runtime, the local TypeScript TAP-02 evaluator, and the
                      live X Layer EVM TapeOut contract.
                    </p>
                  </div>
                  <Badge tone="violet">{capsule.scenario.schema}</Badge>
                </div>

                <div className="mt-5 grid gap-4 md:grid-cols-3">
                  <div
                    className={`rounded-xl border p-4 ${
                      replay.divergence.hasDivergence
                        ? "border-[#E65B48]/45 bg-[#E65B48]/[0.06]"
                        : "border-[#25B47A]/40 bg-[#25B47A]/[0.06]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#A5A195]">
                        Target Runtime
                      </span>
                      <Badge
                        tone={replay.divergence.hasDivergence ? "error" : "success"}
                      >
                        {replay.divergence.hasDivergence
                          ? `Drift @ #${replay.divergence.firstDivergentSequence}`
                          : "Matched"}
                      </Badge>
                    </div>
                    <div className="mt-2 text-sm font-semibold text-[#FFFFFF]">
                      Application Adapter
                    </div>
                    <div className="mt-1 font-mono text-xs text-[#A5A195]">
                      {replay.environment.adapter} · {replay.events.length} events
                    </div>
                    <div className="mt-3 rounded-lg border border-[#24221C] bg-[#0A0A09] p-2.5 font-mono text-[11px] text-[#D4CFC4] break-all">
                      {JSON.stringify(
                        (replay.finalObservedState as JsonObject).values ??
                          replay.finalObservedState,
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#25B47A]/40 bg-[#25B47A]/[0.05] p-4">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#A5A195]">
                        Independent Local
                      </span>
                      <Badge tone="success">TAP-02 Parity</Badge>
                    </div>
                    <div className="mt-2 text-sm font-semibold text-[#FFFFFF]">
                      TypeScript Reference VM
                    </div>
                    <div className="mt-1 font-mono text-xs text-[#A5A195]">
                      src/tapeout/tap02.ts · {replay.tapeoutTraces.length} evals
                    </div>
                    <div className="mt-3 rounded-lg border border-[#24221C] bg-[#0A0A09] p-2.5 font-mono text-[11px] text-[#6EE7B7] break-all">
                      {JSON.stringify(
                        (replay.finalExpectedState as JsonObject).values ??
                          replay.finalExpectedState,
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#F2A900]/40 bg-[#F2A900]/[0.05] p-4">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#A5A195]">
                        Onchain Hardware
                      </span>
                      <Badge tone="violet">X Layer 196</Badge>
                    </div>
                    <div className="mt-2 text-sm font-semibold text-[#FFFFFF]">
                      EVM TapeOut CPU[41] #{replay.referenceModel.circuit_id}
                    </div>
                    <div className="mt-1 font-mono text-xs text-[#A5A195]">
                      Block #{replay.referenceModel.block_number} ·{" "}
                      {replay.tapeoutTraces.filter((t) => t.verifiedBitForBit).length}
                      /{replay.tapeoutTraces.length} bit-exact
                    </div>
                    <div className="mt-3 rounded-lg border border-[#24221C] bg-[#0A0A09] p-2.5 font-mono text-[11px] text-[#FFBD45] break-all">
                      {JSON.stringify(
                        (replay.finalExpectedState as JsonObject).values ??
                          replay.finalExpectedState,
                      )}
                    </div>
                  </div>
                </div>
              </Card>

              <Card className="p-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex items-center gap-2">
                      <GitCompare className="h-4 w-4 text-[#F2A900]" />
                      <h2 className="text-sm font-semibold text-[#F5F1E8]">
                        Cross-Environment Comparison &amp; Regression Fix Proof
                      </h2>
                      <Badge tone="violet">Level 3 · Reuse</Badge>
                    </div>
                    <p className="mt-1 text-xs text-[#A5A195]">
                      Replays this capsule&apos;s exact ordered events across{" "}
                      <span className="text-[#E2E2EE]">
                        Environment A (Original Recorded Build)
                      </span>{" "}
                      and{" "}
                      <span className="text-[#E2E2EE]">
                        Environment B (Candidate Patched Build)
                      </span>{" "}
                      against live X Layer TapeOut, then packages a linked child
                      Replay Capsule (
                      <span className="font-mono text-[#FFBD45]">
                        parent_capsule_id
                      </span>
                      ) proving the regression is resolved.
                    </p>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => void handleRunCrossEnvCompare()}
                    loading={comparing}
                  >
                    <GitCompare className="h-3.5 w-3.5" />
                    Run Before vs. After Fix Check
                  </Button>
                </div>

                {compareErr && (
                  <div className="mt-4">
                    <ErrorBanner
                      title="Cross-environment comparison error"
                      message={compareErr}
                    />
                  </div>
                )}

                {compareReport && (
                  <div className="mt-5 space-y-5">
                    <div
                      className={`rounded-xl border p-4 text-xs ${
                        compareReport.regressionFixed
                          ? "border-[#25B47A]/40 bg-[#25B47A]/[0.07]"
                          : "border-[#E65B48]/40 bg-[#E65B48]/[0.07]"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-semibold text-[#F5F1E8]">
                          {compareReport.regressionFixed ? (
                            <CheckCircle2 className="h-4 w-4 text-[#25B47A]" />
                          ) : (
                            <XCircle className="h-4 w-4 text-[#E65B48]" />
                          )}
                          <span>
                            {compareReport.regressionFixed
                              ? "Regression Fix Verified Across Environments"
                              : "Candidate Build Still Diverges"}
                          </span>
                        </div>
                        <Badge
                          tone={
                            compareReport.regressionFixed ? "success" : "error"
                          }
                        >
                          {compareReport.childCapsule.reproducibility.level}
                        </Badge>
                      </div>
                      <p className="mt-2 text-[#D4D4E2]">
                        {compareReport.summary}
                      </p>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left font-mono text-xs">
                        <thead>
                          <tr className="border-b border-[#302D25] text-[#A5A195]">
                            <th className="pb-2.5 pr-4">Seq</th>
                            <th className="pb-2.5 pr-4">Event</th>
                            <th className="pb-2.5 pr-4">Env A (Recorded)</th>
                            <th className="pb-2.5 pr-4">Env B (Patched)</th>
                            <th className="pb-2.5">Env A vs Env B Diffs</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#2A2720]">
                          {compareReport.stepComparisons.map((row) => (
                            <tr key={row.sequence}>
                              <td className="py-2.5 pr-4 text-[#A5A195]">
                                #{row.sequence}
                              </td>
                              <td className="py-2.5 pr-4 text-[#F5F1E8]">
                                {row.eventId}{" "}
                                <span className="text-[#787366]">
                                  ({row.eventType})
                                </span>
                              </td>
                              <td className="py-2.5 pr-4">
                                <Badge
                                  tone={row.envADiverged ? "error" : "success"}
                                >
                                  {row.envADiverged
                                    ? `Diverged (${row.envAFailedAssertions} fail)`
                                    : "Matched"}
                                </Badge>
                              </td>
                              <td className="py-2.5 pr-4">
                                <Badge
                                  tone={row.envBDiverged ? "error" : "success"}
                                >
                                  {row.envBDiverged
                                    ? `Diverged (${row.envBFailedAssertions} fail)`
                                    : "Fixed / Pass"}
                                </Badge>
                              </td>
                              <td className="py-2.5 text-[#FFBD45]">
                                {row.envABetweenBDiffs.length === 0
                                  ? "Identical"
                                  : row.envABetweenBDiffs
                                      .map(
                                        (d) =>
                                          `${d.path}: ${JSON.stringify(d.expected)} → ${JSON.stringify(d.observed)}`,
                                      )
                                      .join("; ")}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Linked Child Regression Capsule Card */}
                    <div className="rounded-xl border border-[#38342B] bg-[#0A0A09] p-4">
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div className="min-w-0 font-mono text-xs space-y-1">
                          <div className="font-sans text-xs font-semibold text-[#F5F1E8]">
                            Linked Child Regression Capsule (v1)
                          </div>
                          <div className="text-[#A5A195]">
                            child_id:{" "}
                            <span className="text-[#F5F1E8]">
                              {compareReport.childCapsule.capsule_id}
                            </span>
                          </div>
                          <div className="text-[#A5A195]">
                            parent_capsule_id:{" "}
                            <span className="text-[#FFBD45]">
                              {compareReport.childCapsule.parent_capsule_id}
                            </span>
                          </div>
                          <div className="break-all text-[#A5A195]">
                            manifest_sha256:{" "}
                            <span className="text-[#6EE7B7]">
                              {compareReport.childCapsule.integrity.manifest_hash}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            variant={childSaved ? "secondary" : "primary"}
                            onClick={handleSaveChildFixCapsule}
                          >
                            {childSaved
                              ? "Saved to Session"
                              : "Save Linked Fix Capsule"}
                          </Button>
                          {childSaved && (
                            <Link
                              href={`/verify?capsule=${encodeURIComponent(compareReport.childCapsule.capsule_id)}`}
                            >
                              <Button size="sm">
                                Anchor Fix on X Layer
                              </Button>
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </Card>
            </div>
          )}

          {/* TAB 4: Live TapeOut Circuit Proofs + Interactive Circuit Lab */}
          {tab === "proofs" && (
            <div className="space-y-6">
              <Card className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-[#F5F1E8]">
                      <TapeOutMark size={16} className="text-[#FFBD45]" />
                      TapeOut Circuit Evaluations — X Layer CPU[41] #6 (8-bit
                      Adder)
                    </h2>
                    <p className="mt-1 text-xs text-[#A5A195]">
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
                      <tr className="border-b border-[#302D25] text-[#A5A195]">
                        <th className="pb-2.5 pr-4">Event</th>
                        <th className="pb-2.5 pr-4">State Field</th>
                        <th className="pb-2.5 pr-4">Inputs (LSB-first)</th>
                        <th className="pb-2.5 pr-4">Onchain X Layer</th>
                        <th className="pb-2.5 pr-4">Local TAP-02</th>
                        <th className="pb-2.5">Parity</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#2A2720]">
                      {replay.tapeoutTraces.map((t, idx) => (
                        <tr key={`${t.eventId}-${t.field}-${idx}`}>
                          <td className="py-2.5 pr-4 text-[#D4D4E2]">
                            {t.eventId}
                          </td>
                          <td className="py-2.5 pr-4 text-[#FFBD45]">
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
                            <Badge
                              tone={t.verifiedBitForBit ? "success" : "error"}
                            >
                              {t.verifiedBitForBit ? "Match" : "Mismatch"}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>

              <Interactive3DCircuit />

              <TapeOutCircuitLab />
            </div>
          )}

          {/* TAB 5: Capture Provenance (CAPTURED / RECONSTRUCTED / REDACTED / UNAVAILABLE) */}
          {tab === "provenance" && (
            <Card className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#24221C] pb-5">
                <div>
                  <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#FFBD45]">
                    Capture Provenance · {capsule.capsule_id}.rcap
                  </div>
                  <h2 className="mt-1 text-base font-semibold text-[#F5F1E8]">
                    Know Exactly Where Every Piece of Evidence Came From
                  </h2>
                  <p className="mt-1 max-w-2xl text-xs leading-5 text-[#A5A195]">
                    Every Replay Capsule explicitly separates captured runtime
                    evidence, reconstructed reference transitions, PII redacted
                    during capture, and unavailable external fixtures—never
                    mislabeling a partial reconstruction as an exact replay.
                  </p>
                </div>
                <Badge tone="reconstructed">
                  {replay.divergence.reproducibility.level}
                </Badge>
              </div>

              <div className="mt-6 grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-[#25B47A]/30 bg-[#25B47A]/[0.05] p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#F5F1E8]">
                      Directly Recorded Trace
                    </span>
                    <Badge tone="observed">CAPTURED</Badge>
                  </div>
                  <p className="mt-1.5 text-xs text-[#A5A195]">
                    Observed directly from the application runtime or trace log.
                  </p>
                  <ul className="mt-3 space-y-1.5 font-mono text-[11px] text-[#E2E2EE]">
                    {replay.divergence.reproducibility.observed_fields.map(
                      (f) => (
                        <li key={f}>• {f}</li>
                      ),
                    )}
                  </ul>
                </div>

                <div className="rounded-xl border border-[#E9A23B]/30 bg-[#E9A23B]/[0.05] p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#F5F1E8]">
                      Deterministically Derived
                    </span>
                    <Badge tone="reconstructed">RECONSTRUCTED</Badge>
                  </div>
                  <p className="mt-1.5 text-xs text-[#A5A195]">
                    Computed deterministically from starting state, events, and
                    TapeOut CPU[41] #{replay.referenceModel.circuit_id}.
                  </p>
                  <ul className="mt-3 space-y-1.5 font-mono text-[11px] text-[#E2E2EE]">
                    {replay.divergence.reproducibility.reconstructed_fields.map(
                      (f) => (
                        <li key={f}>• {f}</li>
                      ),
                    )}
                  </ul>
                </div>

                <div className="rounded-xl border border-[#E65B48]/30 bg-[#E65B48]/[0.05] p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#F5F1E8]">
                      Sensitive Data Stripped
                    </span>
                    <Badge tone="error">REDACTED</Badge>
                  </div>
                  <p className="mt-1.5 text-xs text-[#A5A195]">
                    PII, credentials, or tokens automatically removed before
                    packaging so secrets never travel with the capsule.
                  </p>
                  {replay.divergence.reproducibility.redacted_fields &&
                  replay.divergence.reproducibility.redacted_fields.length > 0 ? (
                    <ul className="mt-3 space-y-1.5 font-mono text-[11px] text-[#FECACA]">
                      {replay.divergence.reproducibility.redacted_fields.map(
                        (f) => (
                          <li key={f}>• {f}</li>
                        ),
                      )}
                    </ul>
                  ) : (
                    <p className="mt-3 font-mono text-[11px] text-[#787366]">
                      No PII or secret keys detected in this capture payload.
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-[#302D25] bg-[#141310] p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#F5F1E8]">
                      Omitted External Fixtures
                    </span>
                    <Badge tone="neutral">UNAVAILABLE</Badge>
                  </div>
                  <p className="mt-1.5 text-xs text-[#A5A195]">
                    External gateway responses or uncaptured third-party state
                    explicitly declared missing from this replay.
                  </p>
                  {replay.divergence.reproducibility.unavailable_fields &&
                  replay.divergence.reproducibility.unavailable_fields.length >
                    0 ? (
                    <ul className="mt-3 space-y-1.5 font-mono text-[11px] text-[#D4CFC4]">
                      {replay.divergence.reproducibility.unavailable_fields.map(
                        (f) => (
                          <li key={f}>• {f}</li>
                        ),
                      )}
                    </ul>
                  ) : (
                    <p className="mt-3 font-mono text-[11px] text-[#787366]">
                      No external fixtures declared unavailable.
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-5 rounded-xl border border-[#6DA9D8]/25 bg-[#6DA9D8]/[0.05] p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#F5F1E8]">
                    Explicit Environmental Assumptions
                  </span>
                  <Badge tone="assumed">ASSUMED</Badge>
                </div>
                <ul className="mt-3 space-y-1.5 text-xs text-[#E2E2EE]">
                  {replay.divergence.reproducibility.assumptions.map((a, i) => (
                    <li key={i}>• {a}</li>
                  ))}
                </ul>
              </div>

              {capsuleIdBytes32 && (
                <div className="mt-5 rounded-lg border border-[#2A2720] bg-[#0A0A09] p-3.5 font-mono text-xs text-[#A5A195]">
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
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-[#A5A195]">
          Loading Replay Studio...
        </div>
      }
    >
      <ReplayStudioInner />
    </Suspense>
  );
}
