"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Download,
  FileCode2,
  Link2,
  ShieldCheck,
} from "lucide-react";
import type { ReplayCapsuleV1 } from "@dsrn/capsule/schema";
import { Button } from "@/components/ui";
import {
  buildMarkdownBugReport,
  buildShareableReplayUrl,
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
      className={`grid divide-y divide-[#1B2530] rounded-xl border border-[#1E2832] bg-[#0A0F14]/95 md:grid-cols-3 md:divide-x md:divide-y-0 ${className}`}
    >
      <div className="p-4">
        <div className="font-mono text-[11px] uppercase tracking-wider text-[#647482]">
          1. Starting State
        </div>
        <div className="mt-1.5 font-mono text-xs text-[#EEF2F5]">
          {summarizeInitialState(capsule.initial_state as Record<string, unknown>)}
        </div>
        <div className="mt-1 text-xs text-[#8594A2]">
          {capsule.events.length} recorded event
          {capsule.events.length === 1 ? "" : "s"} · {capsule.scenario.domain}
        </div>
      </div>

      <div className="p-4">
        <div className="font-mono text-[11px] uppercase tracking-wider text-[#647482]">
          2. Exact Breaking Event
        </div>
        {div.has_divergence ? (
          <>
            <div className="mt-1.5 flex items-center gap-1.5 font-mono text-xs font-semibold text-[#FDA4AF]">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#F43F5E]" />
              <span>
                Event #{div.first_divergent_sequence} ({div.first_divergent_event_id})
              </span>
            </div>
            <div className="mt-1 font-mono text-xs text-[#8594A2]">
              {div.first_divergent_event_type}
            </div>
          </>
        ) : (
          <>
            <div className="mt-1.5 flex items-center gap-1.5 font-mono text-xs font-semibold text-[#10D996]">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>All {capsule.events.length} events matched</span>
            </div>
            <div className="mt-1 text-xs text-[#8594A2]">
              Zero divergence from TapeOut CPU[41] #6
            </div>
          </>
        )}
      </div>

      <div className="p-4">
        <div className="font-mono text-[11px] uppercase tracking-wider text-[#647482]">
          3. Observed Drift &amp; Invariants
        </div>
        {firstDiff ? (
          <>
            <div className="mt-1.5 font-mono text-xs text-[#EEF2F5]">
              <span className="text-[#E6BA73]">{firstDiff.path}</span>:{" "}
              <span className="text-[#10D996]">
                exp {JSON.stringify(firstDiff.expected)}
              </span>{" "}
              vs{" "}
              <span className="text-[#FDA4AF]">
                obs {JSON.stringify(firstDiff.observed)}
              </span>
            </div>
            <div className="mt-1 text-xs text-[#8594A2]">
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
            <div className="mt-1 truncate text-xs text-[#8594A2]">
              {failedAssertions[0]?.message || failedAssertions[0]?.description}
            </div>
          </>
        ) : (
          <>
            <div className="mt-1.5 font-mono text-xs text-[#10D996]">
              0 differing fields · 0 failed assertions
            </div>
            <div className="mt-1 text-xs text-[#8594A2]">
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

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(capsule, null, 2) + "\n"], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${capsule.capsule_id}.capsule.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={() => void handleCopyReplayLink()}>
          {linkCopied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#070A0D]" />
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
              <Check className="h-3.5 w-3.5 text-[#10D996]" />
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
          onClick={handleDownloadJson}
        >
          <Download className="h-3.5 w-3.5" />
          Export .capsule.json
        </Button>

        {showAnchorLink && (
          <Link
            href={`/verify?capsule=${encodeURIComponent(capsule.capsule_id)}`}
          >
            <Button size="sm" variant="ghost">
              <ShieldCheck className="h-3.5 w-3.5 text-[#D4A359]" />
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
