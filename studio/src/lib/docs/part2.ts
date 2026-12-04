import type { DocPageData } from "./types";

export const DOC_PAGES_PART2: DocPageData[] = [
  // =========================================================================
  // SECTION F — X LAYER
  // =========================================================================
  {
    slug: "xlayer-registry",
    groupId: "xlayer",
    groupTitle: "F. X Layer",
    title: "DsrnRegistry Architecture, Contract Interface & Commitments",
    summary:
      "Solidity contract design, commitment calculation, duplicate-ID protection, parent-child versioning, and exact onchain data model.",
    status: "Available",
    version: "v1.0.0",
    sections: [
      {
        id: "registry-role",
        heading: "Role of X Layer (`DsrnRegistry.sol`)",
        blocks: [
          {
            type: "p",
            text: "`contracts/src/DsrnRegistry.sol` is a minimal, permissionless, immutable Solidity `0.8.24` registry deployed on X Layer mainnet (`Chain ID 196`). It stores only compact capsule commitments and metadata while keeping full application state and event traces offchain.",
          },
          {
            type: "callout",
            tone: "caution",
            title: "Provenance vs. Semantic Correctness",
            text: "An X Layer registry entry proves publication, publisher identity, timestamp/block provenance, and parent-child lineage. It is NOT proof that a replay is semantically correct—independent verifiers must check the offchain capsule SHA-256 hash and re-execute transitions against TapeOut.",
          },
        ],
      },
      {
        id: "contract-interface",
        heading: "Contract Interface & Data Model",
        blocks: [
          {
            type: "code",
            title: "contracts/src/DsrnRegistry.sol (Deployed Interface)",
            lang: "solidity",
            code: `function publishCapsule(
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
);

function hasCapsule(bytes32 capsuleId) external view returns (bool);
function capsuleCount() external view returns (uint256);
function capsuleIdAt(uint256 index) external view returns (bytes32);`,
          },
          {
            type: "ul",
            items: [
              "**Duplicate-ID Protection:** Reverts with `CapsuleAlreadyExists(capsuleId)` if `capsuleId` was already published.",
              "**Lineage Enforcement:** If `parentCapsuleId != bytes32(0)`, verifies parent exists (`ParentCapsuleNotFound`) and auto-increments `capsuleVersion = parent.capsuleVersion + 1`.",
              "**Input Guards:** Rejects zero `capsuleId`, zero `manifestHash`, zero `processor`, or zero `modelVersion`.",
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "xlayer-lifecycle",
    groupId: "xlayer",
    groupTitle: "F. X Layer",
    title: "Publication Flow, Read-Back Verification & Mainnet Deployment",
    summary:
      "Live X Layer mainnet addresses, wallet-gated transaction lifecycle, 5-point independent read-back verification, and RPC failure handling.",
    status: "Available",
    version: "v1.0.0",
    sections: [
      {
        id: "mainnet-deployment",
        heading: "Live X Layer Mainnet Deployment Info",
        blocks: [
          {
            type: "table",
            headers: ["Parameter", "Verified Live Mainnet Value"],
            rows: [
              ["Network / Chain ID", "X Layer Mainnet (`196`, native gas token `OKB`)"],
              ["RPC Transport", "`fallback([https://xlayer.drpc.org, https://rpc.xlayer.tech])`"],
              ["`DsrnRegistry` Address", "`0xbCfc88c7BcC4564C86e717CBC4297ba19652Fc20`"],
              ["Deployment Tx / Block", "`0x164933a5694eed30e62e16c02e294ade553af5a51f36faa7536eb93415d8c62f` (`#77602699`)"],
              ["Live Published Demo Capsule", "`dsrn-xlayer-demo-1796371789093` (Tx `0x6dd943f9…a5925c7`, Block `#77602759`)"],
              ["Demo Manifest SHA-256", "`0x9f788c7a2539ff90a33ac2d407327d4d5ce15e9e76009659974490fdabdc3a6f`"],
            ],
          },
        ],
      },
      {
        id: "readback-verification",
        heading: "Transaction Lifecycle & 5-Check Read-Back",
        blocks: [
          {
            type: "p",
            text: "Anchoring requires connecting an EIP-1193 wallet (OKX Wallet or MetaMask) on Chain ID `196` in `/verify`. Offchain inspection and TapeOut reads require no wallet. After mining, `verifyCapsuleAgainstRegistry()` verifies 5 independent checks: (1) `manifestHashMatches`, (2) `processorMatches`, (3) `circuitIdMatches`, (4) `modelVersionMatches`, and (5) `chainIdMatches`, in addition to offchain canonical SHA-256 validity.",
          },
          {
            type: "p",
            text: "**Failure Handling:** `rpc.xlayer.tech` enforces ~10-call batch limits and occasional transient DNS errors (`ENOTFOUND`). DSRN prioritizes `xlayer.drpc.org` in a viem `fallback` transport and surfaces explicit error banners rather than falling back to mocks.",
          },
        ],
      },
    ],
  },

  // =========================================================================
  // SECTION G — SECURITY & PRIVACY
  // =========================================================================
  {
    slug: "security-privacy",
    groupId: "security",
    groupTitle: "G. Security & Privacy",
    title: "Threat Model, Validation, Privacy & Vulnerability Reporting",
    summary:
      "How DSRN handles untrusted capsules, secrets, offchain privacy, replay isolation, wallet permissions, and security disclosures.",
    status: "Available",
    version: "v1.0.0",
    sections: [
      {
        id: "threat-model",
        heading: "Threat Model & Untrusted Input Handling",
        blocks: [
          {
            type: "ul",
            items: [
              "**Tampered Capsules:** Any single-character edit to an imported `.capsule.json` or shared `#capsule=` link fails canonical SHA-256 verification before replay.",
              "**False Exactness Claims:** Schema validation rejects `reproducibility.level = \"exact\"` whenever reconstructed fields or assumptions are present.",
              "**Code Execution Isolation:** Replay Capsules are strictly declarative JSON data—DSRN never runs `eval()`, `new Function()`, or arbitrary user JavaScript from a capsule file.",
              "**Bounded Inputs:** Custom register values clamp to `0..255` and deltas to `-255..255`, preventing unbounded circuit or memory exhaustion.",
            ],
          },
        ],
      },
      {
        id: "secrets-privacy",
        heading: "Secrets, Redaction & Onchain Privacy",
        blocks: [
          {
            type: "callout",
            tone: "warning",
            title: "Keep Secrets & PII Offchain (and Out of Capsules)",
            text: "Never place API keys, passwords, private keys, or personal user data inside Replay Capsules or `DsrnRegistry` transactions. `DsrnRegistry` stores only opaque 32-byte hashes and circuit IDs—never raw payloads.",
          },
          {
            type: "ul",
            items: [
              "**Local Storage & Stateless Links:** DSRN Studio has no central database; session capsules stay in browser `localStorage` and shared URLs encode payloads in `#capsule=` hash fragments (not transmitted to HTTP server logs).",
              "**Wallet Permissions:** Browser wallets sign only explicit user-triggered `publishCapsule` calls on X Layer (`196`). Users can disconnect at any time via the header, Settings, or Verify page.",
              "**Vulnerability Reporting:** Report security issues via GitHub Security Advisories on `OpeyemiMoses/DSRN` without disclosing unpatched exploits publicly.",
            ],
          },
        ],
      },
    ],
  },

  // =========================================================================
  // SECTION H — ENGINEERING
  // =========================================================================
  {
    slug: "engineering-guide",
    groupId: "engineering",
    groupTitle: "H. Engineering",
    title: "Repository Map, ADRs, Testing Strategy & Engineering Invariants",
    summary:
      "Public overview of DSRN's codebase layout, architecture decisions, test gates, and engineering invariants (see `docs/internal/` for maintainer runbooks).",
    status: "Available",
    version: "v1.0.0",
    sections: [
      {
        id: "repo-map",
        heading: "Repository Structure",
        blocks: [
          {
            type: "diagram",
            title: "Monorepo Layout (OpeyemiMoses/DSRN)",
            diagram: `dsrn/
├── contracts/src/DsrnRegistry.sol     Solidity 0.8.24 registry + 6 Foundry tests
├── src/core/                          replayEngine, comparison, assertions, genericAdapter
├── src/capsule/                       schema, canonical JSON v1, SHA-256, import/export
├── src/tapeout/                       X Layer constants, TAP-02 interpreter, RPC adapter
├── src/sdk/                           createCapsuleRecorder & compareEnvironments
├── src/cli/dsrn.ts                    verify / inspect / replay / regress CLI
├── studio/                            Next.js 15.5 Studio UI + 10 live API routes
├── tests/                             Gates 1–5 live Vitest test suites (19 tests)
└── docs/                              DSRN.md, DESIGN.md, spec/, internal/`,
          },
        ],
      },
      {
        id: "testing-invariants",
        heading: "Testing Strategy & Invariants",
        blocks: [
          {
            type: "ul",
            items: [
              "**5 Acceptance Gates (`npm run test:all`):** TypeScript check (`tsc --noEmit`), Foundry `DsrnRegistry` (6/6 incl. 256 fuzz runs), Gate 1 live X Layer TapeOut (8/8), Gate 2 replay core & universal adapter (5/5), Gate 3 capsule canonicalization & tamper checks (3/3), Gate 4 live-TapeOut + Anvil registry E2E (1/1), and Gate 5 SDK + assertions + CLI (2/2).",
              "**Zero-Mock Invariant:** Live X Layer tests execute real RPC calls; failures surface honestly instead of silently mocking.",
              "**Internal Engineering Docs:** Full ADRs (`docs/internal/ADRS.md`), Engineering Handbook (`docs/internal/ENGINEERING-HANDBOOK.md`), Operations Runbook (`docs/internal/OPERATIONS-RUNBOOK.md`), and QA Audit (`docs/internal/DOCS-QA-REPORT.md`) live cleanly separated inside `docs/internal/`.",
            ],
          },
        ],
      },
    ],
  },

  // =========================================================================
  // SECTION I — OPERATIONS
  // =========================================================================
  {
    slug: "operations-runbook",
    groupId: "operations",
    groupTitle: "I. Operations",
    title: "Deployment, Configuration, Monitoring & Incident Recovery",
    summary:
      "Operating DSRN Studio and `DsrnRegistry` in production—environment variables, liveness probes, backups, and rollback.",
    status: "Available",
    version: "v1.0.0",
    sections: [
      {
        id: "deployment-config",
        heading: "Deployment & Configuration",
        blocks: [
          {
            type: "table",
            headers: ["Variable", "Scope", "Value / Guidance"],
            rows: [
              ["`NEXT_PUBLIC_DSRN_REGISTRY_ADDRESS`", "Studio Web + API", "`0xbCfc88c7BcC4564C86e717CBC4297ba19652Fc20`"],
              ["`XLAYER_RPC_URL`", "Server / CLI (optional)", "Defaults to `xlayer.drpc.org` → `rpc.xlayer.tech` fallback"],
              ["`DEPLOYER_PRIVATE_KEY`", "CLI deploy scripts ONLY", "Never set in Vercel or web runtimes; keep in gitignored `.env.local`"],
            ],
          },
          {
            type: "code",
            title: "Production health check probe",
            lang: "bash",
            code: `# Verify live X Layer block + registry deployment
curl -s http://localhost:3142/api/status

# Verify live TapeOut CPU[41] #6 bit-for-bit parity (90 - 25 = 65)
curl -sX POST http://localhost:3142/api/tapeout/eval \\
  -H "Content-Type: application/json" \\
  -d '{"circuit":"adder8","a":90,"b":231,"cin":0}'`,
          },
        ],
      },
      {
        id: "recovery-rollback",
        heading: "Backups, Recovery & Rollback",
        blocks: [
          {
            type: "ul",
            items: [
              "**Offchain Backups:** Commit regression `.capsule.json` files and auto-generated `.test.ts` suites directly to your application's Git repository.",
              "**Studio Rollback:** Stateless Next.js app—roll back cleanly to any previous Git commit or Vercel deployment.",
              "**Contract Immutability:** `DsrnRegistry.sol` has no admin keys or upgrade proxies; to migrate to a v2 registry, deploy a new contract and point `NEXT_PUBLIC_DSRN_REGISTRY_ADDRESS` while legacy records remain queryable via `/registry`.",
            ],
          },
        ],
      },
    ],
  },

  // =========================================================================
  // SECTION J — SUPPORTING MATERIAL
  // =========================================================================
  {
    slug: "troubleshooting-faq",
    groupId: "support",
    groupTitle: "J. Supporting Material",
    title: "FAQ, Troubleshooting & Worked Examples",
    summary:
      "Common questions, exact error resolutions, and real end-to-end debugging examples.",
    status: "Available",
    version: "v1.0.0",
    sections: [
      {
        id: "faq",
        heading: "Frequently Asked Questions",
        blocks: [
          {
            type: "table",
            headers: ["Question", "Answer"],
            rows: [
              [
                "Do I need a crypto wallet to debug bugs with DSRN?",
                "No. Capturing capsules, running live TapeOut replays, sharing executable links, verifying SHA-256 hashes, and generating Vitest tests require zero wallet or gas. A wallet on X Layer (`196`) is only needed when anchoring a permanent commitment to `DsrnRegistry`.",
              ],
              [
                "Does DSRN upload my private logs to X Layer?",
                "Never. Full Replay Capsules stay offchain. Only the 32-byte SHA-256 hash, capsule ID hash, processor address, circuit ID, model version, and parent ID are stored onchain.",
              ],
              [
                "Does DSRN only work for multiplayer games?",
                "No. Use the blank Custom Scenario Builder, Paste App Log / JSON Trace, TypeScript SDK, or `POST /api/ingest` for any stateful app (billing, rate limiters, IoT, vaults, queues, or games).",
              ],
            ],
          },
        ],
      },
      {
        id: "troubleshooting",
        heading: "Troubleshooting Common Errors",
        blocks: [
          {
            type: "table",
            headers: ["Error", "Cause", "Resolution"],
            rows: [
              ["`has latch: use step`", "Called `eval()` on a stateful TapeOut circuit (e.g. `CPU[2] #10`)", "Use `step(circuitId, stateHex, inputsHex)` instead of `eval()`."],
              ["`Manifest hash mismatch`", "Capsule JSON was modified after sealing", "Re-export from original source or inspect diff in `/verify`."],
              ["`Cannot claim \"exact\" reproducibility...`", "Capsule declared `level: \"exact\"` while having reconstructed fields or assumptions", "Use `\"model-verified\"` or `\"cross-environment\"`."],
              ["`CapsuleAlreadyExists` on X Layer", "Attempted to re-publish an already-anchored `capsuleId`", "Generate a new `capsule_id` and pass the previous ID as `parent_capsule_id`."],
              ["`ENOTFOUND rpc.xlayer.tech`", "Transient DNS glitch on secondary RPC", "Ensure `https://xlayer.drpc.org` is primary or set `XLAYER_RPC_URL`."],
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "glossary-roadmap",
    groupId: "support",
    groupTitle: "J. Supporting Material",
    title: "Glossary, Changelog, Roadmap & Contribution Guidelines",
    summary:
      "Canonical definitions, release history, upcoming milestones, and how to contribute adapters or fixes to `OpeyemiMoses/DSRN`.",
    status: "Available",
    version: "v1.0.0",
    sections: [
      {
        id: "changelog",
        heading: "Changelog",
        blocks: [
          {
            type: "ul",
            items: [
              "**v1.0.0 (2026-12-04):** Live X Layer TapeOut adapter (`CPU[41] #6`, `#9`, `CPU[2] #10`), live mainnet `DsrnRegistry` (`0xbCfc88c7...Fc20`), Replay Capsule v1 canonical SHA-256 format, universal `GenericStateAdapter` & Assertions Engine, 5-line Capture SDK, Level-3 Cross-Env Regression, CLI (`npm run dsrn`), `POST /api/ingest`, stateless Executable Replay Links, Vitest generator, 3D Interactive Circuit Bench, and full multi-page Docs.",
            ],
          },
        ],
      },
      {
        id: "roadmap",
        heading: "Roadmap",
        blocks: [
          {
            type: "table",
            headers: ["Milestone", "Status", "Scope"],
            rows: [
              ["Core Protocol + Live TapeOut + X Layer Registry + Studio", "Available", "Shipped & verified on X Layer mainnet (`196`)"],
              ["Browser DOM / WebWorker Auto-Recorder", "Experimental", "Zero-config client event stream capture"],
              ["Native Python, Go, and Rust Capture SDKs", "Planned", "Typed wrappers over `POST /api/ingest` and local canonical hashing"],
              ["Multi-bit / 32-bit Custom TapeOut Circuit Library", "Planned", "Higher-width arithmetic and composite state-machine circuits"],
            ],
          },
        ],
      },
      {
        id: "contributing",
        heading: "Contribution Guidelines",
        blocks: [
          {
            type: "ul",
            items: [
              "Run `npm run test:all` and `(cd studio && npm run typecheck && npm run build)` before opening a PR.",
              "Never commit `.env.local`, private keys, or synthetic/mocked blockchain responses.",
              "Every new `ScenarioAdapter` must include deterministic Vitest coverage verifying `verifyAndReplayCapsule()` parity.",
            ],
          },
        ],
      },
    ],
  },
];
