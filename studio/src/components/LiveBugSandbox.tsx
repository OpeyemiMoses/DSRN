"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Bug,
  CheckCircle2,
  CreditCard,
  Link2,
  Package,
  Radio,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { DsrnMascot } from "@/components/DsrnMascot";
import {
  Badge,
  Button,
  Card,
  CopyButton,
  ErrorBanner,
  truncateHex,
} from "@/components/ui";
import { useStudio } from "@/lib/store";
import type { ReplayCapsuleV1 } from "@dsrn/capsule/schema";

interface SandboxState {
  walletBalance: number;
  inventoryStock: number;
  ordersCompleted: number;
}

interface SandboxRecordedEvent {
  event_id: string;
  type: string;
  label: string;
  mutations: Array<{ field: keyof SandboxState; delta: number }>;
  observed: SandboxState;
  bugTriggered: boolean;
}

interface IngestApiResponse {
  ok: boolean;
  error?: string;
  capsuleId?: string;
  capsuleIdBytes32?: `0x${string}`;
  manifestHash?: string;
  replayUrl?: string;
  markdownReport?: string;
  divergence?: {
    hasDivergence: boolean;
    firstDivergentSequence: number | null;
    firstDivergentEventId: string | null;
    explanation: string;
    failedAssertions: Array<{ ruleId: string; description: string }>;
  };
  tapeout?: {
    blockNumber: string;
    circuitId: number;
    evaluations: number;
  };
  capsule?: ReplayCapsuleV1;
}

const INITIAL_SANDBOX_STATE: SandboxState = {
  walletBalance: 149900,
  inventoryStock: 250,
  ordersCompleted: 0,
};

function clamp32(v: number): number {
  return Math.max(0, Math.min(2_147_483_647, v));
}

