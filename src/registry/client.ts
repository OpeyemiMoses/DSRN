import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  getAddress,
  zeroAddress,
  zeroHash,
  type Address,
  type Hex,
  type PublicClient,
  type WalletClient,
} from "viem";
import {
  capsuleIdToBytes32,
  verifyCapsule,
  type CapsuleVerificationReport,
  type ReplayCapsuleV1,
} from "../capsule/index.js";
import { DSRN_REGISTRY_ABI } from "./abi.js";

export interface OnChainCapsuleRecord {
  capsuleIdBytes32: `0x${string}`;
  publisher: Address;
  manifestHash: `0x${string}`;
  processor: Address;
  circuitId: bigint;
  modelVersion: number;
  parentCapsuleId: `0x${string}`;
  publishedAt: bigint;
  blockNumber: bigint;
  capsuleVersion: number;
  tapeoutChainId: bigint;
}

export interface OnChainTapeOutProofRecord {
  verified: boolean;
  divergenceProven: boolean;
  stateful: boolean;
  inputsHash: `0x${string}`;
  expectedOutputHash: `0x${string}`;
  observedOutputHash: `0x${string}`;
}

export interface PublishCapsuleResult {
  txHash: `0x${string}`;
  blockNumber: bigint;
  capsuleIdBytes32: `0x${string}`;
  parentCapsuleIdBytes32: `0x${string}`;
  manifestHash: `0x${string}`;
  registryAddress: Address;
}

export interface RegistryVerificationReport {
  verified: boolean;
  offchainIntegrity: CapsuleVerificationReport;
  existsOnChain: boolean;
  onChainRecord: OnChainCapsuleRecord | null;
  checks: {
    manifestHashMatches: boolean;
    processorMatches: boolean;
    circuitIdMatches: boolean;
    modelVersionMatches: boolean;
    chainIdMatches: boolean;
  };
  errors: string[];
}

export function loadCompiledRegistryBytecode(
  artifactPath = resolve("contracts/out/DsrnRegistry.sol/DsrnRegistry.json"),
): Hex {
  const raw = JSON.parse(readFileSync(artifactPath, "utf8")) as {
    bytecode?: { object?: string };
  };
  const bytecode = raw.bytecode?.object;
  if (!bytecode || !bytecode.startsWith("0x")) {
    throw new Error(
      `Invalid Foundry artifact at ${artifactPath}. Run "forge build" in contracts/ first.`,
    );
  }
  return bytecode as Hex;
}

export async function deployDsrnRegistry(
  walletClient: WalletClient,
  publicClient: PublicClient,
  bytecode: Hex = loadCompiledRegistryBytecode(),
  tapeoutFactory: Address = zeroAddress,
): Promise<{ address: Address; txHash: `0x${string}`; blockNumber: bigint }> {
  const account = walletClient.account;
  if (!account) {
    throw new Error("walletClient must have an account configured for deployment");
  }

  const txHash = await walletClient.deployContract({
    abi: DSRN_REGISTRY_ABI,
    bytecode,
    args: [tapeoutFactory],
    account,
    chain: walletClient.chain,
  });

  const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
  if (receipt.status !== "success" || !receipt.contractAddress) {
    throw new Error(`DsrnRegistry deployment failed (tx ${txHash})`);
  }

  return {
    address: getAddress(receipt.contractAddress),
    txHash,
    blockNumber: receipt.blockNumber,
  };
}

export class DsrnRegistryClient {
  public readonly address: Address;
  public readonly publicClient: PublicClient;
  public readonly walletClient?: WalletClient;

  constructor(params: {
    address: Address;
    publicClient: PublicClient;
    walletClient?: WalletClient;
  }) {
    this.address = getAddress(params.address);
    this.publicClient = params.publicClient;
    this.walletClient = params.walletClient;
  }

  async publishCapsule(capsule: ReplayCapsuleV1): Promise<PublishCapsuleResult> {
    if (!this.walletClient || !this.walletClient.account) {
      throw new Error(
        "Wallet client with an active account is required to publish capsules",
      );
    }

    const integrity = verifyCapsule(capsule);
    if (!integrity.valid) {
      throw new Error(
        `Refusing to publish invalid capsule: ${integrity.errors.join("; ")}`,
      );
    }

    const modelVersion = Number.parseInt(
      capsule.reference_model.model_version,
      10,
    );
    if (!Number.isInteger(modelVersion) || modelVersion <= 0) {
      throw new Error(
        `Invalid reference_model.model_version "${capsule.reference_model.model_version}" (must be positive integer)`,
      );
    }

    const capsuleIdBytes32 = capsuleIdToBytes32(capsule.capsule_id);
    const parentCapsuleIdBytes32 = capsule.parent_capsule_id
      ? capsuleIdToBytes32(capsule.parent_capsule_id)
      : zeroHash;

    const txHash = await this.walletClient.writeContract({
      address: this.address,
      abi: DSRN_REGISTRY_ABI,
      functionName: "publishCapsule",
      args: [
        capsuleIdBytes32,
        capsule.integrity.manifest_hash,
        getAddress(capsule.reference_model.processor),
        BigInt(capsule.reference_model.circuit_id),
        modelVersion,
        parentCapsuleIdBytes32,
      ],
      account: this.walletClient.account,
      chain: this.walletClient.chain,
    });

    const receipt = await this.publicClient.waitForTransactionReceipt({
      hash: txHash,
    });
    if (receipt.status !== "success") {
      throw new Error(`publishCapsule transaction reverted (tx ${txHash})`);
    }

    return {
      txHash,
      blockNumber: receipt.blockNumber,
      capsuleIdBytes32,
      parentCapsuleIdBytes32,
      manifestHash: capsule.integrity.manifest_hash,
      registryAddress: this.address,
    };
  }

