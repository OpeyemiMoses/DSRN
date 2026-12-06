<p align="center">
  <img src="studio/src/app/icon.svg" alt="DSRN Logo" width="72" height="72" />
</p>

<h1 align="center">DSRN — Deterministic State Replay Network</h1>

<p align="center">
  <strong>A bug report should be something you can execute, not merely something you can read.</strong>
</p>

<p align="center">
  <a href="https://dsrn.vercel.app"><img src="https://img.shields.io/badge/Live%20App-dsrn.vercel.app-F2A900?style=flat-square" alt="Live App" /></a>
  <a href="https://youtu.be/-jVELxHTaz4?si=ep067zXP7iOoUuOy"><img src="https://img.shields.io/badge/Demo%20Video-Watch%20on%20YouTube-E65B48?style=flat-square&logo=youtube&logoColor=white" alt="Demo Video" /></a>
  <a href="https://www.oklink.com/xlayer/tx/0xedfbe31ed0fffde7ab58c89e278aa71e16d287380dea67b631ddac989f5bf9fe"><img src="https://img.shields.io/badge/TapeOut%20Circuit-CPU%5B41%5D%20%2316%20(32--bit%20288%20NAND)-25B47A?style=flat-square" alt="DSRN TapeOut Circuit #16" /></a>
  <a href="https://www.oklink.com/xlayer/address/0x7E452B675A9BF990E838019A58C0f553F3826ff6"><img src="https://img.shields.io/badge/DsrnRegistry%20v2-X%20Layer%20196-FFBD45?style=flat-square" alt="DsrnRegistry v2" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-A5A195?style=flat-square" alt="MIT License" /></a>
</p>

<p align="center">
  <a href="#demo-video">Demo Video</a> •
  <a href="#judges-guide-3-minute-walkthrough">Judges Guide</a> •
  <a href="#architecture">Architecture</a> •
  <a href="#onchain-verification-x-layer-mainnet-196">Onchain Proofs</a> •
  <a href="#quick-start-sdk--cli">SDK &amp; CLI</a> •
  <a href="#verification--test-evidence">Tests</a>
</p>

---

**DSRN (Deterministic State Replay Network)** is universal developer infrastructure for reproducible software behavior built on **TapeOut** and **X Layer Mainnet (`Chain ID 196`)**.

Instead of debugging stateful production bugs from cropped screenshots and fragmented log snippets, DSRN captures ordered inputs and observed state transitions into portable, PII-redacted, SHA-256-sealed **Replay Capsules (`.rcap` / `dsrn.replay-capsule` v1.0.0)**, evaluates every transition against **DSRN's own taped-out 32-bit TapeOut circuit (`CPU[41] #16`, 288 NAND gates)**, pinpoints the exact first divergent step and failed invariant, lets engineers prove candidate fixes via **What-If Time-Travel (`1 → 0` divergences)**, and anchors **onchain TapeOut-verified divergence and parent→child fix-lineage proofs** inside `DsrnRegistry` v2 on X Layer.

