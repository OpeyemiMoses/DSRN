import {
  createPublicClient,
  fallback,
  getAddress,
  http,
  type Address,
  type PublicClient,
} from "viem";
import {
  BEACON_ABI,
  FACTORY_ABI,
  PROCESSOR_ABI,
  TAPEOUT_XLAYER,
  TRANSISTORS_ABI,
  XLAYER_CHAIN_ID,
  XLAYER_DEFAULT_RPCS,
  xLayer,
} from "./constants.js";
import {
  DEFAULT_MAX_EVAL_GATES,
  DEFAULT_MAX_REF_DEPTH,
  bytesToHex,
  encodeNetlist,
  evaluatePackedStep,
  hexToBytes,
  loadCircuit,
  refKey,
  type Tap02Circuit,
} from "./tap02.js";

export interface XLayerClientOptions {
  rpcUrls?: readonly string[];
  timeoutMs?: number;
}

export interface ProcessorSummary {
  index: number;
  address: Address;
  name: string;
  symbol: string;
  nextId: bigint;
  circuitCount: number;
  tapeoutFeeWei: bigint;
  transistorsToken: Address;
}

export interface XLayerDeploymentSnapshot {
  chainId: number;
  blockNumber: bigint;
  processorFactory: Address;
  factoryOwner: Address;
  factoryIsSealed: boolean;
  factoryImplementation: Address;
  circuitBeacon: Address;
  circuitImplementation: Address;
  transistorsContract: Address;
  transistorMintPriceWei: bigint;
  transistorProtocolFeeWei: bigint;
  cpuCount: number;
}

export interface OnChainCircuitInfo {
  nIn: number;
  nOut: number;
  nState: number;
  gateCount: number;
}

export interface LoadedOnChainCircuit {
  chainId: number;
  blockNumber: bigint;
  circuitImplementation: Address;
  processor: Address;
  circuitId: bigint;
  info: OnChainCircuitInfo;
  netlistHex: `0x${string}`;
  reencodedMatches: boolean;
  circuit: Tap02Circuit;
  refClosure: Array<{
    processor: Address;
    circuitId: bigint;
    info: OnChainCircuitInfo;
  }>;
}

export interface VectorVerificationResult {
  inputsHex: `0x${string}`;
  stateHex: `0x${string}`;
  mode: "eval" | "step";
  onChainOutputsHex: `0x${string}`;
  localOutputsHex: `0x${string}`;
  onChainNewStateHex?: `0x${string}`;
  localNewStateHex?: `0x${string}`;
  matches: boolean;
}

function addressFromStorageWord(word: `0x${string}`): Address {
  return getAddress(`0x${word.slice(-40)}`);
}

export function getConfiguredRpcUrls(customUrls?: readonly string[]): string[] {
  if (customUrls && customUrls.length > 0) {
    return [...customUrls];
  }
  const envUrl = process.env.XLAYER_RPC_URL?.trim();
  if (envUrl) {
    return [envUrl, ...XLAYER_DEFAULT_RPCS.filter((u) => u !== envUrl)];
  }
  // Prefer dRPC alongside official rpc.xlayer.tech so transient DNS glitches fail over automatically
  return ["https://xlayer.drpc.org", "https://rpc.xlayer.tech"];
}

export function createXLayerPublicClient(
  options: XLayerClientOptions = {},
): PublicClient {
  const urls = getConfiguredRpcUrls(options.rpcUrls);
  const timeout = options.timeoutMs ?? 15_000;
  return createPublicClient({
    chain: xLayer,
    transport: fallback(
      urls.map((url) =>
        http(url, {
          timeout,
          retryCount: 2,
          retryDelay: 400,
        }),
      ),
      { rank: false },
    ),
  });
}

export class TapeOutXLayerAdapter {
  public readonly client: PublicClient;

  constructor(options: XLayerClientOptions = {}) {
    this.client = createXLayerPublicClient(options);
  }

