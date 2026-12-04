import type { DocPageData } from "./types";

export const DOC_PAGES_PART1: DocPageData[] = [
  // =========================================================================
  // SECTION A — PRODUCT
  // =========================================================================
  {
    slug: "overview",
    groupId: "product",
    groupTitle: "A. Product",
    title: "Introduction, Vision & Problem Statement",
    summary:
      "What DSRN is, why static bug reports fail engineering teams, and how Replay Capsules turn software incidents into executable artifacts.",
    status: "Available",
    version: "v1.0.0",
    sections: [
      {
        id: "what-is-dsrn",
        heading: "What is DSRN?",
        blocks: [
          {
            type: "p",
            text: "Deterministic State Replay Network (DSRN) is universal developer infrastructure for reproducible software behavior. It captures complex application-state scenarios as portable, canonicalized Replay Capsules (v1) that teams can replay, compare against deterministic TapeOut reference circuits on X Layer, verify cryptographically, and reuse as permanent regression cases.",
          },
          {
            type: "callout",
            tone: "info",
            title: "Core Product Principle",
            text: "A bug report should be something you can execute, not merely something you can read. DSRN is domain-independent: billing ledgers, API token buckets, IoT thermal controllers, protocol vaults, distributed workers, and multiplayer simulations all run on the same replay core.",
          },
        ],
      },
      {
        id: "problem-statement",
        heading: "The Problem Statement",
        blocks: [
          {
            type: "p",
            text: "Modern production failures are rarely reproduced from screenshots or partial logs. Teams routinely lose hours debating what state existed before a failure, which event triggered the drift, and whether a patch actually resolved the root cause.",
          },
          {
            type: "ul",
            items: [
              "Static bug tickets omit the starting state snapshot and exact event ordering.",
              "Two nodes, clients, or teams often disagree on what the authoritative state should have been.",
              "Plain JSON logs can be edited after the fact with no tamper-evident fingerprint or timestamped provenance.",
              "Once patched, ad-hoc repro scripts are thrown away instead of becoming permanent CI regression guards.",
            ],
          },
        ],
      },
      {
        id: "core-workflow",
        heading: "Product Workflow",
        blocks: [
          {
            type: "diagram",
            title: "Six-Stage DSRN Lifecycle",
            diagram: `  [1. Capture]  -->  [2. Package]  -->  [3. Replay]  -->  [4. Compare]  -->  [5. Verify]  -->  [6. Reuse]
  SDK / Log /        Canonical JSON     App Runtime +     First Divergent    SHA-256 + X Layer  Share Link /
  POST /api/ingest   + SHA-256 Hash     TapeOut CPU[41]   Event & Invariants DsrnRegistry       CI Regression`,
          },
          {
            type: "p",
            text: "Private application state and full event traces always stay offchain inside portable .capsule.json files or stateless compressed URL fragments. Only compact SHA-256 commitments, circuit references, and parent-child lineage are published to X Layer when a developer signs a transaction.",
          },
        ],
      },
    ],
  },
  {
    slug: "architecture",
    groupId: "product",
    groupTitle: "A. Product",
    title: "Architecture Overview, Core Concepts & Terminology",
    summary:
      "End-to-end system topology connecting the Capture SDK, Replay Engine, TapeOut TAP-02 Adapter, X Layer DsrnRegistry, and DSRN Studio.",
    status: "Available",
    version: "v1.0.0",
    sections: [
      {
        id: "system-topology",
        heading: "System Architecture Diagram",
        blocks: [
          {
            type: "diagram",
            title: "DSRN End-to-End Component Architecture",
            diagram: `┌──────────────────────────────┐     ┌────────────────────────────────┐
│   Any Stateful Application   │     │      DSRN Studio (Next.js)     │
│  TS SDK / POST /api/ingest / │────▶│  Builder · Log Paste · Replay  │
│  Raw JSON or NDJSON Logs     │     │  3D Circuit · Verify · Share   │
└──────────────────────────────┘     └───────────────┬────────────────┘
                                                     │
                   ┌─────────────────────────────────▼─────────────────────────────────┐
                   │             Domain-Neutral Core (src/core & src/capsule)           │
                   │  ScenarioAdapter · ReplayEngine · ComparisonEngine · Assertions    │
                   │  Canonical JSON v1 · SHA-256 Digest · Level-3 Cross-Env Compare    │
                   └──────────────────┬────────────────────────────────┬────────────────┘
                                      │                                │
                ┌─────────────────────▼───────────────┐  ┌─────────────▼────────────────────┐
                │   TapeOut Adapter (src/tapeout/)    │  │  X Layer Registry (src/registry) │
                │  Live eth_call eval()/step() on 196 │  │  DsrnRegistry.sol (0xbCfc…Fc20)  │
                │  + Local TAP-02 Bit-for-Bit Parity  │  │  Wallet-Signed Commitments (196) │
                └─────────────────────────────────────┘  └──────────────────────────────────┘`,
          },
        ],
      },
      {
        id: "core-concepts",
        heading: "Core Concepts & Terminology",
        blocks: [
          {
            type: "table",
            headers: ["Term", "Definition"],
            rows: [
              [
                "Replay Capsule v1",
                "Versioned, canonicalized JSON artifact (`dsrn.replay-capsule` v1.0.0) bundling initial state, ordered events, assertions, expected/observed states, TapeOut reference, provenance, and SHA-256 digest.",
              ],
              [
                "ScenarioAdapter",
                "Domain-neutral TypeScript interface (`src/core/types.ts`) decoupling the Replay Engine from any specific application schema.",
              ],
              [
                "Reference Model",
                "A declared TapeOut logic circuit on X Layer mainnet (`S(t+1) = F(S(t), E(t))`) supplying neutral deterministic transitions.",
              ],
              [
                "First Divergence",
                "The earliest event sequence number where observed state differs from expected TapeOut state or fails a declared state assertion.",
              ],
              [
                "Commitment",
                "Compact onchain record stored in `DsrnRegistry.sol`: `(capsuleIdBytes32, manifestHash, processor, circuitId, modelVersion, parentCapsuleId)`.",
              ],
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "feature-availability",
    groupId: "product",
    groupTitle: "A. Product",
    title: "Feature Availability & Compatibility Matrix",
    summary:
      "Verified status of every DSRN component—explicitly separating Available, Experimental, Planned, and Unavailable capabilities.",
    status: "Available",
    version: "v1.0.0",
    sections: [
      {
        id: "availability-matrix",
        heading: "Feature Status Matrix",
        blocks: [
          {
            type: "table",
            headers: ["Component / Feature", "Status", "Source / Verification"],
            rows: [
              ["TapeOut X Layer Adapter (`CPU[41] #6`, `#9`, `CPU[2] #10`)", "Available", "`src/tapeout/` · Gate 1 (8/8 live)"],
              ["Domain-Neutral Replay Engine & Diff Comparison", "Available", "`src/core/` · Gate 2 (5/5 live)"],
              ["Universal Custom State Adapter (`dsrn.custom-state.v1`)", "Available", "`src/core/genericAdapter.ts`"],
              ["Declarative State Assertions Engine", "Available", "`src/core/assertions.ts`"],
              ["Replay Capsule v1 Canonicalization & SHA-256 Verifier", "Available", "`src/capsule/` · Gate 3 (3/3)"],
              ["5-Line TypeScript Capture SDK & Level-3 Cross-Env Compare", "Available", "`src/sdk/index.ts` · Gate 5 (2/2)"],
              ["CLI (`npm run dsrn -- verify / inspect / replay / regress`)", "Available", "`src/cli/dsrn.ts` · Gate 5"],
              ["Language-Agnostic HTTP Ingestion (`POST /api/ingest`)", "Available", "`studio/src/app/api/ingest/route.ts`"],
              ["Live X Layer `DsrnRegistry` (`0xbCfc88c7...Fc20`)", "Available", "Mainnet Block `#77602699` · Foundry 6/6"],
              ["Stateless Share Links, GitHub Markdown & Vitest Export", "Available", "`studio/src/lib/share.ts`"],
              ["Browser DOM / WebWorker Auto-Recorder", "Experimental", "Manual log paste & HTTP ingest available today"],
              ["Native Python / Go / Rust SDK Packages", "Planned", "Use `POST /api/ingest` from any language today"],
              ["MCP Server Integration", "Unavailable", "Not implemented; intentionally omitted per `DSRN.md` §10"],
            ],
          },
        ],
      },
      {
        id: "compatibility-matrix",
        heading: "Runtime & Network Compatibility",
        blocks: [
          {
            type: "table",
            headers: ["Layer", "Supported Target", "Notes"],
            rows: [
              ["Node.js Runtime", "Node 20.18+ (ESM)", "Tested on Node v20.18.0 with TypeScript 5.7"],
              ["Web Studio", "Next.js 15.5 + React 19 + Tailwind 3.4", "Modern Chromium, Safari, Firefox"],
              ["Blockchain Network", "X Layer Mainnet (`Chain ID 196`)", "RPC fallback: `xlayer.drpc.org` → `rpc.xlayer.tech`"],
              ["Browser Wallets", "EIP-1193 (OKX Wallet, MetaMask)", "Only required for onchain `publishCapsule` writes"],
              ["Smart Contract Toolchain", "Solidity `0.8.24` / Foundry `1.8.7`", "0 compiler warnings, 256 fuzz runs"],
            ],
          },
        ],
      },
    ],
  },

  // =========================================================================
  // SECTION B — REPLAY CAPSULE PROTOCOL
  // =========================================================================
  {
    slug: "capsule-spec",
    groupId: "protocol",
    groupTitle: "B. Replay Capsule Protocol",
    title: "Capsule Specification, Manifest Schema & State Representation",
    summary:
      "Formal specification for `dsrn.replay-capsule` v1.0.0 including state checkpoints, schemas, and artifacts.",
    status: "Available",
    version: "v1.0.0",
    sections: [
      {
        id: "manifest-schema",
        heading: "Manifest Schema (`dsrn.replay-capsule` v1.0.0)",
        blocks: [
          {
            type: "code",
            title: "Replay Capsule v1 JSON Structure",
            lang: "json",
            code: `{
  "format": "dsrn.replay-capsule",
  "version": "1.0.0",
  "capsule_id": "e2c59e4b-bbac-482c-ae7f-a69e54de55e5",
  "parent_capsule_id": null,
  "created_at": "2026-12-04T12:05:22.104Z",
  "scenario": {
    "type": "application-state",
    "domain": "checkout-service",
    "schema": "dsrn.custom-state.v1",
    "name": "Webhook retry double-debit",
    "assertion_rules": [
      { "id": "min-balance", "field": "balance", "op": "gte", "value": 50, "description": "Balance >= 50" }
    ]
  },
  "initial_state": { "values": { "balance": 90 } },
  "events": [
    {
      "sequence": 1,
      "event_id": "tx-1",
      "type": "order.debited",
      "payload": { "mutations": [{ "field": "balance", "delta": -25 }], "fault": "none", "observed_values": { "balance": 40 } },
      "provenance": "observed"
    }
  ],
  "environment": { "adapter": "dsrn-universal-adapter", "adapter_version": "0.1.0", "runtime": "node", "runtime_version": "v20.18.0" },
  "assertions": [{ "id": "min-balance", "description": "Balance >= 50", "passed": false, "path": "values.balance" }],
  "expected": { "values": { "balance": 65 } },
  "observed": { "values": { "balance": 40 } },
  "divergence_summary": {
    "has_divergence": true,
    "first_divergent_sequence": 1,
    "first_divergent_event_id": "tx-1",
    "first_divergent_event_type": "order.debited",
    "explanation": "First divergence at event #1 (tx-1)...",
    "differing_fields": [{ "path": "values.balance", "expected": 65, "observed": 40 }]
  },
  "reference_model": {
    "kind": "tapeout-circuit",
    "chain_id": 196,
    "processor": "0xEAB9f1FBa310DBFD80Cd2090679C80f155257f88",
    "circuit_id": 6,
    "model_version": "1",
    "block_number": "77616892"
  },
  "reproducibility": {
    "level": "model-verified",
    "observed_fields": ["initial_state.values", "events[*].payload", "observed.values"],
    "reconstructed_fields": ["expected.values"],
    "assumptions": ["Bounded 8-bit unsigned saturating arithmetic (0..255) via TapeOut CPU[41] #6"]
  },
  "integrity": {
    "hash_algorithm": "sha256",
    "canonicalization": "dsrn-canonical-json-v1",
    "manifest_hash": "0x..."
  }
}`,
          },
        ],
      },
      {
        id: "state-checkpoints",
        heading: "State Representation & Checkpoints",
        blocks: [
          {
            type: "p",
            text: "`initial_state` acts as the deterministic checkpoint at `t = 0`. In `dsrn.custom-state.v1`, state is represented as `values: Record<string, number>` where every register is clamped to an 8-bit unsigned integer (`0..255`) so every transition maps directly to TapeOut `CPU[41] #6`. Built-in reference adapters (`dsrn.ledger-checkout.v1` and `dsrn.game-state.v1`) store multi-replica state views alongside an authoritative state object.",
          },
          {
            type: "p",
            text: "Full per-event intermediate snapshots and TapeOut hex traces are produced dynamically during replay rather than bloated into onchain storage, keeping `.capsule.json` files compact and fast to share.",
          },
        ],
      },
    ],
  },
  {
    slug: "events-assertions",
    groupId: "protocol",
    groupTitle: "B. Replay Capsule Protocol",
    title: "Events, Ordering, Assertions & Evidence Classifications",
    summary:
      "Monotonic sequence validation, declarative state invariants, environment metadata, and strict Observed / Reconstructed / Assumed provenance.",
    status: "Available",
    version: "v1.0.0",
    sections: [
      {
        id: "event-ordering",
        heading: "Events, Ordering & Dependencies",
        blocks: [
          {
            type: "p",
            text: "`validateEventSequence()` in `src/core/replayEngine.ts` enforces strict total ordering before any circuit call executes:",
          },
          {
            type: "ul",
            items: [
              "`events[i].sequence` MUST equal `i + 1` (strictly monotonic starting at 1).",
              "Every `event_id` MUST be non-empty and unique within the capsule.",
              "Every `payload` MUST be a JSON object with no `NaN`, `Infinity`, or circular references.",
              "External dependencies (databases, third-party HTTP APIs, wall clocks) are NOT implicitly captured; any reliance on external boundaries must be listed explicitly in `reproducibility.assumptions`.",
            ],
          },
        ],
      },
      {
        id: "assertions-engine",
        heading: "Declarative State Assertions",
        blocks: [
          {
            type: "p",
            text: "The Assertions Engine (`src/core/assertions.ts`) evaluates user-defined invariants after every event using operators `gte`, `lte`, `gt`, `lt`, `eq`, and `neq` on any field name or nested dot-path (e.g. `balance`, `values.tokens`, `nodes.nodeB.balance`). Assertion rules are stored in `scenario.assertion_rules` so any independent re-replay evaluates the exact same invariants.",
          },
        ],
      },
      {
        id: "evidence-classifications",
        heading: "Evidence Classifications (Observed / Reconstructed / Assumed)",
        blocks: [
          {
            type: "table",
            headers: ["Classification", "Meaning", "Schema Enforcement"],
            rows: [
              ["Observed", "Directly captured from the application/runtime", "Listed in `reproducibility.observed_fields`"],
              ["Reconstructed", "Calculated deterministically from recorded inputs + reference model", "Listed in `reproducibility.reconstructed_fields`"],
              ["Assumed", "Supplied as an explicit environmental assumption or boundary", "Listed in `reproducibility.assumptions`"],
            ],
          },
          {
            type: "callout",
            tone: "caution",
            title: "Strict Exact-Replay Guardrail",
            text: "`validateCapsuleSchema()` rejects any capsule that claims `reproducibility.level = \"exact\"` while `reconstructed_fields` or `assumptions` is non-empty. Never label a partial reconstruction as an exact replay.",
          },
        ],
      },
    ],
  },
  {
    slug: "canonicalization-integrity",
    groupId: "protocol",
    groupTitle: "B. Replay Capsule Protocol",
    title: "Canonicalization, Hashing, Import/Export & Versioning",
    summary:
      "How `dsrn-canonical-json-v1` guarantees identical SHA-256 digests across languages, plus tamper detection and schema evolution.",
    status: "Available",
    version: "v1.0.0",
    sections: [
      {
        id: "canonical-json",
        heading: "Canonicalization (`dsrn-canonical-json-v1`)",
        blocks: [
          {
            type: "p",
            text: "Pretty-printed JSON is never hashed directly. `canonicalizeJson()` (`src/capsule/canonical.ts`) produces one unique byte stream regardless of key insertion order or whitespace:",
          },
          {
            type: "ul",
            items: [
              "Strip `integrity.manifest_hash` while retaining `integrity.hash_algorithm` and `integrity.canonicalization`.",
              "Sort object keys lexicographically (`Object.keys(v).sort()`), omit `undefined` properties, preserve array order, and emit zero insignificant whitespace.",
              "Compute SHA-256 over UTF-8 bytes and encode as `0x` + 64 lowercase hex characters.",
            ],
          },
          {
            type: "callout",
            tone: "warning",
            title: "What a Manifest Hash Proves (and Does Not Prove)",
            text: "A matching SHA-256 hash proves file integrity only—that no bit of the manifest changed after sealing. A capsule hash is NOT proof of semantic correctness.",
          },
        ],
      },
      {
        id: "import-export",
        heading: "Import, Export & Stateless Share Links",
        blocks: [
          {
            type: "p",
            text: "Capsules export via `exportCapsuleToJson()` / `exportCapsuleToFile()` (refusing to export invalid capsules) and import via `importCapsuleFromJson()` / `importCapsuleFromFile()` (re-validating schema and recomputing SHA-256 before acceptance). DSRN Studio also supports stateless team sharing via `/replay#capsule=z.<base64url(deflate-raw(json))>`, which automatically verifies SHA-256 and re-replays live on open.",
          },
        ],
      },
    ],
  },

  // =========================================================================
  // SECTION C — REPLAY & COMPARISON
  // =========================================================================
  {
    slug: "replay-engine",
    groupId: "replay",
    groupTitle: "C. Replay & Comparison",
    title: "Replay Engine, Lifecycle & Nondeterminism",
    summary:
      "How `runReplay()` executes ordered events step-by-step against both the application adapter and TapeOut reference circuit.",
    status: "Available",
    version: "v1.0.0",
    sections: [
      {
        id: "replay-lifecycle",
        heading: "Replay Execution Lifecycle",
        blocks: [
          {
            type: "diagram",
            title: "Per-Event Replay Loop (src/core/replayEngine.ts)",
            diagram: `InitialState S(0)
   │
   ▼  For each event E(t) in sequence 1..N:
   ├──▶ adapter.applyReference(expected, E(t), TapeOutCtx) ──▶ X Layer eth_call + Local TAP-02 Parity
   ├──▶ adapter.applyObserved(observed, E(t))              ──▶ Recorded / Observed App Transition
   ├──▶ diffStates(expected, observed)                     ──▶ Sorted Field-Level Diffs
   ├──▶ adapter.evaluateAssertions(expected, observed)     ──▶ Invariant Pass / Fail
   └──▶ Record ReplayStepSnapshot[t] (latch firstDivergentSnapshot on earliest failure)`,
          },
        ],
      },
      {
        id: "execution-modes",
        heading: "Execution Modes & Environment Compatibility",
        blocks: [
          {
            type: "table",
            headers: ["Mode", "Behavior", "Use Case"],
            rows: [
              [
                "`xlayer-live` (default)",
                "Executes every state transition via live `eth_call` on X Layer mainnet `CPU[41] #6` AND cross-checks against local TAP-02 bit-for-bit. Throws immediately on any mismatch.",
                "Authoritative verification, Studio captures, audit proofs",
              ],
              [
                "`local-tap02`",
                "Evaluates the exact circuit netlist previously fetched from X Layer using the local TAP-02 interpreter (`src/tapeout/tap02.ts`).",
                "High-speed offline CI regression sweeps after Gate 1 parity proof",
              ],
            ],
          },
          {
            type: "p",
            text: "Nondeterministic inputs (wall-clock timestamps, `Math.random()`, thread scheduling, unrecorded network jitter) cannot be reconstructed automatically. Any nondeterministic input that affected an incident must be explicitly recorded inside event payloads or declared under `reproducibility.assumptions`.",
          },
        ],
      },
    ],
  },
  {
    slug: "comparison-divergence",
    groupId: "replay",
    groupTitle: "C. Replay & Comparison",
    title: "Comparison Rules, First-Divergence, Reproducibility Levels & Regression",
    summary:
      "Deterministic recursive diffing, isolating the exact breaking step, Level 1–3 reproducibility rules, and Before-vs-After Fix regression testing.",
    status: "Available",
    version: "v1.0.0",
    sections: [
      {
        id: "comparison-rules",
        heading: "Comparison Rules & First-Divergence Detection",
        blocks: [
          {
            type: "p",
            text: "`diffStates()` (`src/core/comparison.ts`) traverses normalized expected and observed JSON trees in deterministic sorted lexicographical key order using `Object.is` leaf equality. A step is marked `diverged = true` if `diffs.length > 0` OR any assertion fails (`!a.passed`). The engine latches the **earliest** divergent snapshot as `firstDivergentSequence` so root causes are never buried under cascading downstream drift.",
          },
        ],
      },
      {
        id: "reproducibility-levels",
        heading: "Three Reproducibility Levels",
        blocks: [
          {
            type: "table",
            headers: ["Level", "Meaning", "Current Enforcement"],
            rows: [
              [
                "`exact`",
                "All required state, inputs, dependencies, and environmental conditions were directly captured and replayed.",
                "Rejected by schema validator if any `reconstructed_fields` or `assumptions` exist.",
              ],
              [
                "`model-verified`",
                "Observed transitions are compared against the declared TapeOut circuit model under explicit assumptions.",
                "Default classification for single-run TapeOut replays.",
              ],
              [
                "`cross-environment`",
                "Compatible builds/environments execute the exact same Replay Capsule and compare outputs.",
                "Produced by `compareEnvironments()`, `POST /api/compare`, and `dsrn regress` with `parent_capsule_id` lineage.",
              ],
            ],
          },
        ],
      },
      {
        id: "regression-testing",
        heading: "Reuse & Cross-Environment Regression Testing",
        blocks: [
          {
            type: "p",
            text: "Developers turn any captured bug into a reusable regression case in three ways: (1) run Before-vs-After Fix inside Replay Studio (`POST /api/compare`) to generate a linked child capsule (`parent_capsule_id`), (2) click **Copy Regression Test (.test.ts)** to paste a self-contained Vitest test into their repo, or (3) run `npm run dsrn -- regress <capsule.json>` in CI.",
          },
        ],
      },
    ],
  },

  // =========================================================================
  // SECTION D — DEVELOPER INTEGRATION
  // =========================================================================
  {
    slug: "quickstart",
    groupId: "integration",
    groupTitle: "D. Developer Integration",
    title: "Installation & Quickstart",
    summary:
      "Install DSRN locally, run the full live X Layer test suite, and capture + verify your first executable Replay Capsule in under 3 minutes.",
    status: "Available",
    version: "v1.0.0",
    sections: [
      {
        id: "install",
        heading: "1. Clone & Install",
        blocks: [
          {
            type: "code",
            title: "Install root workspace and DSRN Studio (Node 20.18+)",
            lang: "bash",
            code: `git clone https://github.com/OpeyemiMoses/DSRN.git
cd DSRN
npm install
(cd studio && npm install)`,
          },
        ],
      },
      {
        id: "verify-live",
        heading: "2. Run Verified Tests Against Live X Layer",
        blocks: [
          {
            type: "code",
            title: "Run TypeScript, Foundry contracts, and Gates 1–5 live on X Layer",
            lang: "bash",
            code: `# TypeScript + Foundry 6/6 + Vitest Gates 1–5 (19/19 tests)
npm run test:all

# Start DSRN Studio locally
cd studio && npm run build && npx next start -p 3142`,
          },
        ],
      },
      {
        id: "first-capsule",
        heading: "3. Capture Your First Executable Bug Report",
        blocks: [
          {
            type: "ul",
            items: [
              "Open http://localhost:3142/capsules/new to define custom fields, ordered events, observed outputs, and assertions from scratch—or switch to the Paste App Log / JSON Trace tab.",
              "Execute live on X Layer TapeOut CPU[41] #6 and inspect the Forensic Summary Strip in Replay Studio.",
              "Click Copy Executable Replay Link, Copy GitHub / Linear Report, or Copy Regression Test (.test.ts).",
              "Optionally connect OKX Wallet or MetaMask on Chain ID 196 in /verify to anchor the commitment on X Layer DsrnRegistry.",
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "sdk-reference",
    groupId: "integration",
    groupTitle: "D. Developer Integration",
    title: "TypeScript SDK Reference",
    summary:
      "Tested API reference for `createCapsuleRecorder`, `compareEnvironments`, `resolveAdapterForCapsule`, `runReplay`, and capsule integrity utilities.",
    status: "Available",
    version: "v1.0.0",
    sections: [
      {
        id: "capture-sdk",
        heading: "5-Line Capture SDK (`src/sdk/index.ts`)",
        blocks: [
          {
            type: "code",
            title: "Tested TypeScript Capture & Level-3 Cross-Environment Comparison",
            lang: "ts",
            code: `import { createCapsuleRecorder, compareEnvironments } from "./src/sdk/index.js";

const recorder = createCapsuleRecorder({
  domain: "billing-engine",
  name: "Subscription credit ledger",
  initialState: { credits: 60, invoices: 0 },
  assertions: [
    { id: "reserve-floor", field: "credits", op: "gte", value: 25, description: "Credits >= 25" },
  ],
});

recorder
  .record({
    event_id: "inv-1",
    type: "invoice.settled",
    mutations: [{ field: "credits", delta: -20 }, { field: "invoices", delta: 1 }],
  })
  .record({
    event_id: "inv-2",
    type: "invoice.settled",
    mutations: [{ field: "credits", delta: -10 }],
    observed: { credits: 20 }, // actual buggy runtime state
  });

// Runs live against X Layer TapeOut CPU[41] #6 and cross-checks local TAP-02 bit-for-bit
const { capsule, replay, capsuleIdBytes32 } = await recorder.finalize({ mode: "xlayer-live" });

// Level-3 Cross-Environment Regression: Original vs Patched Candidate
const comparison = await compareEnvironments({
  capsule,
  envALabel: "billing-v1.0 (buggy)",
  envBLabel: "billing-v1.1 (patched)",
});
console.log(comparison.regressionFixed, comparison.childCapsule.parent_capsule_id);`,
          },
        ],
      },
      {
        id: "exported-functions",
        heading: "Core Exported Functions",
        blocks: [
          {
            type: "table",
            headers: ["Module", "Export", "Purpose"],
            rows: [
              ["`src/sdk/index.ts`", "`createCapsuleRecorder(config)`", "Fluent builder to record state steps & finalize into Capsule v1"],
              ["`src/sdk/index.ts`", "`compareEnvironments(params)`", "Level-3 cross-env regression returning linked child capsule"],
              ["`src/sdk/index.ts`", "`resolveAdapterForCapsule(capsule)`", "Selects matching adapter & restores `assertion_rules`"],
              ["`src/core/replayEngine.ts`", "`runReplay(adapter, init, events, opts)`", "Executes deterministic replay loop against TapeOut"],
              ["`src/capsule/capsule.ts`", "`verifyCapsule(input)`", "Validates schema, strict reproducibility rules & SHA-256 hash"],
              ["`src/capsule/capsule.ts`", "`verifyAndReplayCapsule(capsule, adapter)`", "Checks integrity AND re-replays deterministically"],
              ["`src/registry/client.ts`", "`DsrnRegistryClient`", "Reads, publishes, and verifies commitments on X Layer 196"],
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "http-api",
    groupId: "integration",
    groupTitle: "D. Developer Integration",
    title: "HTTP API & Language-Agnostic POST /api/ingest",
    summary:
      "Complete reference for all 10 live DSRN Studio HTTP endpoints including `POST /api/ingest` for Python, Go, Rust, Node, and `curl`.",
    status: "Available",
    version: "v1.0.0",
    sections: [
      {
        id: "ingest-endpoint",
        heading: "Language-Agnostic Capture (`POST /api/ingest`)",
        blocks: [
          {
            type: "p",
            text: "Any backend or script in any language can POST JSON or NDJSON logs to `/api/ingest`. DSRN parses the trace, executes transitions live on X Layer TapeOut `CPU[41] #6`, and returns the canonical capsule, divergence report, a compressed clickable `replayUrl`, and a GitHub/Linear `markdownReport`.",
          },
          {
            type: "code",
            title: "Verified live curl example (also works from Python requests / Go net/http)",
            lang: "bash",
            code: `curl -sX POST http://localhost:3142/api/ingest \\
  -H "Content-Type: application/json" \\
  -d '{
    "domain": "checkout-service",
    "name": "Webhook retry double-debit",
    "initialState": { "balance": 90 },
    "events": [
      { "id": "tx-1", "type": "order.debited", "field": "balance", "delta": -25, "observed": { "balance": 40 } }
    ],
    "assertions": [
      { "id": "min-balance", "field": "balance", "op": "gte", "value": 50, "description": "Balance >= 50" }
    ]
  }'`,
          },
        ],
      },
      {
        id: "all-endpoints",
        heading: "Complete Studio HTTP API Surface",
        blocks: [
          {
            type: "table",
            headers: ["Method & Path", "Purpose", "Errors / Status"],
            rows: [
              ["`GET /api/status`", "Live X Layer block, TapeOut factory/CPU count, and deployed `DsrnRegistry` status", "`200` / `500` on RPC failure"],
              ["`POST /api/ingest`", "Ingest raw JSON/NDJSON trace from any language → Capsule v1 + `replayUrl` + `markdownReport`", "`200` / `400` on invalid trace"],
              ["`POST /api/replay`", "Run custom (`dsrn.custom-state.v1`), game, or ledger scenario against TapeOut", "`200` / `400` / `500`"],
              ["`POST /api/compare`", "Level-3 cross-environment comparison (Original vs Candidate Fix) → linked child capsule", "`200` / `400` / `500`"],
              ["`POST /api/capsule/verify`", "Validate Capsule v1 schema and recompute canonical SHA-256 hash", "`200` / `400`"],
              ["`POST /api/capsule/re-replay`", "Independently re-replay any supported Capsule v1 on X Layer TapeOut", "`200` / `400` / `500`"],
              ["`POST /api/tapeout/eval`", "Execute direct `eval()` / `step()` on X Layer `CPU[41] #6`, `#9`, or `CPU[2] #10`", "`200` / `400` / `500`"],
              ["`GET /api/registry/list`", "Enumerate published commitments from X Layer `DsrnRegistry`", "`200` / `400` / `500`"],
              ["`POST /api/registry/verify`", "Verify offchain Capsule v1 against onchain X Layer `DsrnRegistry` record (5 checks)", "`200` / `400` / `500`"],
              ["`GET /api/demo-capsule`", "Fetch the live mainnet-published demo capsule fixture (`block #77602759`)", "`200` / `404`"],
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "cli-ci",
    groupId: "integration",
    groupTitle: "D. Developer Integration",
    title: "CLI Reference & CI/CD Integration",
    summary:
      "Run `npm run dsrn` locally or inside GitHub Actions with deterministic exit codes (`0` pass, `1` fail).",
    status: "Available",
    version: "v1.0.0",
    sections: [
      {
        id: "cli-commands",
        heading: "DSRN CLI Commands (`src/cli/dsrn.ts`)",
        blocks: [
          {
            type: "code",
            title: "Tested CLI subcommands",
            lang: "bash",
            code: `# 1. Validate schema, recompute SHA-256, and check X Layer DsrnRegistry
npm run dsrn -- verify fixtures/demo-capsule-v1.json

# 2. Print provenance (Observed / Reconstructed / Assumed), assertions & parent lineage
npm run dsrn -- inspect fixtures/demo-capsule-v1.json

# 3. Independently re-replay against live X Layer TapeOut CPU[41] #6 (or --local)
npm run dsrn -- replay fixtures/demo-capsule-v1.json --live

# 4. Run Level-3 cross-env regression & write linked child fix capsule
npm run dsrn -- regress incident.capsule.json --write-fix fix.capsule.json

# 5. CI gate: assert zero divergence and zero assertion failures (exits 1 if regressed)
npm run dsrn -- regress fix.capsule.json --expect-clean --local`,
          },
        ],
      },
      {
        id: "ci-workflow",
        heading: "GitHub Actions CI Integration",
        blocks: [
          {
            type: "code",
            title: ".github/workflows/dsrn-regression.yml",
            lang: "yaml",
            code: `name: DSRN Regression Gate
on: [pull_request]
jobs:
  replay-regressions:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: "20" }
      - run: npm ci
      - run: npm run dsrn -- verify fixtures/demo-capsule-v1.json
      - run: npm run test:gate5`,
          },
        ],
      },
    ],
  },
  {
    slug: "adapters",
    groupId: "integration",
    groupTitle: "D. Developer Integration",
    title: "Adapter Development, Reference Models & MCP Status",
    summary:
      "How to build a custom `ScenarioAdapter`, map domain state to TapeOut circuits, and current status of MCP integration.",
    status: "Available",
    version: "v1.0.0",
    sections: [
      {
        id: "adapter-contract",
        heading: "Implementing `ScenarioAdapter<TState, TPayload>`",
        blocks: [
          {
            type: "p",
            text: "Most teams can immediately use `GenericStateAdapter` (`dsrn.custom-state.v1`) via `createCapsuleRecorder` or `POST /api/ingest`. For complex multi-entity domains, implement `ScenarioAdapter` (`src/core/types.ts`):",
          },
          {
            type: "ul",
            items: [
              "`cloneState(state)` — deep copy with zero shared references.",
              "`applyObserved(state, event)` — applies the application's actual recorded behavior.",
              "`applyReference(state, event, ctx)` — evaluates deterministic transitions via `ctx.evaluateAdder8(...)` (backed by X Layer TapeOut `CPU[41] #6`).",
              "`evaluateAssertions(expected, observed, event)` — returns sorted `AssertionResult[]`.",
              "`explainDivergence(snapshot)` — human-readable root-cause explanation.",
              "`describeProvenance()` — explicit `observed_fields`, `reconstructed_fields`, `assumptions`, and `allConditionsCapturedForExactReplay`.",
            ],
          },
        ],
      },
      {
        id: "mcp-status",
        heading: "MCP Integration Status",
        blocks: [
          {
            type: "callout",
            tone: "info",
            title: "Status: Unavailable / Planned",
            text: "An MCP server is NOT implemented in DSRN v1.0.0 (intentionally omitted per DSRN.md §10 to keep the runtime lean). AI agents and external tools can integrate today using the CLI (`npm run dsrn`) or HTTP `POST /api/ingest`.",
          },
        ],
      },
    ],
  },

  // =========================================================================
  // SECTION E — TAPEOUT
  // =========================================================================
  {
    slug: "tapeout-architecture",
    groupId: "tapeout",
    groupTitle: "E. TapeOut",
    title: "TapeOut Integration Architecture, Circuit Model & TAP-02 Encoding",
    summary:
      "Verified X Layer TapeOut contracts, pure-NAND netlist evaluation (`S(t+1) = F(S(t), E(t))`), and LSB-first TAP-02 bit packing.",
    status: "Available",
    version: "v1.0.0",
    sections: [
      {
        id: "xlayer-tapeout-contracts",
        heading: "Verified X Layer TapeOut Deployment (Chain ID 196)",
        blocks: [
          {
            type: "table",
            headers: ["Contract / Parameter", "Verified Mainnet Value"],
            rows: [
              ["Processor Factory", "`0x1f09DAeFA827f02CBb40967cc91b259763760761` (`481` CPUs, `isSealed = false`)"],
              ["Factory Implementation", "`0x336e9F0F4c3fEe7C8c803377e4DEA00293f4ae2a`"],
              ["Circuit Beacon", "`0xf70d1ed4f62CF3780157B0b421b7E2F45bD0991C`"],
              ["Circuit Implementation", "`0x977f217887E085D298Cb3819cDAD5A0ee35F29B2`"],
              ["Primary Reference Circuit", "`CPU[41]` (`0xEAB9f1FBa310DBFD80Cd2090679C80f155257f88`) Circuit `#6` (72 NAND, 17 in, 9 out)"],
              ["Secondary Combinational Circuit", "`CPU[41]` Circuit `#9` (137 NAND, 4-bit ALU: AND/OR/XOR/ADD)"],
              ["Stateful Reference Circuit", "`CPU[2]` (`0xE0EF4FffD869cBD24b2F83E6d2d83109937E05ff`) Circuit `#10` (2 LATCH + REF)"],
              ["TapeOut Fee", "`0.0013 OKB` (`1300000000000000` wei)"],
            ],
          },
        ],
      },
      {
        id: "tap02-encoding",
        heading: "TAP-02 Input / Output Bit Packing",
        blocks: [
          {
            type: "p",
            text: "All bit packing is encapsulated in `src/tapeout/tap02.ts` and `src/models/boundedCounterTransition.ts`. Inputs and outputs are packed LSB-first into bytes (`byte[i >> 3] |= (bit << (i & 7))`). For `CPU[41] #6` (8-bit full adder with carry-in), 17 input bits pack into 3 bytes: `bits[0..7] = A`, `bits[8..15] = B` (or two's-complement `256 - |delta|` for subtraction), `bit[16] = Cin`. Outputs unpack 9 bits into 2 bytes: `bits[0..7] = sum8`, `bit[8] = carryOut`.",
          },
        ],
      },
    ],
  },
  {
    slug: "tapeout-evaluation",
    groupId: "tapeout",
    groupTitle: "E. TapeOut",
    title: "Stateless vs Stateful Evaluation, Test Vectors & Technical Limitations",
    summary:
      "Live `eval()` vs `step()` semantics, verified mainnet test vectors, interactive Circuit Lab, and explicit TapeOut boundaries.",
    status: "Available",
    version: "v1.0.0",
    sections: [
      {
        id: "stateless-vs-stateful",
        heading: "Stateless (`eval`) vs Stateful (`step`) Semantics",
        blocks: [
          {
            type: "ul",
            items: [
              "**Stateless circuits (`nState === 0`):** Evaluated via `processor.eval(circuitId, inputsHex)` (`CPU[41] #6` and `#9`).",
              "**Stateful circuits (`nState > 0` or `LATCH` via `REF`):** Calling `eval()` reverts with `has latch: use step`. Must be evaluated via `processor.step(circuitId, stateHex, inputsHex)` (`CPU[2] #10`), which returns `(nextStateHex, outputsHex)`.",
              "**Live Parity Guard:** In `xlayer-live` mode, DSRN verifies every onchain hex output equals the local TAP-02 evaluator bit-for-bit before accepting a transition.",
            ],
          },
        ],
      },
      {
        id: "test-vectors",
        heading: "Verified X Layer Mainnet Test Vectors (`fixtures/gate1-xlayer-proof.json`)",
        blocks: [
          {
            type: "table",
            headers: ["Circuit", "Inputs", "Onchain Output Hex", "Local TAP-02", "Decoded Result"],
            rows: [
              ["`CPU[41] #6` (8-bit Adder)", "`a=90, b=231 (-25), cin=0` (`0x5ae700`)", "`0x4101`", "`0x4101` (Match)", "`sum8=65, cout=1`"],
              ["`CPU[41] #6` (8-bit Adder)", "`a=200, b=100, cin=0` (`0xc86400`)", "`0x2c01`", "`0x2c01` (Match)", "`sum8=44, cout=1 (overflow)`"],
              ["`CPU[41] #9` (4-bit ALU)", "`op=ADD, a=9, b=6`", "Bit-for-bit match", "Bit-for-bit match", "`15` (`0b1111`)"],
              ["`CPU[2] #10` (`LATCH+REF`)", "`step(0x00, 0x01)`", "Bit-for-bit match", "Bit-for-bit match", "`eval()` reverts as expected"],
            ],
          },
        ],
      },
      {
        id: "tapeout-limitations",
        heading: "Mandatory Technical Limitations",
        blocks: [
          {
            type: "callout",
            tone: "caution",
            title: "What TapeOut Does NOT Do",
            text: "TapeOut is NOT an automatic runtime for arbitrary applications. A TapeOut evaluation does NOT capture arbitrary app state, restore databases, reproduce unrecorded clocks/randomness/concurrency, or prove equivalence of arbitrary programs from finite test vectors. TapeOut provides deterministic reference evaluation strictly for explicitly modelled transition rules.",
          },
        ],
      },
      {
        id: "interactive-lab",
        heading: "Live Interactive X Layer Circuit Lab",
        blocks: [{ type: "live-circuit-lab" }],
      },
    ],
  },
];
