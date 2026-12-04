"use client";

import React, { useEffect, useRef, useState } from "react";
import { DsrnMascot, type MascotMood } from "@/components/DsrnMascot";

interface PipelineStage {
  step: string;
  name: string;
  detail: string;
  techTag: string;
  mood: MascotMood;
}

const PIPELINE_STAGES: PipelineStage[] = [
  {
    step: "01",
    name: "Capture",
    detail: "Record starting state, ordered events, and explicit assertions",
    techTag: "SDK / Log Parser",
    mood: "curious",
  },
  {
    step: "02",
    name: "Package",
    detail: "Seal into canonical SHA-256 Replay Capsule v1 JSON",
    techTag: "dsrn-canonical-json-v1",
    mood: "working",
  },
  {
    step: "03",
    name: "Replay",
    detail: "Re-run every transition on live TapeOut circuits",
    techTag: "CPU[41] #6 · 72 NAND",
    mood: "searching",
  },
  {
    step: "04",
    name: "Compare",
    detail: "Pinpoint the first divergent event and failing invariants",
    techTag: "Bit-Level Diff",
    mood: "discovering",
  },
  {
    step: "05",
    name: "Verify",
    detail: "Anchor compact commitments & lineage on X Layer",
    techTag: "DsrnRegistry · 196",
    mood: "thinking",
  },
  {
    step: "06",
    name: "Reuse",
    detail: "Share executable links and run CI regression checks",
    techTag: "Level-3 Fix Proof",
    mood: "happy",
  },
];

/**
 * Scroll-pinned 6-stage narrative band.
 * Sticks to the viewport on desktop while the visitor scrolls, progressively
 * extending the golden-orange copper bus and revealing each stage one by one
 * (`01 Capture` -> `06 Reuse`) until all six complete, then releases smoothly.
 */
export function StickyPipelineSection() {
  const containerRef = useRef<HTMLElement | null>(null);
  const [visibleCount, setVisibleCount] = useState<number>(1);
  const [busProgress, setBusProgress] = useState<number>(0);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) {
      setReducedMotion(true);
      setVisibleCount(PIPELINE_STAGES.length);
      setBusProgress(1);
      return;
    }

    let rafId = 0;

    const update = () => {
      const el = containerRef.current;
      if (!el) return;

      // On narrow viewports, reveal all stages cleanly without scroll locking
      if (window.innerWidth < 1024) {
        setVisibleCount(PIPELINE_STAGES.length);
        setBusProgress(1);
        return;
      }

      const rect = el.getBoundingClientRect();
      const totalScrollable = Math.max(1, el.offsetHeight - window.innerHeight);
      const scrolledIn = Math.max(0, -rect.top);
      const progress = Math.max(0, Math.min(1, scrolledIn / totalScrollable));

      // Reveal stages sequentially across scroll progress [0..0.92]
      const count = Math.min(
        PIPELINE_STAGES.length,
        Math.max(1, Math.floor(progress * PIPELINE_STAGES.length * 1.08) + 1),
      );
      setVisibleCount(count);
      setBusProgress(Math.min(1, progress * 1.08));
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const activeStage =
    PIPELINE_STAGES[Math.min(visibleCount - 1, PIPELINE_STAGES.length - 1)]!;
  const allComplete = visibleCount >= PIPELINE_STAGES.length;

  return (
    <section
      ref={containerRef}
      className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:h-[320vh] lg:py-0 lg:px-8"
    >
      <div className="lg:sticky lg:top-16 lg:flex lg:min-h-[calc(100vh-4rem)] lg:flex-col lg:justify-center lg:py-12">
        {/* Section Header + Live Stage Progress + Reacting Mascot */}
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold tracking-[-0.025em] text-[#FFFFFF] sm:text-3xl lg:text-4xl">
              Six connected stages from incident to regression guard
            </h2>
            <p className="mt-3 text-[15px] leading-7 text-[#A5A195]">
              One domain-independent workflow for billing engines, API gateways,
              IoT controllers, distributed ledgers, and games.
            </p>
          </div>

          <div className="hidden items-center gap-4 rounded-xl border border-[#302D25] bg-[#12120F]/95 px-4 py-2.5 lg:flex">
            <DsrnMascot mood={activeStage.mood} size={56} className="shrink-0" />
            <div className="min-w-[175px]">
              <div className="font-mono text-[11px] text-[#F2A900]">
                STAGE {activeStage.step} OF 06 · {activeStage.name.toUpperCase()}
              </div>
              <div className="mt-0.5 font-mono text-xs text-[#F5F1E8]">
                {activeStage.techTag}
              </div>
              <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-[#24221C]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#F2A900] to-[#25B47A] transition-all duration-200"
                  style={{ width: `${Math.round(busProgress * 100)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Progressive Copper Bus Rail + One-by-One Stage Reveal */}
        <div className="relative mt-14">
          {/* Base dormant bus track */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-0 right-0 top-[11px] hidden h-[2px] bg-[#24221C] lg:block"
          />
          {/* Live scroll-driven energized copper-to-emerald bus */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-[11px] hidden h-[2px] bg-gradient-to-r from-[#B87500] via-[#F2A900] to-[#25B47A] transition-[width] duration-150 ease-out lg:block"
            style={{ width: `${busProgress * 100}%` }}
          />

          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-6 lg:gap-5">
            {PIPELINE_STAGES.map((node, idx) => {
              const revealed = reducedMotion || idx < visibleCount;
              const isCurrent = idx === visibleCount - 1 && !allComplete;
              return (
                <div
                  key={node.step}
                  className={`relative transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    revealed
                      ? "translate-y-0 opacity-100"
                      : "pointer-events-none translate-y-8 opacity-0"
                  }`}
                >
                  {/* Plated via pad */}
                  <div className="flex items-center gap-3">
                    <span
                      className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full border-2 bg-[#0A0A09] transition-all duration-300 ${
                        isCurrent
                          ? "border-[#FFBD45] shadow-[0_0_0_6px_rgba(242,169,0,0.22)]"
                          : revealed
                            ? idx >= 4
                              ? "border-[#25B47A]"
                              : "border-[#F2A900]"
                            : "border-[#302D25]"
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          idx >= 4 ? "bg-[#25B47A]" : "bg-[#FFBD45]"
                        }`}
                      />
                    </span>
                    <span
                      className={`font-mono text-xs ${
                        isCurrent ? "font-semibold text-[#FFBD45]" : "text-[#787366]"
                      }`}
                    >
                      {node.step}
                    </span>
                  </div>

                  <h3
                    className={`mt-4 text-base font-semibold transition-colors ${
                      isCurrent ? "text-[#FFBD45]" : "text-[#FFFFFF]"
                    }`}
                  >
                    {node.name}
                  </h3>
                  <p className="mt-1.5 text-sm leading-6 text-[#A5A195]">
                    {node.detail}
                  </p>
                  <div className="mt-2.5 font-mono text-[11px] text-[#787366]">
                    {node.techTag}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Subtle scroll progress prompt on desktop until all 6 finish */}
        <div className="mt-12 hidden items-center justify-between border-t border-[#24221C] pt-4 font-mono text-xs text-[#787366] lg:flex">
          <span>
            {allComplete
              ? "All 6 pipeline stages complete — continue scrolling to inspect the live 3D TapeOut circuit"
              : `Scroll to advance sequence (${visibleCount}/6 stages revealed)`}
          </span>
          <span className={allComplete ? "text-[#25B47A]" : "text-[#F2A900]"}>
            {allComplete ? "SEQUENCE COMPLETE" : "SCROLLING LOCKED"}
          </span>
        </div>
      </div>
    </section>
  );
}