  /**
   * Read and verify live X Layer chain ID, processor factory, beacon,
   * implementation addresses, and processor count at a single pinned block.
   */
  async inspectDeployment(): Promise<XLayerDeploymentSnapshot> {
    const [chainId, blockNumber] = await Promise.all([
      this.client.getChainId(),
      this.client.getBlockNumber(),
    ]);

    if (chainId !== XLAYER_CHAIN_ID) {
      throw new Error(
        `Unexpected chainId: expected ${XLAYER_CHAIN_ID} (X Layer), got ${chainId}`,
      );
    }

    const [
      factoryOwner,
      factoryIsSealed,
      factoryImplWord,
      cpuCount,
      circuitImplementation,
      transistorMintPriceWei,
      transistorProtocolFeeWei,
    ] = await Promise.all([
      this.client.readContract({
        address: TAPEOUT_XLAYER.processorFactory,
        abi: FACTORY_ABI,
        functionName: "owner",
        blockNumber,
      }),
      this.client.readContract({
        address: TAPEOUT_XLAYER.processorFactory,
        abi: FACTORY_ABI,
        functionName: "isSealed",
        blockNumber,
      }),
      this.client.getStorageAt({
        address: TAPEOUT_XLAYER.processorFactory,
        slot: TAPEOUT_XLAYER.erc1967ImplementationSlot,
        blockNumber,
      }),
      this.client.readContract({
        address: TAPEOUT_XLAYER.processorFactory,
        abi: FACTORY_ABI,
        functionName: "cpuCount",
        blockNumber,
      }),
      this.client.readContract({
        address: TAPEOUT_XLAYER.circuitBeacon,
        abi: BEACON_ABI,
        functionName: "implementation",
        blockNumber,
      }),
      this.client.readContract({
        address: TAPEOUT_XLAYER.transistorsContract,
        abi: TRANSISTORS_ABI,
        functionName: "mintPrice",
        blockNumber,
      }),
      this.client.readContract({
        address: TAPEOUT_XLAYER.transistorsContract,
        abi: TRANSISTORS_ABI,
        functionName: "protocolFee",
        blockNumber,
      }),
    ]);

    if (!factoryImplWord) {
      throw new Error("Failed to read ERC-1967 implementation slot for factory");
    }

    return {
      chainId,
      blockNumber,
      processorFactory: TAPEOUT_XLAYER.processorFactory,
      factoryOwner: getAddress(factoryOwner),
      factoryIsSealed,
      factoryImplementation: addressFromStorageWord(factoryImplWord),
      circuitBeacon: TAPEOUT_XLAYER.circuitBeacon,
      circuitImplementation: getAddress(circuitImplementation),
      transistorsContract: getAddress(TAPEOUT_XLAYER.transistorsContract),
      transistorMintPriceWei,
      transistorProtocolFeeWei,
      cpuCount: Number(cpuCount),
    };
  }

  async getProcessorAddress(
    index: number,
    blockNumber?: bigint,
  ): Promise<Address> {
    const addr = await this.client.readContract({
      address: TAPEOUT_XLAYER.processorFactory,
      abi: FACTORY_ABI,
      functionName: "cpuAt",
      args: [BigInt(index)],
      blockNumber,
    });
    return getAddress(addr);
  }

  async readProcessorSummary(
    index: number,
    blockNumber?: bigint,
  ): Promise<ProcessorSummary> {
    const address = await this.getProcessorAddress(index, blockNumber);
    const [name, symbol, nextId, tapeoutFeeWei, transistorsToken] =
      await Promise.all([
        this.client.readContract({
          address,
          abi: PROCESSOR_ABI,
          functionName: "name",
          blockNumber,
        }),
        this.client.readContract({
          address,
          abi: PROCESSOR_ABI,
          functionName: "symbol",
          blockNumber,
        }),
        this.client.readContract({
          address,
          abi: PROCESSOR_ABI,
          functionName: "nextId",
          blockNumber,
        }),
        this.client.readContract({
          address,
          abi: PROCESSOR_ABI,
          functionName: "TAPEOUT_FEE",
          blockNumber,
        }),
        this.client.readContract({
          address,
          abi: PROCESSOR_ABI,
          functionName: "transistors",
          blockNumber,
        }),
      ]);

    const circuitCount = nextId > 0n ? Number(nextId - 1n) : 0;
    return {
      index,
      address,
      name,
      symbol,
      nextId,
      circuitCount,
      tapeoutFeeWei,
      transistorsToken: getAddress(transistorsToken),
    };
  }

