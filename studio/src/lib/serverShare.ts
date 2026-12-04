import { deflateRawSync } from "node:zlib";
import type { ReplayCapsuleV1 } from "@dsrn/capsule/schema";

function toBase64Url(buf: Buffer): string {
  return buf
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

/**
 * Server-side stateless share-URL encoder matching browser `CompressionStream("deflate-raw")`.
 * Returns `<origin>/replay#capsule=z.<base64url(deflate-raw(json))>`.
 */
export function buildServerShareableReplayUrl(
  capsule: ReplayCapsuleV1,
  origin: string,
): string {
  const raw = Buffer.from(JSON.stringify(capsule), "utf8");
  const compressed = deflateRawSync(raw);
  const cleanOrigin = origin.replace(/\/+$/, "");
  return `${cleanOrigin}/replay#capsule=z.${toBase64Url(compressed)}`;
}

export function buildServerMarkdownReport(
  capsule: ReplayCapsuleV1,
  replayUrl: string,
): string {
  const div = capsule.divergence_summary;
  const failedAssertions = capsule.assertions.filter((a) => !a.passed);
  const title =
    capsule.scenario.name ||
    `${capsule.scenario.domain} (${capsule.scenario.schema})`;

  const lines = [
    `## Executable Bug Report — ${title}`,
    "",
    `- **Capsule ID:** \`${capsule.capsule_id}\``,
    `- **Domain:** \`${capsule.scenario.domain}\` (\`${capsule.scenario.schema}\`)`,
    `- **Status:** ${
      div.has_divergence
        ? `Diverged at Event #${div.first_divergent_sequence} (\`${div.first_divergent_event_id}\`)`
        : "Matched (zero divergence)"
    }`,
    `- **Root Cause:** ${div.explanation}`,
    `- **Manifest SHA-256:** \`${capsule.integrity.manifest_hash}\``,
    `- **Open Live Executable Replay:** ${replayUrl}`,
  ];

  if (div.differing_fields.length > 0) {
    lines.push(
      "",
      "| Field | Expected (TapeOut) | Observed (App) |",
      "| :--- | :--- | :--- |",
      ...div.differing_fields.map(
        (d) =>
          `| \`${d.path}\` | \`${JSON.stringify(d.expected)}\` | \`${JSON.stringify(d.observed)}\` |`,
      ),
    );
  }

  if (failedAssertions.length > 0) {
    lines.push(
      "",
      "### Failed Assertions",
      ...failedAssertions.map(
        (a) => `- **\`${a.id}\`**: ${a.message || a.description}`,
      ),
    );
  }

  return lines.join("\n");
}
