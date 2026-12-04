"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Pause,
  Play,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { Badge, Button } from "@/components/ui";
import { TapeOutMark } from "@/components/PartnerLogos";
import type {
  MultiplayerGameState,
  PlayerViewState,
} from "@dsrn/demos/multiplayerGame";
import type { ReplayStepSnapshot } from "@dsrn/core/types";

const GRID_MAX = 24;

function clampGrid(v: number): number {
  return Math.max(0, Math.min(GRID_MAX, v));
}

function ArenaViewport({
  title,
  clientView,
  referenceView,
  clientTrail,
  referenceTrail,
  accentColor,
}: {
  title: string;
  clientView: PlayerViewState;
  referenceView: PlayerViewState;
  clientTrail: Array<{ x: number; y: number }>;
  referenceTrail: Array<{ x: number; y: number }>;
  accentColor: string;
}) {
  const posDiffers =
    clientView.x !== referenceView.x || clientView.y !== referenceView.y;
  const statsDiffer =
    clientView.coins !== referenceView.coins ||
    clientView.potions !== referenceView.potions ||
    clientView.score !== referenceView.score;
  const anyDiff = posDiffers || statsDiffer;

  const toSvg = (v: number) => 18 + (clampGrid(v) / GRID_MAX) * 204;

  const refPoints = referenceTrail
    .map((p) => `${toSvg(p.x)},${222 - (toSvg(p.y) - 18)}`)
    .join(" ");
  const cliPoints = clientTrail
    .map((p) => `${toSvg(p.x)},${222 - (toSvg(p.y) - 18)}`)
    .join(" ");

  const refX = toSvg(referenceView.x);
  const refY = 222 - (toSvg(referenceView.y) - 18);
  const cliX = toSvg(clientView.x);
  const cliY = 222 - (toSvg(clientView.y) - 18);

  return (
    <div
      className={`rounded-xl border p-4 transition-colors ${
        anyDiff
          ? "border-[#F43F5E]/55 bg-[#190F16]/90"
          : "border-[#1E2832] bg-[#0A0F14]"
      }`}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="text-xs font-semibold text-[#EEF2F5]">{title}</div>
        <Badge tone={anyDiff ? "error" : "success"}>
          {anyDiff ? "Out of Sync" : "Synced"}
        </Badge>
      </div>

      {/* 2D Coordinate Arena SVG */}
      <div className="overflow-hidden rounded-lg border border-[#1B2530] bg-[#070A0D]">
        <svg
          viewBox="0 0 240 240"
          className="h-52 w-full"
          role="img"
          aria-label={`${title} 2D coordinate simulation`}
        >
          {/* Grid lines */}
          <g stroke="#1B2530" strokeWidth="1">
            {[0, 4, 8, 12, 16, 20, 24].map((tick) => {
              const p = toSvg(tick);
              return (
                <React.Fragment key={tick}>
                  <line x1={p} y1={18} x2={p} y2={222} />
                  <line x1={18} y1={p} x2={222} y2={p} />
                </React.Fragment>
              );
            })}
          </g>

          {/* Axis labels */}
          <text x="20" y="235" fill="#52526B" fontSize="8" fontFamily="monospace">
            (0,0)
          </text>
          <text
            x="192"
            y="235"
            fill="#52526B"
            fontSize="8"
            fontFamily="monospace"
          >
            x={GRID_MAX}
          </text>
          <text x="4" y="22" fill="#52526B" fontSize="8" fontFamily="monospace">
            y={GRID_MAX}
          </text>

          {/* Authoritative TapeOut Ghost Path */}
          {referenceTrail.length > 1 && (
            <polyline
              points={refPoints}
              fill="none"
              stroke="#D4A359"
              strokeWidth="1.8"
              strokeDasharray="4 3"
              strokeOpacity="0.7"
            />
          )}

          {/* Client Observed Path */}
          {clientTrail.length > 1 && (
            <polyline
              points={cliPoints}
              fill="none"
              stroke={anyDiff ? "#F43F5E" : accentColor}
              strokeWidth="2.2"
              strokeOpacity="0.9"
            />
          )}

          {/* Divergence vector line between expected & observed position */}
          {posDiffers && (
            <line
              x1={refX}
              y1={refY}
              x2={cliX}
              y2={cliY}
              stroke="#F43F5E"
              strokeWidth="1.5"
              strokeDasharray="2 2"
            />
          )}

          {/* TapeOut Reference Ghost Marker */}
          <g>
            <circle
              cx={refX}
              cy={refY}
              r="9"
              fill="#D4A359"
              fillOpacity="0.18"
              stroke="#D4A359"
              strokeWidth="1.4"
              strokeDasharray="2 2"
            />
            <circle cx={refX} cy={refY} r="2.5" fill="#F2D196" />
          </g>

          {/* Client Live Avatar */}
          <g>
            <circle
              cx={cliX}
              cy={cliY}
              r="6.5"
              fill={anyDiff ? "#F43F5E" : accentColor}
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
            <text
              x={Math.min(cliX + 10, 178)}
              y={Math.max(cliY - 6, 26)}
              fill={anyDiff ? "#FECACA" : "#E8E8F2"}
              fontSize="9"
              fontFamily="monospace"
            >
              ({clientView.x},{clientView.y})
            </text>
          </g>
        </svg>
      </div>

      {/* Live HUD Stats Row */}
      <div className="mt-3 grid grid-cols-3 gap-2 font-mono text-xs">
        {(
          [
            ["Coins", clientView.coins, referenceView.coins],
            ["Potions", clientView.potions, referenceView.potions],
            ["Score", clientView.score, referenceView.score],
          ] as const
        ).map(([label, val, exp]) => {
          const mismatch = val !== exp;
          return (
            <div
              key={label}
              className={`rounded-lg border px-2.5 py-2 ${
                mismatch
                  ? "border-[#F43F5E]/60 bg-[#F43F5E]/15 text-[#FECACA]"
                  : "border-[#1B2530] bg-[#12121B] text-[#E2E2EE]"
              }`}
            >
              <div className="text-[10px] uppercase text-[#8594A2]">{label}</div>
              <div className="mt-0.5 text-sm font-semibold">
                {val}
                {mismatch && (
                  <span className="ml-1.5 text-[10px] text-[#FCA5A5]">
                    (exp {exp})
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function MultiplayerArena({
  initialState,
  snapshots,
  selectedSeq,
  firstDivergentSeq,
  onSelectSeq,
}: {
  initialState: MultiplayerGameState;
  snapshots: ReplayStepSnapshot<MultiplayerGameState>[];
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

  const refTrail = [
    { x: initialState.authoritative.x, y: initialState.authoritative.y },
    ...snapshots.slice(0, activeIdx + 1).map((s) => ({
      x: s.expectedState.authoritative.x,
      y: s.expectedState.authoritative.y,
    })),
  ];
  const aTrail = [
    { x: initialState.clients.clientA.x, y: initialState.clients.clientA.y },
    ...snapshots.slice(0, activeIdx + 1).map((s) => ({
      x: s.observedState.clients.clientA.x,
      y: s.observedState.clients.clientA.y,
    })),
  ];
  const bTrail = [
    { x: initialState.clients.clientB.x, y: initialState.clients.clientB.y },
    ...snapshots.slice(0, activeIdx + 1).map((s) => ({
      x: s.observedState.clients.clientB.x,
      y: s.observedState.clients.clientB.y,
    })),
  ];

  return (
    <div className="space-y-4 rounded-xl border border-[#1E2832] bg-[#0D1217]/92 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1B2530] pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#98A6B3]">
            <TapeOutMark size={14} className="text-[#E6BA73]" />
            <span>
              Dashed violet ring = TapeOut Authoritative Reference · Solid dot =
              Observed Client
            </span>
          </div>
          <h3 className="mt-1 text-sm font-semibold text-[#EEF2F5]">
            Live 2D Simulation — Step #{activeSnap.sequence} (
            {activeSnap.event.type})
          </h3>
        </div>

        {/* Playback Controls */}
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
        <ArenaViewport
          title="Player A View (clientA)"
          clientView={activeSnap.observedState.clients.clientA}
          referenceView={activeSnap.expectedState.authoritative}
          clientTrail={aTrail}
          referenceTrail={refTrail}
          accentColor="#10D996"
        />
        <ArenaViewport
          title="Player B View (clientB)"
          clientView={activeSnap.observedState.clients.clientB}
          referenceView={activeSnap.expectedState.authoritative}
          clientTrail={bTrail}
          referenceTrail={refTrail}
          accentColor="#38BDF8"
        />
      </div>
    </div>
  );
}
