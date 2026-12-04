# DSRN Operations & Deployment Runbook

---

## 1. Production Deployment (DSRN Studio on Vercel / Node 20+)

1. Set Root Directory to `studio` (or build from repo root with `externalDir: true` preserved in `studio/next.config.ts`).
2. Configure environment variables:
   - `NEXT_PUBLIC_DSRN_REGISTRY_ADDRESS=0xbCfc88c7BcC4564C86e717CBC4297ba19652Fc20`
   - Optional: `XLAYER_RPC_URL=https://xlayer.drpc.org`
3. **Never** set `DEPLOYER_PRIVATE_KEY` in Vercel or any web runtime environment. All user anchoring signs client-side via injected EIP-1193 wallets (OKX Wallet / MetaMask) on Chain ID `196`.
4. Build & start: `npm run typecheck && npm run build && npm run start`.

---

## 2. Smart Contract Deployment (`DsrnRegistry.sol` on X Layer Mainnet)

Current live deployment (`fixtures/xlayer-registry-deployment.json`):
- **Network:** X Layer Mainnet (`Chain ID 196`)
- **Contract:** `0xbCfc88c7BcC4564C86e717CBC4297ba19652Fc20`
- **Deploy Tx:** `0x164933a5694eed30e62e16c02e294ade553af5a51f36faa7536eb93415d8c62f` (Block `#77602699`)

To deploy a fresh instance if ever migrating:
```bash
# Use an isolated burner deployer funded with ~0.003 OKB in gitignored .env.local
npm run build:contracts && npm run test:contracts
npm run deploy:xlayer
npm run e2e:xlayer
```

---

## 3. Monitoring & Health Checks

- **Studio & X Layer Liveness:** Poll `GET /api/status`. Healthy response returns `ok: true`, `network.chainId === 196`, live `network.blockNumber`, and `registry.deployed === true`.
- **TapeOut Parity Check:** Periodic `POST /api/tapeout/eval` with `{ "circuit": "adder8", "a": 90, "b": 231, "cin": 0 }` must return `outputs.sum8 === 65` and `outputs.matchesBitForBit === true`.

---

## 4. Backups, Recovery & Rollback

- **Offchain Capsules:** Capsules live as portable `.capsule.json` files (and browser `localStorage` in Studio). Teams should commit regression `.capsule.json` files and generated `.test.ts` files into their own Git repositories.
- **Onchain Registry:** Immutable on X Layer mainnet (`196`). `DsrnRegistry` has no admin pause or upgrade proxy by design.
- **Studio Rollback:** Redeploy previous Git commit (`git checkout <sha>`) or instant Vercel rollback.
- **Contract Migration:** Deploy a new `DsrnRegistry`, update `NEXT_PUBLIC_DSRN_REGISTRY_ADDRESS`, and retain read-back support for legacy addresses via `/settings` or `/registry?address=0x...`.

---

## 5. Incident Response

| Incident | Diagnosis | Mitigation |
| :--- | :--- | :--- |
| `rpc.xlayer.tech` DNS or rate-limit failure | `GET /api/status` fails or times out | Verify `https://xlayer.drpc.org` is first in `fallback()` transport or override `XLAYER_RPC_URL`. |
| TapeOut live/local parity mismatch exception | `runReplay()` throws `TapeOut live/local mismatch` | Inspect `factoryIsSealed` and `circuitImplementation` via `npm run probe:xlayer`. Do not suppress the error; pin block or audit circuit implementation change. |
| Suspected compromised deployer key | Unexpected `CapsulePublished` events | Deployer key has **zero** privileged owner powers on `DsrnRegistry.sol` (permissionless registry). Drain remaining dust OKB to a fresh address and rotate `.env.local`. |
