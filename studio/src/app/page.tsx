"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, XCircle } from "lucide-react";
import { DsrnMascot, type MascotMood } from "@/components/DsrnMascot";
import { Interactive3DCircuit } from "@/components/Interactive3DCircuit";
import { LayeredCapsuleExplorer } from "@/components/LayeredCapsuleExplorer";
import { LiveOscilloscopeWorkbench } from "@/components/LiveOscilloscopeWorkbench";
import {
  LineRevealQuote,
  Reveal,
  TypewriterHeadline,
} from "@/components/MotionEffects";
import { TapeOutMark, XLayerMark } from "@/components/PartnerLogos";
import { Button, CopyButton, truncateHex } from "@/components/ui";
import { useStudio } from "@/lib/store";

const PIPELINE_NODES = [
  {
    step: "01",
    name: "Capture",
    detail: "Record starting state, ordered events, and explicit assertions",
  },
  {
    step: "02",
    name: "Package",
    detail: "Seal into canonical SHA-256 Replay Capsule v1 JSON",
  },
  {
    step: "03",
    name: "Replay",
    detail: "Re-run every transition on live TapeOut circuits",
  },
  {
    step: "04",
    name: "Compare",
    detail: "Pinpoint the first divergent event and failing invariants",
  },
  {
    step: "05",
    name: "Verify",
    detail: "Anchor compact commitments & lineage on X Layer",
  },
  {
    step: "06",
    name: "Reuse",
    detail: "Share executable links and run CI regression checks",
  },
] as const;

const INTEGRATIONS = [
  { name: "Universal Capture SDK (TypeScript / Node)", domain: "Any stateful JS/TS app", status: "Available" },
  { name: "Raw JSON / NDJSON App Log Capture", domain: "Server & client logs", status: "Available" },
  { name: "TapeOut X Layer Adapter (CPU[41] #6 / #9 / CPU[2] #10)", domain: "Deterministic transitions", status: "Available" },
  { name: "X Layer DsrnRegistry (Mainnet 196)", domain: "Onchain commitments & lineage", status: "Available" },
  { name: "CI Regression CLI (`npm run dsrn`)", domain: "GitHub Actions / local CI", status: "Available" },
  { name: "Stateless Executable Replay Links & Markdown Reports", domain: "GitHub / Linear / Slack", status: "Available" },
  { name: "Browser DOM & WebWorker Auto-Recorder", domain: "Web applications", status: "Experimental" },
  { name: "Go / Rust / Python Native Adapters", domain: "Multi-language runtimes", status: "Planned" },
] as const;

const SDK_CODE = `import { createCapsuleRecorder, compareEnvironments } from "./src/sdk/index.js";

const rec = createCapsuleRecorder({
  domain: "billing-engine",
  name: "Credit reserve reconciliation",
  initialState: { credits: 60 },
  assertions: [{ id: "floor", field: "credits", op: "gte", value: 25, description: "Credits >= 25" }],
});

rec.record({
  event_id: "inv-1",
  type: "invoice.settled",
  mutations: [{ field: "credits", delta: -10 }],
  observed: { credits: 20 },
});

const { capsule } = await rec.finalize({ mode: "xlayer-live" });
const check = await compareEnvironments({ capsule });`;

const CLI_CODE = `# Verify canonical SHA-256 hash & X Layer DsrnRegistry record
npm run dsrn -- verify  incident.capsule.json

# Inspect Observed / Reconstructed / Assumed provenance & assertions
npm run dsrn -- inspect incident.capsule.json

# Re-execute live on X Layer TapeOut CPU[41] #6
npm run dsrn -- replay  incident.capsule.json --live

# Run Level-3 cross-env regression & emit linked child fix capsule
npm run dsrn -- regress incident.capsule.json --write-fix fix.capsule.json`;