  async enumerateProcessors(
    indices: readonly number[],
    blockNumber?: bigint,
  ): Promise<ProcessorSummary[]> {
    const pinned = blockNumber ?? (await this.client.getBlockNumber());
    const results: ProcessorSummary[] = [];
    for (const idx of indices) {
      results.push(await this.readProcessorSummary(idx, pinned));
    }
    return results;
  }

  async readCircuitInfo(
    processor: Address,
    circuitId: bigint,
    blockNumber?: bigint,
  ): Promise<OnChainCircuitInfo> {
    const [nIn, nOut, nState, gateCount] = await this.client.readContract({
      address: processor,
      abi: PROCESSOR_ABI,
      functionName: "circuitInfo",
      args: [circuitId],
      blockNumber,
    });
    return {
      nIn: Number(nIn),
      nOut: Number(nOut),
      nState: Number(nState),
      gateCount: Number(gateCount),
    };
  }

  async readNetlist(
    processor: Address,
    circuitId: bigint,
    blockNumber?: bigint,
  ): Promise<`0x${string}`> {
    return this.client.readContract({
      address: processor,
      abi: PROCESSOR_ABI,
      functionName: "netlist",
      args: [circuitId],
      blockNumber,
    });
  }

  /**
   * Load a circuit and its entire REF closure from X Layer at a single pinned block,
   * verify each referenced processor points back to the X Layer TapeOut factory,
   * verify TAP-02 decode/re-encode roundtrip, and verify local nState & gateCount
   * match onchain circuitInfo().
   */
  async loadCircuitFromChain(
    processor: Address,
    circuitId: bigint,
    options: {
      blockNumber?: bigint;
      maxGates?: number;
      maxRefDepth?: number;
    } = {},
  ): Promise<LoadedOnChainCircuit> {
    const pinnedBlock =
      options.blockNumber ?? (await this.client.getBlockNumber());
    const maxGates = options.maxGates ?? DEFAULT_MAX_EVAL_GATES;
    const maxRefDepth = options.maxRefDepth ?? DEFAULT_MAX_REF_DEPTH;

    const [circuitImplementation, processorFactory] = await Promise.all([
      this.client.readContract({
        address: TAPEOUT_XLAYER.circuitBeacon,
        abi: BEACON_ABI,
        functionName: "implementation",
        blockNumber: pinnedBlock,
      }),
      this.client.readContract({
        address: processor,
        abi: PROCESSOR_ABI,
        functionName: "factory",
        blockNumber: pinnedBlock,
      }),
    ]);

    if (
      getAddress(processorFactory) !==
      getAddress(TAPEOUT_XLAYER.processorFactory)
    ) {
      throw new Error(
        `Processor ${processor} factory ${processorFactory} does not match X Layer factory ${TAPEOUT_XLAYER.processorFactory}`,
      );
    }

    const refClosure: LoadedOnChainCircuit["refClosure"] = [];
    const seen = new Map<string, Tap02Circuit>();

    const fetchAndBuild = async (
      cpu: Address,
      cid: bigint,
      depth: number,
      isRoot: boolean,
    ): Promise<{
      circuit: Tap02Circuit;
      info: OnChainCircuitInfo;
      netlistHex: `0x${string}`;
      reencodedMatches: boolean;
    }> => {
      const normalizedCpu = getAddress(cpu);
      const key = refKey(normalizedCpu, cid);

      const [info, netlistHex, cpuFactory] = await Promise.all([
        this.readCircuitInfo(normalizedCpu, cid, pinnedBlock),
        this.readNetlist(normalizedCpu, cid, pinnedBlock),
        this.client.readContract({
          address: normalizedCpu,
          abi: PROCESSOR_ABI,
          functionName: "factory",
          blockNumber: pinnedBlock,
        }),
      ]);

      if (
        getAddress(cpuFactory) !== getAddress(TAPEOUT_XLAYER.processorFactory)
      ) {
        throw new Error(
          `REF target ${normalizedCpu} does not belong to X Layer TapeOut factory`,
        );
      }

      const rawBytes = hexToBytes(netlistHex);
      const circuit = await loadCircuit(rawBytes, info.nIn, info.nOut, {
        depth,
        maxGates,
        maxRefDepth,
        resolveRef: async (refCpu, refCid, nextDepth) => {
          const rKey = refKey(refCpu, refCid);
          const cached = seen.get(rKey);
          if (cached) return cached;
          const loaded = await fetchAndBuild(
            getAddress(refCpu),
            refCid,
            nextDepth,
            false,
          );
          seen.set(rKey, loaded.circuit);
          return loaded.circuit;
        },
      });

      const reencodedHex = bytesToHex(encodeNetlist(circuit.elements));
      const reencodedMatches =
        reencodedHex.toLowerCase() === netlistHex.toLowerCase();

      if (circuit.nState !== info.nState || circuit.nGates !== info.gateCount) {
        throw new Error(
          `TAP-02 metadata mismatch for ${normalizedCpu}#${cid}: decoded (nState=${circuit.nState}, gates=${circuit.nGates}) != onchain (nState=${info.nState}, gates=${info.gateCount})`,
        );
      }

      if (!isRoot) {
        refClosure.push({ processor: normalizedCpu, circuitId: cid, info });
      }
      seen.set(key, circuit);
      return { circuit, info, netlistHex, reencodedMatches };
    };

    const root = await fetchAndBuild(processor, circuitId, 0, true);
    return {
      chainId: XLAYER_CHAIN_ID,
      blockNumber: pinnedBlock,
      circuitImplementation: getAddress(circuitImplementation),
      processor: getAddress(processor),
      circuitId,
      info: root.info,
      netlistHex: root.netlistHex,
      reencodedMatches: root.reencodedMatches,
      circuit: root.circuit,
      refClosure,
    };
  }