  async hasCapsule(capsuleId: string): Promise<boolean> {
    const idBytes = capsuleIdToBytes32(capsuleId);
    return this.publicClient.readContract({
      address: this.address,
      abi: DSRN_REGISTRY_ABI,
      functionName: "hasCapsule",
      args: [idBytes],
    });
  }

  async getCapsule(capsuleId: string): Promise<OnChainCapsuleRecord> {
    const idBytes = capsuleIdToBytes32(capsuleId);
    const [
      publisher,
      manifestHash,
      processor,
      circuitId,
      modelVersion,
      parentCapsuleId,
      publishedAt,
      blockNumber,
      capsuleVersion,
      tapeoutChainId,
    ] = await this.publicClient.readContract({
      address: this.address,
      abi: DSRN_REGISTRY_ABI,
      functionName: "getCapsule",
      args: [idBytes],
    });

    return {
      capsuleIdBytes32: idBytes,
      publisher: getAddress(publisher),
      manifestHash,
      processor: getAddress(processor),
      circuitId,
      modelVersion: Number(modelVersion),
      parentCapsuleId,
      publishedAt,
      blockNumber,
      capsuleVersion: Number(capsuleVersion),
      tapeoutChainId,
    };
  }

  async getVerificationProofByBytes32(
    capsuleIdBytes32: `0x${string}`,
  ): Promise<OnChainTapeOutProofRecord | null> {
    try {
      const [
        verified,
        divergenceProven,
        stateful,
        inputsHash,
        expectedOutputHash,
        observedOutputHash,
      ] = await this.publicClient.readContract({
        address: this.address,
        abi: DSRN_REGISTRY_ABI,
        functionName: "getVerificationProof",
        args: [capsuleIdBytes32],
      });
      return {
        verified,
        divergenceProven,
        stateful,
        inputsHash,
        expectedOutputHash,
        observedOutputHash,
      };
    } catch {
      return null;
    }
  }

  async listCapsuleIds(): Promise<`0x${string}`[]> {
    const count = await this.publicClient.readContract({
      address: this.address,
      abi: DSRN_REGISTRY_ABI,
      functionName: "capsuleCount",
    });
    const ids: `0x${string}`[] = [];
    for (let i = 0n; i < count; i++) {
      const id = await this.publicClient.readContract({
        address: this.address,
        abi: DSRN_REGISTRY_ABI,
        functionName: "capsuleIdAt",
        args: [i],
      });
      ids.push(id);
    }
    return ids;
  }

  /**
   * Independently verify an offchain Replay Capsule v1 against the onchain
   * DsrnRegistry commitment record.
   */
  async verifyCapsuleAgainstRegistry(
    capsule: ReplayCapsuleV1,
  ): Promise<RegistryVerificationReport> {
    const offchainIntegrity = verifyCapsule(capsule);
    const errors: string[] = [...offchainIntegrity.errors];

    const existsOnChain = await this.hasCapsule(capsule.capsule_id);
    if (!existsOnChain) {
      errors.push(`Capsule "${capsule.capsule_id}" is not published in registry ${this.address}`);
      return {
        verified: false,
        offchainIntegrity,
        existsOnChain: false,
        onChainRecord: null,
        checks: {
          manifestHashMatches: false,
          processorMatches: false,
          circuitIdMatches: false,
          modelVersionMatches: false,
          chainIdMatches: false,
        },
        errors,
      };
    }

    const onChainRecord = await this.getCapsule(capsule.capsule_id);
    const manifestHashMatches =
      offchainIntegrity.computedHash !== null &&
      onChainRecord.manifestHash.toLowerCase() ===
        offchainIntegrity.computedHash.toLowerCase();
    const processorMatches =
      getAddress(onChainRecord.processor) ===
      getAddress(capsule.reference_model.processor);
    const circuitIdMatches =
      onChainRecord.circuitId === BigInt(capsule.reference_model.circuit_id);
    const modelVersionMatches =
      onChainRecord.modelVersion ===
      Number.parseInt(capsule.reference_model.model_version, 10);
    const chainIdMatches =
      onChainRecord.tapeoutChainId === BigInt(capsule.reference_model.chain_id);

    if (!manifestHashMatches) {
      errors.push(
        `Onchain manifestHash ${onChainRecord.manifestHash} does not match computed capsule hash ${offchainIntegrity.computedHash}`,
      );
    }
    if (!processorMatches) {
      errors.push(
        `Onchain processor ${onChainRecord.processor} does not match capsule processor ${capsule.reference_model.processor}`,
      );
    }
    if (!circuitIdMatches) {
      errors.push(
        `Onchain circuitId ${onChainRecord.circuitId} does not match capsule circuit_id ${capsule.reference_model.circuit_id}`,
      );
    }
    if (!modelVersionMatches) {
      errors.push(
        `Onchain modelVersion ${onChainRecord.modelVersion} does not match capsule model_version ${capsule.reference_model.model_version}`,
      );
    }
    if (!chainIdMatches) {
      errors.push(
        `Onchain tapeoutChainId ${onChainRecord.tapeoutChainId} does not match capsule chain_id ${capsule.reference_model.chain_id}`,
      );
    }

    return {
      verified:
        offchainIntegrity.valid &&
        manifestHashMatches &&
        processorMatches &&
        circuitIdMatches &&
        modelVersionMatches &&
        chainIdMatches,
      offchainIntegrity,
      existsOnChain: true,
      onChainRecord,
      checks: {
        manifestHashMatches,
        processorMatches,
        circuitIdMatches,
        modelVersionMatches,
        chainIdMatches,
      },
      errors,
    };
  }
}