export function LiveBugSandbox() {
  const router = useRouter();
  const { saveCapsule } = useStudio();

  const [bugEnabled, setBugEnabled] = useState(true);
  const [appState, setAppState] = useState<SandboxState>(INITIAL_SANDBOX_STATE);
  const [events, setEvents] = useState<SandboxRecordedEvent[]>([]);
  const [capturing, setCapturing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ingestResult, setIngestResult] = useState<IngestApiResponse | null>(
    null,
  );

  const performAction = (
    type: string,
    label: string,
    mutations: Array<{ field: keyof SandboxState; delta: number }>,
    allowDoubleDebitBug = false,
  ) => {
    setIngestResult(null);
    setError(null);

    // Apply expected transitions once
    const nextObserved: SandboxState = { ...appState };
    for (const m of mutations) {
      nextObserved[m.field] = clamp32(nextObserved[m.field] + m.delta);
    }

    // When the toggleable production race-condition bug is enabled, debits apply TWICE
    let bugTriggered = false;
    if (bugEnabled && allowDoubleDebitBug) {
      for (const m of mutations) {
        if (m.field === "walletBalance" && m.delta < 0) {
          nextObserved.walletBalance = clamp32(
            nextObserved.walletBalance + m.delta,
          );
          bugTriggered = true;
        }
      }
    }

    const evt: SandboxRecordedEvent = {
      event_id: `act-${events.length + 1}`,
      type,
      label,
      mutations,
      observed: nextObserved,
      bugTriggered,
    };

    setAppState(nextObserved);
    setEvents((prev) => [...prev, evt]);
  };

  const resetSandbox = () => {
    setAppState(INITIAL_SANDBOX_STATE);
    setEvents([]);
    setIngestResult(null);
    setError(null);
  };

  const handleCaptureViaIngest = async () => {
    if (events.length === 0) {
      setError("Click at least one app action above before capturing.");
      return;
    }
    setCapturing(true);
    setError(null);
    try {
      const payload = {
        domain: "checkout-sandbox",
        name: bugEnabled
          ? "Live Checkout Sandbox (v1.0 Double-Debit Bug)"
          : "Live Checkout Sandbox (v1.1 Idempotent Build)",
        description:
          "Live user session auto-captured from DSRN Interactive Checkout Sandbox via POST /api/ingest.",
        initialState: INITIAL_SANDBOX_STATE,
        events: events.map((e) => ({
          event_id: e.event_id,
          type: e.type,
          mutations: e.mutations,
          observed: e.observed,
        })),
        assertions: [
          {
            id: "wallet-reserve-floor",
            field: "walletBalance",
            op: "gte",
            value: 80000,
            description: "Customer wallet balance must stay >= 80,000 cents ($800.00)",
          },
          {
            id: "inventory-non-negative",
            field: "inventoryStock",
            op: "gte",
            value: 1,
            description: "Warehouse stock must stay >= 1",
          },
        ],
      };

      const res = await fetch("/api/ingest", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as IngestApiResponse;
      if (!res.ok || !data.ok || !data.capsule || !data.capsuleIdBytes32) {
        throw new Error(data.error || "POST /api/ingest failed");
      }

      setIngestResult(data);
      saveCapsule({
        capsule: data.capsule,
        capsuleIdBytes32: data.capsuleIdBytes32,
        source: "captured",
        savedAt: new Date().toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setCapturing(false);
    }
  };

  const reserveBreached = appState.walletBalance < 80000;

  return (
    <Card className="p-6 sm:p-7">
      {/* Header */}
      <div className="flex flex-col justify-between gap-5 border-b border-[#24221C] pb-6 lg:flex-row lg:items-center">
        <div className="flex items-start gap-3">
          <DsrnMascot
            mood={
              capturing
                ? "working"
                : ingestResult?.divergence?.hasDivergence
                  ? "discovering"
                  : ingestResult
                    ? "happy"
                    : reserveBreached
                      ? "concerned"
                      : "curious"
            }
            size={54}
            className="hidden shrink-0 sm:inline-flex"
          />
          <div>
            <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#FFBD45]">
              <Radio className="h-3.5 w-3.5 text-[#E65B48]" />
              Live App Bug-Capture Sandbox · Wired to POST /api/ingest
            </div>
            <h3 className="mt-1 text-base font-semibold text-[#F5F1E8]">
              Use a live mini checkout app, trigger a real bug, and watch DSRN
              capture an executable Replay Capsule
            </h3>
            <p className="mt-1 text-xs leading-5 text-[#A5A195]">
              Every click records real state transitions. Toggle the{" "}
              <strong className="text-[#F5F1E8]">Retry Double-Debit Bug</strong>
              , click Checkout, and send the live trace straight to{" "}
              <code className="font-mono text-[#FFBD45]">POST /api/ingest</code>{" "}
              for X Layer TapeOut verification.
            </p>
          </div>
        </div>

        {/* Bug Injection Switch */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setBugEnabled((v) => !v)}
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 font-mono text-xs font-semibold transition-colors cursor-pointer ${
              bugEnabled
                ? "border-[#E65B48]/60 bg-[#E65B48]/15 text-[#FCA5A5]"
                : "border-[#25B47A]/60 bg-[#25B47A]/15 text-[#6EE7B7]"
            }`}
          >
            <Bug className="h-3.5 w-3.5" />
            {bugEnabled ? "Build v1.0 · Race Bug ON" : "Build v1.1 · Patched"}
          </button>
          <Button size="sm" variant="ghost" onClick={resetSandbox}>
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
        </div>
      </div>

      {/* 2-Column Interactive App + Live Recorder */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Left: Mini Checkout App UI */}
        <div className="space-y-5 lg:col-span-6">
          <div className="rounded-xl border border-[#302D25] bg-[#0A0A09] p-5 space-y-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#8E897C]">
                Simulated Checkout App State
              </span>
              <Badge tone={reserveBreached ? "error" : "success"}>
                {reserveBreached
                  ? "Invariant Failed: Balance < $800.00"
                  : "Invariants Passing"}
              </Badge>
            </div>

            <div className="grid grid-cols-3 gap-2.5 font-mono">
              <div
                className={`rounded-lg border p-3 ${
                  reserveBreached
                    ? "border-[#E65B48]/60 bg-[#E65B48]/12"
                    : "border-[#2A2720] bg-[#12120F]"
                }`}
              >
                <div className="flex items-center gap-1.5 text-[10px] text-[#8E897C]">
                  <Wallet className="h-3 w-3 text-[#F2A900]" />
                  WALLET (CENTS)
                </div>
                <div
                  className={`mt-1 text-xl font-bold ${
                    reserveBreached ? "text-[#FCA5A5]" : "text-[#FFFFFF]"
                  }`}
                >
                  {appState.walletBalance.toLocaleString()}
                </div>
                <div className="mt-0.5 text-[10px] text-[#787366]">
                  ${(appState.walletBalance / 100).toFixed(2)} · ≥ $800
                </div>
              </div>

              <div className="rounded-lg border border-[#2A2720] bg-[#12120F] p-3">
                <div className="flex items-center gap-1.5 text-[10px] text-[#8E897C]">
                  <Package className="h-3 w-3 text-[#FFBD45]" />
                  STOCK
                </div>
                <div className="mt-1 text-2xl font-bold text-[#FFFFFF]">
                  {appState.inventoryStock}
                </div>
                <div className="mt-0.5 text-[10px] text-[#787366]">
                  assert ≥ 1
                </div>
              </div>

              <div className="rounded-lg border border-[#2A2720] bg-[#12120F] p-3">
                <div className="flex items-center gap-1.5 text-[10px] text-[#8E897C]">
                  <CreditCard className="h-3 w-3 text-[#25B47A]" />
                  ORDERS
                </div>
                <div className="mt-1 text-2xl font-bold text-[#FFFFFF]">
                  {appState.ordersCompleted}
                </div>
                <div className="mt-0.5 text-[10px] text-[#787366]">count</div>
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() =>
                  performAction(
                    "wallet.topup",
                    "Deposit +$250.00 (+25,000¢)",
                    [{ field: "walletBalance", delta: 25000 }],
                    false,
                  )
                }
                className="group relative flex items-center justify-between rounded-lg bg-transparent px-3 py-2.5 text-left text-xs font-medium text-[#D6D2C7] transition-all duration-200 hover:-translate-y-0.5 hover:text-[#FFFFFF] active:translate-y-0 cursor-pointer"
              >
                <span>+ Top Up Wallet</span>
                <span className="font-mono text-[#6EE7B7]">+$250</span>
                <span aria-hidden="true" className="pointer-events-none absolute bottom-1 left-3 right-3 h-[1.5px] origin-right scale-x-0 bg-[#F2A900] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100" />
              </button>

              <button
                type="button"
                onClick={() =>
                  performAction(
                    "checkout.charged",
                    "Enterprise Checkout (−$350.00, stock −2)",
                    [
                      { field: "walletBalance", delta: -35000 },
                      { field: "inventoryStock", delta: -2 },
                      { field: "ordersCompleted", delta: 1 },
                    ],
                    true,
                  )
                }
                className="group relative flex items-center justify-between rounded-lg bg-transparent px-3 py-2.5 text-left text-xs font-medium text-[#FFBD45] transition-all duration-200 hover:-translate-y-0.5 hover:text-[#FFFFFF] active:translate-y-0 cursor-pointer"
              >
                <span>Charge Checkout</span>
                <span className="font-mono text-[#FFBD45]">
                  −$350 {bugEnabled ? "(races ×2)" : ""}
                </span>
                <span aria-hidden="true" className="pointer-events-none absolute bottom-1 left-3 right-3 h-[1.5px] origin-right scale-x-0 bg-[#F2A900] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100" />
              </button>

              <button
                type="button"
                onClick={() =>
                  performAction(
                    "webhook.retry",
                    "Stripe Retry Webhook (−$300.00)",
                    [
                      { field: "walletBalance", delta: -30000 },
                      { field: "ordersCompleted", delta: 1 },
                    ],
                    true,
                  )
                }
                className="group relative flex items-center justify-between rounded-lg bg-transparent px-3 py-2.5 text-left text-xs font-medium text-[#D6D2C7] transition-all duration-200 hover:-translate-y-0.5 hover:text-[#FFFFFF] active:translate-y-0 cursor-pointer"
              >
                <span>Webhook Retry Debit</span>
                <span className="font-mono text-[#FCA5A5]">
                  −$300 {bugEnabled ? "(races ×2)" : ""}
                </span>
                <span aria-hidden="true" className="pointer-events-none absolute bottom-1 left-3 right-3 h-[1.5px] origin-right scale-x-0 bg-[#F2A900] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100" />
              </button>

              <button
                type="button"
                onClick={() =>
                  performAction(
                    "order.refunded",
                    "Issue Refund (+$150.00, stock +1)",
                    [
                      { field: "walletBalance", delta: 15000 },
                      { field: "inventoryStock", delta: 1 },
                    ],
                    false,
                  )
                }
                className="group relative flex items-center justify-between rounded-lg bg-transparent px-3 py-2.5 text-left text-xs font-medium text-[#D6D2C7] transition-all duration-200 hover:-translate-y-0.5 hover:text-[#FFFFFF] active:translate-y-0 cursor-pointer"
              >
                <span>Issue Refund</span>
                <span className="font-mono text-[#93C5FD]">+$150</span>
                <span aria-hidden="true" className="pointer-events-none absolute bottom-1 left-3 right-3 h-[1.5px] origin-right scale-x-0 bg-[#F2A900] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100" />
              </button>
            </div>
          </div>
        </div>

        {/* Right: Live DSRN SDK Event Stream + POST /api/ingest trigger */}
        <div className="flex flex-col justify-between space-y-5 lg:col-span-6">
          <div className="rounded-xl border border-[#302D25] bg-[#0A0A09] p-5 flex-1">
            <div className="flex items-center justify-between gap-2 border-b border-[#24221C] pb-2.5">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#8E897C]">
                Recorded Event Buffer ({events.length})
              </span>
              <span className="font-mono text-[10px] text-[#FFBD45]">
                POST /api/ingest
              </span>
            </div>

            {events.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#787366]">
                Click <strong>Charge Checkout</strong> or{" "}
                <strong>Webhook Retry Debit</strong> on the left to record live
                events in real time.
              </p>
            ) : (
              <div className="mt-3 max-h-48 space-y-1.5 overflow-y-auto pr-1 font-mono text-[11px]">
                {events.map((evt, idx) => (
                  <div
                    key={evt.event_id}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 ${
                      evt.bugTriggered
                        ? "border-[#E65B48]/45 bg-[#E65B48]/10 text-[#FECACA]"
                        : "border-[#24221C] bg-[#12120F] text-[#D4CFC4]"
                    }`}
                  >
                    <div className="min-w-0 truncate">
                      <span className="text-[#8E897C]">#{idx + 1}</span>{" "}
                      <span className="font-semibold text-[#F5F1E8]">
                        {evt.type}
                      </span>{" "}
                      <span className="text-[#A5A195]">
                        → bal={evt.observed.walletBalance}
                      </span>
                    </div>
                    {evt.bugTriggered ? (
                      <Badge tone="error">2× debit</Badge>
                    ) : (
                      <Badge tone="observed">recorded</Badge>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] text-[#8E897C]">
              Evaluates live on DSRN&apos;s 32-bit X Layer TapeOut CPU[41] #16
            </span>
            <Button
              onClick={() => void handleCaptureViaIngest()}
              loading={capturing}
              disabled={events.length === 0}
            >
              <Send className="h-3.5 w-3.5" />
              Capture &amp; Verify Executable Bug Report
            </Button>
          </div>
        </div>
      </div>

      {error && (
        <div className="mt-4">
          <ErrorBanner title="Sandbox Capture Error" message={error} />
        </div>
      )}

      {/* Live POST /api/ingest Result Banner */}
      {ingestResult && ingestResult.capsule && (
        <div
          className={`mt-5 rounded-xl border p-4 ${
            ingestResult.divergence?.hasDivergence
              ? "border-[#E65B48]/45 bg-[#E65B48]/[0.07]"
              : "border-[#25B47A]/45 bg-[#25B47A]/[0.07]"
          }`}
        >
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                {ingestResult.divergence?.hasDivergence ? (
                  <Badge tone="error">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Bug Caught @ Step #
                    {ingestResult.divergence.firstDivergentSequence} (
                    {ingestResult.divergence.firstDivergentEventId})
                  </Badge>
                ) : (
                  <Badge tone="success">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Clean Replay · 0 Divergences
                  </Badge>
                )}
                <span className="font-mono text-[11px] text-[#A5A195]">
                  Block #{ingestResult.tapeout?.blockNumber} · SHA-256{" "}
                  {truncateHex(ingestResult.manifestHash ?? "", 10, 6)}
                </span>
              </div>
              <p className="text-xs leading-5 text-[#D4CFC4]">
                {ingestResult.divergence?.explanation}
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {ingestResult.replayUrl && (
                <CopyButton
                  value={ingestResult.replayUrl}
                  label="Copy Replay Link"
                />
              )}
              {ingestResult.markdownReport && (
                <CopyButton
                  value={ingestResult.markdownReport}
                  label="Copy GitHub Ticket"
                />
              )}
              <Button
                size="sm"
                onClick={() =>
                  router.push(
                    `/replay?capsule=${encodeURIComponent(ingestResult.capsule!.capsule_id)}`,
                  )
                }
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Open in Replay Studio
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
