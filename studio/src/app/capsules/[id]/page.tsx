"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Box, Download, Play, ShieldCheck } from "lucide-react";
import { TapeOutMark, XLayerMark } from "@/components/PartnerLogos";
import {
  ForensicSummaryStrip,
  TeamShareBar,
} from "@/components/TeamShareBar";
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CopyButton,
  EmptyState,
} from "@/components/ui";
import { useStudio } from "@/lib/store";

export default function CapsuleDetailPage() {
  const params = useParams<{ id: string }>();
  const capsuleId = decodeURIComponent(params.id);
  const { getCapsuleById } = useStudio();
  const entry = getCapsuleById(capsuleId);

  if (!entry) {
    return (
      <div className="mx-auto max-w-5xl px-5 py-12 sm:px-8">
        <Breadcrumbs
          items={[
            { label: "Studio", href: "/studio" },
            { label: "Capsules", href: "/capsules" },
            { label: capsuleId },
          ]}
        />
        <EmptyState
          icon={<Box className="h-5 w-5" />}
          title="Capsule not found in local workspace"
          description={`No Replay Capsule with ID "${capsuleId}" is stored in this browser session. Capture a scenario or import its .rcap or .json file.`}
          action={
            <div className="flex gap-2.5">
              <Link href="/capsules/new">
                <Button size="sm">Create / Import Capsule</Button>
              </Link>
              <Link href="/capsules">
                <Button size="sm" variant="secondary">
                  All Capsules
                </Button>
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  const c = entry.capsule;
  const diverged = c.divergence_summary.has_divergence;
  const jsonPretty = JSON.stringify(c, null, 2);

  const handleDownload = () => {
    const blob = new Blob([jsonPretty + "\n"], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${c.capsule_id}.rcap`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-12">
      <Breadcrumbs
        items={[
          { label: "Studio", href: "/studio" },
          { label: "Capsules", href: "/capsules" },
          { label: c.capsule_id },
        ]}
      />

      <div className="flex flex-col justify-between gap-5 border-b border-[#2A2720] pb-8 lg:flex-row lg:items-end">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={diverged ? "error" : "success"}>
              {diverged
                ? `Divergence at event #${c.divergence_summary.first_divergent_sequence}`
                : "Matched"}
            </Badge>
            <Badge tone="reconstructed">{c.reproducibility.level}</Badge>
            <Badge tone="neutral">
              {c.format} v{c.version}
            </Badge>
          </div>
          <h1 className="mt-2 break-all font-mono text-xl font-bold text-[#F5F1E8] sm:text-2xl">
            {c.capsule_id}
          </h1>
          <p className="mt-1 text-xs text-[#A5A195]">
            Created {new Date(c.created_at).toLocaleString()} · Schema{" "}
            <span className="font-mono">{c.scenario.schema}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/replay?capsule=${encodeURIComponent(c.capsule_id)}`}
          >
            <Button size="sm">
              <Play className="h-3.5 w-3.5" />
              Open in Replay Studio
            </Button>
          </Link>
          <Link
            href={`/verify?capsule=${encodeURIComponent(c.capsule_id)}`}
          >
            <Button size="sm" variant="secondary">
              <ShieldCheck className="h-3.5 w-3.5" />
              Verify / Publish
            </Button>
          </Link>
          <Button size="sm" variant="secondary" onClick={handleDownload}>
            <Download className="h-3.5 w-3.5" />
            Export .rcap
          </Button>
        </div>
      </div>

      {/* Instant Forensic Incident Summary + One-Click Team Sharing */}
      <ForensicSummaryStrip capsule={c} className="mt-8" />

      <div className="mt-5 rounded-xl border border-[#302D25] bg-[#12120F]/90 px-5 py-4">
        <TeamShareBar
          capsule={c}
          publishedTxHash={entry.publishedTxHash}
          publishedRegistry={entry.publishedRegistry}
        />
      </div>

      {/* Commitment & Reference Model Grid */}
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <Card className="p-6">
          <h2 className="text-sm font-semibold text-[#F5F1E8]">
            Integrity & Commitment Identity
          </h2>
          <dl className="mt-4 space-y-3 text-xs">
            <div>
              <dt className="text-[#A5A195]">Canonical Manifest Hash (SHA-256)</dt>
              <dd className="mt-1 flex items-center justify-between gap-2 rounded-lg border border-[#2A2720] bg-[#0A0A09] px-3 py-2 font-mono text-[11px] text-[#FFBD45] break-all">
                <span>{c.integrity.manifest_hash}</span>
                <CopyButton value={c.integrity.manifest_hash} label="" />
              </dd>
            </div>
            <div>
              <dt className="text-[#A5A195]">Registry Capsule ID (bytes32)</dt>
              <dd className="mt-1 flex items-center justify-between gap-2 rounded-lg border border-[#2A2720] bg-[#0A0A09] px-3 py-2 font-mono text-[11px] text-[#D4D4E2] break-all">
                <span>{entry.capsuleIdBytes32}</span>
                <CopyButton value={entry.capsuleIdBytes32} label="" />
              </dd>
            </div>
            <div className="flex justify-between border-t border-[#2A2720] pt-2.5">
              <dt className="text-[#A5A195]">Canonicalization</dt>
              <dd className="font-mono text-[#E2E2EE]">
                {c.integrity.canonicalization}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#A5A195]">Parent Capsule</dt>
              <dd className="font-mono text-[#E2E2EE]">
                {c.parent_capsule_id ?? "None (root)"}
              </dd>
            </div>
          </dl>
        </Card>

        <Card className="p-6">
          <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-[#F5F1E8]">
            <TapeOutMark size={15} className="text-[#FFBD45]" />
            TapeOut Reference Model
          </h2>
          <dl className="mt-5 space-y-3 text-xs">
            <div className="flex justify-between gap-2 border-b border-[#2A2720] pb-2">
              <dt className="text-[#A5A195]">Chain ID</dt>
              <dd className="inline-flex items-center gap-1.5 font-mono text-[#F5F1E8]">
                <XLayerMark size={12} className="text-[#F5F1E8]" />
                {c.reference_model.chain_id} (X Layer Mainnet)
              </dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-[#2A2720] pb-2">
              <dt className="text-[#A5A195]">Processor</dt>
              <dd className="font-mono text-[#FFBD45] break-all text-right">
                {c.reference_model.processor}
              </dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-[#2A2720] pb-2">
              <dt className="text-[#A5A195]">Circuit ID / Model Version</dt>
              <dd className="font-mono text-[#F5F1E8]">
                #{c.reference_model.circuit_id} · v
                {c.reference_model.model_version}
              </dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-[#2A2720] pb-2">
              <dt className="text-[#A5A195]">Pinned Block</dt>
              <dd className="font-mono text-[#F5F1E8]">
                {c.reference_model.block_number
                  ? `#${c.reference_model.block_number}`
                  : "Not pinned"}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#A5A195]">Runtime Environment</dt>
              <dd className="font-mono text-[#D4D4E2]">
                {c.environment.adapter}@{c.environment.adapter_version} (
                {c.environment.runtime} {c.environment.runtime_version})
              </dd>
            </div>
          </dl>
        </Card>
      </div>

      {/* 4-Tag Capture Provenance Board */}
      <Card className="mt-8 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#F5F1E8]">
            Capture Provenance &amp; Reproducibility
          </h2>
          <Badge tone="reconstructed">
            Level: {c.reproducibility.level}
          </Badge>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-[#25B47A]/25 bg-[#25B47A]/[0.05] p-4">
            <Badge tone="observed">CAPTURED</Badge>
            <ul className="mt-3 space-y-1.5 font-mono text-[11px] text-[#D4D4E2]">
              {c.reproducibility.observed_fields.map((f) => (
                <li key={f}>• {f}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg border border-[#E9A23B]/25 bg-[#E9A23B]/[0.05] p-4">
            <Badge tone="reconstructed">RECONSTRUCTED</Badge>
            <ul className="mt-3 space-y-1.5 font-mono text-[11px] text-[#D4D4E2]">
              {c.reproducibility.reconstructed_fields.map((f) => (
                <li key={f}>• {f}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg border border-[#F2A900]/30 bg-[#F2A900]/[0.06] p-4">
            <Badge tone="warning">REDACTED</Badge>
            {(c.reproducibility.redacted_fields ?? []).length === 0 ? (
              <p className="mt-3 text-xs text-[#8E897C]">
                No PII/secret fields redacted.
              </p>
            ) : (
              <ul className="mt-3 space-y-1.5 font-mono text-[11px] text-[#FDE68A]">
                {(c.reproducibility.redacted_fields ?? []).map((f) => (
                  <li key={f}>• {f}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-lg border border-[#E65B48]/25 bg-[#E65B48]/[0.05] p-4">
            <Badge tone="error">UNAVAILABLE</Badge>
            {(c.reproducibility.unavailable_fields ?? []).length === 0 ? (
              <p className="mt-3 text-xs text-[#8E897C]">
                No unavailable external inputs.
              </p>
            ) : (
              <ul className="mt-3 space-y-1.5 font-mono text-[11px] text-[#FCA5A5]">
                {(c.reproducibility.unavailable_fields ?? []).map((f) => (
                  <li key={f}>• {f}</li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="mt-5 rounded-lg border border-[#38BDF8]/25 bg-[#38BDF8]/[0.05] p-4">
          <Badge tone="assumed">ASSUMED BOUNDARIES</Badge>
          <ul className="mt-3 space-y-1.5 text-xs text-[#D4D4E2]">
            {c.reproducibility.assumptions.map((a, i) => (
              <li key={i}>• {a}</li>
            ))}
          </ul>
        </div>
      </Card>

      {/* Canonical Capsule JSON */}
      <Card className="mt-8 p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#F5F1E8]">
            Replay Capsule v1 JSON Manifest
          </h2>
          <CopyButton value={jsonPretty} label="Copy JSON" />
        </div>
        <pre className="mt-3 max-h-[460px] overflow-auto rounded-lg border border-[#2A2720] bg-[#0A0A09] p-4 font-mono text-xs text-[#D4D4E2]">
          {jsonPretty}
        </pre>
      </Card>
    </div>
  );
}
