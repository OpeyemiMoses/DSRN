<p align="center">
  <img src="studio/src/app/icon.svg" alt="DSRN Logo" width="64" height="64" />
</p>

<h1 align="center">DSRN — Deterministic State Replay Network</h1>

<p align="center">
  <strong>A bug report should be something you can execute, not merely something you can read.</strong>
</p>

<p align="center">
  <a href="https://dsrn.vercel.app"><img src="https://img.shields.io/badge/Live%20App-dsrn.vercel.app-F2A900?style=flat-square" alt="Live App" /></a>
  <a href="https://github.com/OpeyemiMoses/DSRN"><img src="https://img.shields.io/badge/Network-X%20Layer%20Mainnet%20(196)-12120F?style=flat-square" alt="X Layer Mainnet 196" /></a>
  <a href="https://www.oklink.com/xlayer/tx/0xedfbe31ed0fffde7ab58c89e278aa71e16d287380dea67b631ddac989f5bf9fe"><img src="https://img.shields.io/badge/TapeOut%20Circuit-CPU%5B41%5D%20%2316%20(32--bit%20288%20NAND)-25B47A?style=flat-square" alt="DSRN TapeOut Circuit #16" /></a>
  <a href="https://www.oklink.com/xlayer/address/0x7E452B675A9BF990E838019A58C0f553F3826ff6"><img src="https://img.shields.io/badge/DsrnRegistry%20v2-0x7E45...6ff6-FFBD45?style=flat-square" alt="DsrnRegistry v2" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-A5A195?style=flat-square" alt="MIT License" /></a>
</p>

**DSRN (Deterministic State Replay Network)** is universal developer infrastructure for reproducible software behavior built on **TapeOut** and **X Layer Mainnet (`Chain ID 196`)**. It captures application-state incidents from any language or backend into canonical, SHA-256-sealed **Replay Capsules (`dsrn.replay-capsule` v1.0.0)**, evaluates transitions against **DSRN's own taped-out 32-bit TapeOut hardware circuit (`CPU[41] #16`, 288 NAND gates)**, pinpoints the exact first divergent event and broken invariant, enables interactive What-If time-travel patching, and anchors **onchain TapeOut-verified divergence and fix-lineage proofs** inside `DsrnRegistry` v2 on X Layer.

