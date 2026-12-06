<p align="center">
  <img src="studio/src/app/icon.svg" alt="DSRN Logo" width="72" height="72" />
</p>

<h1 align="center">DSRN — Deterministic State Replay Network</h1>

<p align="center">
  <strong>A bug report should be something you can execute, not merely something you can read.</strong>
</p>

<p align="center">
  <a href="https://dsrn.vercel.app"><img src="https://img.shields.io/badge/Live%20App-dsrn.vercel.app-F2A900?style=flat-square" alt="Live App" /></a>
  <a href="https://youtu.be/K-TG_7zeLoI?si=u4BZ2sDTVF40lKz2"><img src="https://img.shields.io/badge/Demo%20Video-Watch%20on%20YouTube-E65B48?style=flat-square&logo=youtube&logoColor=white" alt="Demo Video" /></a>
  <a href="https://www.oklink.com/xlayer/tx/0xedfbe31ed0fffde7ab58c89e278aa71e16d287380dea67b631ddac989f5bf9fe"><img src="https://img.shields.io/badge/TapeOut%20Circuit-CPU%5B41%5D%20%2316%20(32--bit%20288%20NAND)-25B47A?style=flat-square" alt="DSRN TapeOut Circuit #16" /></a>
  <a href="https://www.oklink.com/xlayer/address/0x7E452B675A9BF990E838019A58C0f553F3826ff6"><img src="https://img.shields.io/badge/DsrnRegistry%20v2-X%20Layer%20196-FFBD45?style=flat-square" alt="DsrnRegistry v2" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-A5A195?style=flat-square" alt="MIT License" /></a>
</p>

---

## 1. Project Overview

**DSRN (Deterministic State Replay Network)** is universal developer infrastructure for reproducible software behavior built on **TapeOut** and **X Layer Mainnet (`Chain ID 196`)**. It serves backend, fintech, gaming, infrastructure, and Web3 security teams by turning stateful application bugs into portable, PII-redacted, SHA-256-sealed **Replay Capsules (`.rcap` / `dsrn.replay-capsule` v1.0.0)** that execute deterministically against **DSRN's own taped-out 32-bit TapeOut hardware circuit (`CPU[41] #16`, 288 NAND gates)**, pinpoint the exact first divergent step and broken invariant, verify candidate fixes via interactive What-If Time-Travel (`1 → 0` divergences), and anchor **onchain TapeOut-verified divergence and parent→child fix-lineage proofs** inside `DsrnRegistry` v2 on X Layer.

