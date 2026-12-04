"use client";

import React, { useState } from "react";
import { Layers } from "lucide-react";
import { DsrnMascot, type MascotMood } from "@/components/DsrnMascot";

interface CapsuleLayer {
  id: string;
  index: string;
  title: string;
  provenance: "Observed" | "Reconstructed" | "Assumed" | "Commitment";
  summary: string;
  mood: MascotMood;
  snippet: string;
}

const CAPSULE_LAYERS: CapsuleLayer[] = [
  {
    id: "initial_state",
    index: "01",
    title: "Initial State Checkpoint",
    provenance: "Observed",
    summary:
      "The exact normalized application register snapshot captured before the incident sequence began.",
    mood: "curious",
    snippet: `"initial_state": {\n  "values": { "balance": 90, "retries": 0 }\n}`,
  },
  {
    id: "events",
    index: "02",
    title: "Ordered Events & Inputs",
    provenance: "Observed",
    summary:
      "Monotonically sequenced domain events with explicit mutations and any observed runtime outputs.",
    mood: "searching",
    snippet: `"events": [\n  { "sequence": 1, "event_id": "tx-1", "type": "order.debited",\n    "payload": { "mutations": [{ "field": "balance", "delta": -25 }],\n                 "observed_values": { "balance": 40 } } }\n]`,
  },
  {
    id: "environment",
    index: "03",
    title: "Environment Metadata",
    provenance: "Observed",
    summary:
      "Records adapter name, schema version, and runtime versions so compatible environments can execute identically.",
    mood: "thinking",
    snippet: `"environment": {\n  "adapter": "dsrn-universal-adapter",\n  "adapter_version": "0.1.0",\n  "runtime": "node", "runtime_version": "v20.18.0"\n}`,
  },
  {
    id: "assertions",
    index: "04",
    title: "State Assertions & Invariants",
    provenance: "Observed",
    summary:
      "Declarative rules checked after every event so regressions and invariant breaches fail automatically.",
    mood: "discovering",
    snippet: `"assertions": [\n  { "id": "reserve-floor", "passed": false,\n    "message": "values.balance was 40, expected >= 50" }\n]`,
  },
  {
    id: "reference_model",
    index: "05",
    title: "TapeOut Reference Model",
    provenance: "Assumed",
    summary:
      "Pins the exact X Layer processor address, circuit ID (#6), model version, and block number used to calculate expected state.",
    mood: "working",
    snippet: `"reference_model": {\n  "kind": "tapeout-circuit", "chain_id": 196,\n  "processor": "0xEAB9f1FBa310DBFD80Cd2090679C80f155257f88",\n  "circuit_id": 6, "model_version": "1"\n}`,
  },
  {
    id: "evidence",
    index: "06",
    title: "Expected vs Observed Evidence",
    provenance: "Reconstructed",
    summary:
      "Separates TapeOut-calculated expected output from recorded app output and isolates the first divergent event.",
    mood: "discovering",
    snippet: `"divergence_summary": {\n  "has_divergence": true, "first_divergent_sequence": 1,\n  "differing_fields": [{ "path": "values.balance", "expected": 65, "observed": 40 }]\n}`,
  },
  {
    id: "integrity",
    index: "07",
    title: "Canonical SHA-256 Commitment",
    provenance: "Commitment",
    summary:
      "Deterministic canonical JSON hash anchored to X Layer DsrnRegistry—proving tamper-evidence and lineage while keeping payloads offchain.",
    mood: "happy",
    snippet: `"integrity": {\n  "hash_algorithm": "sha256",\n  "canonicalization": "dsrn-canonical-json-v1",\n  "manifest_hash": "0x9f788c7a2539ff90a33ac2d407327d4d..."\n}`,
  },
];

/**
 * Interactive 3D Stacked Replay Capsule Anatomy.
 * Layers physically fan open in 3D when toggled or selected so visitors can
 * inspect every component of Replay Capsule v1 like a precision artifact.
 */
export function LayeredCapsuleExplorer() {
  const [selectedId, setSelectedId] = useState<string>("events");
  const [expanded, setExpanded] = useState<boolean>(true);

  const active =
    CAPSULE_LAYERS.find((l) => l.id === selectedId) ?? CAPSULE_LAYERS[0]!;

  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
      {/* Left 6 cols: Stacked 3D Interactive Layers */}
      <div className="lg:col-span-6">
        <div className="mb-4 flex items-center justify-between">
          <span className="inline-flex items-center gap-2 font-mono text-xs text-[#A5A195]">
            <Layers className="h-3.5 w-3.5 text-[#F2A900]" />
            Click any layer to inspect
          </span>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="rounded-md border border-[#302D25] bg-[#12120F] px-3 py-1 font-mono text-xs text-[#F5F1E8] transition-colors hover:border-[#F2A900] cursor-pointer"
          >
            {expanded ? "Compact Stack" : "Fan Out Layers"}
          </button>
        </div>

        <div className="dsrn-perspective py-2">
          <div className="space-y-2">
            {CAPSULE_LAYERS.map((layer, idx) => {
              const isSelected = layer.id === active.id;
              return (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => setSelectedId(layer.id)}
                  style={{
                    transform: expanded
                      ? isSelected
                        ? "translateX(14px) scale(1.015)"
                        : `translateX(${idx * 2}px)`
                      : `translateY(${-idx * 6}px)`,
                  }}
                  className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
                    isSelected
                      ? "border-[#F2A900] bg-[#1B1A16] shadow-[0_10px_28px_rgba(242,169,0,0.12)]"
                      : "border-[#302D25] bg-[#12120F]/92 hover:border-[#4A4538] hover:bg-[#171612]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`font-mono text-xs font-semibold ${
                        isSelected ? "text-[#F2A900]" : "text-[#787366]"
                      }`}
                    >
                      {layer.index}
                    </span>
                    <span
                      className={`text-sm font-medium ${
                        isSelected ? "text-[#FFFFFF]" : "text-[#D4CFC4]"
                      }`}
                    >
                      {layer.title}
                    </span>
                  </div>
                  <span
                    className={`font-mono text-[11px] ${
                      layer.provenance === "Observed"
                        ? "text-[#25B47A]"
                        : layer.provenance === "Reconstructed"
                          ? "text-[#E9A23B]"
                          : layer.provenance === "Assumed"
                            ? "text-[#6DA9D8]"
                            : "text-[#FFBD45]"
                    }`}
                  >
                    {layer.provenance}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right 6 cols: Live Layer Inspector + Mascot */}
      <div className="rounded-2xl border border-[#302D25] bg-[#12120F] p-6 lg:col-span-6">
        <div className="flex items-start justify-between gap-4 border-b border-[#302D25] pb-5">
          <div>
            <div className="font-mono text-xs text-[#F2A900]">
              LAYER {active.index} · {active.provenance.toUpperCase()}
            </div>
            <h3 className="mt-1.5 text-xl font-semibold text-[#FFFFFF]">
              {active.title}
            </h3>
            <p className="mt-2 text-sm leading-6 text-[#A5A195]">
              {active.summary}
            </p>
          </div>
          <DsrnMascot mood={active.mood} size={86} className="shrink-0" />
        </div>

        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between font-mono text-[11px] text-[#787366]">
            <span>replay-capsule.v1.json</span>
            <span>illustrative example</span>
          </div>
          <pre className="overflow-x-auto rounded-xl border border-[#302D25] bg-[#0A0A09] p-4 font-mono text-xs leading-6 text-[#F5F1E8]">
            {active.snippet}
          </pre>
        </div>
      </div>
    </div>
  );
}
