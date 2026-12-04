import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocsShell } from "@/components/DocsShell";
import { getDocPageBySlug } from "@/lib/docs";

export const metadata: Metadata = {
  title: "Documentation — DSRN",
  description:
    "Complete developer, protocol, TapeOut, X Layer registry, security, and operations documentation for Deterministic State Replay Network (DSRN).",
};

export default function DocsHomePage() {
  const overview = getDocPageBySlug("overview");
  if (!overview) notFound();
  return <DocsShell page={overview} showHubBanner />;
}
