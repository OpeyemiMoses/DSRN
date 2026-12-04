"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Box, Download, GitBranch, List, Plus, Search, Trash2 } from "lucide-react";
import { SessionCapsuleLineageTree } from "@/components/CapsuleLineageTree";
import { TapeOutMark } from "@/components/PartnerLogos";
import { DsrnMascot } from "@/components/DsrnMascot";
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  EmptyState,
  Tabs,
  truncateHex,
} from "@/components/ui";
import { useStudio } from "@/lib/store";

type FilterTab = "all" | "diverged" | "matched" | "published";

export default function CapsulesListPage() {
  const { capsules, removeCapsule } = useStudio();
  const [filter, setFilter] = useState<FilterTab>("all");
  const [viewMode, setViewMode] = useState<"list" | "lineage">("list");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return capsules.filter((entry) => {
      const c = entry.capsule;
      if (filter === "diverged" && !c.divergence_summary.has_divergence)
        return false;
      if (filter === "matched" && c.divergence_summary.has_divergence)
        return false;
      if (filter === "published" && !entry.publishedTxHash) return false;
      if (!q) return true;
      return (
        c.capsule_id.toLowerCase().includes(q) ||
        c.integrity.manifest_hash.toLowerCase().includes(q) ||
        c.scenario.schema.toLowerCase().includes(q)
      );
    });
  }, [capsules, filter, query]);

  const downloadCapsule = (capsuleId: string, payload: unknown) => {
    const blob = new Blob([JSON.stringify(payload, null, 2) + "\n"], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${capsuleId}.rcap`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-12">
      <Breadcrumbs items={[{ label: "Studio", href: "/studio" }, { label: "Capsules" }]} />

      <div className="flex flex-col justify-between gap-5 border-b border-[#2A2720] pb-8 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-[#F5F1E8] sm:text-3xl">
            Replay Capsules
          </h1>
          <p className="mt-2.5 max-w-2xl text-sm leading-6 text-[#A5A195]">
            Browse, export (.rcap), replay, and verify the portable Replay Capsules
            saved in this browser session.
          </p>
        </div>
        <Link href="/capsules/new">
          <Button>
            <Plus className="h-4 w-4" />
            Create / Import Capsule
          </Button>
        </Link>
      </div>

      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Tabs<FilterTab>
          value={filter}
          onChange={setFilter}
          items={[
            { id: "all", label: "All", count: capsules.length },
            {
              id: "diverged",
              label: "Diverged",
              count: capsules.filter(
                (c) => c.capsule.divergence_summary.has_divergence,
              ).length,
            },
            {
              id: "matched",
              label: "Matched",
              count: capsules.filter(
                (c) => !c.capsule.divergence_summary.has_divergence,
              ).length,
            },
            {
              id: "published",
              label: "Published",
              count: capsules.filter((c) => Boolean(c.publishedTxHash)).length,
            },
          ]}
        />

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[#302D25] bg-[#12120F] p-0.5 font-mono text-xs">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                viewMode === "list"
                  ? "bg-[#1B1A16] text-[#FFBD45]"
                  : "text-[#A5A195] hover:text-white"
              }`}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode("lineage")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                viewMode === "lineage"
                  ? "bg-[#1B1A16] text-[#FFBD45]"
                  : "text-[#A5A195] hover:text-white"
              }`}
            >
              <GitBranch className="h-3.5 w-3.5" />
              Lineage Tree
            </button>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#787366]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ID, hash, or schema..."
              className="h-9 w-full rounded-lg border border-[#302D25] bg-[#12120F] pl-9 pr-3 text-sm text-[#F5F1E8] placeholder:text-[#787366] focus:border-[#F2A900] focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="mt-8">
        {filtered.length === 0 ? (
          <EmptyState
            mascot={<DsrnMascot mood="curious" size={88} />}
            title={
              capsules.length === 0
                ? "No Replay Capsules yet"
                : "No capsules match this filter"
            }
            description={
              capsules.length === 0
                ? "Capture any application scenario on X Layer TapeOut or import a Replay Capsule v1 (.rcap / .json) file."
                : "Try clearing your search query or switching to the All tab."
            }
            action={
              capsules.length === 0 ? (
                <Link href="/capsules/new">
                  <Button size="sm">Create or Import Capsule</Button>
                </Link>
              ) : (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setFilter("all");
                    setQuery("");
                  }}
                >
                  Reset Filters
                </Button>
              )
            }
          />
        ) : viewMode === "lineage" ? (
          <SessionCapsuleLineageTree capsules={filtered} />
        ) : (
          <div className="space-y-4">
            {filtered.map((entry) => {
              const c = entry.capsule;
              const diverged = c.divergence_summary.has_divergence;
              return (
                <Card key={c.capsule_id} className="p-6">
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0 space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/capsules/${encodeURIComponent(c.capsule_id)}`}
                          className="truncate font-mono text-sm font-semibold text-[#F5F1E8] hover:text-[#FFBD45]"
                        >
                          {c.capsule_id}
                        </Link>
                        <Badge tone={diverged ? "error" : "success"}>
                          {diverged
                            ? `Diverged at #${c.divergence_summary.first_divergent_sequence}`
                            : "Matched"}
                        </Badge>
                        <Badge tone="reconstructed">
                          {c.reproducibility.level}
                        </Badge>
                        <Badge tone="neutral">{entry.source}</Badge>
                        {entry.publishedTxHash && (
                          <Badge tone="violet">Published on X Layer</Badge>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-[#A5A195]">
                        <span>schema: {c.scenario.schema}</span>
                        <span>events: {c.events.length}</span>
                        <span>
                          manifest: {truncateHex(c.integrity.manifest_hash, 12, 8)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <TapeOutMark size={12} className="text-[#FFBD45]" />
                          CPU[41] #{c.reference_model.circuit_id}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/capsules/${encodeURIComponent(c.capsule_id)}`}
                      >
                        <Button size="sm" variant="secondary">
                          Details
                        </Button>
                      </Link>
                      <Link
                        href={`/replay?capsule=${encodeURIComponent(c.capsule_id)}`}
                      >
                        <Button size="sm">Replay</Button>
                      </Link>
                      <Link
                        href={`/verify?capsule=${encodeURIComponent(c.capsule_id)}`}
                      >
                        <Button size="sm" variant="secondary">
                          Verify
                        </Button>
                      </Link>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label="Export .rcap"
                        onClick={() => downloadCapsule(c.capsule_id, c)}
                      >
                        <Download className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label="Delete capsule from local session"
                        onClick={() => removeCapsule(c.capsule_id)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-[#E65B48]" />
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
