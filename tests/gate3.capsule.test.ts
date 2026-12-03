import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildCapsuleFromReplay,
  canonicalizeJson,
  capsuleIdToBytes32,
  exportCapsuleToFile,
  exportCapsuleToJson,
  hashCanonicalJson,
  importCapsuleFromFile,
  importCapsuleFromJson,
  validateCapsuleSchema,
  verifyAndReplayCapsule,
  verifyCapsule,
  type ReplayCapsuleV1,
} from "../src/capsule/index.js";
import { runReplay } from "../src/core/index.js";
import {
  createBuiltinMultiplayerDesyncScenario,
  type GameEventPayload,
  type MultiplayerGameState,
} from "../src/demos/multiplayerGame.js";
import { TapeOutXLayerAdapter } from "../src/tapeout/adapter.js";
import { loadPrimaryAdder8Circuit } from "../src/models/boundedCounterTransition.js";

describe("Gate 3 — Replay Capsule v1 schema, canonical hashing, import/export, and verification", () => {
  it("canonicalizes JSON deterministically regardless of key insertion order", () => {
    const a = { z: 1, nested: { b: true, a: [3, { y: "hi", x: 0 }] }, a: -0 };
    const b = { a: 0, nested: { a: [3, { x: 0, y: "hi" }], b: true }, z: 1 };

    expect(canonicalizeJson(a)).toBe(canonicalizeJson(b));
    expect(hashCanonicalJson(a)).toBe(hashCanonicalJson(b));
    expect(canonicalizeJson({ k: 1, omitted: undefined })).toBe('{"k":1}');

    expect(() => canonicalizeJson({ bad: Number.NaN })).toThrow(/non-finite/);
    expect(() => canonicalizeJson({ bad: Number.POSITIVE_INFINITY })).toThrow(
      /non-finite/,
    );

    const idBytes = capsuleIdToBytes32("550e8400-e29b-41d4-a716-446655440000");
    expect(idBytes).toMatch(/^0x[0-9a-f]{64}$/);
    expect(capsuleIdToBytes32(idBytes.toUpperCase())).toBe(idBytes);
  });

  it("packages a replay into Capsule v1, exports/imports via file, verifies manifest hash, and replays identically", async () => {
    const { adapter, initialState, events } =
      createBuiltinMultiplayerDesyncScenario();
    const xlayer = new TapeOutXLayerAdapter();
    const loadedAdder8 = await loadPrimaryAdder8Circuit(xlayer);

    const replay = await runReplay(adapter, initialState, events, {
      mode: "local-tap02",
      adapter: xlayer,
      loadedAdder8,
    });

    const capsule = buildCapsuleFromReplay<
      MultiplayerGameState,
      GameEventPayload
    >(replay, {
      capsuleId: "dsrn-demo-multiplayer-desync-v1",
      createdAt: "2026-12-03T22:40:00.000Z",
    });

    // Verify canonical hash & schema
    const check = verifyCapsule(capsule);
    expect(check.valid).toBe(true);
    expect(check.schemaValid).toBe(true);
    expect(check.hashMatches).toBe(true);
    expect(capsule.integrity.manifest_hash).toMatch(/^0x[0-9a-f]{64}$/);

    // Pretty-printed export and compact export must yield identical manifest hash after re-import
    const prettyJson = exportCapsuleToJson(capsule, { pretty: true });
    const compactJson = exportCapsuleToJson(capsule, { pretty: false });
    const fromPretty = importCapsuleFromJson(prettyJson);
    const fromCompact = importCapsuleFromJson(compactJson);
    expect(fromPretty.verification.computedHash).toBe(
      fromCompact.verification.computedHash,
    );

    // File export/import round-trip
    const tmpDir = mkdtempSync(join(tmpdir(), "dsrn-capsule-"));
    try {
      const filePath = join(tmpDir, "multiplayer-desync.capsule.json");
      exportCapsuleToFile(capsule, filePath);
      const imported = importCapsuleFromFile(filePath);
      expect(imported.verification.valid).toBe(true);
      expect(imported.capsule.capsule_id).toBe(capsule.capsule_id);
      expect(imported.capsule.reference_model.chain_id).toBe(196);
      expect(imported.capsule.reproducibility.level).toBe("model-verified");

      // Re-replay the imported capsule and verify deterministic match
      const replayed = await verifyAndReplayCapsule(
        imported.capsule as ReplayCapsuleV1<
          MultiplayerGameState,
          GameEventPayload
        >,
        adapter,
        {
          mode: "local-tap02",
          adapter: xlayer,
          loadedAdder8,
        },
      );

      expect(replayed.integrity.valid).toBe(true);
      expect(replayed.deterministicMatch).toBe(true);
      expect(replayed.expectedStateDiffs).toEqual([]);
      expect(replayed.observedStateDiffs).toEqual([]);
      expect(replayed.divergenceMatches).toBe(true);
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("detects tampering on imported capsules and rejects false 'exact' reproducibility claims", async () => {
    const { adapter, initialState, events } =
      createBuiltinMultiplayerDesyncScenario();
    const xlayer = new TapeOutXLayerAdapter();
    const loadedAdder8 = await loadPrimaryAdder8Circuit(xlayer);

    const replay = await runReplay(adapter, initialState, events, {
      mode: "local-tap02",
      adapter: xlayer,
      loadedAdder8,
    });
    const capsule = buildCapsuleFromReplay(replay);

    // Tamper with one observed field without updating manifest_hash
    const tampered = structuredClone(capsule);
    (
      tampered.observed as unknown as MultiplayerGameState
    ).clients.clientB.score = 99;

    const tamperedCheck = verifyCapsule(tampered);
    expect(tamperedCheck.schemaValid).toBe(true);
    expect(tamperedCheck.hashMatches).toBe(false);
    expect(tamperedCheck.valid).toBe(false);
    expect(() => importCapsuleFromJson(JSON.stringify(tampered))).toThrow(
      /Manifest hash mismatch/,
    );

    // Reject capsule that claims "exact" while having reconstructed_fields or assumptions
    const falseExact = structuredClone(capsule);
    falseExact.reproducibility.level = "exact";
    const schemaCheck = validateCapsuleSchema(falseExact);
    expect(schemaCheck.valid).toBe(false);
    if (!schemaCheck.valid) {
      expect(schemaCheck.errors.join(" ")).toContain(
        'reproducibility.level cannot be "exact"',
      );
    }
  });
});
