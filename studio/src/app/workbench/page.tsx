"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Code2, Cpu, Radio } from "lucide-react";
import { LiveBugSandbox } from "@/components/LiveBugSandbox";
import { StackSetupGenerator } from "@/components/StackSetupGenerator";
import { TapeOutCircuitLab } from "@/components/TapeOutCircuitLab";
import { Breadcrumbs, Tabs } from "@/components/ui";

type WorkbenchTab = "sandbox" | "circuits" | "setup";

function WorkbenchInner() {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");

  const [tab, setTab] = useState<WorkbenchTab>(
    tabParam === "circuits" || tabParam === "setup" ? tabParam : "sandbox",
  );

  useEffect(() => {
    if (tabParam === "sandbox" || tabParam === "circuits" || tabParam === "setup") {
      setTab(tabParam);
    }
  }, [tabParam]);

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-12">
      <Breadcrumbs
        items={[
          { label: "Studio", href: "/studio" },
          { label: "Developer Workbenches" },
        ]}
      />

      <div className="border-b border-[#2A2720] pb-8">
        <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[#FFBD45]">
          <Cpu className="h-3.5 w-3.5 text-[#F2A900]" />
          Interactive Developer Workbenches
        </div>
        <h1 className="mt-2.5 text-2xl font-bold tracking-[-0.02em] text-[#F5F1E8] sm:text-3xl">
          Live Sandbox, TapeOut Circuit Lab &amp; Stack Setup
        </h1>
        <p className="mt-2.5 max-w-2xl text-sm leading-6 text-[#A5A195]">
          Trigger a real 32-bit state bug live via{" "}
          <code className="rounded border border-[#302D25] bg-[#171612] px-1.5 py-0.5 font-mono text-xs text-[#FFBD45]">
            POST /api/ingest
          </code>
          , test all four verified X Layer TapeOut circuits bit-for-bit
          (including DSRN&apos;s own 32-bit{" "}
          <code className="rounded border border-[#302D25] bg-[#171612] px-1.5 py-0.5 font-mono text-xs text-[#FFBD45]">
            CPU[41] #16
          </code>
          ), or drop DSRN capture into your backend and CI pipeline.
        </p>
      </div>

      <Tabs<WorkbenchTab>
        className="mt-8"
        value={tab}
        onChange={setTab}
        items={[
          { id: "sandbox", label: "Live App Bug-Capture Sandbox" },
          { id: "circuits", label: "Multi-Circuit TapeOut Lab (4 Circuits)" },
          { id: "setup", label: "Drop-In Stack & CI Setup" },
        ]}
      />

      <div className="mt-8">
        {tab === "sandbox" && <LiveBugSandbox />}
        {tab === "circuits" && <TapeOutCircuitLab />}
        {tab === "setup" && <StackSetupGenerator />}
      </div>

      {/* Subtle quick-switch strip */}
      <div className="mt-10 grid gap-5 border-t border-[#24221C] pt-8 sm:grid-cols-3 text-xs">
        <button
          type="button"
          onClick={() => setTab("sandbox")}
          className={`flex items-start gap-3.5 rounded-xl border p-5 text-left transition-colors cursor-pointer ${
            tab === "sandbox"
              ? "border-[#F2A900]/60 bg-[#1B1A16]"
              : "border-[#2A2720] bg-[#12120F]/70 hover:border-[#464135]"
          }`}
        >
          <Radio className="mt-0.5 h-4 w-4 shrink-0 text-[#E65B48]" />
          <div>
            <div className="font-semibold text-[#F5F1E8]">Bug-Capture Sandbox</div>
            <p className="mt-1 leading-5 text-[#8E897C]">
              Live $1,499 checkout app wired to POST /api/ingest.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setTab("circuits")}
          className={`flex items-start gap-3.5 rounded-xl border p-5 text-left transition-colors cursor-pointer ${
            tab === "circuits"
              ? "border-[#F2A900]/60 bg-[#1B1A16]"
              : "border-[#2A2720] bg-[#12120F]/70 hover:border-[#464135]"
          }`}
        >
          <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-[#F2A900]" />
          <div>
            <div className="font-semibold text-[#F5F1E8]">4-Circuit TapeOut Lab</div>
            <p className="mt-1 leading-5 text-[#8E897C]">
              DSRN #16 (32-bit), #6 Adder, #9 ALU &amp; #10 LATCH+REF.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setTab("setup")}
          className={`flex items-start gap-3.5 rounded-xl border p-5 text-left transition-colors cursor-pointer ${
            tab === "setup"
              ? "border-[#F2A900]/60 bg-[#1B1A16]"
              : "border-[#2A2720] bg-[#12120F]/70 hover:border-[#464135]"
          }`}
        >
          <Code2 className="mt-0.5 h-4 w-4 shrink-0 text-[#25B47A]" />
          <div>
            <div className="font-semibold text-[#F5F1E8]">Stack &amp; CI Setup</div>
            <p className="mt-1 leading-5 text-[#8E897C]">
              Node, Next.js, Python, Go &amp; GitHub Actions snippets.
            </p>
          </div>
        </button>
      </div>
    </div>
  );
}

export default function WorkbenchPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-[#A5A195]">
          Loading Developer Workbenches...
        </div>
      }
    >
      <WorkbenchInner />
    </Suspense>
  );
}
