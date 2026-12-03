# DSRN — Deterministic State Replay Network

## Complete Product and Implementation Specification
## TapeOut × X Layer Accelerate Hackathon

**Product:** Deterministic State Replay Network (DSRN)  
**Positioning:** Universal developer infrastructure for reproducible software behavior.  
**First demonstration:** Multiplayer game-state desynchronization.  
**Hackathon submission deadline:** December 7, 2026, 23:59 UTC (confirm the event page for updates).

---

## 1. Product definition

DSRN captures complex application-state scenarios as portable, executable **Replay Capsules**. Developers can replay those scenarios in compatible environments, compare observed behavior against expected behavior and deterministic reference models, and preserve failures as reusable regression cases.

The multiplayer game is only the first demonstration. DSRN itself is domain-independent.

**Product principle:** A bug report should be something you can execute, not merely something you can read.

## 2. Hackathon integration decision

TapeOut already has a native X Layer deployment. The official TapeOut deployment table lists the X Layer processor factory at:

`0x1f09DAeFA827f02CBb40967cc91b259763760761`

The same deployment table lists the X Layer circuit beacon at:

`0xf70d1ed4f62CF3780157B0b421b7E2F45bD0991C`

DSRN should use TapeOut's X Layer deployment directly. Do not build a fake TapeOut integration on another chain and do not assume TapeOut circuits are only available on BNB Smart Chain.

X Layer network:
- Chain ID: `196`
- RPC: `https://rpc.xlayer.tech`
- Native gas token: `OKB`

The hackathon requires use of TapeOut circuits, contracts or onchain data on X Layer (or X Layer DeWEB). Its FAQ says not all functionality must run inside circuits and an existing TapeOut processor/circuit may be used.

**Important:** Verify the live X Layer factory state, processor availability, transistor costs and circuit-creation flow before selecting a processor or promising a new circuit deployment. The published TAP-02 circuit semantics are a Draft; use them as an implementation reference, and test the selected circuit against the actual deployed X Layer contracts.

## 3. MVP outcome

A judge must be able to complete this end-to-end journey:

1. Open DSRN Studio.
2. Load the built-in multiplayer desynchronization scenario.
3. Inspect the initial state and ordered event sequence.
4. Run the scenario through the reference model and the demo application adapter.
5. See the first divergent event and a human-readable explanation.
6. Create/export a Replay Capsule.
7. Publish its manifest commitment and TapeOut circuit reference to the DSRN Registry on X Layer.
8. Open the capsule record and verify the manifest hash.
9. Replay the same capsule again and see the same deterministic result.

The product must distinguish:
- **Observed:** directly captured from the application/runtime.
- **Reconstructed:** recreated from recorded state and events.
- **Assumed:** supplied as an explicit environmental assumption.

Never label a partial reconstruction as an exact replay.

## 4. First scenario: multiplayer game-state desynchronization

Create a small deterministic multiplayer simulation with two client views and one authoritative/shared state model.

Example scenario:
- Both clients begin with the same player and inventory state.
- A sequence of movement, pickup and inventory events is emitted.
- One client receives a duplicate or reordered event.
- Its local state diverges from the reference state.
- DSRN identifies the earliest event at which the states differ.

Keep the game simulation deliberately small. The purpose is to demonstrate reproducible state behavior, not to build a full game.

## 5. Replay Capsule v1

Use a versioned JSON format. Canonicalize the manifest before hashing (define and test one canonical JSON procedure; do not hash arbitrary pretty-printed JSON).

Suggested shape:

```json
{
  "format": "dsrn.replay-capsule",
  "version": "1.0.0",
  "capsule_id": "generated-uuid",
  "created_at": "ISO-8601",
  "scenario": {
    "type": "application-state",
    "domain": "game-state",
    "schema": "dsrn.game-state.v1"
  },
  "initial_state": {},
  "events": [
    {
      "sequence": 1,
      "event_id": "event-1",
      "type": "player.moved",
      "payload": {}
    }
  ],
  "environment": {
    "adapter": "dsrn-game-adapter",
    "adapter_version": "0.1.0",
    "runtime": "node",
    "runtime_version": "recorded-version"
  },
  "assertions": [],
  "expected": {},
  "observed": {},
  "reference_model": {
    "kind": "tapeout-circuit",
    "chain_id": 196,
    "processor": "0x...",
    "circuit_id": 0,
    "model_version": "1"
  },
  "reproducibility": {
    "level": "model-verified",
    "observed_fields": [],
    "reconstructed_fields": [],
    "assumptions": []
  },
  "integrity": {
    "hash_algorithm": "sha256",
    "manifest_hash": "0x..."
  }
}
```

