"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Box,
  Cpu,
  Gamepad2,
  GitCompare,
  Layers,
  Server,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { HeroCubeGraphic } from "@/components/HeroCubeGraphic";
import { Badge, Button, Card, truncateHex } from "@/components/ui";
import { useStudio } from "@/lib/store";

const WORKFLOW_STEPS = [
  { step: "01", title: "Capture", desc: "Record normalized initial state & ordered events" },
  { step: "02", title: "Package", desc: "Canonicalize & SHA-256 hash Replay Capsule v1" },
  { step: "03", title: "Replay", desc: "Execute against demo adapter & TapeOut circuit" },
  { step: "04", title: "Compare", desc: "Pinpoint the first divergent event & field diffs" },
  { step: "05", title: "Verify", desc: "Check manifest hash & X Layer provenance record" },
  { step: "06", title: "Reuse", desc: "Export & re-run as a deterministic regression case" },
] as const;

export default function LandingPage() {
  const { status, statusLoading, effectiveRegistryAddress } = useStudio();

  return (
    <div>
      {/* Hero */}
      <section className="relative border-b border-[#1D1D2C] dsrn-grid-bg">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-12 lg:px-8">
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-lg border border-[#2A2A3E] bg-[#111118]/90 px-3 py-1.5 text-xs text-[#C4C4D4]">
              <span className="h-2 w-2 rounded-full bg-[#8B5CF6]" />
              <span>Powered by TapeOut × X Layer (Chain ID 196)</span>
              {status?.network.cpuCount && (
                <span className="font-mono text-[#8E8EA3]">
                  · {status.network.cpuCount} live processors
                </span>
              )}
            </div>

            <h1 className="text-4xl font-bold tracking-tight text-[#F4F4F8] sm:text-5xl sm:leading-[1.12]">
              Capture. Replay.{" "}
              <span className="text-[#A855F7]">Verify.</span>
            </h1>

            <p className="max-w-xl text-base leading-7 text-[#A1A1B5] sm:text-lg">
              Universal developer infrastructure for reproducible software
              behavior. Package application-state failures into portable,
              executable Replay Capsules verified against deterministic TapeOut
              reference circuits on X Layer.
            </p>

            <p className="border-l-2 border-[#8B5CF6] pl-4 text-sm text-[#D4D4E2]">
              A bug report should be something you can execute, not merely
              something you can read.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link href="/replay">
                <Button size="lg">
                  Open Replay Studio
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/studio">
                <Button size="lg" variant="secondary">
                  Dashboard
                </Button>
              </Link>
              <Link href="/docs">
                <Button size="lg" variant="ghost">
                  Read Docs
                </Button>
              </Link>
            </div>
          </div>

          <div className="flex justify-center lg:col-span-5">
            <div className="w-full max-w-[380px] rounded-2xl border border-[#232334] bg-[#0F0F17]/95 p-6">
              <HeroCubeGraphic />
              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[#1E1E2E] pt-4 font-mono text-[11px]">
                <div>
                  <div className="text-[#6F6F85]">REFERENCE CIRCUIT</div>
                  <div className="mt-0.5 text-[#DDD6FE]">
                    CPU[41] #6 · 72 NAND
                  </div>
                </div>
                <div>
                  <div className="text-[#6F6F85]">LIVE X LAYER BLOCK</div>
                  <div className="mt-0.5 text-[#10B981]">
                    {statusLoading
                      ? "Reading..."
                      : status
                        ? `#${status.network.blockNumber}`
                        : "Unavailable"}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Protocol Telemetry Strip */}
      <section className="border-b border-[#1D1D2C] bg-[#0E0E15]">
        <div className="mx-auto grid max-w-7xl gap-4 px-4 py-5 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          <div className="rounded-lg border border-[#202030] bg-[#111118] px-4 py-3">
            <div className="text-[11px] uppercase tracking-wider text-[#6F6F85]">
              X Layer Factory
            </div>
            <div className="mt-1 font-mono text-xs text-[#E2E2EE]">
              {status
                ? truncateHex(status.network.processorFactory, 10, 6)
                : "0x1f09DAeF…60761"}
            </div>
          </div>

          <div className="rounded-lg border border-[#202030] bg-[#111118] px-4 py-3">
            <div className="text-[11px] uppercase tracking-wider text-[#6F6F85]">
              Verified Circuit
            </div>
            <div className="mt-1 font-mono text-xs text-[#C4B5FD]">
              CPU[41] #6 (8-bit Adder)
            </div>
          </div>

          <div className="rounded-lg border border-[#202030] bg-[#111118] px-4 py-3">
            <div className="text-[11px] uppercase tracking-wider text-[#6F6F85]">
              Reproducibility Guarantee
            </div>
            <div className="mt-1 flex items-center gap-2 text-xs text-[#F4F4F8]">
              <Badge tone="reconstructed">model-verified</Badge>
            </div>
          </div>

          <div className="rounded-lg border border-[#202030] bg-[#111118] px-4 py-3">
            <div className="text-[11px] uppercase tracking-wider text-[#6F6F85]">
              X Layer Registry
            </div>
            <div className="mt-1 font-mono text-xs">
              {effectiveRegistryAddress ? (
                <span className="text-[#10B981]">
                  {truncateHex(effectiveRegistryAddress, 10, 6)}
                </span>
              ) : (
                <span className="text-[#F59E0B]">
                  Awaiting OKB deployment
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Three Core Pillars */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-5 md:grid-cols-3">
          <Card className="p-6">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg border border-[#8B5CF6]/30 bg-[#8B5CF6]/12 text-[#A855F7]">
              <Box className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-semibold text-[#F4F4F8]">
              Replay Capsules v1
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#A1A1B5]">
              Versioned, canonicalized JSON manifests (`dsrn-canonical-json-v1`)
              hashed with SHA-256. Explicitly separates observed data,
              reconstructed state, and environmental assumptions.
            </p>
          </Card>

          <Card className="p-6">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg border border-[#8B5CF6]/30 bg-[#8B5CF6]/12 text-[#A855F7]">
              <Cpu className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-semibold text-[#F4F4F8]">
              Live TapeOut Reference
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#A1A1B5]">
              State transitions execute directly against live X Layer TapeOut
              netlists (`CPU[41] #6`, 72 NAND gates) via `eval()` and cross-check
              bit-for-bit against our TAP-02 local evaluator.
            </p>
          </Card>

          <Card className="p-6">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg border border-[#8B5CF6]/30 bg-[#8B5CF6]/12 text-[#A855F7]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-semibold text-[#F4F4F8]">
              X Layer Provenance
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#A1A1B5]">
              `DsrnRegistry` stores compact commitments—capsule ID, canonical
              manifest hash, TapeOut circuit reference, and parent lineage—while
              keeping raw application traces offchain.
            </p>
          </Card>
        </div>
      </section>

      {/* Core Workflow */}
      <section className="border-y border-[#1D1D2C] bg-[#0E0E15]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="font-mono text-xs uppercase tracking-wider text-[#A855F7]">
                Core Workflow
              </div>
              <h2 className="mt-1 text-2xl font-semibold text-[#F4F4F8]">
                From bug report to verifiable regression case
              </h2>
            </div>
            <Link href="/capsules/new">
              <Button size="sm" variant="secondary">
                Try Built-In Scenario
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
            {WORKFLOW_STEPS.map((w) => (
              <div
                key={w.step}
                className="rounded-xl border border-[#232334] bg-[#111118] p-4"
              >
                <div className="font-mono text-xs text-[#8B5CF6]">{w.step}</div>
                <div className="mt-2 text-sm font-semibold text-[#F4F4F8]">
                  {w.title}
                </div>
                <p className="mt-1 text-xs leading-5 text-[#8E8EA3]">
                  {w.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Domain-Neutral Architecture + First Demonstration */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8">
          <div className="font-mono text-xs uppercase tracking-wider text-[#A855F7]">
            Universal Architecture
          </div>
          <h2 className="mt-1 text-2xl font-semibold text-[#F4F4F8]">
            Domain-independent core, demonstrated first with multiplayer state
            desync
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#A1A1B5]">
            DSRN separates the replay engine and canonical capsule format from
            application-specific adapters. The multiplayer game desync adapter
            is shipped and live today; additional domains plug into the same
            `ScenarioAdapter` TypeScript interface.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border-[#8B5CF6]/45 p-5">
            <div className="flex items-center justify-between">
              <Gamepad2 className="h-5 w-5 text-[#A855F7]" />
              <Badge tone="success">Implemented Demo</Badge>
            </div>
            <h3 className="mt-4 text-sm font-semibold text-[#F4F4F8]">
              Multiplayer Game State
            </h3>
            <p className="mt-1.5 text-xs leading-5 text-[#A1A1B5]">
              `dsrn-game-adapter` models two client views and an authoritative
              TapeOut-backed model, catching duplicate-packet inventory & score
              desync at event #4.
            </p>
            <Link
              href="/replay"
              className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#C4B5FD] hover:text-white"
            >
              Run in Replay Studio
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <GitCompare className="h-5 w-5 text-[#8E8EA3]" />
              <Badge tone="neutral">Adapter Interface</Badge>
            </div>
            <h3 className="mt-4 text-sm font-semibold text-[#F4F4F8]">
              State Machines & Workflows
            </h3>
            <p className="mt-1.5 text-xs leading-5 text-[#8E8EA3]">
              Implement `ScenarioAdapter` to capture ordered transitions,
              compare expected vs. observed snapshots, and emit diff reports.
            </p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <Server className="h-5 w-5 text-[#8E8EA3]" />
              <Badge tone="neutral">Adapter Interface</Badge>
            </div>
            <h3 className="mt-4 text-sm font-semibold text-[#F4F4F8]">
              Backend & Event Logs
            </h3>
            <p className="mt-1.5 text-xs leading-5 text-[#8E8EA3]">
              Replay deterministic event-sourced reducers and bounded numeric
              rules with explicit provenance on reconstructed fields.
            </p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <Layers className="h-5 w-5 text-[#8E8EA3]" />
              <Badge tone="neutral">Adapter Interface</Badge>
            </div>
            <h3 className="mt-4 text-sm font-semibold text-[#F4F4F8]">
              Protocol & Smart Systems
            </h3>
            <p className="mt-1.5 text-xs leading-5 text-[#8E8EA3]">
              Commit canonical capsule hashes on X Layer and bind transition
              rules to immutable TapeOut NAND/LATCH/REF netlists.
            </p>
          </Card>
        </div>

        {/* Honest technical CTA */}
        <div className="mt-12 rounded-2xl border border-[#2A2A3E] bg-[#111118] p-6 sm:flex sm:items-center sm:justify-between sm:p-8">
          <div>
            <div className="inline-flex items-center gap-2 font-mono text-xs text-[#C4B5FD]">
              <Terminal className="h-3.5 w-3.5" />
              <span>ZERO MOCKED BLOCKCHAIN CALLS</span>
            </div>
            <h3 className="mt-2 text-xl font-semibold text-[#F4F4F8]">
              Inspect a live X Layer TapeOut replay in under 10 seconds
            </h3>
            <p className="mt-1 text-sm text-[#A1A1B5]">
              Every arithmetic transition executes onchain via X Layer `CPU[41]
              #6` (`eth_call`) and verifies bit-for-bit locally.
            </p>
          </div>
          <div className="mt-5 flex flex-wrap gap-3 sm:mt-0">
            <Link href="/replay">
              <Button>Launch Replay Studio</Button>
            </Link>
            <Link href="/verify">
              <Button variant="secondary">Verify a Capsule</Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
