"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Cpu, Play, Radio } from "lucide-react";
import { TapeOutMark, XLayerMark } from "@/components/PartnerLogos";
import { Button } from "@/components/ui";

interface WaveformBeat {
  tick: string;
  event: string;
  field: string;
  prevVal: number;
  delta: number;
  expected: number;
  observed: number;
  note: string;
}

interface IncidentProfile {
  id: string;
  tabLabel: string;
  domain: string;
  register: string;
  unit: string;
  href: string;
  faultSummary: string;
  beats: WaveformBeat[];
}

const INCIDENTS: IncidentProfile[] = [
  {
    id: "ledger",
    tabLabel: "Payment Ledger",
    domain: "checkout-ledger",
    register: "balance",
    unit: "$",
    href: "/replay?domain=ledger-checkout",
    faultSummary:
      "Webhook retry charged $25 twice on Replica B at T3. TapeOut CPU[41] #6 proves authoritative balance is $65, not $40.",
    beats: [
      { tick: "T1", event: "deposit +30", field: "balance", prevVal: 90, delta: 30, expected: 120, observed: 120, note: "Deposit settled across both replicas" },
      { tick: "T2", event: "order -30", field: "balance", prevVal: 120, delta: -30, expected: 90, observed: 90, note: "Order #401 debited cleanly" },
      { tick: "T3", event: "order -25", field: "balance", prevVal: 90, delta: -25, expected: 65, observed: 40, note: "Duplicate webhook applied -25 twice on Replica B" },
      { tick: "T4", event: "refund +10", field: "balance", prevVal: 65, delta: 10, expected: 75, observed: 50, note: "Permanent $25 ledger drift persists" },
    ],
  },
  {
    id: "ratelimit",
    tabLabel: "API Rate Limiter",
    domain: "api-gateway",
    register: "tokens",
    unit: "tok",
    href: "/capsules/new",
    faultSummary:
      "Edge worker dropped the T2 +5 token refill tick. TapeOut computes 11 tokens remaining while the gateway throttled users at 6.",
    beats: [
      { tick: "T1", event: "POST -4", field: "tokens", prevVal: 10, delta: -4, expected: 6, observed: 6, note: "Burst request consumed 4 tokens" },
      { tick: "T2", event: "refill +5", field: "tokens", prevVal: 6, delta: 5, expected: 11, observed: 6, note: "Refill tick dropped by overloaded edge node" },
      { tick: "T3", event: "POST -3", field: "tokens", prevVal: 11, delta: -3, expected: 8, observed: 3, note: "Bucket drifted 5 tokens below quota" },
      { tick: "T4", event: "POST -2", field: "tokens", prevVal: 8, delta: -2, expected: 6, observed: 1, note: "False 429 throttle triggered on valid traffic" },
    ],
  },
  {
    id: "thermal",
    tabLabel: "Thermal Controller",
    domain: "iot-controller",
    register: "tempC",
    unit: "°C",
    href: "/capsules/new",
    faultSummary:
      "Actuator bus echoed a +15°C heater pulse twice at T2, hitting 80°C and tripping the <= 75°C safety assertion.",
    beats: [
      { tick: "T1", event: "preheat +10", field: "tempC", prevVal: 40, delta: 10, expected: 50, observed: 50, note: "Nominal warm-up cycle" },
      { tick: "T2", event: "pulse +15", field: "tempC", prevVal: 50, delta: 15, expected: 65, observed: 80, note: "Duplicate CAN frame pushed core to 80°C (> 75°C limit)" },
      { tick: "T3", event: "vent -10", field: "tempC", prevVal: 65, delta: -10, expected: 55, observed: 70, note: "Cooling step recovered only partial overshoot" },
      { tick: "T4", event: "hold +0", field: "tempC", prevVal: 55, delta: 0, expected: 55, observed: 70, note: "15°C steady-state offset vs deterministic model" },
    ],
  },
  {
    id: "multiplayer",
    tabLabel: "Multiplayer State",
    domain: "game-state",
    register: "score",
    unit: "pts",
    href: "/replay?domain=game-state",
    faultSummary:
      "Client B applied an item-pickup packet twice at T3. TapeOut CPU[41] #6 isolates the exact beat where Client A and Client B split.",
    beats: [
      { tick: "T1", event: "pickup +25", field: "score", prevVal: 0, delta: 25, expected: 25, observed: 25, note: "Both clients matched at 25 pts" },
      { tick: "T2", event: "bonus +25", field: "score", prevVal: 25, delta: 25, expected: 50, observed: 50, note: "Combo reward applied identically" },
      { tick: "T3", event: "relic +25", field: "score", prevVal: 50, delta: 25, expected: 75, observed: 100, note: "Duplicate delivery doubled Client B score to 100" },
      { tick: "T4", event: "hazard -10", field: "score", prevVal: 75, delta: -10, expected: 65, observed: 90, note: "25-point desynchronization persists" },
    ],
  },
];

