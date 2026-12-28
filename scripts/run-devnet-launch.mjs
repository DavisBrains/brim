
import fs from "node:fs";
import path from "node:path";
import { Connection, Keypair, PublicKey, Transaction, TransactionInstruction, LAMPORTS_PER_SOL } from "@solana/web3.js";
import { address, createNoopSigner, createSolanaRpc } from "@solana/kit";
import {
  DynamicBondingCurveClient,
  buildCurveWithMarketCap,
  deriveDbcPoolAddress,
  ActivationType,
  CollectFeeMode,
  MigrationOption,
  MigrationFeeOption,
  BaseFeeMode,
  TokenType,
  TokenDecimal,
  TokenAuthorityOption,
} from "@meteora-ag/dynamic-bonding-curve-sdk";

const PROOF_DIR = "/workspace/meteora-shipmas/brim-proof";
const KEYPAIR_PATH = path.join(PROOF_DIR, "devnet-demo-keypair.json");
const OUTPUT_PATH = path.join(PROOF_DIR, "devnet-launch.json");
const NATIVE_MINT = "So11111111111111111111111111111111111111112";

const heliusKey = process.env.HELIUS_API_KEY;
const rpcUrl = heliusKey
  ? `https://devnet.helius-rpc.com/?api-key=${heliusKey}`
  : "https://api.devnet.solana.com";
const publicDevnetUrl = "https://api.devnet.solana.com";

console.log("Using Devnet RPC:", heliusKey ? "Helius Devnet" : "Public Solana Devnet");

const connection = new Connection(rpcUrl, "confirmed");
const publicConnection = new Connection(publicDevnetUrl, "confirmed");
const kitRpc = createSolanaRpc(rpcUrl);
const dbcClient = new DynamicBondingCurveClient(kitRpc);

// Load or generate demo keypair (never log secret key)
let payer;
if (fs.existsSync(KEYPAIR_PATH)) {
  const raw = JSON.parse(fs.readFileSync(KEYPAIR_PATH, "utf8"));
  payer = Keypair.fromSecretKey(Uint8Array.from(raw));
  console.log("Loaded existing Devnet demo wallet:", payer.publicKey.toBase58());
} else {
  payer = Keypair.generate();
  fs.writeFileSync(KEYPAIR_PATH, JSON.stringify(Array.from(payer.secretKey)), { mode: 0o600 });
  console.log("Generated new Devnet demo wallet:", payer.publicKey.toBase58());
}

// Check balance and airdrop if needed
let balance = await connection.getBalance(payer.publicKey);
console.log("Current balance (SOL):", (balance / LAMPORTS_PER_SOL).toFixed(4));

if (balance < 0.15 * LAMPORTS_PER_SOL) {
  console.log("Requesting Devnet SOL airdrop...");
  let airdropped = false;
  for (const [label, conn, amt] of [
    ["public-1SOL", publicConnection, 1 * LAMPORTS_PER_SOL],
    ["helius-1SOL", connection, 1 * LAMPORTS_PER_SOL],
    ["public-0.5SOL", publicConnection, 0.5 * LAMPORTS_PER_SOL],
  ]) {
    try {
      const sig = await conn.requestAirdrop(payer.publicKey, amt);
      await connection.confirmTransaction(sig, "confirmed");
      balance = await connection.getBalance(payer.publicKey);
      console.log(`Airdrop succeeded via ${label}. New balance:`, (balance / LAMPORTS_PER_SOL).toFixed(4), "SOL");
      airdropped = true;
      break;
    } catch (e) {
      console.log(`Airdrop attempt ${label} failed:`, e.message?.slice(0, 140));
    }
  }
  if (!airdropped && balance < 0.05 * LAMPORTS_PER_SOL) {
    throw new Error("Could not obtain Devnet SOL via airdrop. Balance too low: " + balance);
  }
}

function kitIxToWeb3(ix) {
  return new TransactionInstruction({
    programId: new PublicKey(ix.programAddress),
    keys: (ix.accounts || []).map((a) => ({
      pubkey: new PublicKey(a.address),
      isSigner: (a.role & 2) !== 0,
      isWritable: (a.role & 1) !== 0,
    })),
    data: Buffer.from(ix.data || new Uint8Array()),
  });
}

async function sendKitInstructions(instructions, signers, label) {
  const tx = new Transaction();
  for (const ix of instructions) {
    tx.add(kitIxToWeb3(ix));
  }
  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash("confirmed");
  tx.recentBlockhash = blockhash;
  tx.feePayer = payer.publicKey;
  tx.sign(...signers);
  const sig = await connection.sendRawTransaction(tx.serialize(), { skipPreflight: false });
  await connection.confirmTransaction({ signature: sig, blockhash, lastValidBlockHeight }, "confirmed");
  console.log(`Confirmed ${label}: ${sig}`);
  return sig;
}

// Generate fresh config, baseMint, and dedicated prizePoolWallet
const configKeypair = Keypair.generate();
const baseMintKeypair = Keypair.generate();
const prizePoolKeypair = Keypair.generate();

const payerSigner = createNoopSigner(address(payer.publicKey.toBase58()));
const configSigner = createNoopSigner(address(configKeypair.publicKey.toBase58()));
const baseMintSigner = createNoopSigner(address(baseMintKeypair.publicKey.toBase58()));
const prizePoolAddress = address(prizePoolKeypair.publicKey.toBase58());
const quoteMintAddress = address(NATIVE_MINT);

