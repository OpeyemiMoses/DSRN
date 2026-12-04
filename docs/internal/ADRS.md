# DSRN Architecture Decision Records (ADRs)

---

## ADR-001: Direct Integration with TapeOut on X Layer Mainnet (Chain ID 196)
- **Status:** Accepted & Verified Live
- **Context:** TapeOut deploys native processor factories and circuit beacons directly on X Layer mainnet (`0x1f09DAeFA827f02CBb40967cc91b259763760761` and `0xf70d1ed4f62CF3780157B0b421b7E2F45bD0991C`).
- **Decision:** Call existing deployed TapeOut circuits directly on X Layer (`CPU[41] #6` 72-NAND 8-bit adder, `CPU[41] #9` 4-bit ALU, `CPU[2] #10` stateful `LATCH+REF`), verify every onchain result bit-for-bit against our local TAP-02 netlist evaluator (`src/tapeout/tap02.ts`), and encapsulate all byte-packing inside `src/tapeout/`.
- **Consequences:** Zero synthetic mocks; deterministic hardware parity pinned to real mainnet block numbers; bounded register transitions (`0..255`) are documented honestly as an architectural boundary.

---

## ADR-002: Offchain Replay Capsules with Compact Onchain Commitments
- **Status:** Accepted & Deployed (`0xbCfc88c7BcC4564C86e717CBC4297ba19652Fc20`)
- **Context:** Application event logs can contain sensitive business state and grow large. Putting raw logs onchain leaks private data and increases gas cost.
- **Decision:** Keep full Replay Capsule v1 JSON manifests offchain. Publish only `(capsuleIdBytes32, manifestHash, processor, circuitId, modelVersion, parentCapsuleId)` to `DsrnRegistry.sol` on X Layer.
- **Consequences:** Private payloads stay offchain; anchoring costs negligible OKB gas (~0.000056 OKB deploy); onchain records prove publication, identity, and lineage without claiming semantic correctness alone.

---

## ADR-003: Strict Reproducibility Classification Guardrails
- **Status:** Accepted & Enforced in Schema
- **Context:** Partial reconstructions are frequently overstated as "exact replays" in debugging tools.
- **Decision:** Enforce three levels (`exact`, `model-verified`, `cross-environment`) and reject `"exact"` in `validateCapsuleSchema()` whenever `reconstructed_fields` or `assumptions` is non-empty.
- **Consequences:** Guarantees epistemic honesty across every UI surface, CLI command, and API response.

---

## ADR-004: Domain-Neutral `GenericStateAdapter` & Language-Agnostic `POST /api/ingest`
- **Status:** Accepted & Verified Live
- **Context:** Hardcoding only one or two domain adapters restricts DSRN to demo apps and TypeScript-only teams.
- **Decision:** Provide `GenericStateAdapter` (`dsrn.custom-state.v1`) with arbitrary bounded numeric fields, declarative state assertions (`src/core/assertions.ts`), a 5-line TS Capture SDK (`src/sdk/`), and a raw JSON/NDJSON HTTP ingestion endpoint (`POST /api/ingest`) returning a live `replayUrl` and `markdownReport`.
- **Consequences:** Any language (Python, Go, Rust, Node, Bash) can emit executable Replay Capsules verified on X Layer TapeOut.

---

## ADR-005: Stateless Shareable Executable Links (`deflate-raw` + URL Hash Fragment)
- **Status:** Accepted & Verified Live
- **Context:** Adding a centralized database and user authentication adds operational liability and leaks private bug traces to third-party servers.
- **Decision:** Encode Replay Capsule v1 JSON into `/replay#capsule=z.<base64url(deflate-raw(json))>` using standard `CompressionStream` (browser) and `node:zlib` `deflateRawSync` (server). URL hash fragments are never sent in HTTP `GET` server logs.
- **Consequences:** Zero-database, privacy-preserving 1-click team sharing that works across incognito sessions and still undergoes full SHA-256 verification and live X Layer re-replay on load.
