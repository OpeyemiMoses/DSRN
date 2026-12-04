# DSRN Internal Engineering Handbook

> **Audience:** Internal DSRN maintainers and contributors. Keep secrets, deployer private keys (`.env.local`), and internal infrastructure procedures out of public docs and out of Git.

---

## 1. Repository Map

```text
dsrn/
├── contracts/                   # Foundry Solidity workspace (Solidity 0.8.24)
│   ├── src/DsrnRegistry.sol     # Mainnet capsule commitment & lineage registry
│   ├── test/DsrnRegistry.t.sol  # 6 unit + 256-run fuzz tests
│   └── script/DeployDsrnRegistry.s.sol
├── src/                         # Core TypeScript SDK, Engine, TapeOut & CLI
│   ├── core/                    # Domain-neutral replayEngine, comparison, assertions, genericAdapter
│   ├── capsule/                 # Replay Capsule v1 schema, canonical JSON, SHA-256, import/export
│   ├── tapeout/                 # X Layer TapeOut constants, TAP-02 local evaluator, RPC adapter
│   ├── models/                  # Bounded 8-bit counter transition over CPU[41] #6
│   ├── registry/                # DsrnRegistry ABI & viem client
│   ├── sdk/                     # Universal 5-line createCapsuleRecorder & Level-3 compareEnvironments
│   ├── cli/                     # Executable regression CLI (`npm run dsrn`)
│   └── demos/                   # Built-in reference adapters (multiplayerGame, ledgerCheckout)
├── studio/                      # Next.js 15.5 + React 19 + Tailwind 3.4 web studio & HTTP APIs
│   └── src/
│       ├── app/                 # UI routes & 10 server-side API route handlers
│       ├── components/          # Shared UI, Mascot, 3D Circuit, Oscilloscope, Docs shell
│       └── lib/                 # Studio state, wallet signing, share-link codec, log parser
├── tests/                       # Vitest integration & E2E suites (Gates 1–5)
├── fixtures/                    # Live X Layer proof artifacts & deployment manifest
└── docs/                        # DSRN.md, DESIGN.md, spec/, internal/
```

---

## 2. Local Development Setup

### Prerequisites
- Node.js `>= 20.18.0`, npm `>= 10.8`
- Foundry (`forge`, `anvil`, `cast`) installed at `~/.foundry/bin`

### Commands
```bash
# Install root + studio dependencies
npm install && (cd studio && npm install)

# Full verification (TypeScript + Foundry build/tests + Vitest Gates 1–5 live against X Layer)
npm run test:all

# Run DSRN Studio locally
cd studio && npm run dev        # Dev server
cd studio && npm run build && npx next start -p 3142   # Production server
```

---

## 3. Environment Variables

| Variable | Scope | Required | Default / Behavior |
| :--- | :--- | :--- | :--- |
| `DEPLOYER_PRIVATE_KEY` | CLI deploy/e2e scripts only (`.env.local`, `chmod 600`) | Only for mainnet writes | **Never commit, log, or expose to Next.js client bundles.** |
| `XLAYER_RPC_URL` | Server / CLI | Optional | Defaults to viem fallback: `https://xlayer.drpc.org` → `https://rpc.xlayer.tech` |
| `NEXT_PUBLIC_DSRN_REGISTRY_ADDRESS` | Studio server + browser | Optional | Falls back to `fixtures/xlayer-registry-deployment.json` (`0xbCfc88c7BcC4564C86e717CBC4297ba19652Fc20`) |

---

## 4. Engineering Invariants (Non-Negotiable)

1. **Zero Mocked Chain Data:** Never fabricate RPC responses, TapeOut circuit outputs, block numbers, registry records, or transaction hashes.
2. **Bit-for-Bit Parity Guard:** In `xlayer-live` mode, `runReplay()` executes both the onchain X Layer `eval()` call and the local TAP-02 netlist evaluator (`src/tapeout/tap02.ts`). Any single-bit mismatch throws immediately.
3. **Strict Reproducibility Guard:** `validateCapsuleSchema()` rejects `"exact"` whenever `reconstructed_fields` or `assumptions` is non-empty.
4. **RPC Batching Resilience:** `rpc.xlayer.tech` enforces ~10 calls/batch and occasional transient DNS drops. Keep `xlayer.drpc.org` prioritized in `fallback()` transport and cache immutable circuit metadata (`getCachedAdder8Circuit`).
5. **Tailwind v3.4 Pinning on Node 20.18:** Do not upgrade `studio/` to Tailwind v4 while running Node 20.18 (`magic-string` `ERR_REQUIRE_ESM`).
6. **Sticky Nav CSS Invariant:** Always use `overflow-x: clip` (never `overflow-x: hidden`) on `html, body` so `position: sticky` works across all browsers.

---

## 5. Testing Strategy

| Suite | Command | What It Verifies |
| :--- | :--- | :--- |
| Foundry Contracts | `npm run test:contracts` | `DsrnRegistry.sol` root publish, child lineage version increment, duplicate-ID revert, invalid-input revert, 256 fuzz runs |
| Gate 1 (TapeOut Live) | `npm run test:gate1` | X Layer Chain `196` factory/beacon reads, `CPU[41] #6`, `CPU[41] #9`, stateful `CPU[2] #10` (`step()` + `eval()` revert) |
| Gate 2 (Replay Core) | `npm run test:gate2` | Deterministic replay, first-divergence detection, sorted diffs, Multiplayer + Checkout Ledger + `GenericStateAdapter` |
| Gate 3 (Capsule v1) | `npm run test:gate3` | Key-order-independent canonicalization, SHA-256 import/export, tamper rejection, false-`exact` rejection |
| Gate 4 (Registry E2E) | `npm run test:gate4` | Live X Layer TapeOut + compiled `DsrnRegistry` on local Anvil (`chainId 196`) end-to-end |
| Gate 5 (SDK & CLI) | `npm run test:gate5` | `createCapsuleRecorder`, declarative assertions, Level-3 `compareEnvironments`, CLI `verify`/`inspect`/`replay`/`regress` |

---

## 6. Adapter Conformance Checklist

Every new `ScenarioAdapter<TState, TPayload>` implementation MUST:
1. Implement pure `cloneState()` with zero shared object references.
2. Call `ctx.evaluateAdder8()` (or another verified TapeOut model) inside `applyReference()` for all deterministic state transitions.
3. Return deterministic, sorted `AssertionResult[]` from `evaluateAssertions()`.
4. Accurately declare `observed_fields`, `reconstructed_fields`, `assumptions`, and `allConditionsCapturedForExactReplay` in `describeProvenance()`.
5. Pass `verifyAndReplayCapsule()` with `deterministicMatch === true` across both `xlayer-live` and `local-tap02` modes.