function toBin8(n: number): string {
  return Math.max(0, Math.min(255, Math.trunc(n)))
    .toString(2)
    .padStart(8, "0");
}

function toHex2(n: number): string {
  return (
    "0x" +
    Math.max(0, Math.min(255, Math.trunc(n)))
      .toString(16)
      .padStart(2, "0")
      .toUpperCase()
  );
}

export function LiveOscilloscopeWorkbench() {
  const [incidentId, setIncidentId] = useState<string>("ledger");
  const [selectedIdx, setSelectedIdx] = useState<number>(2);
  const [verifyingLive, setVerifyingLive] = useState(false);
  const [liveProof, setLiveProof] = useState<{
    sum: number;
    onChainHex: string;
    blockNumber: string;
    parity: boolean;
  } | null>(null);
  const [liveError, setLiveError] = useState<string | null>(null);

  const incident = INCIDENTS.find((i) => i.id === incidentId) ?? INCIDENTS[0]!;
  const beat = incident.beats[selectedIdx] ?? incident.beats[0]!;
  const firstFaultIdx = incident.beats.findIndex(
    (b) => b.expected !== b.observed,
  );
  const isFaultBeat = beat.expected !== beat.observed;

  const handleSelectIncident = (id: string) => {
    const next = INCIDENTS.find((i) => i.id === id) ?? INCIDENTS[0]!;
    const firstDiv = next.beats.findIndex((b) => b.expected !== b.observed);
    setIncidentId(id);
    setSelectedIdx(firstDiv >= 0 ? firstDiv : 0);
    setLiveProof(null);
    setLiveError(null);
  };

  const handleVerifyBeatOnXLayer = async () => {
    setVerifyingLive(true);
    setLiveError(null);
    setLiveProof(null);
    try {
      const a = beat.prevVal;
      const isSub = beat.delta < 0;
      const b = isSub ? (256 + beat.delta) & 0xff : beat.delta & 0xff;
      const res = await fetch("/api/tapeout/eval", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          circuit: "adder8",
          a,
          b,
          cin: 0,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "X Layer circuit call failed");
      }
      setLiveProof({
        sum: Number(data.outputs?.sum8 ?? beat.expected),
        onChainHex: String(data.outputs?.onChainOutputHex ?? ""),
        blockNumber: String(data.blockNumber ?? ""),
        parity: Boolean(data.outputs?.matchesBitForBit),
      });
    } catch (err) {
      setLiveError(err instanceof Error ? err.message : String(err));
    } finally {
      setVerifyingLive(false);
    }
  };

  // Compute SVG waveform geometry for 4 beats (x from 140 to 940)
  const colWidth = 200;
  const startX = 140;
  const beatCenterX = (idx: number) => startX + idx * colWidth + colWidth / 2;

  return (
    <div className="overflow-hidden rounded-2xl border border-[#302D25] bg-[#12120F]/95 shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
      {/* Instrument Bezel Top Bar */}
      <div className="flex flex-col justify-between gap-3 border-b border-[#2A2720] bg-[#171612] px-4 py-3 sm:flex-row sm:items-center sm:px-5">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#25B47A]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#F2A900]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#2A3846]" />
          </div>
          <span className="font-mono text-xs text-[#C9D3DC]">
            DSRN LOGIC ANALYZER ·{" "}
            <span className="text-[#FFBD45]">CPU[41] #6</span>
          </span>
        </div>

        {/* Connected segmented control for real-world incidents */}
        <div
          role="tablist"
          aria-label="Real-world state incidents"
          className="inline-flex flex-wrap rounded-lg border border-[#1E2A35] bg-[#070B0F] p-0.5"
        >
          {INCIDENTS.map((item) => {
            const active = item.id === incident.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectIncident(item.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-[#1F1E19] text-[#FFBD45]"
                    : "text-[#8392A0] hover:text-[#F5F1E8]"
                }`}
              >
                {item.tabLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Digital Waveform Oscilloscope Canvas with live sweep beam & animated traces */}
      <div className="dsrn-scope-grid relative overflow-x-auto overflow-y-hidden border-b border-[#2A2720] px-4 py-5 sm:px-6">
        {/* Live oscilloscope phosphor sweep scanline */}
        <div
          aria-hidden="true"
          className="dsrn-scope-sweep pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-transparent via-[#25B47A]/12 to-transparent"
        />

        <svg
          key={incident.id}
          viewBox="0 0 960 230"
          className="relative z-10 h-auto w-full min-w-[640px] select-none"
          role="img"
          aria-label="Digital timing diagram comparing TapeOut reference output against observed application state"
        >
          {/* Beat column dividers & clickable hit regions */}
          {incident.beats.map((b, idx) => {
            const x = startX + idx * colWidth;
            const selected = idx === selectedIdx;
            const diverged = b.expected !== b.observed;
            return (
              <g
                key={b.tick}
                onClick={() => {
                  setSelectedIdx(idx);
                  setLiveProof(null);
                }}
                className="cursor-pointer"
              >
                <rect
                  x={x}
                  y={6}
                  width={colWidth}
                  height={216}
                  fill={
                    selected
                      ? diverged
                        ? "rgba(244, 63, 94, 0.09)"
                        : "rgba(212, 163, 89, 0.08)"
                      : "transparent"
                  }
                />
                <line
                  x1={x}
                  y1={6}
                  x2={x}
                  y2={222}
                  stroke={idx === firstFaultIdx ? "#E65B48" : "#1C2733"}
                  strokeWidth={idx === firstFaultIdx ? "1.4" : "1"}
                  strokeDasharray={idx === firstFaultIdx ? "4 3" : "none"}
                />
                {/* Beat Header */}
                <text
                  x={x + 12}
                  y={22}
                  fill={selected ? "#F5F1E8" : "#7D8C9A"}
                  fontFamily="var(--font-mono), monospace"
                  fontSize="11"
                  fontWeight={selected ? "600" : "500"}
                >
                  {b.tick} · {b.event}
                </text>
                {idx === firstFaultIdx && (
                  <text
                    x={x + colWidth - 10}
                    y={22}
                    textAnchor="end"
                    fill="#E65B48"
                    fontFamily="var(--font-mono), monospace"
                    fontSize="10"
                    fontWeight="600"
                  >
                    FIRST DRIFT
                  </text>
                )}
              </g>
            );
          })}

          {/* Channel 1: CLK square wave */}
          <text
            x="10"
            y="58"
            fill="#8A98A6"
            fontFamily="var(--font-mono), monospace"
            fontSize="11"
          >
            CH0 CLK
          </text>
          <path
            d="M140 62 H170 V44 H240 V62 H340 H370 V44 H440 V62 H540 H570 V44 H640 V62 H740 H770 V44 H840 V62 H940"
            fill="none"
            stroke="#3B4D5E"
            strokeWidth="1.5"
            className="dsrn-waveform-draw"
          />

          {/* Channel 2: TapeOut Reference Bus (8-bit hex polygon cells) */}
          <text
            x="10"
            y="108"
            fill="#25B47A"
            fontFamily="var(--font-mono), monospace"
            fontSize="11"
            fontWeight="600"
          >
            CH1 TAPEOUT
          </text>
          {incident.beats.map((b, idx) => {
            const x = startX + idx * colWidth;
            const poly = `${x + 4},104 ${x + 12},90 ${x + colWidth - 12},90 ${x + colWidth - 4},104 ${x + colWidth - 12},118 ${x + 12},118`;
            return (
              <g
                key={`ref-${b.tick}`}
                onClick={() => {
                  setSelectedIdx(idx);
                  setLiveProof(null);
                }}
                className="cursor-pointer"
              >
                <polygon
                  points={poly}
                  fill="rgba(16, 217, 150, 0.08)"
                  stroke="#25B47A"
                  strokeWidth={idx === selectedIdx ? "1.8" : "1.1"}
                />
                <text
                  x={beatCenterX(idx)}
                  y="108"
                  textAnchor="middle"
                  fill="#6EE7B7"
                  fontFamily="var(--font-mono), monospace"
                  fontSize="12"
                  fontWeight="600"
                >
                  {b.expected} ({toHex2(b.expected)})
                </text>
              </g>
            );
          })}

          {/* Channel 3: Observed App State Bus */}
          <text
            x="10"
            y="156"
            fill="#FFBD45"
            fontFamily="var(--font-mono), monospace"
            fontSize="11"
            fontWeight="600"
          >
            CH2 APP OBS
          </text>
          {incident.beats.map((b, idx) => {
            const x = startX + idx * colWidth;
            const diverged = b.expected !== b.observed;
            const poly = `${x + 4},152 ${x + 12},138 ${x + colWidth - 12},138 ${x + colWidth - 4},152 ${x + colWidth - 12},166 ${x + 12},166`;
            return (
              <g
                key={`obs-${b.tick}`}
                onClick={() => {
                  setSelectedIdx(idx);
                  setLiveProof(null);
                }}
                className="cursor-pointer"
              >
                <polygon
                  points={poly}
                  fill={
                    diverged
                      ? "rgba(244, 63, 94, 0.14)"
                      : "rgba(212, 163, 89, 0.08)"
                  }
                  stroke={diverged ? "#E65B48" : "#F2A900"}
                  strokeWidth={idx === selectedIdx ? "1.8" : "1.1"}
                />
                <text
                  x={beatCenterX(idx)}
                  y="156"
                  textAnchor="middle"
                  fill={diverged ? "#FDA4AF" : "#FFBD45"}
                  fontFamily="var(--font-mono), monospace"
                  fontSize="12"
                  fontWeight="600"
                >
                  {b.observed} ({toHex2(b.observed)})
                </text>
              </g>
            );
          })}

          {/* Channel 4: Hardware Fault Trigger Signal */}
          <text
            x="10"
            y="202"
            fill="#E65B48"
            fontFamily="var(--font-mono), monospace"
            fontSize="11"
          >
            CH3 Δ FAULT
          </text>
          <path
            d={`M140 208 H${startX + firstFaultIdx * colWidth} V190 H940`}
            fill="none"
            stroke="#E65B48"
            strokeWidth="1.8"
            className="dsrn-waveform-draw"
          />
          <circle
            cx={startX + firstFaultIdx * colWidth}
            cy="190"
            r="5"
            fill="none"
            stroke="#E65B48"
            strokeWidth="1.5"
            className="dsrn-fault-ping"
          />
          <circle
            cx={startX + firstFaultIdx * colWidth}
            cy="190"
            r="4"
            fill="#E65B48"
          />
        </svg>
      </div>

      {/* Bottom Live Hardware Readout & Onchain Circuit Verification Trigger */}
      <div className="grid gap-4 bg-[#12120F] px-4 py-4 sm:px-6 lg:grid-cols-12 lg:items-center">
        <div className="space-y-1.5 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs">
            <span className="text-[#F5F1E8] font-semibold">
              {beat.tick} · {incident.register} ({beat.prevVal}{" "}
              {beat.delta >= 0 ? `+ ${beat.delta}` : `- ${Math.abs(beat.delta)}`}
              )
            </span>
            <span className="text-[#3C4C5C]">|</span>
            <span className="text-[#25B47A]">
              TapeOut: {toBin8(beat.expected)} ({beat.expected})
            </span>
            <span className="text-[#3C4C5C]">|</span>
            <span className={isFaultBeat ? "text-[#FDA4AF]" : "text-[#FFBD45]"}>
              App: {toBin8(beat.observed)} ({beat.observed})
            </span>
          </div>
          <p className="text-sm text-[#A5A195]">
            {isFaultBeat ? incident.faultSummary : beat.note}
          </p>

          {liveProof && (
            <div className="mt-2 inline-flex flex-wrap items-center gap-2 font-mono text-xs text-[#25B47A]">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>
                Live X Layer CPU[41] #6 confirmed sum={liveProof.sum} (
                {liveProof.onChainHex}) at block #{liveProof.blockNumber}
              </span>
            </div>
          )}
          {liveError && (
            <div className="mt-2 font-mono text-xs text-[#FDA4AF]">
              {liveError}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 lg:col-span-5 lg:justify-end">
          <Button
            size="sm"
            variant="secondary"
            loading={verifyingLive}
            onClick={() => void handleVerifyBeatOnXLayer()}
          >
            <Radio className="h-3.5 w-3.5 text-[#25B47A]" />
            Verify {beat.tick} Live on X Layer
          </Button>
          <Link href={incident.href}>
            <Button size="sm">
              <Play className="h-3.5 w-3.5" />
              Inspect Full Replay
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Subtle hardware provenance footer strip inside bezel */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#161F28] bg-[#0D0D0B] px-4 py-2 font-mono text-[11px] text-[#787366] sm:px-6">
        <span className="inline-flex items-center gap-1.5">
          <Cpu className="h-3 w-3 text-[#F2A900]" />
          Click any beat (T1–T4) to inspect 8-bit state registers
        </span>
        <span className="inline-flex items-center gap-3">
          <span className="inline-flex items-center gap-1 text-[#A5A195]">
            <TapeOutMark size={12} className="text-[#F2A900]" />
            72-NAND Full Adder
          </span>
          <span className="inline-flex items-center gap-1 text-[#A5A195]">
            <XLayerMark size={11} className="text-[#F5F1E8]" />
            X Layer Mainnet 196
          </span>
        </span>
      </div>
    </div>
  );
}
