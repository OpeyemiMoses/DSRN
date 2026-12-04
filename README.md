# DSRN — Deterministic State Replay Network

**Capture. Replay. Verify.** Universal developer infrastructure for reproducible software behavior, built for the **TapeOut × X Layer Accelerate Hackathon**.

> *A bug report should be something you can execute, not merely something you can read.*

Source of truth: [docs/DSRN.md](./docs/DSRN.md).

## Live X Layer Mainnet Deployment (Chain ID `196`)

| Component | Address / Transaction | Explorer |
| --- | --- | --- |
| **DSRN Registry (`DsrnRegistry.sol`)** | `0xbCfc88c7BcC4564C86e717CBC4297ba19652Fc20` | [OKLink Address](https://www.oklink.com/xlayer/address/0xbCfc88c7BcC4564C86e717CBC4297ba19652Fc20) |
| **Registry Deploy Tx** (block `#77602699`) | `0x164933a5694eed30e62e16c02e294ade553af5a51f36faa7536eb93415d8c62f` | [OKLink Tx](https://www.oklink.com/xlayer/tx/0x164933a5694eed30e62e16c02e294ade553af5a51f36faa7536eb93415d8c62f) |
| **Published Demo Capsule Tx** (block `#77602759`) | `0x6dd943f9eba31f34a79449b08043df83424db4972272e35d11b984ef1a5925c7` | [OKLink Tx](https://www.oklink.com/xlayer/tx/0x6dd943f9eba31f34a79449b08043df83424db4972272e35d11b984ef1a5925c7) |
| **TapeOut Processor Factory (UUPS proxy)** | `0x1f09DAeFA827f02CBb40967cc91b259763760761` | [OKLink Address](https://www.oklink.com/xlayer/address/0x1f09DAeFA827f02CBb40967cc91b259763760761) |
| **TapeOut Circuit Beacon** | `0xf70d1ed4f62CF3780157B0b421b7E2F45bD0991C` | [OKLink Address](https://www.oklink.com/xlayer/address/0xf70d1ed4f62CF3780157B0b421b7E2F45bD0991C) |
| **Primary Reference Circuit (`CPU[41]` `secp256k1`, `#6`)** | `0xEAB9f1FBa310DBFD80Cd2090679C80f155257f88` (`#6`, 72-gate 8-bit full adder with carry-in) | [OKLink Address](https://www.oklink.com/xlayer/address/0xEAB9f1FBa310DBFD80Cd2090679C80f155257f88) |

## Gate Status — All 5 Gates Verified Live

- **Gate 1 — TapeOut Proof of Integration:** Passing (`tests/gate1.xlayer.test.ts`, 8/8 tests live on X Layer `196`, zero mocks; proof snapshot in [fixtures/gate1-xlayer-proof.json](./fixtures/gate1-xlayer-proof.json)).
- **Gate 2 — Replay Core & Multiplayer Desync Demo:** Passing (`tests/gate2.replay.test.ts`, live X Layer `CPU[41] #6` evaluation across all 12 state transitions, pinpointing `event-4` duplicate-delivery desync, with strict `model-verified` provenance).
- **Gate 3 — Replay Capsule v1 Format & Verifier:** Passing (`tests/gate3.capsule.test.ts`, canonical JSON `dsrn-canonical-json-v1` + SHA-256 hashing, export/import round-trip, tamper detection, deterministic re-replay).
- **Gate 4 — X Layer DSRN Registry:** Deployed and verified live on X Layer mainnet (`0xbCfc88c7BcC4564C86e717CBC4297ba19652Fc20`, 6/6 Foundry tests, live E2E proof in [fixtures/xlayer-e2e-proof.json](./fixtures/xlayer-e2e-proof.json) and [fixtures/demo-capsule-v1.json](./fixtures/demo-capsule-v1.json)).
- **Gate 5 — DSRN Studio Web Application:** Built in `studio/` (Next.js 15 App Router, custom vector DSRN brand identity, live X Layer TapeOut replay & comparison studio, Replay Capsule v1 export/import & tamper verifier, live X Layer `DsrnRegistry` explorer & wallet publisher).

## Commands

```bash
# Run core + Solidity Foundry + Gates 1–4 live Vitest suites
npm run test:all

# Build & launch DSRN Studio web app
npm run studio:build
npm run studio:dev

# Deploy / run live X Layer E2E with a funded deployer key
DEPLOYER_PRIVATE_KEY=0x... npm run deploy:xlayer
DEPLOYER_PRIVATE_KEY=0x... npm run e2e:xlayer
```
