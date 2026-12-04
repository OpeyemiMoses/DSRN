# Replay Capsule v1 Specification

- **Format Identifier:** `dsrn.replay-capsule`
- **Schema Version:** `1.0.0`
- **Canonicalization:** `dsrn-canonical-json-v1`
- **Digest Algorithm:** `sha256` (`0x`-prefixed 64 lowercase hex chars)
- **Implementation Reference:** `src/capsule/schema.ts`, `src/capsule/canonical.ts`, `src/capsule/capsule.ts`

---

## 1. Purpose

A Replay Capsule v1 is a self-contained, offchain, tamper-evident JSON artifact that captures an application-state incident or scenario so any compatible environment can replay it, compare observed behavior against expected transition rules, verify integrity, and reuse the case for regression testing.

> **Mandatory Accuracy Guardrail:** A valid SHA-256 manifest hash proves only that the capsule JSON has not been altered since sealing. It does **not** prove semantic correctness of the application or universal equivalence of arbitrary programs.

---

## 2. Top-Level Manifest Schema

| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `format` | `"dsrn.replay-capsule"` | Yes | Constant format discriminator |
| `version` | `"1.0.0"` | Yes | Semantic version of the capsule schema |
| `capsule_id` | `string` (non-empty) | Yes | Unique capsule identifier (UUID v4 or custom slug) |
| `parent_capsule_id` | `string \| null` | Yes | Links a child fix/regression capsule to its parent incident capsule |
| `created_at` | `string` (ISO-8601) | Yes | UTC timestamp of capsule generation |
| `scenario` | `ScenarioDescriptor` | Yes | `{ type, domain, schema, name?, description?, assertion_rules? }` |
| `initial_state` | `JsonObject` | Yes | Normalized starting state before `events[0]` |
| `events` | `NormalizedEvent[]` | Yes | Monotonically ordered events (`sequence = 1..N`, unique `event_id`) |
| `environment` | `ReplayEnvironmentMetadata` | Yes | `{ adapter, adapter_version, runtime, runtime_version }` |
| `assertions` | `AssertionResult[]` | Yes | Evaluated state assertions (`id`, `description`, `passed`, `path?`, `message?`) |
| `expected` | `JsonObject` | Yes | Final state computed by the declared reference model |
| `observed` | `JsonObject` | Yes | Final state observed from the application runtime |
| `divergence_summary` | `CapsuleDivergenceSummary` | Yes | `has_divergence`, `first_divergent_sequence`, `first_divergent_event_id`, `first_divergent_event_type`, `explanation`, `differing_fields` |
| `reference_model` | `ReferenceModelDescriptor` | Yes | `{ kind: "tapeout-circuit", chain_id: 196, processor, circuit_id, model_version, block_number?, circuit_implementation? }` |
| `reproducibility` | `ReproducibilityReport` | Yes | `{ level, observed_fields, reconstructed_fields, assumptions }` |
| `integrity` | `CapsuleIntegrity` | Yes | `{ hash_algorithm: "sha256", canonicalization: "dsrn-canonical-json-v1", manifest_hash }` |

---

## 3. Supported State Schemas

| Schema | Status | Adapter | State Representation |
| :--- | :--- | :--- | :--- |
| `dsrn.custom-state.v1` | **Available** | `GenericStateAdapter` (`src/core/genericAdapter.ts`) | Arbitrary bounded 8-bit numeric registers `values: Record<string, number>` (`0..255`), arbitrary ordered mutations, optional `fault` (`none`/`drop`/`duplicate`) or real `observed_values`, plus declarative `assertion_rules`. |
| `dsrn.ledger-checkout.v1` | **Available** | `LedgerCheckoutAdapter` (`src/demos/ledgerCheckout.ts`) | Authoritative + 2 checkout replica nodes (`balance`, `inventory`, `ordersProcessed`). |
| `dsrn.game-state.v1` | **Available** | `MultiplayerGameAdapter` (`src/demos/multiplayerGame.ts`) | Authoritative + 2 client views (`x`, `y`, `coins`, `items`, `score`). |

---

## 4. Canonicalization (`dsrn-canonical-json-v1`) & Manifest Hashing

1. Remove `integrity.manifest_hash`, preserving `integrity.hash_algorithm` and `integrity.canonicalization`.
2. Recursively serialize objects with UTF-16 lexicographically sorted keys (`Object.keys(v).sort()`), omitting `undefined` keys, preserving array element order, and using `JSON.stringify` primitives with zero whitespace.
3. Reject `NaN`, `Infinity`, `-Infinity`, and non-JSON types.
4. Compute `SHA-256` over UTF-8 bytes of the canonical string and format as `0x` + 64 lowercase hex chars.
5. Onchain registry key (`capsuleIdBytes32`): if `capsule_id` already matches `/^0[xX][0-9a-fA-F]{64}$/`, normalize to lowercase `0x...`; otherwise compute `0x + sha256(utf8(capsule_id))`.

---

## 5. Evidence Classifications & Strict Guardrails

Every capsule MUST explicitly classify data provenance:
- **Observed (`observed_fields`):** Directly captured from the application/runtime.
- **Reconstructed (`reconstructed_fields`):** Recreated deterministically from recorded state, events, and reference model.
- **Assumed (`assumptions`):** Explicit environmental boundaries (e.g., bounded 8-bit saturating arithmetic, sequential execution without hidden clocks or I/O).

**Enforced Schema Invariant (`src/capsule/schema.ts`):** `validateCapsuleSchema()` **rejects** any capsule claiming `reproducibility.level === "exact"` if `reconstructed_fields.length > 0` or `assumptions.length > 0`.

---

## 6. Versioning & Migration Policy

- Additive optional fields inside `scenario` or `reference_model` remain backward-compatible within `1.0.x`.
- Breaking structural changes to `events`, `integrity`, or canonicalization rules MUST increment `version` to `2.0.0` and retain a v1 verifier path so previously anchored X Layer commitments remain verifiable indefinitely.
