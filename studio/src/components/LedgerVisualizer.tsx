"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { Badge, Button } from "@/components/ui";
import { TapeOutMark } from "@/components/PartnerLogos";
import type {
  LedgerCheckoutState,
  LedgerNodeState,
} from "@dsrn/demos/ledgerCheckout";
import type { ReplayStepSnapshot } from "@dsrn/core/types";

function ReplicaLedgerCard({
  title,
  view,
  reference,
}: {
  title: string;
  view: LedgerNodeState;
  reference: LedgerNodeState;
}) {
  const fields: Array<{
    key: keyof LedgerNodeState;
    label: string;
    unit: string;
    max: number;
  }> = [
    { key: "stock", label: "Warehouse Stock", unit: "units", max: 60 },
    { key: "reserved", label: "Cart Reserved", unit: "units", max: 20 },
    { key: "walletBalance", label: "Wallet Balance", unit: "credits", max: 160 },
    { key: "settledOrders", label: "Settled Orders", unit: "orders", max: 6 },
  ];

  const anyDiff = fields.some((f) => view[f.key] !== reference[f.key]);

  return (
    <div
      className={`rounded-xl border p-4 transition-colors ${
        anyDiff
          ? "border-[#E65B48]/55 bg-[#190F16]/90"
          : "border-[#302D25] bg-[#12120F]"
      }`}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="text-xs font-semibold text-[#F5F1E8]">{title}</div>
        <Badge tone={anyDiff ? "error" : "success"}>
          {anyDiff ? "Balance Drift" : "Matched"}
        </Badge>
      </div>

      <div className="space-y-3">
        {fields.map((f) => {
          const val = Number(view[f.key]);
          const exp = Number(reference[f.key]);
          const diff = val !== exp;
          const pct = Math.min(100, Math.round((val / f.max) * 100));
          return (
            <div key={f.key}>
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#A5A195]">{f.label}</span>
                <span
                  className={`font-mono font-semibold ${
                    diff ? "text-[#FCA5A5]" : "text-[#F5F1E8]"
                  }`}
                >
                  {val} {f.unit}
                  {diff && (
                    <span className="ml-1.5 text-[11px] text-[#E65B48]">
                      (expected {exp})
                    </span>
                  )}
                </span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#1F1E19]">
                <div
                  style={{ width: `${pct}%` }}
                  className={`h-full rounded-full transition-all duration-300 ${
                    diff ? "bg-[#E65B48]" : "bg-[#F2A900]"
                  }`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function LedgerVisualizer({
  snapshots,
  selectedSeq,
  firstDivergentSeq,
  onSelectSeq,
}: {
  snapshots: ReplayStepSnapshot<LedgerCheckoutState>[];
  selectedSeq: number;
  firstDivergentSeq: number | null;
  onSelectSeq: (seq: number) => void;
}) {
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing || snapshots.length === 0) return;
    const timer = setInterval(() => {
      const idx = snapshots.findIndex((s) => s.sequence === selectedSeq);
      const next = snapshots[idx + 1];
      if (next) {
        onSelectSeq(next.sequence);
      } else {
        setPlaying(false);
      }
    }, 900);
    return () => clearInterval(timer);
  }, [playing, selectedSeq, snapshots, onSelectSeq]);

  const activeIdx = Math.max(
    0,
    snapshots.findIndex((s) => s.sequence === selectedSeq),
  );
  const activeSnap = snapshots[activeIdx];
  if (!activeSnap) return null;

  return (
    <div className="space-y-4 rounded-xl border border-[#302D25] bg-[#12120F]/92 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2A2720] pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#A5A195]">
            <TapeOutMark size={14} className="text-[#FFBD45]" />
            <span>
              Same Replay Engine &amp; X Layer TapeOut CPU[41] #6 circuit —
              applied to Backend Checkout &amp; Ledger Replicas
            </span>
          </div>
          <h3 className="mt-1 text-sm font-semibold text-[#F5F1E8]">
            Live Ledger Balance Comparison — Step #{activeSnap.sequence} (
            {activeSnap.event.type})
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            disabled={activeIdx <= 0}
            onClick={() => {
              setPlaying(false);
              onSelectSeq(snapshots[activeIdx - 1]!.sequence);
            }}
          >
            <SkipBack className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              if (activeIdx >= snapshots.length - 1) {
                onSelectSeq(snapshots[0]!.sequence);
                setPlaying(true);
              } else {
                setPlaying((p) => !p);
              }
            }}
          >
            {playing ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                Animate Steps
              </>
            )}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={activeIdx >= snapshots.length - 1}
            onClick={() => {
              setPlaying(false);
              onSelectSeq(snapshots[activeIdx + 1]!.sequence);
            }}
          >
            <SkipForward className="h-3.5 w-3.5" />
          </Button>
          {firstDivergentSeq !== null && (
            <Button
              size="sm"
              variant="danger"
              onClick={() => {
                setPlaying(false);
                onSelectSeq(firstDivergentSeq);
              }}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Jump to Divergence (#{firstDivergentSeq})
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <ReplicaLedgerCard
          title="Checkout Replica A (nodeA)"
          view={activeSnap.observedState.nodes.nodeA}
          reference={activeSnap.expectedState.authoritative}
        />
        <ReplicaLedgerCard
          title="Checkout Replica B (nodeB)"
          view={activeSnap.observedState.nodes.nodeB}
          reference={activeSnap.expectedState.authoritative}
        />
      </div>
    </div>
  );
}
