import type { ReplayCapsuleV1 } from "@dsrn/capsule/schema";
import type { JsonObject, ReplayResult } from "@dsrn/core/types";
import type {
  GameEventPayload,
  MultiplayerGameState,
} from "@dsrn/demos/multiplayerGame";
import type {
  LedgerCheckoutState,
  LedgerEventPayload,
} from "@dsrn/demos/ledgerCheckout";

export type GameCapsule = ReplayCapsuleV1<
  MultiplayerGameState,
  GameEventPayload
>;
export type LedgerCapsule = ReplayCapsuleV1<
  LedgerCheckoutState,
  LedgerEventPayload
>;
export type AnyDemoCapsule = GameCapsule | LedgerCapsule;
export type GameReplayResult = ReplayResult<MultiplayerGameState>;
export type LedgerReplayResult = ReplayResult<LedgerCheckoutState>;
export type AnyReplayResult = ReplayResult<JsonObject>;

export interface StudioStatusPayload {
  ok: boolean;
  error?: string;
  network: {
    chainId: number;
    blockNumber: string;
    processorFactory: `0x${string}`;
    factoryOwner: `0x${string}`;
    factoryIsSealed: boolean;
    factoryImplementation: `0x${string}`;
    circuitBeacon: `0x${string}`;
    circuitImplementation: `0x${string}`;
    cpuCount: number;
  };
  primaryCircuit: {
    label: string;
    processorIndex: number;
    processor: `0x${string}`;
    circuitId: string;
    nIn: number;
    nOut: number;
    nState: number;
    gateCount: number;
  };
  registry: {
    deployed: boolean;
    address: `0x${string}` | null;
    txHash: string | null;
    blockNumber: string | null;
    explorerUrl: string | null;
    source: "env" | "fixture" | "none";
  };
  builtinScenario: {
    scenario: {
      type: string;
      domain: string;
      schema: string;
      name?: string;
      description?: string;
    };
    initialState: MultiplayerGameState;
    events: GameCapsule["events"];
    provenance: {
      observed_fields: string[];
      reconstructed_fields: string[];
      assumptions: string[];
      allConditionsCapturedForExactReplay: boolean;
    };
  };
  ledgerScenario?: {
    scenario: {
      type: string;
      domain: string;
      schema: string;
      name?: string;
      description?: string;
    };
    initialState: LedgerCheckoutState;
    events: LedgerCapsule["events"];
    provenance: {
      observed_fields: string[];
      reconstructed_fields: string[];
      assumptions: string[];
      allConditionsCapturedForExactReplay: boolean;
    };
  };
}

export interface StoredCapsuleEntry {
  capsule: ReplayCapsuleV1;
  capsuleIdBytes32: `0x${string}`;
  replay?: AnyReplayResult;
  source: "captured" | "imported";
  savedAt: string;
  publishedTxHash?: `0x${string}`;
  publishedRegistry?: `0x${string}`;
}

export interface OnChainRecordView {
  capsuleIdBytes32: `0x${string}`;
  publisher: `0x${string}`;
  manifestHash: `0x${string}`;
  processor: `0x${string}`;
  circuitId: string;
  modelVersion: number;
  parentCapsuleId: `0x${string}`;
  publishedAt: string;
  blockNumber: string;
  capsuleVersion: number;
  tapeoutChainId: string;
  onChainProof?: {
    verified: boolean;
    divergenceProven: boolean;
    stateful: boolean;
    inputsHash: `0x${string}`;
    expectedOutputHash: `0x${string}`;
    observedOutputHash: `0x${string}`;
  } | null;
}
