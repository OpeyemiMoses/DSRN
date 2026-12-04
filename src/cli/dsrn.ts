#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  createPublicClient,
  fallback,
  http,
  type Address,
} from "viem";
import {
  capsuleIdToBytes32,
  importCapsuleFromFile,
  verifyAndReplayCapsule,
  verifyCapsule,
} from "../capsule/index.js";
import { DsrnRegistryClient } from "../registry/client.js";
import { xLayer } from "../tapeout/constants.js";
import {
  compareEnvironments,
  resolveAdapterForCapsule,
} from "../sdk/index.js";

function usage(): void {
  console.log(`
DSRN CLI — Deterministic State Replay Network (TapeOut × X Layer)

Usage:
  npm run dsrn -- verify  <capsule.json> [--registry 0x...]
  npm run dsrn -- replay  <capsule.json> [--local | --live]
  npm run dsrn -- regress <capsule.json> [--expect-clean] [--write-fix <out.json>] [--local | --live]
  npm run dsrn -- inspect <capsule.json>

Commands:
  verify   Validate Capsule v1 schema, recompute canonical SHA-256 hash, and check X Layer DsrnRegistry
  replay   Re-execute the capsule against TapeOut CPU[41] #6 (X Layer live or local TAP-02) and verify determinism
  regress  Run Level-3 cross-environment regression (Original vs Candidate Fix); CI exit code 0 on pass, 1 on failure
  inspect  Print provenance breakdown (Observed / Reconstructed / Assumed), assertions, and lineage
`);
}

function getFlagValue(args: string[], flag: string): string | undefined {
  const idx = args.indexOf(flag);
  if (idx === -1 || idx + 1 >= args.length) return undefined;
  return args[idx + 1];
}

function loadDefaultRegistryAddress(): Address | null {
  const fromEnv = process.env.NEXT_PUBLIC_DSRN_REGISTRY_ADDRESS;
  if (fromEnv && /^0x[0-9a-fA-F]{40}$/.test(fromEnv)) return fromEnv as Address;
  const fixturePath = resolve(
    process.cwd(),
    "fixtures/xlayer-registry-deployment.json",
  );
  if (existsSync(fixturePath)) {
    try {
      const parsed = JSON.parse(readFileSync(fixturePath, "utf8")) as {
        registryAddress?: string;
      };
      if (
        parsed.registryAddress &&
        /^0x[0-9a-fA-F]{40}$/.test(parsed.registryAddress)
      ) {
        return parsed.registryAddress as Address;
      }
    } catch {
      // ignore
    }
  }
  return null;
}

