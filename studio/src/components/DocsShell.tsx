"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FileText,
  Info,
  List,
  Search,
  ShieldAlert,
  Terminal,
  X,
} from "lucide-react";
import { DsrnMascot } from "@/components/DsrnMascot";
import { TapeOutCircuitLab } from "@/components/TapeOutCircuitLab";
import { Badge, CopyButton } from "@/components/ui";
import {
  ALL_DOC_PAGES,
  DOC_GROUPS,
  getPrevNextDocPages,
  type DocBlock,
  type DocFeatureStatus,
  type DocPageData,
} from "@/lib/docs";

const GITHUB_DOCS_BASE = "https://github.com/OpeyemiMoses/DSRN/blob/main/docs";

const INTERNAL_DOC_LINKS = [
  {
    label: "REPLAY-CAPSULE-V1.md",
    tag: "Formal Spec",
    href: `${GITHUB_DOCS_BASE}/spec/REPLAY-CAPSULE-V1.md`,
  },
  {
    label: "ENGINEERING-HANDBOOK.md",
    tag: "Internal",
    href: `${GITHUB_DOCS_BASE}/internal/ENGINEERING-HANDBOOK.md`,
  },
  {
    label: "ADRS.md",
    tag: "Internal",
    href: `${GITHUB_DOCS_BASE}/internal/ADRS.md`,
  },
  {
    label: "OPERATIONS-RUNBOOK.md",
    tag: "Internal",
    href: `${GITHUB_DOCS_BASE}/internal/OPERATIONS-RUNBOOK.md`,
  },
  {
    label: "DOCS-QA-REPORT.md",
    tag: "QA Matrix",
    href: `${GITHUB_DOCS_BASE}/internal/DOCS-QA-REPORT.md`,
  },
] as const;

function statusTone(
  status: DocFeatureStatus,
): "success" | "warning" | "assumed" | "neutral" | "error" {
  switch (status) {
    case "Available":
      return "success";
    case "Experimental":
      return "warning";
    case "Planned":
      return "assumed";
    case "Unavailable":
      return "neutral";
    case "Deprecated":
      return "error";
  }
}

/**
 * Renders lightweight inline markdown (`code` and **bold**) cleanly without
 * exposing raw backticks or asterisks in prose, lists, tables, or callouts.
 */
