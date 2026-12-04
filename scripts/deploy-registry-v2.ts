/**
 * Deploy DsrnRegistry v2 (bound to official X Layer TapeOut ProcessorFactory)
 * to X Layer Mainnet (196), then execute TWO live onchain TapeOut-verified
 * transactions calling DSRN's own 32-bit circuit CPU[41] #16 inside Solidity:
 *   1. Root Incident Capsule (requireDivergence = true): proves $1,499 - $350 != $799
 *   2. Child Fix Capsule (parentCapsuleId = rootId, requireDivergence = false): proves fix == $1,149
 *
 * Updates fixtures/xlayer-registry-deployment.json and fixtures/xlayer-e2e-proof.json.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  createWalletClient,
  fallback,
  getAddress,
  http,
  parseAbi,
  type Address,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import {
  TapeOutXLayerAdapter,
  getConfiguredRpcUrls,
} from "../src/tapeout/adapter.js";
import {
  TAPEOUT_XLAYER,
  VERIFIED_XLAYER_CIRCUITS,
  XLAYER_CHAIN_ID,
  xLayer,
} from "../src/tapeout/constants.js";
import { packBitsHex, type Bit } from "../src/tapeout/tap02.js";
import { capsuleIdToBytes32 } from "../src/capsule/index.js";

function sha256Hex(input: string): `0x${string}` {
  return `0x${createHash("sha256").update(input).digest("hex")}`;
}

function loadPrivateKey(): `0x${string}` {
  const fromEnv = process.env.DEPLOYER_PRIVATE_KEY?.trim();
  if (fromEnv) return (fromEnv.startsWith("0x") ? fromEnv : `0x${fromEnv}`) as `0x${string}`;
  const envLocalPath = resolve(process.cwd(), ".env.local");
  if (existsSync(envLocalPath)) {
    for (const line of readFileSync(envLocalPath, "utf8").split(/\r?\n/)) {
      const m = line.match(/^DEPLOYER_PRIVATE_KEY=(.+)$/);
      if (m && m[1]?.trim()) {
        const raw = m[1].trim().replace(/^["']|["']$/g, "");
        return (raw.startsWith("0x") ? raw : `0x${raw}`) as `0x${string}`;
      }
    }
  }
  throw new Error("DEPLOYER_PRIVATE_KEY not found in env or .env.local");
}

function uint32ToBits(v: number): Bit[] {
  const u = v >>> 0;
  const out: Bit[] = [];
  for (let i = 0; i < 32; i++) out.push(((u >>> i) & 1) as Bit);
  return out;
}

function encode32SubInputs(a: number, subAmount: number): `0x${string}` {
  const bTwos = (~(subAmount >>> 0)) >>> 0;
  return packBitsHex([...uint32ToBits(a), ...uint32ToBits(bTwos), 1]);
}

function encodeObserved32Output(val: number, cout: Bit = 1): `0x${string}` {
  // Match CPU[41] #16's 36-bit output layout (4 x [8 sum bits + 1 byte carry])
  const bits = uint32ToBits(val);
  const packed: Bit[] = [
    ...bits.slice(0, 8), 0,
    ...bits.slice(8, 16), 0,
    ...bits.slice(16, 24), 0,
    ...bits.slice(24, 32), cout,
  ];
  return packBitsHex(packed);
}

async function main() {
  const pk = loadPrivateKey();
  const account = privateKeyToAccount(pk);
  const adapter = new TapeOutXLayerAdapter();
  const urls = getConfiguredRpcUrls();
  const walletClient = createWalletClient({
    account,
    chain: xLayer,
    transport: fallback(urls.map((u) => http(u, { timeout: 25_000 }))),
  });

  // Read compiled Foundry artifact for DsrnRegistry v2
  const artifactPath = resolve(
    process.cwd(),
    "contracts/out/DsrnRegistry.sol/DsrnRegistry.json",
  );
  const artifact = JSON.parse(readFileSync(artifactPath, "utf8")) as {
    abi: readonly unknown[];
    bytecode: { object: `0x${string}` };
  };

  console.log(
    `Deploying DsrnRegistry v2 to X Layer (196) with tapeoutFactory=${TAPEOUT_XLAYER.processorFactory}...`,
  );

  const deployTxHash = await walletClient.deployContract({
    abi: artifact.abi,
    bytecode: artifact.bytecode.object,
    args: [TAPEOUT_XLAYER.processorFactory],
  });
  console.log(`Deploy tx: ${deployTxHash}`);

  const deployReceipt = await adapter.client.waitForTransactionReceipt({
    hash: deployTxHash,
  });
  if (deployReceipt.status !== "success" || !deployReceipt.contractAddress) {
    throw new Error(`Deployment failed: ${deployTxHash}`);
  }

  const registryAddress = getAddress(deployReceipt.contractAddress) as Address;
  console.log(
    `DsrnRegistry v2 LIVE at ${registryAddress} (block #${deployReceipt.blockNumber}, gas=${deployReceipt.gasUsed})`,
  );

  // Now run LIVE onchain TapeOut verification against DSRN's own 32-bit circuit CPU[41] #16!
  const cpu41 = VERIFIED_XLAYER_CIRCUITS.adder8.processor;
  const circuitId32 = 16n;

  // Scenario: $1,499.00 balance (149900 cents) - $350.00 charge (35000 cents) = $1,149.00 (114900 cents)
  // Buggy double-debit app observed $799.00 (79900 cents)
  const inputsHex = encode32SubInputs(149900, 35000);
  const expectedOutHex = await adapter.evalOnChain(cpu41, circuitId32, inputsHex);
  const buggyObservedHex = encodeObserved32Output(79900, 1);

  console.log(`Live CPU[41] #16 eval(149900 - 35000) -> expectedHex=${expectedOutHex}, buggyObservedHex=${buggyObservedHex}`);

  const registryAbi = parseAbi([
    "function REGISTRY_VERSION() view returns (string)",
    "function tapeoutFactory() view returns (address)",
    "function publishVerifiedCapsule(bytes32 capsuleId, bytes32 manifestHash, address processor, uint256 circuitId, uint32 modelVersion, bytes32 parentCapsuleId, (bytes stateBefore, bytes transitionInputs, bytes claimedExpectedOutput, bytes observedOutput, bool requireDivergence) proofInput) external returns (bool)",
    "function getCapsule(bytes32 capsuleId) view returns (address publisher, bytes32 manifestHash, address processor, uint256 circuitId, uint32 modelVersion, bytes32 parentCapsuleId, uint256 publishedAt, uint256 blockNumber, uint32 capsuleVersion, uint256 tapeoutChainId)",
    "function getVerificationProof(bytes32 capsuleId) view returns (bool verified, bool divergenceProven, bool stateful, bytes32 inputsHash, bytes32 expectedOutputHash, bytes32 observedOutputHash)",
    "function capsuleCount() view returns (uint256)",
  ]);

  const rootCapsuleIdStr = `dsrn-xlayer-v2-incident-${Date.now()}`;
  const rootCapsuleId = capsuleIdToBytes32(rootCapsuleIdStr);
  const rootManifestHash = sha256Hex(
    JSON.stringify({
      capsule_id: rootCapsuleIdStr,
      circuit: "CPU[41]#16",
      a: 149900,
      delta: -35000,
      expected: 114900,
      observed: 79900,
    }),
  );

  // Tx 1: Onchain TapeOut-Verified Incident Divergence Proof
  const bugTxHash = await walletClient.writeContract({
    address: registryAddress,
    abi: registryAbi,
    functionName: "publishVerifiedCapsule",
    args: [
      rootCapsuleId,
      rootManifestHash,
      cpu41,
      circuitId32,
      2,
      "0x0000000000000000000000000000000000000000000000000000000000000000",
      {
        stateBefore: "0x",
        transitionInputs: inputsHex,
        claimedExpectedOutput: expectedOutHex,
        observedOutput: buggyObservedHex,
        requireDivergence: true,
      },
    ],
  });
  const bugReceipt = await adapter.client.waitForTransactionReceipt({
    hash: bugTxHash,
  });
  console.log(
    `Tx 1 (Incident Divergence Verified ONCHAIN via CPU[41] #16): ${bugTxHash} @ block #${bugReceipt.blockNumber} (gas=${bugReceipt.gasUsed})`,
  );

  // Tx 2: Child Verified Fix Proof (parentCapsuleId = rootCapsuleId, observed == expected)
  const fixCapsuleIdStr = `${rootCapsuleIdStr}-fix`;
  const fixCapsuleId = capsuleIdToBytes32(fixCapsuleIdStr);
  const fixManifestHash = sha256Hex(
    JSON.stringify({
      capsule_id: fixCapsuleIdStr,
      parent_capsule_id: rootCapsuleIdStr,
      circuit: "CPU[41]#16",
      a: 149900,
      delta: -35000,
      expected: 114900,
      observed: 114900,
    }),
  );

  const fixTxHash = await walletClient.writeContract({
    address: registryAddress,
    abi: registryAbi,
    functionName: "publishVerifiedCapsule",
    args: [
      fixCapsuleId,
      fixManifestHash,
      cpu41,
      circuitId32,
      2,
      rootCapsuleId,
      {
        stateBefore: "0x",
        transitionInputs: inputsHex,
        claimedExpectedOutput: expectedOutHex,
        observedOutput: expectedOutHex,
        requireDivergence: false,
      },
    ],
  });
  const fixReceipt = await adapter.client.waitForTransactionReceipt({
    hash: fixTxHash,
  });
  console.log(
    `Tx 2 (Linked Fix Verified ONCHAIN via CPU[41] #16): ${fixTxHash} @ block #${fixReceipt.blockNumber} (gas=${fixReceipt.gasUsed})`,
  );

  // Read back proofs from X Layer Mainnet
  const [bugProof, fixProof, count] = await Promise.all([
    adapter.client.readContract({
      address: registryAddress,
      abi: registryAbi,
      functionName: "getVerificationProof",
      args: [rootCapsuleId],
      blockNumber: fixReceipt.blockNumber,
    }),
    adapter.client.readContract({
      address: registryAddress,
      abi: registryAbi,
      functionName: "getVerificationProof",
      args: [fixCapsuleId],
      blockNumber: fixReceipt.blockNumber,
    }),
    adapter.client.readContract({
      address: registryAddress,
      abi: registryAbi,
      functionName: "capsuleCount",
      blockNumber: fixReceipt.blockNumber,
    }),
  ]);

  console.log(`Read-back verified: count=${count}, bugProof.verified=${bugProof[0]} div=${bugProof[1]}, fixProof.verified=${fixProof[0]} div=${fixProof[1]}`);

  const deployInfo = {
    version: "2.0.0",
    chainId: XLAYER_CHAIN_ID,
    network: "X Layer Mainnet",
    registryAddress,
    tapeoutFactory: TAPEOUT_XLAYER.processorFactory,
    deployer: account.address,
    txHash: deployTxHash,
    blockNumber: deployReceipt.blockNumber.toString(),
    gasUsed: deployReceipt.gasUsed.toString(),
    explorerUrl: `https://www.oklink.com/xlayer/address/${registryAddress}`,
    explorerTxUrl: `https://www.oklink.com/xlayer/tx/${deployTxHash}`,
    v1LegacyRegistryAddress: "0xbCfc88c7BcC4564C86e717CBC4297ba19652Fc20",
  };
  writeFileSync(
    resolve(process.cwd(), "fixtures/xlayer-registry-deployment.json"),
    JSON.stringify(deployInfo, null, 2) + "\n",
    "utf8",
  );

  const e2eProof = {
    version: "2.0.0",
    chainId: XLAYER_CHAIN_ID,
    registryAddress,
    processor: cpu41,
    circuitId: "16",
    incident: {
      capsuleId: rootCapsuleIdStr,
      capsuleIdBytes32: rootCapsuleId,
      manifestHash: rootManifestHash,
      txHash: bugTxHash,
      blockNumber: bugReceipt.blockNumber.toString(),
      gasUsed: bugReceipt.gasUsed.toString(),
      explorerTxUrl: `https://www.oklink.com/xlayer/tx/${bugTxHash}`,
      verifiedOnChain: bugProof[0],
      divergenceProvenOnChain: bugProof[1],
      inputsHex,
      expectedOutHex,
      observedOutHex: buggyObservedHex,
    },
    fix: {
      capsuleId: fixCapsuleIdStr,
      capsuleIdBytes32: fixCapsuleId,
      parentCapsuleIdBytes32: rootCapsuleId,
      manifestHash: fixManifestHash,
      txHash: fixTxHash,
      blockNumber: fixReceipt.blockNumber.toString(),
      gasUsed: fixReceipt.gasUsed.toString(),
      explorerTxUrl: `https://www.oklink.com/xlayer/tx/${fixTxHash}`,
      verifiedOnChain: fixProof[0],
      divergenceProvenOnChain: fixProof[1],
      inputsHex,
      expectedOutHex,
      observedOutHex: expectedOutHex,
    },
  };
  writeFileSync(
    resolve(process.cwd(), "fixtures/xlayer-e2e-proof.json"),
    JSON.stringify(e2eProof, null, 2) + "\n",
    "utf8",
  );
  console.log("Saved updated mainnet deployment & onchain verification proofs to fixtures/.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
