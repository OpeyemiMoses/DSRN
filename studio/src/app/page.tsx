"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Gamepad2,
  GitCompare,
  Server,
  Terminal,
} from "lucide-react";
import { DsrnSymbol } from "@/components/BrandLogo";
import { HeroCubeGraphic } from "@/components/HeroCubeGraphic";
import {
  LineRevealQuote,
  Reveal,
  TypewriterHeadline,
} from "@/components/MotionEffects";
import { TapeOutMark, XLayerMark } from "@/components/PartnerLogos";
import { Badge, Button, Card, truncateHex } from "@/components/ui";
import { useStudio } from "@/lib/store";

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Capture",
    desc: "Record the starting state and each event in order",
  },
  {
    step: "02",
    title: "Package",
    desc: "Bundle into a portable capsule with a tamper-proof fingerprint",
  },
  {
    step: "03",
    title: "Replay",
    desc: "Re-run the events in the app and on a TapeOut circuit",
  },
  {
    step: "04",
    title: "Compare",
    desc: "Pinpoint the exact step and values where behavior drifted",
  },
  {
    step: "05",
    title: "Verify",
    desc: "Check the file fingerprint against the X Layer proof record",
  },
  {
    step: "06",
    title: "Reuse",
    desc: "Share and re-run the capsule anytime to make sure fixes hold",
  },
] as const;

