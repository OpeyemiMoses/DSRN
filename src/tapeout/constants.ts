import { defineChain, type Address } from "viem";

export const XLAYER_CHAIN_ID = 196 as const;

export const XLAYER_DEFAULT_RPCS = [
  "https://rpc.xlayer.tech",
  "https://xlayer.drpc.org",
] as const;

export const xLayer = defineChain({
  id: XLAYER_CHAIN_ID,
  name: "X Layer Mainnet",
  nativeCurrency: {
    name: "OKB",
    symbol: "OKB",
    decimals: 18,
  },
  rpcUrls: {
    default: {
      http: [...XLAYER_DEFAULT_RPCS],
    },
  },
  blockExplorers: {
    default: {
      name: "OKLink X Layer",
      url: "https://www.oklink.com/xlayer",
    },
  },
});

export const TAPEOUT_XLAYER = {
  chainId: XLAYER_CHAIN_ID,
  processorFactory: "0x1f09DAeFA827f02CBb40967cc91b259763760761" as Address,
  circuitBeacon: "0xf70d1ed4f62CF3780157B0b421b7E2F45bD0991C" as Address,
  transistorsContract: "0xa38e1d0f3d8e824b565d97171f3a767d934fd820" as Address,
  expectedCircuitImplementation:
    "0x977f217887E085D298Cb3819cDAD5A0ee35F29B2" as Address,
  erc1967ImplementationSlot:
    "0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc" as `0x${string}`,
} as const;

/**
 * Verified live TapeOut circuits on X Layer mainnet selected for DSRN Gate 1.
 *
 * Primary reference circuit:
 *   CPU[41] ("secp256k1") #6 — self-contained 72-gate pure-NAND 8-bit full adder
 *   with carry-in (nIn=17, nOut=9, nState=0). Supports both 8-bit unsigned addition
 *   and 8-bit two's-complement subtraction with carry/borrow flag.
 *
 * Secondary combinational circuit:
 *   CPU[41] #9 — 137-gate 4-bit ALU (nIn=10, nOut=5, nState=0; op 0=AND, 1=OR, 2=XOR, 3=ADD).
 *
 * Stateful REF+LATCH circuit:
 *   CPU[2] ("Xehemoth") #10 — 31-byte REF to registered CPU 0xf044...349f #102
 *   (nIn=0, nOut=1, nState=2, gateCount=10), used to verify step() + LATCH + REF semantics.
 */
export const VERIFIED_XLAYER_CIRCUITS = {
  adder32: {
    label: "DSRN 32-bit Ripple-Carry State Transition Circuit (4x REF, 288 NAND)",
    processorIndex: 41,
    processor: "0xeab9f1fba310dbfd80cd2090679c80f155257f88" as Address,
    circuitId: 16n,
    nIn: 65,
    nOut: 36,
    nState: 0,
    gateCount: 288,
    tapeoutTxHash:
      "0xedfbe31ed0fffde7ab58c89e278aa71e16d287380dea67b631ddac989f5bf9fe" as `0x${string}`,
    tapeoutBlock: 77621218,
  },
  adder8: {
    label: "8-bit full adder with carry-in (pure NAND)",
    processorIndex: 41,
    processor: "0xeab9f1fba310dbfd80cd2090679c80f155257f88" as Address,
    circuitId: 6n,
    nIn: 17,
    nOut: 9,
    nState: 0,
    gateCount: 72,
  },
  alu4: {
    label: "4-bit ALU (AND/OR/XOR/ADD)",
    processorIndex: 41,
    processor: "0xeab9f1fba310dbfd80cd2090679c80f155257f88" as Address,
    circuitId: 9n,
    nIn: 10,
    nOut: 5,
    nState: 0,
    gateCount: 137,
  },
  statefulRefLatch: {
    label: "2-latch stateful oscillator via REF",
    processorIndex: 2,
    processor: "0xe0ef4fffd869cbd24b2f83e6d2d83109937e05ff" as Address,
    circuitId: 10n,
    nIn: 0,
    nOut: 1,
    nState: 2,
    gateCount: 10,
  },
} as const;

export const FACTORY_ABI = [
  {
    type: "function",
    name: "owner",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "address" }],
  },
  {
    type: "function",
    name: "isSealed",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    type: "function",
    name: "cpuCount",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "cpuAt",
    stateMutability: "view",
    inputs: [{ name: "i", type: "uint256" }],
    outputs: [{ name: "", type: "address" }],
  },
  {
    type: "function",
    name: "isCPU",
    stateMutability: "view",
    inputs: [{ name: "cpu", type: "address" }],
    outputs: [{ name: "", type: "bool" }],
  },
] as const;

export const BEACON_ABI = [
  {
    type: "function",
    name: "implementation",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "address" }],
  },
  {
    type: "function",
    name: "owner",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "address" }],
  },
] as const;

export const PROCESSOR_ABI = [
  {
    type: "function",
    name: "name",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "string" }],
  },
  {
    type: "function",
    name: "symbol",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "string" }],
  },
  {
    type: "function",
    name: "nextId",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "factory",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "address" }],
  },
  {
    type: "function",
    name: "TAPEOUT_FEE",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "transistors",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "address" }],
  },
  {
    type: "function",
    name: "circuitInfo",
    stateMutability: "view",
    inputs: [{ name: "id", type: "uint256" }],
    outputs: [
      { name: "nIn", type: "uint32" },
      { name: "nOut", type: "uint32" },
      { name: "nState", type: "uint32" },
      { name: "gateCount", type: "uint32" },
    ],
  },
  {
    type: "function",
    name: "netlist",
    stateMutability: "view",
    inputs: [{ name: "id", type: "uint256" }],
    outputs: [{ name: "", type: "bytes" }],
  },
  {
    type: "function",
    name: "eval",
    stateMutability: "view",
    inputs: [
      { name: "id", type: "uint256" },
      { name: "inputs", type: "bytes" },
    ],
    outputs: [{ name: "", type: "bytes" }],
  },
  {
    type: "function",
    name: "step",
    stateMutability: "view",
    inputs: [
      { name: "id", type: "uint256" },
      { name: "state", type: "bytes" },
      { name: "inputs", type: "bytes" },
    ],
    outputs: [
      { name: "newState", type: "bytes" },
      { name: "outputs", type: "bytes" },
    ],
  },
] as const;

export const TRANSISTORS_ABI = [
  {
    type: "function",
    name: "mintPrice",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "protocolFee",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
] as const;
