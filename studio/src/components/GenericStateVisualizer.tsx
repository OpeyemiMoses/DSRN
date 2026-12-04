"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { Badge, Button } from "@/components/ui";
import { TapeOutMark } from "@/components/PartnerLogos";
import type { GenericRegisterState } from "@dsrn/core/genericAdapter";
import type { ReplayStepSnapshot } from "@dsrn/core/types";

export function GenericStateVisualizer({
  scenarioName,
  domain,
  snapshots,
  selectedSeq,
  firstDivergentSeq,
  onSelectSeq,
}: {
  scenarioName: string;
  domain: string;
  snapshots: ReplayStepSnapshot<GenericRegisterState>[];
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

  const expectedValues = activeSnap.expectedState.values ?? {};
  const observedValues = activeSnap.observedState.values ?? {};
  const fields = Array.from(
    new Set([...Object.keys(expectedValues), ...Object.keys(observedValues)]),
  );

  return (
    <div className="space-y-4 rounded-xl border border-[#302D25] bg-[#12120F]/92 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2A2720] pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#A5A195]">
            <TapeOutMark size={14} className="text-[#FFBD45]" />
            <span>
              Universal Custom Adapter · Domain{" "}
              <span className="font-mono text-[#FFBD45]">{domain}</span>
            </span>
          </div>
          <h3 className="mt-1 text-sm font-semibold text-[#F5F1E8]">
            {scenarioName} — Step #{activeSnap.sequence} ({activeSnap.event.type})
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
        {/* Expected TapeOut Registers */}
        <div className="rounded-xl border border-[#302D25] bg-[#12120F] p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#F5F1E8]">
              Expected State (X Layer TapeOut CPU[41] #6)
            </span>
            <Badge tone="reconstructed">Reconstructed</Badge>
          </div>
          <div className="space-y-3">
            {fields.map((field) => {
              const val = Number(expectedValues[field] ?? 0);
              const pct = Math.min(100, Math.round((val / 255) * 100));
              return (
                <div key={field}>
                  <div className="flex justify-between font-mono text-xs">
                    <span className="text-[#A5A195]">{field}</span>
                    <span className="font-semibold text-[#6EE7B7]">{val}</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#1F1E19]">
                    <div
                      style={{ width: `${pct}%` }}
                      className="h-full rounded-full bg-[#F2A900] transition-all duration-300"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Observed Application Registers */}
        <div
          className={`rounded-xl border p-4 transition-colors ${
            activeSnap.diverged
              ? "border-[#E65B48]/55 bg-[#190F16]/90"
              : "border-[#302D25] bg-[#12120F]"
          }`}
        >
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#F5F1E8]">
              Observed State (Your Application)
            </span>
            <Badge tone={activeSnap.diverged ? "error" : "observed"}>
              {activeSnap.diverged ? "Diverged" : "Matched"}
            </Badge>
          </div>
          <div className="space-y-3">
            {fields.map((field) => {
              const val = Number(observedValues[field] ?? 0);
              const exp = Number(expectedValues[field] ?? 0);
              const diff = val !== exp;
              const pct = Math.min(100, Math.round((val / 255) * 100));
              return (
                <div key={field}>
                  <div className="flex justify-between font-mono text-xs">
                    <span className="text-[#A5A195]">{field}</span>
                    <span
                      className={`font-semibold ${
                        diff ? "text-[#FCA5A5]" : "text-[#F5F1E8]"
                      }`}
                    >
                      {val}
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
                        diff ? "bg-[#E65B48]" : "bg-[#25B47A]"
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
