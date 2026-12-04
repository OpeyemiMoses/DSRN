"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { TapeOutMark, XLayerMark } from "@/components/PartnerLogos";
import { TapeOutCircuitLab } from "@/components/TapeOutCircuitLab";
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CopyButton,
  Tabs,
} from "@/components/ui";

type DocSection =
  | "overview"
  | "capsule"
  | "tapeout"
  | "registry"
  | "sdk"
  | "reproducibility";

const SDK_REPLAY_SNIPPET = `import { createCapsuleRecorder, compareEnvironments } from "./src/sdk/index.js";

// 1. Capture ANY application domain with custom state assertions
const rec = createCapsuleRecorder({
  domain: "billing-engine",
  name: "Subscription credit ledger",
  initialState: { credits: 60, invoices: 0 },
  assertions: [
    { id: "reserve-floor", field: "credits", op: "gte", value: 25, description: "Credits >= 25" },
  ],
});

rec.record({
  event_id: "inv-1",
  type: "invoice.settled",
  mutations: [{ field: "credits", delta: -10 }],
  observed: { credits: 20 }, // actual buggy output from app logs
});

// 2. Evaluate live against X Layer TapeOut CPU[41] #6 & package Replay Capsule v1
const { capsule, replay } = await rec.finalize({ mode: "xlayer-live" });

// 3. Level-3 Cross-Environment Regression: Original vs Patched Build -> linked child capsule
const regression = await compareEnvironments({
  capsule,
  envALabel: "billing-v1.0 (buggy)",
  envBLabel: "billing-v1.1 (patched)",
});
console.log(regression.regressionFixed, regression.childCapsule.parent_capsule_id);`;

const CLI_SNIPPET = `# Verify Capsule v1 schema, SHA-256 hash & live X Layer DsrnRegistry proof
npm run dsrn -- verify  incident.capsule.json

# Inspect provenance (Observed / Reconstructed / Assumed), assertions & lineage
npm run dsrn -- inspect incident.capsule.json

# Re-replay deterministically against live X Layer TapeOut CPU[41] #6
npm run dsrn -- replay  incident.capsule.json --live

# CI Regression Gate: compare original vs candidate fix & emit linked child capsule
npm run dsrn -- regress incident.capsule.json --write-fix fix.capsule.json
npm run dsrn -- regress fix.capsule.json --expect-clean`;

const INGEST_API_SNIPPET = `# Send a state trace from ANY language (Python, Go, Rust, Node, Bash)
# Returns: canonical Replay Capsule v1 + clickable replayUrl + Markdown bug report
curl -sX POST http://localhost:3142/api/ingest \\
  -H "Content-Type: application/json" \\
  -d '{
    "domain": "checkout-api",
    "name": "Webhook double-debit",
    "initialState": { "balance": 90 },
    "events": [
      { "id": "tx-1", "type": "order.debited", "field": "balance", "delta": -25, "observed": { "balance": 40 } }
    ],
    "assertions": [
      { "id": "floor", "field": "balance", "op": "gte", "value": 50, "description": "Balance >= 50" }
    ]
  }'`;

const CAPSULE_SHAPE_SNIPPET = `{
  "format": "dsrn.replay-capsule",
  "version": "1.0.0",
  "capsule_id": "dsrn-demo-multiplayer-desync-v1",
  "parent_capsule_id": null,
  "scenario": { "type": "application-state", "domain": "game-state", "schema": "dsrn.game-state.v1" },
  "reference_model": {
    "kind": "tapeout-circuit",
    "chain_id": 196,
    "processor": "0xEAB9f1FBa310DBFD80Cd2090679C80f155257f88",
    "circuit_id": 6,
    "model_version": "1"
  },
  "reproducibility": {
    "level": "model-verified",
    "observed_fields": ["events[*].payload", "observed.clients.clientA", "observed.clients.clientB"],
    "reconstructed_fields": ["expected.authoritative", "expected.clients.clientA", "expected.clients.clientB"],
    "assumptions": ["Bounded 8-bit saturating arithmetic via TapeOut CPU[41] #6"]
  },
  "integrity": {
    "hash_algorithm": "sha256",
    "canonicalization": "dsrn-canonical-json-v1",
    "manifest_hash": "0x..."
  }
}`;