| Field | Details |
| :--- | :--- |
| **Project Category** | Developer Infrastructure / Verifiable Debugging / TapeOut Circuits & X Layer Tooling |
| **Development Status** | Live Production Beta (Vercel + X Layer Mainnet `196`) |
| **Live Application** | [https://dsrn.vercel.app](https://dsrn.vercel.app) |
| **Live Documentation** | [https://dsrn.vercel.app/docs](https://dsrn.vercel.app/docs) |
| **Demo Video (3m 00s)** | [https://youtu.be/K-TG_7zeLoI](https://youtu.be/K-TG_7zeLoI?si=u4BZ2sDTVF40lKz2) |
| **GitHub Repository** | [https://github.com/OpeyemiMoses/DSRN](https://github.com/OpeyemiMoses/DSRN) |
| **Ecosystem Links** | [X Layer Build X Series (TapeOut Accelerate)](https://web3.okx.com/xlayer/build-x-series) · [TAP-02 Spec](https://github.com/TapeOutProtocol/TAPs/blob/main/TAPs/TAP-02.md) · [TAP-10 Spec](https://github.com/TapeOutProtocol/TAPs/blob/main/TAPs/TAP-10.md) |

---

## 2. Judges Guide

### Project Summary

- **What DSRN does:** Captures stateful software incidents (payment rejections, checkout double-debits, webhook retries, multiplayer desynchronization, rate-limiter drift) into canonical `.rcap` Replay Capsules that any engineer or CI pipeline can re-execute deterministically against real TapeOut circuits on X Layer Mainnet.
- **The problem it solves:** Engineering teams waste hours chasing "cannot reproduce" tickets built from screenshots and partial logs, and across trust boundaries (bug bounties, vendor SLA disputes, security audits) there is no trustless way to prove that a specific sequence of events violated a deterministic transition rule—or that a patch eliminated the drift.
- **Core innovation:**
  1. **Custom Taped-Out 32-Bit Hardware Circuit (`CPU[41] #16`):** Authored, compiled, and taped out natively by DSRN on X Layer Mainnet (Block `#77621218`), composing `4 × REF(CPU[41] #6)` into a 288-NAND 32-bit Ripple-Carry transition engine (`0..2,147,483,647`, e.g., dollar-cent ledgers up to `$21.47M`).
  2. **Onchain TapeOut-Verifying Registry (`DsrnRegistry` v2):** `publishVerifiedCapsule()` validates `ITapeOutFactory.isCPU(processor)` and calls `ITapeOutProcessor.eval()` / `.step()` directly inside Solidity on X Layer—reverting spoofed outputs or false divergence claims—while recording immutable `v1 → v2` parent-child fix lineage.
  3. **Zero-Friction Privacy-First Dev Workflow:** 5-line `withDsrnCapture()` middleware, language-agnostic `POST /api/ingest`, automatic PII/secret redaction, 4-tag Capture Provenance (`CAPTURED`, `RECONSTRUCTED`, `REDACTED`, `UNAVAILABLE`), stateless `/replay#capsule=z...` share links, Multi-Runtime Comparison, What-If Time-Travel, and `npm run dsrn -- regress` CI enforcement.
- **Why it matters:** Bridges everyday Web2/Web3 debugging with non-optional, bit-exact onchain hardware verification on X Layer.

### Live Demo

- **Public Application URL:** [https://dsrn.vercel.app](https://dsrn.vercel.app)
- **Studio Dashboard:** [https://dsrn.vercel.app/studio](https://dsrn.vercel.app/studio)
- **Developer Workbenches:** [https://dsrn.vercel.app/workbench](https://dsrn.vercel.app/workbench)
- **Replay Studio:** [https://dsrn.vercel.app/replay](https://dsrn.vercel.app/replay)
- **X Layer Proof Registry:** [https://dsrn.vercel.app/registry](https://dsrn.vercel.app/registry)
- **Demo Video URL:** [https://youtu.be/K-TG_7zeLoI?si=u4BZ2sDTVF40lKz2](https://youtu.be/K-TG_7zeLoI?si=u4BZ2sDTVF40lKz2)
- **Access Instructions:** **No login, database, or wallet is required** to run live X Layer TapeOut replays, trigger sandbox captures, test What-If patches, inspect all 4 TapeOut circuits, or verify capsules. Connecting an EVM wallet (OKX Wallet or MetaMask on Chain ID `196`) is only needed if signing a new onchain anchor transaction.

[![Watch the DSRN Demo Video](https://img.youtube.com/vi/K-TG_7zeLoI/maxresdefault.jpg)](https://youtu.be/K-TG_7zeLoI?si=u4BZ2sDTVF40lKz2)

### How to Evaluate

1. **Replay `withdrawal.rcap` & Prove the Fix (`/replay`):**
   - Open [dsrn.vercel.app/replay](https://dsrn.vercel.app/replay) and click **`withdrawal.rcap`**.
   - Inspect **Event #5 (`evt-05-second-withdrawal`)**, where `values.balance` diverges (`expected 30` vs `observed 80`) and 2 invariants fail, alongside 4-tag Capture Provenance.
   - Click **Cross-Env & Fix Regression** to compare all three runtimes side-by-side (**Application Adapter**, **Local TypeScript TAP-02 VM**, and **X Layer EVM `CPU[41] #16`**).
   - Switch to **What-If Time-Travel**, click **Patch Faults** → **Run What-If Live on X Layer**, and observe **Divergent Steps flip `1 → 0`** and **Failed Assertions flip `2 → 0`** with a linked child fix capsule (`parent_capsule_id`).
   - Click **Copy Executable Replay Link** and open it in an incognito tab to confirm automatic SHA-256 verification and live re-replay.

2. **Trigger a Live 32-Bit Bug & Test All 4 Circuits (`/workbench`):**
   - Open [dsrn.vercel.app/workbench](https://dsrn.vercel.app/workbench) → **Live App Bug-Capture Sandbox**.
   - With **Build v1.0 · Race Bug ON**, click **Charge Checkout `−$350 (races ×2)`** to drop the `$1,499.00` (`149,900¢`) balance to `$799.00` and breach the `$800.00` reserve invariant.
   - Click **Capture & Verify Executable Bug Report** to invoke live `POST /api/ingest` against `CPU[41] #16` on X Layer, then click **Open in Replay Studio**.
   - Switch to **Multi-Circuit TapeOut Lab (4 Circuits)** and click **Evaluate Live on DSRN #16** (plus `#6` 8-bit Adder, `#9` 4-bit ALU, and `#10` Stateful `LATCH + REF` via `step()`) to verify local TAP-02 vs. onchain bit-for-bit parity.

3. **Verify Live Onchain Proofs & Parent→Child Lineage (`/registry`):**
   - Open [dsrn.vercel.app/registry](https://dsrn.vercel.app/registry) (`0x7E452B675A9BF990E838019A58C0f553F3826ff6`).
   - Inspect the live **Onchain TapeOut Verified** and **Divergence Proven Onchain** badges, and toggle **Lineage** view to inspect the live `v1` Incident → `v2` Fix chain on X Layer Mainnet.

### Key Features to Test

- Custom 32-bit DSRN TapeOut circuit (`CPU[41] #16`, `288 NAND`) live evaluation & bit-for-bit local TAP-02 parity
- Onchain TapeOut-verifying `DsrnRegistry` v2 (`publishVerifiedCapsule` + `getVerificationProof` + lineage tree)
- `withdrawal.rcap`, Enterprise Checkout (`32-bit`), Multiplayer Game Desync, and Custom Scenario Builder (`/capsules/new`)
- Interactive What-If Time-Travel Debugger & linked child fix capsule minting (`/replay`)
- Multi-Runtime Comparison (Application Adapter vs. TypeScript TAP-02 vs. X Layer EVM)
- Automatic PII/secret redaction & 4-tag Capture Provenance (`CAPTURED`, `RECONSTRUCTED`, `REDACTED`, `UNAVAILABLE`)
- Live App Bug-Capture Sandbox wired to `POST /api/ingest` (`/workbench`)
- Stateless `#capsule=z...` replay URL sharing, `.rcap` import/export, Vitest export, and `npm run dsrn` CLI

### Technology and Ecosystem Integration

- **TapeOut Protocol on X Layer Mainnet (`196`):** Native TAP-02 netlist codec/evaluator (`src/tapeout/tap02.ts`), recursive `REF` closure loader (`src/tapeout/adapter.ts`), and 4 live circuits including DSRN's custom `CPU[41] #16`.
- **X Layer Smart Contracts (`Solidity 0.8.24` / Foundry):** `DsrnRegistry` v2 directly calls `ITapeOutFactory.isCPU()` and `ITapeOutProcessor.eval()` / `.step()` onchain.
- **OKX Wallet & EIP-6963 Multi-Wallet Support:** Dedicated `window.okxwallet` isolation and EIP-6963 provider discovery with an interactive Wallet Picker modal.
- **TypeScript Core, SDK, CLI & Next.js 15 Studio:** `viem`, `Vitest`, `tsx`, Next.js 15 App Router, React 19, Tailwind CSS 3.4.

### Onchain Verification

All deployments and transactions below are **real, live X Layer Mainnet (`Chain ID 196`) records**:

| Artifact | Address / ID | Block | Explorer Link |
| :--- | :--- | :---: | :--- |
| **TapeOut ProcessorFactory (Official)** | `0x1f09DAeFA827f02CBb40967cc91b259763760761` | Live | [OKLink](https://www.oklink.com/xlayer/address/0x1f09DAeFA827f02CBb40967cc91b259763760761) |
| **TapeOut CircuitBeacon (Official)** | `0xf70d1ed4f62CF3780157B0b421b7E2F45bD0991C` | Live | [OKLink](https://www.oklink.com/xlayer/address/0xf70d1ed4f62CF3780157B0b421b7E2F45bD0991C) |
| **DSRN Custom 32-bit Circuit NFT** | `CPU[41]` `0xEAB9f1FBa310DBFD80Cd2090679C80f155257f88` · **`#16`** | `#77621218` | [`0xedfbe31e...5bf9fe`](https://www.oklink.com/xlayer/tx/0xedfbe31ed0fffde7ab58c89e278aa71e16d287380dea67b631ddac989f5bf9fe) |
| **DsrnRegistry v2 (Onchain Verifier)** | `0x7E452B675A9BF990E838019A58C0f553F3826ff6` | `#77621484` | [`0xed6f3083...52b271`](https://www.oklink.com/xlayer/tx/0xed6f30835002533025cea1ac8f64c4c503af068de3a348517997c6ebff52b271) |
| **Live Onchain Divergence Proof (`v1`)** | `CPU[41] #16` called in Solidity (`verified=true, divergenceProven=true`) | `#77621572` | [`0x89565d6b...83a537`](https://www.oklink.com/xlayer/tx/0x89565d6bfd46d044063776ec9243167b930d06b0b5fbcad36063f8146183a537) |
| **Live Onchain Linked Fix Proof (`v2`)** | Child of `v1` (`verified=true, divergenceProven=false`) | `#77621577` | [`0xf370b3c8...bc3ec7`](https://www.oklink.com/xlayer/tx/0xf370b3c882340be9091c7ba9634ca15cf9d6efd1791664674f7a046249bc3ec7) |
| **DsrnRegistry v1 (Legacy)** | `0xbCfc88c7BcC4564C86e717CBC4297ba19652Fc20` | `#77602699` | [`0x164933a5...c62f`](https://www.oklink.com/xlayer/tx/0x164933a5694eed30e62e16c02e294ade553af5a51f36faa7536eb93415d8c62f) |

**Independent read-only verification (`cast`):**
```bash
# 1. Verify DSRN's custom 32-bit circuit #16 (returns nIn=65, nOut=36, nState=0, gateCount=288)
cast call 0xEAB9f1FBa310DBFD80Cd2090679C80f155257f88 \
  "circuitInfo(uint256)(uint32,uint32,uint32,uint32)" 16 \
  --rpc-url https://xlayer.drpc.org

# 2. Verify DsrnRegistry v2 version and anchored capsule count
cast call 0x7E452B675A9BF990E838019A58C0f553F3826ff6 \
  "REGISTRY_VERSION()(string)" --rpc-url https://xlayer.drpc.org

cast call 0x7E452B675A9BF990E838019A58C0f553F3826ff6 \
  "capsuleCount()(uint256)" --rpc-url https://xlayer.drpc.org
```

### Testing Evidence

- **Vitest Core, Live X Layer, SDK, Redaction & CLI (`npm test`):** **21/21 passing** across 5 test suites (`tests/gate1.xlayer.test.ts` through `tests/gate5.universal-sdk.test.ts`).
- **Foundry Smart Contract Suite (`cd contracts && forge test`):** **6/6 passing** (including 256-run fuzzing, live `eval()`/`step()` verification, and anti-spoofing revert guards).
- **Next.js Production Build (`cd studio && npm run build`):** TypeScript strict check + ESLint + production build passing (**36/36** static, SSG, and dynamic API routes).
- **Live Chrome E2E Walkthrough (`https://dsrn.vercel.app`):** Verified across all 10 routes and interactive user flows with zero console errors, zero uncaught exceptions, and zero 4xx/5xx responses.

### Important Notes

- **Scope boundary:** TapeOut evaluates explicitly modeled deterministic state transitions (`S(t+1) = F(S(t), E(t))`). DSRN does **not** snapshot arbitrary external SQL databases or record full browser DOM trees; every field carries explicit provenance tags and rejects dishonest `"exact"` claims.
- **Offchain privacy:** Full capsule JSON stays in browser `localStorage`, `.rcap` files, or compressed URL fragments. Only compact commitments, lineage pointers, and hardware verification hashes go on X Layer.
- **RPC failover:** X Layer Mainnet reads fail over automatically between `https://xlayer.drpc.org` and `https://rpc.xlayer.tech`.

---

## 3. Problem Statement

- **The existing problem:** Modern software failures happen inside sequences of state transitions—duplicate payment webhooks, non-idempotent retries, race conditions across replicas, stale cache reads, or multiplayer client desync. Yet bug trackers (GitHub Issues, Linear, Jira) and observability tools still rely on prose, screenshots, and partial log fragments.
- **Who experiences it:** Web2 backend, fintech, gaming, and SRE teams debugging stateful incidents, as well as Web3 protocol engineers, whitehat security researchers, and auditors working across organizational trust boundaries.
- **Why current approaches are insufficient:**
  - Screenshots and log snippets are **non-executable**: another engineer must manually reconstruct starting state, guess event ordering, and hope they match the reporter's environment.
  - Raw payload dumps routinely leak customer PII and secret API keys into issue trackers.
  - Even when an engineer reproduces a bug locally, there is no cryptographic or hardware-backed proof for an external stakeholder (vendor, bounty program, auditor) that the bug existed or that a patch eliminated it.
- **Concrete example:** A customer with an `$80` balance (`+$100 deposit`, `-$30 withdrawal`, `+$10 reward`) attempts a valid `-$50` withdrawal and gets rejected because a stale read saw the wrong state. The developer checks logs, sees all unit tests passing locally, and closes or stalls the ticket with *"Cannot reproduce."*
- **Why a better solution is necessary:** Bug reports need to be **portable, privacy-safe, executable artifacts** backed by an independent deterministic reference engine.

---

## 4. The Solution

DSRN converts stateful incidents into **executable Replay Capsules (`.rcap`)** verified against real TapeOut hardware circuits on X Layer:

1. **Capture & Redact:** Applications wrap handlers with `withDsrnCapture()` or POST events to `/api/ingest`. DSRN automatically strips PII/secrets (`apiKey`, `email`, `token`, `password`, etc.) and tags every field with honest provenance (`CAPTURED`, `RECONSTRUCTED`, `REDACTED`, `UNAVAILABLE`).
2. **Canonicalize & Seal:** The capsule is canonically sorted and hashed with SHA-256 (`manifest_hash`), detecting any single-bit tamper.
3. **Deterministic Hardware Replay:** DSRN replays the ordered event sequence across the recorded application output, the local TAP-02 reference evaluator, and DSRN's live 32-bit TapeOut circuit (`CPU[41] #16`) on X Layer, pinpointing the exact first divergent step and broken assertion.
4. **Interactive What-If Patching:** Engineers patch faults, mutate deltas, or reorder events in Replay Studio and re-run live on X Layer to prove divergences drop from `1 → 0`, minting a linked `v2` child capsule (`parent_capsule_id`).
5. **Trustless Proof & CI Lock-In:** Teams optionally anchor the verified divergence and fix lineage on X Layer via `DsrnRegistry` v2 (which executes TapeOut inside Solidity) and lock the `.rcap` file into CI with `npm run dsrn -- regress`.

**What differentiates DSRN:** Unlike session-replay tools (FullStory, Sentry Replay) that record opaque UI videos, or hash-only blockchain registries that trust whatever a caller submits, DSRN combines **multi-runtime deterministic execution**, **custom 32-bit TapeOut silicon (`CPU[41] #16`)**, and **onchain Solidity verification of circuit execution**.

---

## 5. Key Features

### 1. Custom 32-Bit TapeOut Circuit (`CPU[41] #16`)
- **Description:** DSRN's native 288-NAND 32-bit signed ripple-carry state transition circuit deployed on X Layer Mainnet (Block `#77621218`).
- **How it works:** Composes `4 × REF(CPU[41] #6)` (each 72 NAND) with explicit carry propagation across bytes 0–3 (`65` input bits → `36` output bits), supporting real integer ledgers up to `2,147,483,647`.
- **Why it matters:** Moves TapeOut verification beyond 8-bit toy counters (`0..255`) into production fintech balances, inventory counts, and telemetry counters.

### 2. Replay Studio, `withdrawal.rcap` & Multi-Runtime Comparison (`/replay`)
- **Description:** Interactive step-by-step debugger comparing recorded application behavior against deterministic reference models.
- **How it works:** Steps through events, computes sorted field diffs, evaluates declarative assertions (`gte`, `lte`, `eq`, etc.), and displays side-by-side results from the Application Adapter, local TypeScript TAP-02 VM, and X Layer EVM `CPU[41] #16`.
- **Why it matters:** Eliminates ambiguity about *which* event broke *which* invariant and proves hardware parity across runtimes.

### 3. Interactive What-If Time-Travel Debugger (`/replay`)
- **Description:** Counterfactual debugger for proving fixes before shipping code.
- **How it works:** Lets engineers mute, reorder, edit deltas, or click **Patch Faults**, re-executes live on X Layer TapeOut, verifies `Divergent Steps: 1 → 0` and `Failed Assertions: N → 0`, and forks a linked `v2` fix capsule via `parent_capsule_id`.
- **Why it matters:** Turns debugging directly into verifiable fix evidence.

### 4. Automatic PII Redaction & 4-Tag Capture Provenance (`src/capsule/redact.ts`)
- **Description:** Privacy-first sanitizer and epistemic honesty layer baked into every capsule.
- **How it works:** Recursively masks sensitive keys (`email`, `apiKey`, `token`, `secret`, `password`, `authorization`, `cookie`, etc.) before hashing and tags state/inputs as `CAPTURED`, `RECONSTRUCTED`, `REDACTED`, or `UNAVAILABLE`.
- **Why it matters:** Makes capsules safe to attach to public GitHub issues, bug bounties, or shareable URLs without leaking credentials.

### 5. Dedicated Developer Workbenches (`/workbench`)
- **Description:** Three live developer tools separated cleanly from the main Studio dashboard:
  - **Live App Bug-Capture Sandbox:** Interactive `$1,499.00` checkout app wired to `POST /api/ingest` where clicking **Charge Checkout** triggers a real 32-bit race bug and produces an executable bug report.
  - **Multi-Circuit TapeOut Lab:** Live interactive runner for all 4 X Layer circuits (`DSRN #16`, `CPU[41] #6`, `CPU[41] #9`, `CPU[2] #10`).
  - **Drop-In Stack & CI Setup:** Copy-ready integration snippets for Node.js, Next.js, Python, Go, and GitHub Actions.

### 6. Onchain TapeOut-Verifying Proof Registry & Lineage Tree (`/registry`)
- **Description:** Live X Layer Mainnet registry (`DsrnRegistry` v2) anchoring tamper-proof capsule fingerprints, hardware verification flags, and `v1 → v2` lineage trees.
- **How it works:** `publishVerifiedCapsule()` calls `ITapeOutProcessor.eval()` / `.step()` onchain inside Solidity and reverts if the claimed expected output does not match TapeOut or if a claimed divergence does not exist.
- **Why it matters:** Enables trustless bug-bounty proof, SLA verification, and auditable incident→fix history.

---

## 6. How It Works

```mermaid
sequenceDiagram
    participant App as User App / Sandbox
    participant API as DSRN Studio API (/api/ingest)
    participant Redact as PII Redactor & SHA-256 Sealer
    participant XL as X Layer TapeOut (CPU[41] #16)
    participant UI as Replay Studio & What-If
    participant Reg as DsrnRegistry v2 (X Layer 196)

    App->>API: 1. Send initialState + ordered events + observed outputs
    API->>Redact: 2. Strip PII/secrets & tag 4-state provenance
    Redact->>XL: 3. Evaluate transitions on CPU[41] #16 (and local TAP-02)
    XL-->>API: 4. Return deterministic outputs & pinpoint 1st drift
    API-->>UI: 5. Deliver .rcap capsule + stateless #capsule=z... link
    UI->>XL: 6. Engineer runs What-If Patch (1 -> 0 divergences)
    UI->>Reg: 7. Optional: publishVerifiedCapsule() via OKX Wallet / MetaMask
    Reg->>XL: 8. Solidity verifies eval() onchain & stores v1 -> v2 lineage
```

1. **Capture:** Trigger an incident in your backend (`withDsrnCapture()` / `POST /api/ingest`), the `/workbench` sandbox, or `/capsules/new`.
2. **Sanitize & Seal:** DSRN strips sensitive fields, attaches provenance tags, and seals the canonical JSON with SHA-256.
3. **Replay & Pinpoint:** The Replay Engine runs every step against local TAP-02 and live X Layer `CPU[41] #16`, isolating the exact breaking event and failed assertion.
4. **Patch & Prove:** Use What-If Time-Travel to confirm the fix (`1 → 0`), share the stateless replay link, export `.rcap` / Vitest regression tests, and optionally anchor the proof on X Layer.
5. **Prevent Regressions:** Add `npm run dsrn -- regress <capsule.rcap> --expect-clean` to CI so the bug can never return.

---

## 7. System Architecture

```mermaid
flowchart TB
    subgraph Client["Frontend — Next.js 15 App Router (studio/)"]
        UI1["Landing & 3D Circuit Bench (/)"]
        UI2["DSRN Studio (/studio, /capsules, /capsules/new)"]
        UI3["Replay Studio & What-If (/replay)"]
        UI4["Developer Workbenches (/workbench)"]
        UI5["Verify, Registry & Docs (/verify, /registry, /docs)"]
        Wallet["EIP-6963 & OKX Wallet Provider (WalletPickerModal)"]
    end

    subgraph Server["Serverless API Layer (studio/src/app/api/*)"]
        A1["/api/ingest · /api/replay · /api/compare"]
        A2["/api/capsule/verify · /api/capsule/re-replay"]
        A3["/api/tapeout/eval · /api/status"]
        A4["/api/registry/list · /api/registry/verify"]
    end

    subgraph Core["Shared TypeScript Protocol Core (src/)"]
        C1["Replay Engine & Assertions (src/core/)"]
        C2["Capsule v1, Canonical SHA-256 & PII Redactor (src/capsule/)"]
        C3["Local TAP-02 Netlist VM & X Layer Adapter (src/tapeout/)"]
        C4["Capture SDK & CLI (src/sdk/, src/cli/)"]
    end

    subgraph Storage["Offchain Storage (Zero Central DB)"]
        S1["Browser localStorage (Session Capsules)"]
        S2["Portable .rcap JSON Files & #capsule=z... URLs"]
    end

    subgraph Chain["X Layer Mainnet (Chain ID 196)"]
        T1["Official TapeOut ProcessorFactory & CircuitBeacon"]
        T2["DSRN Custom 32-Bit Circuit CPU[41] #16 (288 NAND)"]
        T3["DsrnRegistry v2 (Onchain TapeOut Verifier)"]
    end

    Client <--> Server
    Client <--> Storage
    Server --> Core
    Core <-->|"viem RPC failover"| Chain
    Wallet -->|"Signed publishVerifiedCapsule() tx"| T3
    T3 -->|"isCPU() + eval()/step()"| T2
```

- **Frontend Architecture:** Next.js 15 App Router (`studio/`) using React 19, Tailwind CSS 3.4, Lucide icons, and modular client workspaces (`WhatIfDebugger`, `TapeOutCircuitLab`, `LiveBugSandbox`, `CapsuleLineageTree`, `WalletPickerModal`).
- **Backend Architecture:** Stateless Next.js Route Handlers (`studio/src/app/api/*`) importing the shared TypeScript protocol core (`../src/*`) via Next.js `experimental.externalDir`.
- **Database & Storage Architecture:** Intentionally **zero central database**. Capsules stay privately in browser `localStorage`, downloadable `.rcap` / `.json` files, or deflate-compressed URL fragments (`/replay#capsule=z...`).
- **Authentication & Authorization:** Read/replay/verify flows require **no authentication**. Onchain proof anchoring uses client-side browser wallet signing (EIP-6963 / direct `window.okxwallet`) on X Layer (`196`).
- **Smart Contracts & Blockchain Infrastructure:** `contracts/src/DsrnRegistry.sol` (Solidity `0.8.24`, Foundry) deployed on X Layer Mainnet, directly interacting with TapeOut's `ProcessorFactory` and `CPU[41] #16`.
- **Background Workers & Queues:** None required; all evaluations execute synchronously per request with in-memory circuit netlist caching on the server.

---

## 8. Technology Stack

| Category | Technologies & Role |
| :--- | :--- |
| **Frontend** | Next.js `15.5` (App Router), React `19`, TypeScript `5.7`, Tailwind CSS `3.4`, `lucide-react`, Plus Jakarta Sans & JetBrains Mono |
| **Backend** | Next.js Route Handlers (Node.js serverless runtime), shared TypeScript protocol core (`src/core`, `src/capsule`, `src/tapeout`, `src/sdk`) |
| **Database & Storage** | Zero central database — browser `localStorage`, portable `.rcap` JSON files, deflate-raw Base64URL stateless links, X Layer onchain commitments |
| **Blockchain & Smart Contracts** | X Layer Mainnet (`Chain ID 196`), Solidity `0.8.24`, Foundry (`forge`, `cast`, `anvil`), `viem ^2.21`, TapeOut Protocol (`TAP-02` / `TAP-10`) |
| **AI & Machine Learning** | None — DSRN is deterministic verification & replay infrastructure (no LLM inference in the execution path) |
| **Infrastructure & Deployment** | Vercel (production hosting & serverless APIs at `dsrn.vercel.app`), X Layer RPC failover (`xlayer.drpc.org` / `rpc.xlayer.tech`) |
| **Authentication & Wallets** | Walletless by default; EIP-6963 multi-wallet discovery + direct `window.okxwallet` isolation (OKX Wallet, MetaMask, Rabby, Coinbase Wallet) for optional onchain signing |
| **Development & Testing Tools** | Vitest `2.1`, `tsx`, Foundry fuzz & contract tests, TypeScript strict checking (`tsc --noEmit`), ESLint, Headless Chrome CDP E2E verification |

---

## 9. Integrations and Ecosystem

### Deployed DSRN Contracts (X Layer Mainnet `196`)
- **`DsrnRegistry` v2 (`0x7E452B675A9BF990E838019A58C0f553F3826ff6`):** Verifies TapeOut processor authenticity via `ITapeOutFactory.isCPU()`, executes `eval()`/`step()` onchain, and stores immutable `OnChainTapeOutProof` and `v1 → v2` lineage records.
- **DSRN Custom 32-Bit Circuit (`CPU[41]` `0xEAB9f1FBa310DBFD80Cd2090679C80f155257f88`, Circuit `#16`):** 288-NAND 32-bit signed ripple-carry adder composed from `4 × REF(CPU[41] #6)`.

### External Protocol & Ecosystem Integrations
- **TapeOut Official `ProcessorFactory` (`0x1f09DAeFA827f02CBb40967cc91b259763760761`) & `CircuitBeacon` (`0xf70d1ed4f62CF3780157B0b421b7E2F45bD0991C`):** Used for live processor enumeration, netlist retrieval, `REF` closure loading, and onchain `isCPU()` verification.
- **Reference TapeOut Circuits:** `CPU[41] #6` (8-bit Adder), `CPU[41] #9` (4-bit ALU), and `CPU[2] #10` (Stateful `LATCH + REF` → `CPU[80] #102`).
- **OKX Wallet & EIP-6963 Standard:** Direct `window.okxwallet` support ensures OKX Wallet connects cleanly on X Layer `196` even when competing wallets inject into `window.ethereum`.
- **OKLink Explorer:** Deep-linked throughout Studio, Registry, and Settings for one-click transaction and contract inspection.

### Planned Ecosystem Integrations
- Published npm package (`@dsrn/sdk`), PyPI Python capture middleware, Go HTTP middleware, and native GitHub Action marketplace step.

---

## 10. Screenshots and Product Walkthrough

All screenshots below are genuine captures taken directly from the live production deployment at [https://dsrn.vercel.app](https://dsrn.vercel.app):

### Landing Page & Interactive Logic Analyzer (`/`)
![DSRN Landing Page](docs/screenshots/01-landing.png)
*Editorial hero with interactive DSRN mascot, navigation to Studio & Workbenches, and live multi-domain Logic Analyzer waveform.*

### DSRN Studio Dashboard (`/studio`)
![DSRN Studio Dashboard](docs/screenshots/02-studio.png)
*Clean workspace overview displaying session capsule metrics, quick `.rcap` import, and live X Layer Mainnet block & `CPU[41] #16` telemetry.*

### Replay Studio — `withdrawal.rcap` Divergence Pinpointing (`/replay`)
![Replay Studio withdrawal.rcap](docs/screenshots/03-replay-withdrawal.png)
*Live replay of `withdrawal.rcap` on `CPU[41] #16` isolating Event #5 (`evt-05-second-withdrawal`: `expected 30` vs `observed 80`) with one-click shareable link, GitHub report, Vitest export, and `.rcap` download.*

### What-If Time-Travel Patching — `1 → 0` Divergence Eliminated (`/replay`)
![What-If Time-Travel Fix](docs/screenshots/04-whatif-patch.png)
*Counterfactual patching re-executed live on X Layer Mainnet confirming `Divergent Steps: 1 → 0`, `Failed Assertions: 2 → 0`, and parent→child lineage link.*

### Multi-Runtime Comparison (`/replay` → Cross-Env & Fix Regression)
![Multi-Runtime Comparison](docs/screenshots/06-multi-runtime.png)
*The same `.rcap` capsule evaluated side-by-side across the recorded Application Adapter, local TypeScript TAP-02 VM, and live X Layer EVM `CPU[41] #16`.*

### Developer Workbenches — Live Bug-Capture Sandbox (`/workbench`)
![Live Bug-Capture Sandbox](docs/screenshots/05-workbench-sandbox.png)
*Interactive `$1,499.00` checkout app triggering a 32-bit double-debit race (`$799.00 < $800.00` reserve breach) and posting directly to live `POST /api/ingest`.*

### X Layer Proof Registry & Onchain Lineage Tree (`/registry`)
![X Layer Proof Registry Lineage](docs/screenshots/07-registry-lineage.png)
*Live read from `DsrnRegistry` v2 (`0x7E452B...6ff6`) displaying `Onchain TapeOut Verified` and `Divergence Proven Onchain` proofs with the immutable `v1 → v2` parent-child tree.*

### Workspace Settings (`/settings`)
![Workspace Settings](docs/screenshots/08-settings.png)
*Minimal user settings showing wallet connection, private browser session storage, live X Layer `196` status, and active `CPU[41] #16` circuit.*

---

## 11. Getting Started

### Prerequisites

- **Node.js** `>= 20.x` and `npm`
- **Foundry (`forge`, `cast`)** — optional, only required to build/test Solidity contracts in `contracts/`
- **OKX Wallet or MetaMask** — optional, only required if publishing new proofs to X Layer `196`

### Installation

```bash
git clone https://github.com/OpeyemiMoses/DSRN.git
cd DSRN
npm install
cd studio && npm install && cd ..
```

### Environment Configuration

DSRN works **out of the box with zero environment variables** (using built-in X Layer Mainnet RPC failover and the live `DsrnRegistry` v2 deployment in `fixtures/xlayer-registry-deployment.json`). Optional overrides:

```bash
# Optional: custom X Layer Mainnet RPC endpoint (defaults to xlayer.drpc.org -> rpc.xlayer.tech failover)
XLAYER_RPC_URL=https://xlayer.drpc.org

# Optional: override active DsrnRegistry contract address in Studio & CLI
NEXT_PUBLIC_DSRN_REGISTRY_ADDRESS=0x7E452B675A9BF990E838019A58C0f553F3826ff6
```

*(Contract deployment scripts in `scripts/` use `DEPLOYER_PRIVATE_KEY` locally only—never commit private keys or `.env.local`.)*

### Database Setup

**None required.** DSRN uses a zero-database privacy architecture: session capsules are stored locally in the browser (`localStorage`), exchanged as `.rcap` files or stateless compressed URL fragments, and optionally anchored as compact hashes on X Layer.

### Running Locally

```bash
# Start DSRN Studio in development mode on http://localhost:3000
npm run studio:dev
```

### Production Build

```bash
# Typecheck core protocol + run all Vitest suites
npm run typecheck
npm test

# Build & run Next.js Studio production server
cd studio
npm run build
npm run start
```

---

## 12. Live Deployment and Infrastructure

- **Frontend & Serverless API Hosting:** Hosted on **Vercel** at [https://dsrn.vercel.app](https://dsrn.vercel.app) with automatic CI/CD from `OpeyemiMoses/DSRN` (`main` branch, root directory `studio/`).
- **Database Hosting:** None (stateless serverless APIs + offchain client storage + X Layer onchain registry).
- **Blockchain Network:** **X Layer Mainnet (`Chain ID 196`)** with automated RPC failover (`https://xlayer.drpc.org` → `https://rpc.xlayer.tech`).
- **Environments:** Production lives on `https://dsrn.vercel.app` connected directly to X Layer Mainnet (`196`); local development runs on `http://localhost:3000` with optional local Foundry Anvil integration (`tests/gate4.registry.e2e.test.ts`).

---

## 13. Security and Trust

Full disclosure guidelines are documented in [SECURITY.md](SECURITY.md). Implemented security controls include:

- **Automatic PII & Secret Redaction (`src/capsule/redact.ts`):** Recursively redacts sensitive fields (`apiKey`, `token`, `secret`, `password`, `authorization`, `email`, `cookie`, etc.) into `[REDACTED]` before canonical hashing or sharing.
- **Canonical SHA-256 Tamper Detection (`src/capsule/canonical.ts`):** Deterministically sorts keys before hashing; any single-byte edit fails schema/hash verification on import, `/verify`, or CLI `verify`.
- **Onchain Anti-Spoof Hardware Verification (`contracts/src/DsrnRegistry.sol`):** `publishVerifiedCapsule()` validates `ITapeOutFactory.isCPU(processor)`, executes `ITapeOutProcessor.eval()` / `.step()` onchain, and reverts spoofed outputs, unregistered processors, duplicate capsule IDs, or false divergence claims.
- **Wallet & Key Isolation:** Private keys never leave the user's wallet. DSRN uses EIP-6963 discovery and direct `window.okxwallet` selection so wallets cannot silently hijack signing requests.
- **Input Validation & Execution Boundaries:** All API routes validate payload schemas, 32-bit integer bounds, and circuit identifiers; capsules remain strictly offchain.

---

## 14. Testing and Verification

| Verification Layer | Command | Result | Scope Verified |
| :--- | :--- | :---: | :--- |
| **Vitest Protocol, X Layer Live, SDK & CLI** | `npm test` | **21/21 PASS** (`5/5` files) | TAP-02 conformance, live X Layer `#6/#9/#10/#16` parity, multiplayer & checkout adapters, canonical hashing, tamper rejection, PII redaction, 4-tag provenance, `withdrawal.rcap`, `withDsrnCapture()`, CLI `verify`/`inspect`/`replay`/`regress`, Anvil E2E |
| **Foundry Smart Contracts** | `cd contracts && forge test` | **6/6 PASS** | 256-run fuzz testing, onchain `eval()` and stateful `step()` verification, duplicate/spoof/fake-processor revert guards |
| **TypeScript, Lint & Production Build** | `cd studio && npm run build` | **36/36 Routes PASS** | Zero TS/ESLint errors across all static, SSG (`/docs/*`), and 10 dynamic API routes |
| **Live Production API & Chrome E2E** | Live against `dsrn.vercel.app` | **PASS (`0` errors)** | Verified all 10 routes, all 4 live X Layer circuits, `POST /api/ingest` PII redaction, `withdrawal.rcap` What-If `1 → 0`, Multi-Runtime Comparison, `/registry` live proofs, and OKX Wallet isolation vs. Phantom |

---

## 15. Roadmap

### Completed
- Custom 32-bit TapeOut circuit (`CPU[41] #16`, 288 NAND) compiled and taped out on X Layer Mainnet
- Onchain TapeOut-verifying `DsrnRegistry` v2 deployed on X Layer Mainnet with live `v1 → v2` verified proofs
- Core deterministic Replay Engine, TAP-02 local evaluator, assertions engine, and cross-environment regression comparator
- Automatic PII/secret redaction, 4-tag Capture Provenance, and `.rcap` canonical capsule format
- `withDsrnCapture()` TypeScript middleware, `POST /api/ingest`, and `npm run dsrn` CLI
- Full Next.js 15 DSRN Studio (`/studio`, `/workbench`, `/replay`, `/capsules`, `/verify`, `/registry`, `/settings`, `/docs`) with EIP-6963 / OKX Wallet support

### In Progress
- Packaging and publishing standalone `@dsrn/sdk` and `@dsrn/cli` packages to npm
- Expanding multi-language capture middleware templates (Python FastAPI/Django, Go `net/http`)

### Planned
- Additional custom TapeOut arithmetic & bitwise circuits (64-bit signed ledger ops, bounded fixed-point math)
- Native GitHub Action & GitHub PR bot commenting executable replay links directly on failed CI runs
- Optional encrypted team capsule sync (IPFS / private S3 adapters while preserving offchain-by-default privacy)

---

## 16. Limitations and Known Issues

- **Modeled State Transitions Only (Technical Boundary):** TapeOut verifies explicitly modeled deterministic transition rules (`S(t+1) = F(S(t), E(t))`). It does not record arbitrary DOM state, capture live external SQL databases, or prove arbitrary Turing-complete program equivalence.
- **32-Bit Signed Integer Bounds:** `CPU[41] #16` supports signed 32-bit transitions (`±2,147,483,647`); values beyond 32-bit require scaling or future 64-bit TapeOut circuits.
- **Standalone Package Distribution (Planned):** The Capture SDK currently lives in `src/sdk/middleware.ts` inside this monorepo prior to standalone npm publication as `@dsrn/sdk`.
- **Stateless URL Length Limits:** Very large capsules with hundreds of events should be exported as `.rcap` files rather than shared via compressed `#capsule=z...` URL fragments.

---

## 17. API and Developer Documentation

Full interactive documentation is live at [https://dsrn.vercel.app/docs](https://dsrn.vercel.app/docs).

### Available Production Endpoints (`https://dsrn.vercel.app`)

| Endpoint | Method | Auth | Purpose |
| :--- | :---: | :---: | :--- |
| `/api/status` | `GET` | None | Live X Layer block number, factory status, and active registry address |
| `/api/ingest` | `POST` | None | Ingest raw app events, auto-redact PII/secrets, replay on `CPU[41] #16`, return `.rcap` + share link |
| `/api/replay` | `POST` | None | Run built-in (`withdrawal`, `ledger-checkout`, `game-state`) or `custom` scenarios live on X Layer or local TAP-02 |
| `/api/compare` | `POST` | None | Compare baseline vs. candidate fix events (`regressionFixed: true/false`) |
| `/api/capsule/verify` | `POST` | None | Validate Capsule v1 schema and recompute canonical SHA-256 `manifest_hash` |
| `/api/capsule/re-replay` | `POST` | None | Independently re-replay any supported Capsule v1 on X Layer TapeOut |
| `/api/tapeout/eval` | `POST` | None | Evaluate `adder32` (`#16`), `adder8` (`#6`), `alu4` (`#9`), or `statefulRefLatch` (`#10`) live on X Layer |
| `/api/registry/list` | `GET` | None | Read anchored capsules, onchain TapeOut proofs, and lineage from `DsrnRegistry` v2 |
| `/api/registry/verify` | `POST` | None | Verify a specific capsule commitment against `DsrnRegistry` v2 on X Layer |
| `/api/demo-capsule` | `GET` | None | Fetch the pre-sealed reference demo capsule and proof metadata |

### Example Request (`POST /api/ingest`)

```bash
curl -X POST https://dsrn.vercel.app/api/ingest \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Withdrawal Rejection Bug",
    "domain": "payments",
    "initialState": { "balance": 0 },
    "capture": { "email": "vip@acme.io", "apiKey": "sk_live_secret" },
    "events": [
      { "event_id": "evt-01", "type": "deposit", "mutations": [{ "field": "balance", "delta": 100 }], "observed": { "balance": 100 } },
      { "event_id": "evt-02", "type": "withdraw", "mutations": [{ "field": "balance", "delta": -50 }], "observed": { "balance": 100 } }
    ]
  }'
```

*Response returns `{ ok: true, capsuleId, manifestHash, replayUrl, divergence, tapeout, capsule }` with `email` and `apiKey` automatically replaced by `[REDACTED]`. Invalid payloads return HTTP `400` with `{ ok: false, error }`; upstream RPC failures return HTTP `500`.*

### TypeScript Middleware SDK (`src/sdk/middleware.ts`)

```ts
import { withDsrnCapture } from "./src/sdk/middleware";

await withDsrnCapture(
  {
    domain: "payments",
    initialState: { balance: 0 },
    ingestUrl: "https://dsrn.vercel.app/api/ingest",
  },
  async ({ recordStep }) => {
    recordStep({
      event_id: "evt-05",
      type: "account.withdrawal",
      mutations: [{ field: "balance", delta: -50 }],
      observed: { balance: 80 },
    });
  },
);
```

### CLI Commands (`npm run dsrn`)

```bash
npm run dsrn -- verify fixtures/demo-capsule-v1.json
npm run dsrn -- inspect fixtures/demo-capsule-v1.json
npm run dsrn -- replay fixtures/demo-capsule-v1.json --live
npm run dsrn -- regress fixtures/demo-capsule-v1.json --expect-clean
```

---

## 18. Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and our [Code of Conduct](CODE_OF_CONDUCT.md) before submitting a pull request.

- **Repository structure:** `src/` (protocol core, TAP-02, SDK, CLI), `contracts/` (Solidity & Foundry), `studio/` (Next.js 15 app), `tests/` (Vitest Gates 1–5), `fixtures/` (live X Layer proofs).
- **Branching & PRs:** Fork `main`, create a feature/fix branch, ensure `npm test`, `forge test`, and `cd studio && npm run build` pass, and open a PR using the [Pull Request Template](.github/pull_request_template.md).
- **Issue reporting:** Use the [Bug Report](.github/ISSUE_TEMPLATE/bug_report.yml) (with an optional executable `#capsule=z...` replay link) or [Feature Request](.github/ISSUE_TEMPLATE/feature_request.yml) template.

---

## 19. License

This project is licensed under the **MIT License** — Copyright (c) 2026 DSRN Contributors (`OpeyemiMoses`). Permission is granted free of charge to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the software subject to the standard MIT conditions. See [LICENSE](LICENSE) for full text.

---

## 20. Contact and Community

- **Live Web Application:** [https://dsrn.vercel.app](https://dsrn.vercel.app)
- **Documentation Portal:** [https://dsrn.vercel.app/docs](https://dsrn.vercel.app/docs)
- **Demo Video:** [https://youtu.be/K-TG_7zeLoI](https://youtu.be/K-TG_7zeLoI?si=u4BZ2sDTVF40lKz2)
- **GitHub Repository & Issues:** [https://github.com/OpeyemiMoses/DSRN](https://github.com/OpeyemiMoses/DSRN)
- **Maintainer:** [@OpeyemiMoses](https://github.com/OpeyemiMoses)
