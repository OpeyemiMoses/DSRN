export type DocFeatureStatus =
  | "Available"
  | "Experimental"
  | "Planned"
  | "Unavailable"
  | "Deprecated";

export type DocBlock =
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "code"; title?: string; lang: string; code: string }
  | { type: "diagram"; title: string; diagram: string }
  | {
      type: "callout";
      tone: "info" | "warning" | "caution";
      title: string;
      text: string;
    }
  | {
      type: "table";
      headers: string[];
      rows: string[][];
    }
  | { type: "live-circuit-lab" };

export interface DocSubSection {
  id: string;
  heading: string;
  blocks: DocBlock[];
}

export interface DocPageData {
  slug: string;
  groupId: string;
  groupTitle: string;
  title: string;
  summary: string;
  status: DocFeatureStatus;
  version: string;
  sections: DocSubSection[];
}

export interface DocGroup {
  id: string;
  title: string;
  pages: DocPageData[];
}
