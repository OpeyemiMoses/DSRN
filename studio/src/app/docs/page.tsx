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

const SDK_REPLAY_SNIPPET = `import { runReplay } from "./src/core/index.js";
import { createBuiltinMultiplayerDesyncScenario } from "./src/demos/multiplayerGame.js";
import { buildCapsuleFromReplay, verifyCapsule } from "./src/capsule/index.js";

const { adapter, initialState, events } = createBuiltinMultiplayerDesyncScenario();

// Runs live against X Layer TapeOut CPU[41] #6 and cross-checks local TAP-02 bit-for-bit
const replay = await runReplay(adapter, initialState, events, {
  mode: "xlayer-live",
});

console.log(replay.divergence.firstDivergentEventId); // "event-4"

const capsule = buildCapsuleFromReplay(replay);
console.log(verifyCapsule(capsule).valid); // true`;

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

      <div className="border-b border-[#1E1E2D] pb-6">
        <Badge tone="violet">Guide & Technical Reference</Badge>
        <h1 className="mt-2 text-2xl font-bold text-[#F4F4F8] sm:text-3xl">
          How DSRN Works
        </h1>
        <p className="mt-1 text-sm text-[#A1A1B5]">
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
            <h2 className="text-lg font-semibold text-[#F4F4F8]">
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
              <div className="rounded-lg border border-[#1E1E2D] bg-[#0B0B0F] p-3.5">
                <div className="font-semibold text-[#F4F4F8]">
                  Replay Engine & Adapters
                </div>
                <p className="mt-1 text-[#8E8EA3]">
                  Domain-neutral TypeScript engine (`src/core/`) with
                  `dsrn-game-adapter` as the first demonstration.
                </p>
              </div>
              <div className="rounded-lg border border-[#1E1E2D] bg-[#0B0B0F] p-3.5">
                <div className="font-semibold text-[#F4F4F8]">
                  TapeOut Reference Model
                </div>
                <p className="mt-1 text-[#8E8EA3]">
                  Live X Layer `CPU[41] #6` (72-gate pure-NAND 8-bit full adder)
                  verified bit-for-bit against TAP-02 local evaluation.
                </p>
              </div>
              <div className="rounded-lg border border-[#1E1E2D] bg-[#0B0B0F] p-3.5">
                <div className="font-semibold text-[#F4F4F8]">
                  X Layer Provenance
                </div>
                <p className="mt-1 text-[#8E8EA3]">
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
              <h2 className="text-lg font-semibold text-[#F4F4F8]">
                Replay Capsule v1 (`dsrn-canonical-json-v1`)
              </h2>
              <CopyButton value={CAPSULE_SHAPE_SNIPPET} label="Copy JSON" />
            </div>
            <p className="text-sm leading-6 text-[#A1A1B5]">
              Before hashing, `integrity.manifest_hash` is stripped and the
              remaining JSON object is recursively sorted by UTF-16 object keys
              with zero extraneous whitespace, NFC-normalized strings, and
              strict rejection of `NaN`/`Infinity`. The resulting SHA-256 digest
              is stored as a 32-byte lowercase hex string (`0x...`) compatible
              with Solidity `bytes32`.
            </p>
            <pre className="overflow-x-auto rounded-lg border border-[#1E1E2D] bg-[#0B0B0F] p-4 font-mono text-xs text-[#D4D4E2]">
              {CAPSULE_SHAPE_SNIPPET}
            </pre>
            <p className="text-xs text-[#8E8EA3]">
              Privacy & storage rule: never place secrets, credentials, private
              user data, or raw application state on X Layer.
            </p>
          </Card>
        )}

        {section === "tapeout" && (
          <div className="space-y-6">
          <Card className="p-6 space-y-4">
            <h2 className="inline-flex items-center gap-2 text-lg font-semibold text-[#F4F4F8]">
              <TapeOutMark size={18} className="text-[#C4B5FD]" />
              Verified X Layer TapeOut Deployment (Chain ID 196)
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs">
                <thead>
                  <tr className="border-b border-[#232334] text-[#8E8EA3]">
                    <th className="pb-2 pr-4">Component</th>
                    <th className="pb-2">Verified X Layer Address / Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1D1D2C] text-[#D4D4E2]">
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
                    <td className="py-2.5 text-[#C4B5FD]">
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

            <div className="rounded-lg border border-[#F59E0B]/30 bg-[#F59E0B]/[0.06] p-4 text-xs text-[#FDE68A]">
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
          </div>
        )}

        {section === "registry" && (
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="inline-flex items-center gap-2 text-lg font-semibold text-[#F4F4F8]">
                <XLayerMark size={15} className="text-[#F4F4F8]" />
                DsrnRegistry.sol Interface
              </h2>
              <CopyButton value={REGISTRY_ABI_SNIPPET} label="Copy Solidity" />
            </div>
            <p className="text-sm leading-6 text-[#A1A1B5]">
              `contracts/src/DsrnRegistry.sol` enforces duplicate-ID protection,
              parent lineage existence checks, non-zero hash/processor/circuit
              guards, and append-only enumeration (`capsuleCount` /
              `capsuleIdAt`). Publishing proves commitment provenance only;
              independent verifiers check canonical payload integrity and
              TapeOut evaluation.
            </p>
            <pre className="overflow-x-auto rounded-lg border border-[#1E1E2D] bg-[#0B0B0F] p-4 font-mono text-xs text-[#D4D4E2]">
              {REGISTRY_ABI_SNIPPET}
            </pre>
          </Card>
        )}

        {section === "sdk" && (
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-[#F4F4F8]">
                TypeScript Replay & Capsule SDK
              </h2>
              <CopyButton value={SDK_REPLAY_SNIPPET} label="Copy TS" />
            </div>
            <p className="text-sm leading-6 text-[#A1A1B5]">
              Implemented in TypeScript (Node.js 20+) using `viem` and `vitest`.
              Implement `ScenarioAdapter&lt;TState, TPayload&gt;` in
              `src/core/types.ts` to onboard any deterministic domain beyond the
              multiplayer demo.
            </p>
            <pre className="overflow-x-auto rounded-lg border border-[#1E1E2D] bg-[#0B0B0F] p-4 font-mono text-xs text-[#D4D4E2]">
              {SDK_REPLAY_SNIPPET}
            </pre>
          </Card>
        )}

        {section === "reproducibility" && (
          <Card className="p-6 space-y-4">
            <h2 className="text-lg font-semibold text-[#F4F4F8]">
              Reproducibility Levels & Provenance Rules
            </h2>
            <div className="grid gap-3 md:grid-cols-3 text-xs">
              <div className="rounded-lg border border-[#232334] bg-[#0B0B0F] p-4">
                <Badge tone="success">1. exact</Badge>
                <p className="mt-2 text-[#A1A1B5]">
                  Only permitted when every required state, input, dependency,
                  and environmental condition is directly observed with zero
                  reconstructed fields or assumptions. Schema validation rejects
                  false `"exact"` claims.
                </p>
              </div>
              <div className="rounded-lg border border-[#F59E0B]/35 bg-[#F59E0B]/[0.05] p-4">
                <Badge tone="reconstructed">2. model-verified (MVP)</Badge>
                <p className="mt-2 text-[#D4D4E2]">
                  Observed transitions are compared against the declared X Layer
                  TapeOut reference circuit while clearly listing reconstructed
                  fields and environmental assumptions.
                </p>
              </div>
              <div className="rounded-lg border border-[#232334] bg-[#0B0B0F] p-4">
                <Badge tone="violet">3. cross-environment</Badge>
                <p className="mt-2 text-[#A1A1B5]">
                  Compatible implementations execute the same Replay Capsule and
                  compare normalized outputs for parity.
                </p>
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
