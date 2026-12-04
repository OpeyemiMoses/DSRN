"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  GitBranch,
  GitCommit,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Badge, Button, Card, truncateHex } from "@/components/ui";
import type { OnChainRecordView, StoredCapsuleEntry } from "@/lib/studioTypes";

const ZERO_BYTES32 =
  "0x0000000000000000000000000000000000000000000000000000000000000000";

interface SessionTreeNode {
  entry: StoredCapsuleEntry;
  children: SessionTreeNode[];
}

export function SessionCapsuleLineageTree({
  capsules,
}: {
  capsules: StoredCapsuleEntry[];
}) {
  const { roots, linkedEdges } = useMemo(() => {
    const byId = new Map<string, SessionTreeNode>();
    for (const entry of capsules) {
      byId.set(entry.capsule.capsule_id, { entry, children: [] });
    }
    const rootList: SessionTreeNode[] = [];
    let edges = 0;

    for (const node of byId.values()) {
      const parentId = node.entry.capsule.parent_capsule_id;
      if (parentId && byId.has(parentId) && parentId !== node.entry.capsule.capsule_id) {
        byId.get(parentId)!.children.push(node);
        edges++;
      } else {
        rootList.push(node);
      }
    }
    return { roots: rootList, linkedEdges: edges };
  }, [capsules]);

  const renderNode = (node: SessionTreeNode, depth = 0): React.ReactNode => {
    const c = node.entry.capsule;
    const diverged = c.divergence_summary.has_divergence;
    const isChild = depth > 0 || Boolean(c.parent_capsule_id);

    return (
      <div key={c.capsule_id} className="space-y-2">
        <div
          className={`relative rounded-xl border p-4 transition-colors ${
            diverged
              ? "border-[#E65B48]/40 bg-[#141010]"
              : isChild
                ? "border-[#25B47A]/45 bg-[#0F1713]"
                : "border-[#302D25] bg-[#12120F]"
          }`}
        >
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                {isChild ? (
                  <GitBranch className="h-3.5 w-3.5 shrink-0 text-[#25B47A]" />
                ) : (
                  <GitCommit className="h-3.5 w-3.5 shrink-0 text-[#F2A900]" />
                )}
                <Link
                  href={`/replay?capsule=${encodeURIComponent(c.capsule_id)}`}
                  className="truncate font-mono text-xs font-semibold text-[#F5F1E8] hover:text-[#FFBD45]"
                >
                  {c.capsule_id}
                </Link>
                <Badge tone={diverged ? "error" : "success"}>
                  {diverged ? (
                    <>
                      <XCircle className="h-3 w-3" />
                      Diverged @ #{c.divergence_summary.first_divergent_sequence}
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-3 w-3" />
                      Verified Clean
                    </>
                  )}
                </Badge>
                {node.entry.publishedTxHash && (
                  <Badge tone="violet">Anchored on X Layer</Badge>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-[#A5A195]">
                <span>{c.scenario.domain}</span>
                <span>
                  SHA-256: {truncateHex(c.integrity.manifest_hash, 10, 6)}
                </span>
                {c.parent_capsule_id && (
                  <span className="text-[#FFBD45]">
                    parent: {truncateHex(c.parent_capsule_id, 18, 6)}
                  </span>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <Link href={`/replay?capsule=${encodeURIComponent(c.capsule_id)}`}>
                <Button size="sm" variant="secondary">
                  Replay
                  <ArrowRight className="h-3 w-3" />
                </Button>
              </Link>
              <Link href={`/verify?capsule=${encodeURIComponent(c.capsule_id)}`}>
                <Button size="sm" variant="ghost">
                  Verify
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {node.children.length > 0 && (
          <div className="ml-5 space-y-2 border-l-2 border-[#F2A900]/40 pl-4">
            {node.children.map((child) => renderNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <Card className="p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#24221C] pb-3">
        <div>
          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#FFBD45]">
            <GitBranch className="h-3.5 w-3.5 text-[#F2A900]" />
            Capsule Lineage Graph (Incident → Fix Verification)
          </div>
          <p className="mt-1 text-xs text-[#A5A195]">
            Tracks every Replay Capsule and its forked fix / What-If children via{" "}
            <code className="font-mono text-[#F5F1E8]">parent_capsule_id</code>.
          </p>
        </div>
        <div className="flex items-center gap-2 font-mono text-xs text-[#A5A195]">
          <span>{roots.length} roots</span>
          <span>·</span>
          <span className="text-[#25B47A]">{linkedEdges} child links</span>
        </div>
      </div>

      <div className="space-y-3">{roots.map((root) => renderNode(root, 0))}</div>
    </Card>
  );
}

interface RegistryTreeNode {
  record: OnChainRecordView;
  children: RegistryTreeNode[];
}

export function OnChainRegistryLineageTree({
  records,
}: {
  records: OnChainRecordView[];
}) {
  const { roots, linkedEdges } = useMemo(() => {
    const byId = new Map<string, RegistryTreeNode>();
    for (const rec of records) {
      byId.set(rec.capsuleIdBytes32.toLowerCase(), {
        record: rec,
        children: [],
      });
    }
    const rootList: RegistryTreeNode[] = [];
    let edges = 0;

    for (const node of byId.values()) {
      const parentKey = node.record.parentCapsuleId.toLowerCase();
      if (
        parentKey !== ZERO_BYTES32 &&
        byId.has(parentKey) &&
        parentKey !== node.record.capsuleIdBytes32.toLowerCase()
      ) {
        byId.get(parentKey)!.children.push(node);
        edges++;
      } else {
        rootList.push(node);
      }
    }
    return { roots: rootList, linkedEdges: edges };
  }, [records]);

  const renderNode = (node: RegistryTreeNode, depth = 0): React.ReactNode => {
    const r = node.record;
    const hasParent = r.parentCapsuleId.toLowerCase() !== ZERO_BYTES32;
    return (
      <div key={r.capsuleIdBytes32} className="space-y-2">
        <div className="rounded-xl border border-[#302D25] bg-[#12120F] p-4">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div className="min-w-0 space-y-1 font-mono text-xs">
              <div className="flex flex-wrap items-center gap-2">
                {depth > 0 || hasParent ? (
                  <GitBranch className="h-3.5 w-3.5 text-[#25B47A]" />
                ) : (
                  <ShieldCheck className="h-3.5 w-3.5 text-[#F2A900]" />
                )}
                <span className="font-semibold text-[#F5F1E8]">
                  {truncateHex(r.capsuleIdBytes32, 14, 10)}
                </span>
                <Badge tone="violet">v{r.capsuleVersion}</Badge>
                <Badge tone="neutral">CPU #{r.circuitId}</Badge>
                {r.onChainProof?.verified && (
                  <Badge tone="success">Onchain TapeOut Verified</Badge>
                )}
                {r.onChainProof?.divergenceProven && (
                  <Badge tone="error">Divergence Proven Onchain</Badge>
                )}
                {hasParent && (
                  <Badge tone="assumed">
                    Child of {truncateHex(r.parentCapsuleId, 8, 6)}
                  </Badge>
                )}
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#A5A195]">
                <span>manifest: {truncateHex(r.manifestHash, 12, 8)}</span>
                <span>publisher: {truncateHex(r.publisher, 8, 6)}</span>
                <span>block #{r.blockNumber}</span>
              </div>
            </div>

            <Link
              href={
                r.manifestHash.toLowerCase() ===
                "0x9f788c7a2539ff90a33ac2d407327d4d5ce15e9e76009659974490fdabdc3a6f"
                  ? "/verify?demo=published"
                  : "/verify"
              }
            >
              <Button size="sm" variant="secondary">
                Verify Proof
              </Button>
            </Link>
          </div>
        </div>

        {node.children.length > 0 && (
          <div className="ml-5 space-y-2 border-l-2 border-[#25B47A]/50 pl-4">
            {node.children.map((child) => renderNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <Card className="p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#24221C] pb-3">
        <div>
          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#FFBD45]">
            <GitBranch className="h-3.5 w-3.5 text-[#F2A900]" />
            Onchain DsrnRegistry Lineage Tree (X Layer 196)
          </div>
          <p className="mt-1 text-xs text-[#A5A195]">
            Immutable parent-to-child commitment provenance anchored in{" "}
            <code className="font-mono text-[#F5F1E8]">DsrnRegistry.sol</code>.
          </p>
        </div>
        <div className="font-mono text-xs text-[#A5A195]">
          {roots.length} roots · {linkedEdges} child links
        </div>
      </div>
      <div className="space-y-3">{roots.map((root) => renderNode(root, 0))}</div>
    </Card>
  );
}