async function main() {
  const [, , command, fileArg, ...rest] = process.argv;
  if (!command || command === "-h" || command === "--help" || !fileArg) {
    usage();
    process.exit(command ? 0 : 1);
  }

  const filePath = resolve(process.cwd(), fileArg);
  const raw = readFileSync(filePath, "utf8");
  const parsedJson = JSON.parse(raw) as unknown;

  if (command === "verify") {
    const report = verifyCapsule(parsedJson);
    console.log("Capsule File:", filePath);
    console.log("Schema Valid:", report.schemaValid);
    console.log("SHA-256 Match:", report.hashMatches);
    console.log("Manifest Hash:", report.computedHash ?? "N/A");
    if (!report.valid) {
      console.error("Errors:", report.errors.join("; "));
      process.exit(1);
    }

    const capsule = importCapsuleFromFile(filePath).capsule!;
    const registryArg = getFlagValue(rest, "--registry");
    const registryAddress = (registryArg as Address | undefined) ?? loadDefaultRegistryAddress();

    if (registryAddress) {
      console.log(`Checking X Layer DsrnRegistry (${registryAddress})...`);
      const publicClient = createPublicClient({
        chain: xLayer,
        transport: fallback([
          http("https://xlayer.drpc.org"),
          http("https://rpc.xlayer.tech"),
        ]),
      });
      const client = new DsrnRegistryClient({
        address: registryAddress,
        publicClient,
      });
      const chainRes = await client.verifyCapsuleAgainstRegistry(capsule);
      console.log("Onchain Exists:", chainRes.existsOnChain);
      console.log("Onchain Verified:", chainRes.verified);
      if (chainRes.onChainRecord) {
        console.log("Publisher:", chainRes.onChainRecord.publisher);
        console.log("Block:", chainRes.onChainRecord.blockNumber.toString());
        console.log("Version:", `v${chainRes.onChainRecord.capsuleVersion}`);
      }
      if (registryArg && !chainRes.verified) {
        console.error("Onchain verification failed:", chainRes.errors.join("; "));
        process.exit(1);
      }
    }
    console.log("VERIFICATION PASSED.");
    return;
  }

  const imported = importCapsuleFromFile(filePath);
  if (!imported.verification.valid || !imported.capsule) {
    console.error(
      "Capsule integrity check failed:",
      imported.verification.errors.join("; "),
    );
    process.exit(1);
  }
  const capsule = imported.capsule;

  if (command === "inspect") {
    console.log("Capsule ID:", capsule.capsule_id);
    console.log("Bytes32 ID:", capsuleIdToBytes32(capsule.capsule_id));
    console.log("Parent Capsule:", capsule.parent_capsule_id ?? "None (root)");
    console.log("Domain / Schema:", `${capsule.scenario.domain} (${capsule.scenario.schema})`);
    console.log("Reproducibility Level:", capsule.reproducibility.level);
    console.log("TapeOut Reference:", `Chain ${capsule.reference_model.chain_id} · ${capsule.reference_model.processor} · Circuit #${capsule.reference_model.circuit_id}`);
    console.log("Divergence:", capsule.divergence_summary.has_divergence ? `Event #${capsule.divergence_summary.first_divergent_sequence} (${capsule.divergence_summary.first_divergent_event_id})` : "None");
    console.log("Observed fields:", capsule.reproducibility.observed_fields.join(", "));
    console.log("Reconstructed fields:", capsule.reproducibility.reconstructed_fields.join(", "));
    console.log("Assumptions:", capsule.reproducibility.assumptions.join(" | "));
    console.log("Assertions:");
    for (const a of capsule.assertions) {
      console.log(`  [${a.passed ? "PASS" : "FAIL"}] ${a.id}: ${a.description}${a.message ? ` — ${a.message}` : ""}`);
    }
    return;
  }

  const mode = rest.includes("--local") ? "local-tap02" : "xlayer-live";

  if (command === "replay") {
    const adapter = resolveAdapterForCapsule(capsule);
    const rep = await verifyAndReplayCapsule(capsule, adapter, { mode });
    console.log(`Replayed "${capsule.capsule_id}" in mode=${mode}`);
    console.log("Deterministic Match:", rep.deterministicMatch);
    console.log("Divergence Matches:", rep.divergenceMatches);
    console.log("Expected State Diffs:", rep.expectedStateDiffs.length);
    console.log("Observed State Diffs:", rep.observedStateDiffs.length);
    console.log("Summary:", rep.replayResult.divergence.explanation);
    if (!rep.deterministicMatch) {
      process.exit(1);
    }
    return;
  }

  if (command === "regress") {
    const expectClean = rest.includes("--expect-clean");
    if (expectClean) {
      const adapter = resolveAdapterForCapsule(capsule);
      const rep = await verifyAndReplayCapsule(capsule, adapter, { mode });
      const clean =
        rep.deterministicMatch &&
        !rep.replayResult.divergence.hasDivergence &&
        rep.replayResult.divergence.failedAssertions.length === 0;
      console.log(`Clean Regression Check (${capsule.capsule_id}, mode=${mode}):`, clean ? "PASS" : "FAIL");
      if (!clean) {
        console.error(rep.replayResult.divergence.explanation);
        process.exit(1);
      }
      return;
    }

    const cmp = await compareEnvironments({
      capsule,
      replayOptions: { mode },
    });
    console.log(`Cross-Environment Regression (${mode}):`);
    console.log(`  ${cmp.envALabel}: diverged=${cmp.envAReplay.divergence.hasDivergence} (first seq=${cmp.envAReplay.divergence.firstDivergentSequence ?? "none"})`);
    console.log(`  ${cmp.envBLabel}: diverged=${cmp.envBReplay.divergence.hasDivergence} (first seq=${cmp.envBReplay.divergence.firstDivergentSequence ?? "none"})`);
    console.log("  Fix Verified:", cmp.regressionFixed);
    console.log("  Child Capsule ID:", cmp.childCapsule.capsule_id);
    console.log("  Child Manifest SHA-256:", cmp.childCapsule.integrity.manifest_hash);

    const writeFixPath = getFlagValue(rest, "--write-fix");
    if (writeFixPath) {
      const target = resolve(process.cwd(), writeFixPath);
      writeFileSync(target, JSON.stringify(cmp.childCapsule, null, 2) + "\n", "utf8");
      console.log("  Wrote linked child capsule to:", target);
    }

    if (!cmp.regressionFixed) {
      process.exit(1);
    }
    return;
  }

  console.error(`Unknown command: ${command}`);
  usage();
  process.exit(1);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
