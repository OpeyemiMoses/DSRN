import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocsShell } from "@/components/DocsShell";
import { ALL_DOC_PAGES, getDocPageBySlug } from "@/lib/docs";

export function generateStaticParams() {
  return ALL_DOC_PAGES.map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = getDocPageBySlug(slug);
  if (!page) {
    return { title: "Not Found — DSRN Docs" };
  }
  return {
    title: `${page.title} — DSRN Docs`,
    description: page.summary,
  };
}

export default async function DocSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = getDocPageBySlug(slug);
  if (!page) notFound();
  return <DocsShell page={page} />;
}