- **Live Application:** [https://dsrn.vercel.app](https://dsrn.vercel.app)
- **Live Documentation:** [https://dsrn.vercel.app/docs](https://dsrn.vercel.app/docs)
- **Demo Video (3m 27s):** [https://youtu.be/-jVELxHTaz4](https://youtu.be/-jVELxHTaz4?si=ep067zXP7iOoUuOy)
- **Ecosystem:** [X Layer Build X Series (TapeOut Accelerate)](https://web3.okx.com/xlayer/build-x-series) · [TAP-02 Spec](https://github.com/TapeOutProtocol/TAPs/blob/main/TAPs/TAP-02.md) · [TAP-10 Spec](https://github.com/TapeOutProtocol/TAPs/blob/main/TAPs/TAP-10.md)

---

## Demo Video

Watch the full story walkthrough covering live `withDsrnCapture` TypeScript capture, automatic PII redaction, 4-tag Capture Provenance, `withdrawal.rcap`, multiplayer game desync, 32-bit enterprise checkout double-debits, `CPU[41] #16` onchain silicon parity, What-If patching, X Layer proof anchoring, and CI regression lock-in:

[![Watch the DSRN Demo Video](https://img.youtube.com/vi/-jVELxHTaz4/maxresdefault.jpg)](https://youtu.be/-jVELxHTaz4?si=ep067zXP7iOoUuOy)

> **Direct link:** [https://youtu.be/-jVELxHTaz4?si=ep067zXP7iOoUuOy](https://youtu.be/-jVELxHTaz4?si=ep067zXP7iOoUuOy)

---

## Why DSRN Exists

Modern software breaks in **state transitions** — duplicate payment webhooks, non-idempotent retries, race conditions, ledger drift, or multiplayer client desync.

| Traditional Bug Workflow | DSRN Executable Workflow |
| :--- | :--- |
| Prose, screenshots, and partial log snippets | Canonical, SHA-256-sealed **`.rcap` Replay Capsule** |
| Manual guessing of starting state & event order | Explicit initial state, ordered events, & **4-tag Capture Provenance** (`CAPTURED`, `RECONSTRUCTED`, `REDACTED`, `UNAVAILABLE`) |
| Sensitive tokens & emails leaked into tickets | **Automatic PII & secret redaction** before hashing or sharing |
| "Works on my machine" debates across teams | Bit-for-bit replay across **App Runtime**, **Local TAP-02 VM**, and **X Layer TapeOut `CPU[41] #16`** |
| No proof a fix eliminated the bug | **What-If Time-Travel (`1 → 0`)**, linked `v1 → v2` capsule lineage, onchain `DsrnRegistry` v2 proof, and CI regression gate |

---

## Core Innovations

1. **Custom Taped-Out 32-Bit Hardware Circuit (`CPU[41] #16`):** DSRN authored, compiled, and taped out its own **288-gate 32-bit Ripple-Carry State Transition Circuit** (`4 × REF(CPU[41] #6)`) live on X Layer Mainnet (Block `#77621218`), upgrading TapeOut state transitions from `0..255` counters to production 32-bit signed integers (`0..2,147,483,647`, e.g., dollar-cent balances up to `$21.47M`).
2. **Onchain TapeOut-Verifying Smart Contract (`DsrnRegistry` v2):** Unlike passive hash registries, `DsrnRegistry.publishVerifiedCapsule()` checks `ITapeOutFactory.isCPU(processor)` and **calls `ITapeOutProcessor.eval()` / `.step()` directly inside Solidity on X Layer** — reverting spoofed outputs or fabricated divergence claims — and stores an immutable `OnChainTapeOutProof` with parent→child fix lineage.
3. **Privacy-First Universal Developer Workflow:** Language-agnostic `POST /api/ingest`, 5-line `withDsrnCapture()` TypeScript middleware, automatic PII/secret redaction (`src/capsule/redact.ts`), stateless compressed `/replay#capsule=z...` share links, Multi-Runtime Comparison, EIP-6963 / direct OKX Wallet support, and CI regression CLI (`npm run dsrn`).

---

## Judges Guide (3-Minute Walkthrough)

> **Zero setup required:** No login, database, or wallet is needed to run live X Layer TapeOut replays, inspect circuits, test What-If fixes, or verify capsules. A wallet on X Layer (`196`) — such as **OKX Wallet** or MetaMask — is only needed if signing a new onchain anchor transaction.

1. **Execute `withdrawal.rcap` & Prove the Fix (`/replay`):**
   - Open [dsrn.vercel.app/replay](https://dsrn.vercel.app/replay) and click **`withdrawal.rcap`**.
   - Inspect **Event #5 (`evt-05-second-withdrawal`)** where `values.balance` diverges (`expected 30` vs `observed 80`) alongside Capture Provenance tags.
   - Open the **Cross-Env & Fix Regression** tab to see all three runtimes compared side-by-side (**Application Adapter**, **Local TAP-02 Reference VM**, and **X Layer EVM `CPU[41] #16`**).
   - Switch to **What-If Time-Travel**, click **Patch Faults** → **Run What-If Live on X Layer**, and watch **Divergent Steps flip `1 → 0`** and **Failed Assertions flip `2 → 0`** with a linked child fix capsule (`parent_capsule_id`).
   - Export `.rcap` or click **Copy Executable Replay Link** and open it in an incognito tab to confirm automatic SHA-256 verification and live re-replay.

2. **Trigger a Real 32-Bit Bug & Inspect All 4 Live Circuits (`/workbench`):**
   - Open [dsrn.vercel.app/workbench](https://dsrn.vercel.app/workbench) → **Live App Bug-Capture Sandbox**.
   - With **Build v1.0 · Race Bug ON**, click **Charge Checkout `−$350 (races ×2)`** to corrupt the `$1,499.00` (`149,900¢`) balance to `$799.00` and breach the `$800.00` reserve invariant.
   - Click **Capture & Verify Executable Bug Report** to call live `POST /api/ingest` against `CPU[41] #16` on X Layer, then click **Open in Replay Studio**.
   - Switch to **Multi-Circuit TapeOut Lab (4 Circuits)** to run live X Layer evaluations and verify local TAP-02 bit-for-bit parity on:
     - **DSRN `#16`** (32-bit Adder, `288 NAND`)
     - **`CPU[41] #6`** (8-bit Adder, `72 NAND`)
     - **`CPU[41] #9`** (4-bit ALU, `137 NAND`)
     - **`CPU[2] #10`** (Stateful `LATCH + REF` via `step()`, including onchain proof that `eval()` reverts with `has latch: use step`)

3. **Verify Live Onchain Proofs & Lineage (`/registry`):**
   - Open [dsrn.vercel.app/registry](https://dsrn.vercel.app/registry) (`0x7E452B675A9BF990E838019A58C0f553F3826ff6`).
   - Inspect the live **Onchain TapeOut Verified** and **Divergence Proven Onchain** badges and toggle **Lineage** view to inspect the verified `v1` Incident → `v2` Fix chain on X Layer Mainnet.

---

## Architecture

```mermaid
flowchart LR
    A["Any App Runtime<br/>(Node / Next.js / Python / Go)"] -->|"withDsrnCapture() or<br/>POST /api/ingest"| B["PII Auto-Redactor &<br/>4-Tag Provenance"]
    B --> C["Canonical Capsule (.rcap)<br/>SHA-256 Sealed"]
    C --> D["Deterministic Replay Engine<br/>(App vs TAP-02 vs EVM)"]
    D <-->|"eval() / step()"| E["X Layer Mainnet (196)<br/>TapeOut CPU[41] #16 (288 NAND)"]
    D --> F["DSRN Studio & What-If<br/>Patch 1 -> 0 · Lineage v1 -> v2"]
    F -->|"publishVerifiedCapsule()"| G["DsrnRegistry v2 (X Layer 196)<br/>Onchain TapeOut Proof + Lineage"]
    C --> H["CI Regression CLI<br/>npm run dsrn -- regress"]
```

### Repository Structure

```text
├── contracts/                  # Solidity 0.8.24 DsrnRegistry v2 + Foundry test suite
├── fixtures/                   # Live X Layer proof artifacts, circuit #16 netlist & demo capsules
├── scripts/                    # X Layer deployment, circuit #16 tapeout & E2E proof scripts
├── src/
│   ├── capsule/                # Schema v1, canonical JSON + SHA-256 hashing, PII redaction
│   ├── cli/                    # `npm run dsrn` CLI (verify, inspect, replay, regress)
│   ├── core/                   # Replay Engine, assertions, cross-env comparison, universal adapter
│   ├── demos/                  # Multiplayer Game Desync & Checkout Ledger reference scenarios
│   ├── registry/               # X Layer DsrnRegistry v2 ABI & viem client
│   ├── sdk/                    # Universal Capture SDK & withDsrnCapture() middleware
│   └── tapeout/                # TAP-02 netlist evaluator & live X Layer RPC adapter
├── studio/                     # Next.js 15 App Router web app (dsrn.vercel.app)
│   └── src/app/                # /, /studio, /workbench, /replay, /capsules, /verify, /registry, /docs, /api/*
└── tests/                      # Vitest Gates 1–5 (live X Layer Mainnet parity, SDK, CLI & E2E)
```

---

## Onchain Verification (X Layer Mainnet `196`)

All contracts and transactions below are **real, live X Layer Mainnet records** (zero mocked data):

| Artifact | Address / ID | Block | Explorer |
| :--- | :--- | :---: | :--- |
| **TapeOut ProcessorFactory (Official)** | `0x1f09DAeFA827f02CBb40967cc91b259763760761` | Live | [OKLink](https://www.oklink.com/xlayer/address/0x1f09DAeFA827f02CBb40967cc91b259763760761) |
| **TapeOut CircuitBeacon (Official)** | `0xf70d1ed4f62CF3780157B0b421b7E2F45bD0991C` | Live | [OKLink](https://www.oklink.com/xlayer/address/0xf70d1ed4f62CF3780157B0b421b7E2F45bD0991C) |
| **DSRN Custom 32-bit Circuit NFT** | `CPU[41]` `0xEAB9f1FBa310DBFD80Cd2090679C80f155257f88` · **`#16`** | `#77621218` | [`0xedfbe31e...5bf9fe`](https://www.oklink.com/xlayer/tx/0xedfbe31ed0fffde7ab58c89e278aa71e16d287380dea67b631ddac989f5bf9fe) |
| **DsrnRegistry v2 (Onchain Verifier)** | `0x7E452B675A9BF990E838019A58C0f553F3826ff6` | `#77621484` | [`0xed6f3083...52b271`](https://www.oklink.com/xlayer/tx/0xed6f30835002533025cea1ac8f64c4c503af068de3a348517997c6ebff52b271) |
| **Live Onchain Divergence Proof (`v1`)** | `CPU[41] #16` executed in Solidity (`verified=true, div=true`) | `#77621572` | [`0x89565d6b...83a537`](https://www.oklink.com/xlayer/tx/0x89565d6bfd46d044063776ec9243167b930d06b0b5fbcad36063f8146183a537) |
| **Live Onchain Linked Fix Proof (`v2`)** | Child of `v1` (`verified=true, div=false`) | `#77621577` | [`0xf370b3c8...bc3ec7`](https://www.oklink.com/xlayer/tx/0xf370b3c882340be9091c7ba9634ca15cf9d6efd1791664674f7a046249bc3ec7) |

### Independent Read-Only Verification (`cast`)

```bash
# 1. Inspect DSRN's taped-out 32-bit circuit #16 (nIn=65, nOut=36, nState=0, gateCount=288)
cast call 0xEAB9f1FBa310DBFD80Cd2090679C80f155257f88 \
  "circuitInfo(uint256)(uint32,uint32,uint32,uint32)" 16 \
  --rpc-url https://xlayer.drpc.org

# 2. Verify DsrnRegistry v2 version and anchored proof count
cast call 0x7E452B675A9BF990E838019A58C0f553F3826ff6 \
  "REGISTRY_VERSION()(string)" --rpc-url https://xlayer.drpc.org

cast call 0x7E452B675A9BF990E838019A58C0f553F3826ff6 \
  "capsuleCount()(uint256)" --rpc-url https://xlayer.drpc.org
```

---

## Quick Start, SDK & CLI

### Run Locally

```bash
git clone https://github.com/OpeyemiMoses/DSRN.git
cd DSRN
npm install
cd studio && npm install && npm run dev
# Studio runs at http://localhost:3000
```

### 5-Line Application Capture (`withDsrnCapture`)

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
      observed: { balance: 80 }, // App rejected valid withdrawal
    });
  },
);
```

### Language-Agnostic HTTP Ingest (`POST /api/ingest`)

Any backend (Python, Go, Rust, Java, Node.js) can send JSON events directly to `https://dsrn.vercel.app/api/ingest` and receive a redacted, SHA-256-sealed Replay Capsule, divergence report, and stateless shareable `/replay#capsule=z...` link.

### CLI & CI Regression Gate (`npm run dsrn`)

```bash
# Verify schema integrity, SHA-256 manifest hash, and X Layer registry record
npm run dsrn -- verify fixtures/demo-capsule-v1.json

# Inspect capsule metadata, assertions, and divergence summary
npm run dsrn -- inspect fixtures/demo-capsule-v1.json

# Re-replay live against X Layer TapeOut (or --local for offline TAP-02)
npm run dsrn -- replay fixtures/demo-capsule-v1.json --live

# CI regression check: exit code 0 when fix eliminates divergence, 1 on regression
npm run dsrn -- regress fixtures/demo-capsule-v1.json --expect-clean
```

---

## Verification & Test Evidence

| Suite | Command | Status | Coverage |
| :--- | :--- | :---: | :--- |
| **Vitest Protocol & Live X Layer Suite** | `npm test` | **21/21 PASS** | TAP-02 conformance, live X Layer `#6/#9/#10/#16` parity, multiplayer & checkout adapters, PII redaction, 4-tag provenance, `withdrawal.rcap`, `withDsrnCapture()`, CLI |
| **Foundry Smart Contracts** | `cd contracts && forge test` | **6/6 PASS** | `DsrnRegistry` v2 256-run fuzzing, onchain `eval()`/`step()` verification, anti-spoof & fake-processor revert guards |
| **Next.js Production Build** | `cd studio && npm run build` | **36/36 Routes PASS** | TypeScript strict check, ESLint, static & dynamic App Router routes + 10 live API routes |

---

## Honest Scope Boundaries

- **Deterministic State Models:** TapeOut evaluates explicitly modeled deterministic transition rules (`S(t+1) = F(S(t), E(t))`). DSRN does **not** record browser DOM trees, snapshot external SQL databases, or prove arbitrary Turing-complete program equivalence.
- **Explicit Provenance:** Every capsule distinguishes `CAPTURED`, `RECONSTRUCTED`, `REDACTED`, and `UNAVAILABLE` inputs/state and rejects dishonest `"exact"` reproducibility claims.
- **Offchain Privacy, Onchain Commitments:** Full capsule payloads remain offchain (local session, `.rcap` file, or compressed URL fragment). Only compact hashes, circuit references, lineage pointers, and hardware verification proofs are stored on X Layer.
- **RPC Resilience:** X Layer Mainnet reads automatically fail over between `https://xlayer.drpc.org` and `https://rpc.xlayer.tech`.

---

## Community, Security & License

- **Contributing:** See [CONTRIBUTING.md](CONTRIBUTING.md)
- **Code of Conduct:** See [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)
- **Security Policy:** See [SECURITY.md](SECURITY.md)
- **Issue Templates:** [Bug Report](.github/ISSUE_TEMPLATE/bug_report.yml) · [Feature Request](.github/ISSUE_TEMPLATE/feature_request.yml)
- **License:** [MIT License](LICENSE)
