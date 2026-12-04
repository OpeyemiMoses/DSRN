import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { verifyAndReplayCapsule, verifyCapsule } from "../src/capsule/index.js";
import {
  compareEnvironments,
  createCapsuleRecorder,
  resolveAdapterForCapsule,
} from "../src/sdk/index.js";
import { loadPrimaryAdder8Circuit } from "../src/models/boundedCounterTransition.js";
import { TapeOutXLayerAdapter } from "../src/tapeout/adapter.js";

describe("Gate 5 — Universal Capture SDK, Assertions, Cross-Environment Comparison & CLI", () => {
  it("captures any custom domain in 5 lines with user-defined assertions and detects invariant failures live on X Layer", async () => {
    const xlayer = new TapeOutXLayerAdapter();
    const loadedAdder8 = await loadPrimaryAdder8Circuit(xlayer);

    const recorder = createCapsuleRecorder({
      domain: "billing-engine",
      name: "Subscription credit ledger",
      description: "Verifies credit balance never drops below minimum reserve",
      initialState: { credits: 60, invoices: 0 },
      assertions: [
        {
          id: "reserve-floor",
          description: "Credits must remain >= 25",
          field: "credits",
          op: "gte",
          value: 25,
        },
      ],
    });

    recorder
      .record({
        event_id: "inv-1",
        type: "invoice.settled",
        mutations: [
          { field: "credits", delta: -20 },
          { field: "invoices", delta: 1 },
        ],
      })
      .record({
        event_id: "inv-2",
        type: "invoice.settled",
        mutations: [{ field: "credits", delta: -10 }],
        // Observed bug: billing worker double-deducted, leaving 20 instead of 30 (violates >= 25 invariant!)
        observed: { credits: 20 },
      });

    const { capsule, replay } = await recorder.finalize({
      mode: "xlayer-live",
      adapter: xlayer,
      loadedAdder8,
    });

    expect(capsule.scenario.schema).toBe("dsrn.custom-state.v1");
    expect(replay.divergence.hasDivergence).toBe(true);
    expect(replay.divergence.firstDivergentSequence).toBe(2);
    expect(
      replay.divergence.failedAssertions.some((a) => a.id === "reserve-floor"),
    ).toBe(true);

    // Re-replay from serialized capsule preserves custom assertion rules
    const adapter = resolveAdapterForCapsule(capsule);
    const reReplay = await verifyAndReplayCapsule(capsule, adapter, {
      mode: "local-tap02",
      adapter: xlayer,
      loadedAdder8,
    });
    expect(reReplay.deterministicMatch).toBe(true);
    expect(
      reReplay.replayResult.divergence.failedAssertions.some(
        (a) => a.id === "reserve-floor",
      ),
    ).toBe(true);

    // Level 3 Cross-Environment Comparison: Original (buggy) vs Candidate Fix
    const comparison = await compareEnvironments({
      capsule,
      envALabel: "billing-v1.0 (buggy)",
      envBLabel: "billing-v1.1 (patched)",
      replayOptions: {
        mode: "local-tap02",
        adapter: xlayer,
        loadedAdder8,
      },
    });

    expect(comparison.regressionFixed).toBe(true);
    expect(comparison.envAReplay.divergence.hasDivergence).toBe(true);
    expect(comparison.envBReplay.divergence.hasDivergence).toBe(false);
    expect(comparison.childCapsule.parent_capsule_id).toBe(capsule.capsule_id);
    expect(comparison.childCapsule.reproducibility.level).toBe(
      "cross-environment",
    );
    expect(verifyCapsule(comparison.childCapsule).valid).toBe(true);
  }, 45_000);

  it("runs CLI commands (verify, inspect, replay, regress) cleanly with real capsules", async () => {
    const xlayer = new TapeOutXLayerAdapter();
    const loadedAdder8 = await loadPrimaryAdder8Circuit(xlayer);

    const recorder = createCapsuleRecorder({
      domain: "iot-controller",
      name: "Thermal safety controller",
      initialState: { tempC: 50 },
      assertions: [
        {
          id: "max-safe-temp",
          description: "Temperature must remain <= 75C",
          field: "tempC",
          op: "lte",
          value: 75,
        },
      ],
    });
    recorder.record({
      event_id: "heat-1",
      type: "heater.pulse",
      mutations: [{ field: "tempC", delta: 15 }],
      fault: "duplicate", // 50 + 30 = 80 > 75 -> fails invariant + diverges!
    });

    const { capsule } = await recorder.finalize({
      mode: "local-tap02",
      adapter: xlayer,
      loadedAdder8,
    });

    const dir = mkdtempSync(join(tmpdir(), "dsrn-cli-test-"));
    const capPath = join(dir, "iot.capsule.json");
    const fixPath = join(dir, "iot-fix.capsule.json");
    writeFileSync(capPath, JSON.stringify(capsule, null, 2), "utf8");

    try {
      const repoRoot = resolve(process.cwd());
      const tsxBin = resolve(repoRoot, "node_modules/.bin/tsx");
      const cliEntry = resolve(repoRoot, "src/cli/dsrn.ts");

      const inspectOut = execFileSync(tsxBin, [cliEntry, "inspect", capPath], {
        cwd: repoRoot,
        encoding: "utf8",
      });
      expect(inspectOut).toContain("iot-controller");
      expect(inspectOut).toContain("max-safe-temp");

      const replayOut = execFileSync(
        tsxBin,
        [cliEntry, "replay", capPath, "--local"],
        { cwd: repoRoot, encoding: "utf8" },
      );
      expect(replayOut).toContain("Deterministic Match: true");

      const regressOut = execFileSync(
        tsxBin,
        [cliEntry, "regress", capPath, "--local", "--write-fix", fixPath],
        { cwd: repoRoot, encoding: "utf8" },
      );
      expect(regressOut).toContain("Fix Verified: true");

      // The generated child fix capsule must pass --expect-clean!
      const cleanOut = execFileSync(
        tsxBin,
        [cliEntry, "regress", fixPath, "--expect-clean", "--local"],
        { cwd: repoRoot, encoding: "utf8" },
      );
      expect(cleanOut).toContain("PASS");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 45_000);
});