// Build real Meteora DBC curve config matching Brim Day 1-4 spec:
// - Fee Scheduler (Exponential decay: 50% -> 2% over 60 min / 12 periods)
// - Partner/Creator fee split (80% Partner prize-pool wallet / 20% Creator)
// - DAMM v2 migration with 100% permanently locked LP (60% partner / 40% creator)
const curveConfig = buildCurveWithMarketCap({
  initialMarketCap: 30,       // 30 SOL initial MC
  migrationMarketCap: 150,    // 150 SOL graduation target
  activationType: ActivationType.Timestamp,
  token: {
    tokenType: TokenType.SPLToken,
    tokenBaseDecimal: TokenDecimal.SIX,
    tokenQuoteDecimal: 9,
    tokenAuthorityOption: TokenAuthorityOption.Immutable,
    totalTokenSupply: 1_000_000_000,
    leftover: 0,
  },
  fee: {
    baseFeeParams: {
      baseFeeMode: BaseFeeMode.FeeSchedulerExponential,
      feeSchedulerParam: {
        startingFeeBps: 5000,   // 50% opening anti-snipe fee
        endingFeeBps: 200,      // 2% base trading fee
        numberOfPeriod: 12,
        totalDuration: 3600,    // 60 minutes decay
      },
    },
    dynamicFeeEnabled: true,
    collectFeeMode: CollectFeeMode.QuoteToken,
    creatorTradingFeePercentage: 20, // 80% Partner (Prize Pool) / 20% Creator
    poolCreationFee: 0,
    enableFirstSwapWithMinFee: false,
  },
  migration: {
    migrationOption: MigrationOption.MET_DAMM_V2,
    migrationFeeOption: MigrationFeeOption.FixedBps200,
    migrationFee: {
      feePercentage: 0,
      creatorFeePercentage: 0,
    },
  },
  liquidityDistribution: {
    partnerPermanentLockedLiquidityPercentage: 60,
    partnerLiquidityPercentage: 0,
    creatorPermanentLockedLiquidityPercentage: 40,
    creatorLiquidityPercentage: 0,
  },
  lockedVesting: {
    totalLockedVestingAmount: 0,
    numberOfVestingPeriod: 0,
    cliffUnlockAmount: 0,
    totalVestingDuration: 0,
    cliffDurationFromMigrationTime: 0,
  },
});

console.log("Building createConfig2 instructions...");
const { instructions: configIxs } = await dbcClient.partner.createConfig2({
  ...curveConfig,
  config: configSigner,
  feeClaimer: prizePoolAddress,
  leftoverReceiver: prizePoolAddress,
  quoteMint: quoteMintAddress,
  payer: payerSigner,
  transferFeeParameters: null,
});

const createConfigTx = await sendKitInstructions(configIxs, [payer, configKeypair], "createConfig2");

console.log("Building createPool instructions...");
const { instructions: poolIxs } = await dbcClient.creator.createPool({
  name: "Brim Shipmas Cup",
  symbol: "BRIMC",
  uri: "https://davisbrains.github.io/brim/brimc.json",
  payer: payerSigner,
  poolCreator: payerSigner,
  config: configSigner.address,
  baseMint: baseMintSigner,
});

const createPoolTx = await sendKitInstructions(poolIxs, [payer, baseMintKeypair], "createPool");

const poolAddress = await deriveDbcPoolAddress(quoteMintAddress, baseMintSigner.address, configSigner.address);

const proof = {
  network: "solana-devnet",
  contestName: "Brim Shipmas Cup",
  tokenSymbol: "BRIMC",
  payerWallet: payer.publicKey.toBase58(),
  configAddress: configKeypair.publicKey.toBase58(),
  poolAddress: String(poolAddress),
  baseMint: baseMintKeypair.publicKey.toBase58(),
  quoteMint: NATIVE_MINT,
  prizePoolWallet: prizePoolKeypair.publicKey.toBase58(),
  createConfigTx,
  createPoolTx,
  parameters: {
    initialMarketCapSol: 30,
    migrationMarketCapSol: 150,
    feeSchedulerMode: "Exponential",
    startingFeeBps: 5000,
    endingFeeBps: 200,
    decayPeriods: 12,
    decayDurationSeconds: 3600,
    partnerFeeSharePct: 80,
    creatorFeeSharePct: 20,
    migrationTarget: "DAMM v2",
    migrationFeeBps: 200,
    partnerPermanentLockedLpPct: 60,
    creatorPermanentLockedLpPct: 40,
  },
  timestamp: new Date().toISOString(),
  solscan: {
    createConfigTx: `https://solscan.io/tx/${createConfigTx}?cluster=devnet`,
    createPoolTx: `https://solscan.io/tx/${createPoolTx}?cluster=devnet`,
    configAddress: `https://solscan.io/account/${configKeypair.publicKey.toBase58()}?cluster=devnet`,
    poolAddress: `https://solscan.io/account/${String(poolAddress)}?cluster=devnet`,
    baseMint: `https://solscan.io/account/${baseMintKeypair.publicKey.toBase58()}?cluster=devnet`,
    prizePoolWallet: `https://solscan.io/account/${prizePoolKeypair.publicKey.toBase58()}?cluster=devnet`,
  },
};

fs.writeFileSync(OUTPUT_PATH, JSON.stringify(proof, null, 2));
console.log("=== DEVNET LAUNCH COMPLETE ===");
console.log(JSON.stringify(proof, null, 2));