export default function LandingPage() {
  const { status, statusLoading, effectiveRegistryAddress } = useStudio();

  return (
    <div>
      {/* Hero — Large borderless living 3D stack integrated directly into hero canvas */}
      <section className="relative overflow-hidden border-b border-[#1D1D2C] dsrn-grid-bg">
        <div
          aria-hidden="true"
          className="pointer-events-none hidden lg:block lg:absolute lg:right-[-40px] lg:top-1/2 lg:w-[600px] lg:-translate-y-1/2 xl:right-[2%] xl:w-[640px]"
        >
          <HeroCubeGraphic className="h-auto w-full opacity-95" />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24 lg:py-28 lg:px-8">
          <div className="max-w-2xl space-y-6">
            {/* Clean unboxed Powered By lockup with official TapeOut & X Layer marks */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-[#A1A1B5]">
              <span>Powered by</span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#F4F4F8]">
                <TapeOutMark size={15} className="text-[#C4B5FD]" />
                TapeOut
              </span>
              <span className="text-[#52526B]">×</span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#F4F4F8]">
                <XLayerMark size={13} className="text-[#F4F4F8]" />
                X Layer
              </span>
              <span className="font-mono text-[#6F6F85]">(Chain ID 196)</span>
              {status?.network.cpuCount && (
                <>
                  <span className="text-[#44445C]">·</span>
                  <span className="font-mono text-[#A1A1B5]">
                    {status.network.cpuCount} live processors
                  </span>
                </>
              )}
            </div>

            {/* Character-by-character repeating typewriter headline */}
            <TypewriterHeadline className="text-4xl font-bold tracking-tight text-[#F4F4F8] sm:text-5xl lg:text-[54px] lg:leading-[1.08]" />

            <p className="max-w-xl text-base leading-7 text-[#A1A1B5] sm:text-lg">
              Turn hard-to-reproduce software bugs into portable, executable
              Replay Capsules. Anyone can re-run the exact sequence of events,
              spot the exact moment behavior went wrong, and verify the proof
              against live TapeOut circuits on X Layer.
            </p>

            {/* Slides cleanly out from the vertical purple line */}
            <LineRevealQuote>
              A bug report should be something you can execute, not merely
              something you can read.
            </LineRevealQuote>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link href="/capsules/new">
                <Button size="lg">
                  Build Custom Scenario
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/replay">
                <Button size="lg" variant="secondary">
                  Open Replay Studio
                </Button>
              </Link>
              <Link href="/docs">
                <Button size="lg" variant="ghost">
                  SDK &amp; Docs
                </Button>
              </Link>
            </div>
          </div>

          {/* Mobile / Tablet borderless 3D visual */}
          <div className="mt-10 flex justify-center lg:hidden">
            <HeroCubeGraphic className="h-auto w-full max-w-[400px]" />
          </div>
        </div>
      </section>

      {/* Borderless 4-Column Live Protocol Telemetry Bar */}
      <section className="border-b border-[#1D1D2C] bg-[#0D0D14]/90">
        <div className="mx-auto grid max-w-7xl divide-y divide-[#1D1D2C] px-4 sm:grid-cols-2 sm:divide-y-0 sm:px-6 lg:grid-cols-4 lg:divide-x lg:px-8">
          <Reveal delayMs={0}>
            <div className="flex items-start gap-3 py-5 lg:pr-6">
              <XLayerMark size={16} className="mt-0.5 shrink-0 text-[#F4F4F8]" />
              <div className="min-w-0">
                <div className="text-[11px] uppercase tracking-wider text-[#6F6F85]">
                  X Layer Factory
                </div>
                <div className="mt-1 font-mono text-xs text-[#E8E8F2]">
                  {status
                    ? truncateHex(status.network.processorFactory, 10, 6)
                    : "0x1f09DAeF…60761"}
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-[#6F6F85]">
                  {statusLoading
                    ? "Reading live block..."
                    : status
                      ? `Block #${status.network.blockNumber}`
                      : "Chain ID 196"}
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal delayMs={70}>
            <div className="flex items-start gap-3 py-5 lg:px-6">
              <TapeOutMark
                size={17}
                className="mt-0.5 shrink-0 text-[#C4B5FD]"
              />
              <div className="min-w-0">
                <div className="text-[11px] uppercase tracking-wider text-[#6F6F85]">
                  Verified Circuit
                </div>
                <div className="mt-1 font-mono text-xs text-[#C4B5FD]">
                  CPU[41] #6 · 72 NAND
                </div>
                <div className="mt-0.5 text-[11px] text-[#6F6F85]">
                  8-bit full adder with carry-in
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal delayMs={140}>
            <div className="flex items-start gap-3 py-5 lg:px-6">
              <DsrnSymbol size={17} className="mt-0.5 shrink-0" />
              <div className="min-w-0">
                <div className="text-[11px] uppercase tracking-wider text-[#6F6F85]">
                  Reproducibility
                </div>
                <div className="mt-1">
                  <Badge tone="reconstructed">model-verified</Badge>
                </div>
                <div className="mt-0.5 text-[11px] text-[#6F6F85]">
                  Observed / Reconstructed / Assumed
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal delayMs={210}>
            <div className="flex items-start gap-3 py-5 lg:pl-6">
              <XLayerMark size={16} className="mt-0.5 shrink-0 text-[#A855F7]" />
              <div className="min-w-0">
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
                <div className="mt-0.5 text-[11px] text-[#6F6F85]">
                  Live onchain registry contract
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Three Core Pillars */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-5 md:grid-cols-3">
          <Reveal delayMs={0}>
            <Card className="h-full p-6">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg border border-[#2A2A40] bg-[#161622]">
                <DsrnSymbol size={22} />
              </div>
              <h2 className="text-lg font-semibold text-[#F4F4F8]">
                Portable Replay Capsules
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#A1A1B5]">
                Self-contained JSON files that package a bug&apos;s starting
                state, step-by-step events, and tamper-proof SHA-256
                fingerprint—clearly labeling what was observed vs.
                reconstructed.
              </p>
            </Card>
          </Reveal>

          <Reveal delayMs={90}>
            <Card className="h-full p-6">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 text-[#C4B5FD]">
                <TapeOutMark size={20} />
              </div>
              <h2 className="text-lg font-semibold text-[#F4F4F8]">
                Checked by TapeOut Circuits
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#A1A1B5]">
                Every rule update is evaluated by a real TapeOut logic circuit
                (`CPU[41] #6`, 72 NAND gates) running live on X Layer so every
                machine gets the exact same answer.
              </p>
            </Card>
          </Reveal>

          <Reveal delayMs={180}>
            <Card className="h-full p-6">
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg border border-[#2A2A40] bg-[#161622] text-[#F4F4F8]">
                <XLayerMark size={18} />
              </div>
              <h2 className="text-lg font-semibold text-[#F4F4F8]">
                Permanent Proof on X Layer
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#A1A1B5]">
                Only a compact fingerprint and circuit reference are saved on X
                Layer—proving when and how a failure was verified while keeping
                private application data offchain.
              </p>
            </Card>
          </Reveal>
        </div>
      </section>

      {/* Core Workflow */}
      <section className="border-y border-[#1D1D2C] bg-[#0D0D14]/90">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <Reveal>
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
                  Build Your Own Scenario
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          </Reveal>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
            {WORKFLOW_STEPS.map((w, idx) => (
              <Reveal key={w.step} delayMs={idx * 65}>
                <div className="h-full rounded-xl border border-[#212132] bg-[#111118]/92 p-4 transition-colors duration-200 hover:border-[#8B5CF6]/45">
                  <div className="font-mono text-xs text-[#8B5CF6]">
                    {w.step}
                  </div>
                  <div className="mt-2 text-sm font-semibold text-[#F4F4F8]">
                    {w.title}
                  </div>
                  <p className="mt-1 text-xs leading-5 text-[#8E8EA3]">
                    {w.desc}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Domain-Neutral Architecture + Universal SDK & Reference Demos */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <Reveal>
          <div className="mb-8">
            <div className="font-mono text-xs uppercase tracking-wider text-[#A855F7]">
              Universal Developer Infrastructure
            </div>
            <h2 className="mt-1 text-2xl font-semibold text-[#F4F4F8]">
              Built for any stateful software—not tied to any single domain
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#A1A1B5]">
              Use the blank Scenario Builder, 5-line Capture SDK, or custom
              assertions for billing ledgers, API rate limiters, IoT controllers,
              protocol vaults, or games—then run cross-environment regression
              checks and anchor proofs on X Layer.
            </p>
          </div>
        </Reveal>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Reveal delayMs={0}>
            <Card className="h-full border-[#8B5CF6]/45 p-5">
              <div className="flex items-center justify-between">
                <div className="inline-flex items-center gap-1.5">
                  <TapeOutMark size={17} className="text-[#C4B5FD]" />
                  <XLayerMark size={14} className="text-[#E2E2EE]" />
                </div>
                <Badge tone="violet">Blank Builder</Badge>
              </div>
              <h3 className="mt-4 text-sm font-semibold text-[#F4F4F8]">
                Any Custom Application
              </h3>
              <p className="mt-1.5 text-xs leading-5 text-[#A1A1B5]">
                Start from scratch: define your own state fields, ordered
                events, observed app outputs, and invariant assertions—verified
                live on X Layer TapeOut.
              </p>
              <Link
                href="/capsules/new"
                className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#C4B5FD] hover:text-white"
              >
                Start Blank Scenario
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Card>
          </Reveal>

          <Reveal delayMs={75}>
            <Card className="h-full p-5">
              <div className="flex items-center justify-between">
                <Server className="h-5 w-5 text-[#A855F7]" />
                <Badge tone="success">Reference Demo</Badge>
              </div>
              <h3 className="mt-4 text-sm font-semibold text-[#F4F4F8]">
                Checkout &amp; Ledger Replicas
              </h3>
              <p className="mt-1.5 text-xs leading-5 text-[#A1A1B5]">
                Two backend checkout services process stock and wallet charges
                until a retried webhook double-charges Replica B—caught and
                regression-tested live.
              </p>
              <Link
                href="/replay?domain=ledger-checkout"
                className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#C4B5FD] hover:text-white"
              >
                Run Ledger Demo
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Card>
          </Reveal>

          <Reveal delayMs={150}>
            <Card className="h-full p-5">
              <div className="flex items-center justify-between">
                <GitCompare className="h-5 w-5 text-[#A855F7]" />
                <Badge tone="violet">Starter Template</Badge>
              </div>
              <h3 className="mt-4 text-sm font-semibold text-[#F4F4F8]">
                API Rate Limiters, IoT &amp; Vaults
              </h3>
              <p className="mt-1.5 text-xs leading-5 text-[#A1A1B5]">
                Model token buckets, thermal controllers, or protocol margin
                registers, enforce custom assertions, and verify fixes across
                environments.
              </p>
              <Link
                href="/capsules/new?preset=rate-limiter"
                className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#C4B5FD] hover:text-white"
              >
                Open Template
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Card>
          </Reveal>

          <Reveal delayMs={225}>
            <Card className="h-full p-5">
              <div className="flex items-center justify-between">
                <Gamepad2 className="h-5 w-5 text-[#A855F7]" />
                <Badge tone="success">Reference Demo</Badge>
              </div>
              <h3 className="mt-4 text-sm font-semibold text-[#F4F4F8]">
                Multiplayer Game State
              </h3>
              <p className="mt-1.5 text-xs leading-5 text-[#A1A1B5]">
                Two client views start in sync until a duplicate delivery event
                splits state—DSRN isolates the first divergent step and verifies
                the patched build.
              </p>
              <Link
                href="/replay?domain=game-state"
                className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#C4B5FD] hover:text-white"
              >
                Run Game Demo
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Card>
          </Reveal>
        </div>

        {/* Drop-In Capture SDK & CI Regression CLI */}
        <Reveal delayMs={90}>
          <div className="mt-10 grid gap-5 lg:grid-cols-2">
            <Card className="p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="font-mono text-xs text-[#C4B5FD]">
                  5-LINE CAPTURE SDK (`src/sdk/index.ts`)
                </div>
                <Badge tone="violet">TypeScript</Badge>
              </div>
              <pre className="mt-3 overflow-x-auto rounded-lg border border-[#1E1E2D] bg-[#0B0B0F] p-3.5 font-mono text-[11px] leading-5 text-[#D4D4E2]">{`const rec = createCapsuleRecorder({
  domain: "billing-api", name: "Credit reserve",
  initialState: { credits: 60 },
  assertions: [{ id: "floor", field: "credits", op: "gte", value: 25 }],
});
rec.record({ type: "invoice.charged", mutations: [{ field: "credits", delta: -10 }], observed: { credits: 20 } });
const { capsule } = await rec.finalize({ mode: "xlayer-live" });`}</pre>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="font-mono text-xs text-[#6EE7B7]">
                  REGRESSION &amp; VERIFICATION CLI (`npm run dsrn`)
                </div>
                <Badge tone="success">CI / CD Ready</Badge>
              </div>
              <pre className="mt-3 overflow-x-auto rounded-lg border border-[#1E1E2D] bg-[#0B0B0F] p-3.5 font-mono text-[11px] leading-5 text-[#D4D4E2]">{`# Verify SHA-256 fingerprint + X Layer DsrnRegistry record
npm run dsrn -- verify  incident.capsule.json

# Re-execute against live X Layer TapeOut CPU[41] #6
npm run dsrn -- replay  incident.capsule.json --live

# Level-3 Cross-Env Regression: Original vs Patched + emit linked fix
npm run dsrn -- regress incident.capsule.json --write-fix fix.capsule.json`}</pre>
            </Card>
          </div>
        </Reveal>

        {/* Technical CTA */}
        <Reveal delayMs={100}>
          <div className="mt-12 rounded-2xl border border-[#26263A] bg-[#111118]/92 p-6 sm:flex sm:items-center sm:justify-between sm:p-8">
            <div>
              <div className="inline-flex items-center gap-2 font-mono text-xs text-[#C4B5FD]">
                <Terminal className="h-3.5 w-3.5" />
                <span>ZERO MOCKED BLOCKCHAIN CALLS</span>
              </div>
              <h3 className="mt-2 text-xl font-semibold text-[#F4F4F8]">
                Watch a live software bug get caught on X Layer in under 10
                seconds
              </h3>
              <p className="mt-1 text-sm text-[#A1A1B5]">
                Every step is calculated live by TapeOut circuit `CPU[41] #6` on
                X Layer and checked locally—no simulated or mocked results.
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
        </Reveal>
      </section>
    </div>
  );
}