function renderInlineText(text: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  const regex = /(`[^`]+`|\*\*[^*]+\*\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(
        <code
          key={`c-${key++}`}
          className="rounded border border-[#302D25] bg-[#171612] px-1.5 py-0.5 font-mono text-[0.85em] text-[#FFBD45]"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(
        <strong key={`b-${key++}`} className="font-semibold text-[#FFFFFF]">
          {token.slice(2, -2)}
        </strong>,
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts.length > 0 ? parts : text;
}

function DocBlockRenderer({ block }: { block: DocBlock }) {
  switch (block.type) {
    case "p":
      return (
        <p className="text-[15px] leading-7 text-[#C8C3B8]">
          {renderInlineText(block.text)}
        </p>
      );

    case "ul":
      return (
        <ul className="space-y-2.5 pl-1 text-[15px] leading-7 text-[#C8C3B8]">
          {block.items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F2A900]"
              />
              <span className="min-w-0 flex-1">{renderInlineText(item)}</span>
            </li>
          ))}
        </ul>
      );

    case "code":
      return (
        <div className="overflow-hidden rounded-xl border border-[#302D25] bg-[#0B0B0A]">
          <div className="flex items-center justify-between gap-3 border-b border-[#24221C] bg-[#12120F] px-4 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <Terminal className="h-3.5 w-3.5 shrink-0 text-[#F2A900]" />
              <span className="truncate font-mono text-xs text-[#D4CFC4]">
                {block.title ?? block.lang}
              </span>
              <span className="rounded border border-[#302D25] bg-[#1B1A16] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#A5A195]">
                {block.lang}
              </span>
            </div>
            <CopyButton value={block.code} label="Copy" />
          </div>
          <pre className="overflow-x-auto p-4 font-mono text-xs leading-6 text-[#E6E1D6]">
            <code>{block.code}</code>
          </pre>
        </div>
      );

    case "diagram":
      return (
        <div className="overflow-hidden rounded-xl border border-[#302D25] bg-[#0B0B0A]">
          <div className="flex items-center justify-between gap-2 border-b border-[#24221C] bg-[#12120F] px-4 py-2">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FFBD45]">
              {block.title}
            </span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#787366]">
              Architecture Flow
            </span>
          </div>
          <pre className="overflow-x-auto p-4 font-mono text-xs leading-6 text-[#D9D4C8]">
            {block.diagram}
          </pre>
        </div>
      );

    case "callout": {
      const styles = {
        info: {
          wrap: "border-[#6DA9D8]/35 bg-[#6DA9D8]/[0.07]",
          icon: <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#6DA9D8]" />,
          title: "text-[#BAE6FD]",
        },
        warning: {
          wrap: "border-[#E9A23B]/40 bg-[#E9A23B]/[0.07]",
          icon: (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#E9A23B]" />
          ),
          title: "text-[#FDE68A]",
        },
        caution: {
          wrap: "border-[#E65B48]/40 bg-[#E65B48]/[0.08]",
          icon: (
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#E65B48]" />
          ),
          title: "text-[#FCA5A5]",
        },
      }[block.tone];

      return (
        <div
          className={`flex items-start gap-3 rounded-xl border p-4 ${styles.wrap}`}
        >
          {styles.icon}
          <div className="min-w-0 space-y-1">
            <div className={`text-sm font-semibold ${styles.title}`}>
              {block.title}
            </div>
            <p className="text-sm leading-6 text-[#D4CFC4]">
              {renderInlineText(block.text)}
            </p>
          </div>
        </div>
      );
    }

    case "table":
      return (
        <div className="overflow-x-auto rounded-xl border border-[#302D25] bg-[#12120F]">
          <table className="w-full min-w-[540px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#302D25] bg-[#171612] text-[#F5F1E8]">
                {block.headers.map((h, i) => (
                  <th
                    key={i}
                    className="px-4 py-3 font-semibold tracking-wide"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#24221C] text-[#C8C3B8]">
              {block.rows.map((row, rIdx) => (
                <tr
                  key={rIdx}
                  className="transition-colors hover:bg-[#1B1A16]/70"
                >
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className="px-4 py-3 align-top leading-relaxed"
                    >
                      {renderInlineText(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );

    case "live-circuit-lab":
      return (
        <div className="pt-1">
          <TapeOutCircuitLab />
        </div>
      );
  }
}

export function DocsShell({
  page,
  showHubBanner = false,
}: {
  page: DocPageData;
  showHubBanner?: boolean;
}) {
  const [search, setSearch] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [activeSectionId, setActiveSectionId] = useState<string>(
    page.sections[0]?.id ?? "",
  );

  // Track which section heading is currently in view for the right TOC
  useEffect(() => {
    setActiveSectionId(page.sections[0]?.id ?? "");

    const ids = page.sections.map((s) => s.id);
    if (ids.length === 0) return;

    const handleScroll = () => {
      const offset = 132;
      let current = ids[0]!;
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= offset) {
            current = id;
          }
        }
      }
      setActiveSectionId(current);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [page]);

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return DOC_GROUPS;
    return DOC_GROUPS.map((group) => ({
      ...group,
      pages: group.pages.filter((p) => {
        if (p.title.toLowerCase().includes(q)) return true;
        if (p.summary.toLowerCase().includes(q)) return true;
        if (p.groupTitle.toLowerCase().includes(q)) return true;
        return p.sections.some((s) => s.heading.toLowerCase().includes(q));
      }),
    })).filter((g) => g.pages.length > 0);
  }, [search]);

  const matchCount = useMemo(
    () => filteredGroups.reduce((acc, g) => acc + g.pages.length, 0),
    [filteredGroups],
  );

  const { prev, next } = useMemo(
    () => getPrevNextDocPages(page.slug),
    [page.slug],
  );

  const renderSidebarNav = (onSelect?: () => void) => (
    <div className="space-y-5">
      {/* Search box */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#787366]" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search 22 docs pages..."
          aria-label="Search documentation"
          className="h-9 w-full rounded-lg border border-[#302D25] bg-[#12120F] pl-9 pr-8 text-xs text-[#F5F1E8] placeholder:text-[#787366] transition-colors focus:border-[#F2A900] focus:outline-none"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch("")}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#787366] hover:text-[#F5F1E8] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {search.trim() && (
        <div className="font-mono text-[11px] text-[#A5A195]">
          {matchCount} of {ALL_DOC_PAGES.length} pages matched
        </div>
      )}

      {/* 10 Documentation Tracks (A–J) */}
      <nav aria-label="Documentation sections" className="space-y-5">
        {filteredGroups.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#302D25] p-4 text-center text-xs text-[#787366]">
            No pages match &ldquo;{search}&rdquo;.
          </div>
        ) : (
          filteredGroups.map((group) => (
            <div key={group.id} className="space-y-1.5">
              <div className="px-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8E897C]">
                {group.title}
              </div>
              <div className="space-y-0.5">
                {group.pages.map((item) => {
                  const active = item.slug === page.slug;
                  const href =
                    item.slug === "overview"
                      ? "/docs"
                      : `/docs/${item.slug}`;
                  return (
                    <Link
                      key={item.slug}
                      href={href}
                      onClick={onSelect}
                      className={`group relative flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors ${
                        active
                          ? "bg-[#1B1A16] font-medium text-[#FFFFFF]"
                          : "text-[#A5A195] hover:bg-[#141310] hover:text-[#F5F1E8]"
                      }`}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-[#F2A900]"
                        />
                      )}
                      <span className="truncate">{item.title}</span>
                      {item.status !== "Available" && (
                        <span className="shrink-0 rounded border border-[#302D25] bg-[#0A0A09] px-1 py-0.2 font-mono text-[9px] uppercase text-[#A5A195]">
                          {item.status.slice(0, 4)}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </nav>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
      {/* Mobile docs drawer toggle */}
      <div className="flex items-center justify-between gap-3 border-b border-[#24221C] py-3 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileNavOpen((v) => !v)}
          className="inline-flex items-center gap-2 rounded-lg border border-[#302D25] bg-[#12120F] px-3 py-1.5 text-xs font-medium text-[#F5F1E8] cursor-pointer"
        >
          <List className="h-3.5 w-3.5 text-[#F2A900]" />
          <span>Docs Navigation</span>
          {mobileNavOpen ? (
            <ChevronDown className="h-3.5 w-3.5 text-[#A5A195]" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 text-[#A5A195]" />
          )}
        </button>
        <span className="truncate font-mono text-[11px] text-[#A5A195]">
          {page.groupTitle}
        </span>
      </div>

      {mobileNavOpen && (
        <div className="border-b border-[#24221C] bg-[#0D0D0B] py-4 lg:hidden">
          {renderSidebarNav(() => setMobileNavOpen(false))}
        </div>
      )}

      {/* 3-Column Flow-style Documentation Layout */}
      <div className="flex items-start gap-8 lg:gap-10">
        {/* Left Contextual Sidebar (Docs-only) */}
        <aside className="hidden lg:sticky lg:top-20 lg:block lg:max-h-[calc(100vh-5.5rem)] lg:w-64 lg:shrink-0 lg:overflow-y-auto lg:border-r lg:border-[#24221C] lg:py-8 lg:pr-5 xl:w-72">
          {renderSidebarNav()}
        </aside>

        {/* Center Reading Column */}
        <article className="min-w-0 flex-1 py-8 lg:py-10">
          <div className="mx-auto max-w-3xl">
            {/* Breadcrumb bar */}
            <nav
              aria-label="Documentation breadcrumb"
              className="mb-5 flex flex-wrap items-center gap-1.5 font-mono text-xs text-[#8E897C]"
            >
              <Link
                href="/docs"
                className="transition-colors hover:text-[#F5F1E8]"
              >
                Docs
              </Link>
              <ChevronRight className="h-3.5 w-3.5 text-[#464135]" />
              <span className="text-[#A5A195]">{page.groupTitle}</span>
              <ChevronRight className="h-3.5 w-3.5 text-[#464135]" />
              <span className="text-[#FFBD45]">{page.title}</span>
            </nav>

            {/* Optional Docs Hub Welcome Strip on /docs */}
            {showHubBanner && (
              <div className="mb-8 rounded-2xl border border-[#302D25] bg-gradient-to-br from-[#161511] via-[#12120F] to-[#0D0D0B] p-5 sm:p-6">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-2">
                    <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[#FFBD45]">
                      <BookOpen className="h-3.5 w-3.5 text-[#F2A900]" />
                      DSRN Documentation Portal · 10 Tracks · 22 Guides
                    </div>
                    <p className="max-w-xl text-sm leading-6 text-[#C8C3B8]">
                      Complete developer and protocol reference for Replay
                      Capsule v1, deterministic replay, TapeOut reference
                      circuits on X Layer, and{" "}
                      <code className="rounded border border-[#302D25] bg-[#171612] px-1.5 py-0.5 font-mono text-xs text-[#FFBD45]">
                        DsrnRegistry
                      </code>{" "}
                      provenance.
                    </p>
                  </div>
                  <div className="shrink-0 self-start sm:self-center">
                    <DsrnMascot mood="curious" size={58} />
                  </div>
                </div>

                <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    {
                      label: "5-Min Quickstart",
                      hint: "SDK · CLI · HTTP API",
                      href: "/docs/quickstart",
                    },
                    {
                      label: "Replay Capsule v1",
                      hint: "Schema & Canonical Hash",
                      href: "/docs/capsule-spec",
                    },
                    {
                      label: "TapeOut Circuits",
                      hint: "Live CPU[41] #6 Lab",
                      href: "/docs/tapeout-evaluation",
                    },
                    {
                      label: "X Layer Registry",
                      hint: "Chain 196 · DsrnRegistry",
                      href: "/docs/xlayer-registry",
                    },
                  ].map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="group rounded-xl border border-[#2B2820] bg-[#0A0A09]/85 p-3 transition-colors hover:border-[#F2A900]/70 hover:bg-[#171612]"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#F5F1E8] group-hover:text-[#FFBD45]">
                        <span>{item.label}</span>
                        <ArrowRight className="h-3 w-3 shrink-0 transition-transform group-hover:translate-x-0.5" />
                      </div>
                      <div className="mt-1 font-mono text-[10px] text-[#8E897C]">
                        {item.hint}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Page Header */}
            <header className="border-b border-[#24221C] pb-7">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <Badge tone={statusTone(page.status)}>{page.status}</Badge>
                <span className="rounded border border-[#302D25] bg-[#12120F] px-2 py-0.5 font-mono text-[11px] text-[#A5A195]">
                  {page.version}
                </span>
                <span className="font-mono text-[11px] text-[#787366]">
                  {page.groupTitle}
                </span>
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-[#FFFFFF] sm:text-[34px] sm:leading-[1.15]">
                {page.title}
              </h1>
              <p className="mt-3 text-base leading-7 text-[#A5A195]">
                {renderInlineText(page.summary)}
              </p>
            </header>

            {/* Article Sections */}
            <div className="mt-8 space-y-10">
              {page.sections.map((section) => (
                <section
                  key={section.id}
                  id={section.id}
                  className="scroll-mt-24 space-y-4"
                >
                  <h2 className="group flex items-center gap-2 border-b border-[#201E19] pb-2 text-xl font-semibold tracking-tight text-[#F5F1E8]">
                    <a
                      href={`#${section.id}`}
                      className="transition-colors hover:text-[#FFBD45]"
                    >
                      {renderInlineText(section.heading)}
                    </a>
                    <span
                      aria-hidden="true"
                      className="font-mono text-sm text-[#464135] opacity-0 transition-opacity group-hover:opacity-100"
                    >
                      #
                    </span>
                  </h2>
                  <div className="space-y-4">
                    {section.blocks.map((block, idx) => (
                      <DocBlockRenderer key={idx} block={block} />
                    ))}
                  </div>
                </section>
              ))}
            </div>

            {/* Previous / Next Page Navigation */}
            <div className="mt-14 grid gap-4 border-t border-[#24221C] pt-8 sm:grid-cols-2">
              {prev ? (
                <Link
                  href={
                    prev.slug === "overview" ? "/docs" : `/docs/${prev.slug}`
                  }
                  className="group flex flex-col justify-between rounded-xl border border-[#302D25] bg-[#12120F] p-4 transition-colors hover:border-[#F2A900]/70 hover:bg-[#171612]"
                >
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#8E897C]">
                    <ArrowLeft className="h-3 w-3 transition-transform group-hover:-translate-x-0.5" />
                    Previous · {prev.groupTitle}
                  </span>
                  <span className="mt-1.5 text-sm font-semibold text-[#F5F1E8] group-hover:text-[#FFBD45]">
                    {prev.title}
                  </span>
                </Link>
              ) : (
                <div />
              )}

              {next ? (
                <Link
                  href={
                    next.slug === "overview" ? "/docs" : `/docs/${next.slug}`
                  }
                  className="group flex flex-col items-end justify-between rounded-xl border border-[#302D25] bg-[#12120F] p-4 text-right transition-colors hover:border-[#F2A900]/70 hover:bg-[#171612]"
                >
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#8E897C]">
                    Next · {next.groupTitle}
                    <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                  </span>
                  <span className="mt-1.5 text-sm font-semibold text-[#F5F1E8] group-hover:text-[#FFBD45]">
                    {next.title}
                  </span>
                </Link>
              ) : (
                <div />
              )}
            </div>
          </div>
        </article>

        {/* Right Sticky "On This Page" TOC */}
        <aside className="hidden xl:sticky xl:top-20 xl:block xl:max-h-[calc(100vh-5.5rem)] xl:w-60 xl:shrink-0 xl:overflow-y-auto xl:py-10">
          <div className="space-y-6">
            <div>
              <div className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8E897C]">
                On This Page
              </div>
              <ul className="space-y-1 border-l border-[#24221C]">
                {page.sections.map((section) => {
                  const isActive = activeSectionId === section.id;
                  return (
                    <li key={section.id}>
                      <a
                        href={`#${section.id}`}
                        className={`-ml-px block border-l-2 py-1 pl-3 text-xs leading-5 transition-colors ${
                          isActive
                            ? "border-[#F2A900] font-medium text-[#FFBD45]"
                            : "border-transparent text-[#8E897C] hover:border-[#464135] hover:text-[#F5F1E8]"
                        }`}
                      >
                        {section.heading.replace(/`/g, "")}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Quick Studio Links */}
            <div className="rounded-xl border border-[#24221C] bg-[#12120F] p-3.5 space-y-2.5">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8E897C]">
                Interactive Tools
              </div>
              <div className="space-y-1.5 text-xs">
                <Link
                  href="/studio"
                  className="flex items-center justify-between text-[#C8C3B8] transition-colors hover:text-[#FFBD45]"
                >
                  <span>Open DSRN Studio</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
                <Link
                  href="/replay"
                  className="flex items-center justify-between text-[#C8C3B8] transition-colors hover:text-[#FFBD45]"
                >
                  <span>Run Live Replay</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
                <Link
                  href="/verify"
                  className="flex items-center justify-between text-[#C8C3B8] transition-colors hover:text-[#FFBD45]"
                >
                  <span>Verify on X Layer</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>

            {/* Separated Spec & Internal Engineering Docs on GitHub */}
            <div className="rounded-xl border border-[#24221C] bg-[#12120F] p-3.5 space-y-2.5">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8E897C]">
                Spec &amp; Internal Docs
              </div>
              <ul className="space-y-1.5">
                {INTERNAL_DOC_LINKS.map((doc) => (
                  <li key={doc.label}>
                    <a
                      href={doc.href}
                      target="_blank"
                      rel="noreferrer"
                      className="group flex items-center justify-between gap-2 text-[11px] text-[#A5A195] transition-colors hover:text-[#F5F1E8]"
                    >
                      <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
                        <FileText className="h-3 w-3 shrink-0 text-[#787366] group-hover:text-[#F2A900]" />
                        <span className="truncate font-mono">{doc.label}</span>
                      </span>
                      <ExternalLink className="h-3 w-3 shrink-0 text-[#524D42] group-hover:text-[#FFBD45]" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