This is a starting schema, not a frozen standard. Keep large traces and private payloads offchain. Do not place secrets, credentials, private user data or full raw application state on X Layer.

## 6. Architecture

### A. DSRN Studio
Web interface for loading scenarios, inspecting event traces, replaying, comparing and verifying capsules.

### B. Capsule SDK / scenario adapter
A small TypeScript SDK for the first demo. It captures the normalized initial state, ordered events, environment metadata and assertions. Keep the adapter interface domain-neutral.

### C. Replay engine
Runs the ordered event sequence against:
- the demo application's implementation; and
- the deterministic reference model.

It emits per-event state snapshots and a divergence report.

### D. TapeOut adapter
Encodes the selected model inputs into TapeOut's required bit/byte representation, calls the selected X Layer processor's `eval` or `step` method, decodes outputs and records the circuit identity.

TapeOut circuit model:
`S(t+1) = F(S(t), E(t))`

Use `eval` for stateless circuits and `step` for circuits with LATCH state. Respect the deployed contract's actual semantics and byte packing. Bound input sizes and circuit execution complexity.

### E. Comparison engine
Compares normalized state after each event. Report:
- first divergent event;
- expected state;
- observed state;
- differing fields;
- assertion failures;
- reproducibility classification.

### F. X Layer DSRN Registry
A small Solidity contract on X Layer that records:
- capsule ID;
- canonical manifest hash;
- TapeOut chain ID, processor address, circuit ID and model version;
- publisher;
- version and parent capsule reference;
- timestamp/block provenance.

Store only commitments and compact metadata onchain. Payloads remain offchain. Add read functions and events so anyone can verify a published capsule.

## 7. X Layer contract behavior

Suggested minimal interface:

```solidity
function publishCapsule(
    bytes32 capsuleId,
    bytes32 manifestHash,
    address processor,
    uint256 circuitId,
    uint32 modelVersion,
    bytes32 parentCapsuleId
) external;

function getCapsule(bytes32 capsuleId)
    external
    view
    returns (/* publisher, manifestHash, processor, circuitId, modelVersion, parent, timestamp */);

event CapsulePublished(
    bytes32 indexed capsuleId,
    bytes32 indexed manifestHash,
    address indexed publisher,
    address processor,
    uint256 circuitId,
    uint32 modelVersion,
    bytes32 parentCapsuleId
);
```

Add duplicate-ID protection and explicit versioning. Do not make the contract claim that a replay is correct merely because a hash was published. The contract proves publication/provenance of the commitment; DSRN's verifier checks payload integrity and the TapeOut reference.

## 8. TapeOut technical constraints

TapeOut circuits are netlists composed of NAND, LATCH and REF records. A circuit beat evaluates from prior state and inputs to new state and outputs. LATCH introduces stored state across beats; REF invokes a referenced circuit with its own state block.

The TAP-02 specification is currently Draft. Its byte packing and evaluation details should be implemented behind a tested adapter rather than spread throughout the application.

Do not claim TapeOut can:
- capture arbitrary application state automatically;
- restore databases or third-party services;
- reproduce unrecorded clocks, randomness, network timing or concurrency;
- prove equivalence of arbitrary programs from a finite set of test vectors.

The Replay Engine and adapters handle environment capture/reconstruction. TapeOut supplies the deterministic computational reference for explicitly modelled transition rules.

## 9. Reproducibility levels

1. **Exact replay:** required state, inputs, dependencies and environmental conditions were captured and replayed in a compatible environment.
2. **Model-verified replay:** observed transitions were compared against the declared TapeOut reference model.
3. **Cross-environment comparison:** compatible implementations were run against the same capsule and their outputs compared.