  async evalOnChain(
    processor: Address,
    circuitId: bigint,
    inputsHex: `0x${string}`,
    blockNumber?: bigint,
  ): Promise<`0x${string}`> {
    return this.client.readContract({
      address: processor,
      abi: PROCESSOR_ABI,
      functionName: "eval",
      args: [circuitId, inputsHex],
      blockNumber,
    });
  }

  async stepOnChain(
    processor: Address,
    circuitId: bigint,
    stateHex: `0x${string}`,
    inputsHex: `0x${string}`,
    blockNumber?: bigint,
  ): Promise<{ newStateHex: `0x${string}`; outputsHex: `0x${string}` }> {
    const [newStateHex, outputsHex] = await this.client.readContract({
      address: processor,
      abi: PROCESSOR_ABI,
      functionName: "step",
      args: [circuitId, stateHex, inputsHex],
      blockNumber,
    });
    return { newStateHex, outputsHex };
  }

  /**
   * Compare live X Layer execution against local TAP-02 evaluation for a vector.
   */
  async verifyVector(
    loaded: LoadedOnChainCircuit,
    inputsHex: `0x${string}`,
    stateHex: `0x${string}` = "0x",
    mode: "eval" | "step" = loaded.info.nState > 0 ? "step" : "eval",
  ): Promise<VectorVerificationResult> {
    const local = evaluatePackedStep(loaded.circuit, stateHex, inputsHex);

    if (mode === "eval") {
      const onChainOutputsHex = await this.evalOnChain(
        loaded.processor,
        loaded.circuitId,
        inputsHex,
        loaded.blockNumber,
      );
      const matches =
        onChainOutputsHex.toLowerCase() === local.outputsHex.toLowerCase();
      return {
        inputsHex,
        stateHex,
        mode,
        onChainOutputsHex,
        localOutputsHex: local.outputsHex,
        matches,
      };
    }

    const onChain = await this.stepOnChain(
      loaded.processor,
      loaded.circuitId,
      stateHex,
      inputsHex,
      loaded.blockNumber,
    );
    const matches =
      onChain.outputsHex.toLowerCase() === local.outputsHex.toLowerCase() &&
      onChain.newStateHex.toLowerCase() === local.newStateHex.toLowerCase();

    return {
      inputsHex,
      stateHex,
      mode,
      onChainOutputsHex: onChain.outputsHex,
      localOutputsHex: local.outputsHex,
      onChainNewStateHex: onChain.newStateHex,
      localNewStateHex: local.newStateHex,
      matches,
    };
  }
}
