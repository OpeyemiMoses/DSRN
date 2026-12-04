import { DOC_PAGES_PART1 } from "./part1";
import { DOC_PAGES_PART2 } from "./part2";
import type { DocGroup, DocPageData } from "./types";

export * from "./types";

export const ALL_DOC_PAGES: DocPageData[] = [
  ...DOC_PAGES_PART1,
  ...DOC_PAGES_PART2,
];

export const DOC_GROUPS: DocGroup[] = (() => {
  const map = new Map<string, DocGroup>();
  for (const page of ALL_DOC_PAGES) {
    let group = map.get(page.groupId);
    if (!group) {
      group = { id: page.groupId, title: page.groupTitle, pages: [] };
      map.set(page.groupId, group);
    }
    group.pages.push(page);
  }
  return Array.from(map.values());
})();

export function getDocPageBySlug(slug: string): DocPageData | undefined {
  return ALL_DOC_PAGES.find((p) => p.slug === slug);
}

export function getPrevNextDocPages(slug: string): {
  prev: DocPageData | null;
  next: DocPageData | null;
} {
  const idx = ALL_DOC_PAGES.findIndex((p) => p.slug === slug);
  if (idx === -1) return { prev: null, next: null };
  return {
    prev: idx > 0 ? ALL_DOC_PAGES[idx - 1]! : null,
    next: idx < ALL_DOC_PAGES.length - 1 ? ALL_DOC_PAGES[idx + 1]! : null,
  };
}
