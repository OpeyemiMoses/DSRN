"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Download,
  FileCode2,
  FlaskConical,
  Link2,
  ShieldCheck,
} from "lucide-react";
import type { ReplayCapsuleV1 } from "@dsrn/capsule/schema";
import { Button } from "@/components/ui";
import {
  buildMarkdownBugReport,
  buildShareableReplayUrl,
  buildVitestRegressionTest,
} from "@/lib/share";

function summarizeInitialState(initial: Record<string, unknown>): string {
  const values =
    initial.values && typeof initial.values === "object" && !Array.isArray(initial.values)
      ? (initial.values as Record<string, unknown>)
      : initial.authoritative &&
          typeof initial.authoritative === "object" &&
          !Array.isArray(initial.authoritative)
        ? (initial.authoritative as Record<string, unknown>)
        : initial;

  const entries = Object.entries(values)
    .filter(([, v]) => typeof v === "number" || typeof v === "string")
    .slice(0, 4)
    .map(([k, v]) => `${k}=${v}`);

  return entries.length > 0
    ? entries.join(" · ")
    : `${Object.keys(initial).length} top-level state key(s)`;
}

/**
 * Instant 3-part incident readout for engineers, QA, and teammates:
 * Starting State -> Exact Breaking Event -> State Drift & Failed Invariants
 */
