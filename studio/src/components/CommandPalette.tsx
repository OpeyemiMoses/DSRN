"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Box,
  Cpu,
  Database,
  FileCode2,
  FileJson,
  Play,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { ALL_DOC_PAGES } from "@/lib/docs";
import { useStudio } from "@/lib/store";

interface PaletteItem {
  id: string;
  group: "Actions" | "Session Capsules" | "Documentation";
  label: string;
  hint: string;
  href: string;
  icon: React.ReactNode;
}

const STATIC_ACTIONS: PaletteItem[] = [
  {
    id: "new-blank",
    group: "Actions",
    label: "Build Custom Scenario (Blank)",
    hint: "/capsules/new",
    href: "/capsules/new",
    icon: <Plus className="h-4 w-4 text-[#F2A900]" />,
  },
  {
    id: "paste-log",
    group: "Actions",
    label: "Paste App Log / JSON Trace",
    hint: "JSON or NDJSON -> Live X Layer Replay",
    href: "/capsules/new?tab=trace",
    icon: <Terminal className="h-4 w-4 text-[#25B47A]" />,
  },
  {
    id: "replay-studio",
    group: "Actions",
    label: "Open Replay Studio",
    hint: "Step-by-step diff & cross-env fix check",
    href: "/replay",
    icon: <Play className="h-4 w-4 text-[#F2A900]" />,
  },
  {
    id: "verify-publish",
    group: "Actions",
    label: "Verify & Anchor Capsule on X Layer",
    hint: "SHA-256 · Re-Replay · DsrnRegistry",
    href: "/verify",
    icon: <ShieldCheck className="h-4 w-4 text-[#25B47A]" />,
  },
  {
    id: "registry",
    group: "Actions",
    label: "Explore X Layer Proof Registry",
    hint: "Chain 196 · 0xbCfc…Fc20",
    href: "/registry",
    icon: <Database className="h-4 w-4 text-[#FFBD45]" />,
  },
  {
    id: "workbench",
    group: "Actions",
    label: "Open Developer Workbenches",
    hint: "Live Bug Sandbox · 4-Circuit Lab · Stack Setup",
    href: "/workbench",
    icon: <Cpu className="h-4 w-4 text-[#F2A900]" />,
  },
  {
    id: "circuit-3d",
    group: "Actions",
    label: "Inspect 3D TapeOut Circuit Bench",
    hint: "CPU[41] #6 · 72-NAND",
    href: "/#interactive-circuit",
    icon: <Cpu className="h-4 w-4 text-[#F2A900]" />,
  },
  {
    id: "import-capsule",
    group: "Actions",
    label: "Import .capsule.json File",
    hint: "/capsules/new?tab=import",
    href: "/capsules/new?tab=import",
    icon: <FileJson className="h-4 w-4 text-[#A5A195]" />,
  },
  {
    id: "docs",
    group: "Actions",
    label: "SDK, CLI & POST /api/ingest Docs",
    hint: "/docs",
    href: "/docs",
    icon: <FileCode2 className="h-4 w-4 text-[#A5A195]" />,
  },
  {
    id: "settings",
    group: "Actions",
    label: "Network & Wallet Settings",
    hint: "/settings",
    href: "/settings",
    icon: <Settings className="h-4 w-4 text-[#A5A195]" />,
  },
];

export function CommandPalette() {
  const router = useRouter();
  const { capsules } = useStudio();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    const onCustomOpen = () => setOpen(true);

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("dsrn:open-command-palette", onCustomOpen);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("dsrn:open-command-palette", onCustomOpen);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const capsuleItems: PaletteItem[] = capsules.map((entry) => {
      const c = entry.capsule;
      return {
        id: `cap-${c.capsule_id}`,
        group: "Session Capsules",
        label: `${c.scenario.domain} · ${c.capsule_id}`,
        hint: c.divergence_summary.has_divergence
          ? `Diverged @ #${c.divergence_summary.first_divergent_sequence} · ${c.integrity.manifest_hash.slice(0, 12)}`
          : `Matched · ${c.integrity.manifest_hash.slice(0, 12)}`,
        href: `/replay?capsule=${encodeURIComponent(c.capsule_id)}`,
        icon: <Box className="h-4 w-4 text-[#FFBD45]" />,
      };
    });

    const docItems: PaletteItem[] = ALL_DOC_PAGES.map((doc) => ({
      id: `doc-${doc.slug}`,
      group: "Documentation",
      label: `Docs · ${doc.title}`,
      hint: `${doc.groupTitle} — ${doc.summary.slice(0, 72)}`,
      href: doc.slug === "overview" ? "/docs" : `/docs/${doc.slug}`,
      icon: <FileCode2 className="h-4 w-4 text-[#F2A900]" />,
    }));

    const all = [...capsuleItems, ...STATIC_ACTIONS, ...docItems];
    const q = query.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.hint.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q),
    );
  }, [capsules, query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  if (!open) return null;

  const selectItem = (item: PaletteItem) => {
    setOpen(false);
    router.push(item.href);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center bg-black/70 px-4 pt-[12vh] backdrop-blur-sm"
      onClick={() => setOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="DSRN Command Palette"
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[#302D25] bg-[#12120F] shadow-[0_24px_80px_rgba(0,0,0,0.8)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[#302D25] px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-[#F2A900]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActiveIdx((i) => Math.min(items.length - 1, i + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIdx((i) => Math.max(0, i - 1));
              } else if (e.key === "Enter" && items[activeIdx]) {
                e.preventDefault();
                selectItem(items[activeIdx]!);
              }
            }}
            placeholder="Jump to a capsule, paste app log, open replay, verify..."
            className="w-full bg-transparent text-sm text-[#FFFFFF] placeholder:text-[#787366] focus:outline-none"
          />
          <kbd className="rounded border border-[#302D25] bg-[#0A0A09] px-1.5 py-0.5 font-mono text-[10px] text-[#787366]">
            ESC
          </kbd>
        </div>

        <div className="max-h-[360px] overflow-y-auto p-2">
          {items.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-[#787366]">
              No matching commands or capsules.
            </div>
          ) : (
            items.map((item, idx) => {
              const selected = idx === activeIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => selectItem(item)}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors cursor-pointer ${
                    selected
                      ? "bg-[#1B1A16] text-[#FFFFFF]"
                      : "text-[#D4CFC4] hover:bg-[#171612]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {item.icon}
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">
                        {item.label}
                      </div>
                      <div className="truncate font-mono text-[11px] text-[#787366]">
                        {item.hint}
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] text-[#787366]">
                    {item.group === "Session Capsules"
                      ? "CAPSULE"
                      : item.group === "Documentation"
                        ? "DOCS"
                        : "↵"}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#24221C] bg-[#0A0A09] px-4 py-2 font-mono text-[11px] text-[#787366]">
          <span>↑↓ navigate · ↵ open</span>
          <span>DSRN Quick Jump (⌘K)</span>
        </div>
      </div>
    </div>
  );
}
