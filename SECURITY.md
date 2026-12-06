# Security Policy

## Supported Versions

Security updates are maintained on the latest `main` branch and the live production deployment at [dsrn.vercel.app](https://dsrn.vercel.app).

| Component | Version / Deployment | Supported |
| :--- | :--- | :---: |
| DSRN Core, SDK, CLI & Studio | `main` (`dsrn.vercel.app`) | Yes |
| `DsrnRegistry` v2 (X Layer `196`) | `0x7E452B675A9BF990E838019A58C0f553F3826ff6` | Yes (Immutable Onchain) |
| Custom 32-bit Circuit (`CPU[41] #16`) | `0xEAB9f1FBa310DBFD80Cd2090679C80f155257f88` · `#16` | Yes (Immutable Onchain) |
| `DsrnRegistry` v1 (Legacy) | `0xbCfc88c7BcC4564C86e717CBC4297ba19652Fc20` | No (Deprecated) |

---

## Scope & Security Model

DSRN is designed with defense-in-depth across three layers:

1. **Privacy & Secret Redaction (`src/capsule/redact.ts`):** Replay Capsules are designed to stay offchain and automatically strip common PII and credential keys (`apiKey`, `token`, `secret`, `password`, `authorization`, `email`, `cookie`, etc.) before hashing and sharing.
2. **Cryptographic Integrity (`src/capsule/canonical.ts`):** Every Replay Capsule is canonically sorted and sealed with a SHA-256 `manifest_hash`. Any single-character modification is rejected during verification and import.
3. **Onchain Hardware Verification (`contracts/src/DsrnRegistry.sol`):** `publishVerifiedCapsule()` validates `ITapeOutFactory.isCPU(processor)` and executes `ITapeOutProcessor.eval()` / `.step()` directly on X Layer Mainnet, reverting spoofed outputs or fabricated divergence claims.

---

## Reporting a Vulnerability

**Please do not report security vulnerabilities through public GitHub issues.**

If you discover a security vulnerability in DSRN (including PII redaction bypasses, canonical hash collisions, XSS/injection in DSRN Studio, wallet provider spoofing, or smart-contract verification flaws):

1. Open a **Private Security Advisory** on GitHub:
   `https://github.com/OpeyemiMoses/DSRN/security/advisories/new`
2. Include:
   - A clear description of the vulnerability and affected files/contracts
   - Reproduction steps (or a redacted `.rcap` Replay Capsule if applicable)
   - Potential impact and any suggested remediation

### Response Expectations
- **Acknowledgment:** Within **48 hours**
- **Triage & Assessment:** Within **5 business days**
- **Fix & Coordinated Disclosure:** We will work with you to validate the fix before public disclosure and credit reporters who wish to be acknowledged.
