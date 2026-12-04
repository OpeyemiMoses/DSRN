/**
 * Tape out DSRN's own 32-bit Ripple-Carry State Transition Circuit on X Layer Mainnet (196).
 *
 * Composes 4x REF to CPU[41] #6 (72-gate 8-bit full adder with carry-in) into a
 * single 288-gate, 32-bit ripple-carry full adder (nIn=65, nOut=36, nState=0).
 * Supports both 32-bit unsigned addition (0..4,294,967,295) and 32-bit
 * two's-complement subtraction with hardware carry/borrow detection in one call.
 *
 * Saves verifiable mainnet deployment + 8 live test vectors to:
 *   fixtures/dsrn-circuit32-tapeout.json
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { createWalletClient, fallback, http, parseAbi, parseEventLogs } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import {
  TapeOutXLayerAdapter,
  getConfiguredRpcUrls,
} from "../src/tapeout/adapter.js";
import { VERIFIED_XLAYER_CIRCUITS, XLAYER_CHAIN_ID, xLayer } from "../src/tapeout/constants.js";
import {
  OP_REF,
  bytesToHex,
  encodeNetlist,
  evaluatePackedStep,
  packBitsHex,
  unpackBitsHex,
  type Bit,
  type NetlistElement,
} from "../src/tapeout/tap02.js";

function loadPrivateKey(): `0x${string}` {
  const fromEnv = process.env.DEPLOYER_PRIVATE_KEY?.trim();
  if (fromEnv) return (fromEnv.startsWith("0x") ? fromEnv : `0x${fromEnv}`) as `0x${string}`;

  const envLocalPath = resolve(process.cwd(), ".env.local");
  if (existsSync(envLocalPath)) {
    const content = readFileSync(envLocalPath, "utf8");
    for (const line of content.split(/\r?\n/)) {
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

function decodeAdder32Output(outHex: `0x${string}`): {
  sum32: number;
  carryOut: Bit;
  byteCarries: [Bit, Bit, Bit, Bit];
} {
  const bits = unpackBitsHex(outHex, 36);
  const sumBits: Bit[] = [
    ...bits.slice(0, 8),
    ...bits.slice(9, 17),
    ...bits.slice(18, 26),
    ...bits.slice(27, 35),
  ];
  let sum = 0n;
  for (let i = 0; i < 32; i++) {
    if (sumBits[i] === 1) sum |= 1n << BigInt(i);
  }
  return {
    sum32: Number(sum),
    carryOut: bits[35]!,
    byteCarries: [bits[8]!, bits[17]!, bits[26]!, bits[35]!],
  };
}

async function main() {
  const pk = loadPrivateKey();
  const account = privateKeyToAccount(pk);
  const adapter = new TapeOutXLayerAdapter();
  const cpu41 = VERIFIED_XLAYER_CIRCUITS.adder8.processor;

  const elements: NetlistElement[] = [];
  let carrySig = 66; // cin wire
  for (let byteIdx = 0; byteIdx < 4; byteIdx++) {
    const aBase = 2 + byteIdx * 8;
    const bBase = 34 + byteIdx * 8;
    const ins: number[] = [];
    for (let i = 0; i < 8; i++) ins.push(aBase + i);
    for (let i = 0; i < 8; i++) ins.push(bBase + i);
    ins.push(carrySig);
    const firstOut = 67 + byteIdx * 9;
    elements.push({ op: OP_REF, cpu: cpu41, circuitId: 6n, ins, nOut: 9, firstOut });
    carrySig = firstOut + 8;
  }

  const netlistBytes = encodeNetlist(elements);
  const netlistHex = bytesToHex(netlistBytes);

  const tapeoutAbi = parseAbi([
    "function TAPEOUT_FEE() view returns (uint256)",
    "function nextId() view returns (uint256)",
    "function ownerOf(uint256 tokenId) view returns (address)",
    "function tapeout(bytes netlist, uint32 nIn, uint32 nOut) payable returns (uint256)",
    "event Transfer(address indexed from, address indexed to, uint256 indexed tokenId)",
  ]);

  const fee = await adapter.client.readContract({
    address: cpu41,
    abi: tapeoutAbi,
    functionName: "TAPEOUT_FEE",
  });

  const sim = await adapter.client.simulateContract({
    account,
    address: cpu41,
    abi: tapeoutAbi,
    functionName: "tapeout",
    args: [netlistHex, 65, 36],
    value: fee,
  });

  console.log(`Simulated tapeout on CPU[41] (${cpu41}) -> predicted circuitId=#${sim.result.toString()} (fee=${fee} wei)`);

  const urls = getConfiguredRpcUrls();
  const walletClient = createWalletClient({
    account,
    chain: xLayer,
    transport: fallback(urls.map((u) => http(u, { timeout: 25_000 }))),
  });

  const txHash = await walletClient.writeContract({
    address: cpu41,
    abi: tapeoutAbi,
    functionName: "tapeout",
    args: [netlistHex, 65, 36],
    value: fee,
  });
  console.log(`Broadcasted tapeout tx: ${txHash}`);

  const receipt = await adapter.client.waitForTransactionReceipt({ hash: txHash });
  if (receipt.status !== "success") {
    throw new Error(`Tapeout tx reverted: ${txHash}`);
  }

  const transferLogs = parseEventLogs({
    abi: tapeoutAbi,
    eventName: "Transfer",
    logs: receipt.logs,
  });
  const circuitId = transferLogs[0]?.args.tokenId ?? sim.result;
  console.log(`Confirmed on X Layer block #${receipt.blockNumber} -> DSRN Circuit ID #${circuitId.toString()}`);

  const [owner, loaded] = await Promise.all([
    adapter.client.readContract({
      address: cpu41,
      abi: tapeoutAbi,
      functionName: "ownerOf",
      args: [circuitId],
      blockNumber: receipt.blockNumber,
    }),
    adapter.loadCircuitFromChain(cpu41, circuitId, {
      blockNumber: receipt.blockNumber,
    }),
  ]);

  const testCases: Array<[string, number, number, Bit, number, Bit]> = [
    ["0 + 0", 0, 0, 0, 0, 0],
    ["$1,499.00 + $250.00 (cents)", 149900, 25000, 0, 174900, 0],
    ["Byte 0->1 ripple (255 + 1)", 255, 1, 0, 256, 0],
    ["Byte 1->2 ripple (65535 + 1)", 65535, 1, 0, 65536, 0],
    ["Byte 2->3 ripple (16777215 + 1)", 16777215, 1, 0, 16777216, 0],
    ["32-bit overflow (0xFFFFFFFF + 1)", 0xffffffff, 1, 0, 0, 1],
    ["Sub 100000 - 35000 (2s comp)", 100000, (~35000) >>> 0, 1, 65000, 1],
    ["Sub underflow 1000 - 2500 (cout=0)", 1000, (~2500) >>> 0, 1, (1000 - 2500) >>> 0, 0],
  ];

  const verifiedVectors = [];
  for (const [label, a, b, cin, expSum, expCout] of testCases) {
    const inputsHex = packBitsHex([...uint32ToBits(a), ...uint32ToBits(b), cin]);
    const onChainHex = await adapter.evalOnChain(cpu41, circuitId, inputsHex, receipt.blockNumber);
    const local = evaluatePackedStep(loaded.circuit, "0x", inputsHex);
    const dec = decodeAdder32Output(onChainHex);
    const matchesBitForBit =
      onChainHex.toLowerCase() === local.outputsHex.toLowerCase() &&
      dec.sum32 === expSum &&
      dec.carryOut === expCout;
    if (!matchesBitForBit) {
      throw new Error(`Vector mismatch on ${label}: onChain=${onChainHex}, local=${local.outputsHex}`);
    }
    verifiedVectors.push({
      label,
      a,
      b,
      cin,
      inputsHex,
      onChainHex,
      localHex: local.outputsHex,
      sum32: dec.sum32,
      carryOut: dec.carryOut,
      matchesBitForBit,
    });
    console.log(`VERIFIED LIVE ON X LAYER: ${label} -> sum=${dec.sum32} cout=${dec.carryOut}`);
  }

  const proof = {
    name: "DSRN 32-bit Ripple-Carry State Transition Circuit",
    chainId: XLAYER_CHAIN_ID,
    processorIndex: 41,
    processor: cpu41,
    circuitId: circuitId.toString(),
    owner,
    txHash,
    blockNumber: receipt.blockNumber.toString(),
    gasUsed: receipt.gasUsed.toString(),
    tapeoutFeeWei: fee.toString(),
    info: loaded.info,
    netlistByteLength: netlistBytes.length,
    netlistHex,
    reencodedMatches: loaded.reencodedMatches,
    refClosure: loaded.refClosure.map((r) => ({
      processor: r.processor,
      circuitId: r.circuitId.toString(),
      info: r.info,
    })),
    explorerTxUrl: `https://www.oklink.com/xlayer/tx/${txHash}`,
    explorerProcessorUrl: `https://www.oklink.com/xlayer/address/${cpu41}`,
    verifiedVectors,
  };

  const outPath = resolve(process.cwd(), "fixtures/dsrn-circuit32-tapeout.json");
  writeFileSync(outPath, JSON.stringify(proof, null, 2) + "\n", "utf8");
  console.log(`\nSaved verifiable proof to ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
