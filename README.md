# DSRN — Deterministic State Replay Network

Source of truth: [docs/DSRN.md](docs/DSRN.md) (TapeOut × X Layer Accelerate Hackathon).

## Gate Status

- **Gate 0 (Feasibility & Repo Setup):** Complete.
- **Gate 1 (Live TapeOut Integration on X Layer `196`):** Passing (`tests/gate1.xlayer.test.ts` — 8/8 tests live against X Layer mainnet, zero mocks).
- **Gate 2 (Replay Core & Multiplayer Desync Demo):** Passing (`tests/gate2.replay.test.ts` — live X Layer TapeOut `CPU[41] #6` evaluation, first-divergence detection at `event-4`, deterministic regression tests, strict reproducibility guardrails).
- **Gate 3 (Replay Capsule v1 Format & Verifier):** Passing (`tests/gate3.capsule.test.ts` — schema validation, canonical JSON + SHA-256 hashing, export/import round-trip, tamper detection, deterministic re-replay).
- **Gate 4 (X Layer DSRN Registry — Contract & Pre-Mainnet E2E):** Ready for live X Layer deployment (`contracts/src/DsrnRegistry.sol` compiles with 0 warnings, 6/6 Foundry tests pass, and `tests/gate4.registry.e2e.test.ts` verifies the full Capture → Live X Layer TapeOut Replay → Capsule v1 → Registry Publish → Read-Back → Verify → Re-Replay pipeline on local Anvil `chainId=196`). Live X Layer broadcast awaits a funded OKB wallet.
- **Gate 5 (DSRN Studio Frontend):** Built in `studio/` (Next.js 15 App Router + Tailwind CSS + `viem`) with 10 routes and 6 live API endpoints wired directly to X Layer TapeOut `CPU[41] #6` and `DsrnRegistry` (unmocked; shows unavailable integration state until `DsrnRegistry` is deployed with OKB).

## Verified X Layer Contracts (Chain ID `196`)

| Component | Address |
| --- | --- |
| Processor Factory (UUPS proxy) | `0x1f09DAeFA827f02CBb40967cc91b259763760761` |
| Factory Implementation (observed) | `0x336e9F0F4c3fEe7C8c803377e4DEA00293f4ae2a` |
| Circuit Beacon | `0xf70d1ed4f62CF3780157B0b421b7E2F45bD0991C` |
| Circuit Implementation | `0x977f217887E085D298Cb3819cDAD5A0ee35F29B2` |
| Primary Reference Circuit (`CPU[41]` `secp256k1`, `#6`) | `0xEAB9f1FBa310DBFD80Cd2090679C80f155257f88` (`#6`, 72-gate 8-bit full adder with carry-in) |
| Secondary Combinational Circuit (`CPU[41]`, `#9`) | `0xEAB9f1FBa310DBFD80Cd2090679C80f155257f88` (`#9`, 137-gate 4-bit ALU) |
| Stateful `REF` + `LATCH` Circuit (`CPU[2]`, `#10`) | `0xE0EF4FffD869cBD24b2F83E6d2d83109937E05ff` (`#10` -> `0xf044d395c91e77459e6b2155015e14f0dd9b349f` `#102`) |

## Commands

```bash
# Run core Gates 1–4 verification (TypeScript + Foundry + live X Layer Vitest)
npm run test:all

# Run DSRN Studio (Next.js frontend)
npm run studio:dev       # http://localhost:3000
npm run studio:build
npm run studio:typecheck

# Once funded with OKB on X Layer mainnet (~0.000056 OKB estimated gas):
DEPLOYER_PRIVATE_KEY=0x... npm run deploy:xlayer
DEPLOYER_PRIVATE_KEY=0x... npm run e2e:xlayer
```
