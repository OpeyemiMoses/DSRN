"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LiveOscilloscopeWorkbench } from "@/components/LiveOscilloscopeWorkbench";
import {
  LineRevealQuote,
  Reveal,
  TypewriterHeadline,
} from "@/components/MotionEffects";
import { TapeOutMark, XLayerMark } from "@/components/PartnerLogos";
import { SiliconDieSchematic } from "@/components/SiliconDieSchematic";
import { Button, CopyButton, truncateHex } from "@/components/ui";
import { useStudio } from "@/lib/store";

const PIPELINE_NODES = [
  {
    step: "01",
    name: "Capture",
    detail: "Record starting state, ordered events, and custom assertions",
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
    detail: "Isolate the first divergent event and failing invariants",
  },
  {
    step: "05",
    name: "Verify",
    detail: "Anchor compact commitments on X Layer DsrnRegistry",
  },
  {
    step: "06",
    name: "Reuse",
    detail: "Run cross-environment fix checks in CI via linked child capsules",
  },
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

const CLI_CODE = `# Verify canonical SHA-256 hash & X Layer DsrnRegistry proof
npm run dsrn -- verify  incident.capsule.json

# Inspect Observed / Reconstructed / Assumed provenance & assertions
npm run dsrn -- inspect incident.capsule.json

# Re-execute live on X Layer TapeOut CPU[41] #6
npm run dsrn -- replay  incident.capsule.json --live

# Run Level-3 cross-env regression & emit linked child fix capsule
npm run dsrn -- regress incident.capsule.json --write-fix fix.capsule.json`;

export default function LandingPage() {
  const { status, effectiveRegistryAddress } = useStudio();

  return (
    <div>
      {/* BAND 1: Monumental Centered Hero + Live Interactive Oscilloscope Workbench */}
      <section className="relative border-b border-[#1A242E] dsrn-grid-bg">
        {/* Atmospheric copper/emerald radial studio glow — subtle, never neon purple */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_75%_60%_at_50%_0%,rgba(212,163,89,0.11),rgba(16,217,150,0.04)_48%,transparent_80%)]"
        />

        <div className="relative z-10 mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 md:pt-20 lg:px-8">
          {/* Monumental Single-Line Centered Typographic Opening */}
          <div className="mx-auto max-w-6xl text-center">
            <TypewriterHeadline className="text-[clamp(1.65rem,4.55vw,4.25rem)] font-bold leading-[1.06] tracking-[-0.03em] text-[#EEF2F5]" />

            <p className="mx-auto mt-5 max-w-2xl text-[15px] leading-7 text-[#98A6B3] sm:text-base">
              Package any software failure into an executable Replay Capsule,
              pinpoint the exact divergent event on live TapeOut circuits, and
              anchor tamper-proof commitments on X Layer.
            </p>

            <div className="mx-auto mt-6 flex max-w-xl justify-center text-left">
              <LineRevealQuote>
                A bug report should be something you can execute, not merely
                something you can read.
              </LineRevealQuote>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link href="/capsules/new">
                <Button size="lg">
                  Build Custom Scenario
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link
                href="/replay"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#C9D3DC] transition-colors hover:text-[#E6BA73]"
              >
                Open Replay Studio
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Wide Interactive Digital Logic Analyzer & 8-Bit Circuit Stage */}
          <Reveal delayMs={140} className="mt-12">
            <LiveOscilloscopeWorkbench />
          </Reveal>
        </div>
      </section>

      {/* BAND 2: Asymmetric Editorial Silicon Architecture (No Boxy Card Grids) */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
          <Reveal className="lg:col-span-6">
            <SiliconDieSchematic blockNumber={status?.network.blockNumber} />
          </Reveal>

          <Reveal delayMs={80} className="space-y-8 lg:col-span-6">
            <div>
              <h2 className="text-2xl font-semibold tracking-[-0.025em] text-[#EEF2F5] sm:text-3xl">
                Neutral hardware logic instead of arguing over logs
              </h2>
              <p className="mt-3 max-w-[60ch] text-[15px] leading-7 text-[#98A6B3]">
                When two servers, replicas, or clients disagree, DSRN separates
                private application payloads from deterministic verification.
                Every transition rule executes through real TapeOut gate netlists
                deployed on X Layer mainnet.
              </p>
            </div>

            <div className="divide-y divide-[#1C2630] border-y border-[#1C2630]">
              <div className="py-5">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="text-base font-semibold text-[#EEF2F5]">
                    Portable Replay Capsule v1
                  </h3>
                  <span className="font-mono text-xs text-[#E6BA73]">
                    dsrn-canonical-json-v1
                  </span>
                </div>
                <p className="mt-1.5 text-[15px] leading-6 text-[#98A6B3]">
                  Captures starting state, ordered events, observed outputs, and
                  assertions with an explicit Observed, Reconstructed, and
                  Assumed provenance split. Private payloads stay offchain.
                </p>
              </div>

              <div className="py-5">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="inline-flex items-center gap-2 text-base font-semibold text-[#EEF2F5]">
                    <TapeOutMark size={15} className="text-[#D4A359]" />
                    Live TapeOut Reference Circuits
                  </h3>
                  <span className="font-mono text-xs text-[#10D996]">
                    CPU[41] #6 · 72 NAND
                  </span>
                </div>
                <p className="mt-1.5 text-[15px] leading-6 text-[#98A6B3]">
                  Evaluates state updates on X Layer and cross-checks local
                  TAP-02 execution bit-for-bit across{" "}
                  {status?.network.cpuCount ?? "481"} live processors.
                </p>
              </div>

              <div className="py-5">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="inline-flex items-center gap-2 text-base font-semibold text-[#EEF2F5]">
                    <XLayerMark size={13} className="text-[#EEF2F5]" />
                    X Layer Proof Registry
                  </h3>
                  <span className="font-mono text-xs text-[#10D996]">
                    {effectiveRegistryAddress
                      ? truncateHex(effectiveRegistryAddress, 8, 6)
                      : "Chain ID 196"}
                  </span>
                </div>
                <p className="mt-1.5 text-[15px] leading-6 text-[#98A6B3]">
                  Anchors only the SHA-256 manifest fingerprint, circuit
                  reference, and parent-child fix lineage onchain when you sign
                  with a connected wallet.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* BAND 3: Copper-Bus Execution Trace (Horizontal PCB Via Rail) */}
      <section className="border-y border-[#1A242E] bg-[#090E13]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <Reveal>
            <div className="max-w-2xl">
              <h2 className="text-2xl font-semibold tracking-[-0.025em] text-[#EEF2F5] sm:text-3xl">
                Six deterministic stages from incident to regression guard
              </h2>
              <p className="mt-2.5 text-[15px] leading-7 text-[#98A6B3]">
                The same pipeline works for payment ledgers, API token buckets,
                IoT controllers, protocol vaults, or multiplayer simulations.
              </p>
            </div>
          </Reveal>

          {/* Copper Trace Bus Rail with travelling copper-to-emerald signal beam */}
          <div className="relative mt-12">
            {/* Horizontal plated copper bus line + live travelling pulse on desktop */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-0 right-0 top-[11px] hidden h-[2px] overflow-hidden bg-[#26323F] lg:block"
            >
              <div className="h-full w-full bg-gradient-to-r from-[#8A6327]/35 via-[#D4A359]/70 to-[#10D996]/55" />
              <div className="dsrn-copper-bus-pulse absolute inset-y-0 left-0 w-44 bg-gradient-to-r from-transparent via-[#F5D79E] to-[#10D996]" />
            </div>

            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-6 lg:gap-5">
              {PIPELINE_NODES.map((node, idx) => (
                <Reveal key={node.step} delayMs={idx * 75}>
                  <div className="relative">
                    {/* Plated ENIG via pad with sequential signal pulse */}
                    <div className="flex items-center gap-3">
                      <span
                        className="dsrn-via-beat relative z-10 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#D4A359] bg-[#070A0D]"
                        style={{ animationDelay: `${idx * 0.55}s` }}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            idx >= 4 ? "bg-[#10D996]" : "bg-[#E6BA73]"
                          }`}
                        />
                      </span>
                      <span className="font-mono text-xs text-[#647482]">
                        {node.step}
                      </span>
                    </div>

                    <h3 className="mt-4 text-base font-semibold text-[#EEF2F5]">
                      {node.name}
                    </h3>
                    <p className="mt-1.5 text-sm leading-6 text-[#8E9CA9]">
                      {node.detail}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* BAND 4: Unified Anodized Split Workbench (5-Line SDK | Regression CLI) */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-semibold tracking-[-0.025em] text-[#EEF2F5] sm:text-3xl">
                Drop into any TypeScript codebase or CI pipeline
              </h2>
              <p className="mt-2.5 text-[15px] leading-7 text-[#98A6B3]">
                Capture real runtime bugs in five lines of TypeScript, then run
                portable `.capsule.json` files as automated regression checks
                before shipping a fix.
              </p>
            </div>
            <Link
              href="/docs"
              className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-[#E6BA73] transition-colors hover:text-[#EEF2F5]"
            >
              Read full SDK &amp; CLI reference
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </Reveal>

        <Reveal delayMs={90}>
          <div className="mt-8 grid divide-y divide-[#1D2833] overflow-hidden rounded-2xl border border-[#222E3A] bg-[#0A0F14] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
            {/* Left Pane: Capture SDK */}
            <div className="flex flex-col">
              <div className="flex items-center justify-between border-b border-[#1B2530] bg-[#0E151C] px-5 py-3">
                <span className="font-mono text-xs text-[#E6BA73]">
                  src/sdk/index.ts · Universal Capture SDK
                </span>
                <CopyButton value={SDK_CODE} label="Copy" />
              </div>
              <pre className="flex-1 overflow-x-auto p-5 font-mono text-[12px] leading-6 text-[#C9D3DC]">
                {SDK_CODE}
              </pre>
            </div>

            {/* Right Pane: Regression CLI */}
            <div className="flex flex-col">
              <div className="flex items-center justify-between border-b border-[#1B2530] bg-[#0E151C] px-5 py-3">
                <span className="font-mono text-xs text-[#10D996]">
                  src/cli/dsrn.ts · Verification &amp; Regression CLI
                </span>
                <CopyButton value={CLI_CODE} label="Copy" />
              </div>
              <pre className="flex-1 overflow-x-auto p-5 font-mono text-[12px] leading-6 text-[#C9D3DC]">
                {CLI_CODE}
              </pre>
            </div>
          </div>
        </Reveal>
      </section>

      {/* BAND 5: Restrained Closing Horizon */}
      <section className="border-t border-[#1A242E]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-16 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <h2 className="text-xl font-semibold tracking-[-0.02em] text-[#EEF2F5] sm:text-2xl">
              Start with a blank scenario or verify an existing capsule
            </h2>
            <p className="mt-1.5 text-[15px] text-[#98A6B3]">
              Every calculation runs live against X Layer TapeOut CPU[41] #6
              with zero mocked responses.
            </p>
          </div>
          <div className="flex shrink-0 flex-nowrap items-center gap-3">
            <Link href="/capsules/new">
              <Button size="lg">
                Build Custom Scenario
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/verify">
              <Button size="lg" variant="secondary">
                Verify a Capsule
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