export default function LandingPage() {
  const { status, effectiveRegistryAddress } = useStudio();
  const [heroMood, setHeroMood] = useState<MascotMood>("idle");

  return (
    <div>
      {/* 1. HERO — Single-line animated headline + Mascot carrying its PC + Product Visual */}
      <section className="relative border-b border-[#302D25]/80 dsrn-grid-bg">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[540px] bg-[radial-gradient(ellipse_75%_55%_at_50%_0%,rgba(242,169,0,0.11),rgba(184,117,0,0.03)_50%,transparent_80%)]"
        />

        <div className="relative z-10 mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 md:pt-18 lg:px-8">
          {/* Monumental Single-Line Typewriter + Interactive Chip Mascot */}
          <div className="flex flex-col items-center text-center">
            <TypewriterHeadline className="text-[clamp(1.65rem,4.55vw,4.25rem)] font-bold leading-[1.06] tracking-[-0.03em] text-[#FFFFFF]" />

            <div className="mt-7 grid w-full max-w-4xl items-center gap-6 md:grid-cols-12 md:text-left">
              <div className="space-y-5 md:col-span-8">
                <p className="text-lg font-medium leading-7 text-[#F5F1E8] sm:text-xl">
                  Capture complex application-state scenarios as portable Replay
                  Capsules. Replay them, compare behavior, identify divergence,
                  and reuse the evidence.
                </p>

                <LineRevealQuote>
                  A bug report should be something you can execute, not merely
                  something you can read.
                </LineRevealQuote>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-1 md:justify-start">
                  <Link
                    href="/studio"
                    onMouseEnter={() => setHeroMood("happy")}
                    onMouseLeave={() => setHeroMood("idle")}
                  >
                    <Button size="lg">
                      Open Studio
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <a
                    href="#interactive-circuit"
                    onMouseEnter={() => setHeroMood("curious")}
                    onMouseLeave={() => setHeroMood("idle")}
                  >
                    <Button size="lg" variant="secondary">
                      Explore how it works
                    </Button>
                  </a>
                </div>
              </div>

              {/* The DSRN Chip Mascot carrying its miniature desktop PC */}
              <div
                className="flex flex-col items-center justify-center md:col-span-4"
                onMouseEnter={() => setHeroMood("discovering")}
                onMouseLeave={() => setHeroMood("idle")}
              >
                <DsrnMascot
                  mood={heroMood}
                  size={172}
                  caption="Hover or explore below"
                />
              </div>
            </div>
          </div>

          {/* Live Interactive Oscilloscope & First-Divergence Workbench */}
          <Reveal delayMs={140} className="mt-14">
            <LiveOscilloscopeWorkbench />
          </Reveal>
        </div>
      </section>

      {/* 2. THE PROBLEM — Static Bug Tickets vs Executable Replay Capsules */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <Reveal>
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold tracking-[-0.025em] text-[#FFFFFF] sm:text-3xl">
              Static screenshots cannot reproduce state bugs
            </h2>
            <p className="mt-3 text-[15px] leading-7 text-[#A5A195]">
              Teams burn hours chasing incomplete Slack threads, cropped
              screenshots, and missing runtime context. DSRN turns the exact
              incident into a portable artifact any teammate can execute in one
              click.
            </p>
          </div>
        </Reveal>

        <Reveal delayMs={90}>
          <div className="mt-10 grid divide-y divide-[#302D25] overflow-hidden rounded-2xl border border-[#302D25] bg-[#12120F] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
            {/* Before: Static Bug Report */}
            <div className="p-6 sm:p-8">
              <div className="flex items-center justify-between border-b border-[#302D25] pb-4">
                <span className="font-mono text-xs font-semibold text-[#E65B48]">
                  TRADITIONAL BUG TICKET
                </span>
                <span className="font-mono text-xs text-[#787366]">
                  Non-executable
                </span>
              </div>
              <div className="mt-5 space-y-3 text-sm text-[#A5A195]">
                <div className="rounded-lg border border-[#302D25] bg-[#0A0A09] p-4 font-mono text-xs leading-6 text-[#A5A195]">
                  &ldquo;Customer balance showed $40 instead of $65 after a
                  timeout retry. Screenshot attached. Cannot reproduce on
                  staging.&rdquo;
                </div>
                <ul className="space-y-2.5 pt-2">
                  {[
                    "Missing initial state snapshot before the failure",
                    "Incomplete or out-of-order event history",
                    "No neutral reference model to prove expected output",
                    "Nothing a teammate or CI pipeline can re-run",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E65B48]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* After: Executable Replay Capsule */}
            <div className="bg-[#151410] p-6 sm:p-8">
              <div className="flex items-center justify-between border-b border-[#302D25] pb-4">
                <span className="font-mono text-xs font-semibold text-[#25B47A]">
                  DSRN REPLAY CAPSULE V1
                </span>
                <span className="font-mono text-xs text-[#FFBD45]">
                  Executable &amp; Verifiable
                </span>
              </div>
              <div className="mt-5 space-y-3 text-sm text-[#F5F1E8]">
                <div className="rounded-lg border border-[#F2A900]/35 bg-[#0A0A09] p-4 font-mono text-xs leading-6 text-[#F5F1E8]">
                  <span className="text-[#F2A900]">Event #3 (tx-3)</span> ·
                  expected <span className="text-[#25B47A]">balance=65</span> vs
                  observed <span className="text-[#E65B48]">balance=40</span> ·
                  SHA-256 verified · TapeOut CPU[41] #6
                </div>
                <ul className="space-y-2.5 pt-2 text-[#D4CFC4]">
                  {[
                    "Exact starting state, ordered events, and custom assertions",
                    "First divergent event isolated deterministically",
                    "One-click shareable Replay Link & GitHub Issue Markdown",
                    "Reusable as a Before-vs-After Fix regression check in CI",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#25B47A]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* 3. INTERACTIVE LAYERED REPLAY CAPSULE ANATOMY */}
      <section className="border-y border-[#302D25]/80 bg-[#0D0D0B]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <Reveal>
            <div className="mb-10 max-w-2xl">
              <h2 className="text-2xl font-semibold tracking-[-0.025em] text-[#FFFFFF] sm:text-3xl">
                Inside a Replay Capsule
              </h2>
              <p className="mt-2.5 text-[15px] leading-7 text-[#A5A195]">
                Every capsule is a versioned, canonicalized JSON artifact with
                seven inspectable layers. Private payloads remain offchain while
                compact SHA-256 commitments anchor on X Layer.
              </p>
            </div>
          </Reveal>

          <Reveal delayMs={80}>
            <LayeredCapsuleExplorer />
          </Reveal>
        </div>
      </section>

      {/* 4. HOW IT WORKS — 6-Stage Connected Golden-Orange Bus */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <Reveal>
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold tracking-[-0.025em] text-[#FFFFFF] sm:text-3xl">
              Six connected stages from incident to regression guard
            </h2>
            <p className="mt-2.5 text-[15px] leading-7 text-[#A5A195]">
              One domain-independent workflow for billing engines, API gateways,
              IoT controllers, distributed ledgers, and games.
            </p>
          </div>
        </Reveal>

        <div className="relative mt-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-0 right-0 top-[11px] hidden h-[2px] overflow-hidden bg-[#26231C] lg:block"
          >
            <div className="h-full w-full bg-gradient-to-r from-[#B87500]/40 via-[#F2A900]/80 to-[#25B47A]/65" />
            <div className="dsrn-copper-bus-pulse absolute inset-y-0 left-0 w-44 bg-gradient-to-r from-transparent via-[#FFBD45] to-[#25B47A]" />
          </div>

          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-6 lg:gap-5">
            {PIPELINE_NODES.map((node, idx) => (
              <Reveal key={node.step} delayMs={idx * 65}>
                <div className="relative">
                  <div className="flex items-center gap-3">
                    <span
                      className="dsrn-via-beat relative z-10 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#F2A900] bg-[#0A0A09]"
                      style={{ animationDelay: `${idx * 0.55}s` }}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          idx >= 4 ? "bg-[#25B47A]" : "bg-[#FFBD45]"
                        }`}
                      />
                    </span>
                    <span className="font-mono text-xs text-[#787366]">
                      {node.step}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-[#FFFFFF]">
                    {node.name}
                  </h3>
                  <p className="mt-1.5 text-sm leading-6 text-[#A5A195]">
                    {node.detail}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 5. 3D INTERACTIVE CIRCUIT PLAYGROUND (TapeOut CPU[41] #6 on X Layer) */}
      <section
        id="interactive-circuit"
        className="border-y border-[#302D25]/80 bg-[#0D0D0B]"
      >
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <Reveal>
            <div className="mb-8 max-w-3xl">
              <h2 className="text-2xl font-semibold tracking-[-0.025em] text-[#FFFFFF] sm:text-3xl">
                Play with the live 3D TapeOut circuit
              </h2>
              <p className="mt-2.5 text-[15px] leading-7 text-[#A5A195]">
                Flip 8-bit DIP switches, explode the 3D PCB planes, inject a
                runtime bug, watch ripple-carry logic propagate through all 72
                NAND gates, and verify your exact bit vector live against X
                Layer mainnet.
              </p>
            </div>
          </Reveal>

          <Reveal delayMs={90}>
            <Interactive3DCircuit />
          </Reveal>
        </div>
      </section>

      {/* 6. X LAYER PROVENANCE, TRUST & HONEST INTEGRATION STATUS */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Left: X Layer Provenance + Trust & Transparency */}
          <Reveal className="space-y-8 lg:col-span-5">
            <div>
              <h2 className="text-2xl font-semibold tracking-[-0.025em] text-[#FFFFFF] sm:text-3xl">
                Built on verifiable trust, not hidden assumptions
              </h2>
              <p className="mt-3 text-[15px] leading-7 text-[#A5A195]">
                Onchain registry commitments establish identity, integrity, and
                lineage—never claiming semantic correctness by themselves.
                Independent verifiers check the canonical SHA-256 hash and
                re-execute transitions against TapeOut.
              </p>
            </div>

            <div className="divide-y divide-[#302D25] border-y border-[#302D25] text-sm">
              <div className="flex items-center justify-between gap-4 py-4">
                <span className="inline-flex items-center gap-2 text-[#F5F1E8]">
                  <XLayerMark size={13} />
                  X Layer DsrnRegistry
                </span>
                <span className="font-mono text-xs text-[#25B47A]">
                  {effectiveRegistryAddress
                    ? truncateHex(effectiveRegistryAddress, 8, 6)
                    : "Chain 196"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 py-4">
                <span className="inline-flex items-center gap-2 text-[#F5F1E8]">
                  <TapeOutMark size={14} className="text-[#F2A900]" />
                  Live TapeOut Processors
                </span>
                <span className="font-mono text-xs text-[#FFBD45]">
                  {status?.network.cpuCount ?? "481"} · Block #
                  {status?.network.blockNumber ?? "live"}
                </span>
              </div>
              <div className="py-4">
                <div className="font-medium text-[#F5F1E8]">
                  Explicit Provenance Classification
                </div>
                <p className="mt-1 text-xs leading-6 text-[#A5A195]">
                  Every capsule separates{" "}
                  <span className="text-[#25B47A]">Observed</span> runtime
                  inputs, <span className="text-[#E9A23B]">Reconstructed</span>{" "}
                  reference transitions, and{" "}
                  <span className="text-[#6DA9D8]">Assumed</span> boundaries—and
                  rejects false &ldquo;exact&rdquo; claims automatically.
                </p>
              </div>
            </div>
          </Reveal>

          {/* Right: Honest Integration Availability Matrix */}
          <Reveal delayMs={90} className="lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-[#302D25] bg-[#12120F]">
              <div className="border-b border-[#302D25] bg-[#171612] px-5 py-3.5">
                <h3 className="text-sm font-semibold text-[#FFFFFF]">
                  Developer Integrations &amp; Support Status
                </h3>
              </div>
              <div className="divide-y divide-[#25231C]">
                {INTEGRATIONS.map((item) => (
                  <div
                    key={item.name}
                    className="flex flex-col justify-between gap-2 px-5 py-3.5 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="text-sm font-medium text-[#F5F1E8]">
                        {item.name}
                      </div>
                      <div className="text-xs text-[#787366]">{item.domain}</div>
                    </div>
                    <span
                      className={`font-mono text-xs font-medium ${
                        item.status === "Available"
                          ? "text-[#25B47A]"
                          : item.status === "Experimental"
                            ? "text-[#E9A23B]"
                            : "text-[#6DA9D8]"
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 7. DEVELOPER WORKBENCH: 5-LINE SDK + REGRESSION CLI */}
      <section className="border-t border-[#302D25]/80 bg-[#0D0D0B]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <Reveal>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <h2 className="text-2xl font-semibold tracking-[-0.025em] text-[#FFFFFF] sm:text-3xl">
                  Capture in five lines, regress in CI
                </h2>
                <p className="mt-2.5 text-[15px] leading-7 text-[#A5A195]">
                  Embed `createCapsuleRecorder` in your codebase or paste raw
                  JSON logs in Studio, then verify every fix automatically with
                  `npm run dsrn`.
                </p>
              </div>
              <Link
                href="/docs"
                className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-[#FFBD45] transition-colors hover:text-[#FFFFFF]"
              >
                Read SDK &amp; CLI docs
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </Reveal>

          <Reveal delayMs={80}>
            <div className="mt-8 grid divide-y divide-[#302D25] overflow-hidden rounded-2xl border border-[#302D25] bg-[#0A0A09] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
              <div className="flex flex-col">
                <div className="flex items-center justify-between border-b border-[#302D25] bg-[#12120F] px-5 py-3">
                  <span className="font-mono text-xs text-[#FFBD45]">
                    src/sdk/index.ts · Universal Capture SDK
                  </span>
                  <CopyButton value={SDK_CODE} label="Copy" />
                </div>
                <pre className="flex-1 overflow-x-auto p-5 font-mono text-[12px] leading-6 text-[#F5F1E8]">
                  {SDK_CODE}
                </pre>
              </div>

              <div className="flex flex-col">
                <div className="flex items-center justify-between border-b border-[#302D25] bg-[#12120F] px-5 py-3">
                  <span className="font-mono text-xs text-[#25B47A]">
                    src/cli/dsrn.ts · Verification &amp; Regression CLI
                  </span>
                  <CopyButton value={CLI_CODE} label="Copy" />
                </div>
                <pre className="flex-1 overflow-x-auto p-5 font-mono text-[12px] leading-6 text-[#F5F1E8]">
                  {CLI_CODE}
                </pre>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 8. FINAL CTA */}
      <section className="border-t border-[#302D25]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-20 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-5">
            <DsrnMascot
              mood="happy"
              size={84}
              className="hidden shrink-0 sm:inline-flex"
            />
            <div>
              <h2 className="text-2xl font-semibold tracking-[-0.025em] text-[#FFFFFF] sm:text-3xl">
                Make your next bug report reproducible.
              </h2>
              <p className="mt-1.5 text-[15px] text-[#A5A195]">
                Start from a blank scenario, paste raw app logs, or verify a
                shared capsule live on X Layer.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-nowrap items-center gap-3">
            <Link href="/studio">
              <Button size="lg">
                Open DSRN Studio
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/capsules/new">
              <Button size="lg" variant="secondary">
                Create Capsule
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
