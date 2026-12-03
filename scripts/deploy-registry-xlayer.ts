import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  createWalletClient,
  fallback,
  formatEther,
  http,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import {
  createXLayerPublicClient,
  getConfiguredRpcUrls,
} from "../src/tapeout/adapter.js";
import { XLAYER_CHAIN_ID, xLayer } from "../src/tapeout/constants.js";
import {
  deployDsrnRegistry,
  loadCompiledRegistryBytecode,
} from "../src/registry/index.js";

async function main() {
  const pk = process.env.DEPLOYER_PRIVATE_KEY?.trim() as
    | `0x${string}`
    | undefined;
  if (!pk || !/^0x[0-9a-fA-F]{64}$/.test(pk)) {
    throw new Error(
      "Missing or invalid DEPLOYER_PRIVATE_KEY env var (expected 0x-prefixed 32-byte hex).",
    );
  }

  const account = privateKeyToAccount(pk);
  const publicClient = createXLayerPublicClient();
  const chainId = await publicClient.getChainId();
  if (chainId !== XLAYER_CHAIN_ID) {
    throw new Error(`Expected X Layer chain ${XLAYER_CHAIN_ID}, got ${chainId}`);
  }

  const [balance, gasPrice] = await Promise.all([
    publicClient.getBalance({ address: account.address }),
    publicClient.getGasPrice(),
  ]);

  console.log(`Deployer: ${account.address}`);
  console.log(`Balance:  ${formatEther(balance)} OKB`);
  console.log(`GasPrice: ${gasPrice} wei`);

  if (balance === 0n) {
    throw new Error(
      `Deployer ${account.address} has 0 OKB on X Layer mainnet. Fund it with OKB before deploying.`,
    );
  }

  const urls = getConfiguredRpcUrls();
  const walletClient = createWalletClient({
    account,
    chain: xLayer,
    transport: fallback(
      urls.map((url) => http(url, { timeout: 20_000, retryCount: 2 })),
      { rank: false },
    ),
  });

  const bytecode = loadCompiledRegistryBytecode();
  console.log("Deploying DsrnRegistry to X Layer mainnet...");
  const deployed = await deployDsrnRegistry(walletClient, publicClient, bytecode);

  const record = {
    deployedAt: new Date().toISOString(),
    chainId: XLAYER_CHAIN_ID,
    deployer: account.address,
    registryAddress: deployed.address,
    txHash: deployed.txHash,
    blockNumber: deployed.blockNumber.toString(),
    explorerUrl: `https://www.oklink.com/xlayer/address/${deployed.address}`,
    txUrl: `https://www.oklink.com/xlayer/tx/${deployed.txHash}`,
  };

  const outPath = resolve("fixtures/xlayer-registry-deployment.json");
  writeFileSync(outPath, JSON.stringify(record, null, 2) + "\n", "utf8");

  console.log(`DsrnRegistry deployed at: ${deployed.address}`);
  console.log(`Tx hash: ${deployed.txHash}`);
  console.log(`Saved deployment record to ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