export function ForensicSummaryStrip({
  capsule,
  className = "",
}: {
  capsule: ReplayCapsuleV1;
  className?: string;
}) {
  const div = capsule.divergence_summary;
  const failedAssertions = capsule.assertions.filter((a) => !a.passed);
  const firstDiff = div.differing_fields[0];

  return (
    <div
      className={`grid divide-y divide-[#2A2720] rounded-xl border border-[#302D25] bg-[#12120F]/95 md:grid-cols-3 md:divide-x md:divide-y-0 ${className}`}
    >
      <div className="p-5">
        <div className="font-mono text-[11px] uppercase tracking-wider text-[#787366]">
          1. Starting State
        </div>
        <div className="mt-2 font-mono text-xs text-[#F5F1E8]">
          {summarizeInitialState(capsule.initial_state as Record<string, unknown>)}
        </div>
        <div className="mt-1.5 text-xs text-[#A5A195]">
          {capsule.events.length} recorded event
          {capsule.events.length === 1 ? "" : "s"} · {capsule.scenario.domain}
        </div>
      </div>

      <div className="p-5">
        <div className="font-mono text-[11px] uppercase tracking-wider text-[#787366]">
          2. Exact Breaking Event
        </div>
        {div.has_divergence ? (
          <>
            <div className="mt-2 flex items-center gap-1.5 font-mono text-xs font-semibold text-[#FDA4AF]">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#E65B48]" />
              <span>
                Event #{div.first_divergent_sequence} ({div.first_divergent_event_id})
              </span>
            </div>
            <div className="mt-1.5 font-mono text-xs text-[#A5A195]">
              {div.first_divergent_event_type}
            </div>
          </>
        ) : (
          <>
            <div className="mt-2 flex items-center gap-1.5 font-mono text-xs font-semibold text-[#25B47A]">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>All {capsule.events.length} events matched</span>
            </div>
            <div className="mt-1.5 text-xs text-[#A5A195]">
              Zero divergence from TapeOut CPU[41] #{capsule.reference_model.circuit_id}
            </div>
          </>
        )}
      </div>

      <div className="p-5">
        <div className="font-mono text-[11px] uppercase tracking-wider text-[#787366]">
          3. Observed Drift &amp; Invariants
        </div>
        {firstDiff ? (
          <>
            <div className="mt-1.5 font-mono text-xs text-[#F5F1E8]">
              <span className="text-[#FFBD45]">{firstDiff.path}</span>:{" "}
              <span className="text-[#25B47A]">
                exp {JSON.stringify(firstDiff.expected)}
              </span>{" "}
              vs{" "}
              <span className="text-[#FDA4AF]">
                obs {JSON.stringify(firstDiff.observed)}
              </span>
            </div>
            <div className="mt-1 text-xs text-[#A5A195]">
              {div.differing_fields.length} differing field
              {div.differing_fields.length === 1 ? "" : "s"} ·{" "}
              {failedAssertions.length} failed assertion
              {failedAssertions.length === 1 ? "" : "s"}
            </div>
          </>
        ) : failedAssertions.length > 0 ? (
          <>
            <div className="mt-1.5 font-mono text-xs font-semibold text-[#FDA4AF]">
              {failedAssertions.length} failed assertion
              {failedAssertions.length === 1 ? "" : "s"}
            </div>
            <div className="mt-1 truncate text-xs text-[#A5A195]">
              {failedAssertions[0]?.message || failedAssertions[0]?.description}
            </div>
          </>
        ) : (
          <>
            <div className="mt-1.5 font-mono text-xs text-[#25B47A]">
              0 differing fields · 0 failed assertions
            </div>
            <div className="mt-1 text-xs text-[#A5A195]">
              Reproducibility: {capsule.reproducibility.level}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/**
 * One-click Team Sharing toolbar:
 * - Copy stateless Executable Replay Link (`/replay#capsule=...`)
 * - Copy structured GitHub / Linear Markdown Bug Report
 * - Download portable `.capsule.json`
 * - Jump to Verify / Anchor on X Layer
 */
export function TeamShareBar({
  capsule,
  publishedTxHash,
  publishedRegistry,
  showAnchorLink = true,
  className = "",
}: {
  capsule: ReplayCapsuleV1;
  publishedTxHash?: `0x${string}`;
  publishedRegistry?: `0x${string}`;
  showAnchorLink?: boolean;
  className?: string;
}) {
  const [linkCopied, setLinkCopied] = useState(false);
  const [mdCopied, setMdCopied] = useState(false);
  const [testCopied, setTestCopied] = useState(false);
  const [copyErr, setCopyErr] = useState<string | null>(null);

  const handleCopyReplayLink = async () => {
    setCopyErr(null);
    try {
      const url = await buildShareableReplayUrl(capsule);
      await navigator.clipboard.writeText(url);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2400);
    } catch (err) {
      setCopyErr(err instanceof Error ? err.message : "Could not copy link");
    }
  };

  const handleCopyMarkdownIssue = async () => {
    setCopyErr(null);
    try {
      const shareUrl = await buildShareableReplayUrl(capsule);
      const md = buildMarkdownBugReport({
        capsule,
        shareUrl,
        publishedTxHash,
        publishedRegistry,
      });
      await navigator.clipboard.writeText(md);
      setMdCopied(true);
      setTimeout(() => setMdCopied(false), 2400);
    } catch (err) {
      setCopyErr(err instanceof Error ? err.message : "Could not copy report");
    }
  };

  const handleCopyRegressionTest = async () => {
    setCopyErr(null);
    try {
      const code = buildVitestRegressionTest(capsule);
      await navigator.clipboard.writeText(code);
      setTestCopied(true);
      setTimeout(() => setTestCopied(false), 2400);
    } catch (err) {
      setCopyErr(err instanceof Error ? err.message : "Could not copy test");
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(capsule, null, 2) + "\n"], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${capsule.capsule_id}.rcap`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex flex-wrap items-center gap-2.5">
        <Button size="sm" onClick={() => void handleCopyReplayLink()}>
          {linkCopied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#0A0A09]" />
              Executable Link Copied
            </>
          ) : (
            <>
              <Link2 className="h-3.5 w-3.5" />
              Copy Executable Replay Link
            </>
          )}
        </Button>

        <Button
          size="sm"
          variant="secondary"
          onClick={() => void handleCopyMarkdownIssue()}
        >
          {mdCopied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#25B47A]" />
              Issue Markdown Copied
            </>
          ) : (
            <>
              <FileCode2 className="h-3.5 w-3.5" />
              Copy GitHub / Linear Report
            </>
          )}
        </Button>

        <Button
          size="sm"
          variant="secondary"
          onClick={() => void handleCopyRegressionTest()}
        >
          {testCopied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#25B47A]" />
              Vitest File Copied
            </>
          ) : (
            <>
              <FlaskConical className="h-3.5 w-3.5 text-[#F2A900]" />
              Copy Regression Test (.test.ts)
            </>
          )}
        </Button>

        <Button
          size="sm"
          variant="secondary"
          onClick={handleDownloadJson}
        >
          <Download className="h-3.5 w-3.5" />
          Export .rcap
        </Button>

        {showAnchorLink && (
          <Link
            href={`/verify?capsule=${encodeURIComponent(capsule.capsule_id)}`}
          >
            <Button size="sm" variant="ghost">
              <ShieldCheck className="h-3.5 w-3.5 text-[#F2A900]" />
              Verify / Anchor on X Layer
            </Button>
          </Link>
        )}
      </div>

      {copyErr && (
        <p className="font-mono text-xs text-[#FDA4AF]">{copyErr}</p>
      )}
    </div>
  );
}