The MVP should demonstrate level 2 reliably. Only claim level 1 if all required conditions are actually captured.

## 10. Suggested stack

Use the repository's existing stack if one exists. Otherwise, preferred MVP defaults:

- TypeScript
- Next.js for DSRN Studio
- Node.js replay engine and SDK
- Solidity + Foundry for the X Layer registry
- viem for EVM reads/writes
- X Layer mainnet RPC for the TapeOut deployment
- Offchain JSON capsule storage for the demo (local or simple object storage)
- Vitest for SDK, schema, replay and comparison tests
- Foundry tests for registry contract

Avoid adding a database, authentication system, indexing service or MCP server unless required for the working end-to-end journey.

## 11. Build sequence and acceptance gates

### Gate 1 — TapeOut proof of integration
- Confirm X Layer chain ID and factory address.
- Read processor count and enumerate available processors.
- Select or create a suitable circuit.
- Execute the circuit through the actual X Layer processor contract.
- Compare onchain output with a local reference implementation.
- Save chain ID, processor, circuit ID, inputs, outputs and block reference in a reproducible test.

**Do not proceed to UI polish until this gate passes.**

### Gate 2 — Replay core
- Define normalized scenario/event interfaces.
- Implement deterministic demo simulation.
- Implement replay loop and per-event snapshots.
- Implement first-divergence detection.
- Add deterministic regression tests.

### Gate 3 — Capsule format
- Validate capsule schema.
- Canonicalize and hash manifest.
- Export/import capsule.
- Verify hash after import.
- Classify observed/reconstructed/assumed data.

### Gate 4 — X Layer registry
- Implement and test registry.
- Deploy to X Layer.
- Publish a capsule commitment.
- Read it back and verify it matches the imported capsule.

### Gate 5 — Studio and demo
- Build the smallest polished user journey.
- Show replay trace, first divergence, circuit reference, X Layer transaction and capsule verification.
- Test from a fresh browser session.
- Record a demo video no longer than three minutes.

## 12. Definition of done

The MVP is complete only when all of these are true:

- [ ] A scenario can be loaded and replayed deterministically.
- [ ] The multiplayer demo produces a deliberate state divergence.
- [ ] DSRN identifies the first divergent event correctly.
- [ ] The reference transition is evaluated by a real TapeOut circuit on X Layer.
- [ ] The local evaluator and onchain TapeOut result match for the demo test vectors.
- [ ] A Replay Capsule can be exported and imported.
- [ ] The imported capsule passes manifest hash verification.
- [ ] The capsule commitment is published to the DSRN registry on X Layer.
- [ ] The registry record can be read back and independently checked.
- [ ] The interface clearly distinguishes observed, reconstructed and assumed data.
- [ ] The demo works without relying on mocked blockchain results.

## 13. Immediate next action

Start with Gate 1. Inspect the existing repository and available X Layer TapeOut processors/circuits. Do not assume the processor factory, transistor price, processor ownership or a suitable circuit without reading the live contracts. Then implement the smallest circuit-backed state transition and a test proving the local and onchain results agree.

---

## Research references

- X Layer TapeOut Accelerate requirements and FAQ: https://web3.okx.com/xlayer/build-x-series
- TapeOut TAP-10 deployment table (X Layer TapeOut factory and contracts): https://github.com/TapeOutProtocol/TAPs/blob/main/TAPs/TAP-10.md
- TapeOut TAP-02 circuit netlist and evaluation semantics (Draft): https://github.com/TapeOutProtocol/TAPs/blob/main/TAPs/TAP-02.md
- X Layer network RPC information: https://web3.okx.com/onchainos/dev-docs/xlayer/developer/rpc-endpoints/rpc-endpoints
- TapeOut ecosystem introduction: https://tapeapi.fun/docs/en/


---

## Product direction reminder

DSRN is universal developer infrastructure. The multiplayer game-state desynchronization scenario is the first demonstration only; it does not limit the product to games, transactions, or any single application domain.

The core workflow is:

**Capture → Package → Replay → Compare → Verify → Reuse**

TapeOut provides deterministic reference-model computation. X Layer provides onchain capsule identity, integrity commitments, versioning and provenance. DSRN connects these into a developer workflow.
