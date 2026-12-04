import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildCapsuleFromReplay,
  redactSensitiveData,
  validateCapsuleSchema,
  verifyAndReplayCapsule,
  verifyCapsule,
} from "../src/capsule/index.js";
import { createWithdrawalReferenceScenario, runReplay } from "../src/core/index.js";
import {
  compareEnvironments,
  createCapsuleRecorder,
  resolveAdapterForCapsule,
  withDsrnCapture,
} from "../src/sdk/index.js";
import {
  loadDsrnAdder32Circuit,
  loadPrimaryAdder8Circuit,
} from "../src/models/boundedCounterTransition.js";
import { TapeOutXLayerAdapter } from "../src/tapeout/adapter.js";

describe("Gate 5 — Universal Capture SDK, Assertions, Cross-Environment Comparison & CLI", () => {
  it("captures any custom domain in 5 lines with user-defined assertions and detects invariant failures live on X Layer", async () => {
    const xlayer = new TapeOutXLayerAdapter();
    const loadedAdder32 = await loadDsrnAdder32Circuit(xlayer);

    const recorder = createCapsuleRecorder({
      domain: "billing-engine",
      name: "Enterprise 32-bit subscription credit ledger (cents)",
      description: "Verifies real 32-bit dollar-cent balance never drops below $800.00 reserve on DSRN CPU[41] #16",
      initialState: { creditsCents: 149900, invoices: 0 },
      assertions: [
        {
          id: "reserve-floor",
          description: "Credits must remain >= 80,000 cents ($800.00)",
          field: "creditsCents",
          op: "gte",
          value: 80000,
        },
      ],
    });

    recorder
      .record({
        event_id: "inv-1",
        type: "invoice.settled",
        mutations: [
          { field: "creditsCents", delta: -20000 },
          { field: "invoices", delta: 1 },
        ],
      })
      .record({
        event_id: "inv-2",
        type: "invoice.settled",
        mutations: [{ field: "creditsCents", delta: -35000 }],
        // Observed bug: billing worker double-deducted, leaving 59,900 cents ($599) instead of 94,900 cents ($949)
        observed: { creditsCents: 59900 },
      });

    const { capsule, replay } = await recorder.finalize({
      mode: "xlayer-live",
      adapter: xlayer,
      loadedAdder32,
    });

    expect(capsule.scenario.schema).toBe("dsrn.custom-state.v1");
    expect(capsule.reference_model.circuit_id).toBe(16);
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
      loadedAdder32,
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
        loadedAdder32,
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

  it("wraps async application handlers with withDsrnCapture() middleware (always & on-error policies)", async () => {
    // 1. Always-capture policy catches state drift and emits canonical Replay Capsule v1
    const res1 = await withDsrnCapture(
      {
        domain: "checkout-middleware",
        name: "Express checkout handler",
        initialState: { balance: 100 },
        assertions: [
          {
            id: "min-bal",
            description: "Balance must stay >= 50",
            field: "balance",
            op: "gte",
            value: 50,
          },
        ],
        mode: "local-tap02",
        capturePolicy: "always",
      },
      async ({ recordStep }) => {
        recordStep({
          event_id: "mw-1",
          type: "checkout.debited",
          mutations: [{ field: "balance", delta: -30 }],
          observed: { balance: 40 }, // simulated double-debit bug
        });
        return { charged: 30 };
      },
    );

    expect(res1.captured).toBe(true);
    expect(res1.result).toEqual({ charged: 30 });
    expect(res1.hasDivergence).toBe(true);
    expect(res1.capsule).toBeDefined();
    expect(verifyCapsule(res1.capsule!).valid).toBe(true);

    // 2. on-error policy skips capture on clean success, captures automatically on thrown exception
    const resClean = await withDsrnCapture(
      {
        domain: "checkout-middleware",
        name: "Clean handler",
        initialState: { balance: 100 },
        mode: "local-tap02",
        capturePolicy: "on-error",
      },
      async ({ recordStep }) => {
        recordStep({
          event_id: "mw-ok",
          type: "wallet.credit",
          mutations: [{ field: "balance", delta: 10 }],
        });
        return "ok";
      },
    );
    expect(resClean.captured).toBe(false);
    expect(resClean.result).toBe("ok");

    const resThrown = await withDsrnCapture(
      {
        domain: "checkout-middleware",
        name: "Throwing handler",
        initialState: { balance: 50 },
        mode: "local-tap02",
        capturePolicy: "on-error",
      },
      async ({ recordStep }) => {
        recordStep({
          event_id: "mw-err",
          type: "wallet.overdraft",
          mutations: [{ field: "balance", delta: -20 }],
          observed: { balance: 10 },
        });
        throw new Error("Simulated checkout invariant crash");
      },
    );
    expect(resThrown.captured).toBe(true);
    expect(resThrown.error).toBeInstanceOf(Error);
    expect(resThrown.hasDivergence).toBe(true);
    expect(resThrown.capsule?.scenario.domain).toBe("checkout-middleware");
  }, 45_000);

  it("redacts sensitive PII/secret fields, enforces 4-tag provenance honesty, and runs the withdrawal.rcap reference scenario on CPU[41] #16", async () => {
    // 1. PII / secret auto-redaction
    const { sanitized, redactedPaths } = redactSensitiveData({
      domain: "wallet-service",
      customerId: "cust_live_8812",
      headers: {
        authorization: "Bearer sk_live_secret_token",
        apiKey: "key_999",
      },
      user: {
        email: "alice@example.com",
        balance: 80,
      },
    });
    expect(redactedPaths).toEqual(
      expect.arrayContaining([
        "customerId",
        "headers.authorization",
        "headers.apiKey",
        "user.email",
      ]),
    );
    expect((sanitized as Record<string, unknown>).customerId).toBe("[REDACTED]");
    expect(
      ((sanitized as Record<string, unknown>).user as Record<string, unknown>)
        .balance,
    ).toBe(80);

    // 2. withdrawal.rcap reference scenario ($0 -> +$100 -> -$30 -> +$10 -> $80 -> -$50)
    const { adapter, initialState, events } = createWithdrawalReferenceScenario();
    const xlayer = new TapeOutXLayerAdapter();
    const loadedAdder32 = await loadDsrnAdder32Circuit(xlayer);

    const replay = await runReplay(adapter, initialState, events, {
      mode: "local-tap02",
      adapter: xlayer,
      loadedAdder32,
    });

    expect(replay.referenceModel.circuit_id).toBe(16);
    expect(replay.divergence.hasDivergence).toBe(true);
    expect(replay.divergence.firstDivergentSequence).toBe(5);
    expect(replay.divergence.firstDivergentEventId).toBe(
      "evt-05-second-withdrawal",
    );
    expect(replay.finalExpectedState.values.balance).toBe(30);
    expect(replay.finalObservedState.values.balance).toBe(80);
    expect(
      replay.divergence.failedAssertions.some(
        (a) => a.id === "second-withdrawal-accepted",
      ),
    ).toBe(true);

    const capsule = buildCapsuleFromReplay(replay, {
      capsuleId: "withdrawal-ref-test",
    });
    expect(verifyCapsule(capsule).valid).toBe(true);
    expect(
      (capsule.reproducibility.redacted_fields ?? []).some((f) =>
        f.includes("capture.customerId"),
      ),
    ).toBe(true);
    expect(
      (capsule.reproducibility.unavailable_fields ?? []).some((f) =>
        f.includes("external.gatewayResponse"),
      ),
    ).toBe(true);

    // 3. Schema must reject false "exact" claim when redacted or unavailable fields exist
    const falseExact = structuredClone(capsule);
    falseExact.reproducibility.level = "exact";
    falseExact.reproducibility.reconstructed_fields = [];
    const schemaCheck = validateCapsuleSchema(falseExact);
    expect(schemaCheck.valid).toBe(false);
    if (!schemaCheck.valid) {
      expect(schemaCheck.errors.join(" ")).toContain("redacted_fields");
    }
  }, 45_000);
});