const REGISTRY_ABI_SNIPPET = `function publishCapsule(
    bytes32 capsuleId,
    bytes32 manifestHash,
    address processor,
    uint256 circuitId,
    uint32 modelVersion,
    bytes32 parentCapsuleId
) external;

function getCapsule(bytes32 capsuleId) external view returns (
    address publisher,
    bytes32 manifestHash,
    address processor,
    uint256 circuitId,
    uint32 modelVersion,
    bytes32 parentCapsuleId,
    uint256 publishedAt,
    uint256 blockNumber,
    uint32 capsuleVersion,
    uint256 tapeoutChainId
);`;

export default function DocsPage() {
  const [section, setSection] = useState<DocSection>("overview");

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[{ label: "Home", href: "/" }, { label: "Documentation" }]}
      />

      <div className="border-b border-[#2A2720] pb-6">
        <Badge tone="violet">Guide & Technical Reference</Badge>
        <h1 className="mt-2 text-2xl font-bold text-[#F5F1E8] sm:text-3xl">
          How DSRN Works
        </h1>
        <p className="mt-1 text-sm text-[#A5A195]">
          Product overview paired with the full technical specification,
          verified X Layer addresses, smart contract interface, and TypeScript
          SDK.
        </p>
      </div>

      {/* Horizontal Contextual Tabs — No Permanent Left Sidebar */}
      <Tabs<DocSection>
        className="mt-6"
        value={section}
        onChange={setSection}
        items={[
          { id: "overview", label: "Overview" },
          { id: "capsule", label: "Replay Capsule v1" },
          { id: "tapeout", label: "TapeOut on X Layer" },
          { id: "registry", label: "X Layer Registry" },
          { id: "sdk", label: "TypeScript SDK" },
          { id: "reproducibility", label: "Reproducibility" },
        ]}
      />

      <div className="mt-6 space-y-5">
        {section === "overview" && (
          <Card className="p-6 space-y-4">
            <h2 className="text-lg font-semibold text-[#F5F1E8]">
              Why DSRN Exists
            </h2>
            <p className="text-sm leading-7 text-[#C4C4D4]">
              <strong>
                A bug report should be something you can execute, not merely
                something you can read.
              </strong>{" "}
              Today, when two users see different results in an app or game,
              teams waste hours guessing from screenshots and logs. DSRN
              packages the exact starting point and sequence of events into a
              portable <strong>Replay Capsule</strong>, checks every step
              against a live <strong>TapeOut circuit</strong> on{" "}
              <strong>X Layer</strong>, highlights the exact step where things
              diverged, and saves a tamper-proof fingerprint onchain.
            </p>
            <div className="grid gap-3 pt-2 sm:grid-cols-3 text-xs">
              <div className="rounded-lg border border-[#2A2720] bg-[#0A0A09] p-3.5">
                <div className="font-semibold text-[#F5F1E8]">
                  Replay Engine, SDK &amp; CLI
                </div>
                <p className="mt-1 text-[#A5A195]">
                  Domain-neutral core (`src/core/`), universal Capture SDK
                  (`src/sdk/`), assertions, Level-3 cross-env regression CLI
                  (`src/cli/`), and reference demos.
                </p>
              </div>
              <div className="rounded-lg border border-[#2A2720] bg-[#0A0A09] p-3.5">
                <div className="font-semibold text-[#F5F1E8]">
                  TapeOut Reference Model
                </div>
                <p className="mt-1 text-[#A5A195]">
                  Live X Layer `CPU[41] #6` (72-gate pure-NAND 8-bit full adder)
                  verified bit-for-bit against TAP-02 local evaluation.
                </p>
              </div>
              <div className="rounded-lg border border-[#2A2720] bg-[#0A0A09] p-3.5">
                <div className="font-semibold text-[#F5F1E8]">
                  X Layer Provenance
                </div>
                <p className="mt-1 text-[#A5A195]">
                  `DsrnRegistry.sol` records capsule ID, SHA-256 manifest hash,
                  TapeOut reference, and parent lineage; payloads stay offchain.
                </p>
              </div>
            </div>
            <div className="pt-2">
              <Link href="/replay">
                <Button size="sm">
                  Try the Built-In Desync Scenario
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          </Card>
        )}

        {section === "capsule" && (
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-[#F5F1E8]">
                Replay Capsule v1 (`dsrn-canonical-json-v1`)
              </h2>
              <CopyButton value={CAPSULE_SHAPE_SNIPPET} label="Copy JSON" />
            </div>
            <p className="text-sm leading-6 text-[#A5A195]">
              Before hashing, `integrity.manifest_hash` is stripped and the
              remaining JSON object is recursively sorted by UTF-16 object keys
              with zero extraneous whitespace, NFC-normalized strings, and
              strict rejection of `NaN`/`Infinity`. The resulting SHA-256 digest
              is stored as a 32-byte lowercase hex string (`0x...`) compatible
              with Solidity `bytes32`.
            </p>
            <pre className="overflow-x-auto rounded-lg border border-[#2A2720] bg-[#0A0A09] p-4 font-mono text-xs text-[#D4D4E2]">
              {CAPSULE_SHAPE_SNIPPET}
            </pre>
            <p className="text-xs text-[#A5A195]">
              Privacy & storage rule: never place secrets, credentials, private
              user data, or raw application state on X Layer.
            </p>
          </Card>
        )}

        {section === "tapeout" && (
          <div className="space-y-6">
          <Card className="p-6 space-y-4">
            <h2 className="inline-flex items-center gap-2 text-lg font-semibold text-[#F5F1E8]">
              <TapeOutMark size={18} className="text-[#FFBD45]" />
              Verified X Layer TapeOut Deployment (Chain ID 196)
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs">
                <thead>
                  <tr className="border-b border-[#302D25] text-[#A5A195]">
                    <th className="pb-2 pr-4">Component</th>
                    <th className="pb-2">Verified X Layer Address / Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2A2720] text-[#D4D4E2]">
                  <tr>
                    <td className="py-2.5 pr-4">Processor Factory</td>
                    <td className="py-2.5">
                      0x1f09DAeFA827f02CBb40967cc91b259763760761
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4">Circuit Beacon</td>
                    <td className="py-2.5">
                      0xf70d1ed4f62CF3780157B0b421b7E2F45bD0991C
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4">Circuit Implementation</td>
                    <td className="py-2.5">
                      0x977f217887E085D298Cb3819cDAD5A0ee35F29B2
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4">Primary Reference Circuit</td>
                    <td className="py-2.5 text-[#FFBD45]">
                      CPU[41] 0xEAB9f1FBa310DBFD80Cd2090679C80f155257f88 · #6
                      (72 NAND, 8-bit adder with carry-in)
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4">Stateful REF + LATCH Check</td>
                    <td className="py-2.5">
                      CPU[2] 0xE0EF4FffD869cBD24b2F83E6d2d83109937E05ff · #10 →
                      CPU[80] #102 (step() verified)
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="rounded-lg border border-[#E9A23B]/30 bg-[#E9A23B]/[0.06] p-4 text-xs text-[#FDE68A]">
              <div className="font-semibold">
                Honest TapeOut Technical Constraints (DSRN.md §8)
              </div>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-[#D4D4E2]">
                <li>
                  TapeOut does not automatically capture arbitrary application
                  state or restore databases/third-party APIs.
                </li>
                <li>
                  TapeOut does not reproduce unrecorded clocks, randomness,
                  network timing, or thread concurrency.
                </li>
                <li>
                  TapeOut supplies deterministic reference evaluation for
                  explicitly modelled transition rules behind our tested TAP-02
                  adapter (`src/tapeout/`).
                </li>
              </ul>
            </div>
          </Card>
          <TapeOutCircuitLab />
            <Card className="p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-[#F5F1E8]">
                  Language-Agnostic HTTP Capture API (`POST /api/ingest`)
                </h2>
                <CopyButton value={INGEST_API_SNIPPET} label="Copy curl" />
              </div>
              <p className="text-sm leading-6 text-[#A5A195]">
                Call `POST /api/ingest` from Python, Go, Rust, Node, or any
                error handler with JSON or NDJSON logs. DSRN runs the trace live
                on X Layer TapeOut `CPU[41] #6` and returns a clickable
                `replayUrl` and ready-to-paste `markdownReport` for Slack,
                Sentry, or GitHub Issues.
              </p>
              <pre className="overflow-x-auto rounded-lg border border-[#2A2720] bg-[#0A0A09] p-4 font-mono text-xs text-[#D4D4E2]">
                {INGEST_API_SNIPPET}
              </pre>
            </Card>
          </div>
        )}

        {section === "registry" && (
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="inline-flex items-center gap-2 text-lg font-semibold text-[#F5F1E8]">
                <XLayerMark size={15} className="text-[#F5F1E8]" />
                DsrnRegistry.sol Interface
              </h2>
              <CopyButton value={REGISTRY_ABI_SNIPPET} label="Copy Solidity" />
            </div>
            <p className="text-sm leading-6 text-[#A5A195]">
              `contracts/src/DsrnRegistry.sol` enforces duplicate-ID protection,
              parent lineage existence checks, non-zero hash/processor/circuit
              guards, and append-only enumeration (`capsuleCount` /
              `capsuleIdAt`). Publishing proves commitment provenance only;
              independent verifiers check canonical payload integrity and
              TapeOut evaluation.
            </p>
            <pre className="overflow-x-auto rounded-lg border border-[#2A2720] bg-[#0A0A09] p-4 font-mono text-xs text-[#D4D4E2]">
              {REGISTRY_ABI_SNIPPET}
            </pre>
          </Card>
        )}

        {section === "sdk" && (
          <div className="space-y-5">
            <Card className="p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-[#F5F1E8]">
                  Universal Capture SDK &amp; Cross-Environment Comparison
                </h2>
                <CopyButton value={SDK_REPLAY_SNIPPET} label="Copy TS" />
              </div>
              <p className="text-sm leading-6 text-[#A5A195]">
                Drop `createCapsuleRecorder` into any TypeScript/Node.js service
                to record initial state, ordered events, observed outputs, and
                declarative assertions—or implement `ScenarioAdapter&lt;TState,
                TPayload&gt;` in `src/core/types.ts` for custom domains.
              </p>
              <pre className="overflow-x-auto rounded-lg border border-[#2A2720] bg-[#0A0A09] p-4 font-mono text-xs text-[#D4D4E2]">
                {SDK_REPLAY_SNIPPET}
              </pre>
            </Card>

            <Card className="p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-[#F5F1E8]">
                  Regression &amp; Verification CLI (`npm run dsrn`)
                </h2>
                <CopyButton value={CLI_SNIPPET} label="Copy CLI" />
              </div>
              <p className="text-sm leading-6 text-[#A5A195]">
                Turn any `.capsule.json` bug report into a reusable CI/CD
                regression gate with non-zero exit codes on hash tampering,
                unexpected divergence, or failed assertions.
              </p>
              <pre className="overflow-x-auto rounded-lg border border-[#2A2720] bg-[#0A0A09] p-4 font-mono text-xs text-[#D4D4E2]">
                {CLI_SNIPPET}
              </pre>
            </Card>
            <Card className="p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-[#F5F1E8]">
                  Language-Agnostic HTTP Capture API (`POST /api/ingest`)
                </h2>
                <CopyButton value={INGEST_API_SNIPPET} label="Copy curl" />
              </div>
              <p className="text-sm leading-6 text-[#A5A195]">
                Call `POST /api/ingest` from Python, Go, Rust, Node, or any
                error handler with JSON or NDJSON logs. DSRN runs the trace live
                on X Layer TapeOut `CPU[41] #6` and returns a clickable
                `replayUrl` and ready-to-paste `markdownReport` for Slack,
                Sentry, or GitHub Issues.
              </p>
              <pre className="overflow-x-auto rounded-lg border border-[#2A2720] bg-[#0A0A09] p-4 font-mono text-xs text-[#D4D4E2]">
                {INGEST_API_SNIPPET}
              </pre>
            </Card>
          </div>
        )}

        {section === "reproducibility" && (
          <Card className="p-6 space-y-4">
            <h2 className="text-lg font-semibold text-[#F5F1E8]">
              Reproducibility Levels & Provenance Rules
            </h2>
            <div className="grid gap-3 md:grid-cols-3 text-xs">
              <div className="rounded-lg border border-[#302D25] bg-[#0A0A09] p-4">
                <Badge tone="success">1. exact</Badge>
                <p className="mt-2 text-[#A5A195]">
                  Only permitted when every required state, input, dependency,
                  and environmental condition is directly observed with zero
                  reconstructed fields or assumptions. Schema validation rejects
                  false `"exact"` claims.
                </p>
              </div>
              <div className="rounded-lg border border-[#E9A23B]/35 bg-[#E9A23B]/[0.05] p-4">
                <Badge tone="reconstructed">2. model-verified (MVP)</Badge>
                <p className="mt-2 text-[#D4D4E2]">
                  Observed transitions are compared against the declared X Layer
                  TapeOut reference circuit while clearly listing reconstructed
                  fields and environmental assumptions.
                </p>
              </div>
              <div className="rounded-lg border border-[#F2A900]/35 bg-[#F2A900]/[0.06] p-4">
                <Badge tone="violet">3. cross-environment (Implemented)</Badge>
                <p className="mt-2 text-[#D4D4E2]">
                  Replays the same Replay Capsule across two builds (e.g.
                  original recorded build vs. candidate fix) via `POST
                  /api/compare` or `dsrn regress`, and emits a linked child
                  capsule (`parent_capsule_id`).
                </p>
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