- **Category:** Developer Infrastructure / Verifiable Debugging / TapeOut Circuits & X Layer Tooling
- **Development Status:** Live Production Beta on Vercel + X Layer Mainnet (`196`)
- **Live Application URL:** https://dsrn.vercel.app
- **Live Documentation Portal:** https://dsrn.vercel.app/docs
- **Repository:** https://github.com/OpeyemiMoses/DSRN
- **Ecosystem:** [X Layer Build X Series (TapeOut Accelerate)](https://web3.okx.com/xlayer/build-x-series) · [TAP-02 Spec](https://github.com/TapeOutProtocol/TAPs/blob/main/TAPs/TAP-02.md) · [TAP-10 Spec](https://github.com/TapeOutProtocol/TAPs/blob/main/TAPs/TAP-10.md)

---

## 2. Judges Guide

### Project Summary
- **What DSRN does:** Converts stateful application bugs (billing double-debits, webhook retries, rate-limiter drift, multiplayer desync, IoT safety breaches) into portable, executable Replay Capsules that any engineer or CI pipeline can re-execute deterministically against real TapeOut circuits on X Layer.
- **Problem it solves:** Engineering teams waste hours debugging from static screenshots and partial log snippets. Even worse, across organizational boundaries (bug bounties, vendor SLA disputes, security audits), there is no trustless way to prove that a specific sequence of inputs caused a deterministic transition rule to diverge — or that a candidate fix eliminated the drift.
- **Core innovation:**
  1. **Custom Taped-Out 32-bit Hardware Circuit (`CPU[41] #16`):** DSRN authored, compiled, and taped out its own 288-gate 32-bit Ripple-Carry State Transition Circuit (`4 × REF(CPU[41] #6)`) live on X Layer Mainnet, upgrading TapeOut state transitions from toy `0..255` counters to real 32-bit production integers (`0..2,147,483,647`, e.g., dollar-cent balances up to `$21.47M`).
  2. **Onchain TapeOut-Verifying Smart Contract (`DsrnRegistry` v2):** Unlike passive hash registries, `DsrnRegistry.publishVerifiedCapsule()` verifies `ITapeOutFactory.isCPU(processor)` and **calls `ITapeOutProcessor.eval()` / `.step()` directly inside Solidity on X Layer** — reverting if a caller spoofs TapeOut output or falsely claims divergence — and records an immutable `OnChainTapeOutProof` with parent→child fix lineage.
  3. **Zero-Friction Developer Workflow:** Language-agnostic `POST /api/ingest`, 5-line TypeScript Capture SDK + `withDsrnCapture()` middleware, stateless compressed `/replay#capsule=...` share links, interactive What-If Time-Travel Debugger, 1-click Vitest regression test export, and CI Regression CLI (`npm run dsrn`).
- **Why it matters:** Serves both Web2 backend/game/fintech teams and Web3 protocol/bounty teams with genuine TapeOut hardware execution and non-optional onchain verification.

### Live Demo
- **Public Application URL:** https://dsrn.vercel.app
- **Studio Workbench:** https://dsrn.vercel.app/studio
- **Live X Layer Proof Registry:** https://dsrn.vercel.app/registry
- **Documentation Portal:** https://dsrn.vercel.app/docs
- **Demo Video URL:** Pending recording (scheduled prior to December 7, 2026 submission deadline).
- **Access Instructions:** No login, database, or wallet is required to run live X Layer TapeOut replays, inspect circuits, test What-If debugging, or verify capsules. An injected EVM wallet (X Layer `196`) is only required if publishing a new onchain transaction.

### How to Evaluate (3-Minute Judge Walkthrough)
1. **Trigger & Auto-Capture a Real 32-bit Bug (`/studio`):** Open **DSRN Studio** → **Live App Bug-Capture Sandbox**. With **Build v1.0 · Race Bug ON**, click **Charge Checkout (−$350)** to corrupt the `$1,499.00` (`149,900¢`) wallet balance and breach the `$800.00` reserve invariant. Click **Capture & Verify Executable Bug Report** to call live `POST /api/ingest` against DSRN's 32-bit circuit `CPU[41] #16` on X Layer.
2. **Pinpoint Divergence & Patch With What-If Time-Travel (`/replay`):** Click **Open in Replay Studio**. Inspect the highlighted first divergent event (`expected ≠ observed`) and failed assertion. Switch to the **What-If Time-Travel** tab, click **Patch Faults**, run live on X Layer, watch divergent steps & failed assertions flip to `0`, and save a linked child fix capsule (`parent_capsule_id`).
3. **Inspect All 4 Live X Layer TapeOut Circuits (`/studio` → Multi-Circuit TapeOut Lab or `/docs/tapeout-evaluation`):**
   - **DSRN `#16` (32-bit Adder, 288 NAND):** Run `149,900 − 35,000` (`$1,499 − $350`) live on X Layer and verify bit-for-bit parity with local TAP-02.
   - **`CPU[41] #6` (8-bit Adder, 72 NAND)** & **`CPU[41] #9` (4-bit ALU, 137 NAND):** Toggle bit wires & opcodes live.
   - **`CPU[2] #10` (Stateful `LATCH + REF` → `CPU[80] #102`):** Clock sequential beats via `step()` and click **Prove `eval()` Reverts** to confirm onchain `has latch: use step`.
4. **Verify Onchain TapeOut Proofs & Parent→Child Lineage (`/registry`):** Open **X Layer Proof Registry** (`0x7E452B675A9BF990E838019A58C0f553F3826ff6`), see the live **Onchain TapeOut Verified** + **Divergence Proven Onchain** badges, and toggle **Lineage** view to inspect the live Incident → Fix parent-child chain verified on X Layer.
5. **Share & Re-Verify Statically:** Click **Copy Executable Link** in `/replay`, open it in a fresh incognito tab to confirm automatic SHA-256 check + live re-replay, or run `npm run dsrn -- verify` / `regress` via CLI.

### Key Features to Test
- Custom 32-bit DSRN TapeOut Circuit (`CPU[41] #16`) evaluation and bit-for-bit local TAP-02 verification
- Onchain TapeOut-verifying `DsrnRegistry` v2 (`publishVerifiedCapsule` + `getVerificationProof`)
- Interactive What-If Time-Travel Debugger & linked child fix capsule minting (`/replay`)
- Live App Bug-Capture Sandbox wired to language-agnostic `POST /api/ingest` (`/studio`)
- Visual Session & Onchain Lineage Trees (`/capsules`, `/registry`)
- 3D Isometric TapeOut Circuit Bench (`/` → `#interactive-circuit`)
- 10-Track, 22-Page Searchable Documentation Portal (`/docs`)

### Technology and Ecosystem Integration
- **TapeOut Protocol on X Layer (`196`):** Direct TAP-02 netlist decoding/encoding (`src/tapeout/tap02.ts`), REF closure loading (`src/tapeout/adapter.ts`), 4 verified live circuits including DSRN's own taped-out `CPU[41] #16`.
- **X Layer Smart Contracts (`Solidity 0.8.24` / Foundry):** `DsrnRegistry` v2 directly invokes `ITapeOutFactory.isCPU()` and `ITapeOutProcessor.eval()` / `.step()` onchain.
- **TypeScript Core, SDK, Middleware & CLI:** `viem`, `Vitest`, `tsx`, Next.js 15 App Router, React 19, Tailwind CSS 3.4.

### Onchain Verification (X Layer Mainnet — Chain ID `196`)

All deployments and transactions below are **real, live X Layer Mainnet records** (zero mocked data):

| Artifact | Address / ID | Block | Transaction / Explorer |
| :--- | :--- | :--- | :--- |
| **TapeOut ProcessorFactory (Official)** | `0x1f09DAeFA827f02CBb40967cc91b259763760761` | Live | [OKLink](https://www.oklink.com/xlayer/address/0x1f09DAeFA827f02CBb40967cc91b259763760761) |
| **TapeOut CircuitBeacon (Official)** | `0xf70d1ed4f62CF3780157B0b421b7E2F45bD0991C` | Live | [OKLink](https://www.oklink.com/xlayer/address/0xf70d1ed4f62CF3780157B0b421b7E2F45bD0991C) |
| **DSRN Custom 32-bit Circuit NFT** | `CPU[41]` `0xEAB9f1FBa310DBFD80Cd2090679C80f155257f88` · **`#16`** | `#77621218` | [`0xedfbe31e...5bf9fe`](https://www.oklink.com/xlayer/tx/0xedfbe31ed0fffde7ab58c89e278aa71e16d287380dea67b631ddac989f5bf9fe) |
| **DsrnRegistry v2 (Onchain Verifier)** | `0x7E452B675A9BF990E838019A58C0f553F3826ff6` | `#77621484` | [`0xed6f3083...52b271`](https://www.oklink.com/xlayer/tx/0xed6f30835002533025cea1ac8f64c4c503af068de3a348517997c6ebff52b271) |
| **Live Onchain Divergence Proof (Tx 1)** | `CPU[41] #16` called in Solidity (`verified=true, div=true`) | `#77621572` | [`0x89565d6b...83a537`](https://www.oklink.com/xlayer/tx/0x89565d6bfd46d044063776ec9243167b930d06b0b5fbcad36063f8146183a537) |
| **Live Onchain Linked Fix Proof (Tx 2)** | Child of Tx 1 (`verified=true, div=false, v2`) | `#77621577` | [`0xf370b3c8...bc3ec7`](https://www.oklink.com/xlayer/tx/0xf370b3c882340be9091c7ba9634ca15cf9d6efd1791664674f7a046249bc3ec7) |
| **DsrnRegistry v1 (Legacy)** | `0xbCfc88c7BcC4564C86e717CBC4297ba19652Fc20` | `#77602699` | [`0x164933a5...c62f`](https://www.oklink.com/xlayer/tx/0x164933a5694eed30e62e16c02e294ade553af5a51f36faa7536eb93415d8c62f) |

**Independent Read-Only Verification Command (requires `cast` or any X Layer RPC):**
```bash
# 1. Verify DSRN's taped-out 32-bit circuit #16 info (nIn=65, nOut=36, nState=0, gateCount=288)
cast call 0xEAB9f1FBa310DBFD80Cd2090679C80f155257f88 "circuitInfo(uint256)(uint32,uint32,uint32,uint32)" 16 --rpc-url https://xlayer.drpc.org

# 2. Verify DsrnRegistry v2 version, factory binding, and published proof count (= 2)
cast call 0x7E452B675A9BF990E838019A58C0f553F3826ff6 "REGISTRY_VERSION()(string)" --rpc-url https://xlayer.drpc.org
cast call 0x7E452B675A9BF990E838019A58C0f553F3826ff6 "capsuleCount()(uint256)" --rpc-url https://xlayer.drpc.org
```

### Testing Evidence
- **Foundry Contract Suite (`contracts/`):** **6/6 passing** (including 256-run fuzzing, onchain `eval()`/`step()` verification, and revert guards against spoofed outputs, fake divergence claims, and unregistered processors).
- **Vitest Protocol, Live TapeOut, SDK, Middleware & CLI Suite (`tests/`):** **20 tests across Gates 1–5** verified live against X Layer Mainnet (`fixtures/dsrn-circuit32-tapeout.json`, `fixtures/xlayer-e2e-proof.json`, `fixtures/gate1-xlayer-proof.json`).
- **Next.js Production Build (`studio/`):** TypeScript (`tsc --noEmit`) + ESLint + production build passing (**35/35** static & dynamic routes).

### Important Notes
- **Honest Scope Boundaries:** TapeOut evaluates explicitly modeled deterministic transition rules (`S(t+1) = F(S(t), E(t))`). It does **not** record browser DOM trees, snapshot external Postgres databases, or prove arbitrary program equivalence. Every Replay Capsule strictly separates `Observed`, `Reconstructed`, and `Assumed` fields and rejects false `"exact"` reproducibility claims.
- **RPC Failover:** X Layer mainnet reads automatically fail over between `https://xlayer.drpc.org` and `https://rpc.xlayer.tech`.
- **Storage:** Capsule payloads stay offchain (local session / downloadable `.capsule.json` / stateless compressed URL fragment). Only compact commitments, lineage, and hardware proof hashes go on X Layer.

---

## 3. Problem Statement

Modern software fails in state transitions — duplicate payment webhooks, non-idempotent retries, race conditions between replicas, broken rate limiters, or multiplayer client desynchronization.

- **Who experiences it:** Web2 backend, fintech, gaming, and infrastructure engineers; Web3 protocol engineers, indexers, whitehat security researchers, and QA/SRE teams.
- **Why current approaches fail:** Bug trackers (GitHub Issues, Linear, Jira) and observability tools (Sentry, Datadog) store **prose, screenshots, and unstructured log lines**. Reproducing a bug requires manually reconstructing initial state, guessing event order, and trusting the reporter's description. Across company boundaries (bug bounties, vendor SLA disputes, audits), neither party can trustlessly prove that a transition violated its specification.
- **Impact:** Wasted engineering hours on "cannot reproduce" tickets, recurring regressions that slip past CI, and disputed incident reports.

---

## 4. The Solution

DSRN replaces prose bug reports with **executable, cryptographically verifiable Replay Capsules**:

1. **Capture** initial state, ordered events, observed outputs, and explicit state invariants from any stack (`POST /api/ingest`, TypeScript SDK, `withDsrnCapture()` middleware, or pasted JSON/NDJSON logs).
2. **Package** everything into a canonicalized (`dsrn-canonical-json-v1`) SHA-256 Replay Capsule v1 manifest with explicit `Observed` / `Reconstructed` / `Assumed` evidence classifications.
3. **Replay & Compare** every transition deterministically against **DSRN's own 32-bit TapeOut hardware circuit (`CPU[41] #16`)** on X Layer to pinpoint the exact first divergent step and broken assertion.
4. **Debug Counterfactually** in the browser with the **What-If Time-Travel Debugger** to test fixes live and mint a linked child fix capsule (`parent_capsule_id`).
5. **Verify Onchain** via **`DsrnRegistry` v2**, which physically executes TapeOut's `eval()`/`step()` inside Solidity on X Layer to anchor chain-enforced divergence and fix-resolution proofs.
6. **Reuse** via 1-click stateless `/replay#capsule=...` URLs, GitHub/Linear Markdown reports, generated Vitest `.test.ts` files, and CI CLI gates (`npm run dsrn -- regress --expect-clean`).

---

## 5. Key Features

| Feature | How It Works | Why It Matters |
| :--- | :--- | :--- |
| **DSRN 32-bit TapeOut Circuit (`CPU[41] #16`)** | Composes `4 × REF(CPU[41] #6)` into a 288-gate ripple-carry full adder (`nIn=65, nOut=36`) taped out on X Layer Mainnet (`block #77621218`). | Supports real 32-bit production integers (`0..2,147,483,647`, e.g., `$1,499.00` in cents) instead of toy `0..255` counters. |
| **Onchain TapeOut-Verifying `DsrnRegistry` v2** | Calls `ITapeOutFactory.isCPU()` and `ITapeOutProcessor.eval()`/`.step()` directly in Solidity before writing `OnChainTapeOutProof`. | Turns X Layer from a passive hash log into a trustless verifier for bug bounties, audits, and cross-org SLA disputes. |
| **What-If Time-Travel Debugger (`/replay`)** | Edit initial state, tweak event deltas, mute or reorder events, re-run live on X Layer, and save a linked child fix capsule. | Lets engineers validate hypotheses immediately without redeploying staging environments. |
| **Live App Bug-Capture Sandbox (`/studio`)** | Interactive 32-bit checkout app with a toggleable double-debit race bug wired directly to `POST /api/ingest`. | Demonstrates live app capture → TapeOut divergence detection → executable bug report in 15 seconds. |
| **Language-Agnostic Capture (`POST /api/ingest` & `withDsrnCapture`)** | Accepts JSON/NDJSON traces from Python, Go, Rust, Node, or curl; returns capsule, `replayUrl`, and `markdownReport`. | Zero lock-in to a single framework or runtime. |
| **4-Circuit Interactive TapeOut Lab & 3D Circuit Bench** | Live wire-level lab for DSRN `#16` (32-bit), `#6` (8-bit), `#9` (4-bit ALU), and `#10` (stateful `LATCH+REF` `step()` + `eval()` revert proof). | Makes TapeOut gate-level execution transparent and auditable in the browser. |
| **Visual Lineage Trees (`/capsules`, `/registry`)** | Renders Incident → Candidate Fix trees using `parent_capsule_id` / onchain `parentCapsuleId` with verification badges. | Shows full bug-to-fix audit provenance at a glance. |
| **10-Track, 22-Page Searchable Docs Portal (`/docs`)** | Flow-style 3-column docs with real-time search, sticky TOC, copyable code, and inline live Circuit Lab. | Allows external engineers to integrate and audit DSRN independently. |

---

## 6. How It Works

```text
  [Any App: Node / Python / Go / Sandbox / Raw Logs]
                         │
                         ▼  POST /api/ingest  or  withDsrnCapture()
               ┌────────────────────┐
               │   Replay Engine    │  1. Normalize events & assertions
               │   (src/core/)      │  2. Execute transitions via TAP-02
               └─────────┬──────────┘
                         │  eval() / step() (bit-for-bit parity check)
                         ▼
         ┌──────────────────────────────────┐
         │  X Layer Mainnet (Chain ID 196)  │
         │  DSRN Circuit CPU[41] #16        │  288 NAND (32-bit Ripple-Carry)
         │  + CPU[41] #6, #9 & CPU[2] #10   │
         └───────────────┬──────────────────┘
                         │
                         ▼
      ┌────────────────────────────────────────┐
      │ Canonical Replay Capsule v1 (SHA-256)  │
      │ • First divergent step + field diffs   │
      │ • Observed / Reconstructed / Assumed   │
      │ • Stateless /replay#capsule=... link   │
      │ • 1-Click Vitest test & GitHub ticket  │
      └──────────────────┬─────────────────────┘
                         │  Optional Onchain Verification
                         ▼
      ┌────────────────────────────────────────┐
      │ DsrnRegistry v2 (0x7E45...6ff6)        │
      │ • Calls CPU[41].eval(16, ...) ONCHAIN  │
      │ • Proves divergence & parent->child    │
      │ • Keeps raw app payloads offchain      │
      └────────────────────────────────────────┘
```

---

## 7. System Architecture

- **Frontend (`studio/`):** Next.js 15 App Router + React 19 + Tailwind CSS 3.4. Uses a client-side session store (`studio/src/lib/store.tsx`) for local capsules and browser wallet interactions (via EIP-1193 + `viem`), with zero required backend database or login.
- **Backend API Routes (`studio/src/app/api/`):** Serverless Next.js route handlers executing live X Layer RPC reads (`viem` with automatic failover), circuit netlist caching (`studio/src/lib/server.ts`), replay execution (`/api/replay`, `/api/ingest`, `/api/compare`), and registry reads (`/api/registry/list`, `/api/registry/verify`).
- **Core Protocol & SDK (`src/`):** Pure TypeScript modules shared by CLI, SDK, tests, and Studio:
  - `src/tapeout/` — TAP-02 netlist decoder/encoder/evaluator + X Layer processor adapter.
  - `src/models/` — 32-bit (`CPU[41] #16`) and 8-bit (`CPU[41] #6`) deterministic transition encoders/decoders.
  - `src/core/` — Domain-neutral replay engine, `GenericStateAdapter`, declarative assertions, and diff comparison.
  - `src/capsule/` — `dsrn-canonical-json-v1` canonicalizer, SHA-256 hashing, schema validator, and import/export verifier.
  - `src/sdk/` — `createCapsuleRecorder`, `compareEnvironments`, and `withDsrnCapture` middleware.
  - `src/cli/` — `dsrn` CLI (`verify`, `inspect`, `replay`, `regress`).
  - `src/registry/` — `DsrnRegistry` v2 ABI and `viem` client.
- **Smart Contracts (`contracts/`):** Foundry project containing `contracts/src/DsrnRegistry.sol` (`v2.0.0`) and `contracts/test/DsrnRegistry.t.sol`.
- **Storage & Auth:** Intentionally stateless offchain storage (`.capsule.json` files, browser `localStorage`, and compressed URL fragments) so teams never leak private app data to a central server or blockchain. No central auth; EVM wallet signing is strictly scoped to optional onchain X Layer writes.

---

## 8. Technology Stack

| Layer | Technologies | Role |
| :--- | :--- | :--- |
| **Frontend** | Next.js 15.5, React 19, TypeScript 5.7, Tailwind CSS 3.4, Lucide Icons | DSRN Studio UI, What-If Debugger, 3D Circuit Bench, 22-page Docs Portal |
| **Backend / Engine** | Node.js 20, Next.js Route Handlers, `zlib` deflate-raw, `tsx` | Replay Engine, `POST /api/ingest`, stateless URL compression, CLI |
| **Blockchain & Contracts** | Solidity `0.8.24`, Foundry (`forge`, `anvil`, `cast`), `viem` | `DsrnRegistry` v2 onchain TapeOut verifier & X Layer RPC client |
| **Hardware Protocol** | TapeOut TAP-02 (`NAND`, `LATCH`, `REF`), X Layer Mainnet (`196`) | Deterministic hardware reference circuits (`CPU[41] #16`, `#6`, `#9`, `CPU[2] #10`) |
| **Testing & QA** | Vitest, Foundry `forge test` (unit + 256-run fuzz) | Live X Layer parity tests, replay determinism, middleware & contract verification |

---

## 9. Integrations and Ecosystem

- **TapeOut Protocol (Live X Layer Mainnet):**
  - `ProcessorFactory` (`0x1f09DAeFA827f02CBb40967cc91b259763760761`) — Verified onchain inside `DsrnRegistry` v2 via `isCPU(processor)`.
  - `CircuitBeacon` (`0xf70d1ed4f62CF3780157B0b421b7E2F45bD0991C`) & implementation `0x977f217887E085D298Cb3819cDAD5A0ee35F29B2` — Inspected and pinned per block.
  - **DSRN Custom Circuit `CPU[41] #16`** (288 NAND, 32-bit Ripple-Carry Adder) — Deployed and owned by DSRN (`tx 0xedfbe31e...5bf9fe`).
  - **Reference Circuits `CPU[41] #6`** (8-bit Adder), **`CPU[41] #9`** (4-bit ALU), and **`CPU[2] #10`** (Stateful `LATCH + REF` → `CPU[80] #102`).
- **X Layer Mainnet (`Chain ID 196`, OKB Gas):** Hosts `DsrnRegistry` v2 (`0x7E452B675A9BF990E838019A58C0f553F3826ff6`) with live verified incident & fix transactions.
- **Wallet Integration:** Standard EIP-1193 injected wallet support (`Connect`, `Switch to X Layer 196`, `Disconnect`) strictly gated to onchain publishing.
- **Planned Ecosystem Integrations:** Native Python/Go/Rust capture packages (HTTP `POST /api/ingest` works today) and optional MCP tool server.

---

## 10. Product Walkthrough (UI Routes)

All screens are implemented and served by `studio/` (capture screenshots for the final submission once deployed to your public domain):

| Route | Purpose |
| :--- | :--- |
| `/` | Editorial Landing Page with Live Logic Oscilloscope, 7-Layer Capsule Explorer, Scroll-Pinned 6-Stage Pipeline, and 3D Interactive TapeOut Circuit Bench |
| `/studio` | Dashboard with real session metrics, Live X Layer telemetry, **Live App Bug-Capture Sandbox**, **4-Circuit TapeOut Lab**, and **Drop-In Stack & CI Setup** |
| `/capsules/new` | Blank Custom Scenario Builder, **Paste Raw JSON/NDJSON App Log**, and `.capsule.json` Importer |
| `/replay` | Step-by-Step Visual Replay Studio, **What-If Time-Travel Debugger**, Diffs & Assertions, Cross-Env Fix Regression, 1-Click Share Links & Vitest Export |
| `/capsules` | Local Session Capsule Manager with **List** and **Parent→Child Lineage Tree** views |
| `/verify` | Independent SHA-256 Verifier, Deterministic Re-Replay Checker, and X Layer `DsrnRegistry` Publisher |
| `/registry` | Live X Layer `DsrnRegistry` v2 Explorer with **Onchain TapeOut Verified** badges and **Onchain Lineage Tree** |
| `/docs` | 10-Track, 22-Page Searchable Documentation Portal (`/docs/[slug]`) |

---

## 11. Getting Started

### Prerequisites
- **Node.js:** `v20.18+` and `npm 10+`
- **Foundry (`forge`, `anvil`, `cast`):** Optional, required only to recompile or run Solidity contract tests (`curl -L https://foundry.paradigm.xyz | bash && foundryup`).

### Installation
```bash
git clone https://github.com/OpeyemiMoses/DSRN.git
cd DSRN
npm install
cd studio && npm install && cd ..
```

### Environment Configuration
No environment variables are required to run locally — DSRN reads the verified X Layer deployment directly from `fixtures/xlayer-registry-deployment.json` and uses X Layer mainnet RPC failover (`xlayer.drpc.org` + `rpc.xlayer.tech`).

Optional overrides (`.env.local`, never commit secrets):
```bash
XLAYER_RPC_URL=https://xlayer.drpc.org
NEXT_PUBLIC_DSRN_REGISTRY_ADDRESS=0x7E452B675A9BF990E838019A58C0f553F3826ff6
# Only required if deploying new contracts or taping out new circuits from CLI:
DEPLOYER_PRIVATE_KEY=0x_YOUR_PRIVATE_KEY_HERE
```

### Database Setup
None required. DSRN intentionally operates without a central database to preserve capsule privacy and portability.

### Running Locally
```bash
# Development server (port 3000)
npm run studio:dev
```

### Production Build
```bash
cd studio
npm run typecheck
npm run build
npx next start -p 3142
# Open http://localhost:3142
```

---

## 12. Live Deployment and Infrastructure

- **Smart Contracts & Circuits:** Deployed and verified live on **X Layer Mainnet (`Chain ID 196`)** — `CPU[41] #16` (`block #77621218`) and `DsrnRegistry` v2 (`0x7E452B675A9BF990E838019A58C0f553F3826ff6`, `block #77621484`).
- **Web App Hosting:** Deployed live on **Vercel** at **https://dsrn.vercel.app** (Root Directory `studio`, Next.js 15 App Router, 30s serverless function timeout in `studio/vercel.json`, `NEXT_PUBLIC_DSRN_REGISTRY_ADDRESS=0x7E452B675A9BF990E838019A58C0f553F3826ff6`).
- **RPC Infrastructure:** Dual-endpoint `viem` `fallback` transport across `https://xlayer.drpc.org` and `https://rpc.xlayer.tech` with automatic retries.

---

## 13. Security and Trust

- **Onchain Processor Authenticity:** `DsrnRegistry` v2 stores `immutable tapeoutFactory` (`0x1f09DAeFA827f02CBb40967cc91b259763760761`) and reverts (`UnregisteredTapeOutProcessor`) if a caller supplies a spoofed processor contract.
- **Onchain Output & Divergence Enforcement:** `publishVerifiedCapsule()` physically calls `ITapeOutProcessor.eval()` or `.step()` inside the X Layer EVM and reverts on `TapeOutOutputMismatch` or `DivergenceNotProven`.
- **Canonical Hashing & Integrity:** `dsrn-canonical-json-v1` enforces deterministic key sorting, NFC normalization, and strict rejection of `NaN`/`Infinity`. Any 1-bit tamper invalidates the SHA-256 `manifest_hash`.
- **Evidence Honesty Guard:** Schema validation strictly rejects `reproducibility.level = "exact"` whenever `reconstructed_fields` or `assumptions` are non-empty.
- **TAP-02 DoS Bounds:** Netlist decoding enforces bounded gate counts (`DEFAULT_MAX_EVAL_GATES`), bounded `REF` depth (`DEFAULT_MAX_REF_DEPTH`), and upfront record-length checks per TAP-02 §7.
- **Offchain Privacy:** Secrets, private keys, and raw application payloads never touch X Layer. `.env.local` is gitignored.

---

## 14. Testing and Verification

Run the full verification suite:
```bash
npm run test:all
```

| Suite | Command | Verified Result |
| :--- | :--- | :--- |
| **Root TypeScript Check** | `npm run typecheck` | Pass (`0` errors) |
| **Foundry Smart Contracts** | `npm run test:contracts` | **6/6 pass** (includes 256-run fuzz + onchain TapeOut verification & spoof revert guards) |
| **Gate 1 — Live X Layer TapeOut** | `npm run test:gate1` | **8/8 pass** live against X Layer (`CPU[41] #6`, `#9`, `CPU[2] #10` `step()` & `eval()` revert) |
| **Gate 2 — Replay Engine** | `npm run test:gate2` | **5/5 pass** (deterministic replay & first-divergence detection) |
| **Gate 3 — Capsule Integrity** | `npm run test:gate3` | **3/3 pass** (canonical JSON, tamper rejection, false `"exact"` rejection) |
| **Gate 4 — Registry E2E** | `npm run test:gate4` | **1/1 pass** (Anvil E2E + live mainnet proofs in `fixtures/xlayer-e2e-proof.json`) |
| **Gate 5 — 32-bit SDK, Middleware & CLI** | `npm run test:gate5` | **3/3 pass** (live `CPU[41] #16` 32-bit billing test, `withDsrnCapture()`, CLI `verify`/`inspect`/`replay`/`regress`) |
| **Studio Typecheck & Build** | `cd studio && npm run typecheck && npm run build` | Pass (**35/35** routes compiled cleanly) |

---

## 15. Roadmap

### Completed
- Custom 32-bit DSRN TapeOut circuit (`CPU[41] #16`, 288 NAND) taped out live on X Layer Mainnet
- Onchain TapeOut-verifying `DsrnRegistry` v2 deployed & verified live on X Layer Mainnet with Incident → Fix lineage
- Domain-neutral 32-bit Replay Engine, Assertions Engine, `createCapsuleRecorder` SDK, `withDsrnCapture` middleware, and `dsrn` CLI
- Language-agnostic `POST /api/ingest`, stateless compressed `/replay#capsule=...` links, GitHub/Linear & Vitest test exports
- Interactive What-If Time-Travel Debugger, Live App Bug-Capture Sandbox, 4-Circuit TapeOut Lab, 3D Circuit Bench, Lineage Trees, and 22-page Docs Portal

- Live public HTTPS deployment of DSRN Studio at **https://dsrn.vercel.app**

### In Progress
- ≤ 3-minute hackathon walkthrough video & production screenshot capture

### Planned
- Native Python, Go, and Rust capture libraries (wrapping `POST /api/ingest`)
- Signed 64-bit / fixed-point decimal TapeOut circuit family + stateful hardware invariant comparator circuit (`NAND + LATCH`)
- Optional MCP tool server & GitHub App bot for automated PR capsule replay comments

---

## 16. Limitations and Known Issues

- **Bounded Integer Model:** Universal custom-state registers currently support 32-bit unsigned integers (`0..2,147,483,647`) and signed deltas (`±2,147,483,647`) on `CPU[41] #16`. Arbitrary strings, floats, or nested dynamic graphs are not evaluated inside TapeOut circuits.
- **No Automatic External I/O Snapshot:** DSRN does not snapshot Postgres databases, third-party HTTP APIs, or browser DOM trees automatically; applications must record normalized state transitions and inputs.
- **Single-Step Onchain Proof Granularity:** `DsrnRegistry.publishVerifiedCapsule()` verifies a target transition step onchain (`~1.32M` gas per 288-gate `CPU[41] #16` call on X Layer, ~`0.000028 OKB` at `0.021 gwei`) rather than replaying hundreds of steps in a single EVM transaction.
- **Browser Session Persistence:** Unexported capsules in DSRN Studio are stored in browser `localStorage`; teams should export `.capsule.json` or copy stateless `/replay#capsule=...` share links for permanent storage.

---

## 17. API and Developer Documentation

Full 22-page documentation is available in-app at `/docs`, with formal specs and internal handbooks separated under `docs/`:
- [Replay Capsule v1 Formal Specification](docs/spec/REPLAY-CAPSULE-V1.md)
- [Engineering Handbook](docs/internal/ENGINEERING-HANDBOOK.md) · [ADRs](docs/internal/ADRS.md) · [Operations Runbook](docs/internal/OPERATIONS-RUNBOOK.md) · [QA Matrix](docs/internal/DOCS-QA-REPORT.md)

### Quick HTTP Ingest (`POST /api/ingest`)
```bash
curl -sX POST https://dsrn.vercel.app/api/ingest \
  -H "Content-Type: application/json" \
  -d '{
    "domain": "billing-api",
    "name": "Enterprise webhook double-debit",
    "initialState": { "balanceCents": 149900 },
    "events": [
      { "event_id": "tx-1", "type": "invoice.debited", "mutations": [{ "field": "balanceCents", "delta": -35000 }], "observed": { "balanceCents": 79900 } }
    ],
    "assertions": [
      { "id": "floor", "field": "balanceCents", "op": "gte", "value": 80000, "description": "Balance >= $800.00" }
    ]
  }'
```

### Quick CLI Regression Gate (`npm run dsrn`)
```bash
npm run dsrn -- verify  incident.capsule.json
npm run dsrn -- inspect incident.capsule.json
npm run dsrn -- replay  incident.capsule.json --live
npm run dsrn -- regress incident.capsule.json --write-fix fix.capsule.json
npm run dsrn -- regress fix.capsule.json --expect-clean
```

---

## 18. Contributing

1. Fork or branch off `main` (`feat/<topic>` or `fix/<topic>`).
2. Keep protocol core (`src/`), contracts (`contracts/`), and Studio UI (`studio/`) cleanly separated.
3. Run `npm run test:all && npm run studio:typecheck && npm run studio:build` before opening a pull request.
4. Never commit `.env.local` or fabricate onchain addresses/test results.

---

## 19. License

Licensed under the **MIT License**. See [LICENSE](LICENSE) for full details.

---

## 20. Contact and Community

- **Live Application:** https://dsrn.vercel.app
- **Live Documentation:** https://dsrn.vercel.app/docs
- **GitHub Repository:** https://github.com/OpeyemiMoses/DSRN
- **Issues & Bug Reports:** https://github.com/OpeyemiMoses/DSRN/issues
- **X Layer Contract Explorer (`DsrnRegistry` v2):** https://www.oklink.com/xlayer/address/0x7E452B675A9BF990E838019A58C0f553F3826ff6
- **DSRN 32-bit Circuit TapeOut Proof (`CPU[41] #16`):** https://www.oklink.com/xlayer/tx/0xedfbe31ed0fffde7ab58c89e278aa71e16d287380dea67b631ddac989f5bf9fe
