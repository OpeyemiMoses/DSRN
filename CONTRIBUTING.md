# Contributing to DSRN

Thank you for your interest in contributing to **DSRN — Deterministic State Replay Network**. Whether you are fixing a bug, adding a new TapeOut circuit adapter, improving Capture SDK ergonomics, or refining DSRN Studio, we welcome your contributions.

Please review our [Code of Conduct](CODE_OF_CONDUCT.md) before participating.

---

## Development Setup

### Prerequisites
- **Node.js** `>= 20.x` and `npm`
- **Foundry (`forge`, `cast`)** — only required if modifying Solidity contracts in `contracts/`

### 1. Clone & Install
```bash
git clone https://github.com/OpeyemiMoses/DSRN.git
cd DSRN
npm install
cd studio && npm install && cd ..
```

### 2. Run DSRN Studio Locally
```bash
cd studio
npm run dev
# Opens at http://localhost:3000
```

### 3. Run Verification Gates Before Opening a PR
All pull requests should pass the full verification suite:

```bash
# Core protocol, live X Layer TapeOut parity, PII redaction, provenance, SDK & CLI (Gates 1–5)
npm test

# Solidity smart contracts (requires Foundry)
cd contracts && forge test && cd ..

# Studio typecheck, lint & production build
cd studio && npm run build && cd ..
```

---

## Repository Architecture

| Directory | Purpose |
| :--- | :--- |
| `src/tapeout/` | TAP-02 netlist decoder/evaluator (`tap02.ts`), X Layer TapeOut RPC adapter (`adapter.ts`), circuit constants |
| `src/core/` | Deterministic Replay Engine (`replayEngine.ts`), assertions, cross-environment comparison, universal state adapter |
| `src/capsule/` | Replay Capsule v1 schema, canonical SHA-256 hashing, `.rcap` serialization, automatic PII/secret redaction (`redact.ts`) |
| `src/sdk/` | Language-agnostic capture helper and `withDsrnCapture()` middleware |
| `src/cli/` | `npm run dsrn` CLI (`verify`, `inspect`, `replay`, `regress`) |
| `src/registry/` | X Layer `DsrnRegistry` v2 ABI and viem client |
| `contracts/` | `DsrnRegistry.sol` (onchain TapeOut-verifying proof & lineage registry) + Foundry test suite |
| `studio/` | Next.js 15 App Router web app (`/studio`, `/workbench`, `/replay`, `/capsules`, `/verify`, `/registry`, `/docs`) |
| `tests/` | Vitest test gates (`gate1` through `gate5`) |

---

## Submitting Changes

1. **Fork & Branch:** Create a focused branch from `main` (e.g., `feat/python-sdk-redaction` or `fix/replay-diff-order`).
2. **Keep Scope Honest & Deterministic:** Never weaken canonical hashing, PII redaction guards, or Capture Provenance honesty rules (`CAPTURED`, `RECONSTRUCTED`, `REDACTED`, `UNAVAILABLE`).
3. **Include Executable Evidence (When Fixing State Bugs):** If your PR fixes a replay or transition bug, attach a `.rcap` Replay Capsule or Vitest regression test verifying `1 → 0` divergence.
4. **Conventional Commits:** Prefer clear commit messages (`feat(...)`, `fix(...)`, `docs(...)`, `test(...)`, `style(...)`).
5. **Open a Pull Request:** Fill out the PR template and link any related issue.

---

## Reporting Bugs

Use the [Bug Report template](.github/ISSUE_TEMPLATE/bug_report.yml). Whenever possible, attach a shareable DSRN Replay Link (`https://dsrn.vercel.app/replay#capsule=z...`) or exported `.rcap` capsule so maintainers can reproduce the issue deterministically in one click.
