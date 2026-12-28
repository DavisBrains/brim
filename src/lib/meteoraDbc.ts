import {
  Connection,
  Keypair,
  PublicKey,
  Transaction,
  TransactionInstruction,
  LAMPORTS_PER_SOL,
} from "@solana/web3.js";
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
import type { ContestConfig, DevnetLaunchProof } from "../types/brim";

export const DEVNET_RPC_URL = "https://api.devnet.solana.com";
export const NATIVE_SOL_MINT = "So11111111111111111111111111111111111111112";

export interface SolanaWalletProvider {
  isPhantom?: boolean;
  isSolflare?: boolean;
  publicKey?: PublicKey | null;
  connect: () => Promise<{ publicKey: PublicKey }>;
  disconnect?: () => Promise<void>;
  signTransaction: (tx: Transaction) => Promise<Transaction>;
}

declare global {
  interface Window {
    phantom?: { solana?: SolanaWalletProvider };
    solana?: SolanaWalletProvider;
    solflare?: SolanaWalletProvider;
  }
}

export function getAvailableWallets(): { id: "phantom" | "solflare"; name: string; provider: SolanaWalletProvider | null }[] {
  const phantom = window.phantom?.solana?.isPhantom
    ? window.phantom.solana
    : window.solana?.isPhantom
      ? window.solana
      : null;
  const solflare = window.solflare?.isSolflare ? window.solflare : null;
  return [
    { id: "phantom", name: "Phantom", provider: phantom },
    { id: "solflare", name: "Solflare", provider: solflare },
  ];
}

export interface SdkCurvePreview {
  valid: boolean;
  error?: string;
  migrationQuoteThresholdSol: string;
  sqrtStartPrice: string;
  curveSegments: number;
  startingFeePct: string;
  endingFeePct: string;
  partnerFeePct: number;
  creatorFeePct: number;
  partnerLockedLpPct: number;
  creatorLockedLpPct: number;
}

export function buildSdkCurveParams(config: ContestConfig) {
  const creatorTradingFeePercentage = Math.max(0, Math.min(100, 100 - config.partnerFeeSharePct));
  const partnerLocked = Math.max(10, Math.min(100, config.lockedLpPartnerPct));
  const creatorLocked = 100 - partnerLocked;

  return buildCurveWithMarketCap({
    initialMarketCap: Math.max(5, config.initialMarketCapSol),
    migrationMarketCap: Math.max(config.initialMarketCapSol + 20, config.graduationTargetSol),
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
          startingFeeBps: Math.max(config.endingFeeBps, Math.min(9900, config.startingFeeBps)),
          endingFeeBps: Math.max(25, Math.min(5000, config.endingFeeBps)),
          numberOfPeriod: 12,
          totalDuration: Math.max(60, config.decayDurationMinutes * 60),
        },
      },
      dynamicFeeEnabled: true,
      collectFeeMode: CollectFeeMode.QuoteToken,
      creatorTradingFeePercentage,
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
      partnerPermanentLockedLiquidityPercentage: partnerLocked,
      partnerLiquidityPercentage: 0,
      creatorPermanentLockedLiquidityPercentage: creatorLocked,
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
}

export function previewSdkCurve(config: ContestConfig): SdkCurvePreview {
  try {
    const built = buildSdkCurveParams(config);
    const thresholdSol = Number(built.migrationQuoteThreshold) / LAMPORTS_PER_SOL;
    return {
      valid: true,
      migrationQuoteThresholdSol: thresholdSol.toFixed(2),
      sqrtStartPrice: built.sqrtStartPrice.toString().slice(0, 14) + "…",
      curveSegments: built.curve.length,
      startingFeePct: (config.startingFeeBps / 100).toFixed(1) + "%",
      endingFeePct: (config.endingFeeBps / 100).toFixed(2) + "%",
      partnerFeePct: config.partnerFeeSharePct,
      creatorFeePct: 100 - config.partnerFeeSharePct,
      partnerLockedLpPct: config.lockedLpPartnerPct,
      creatorLockedLpPct: 100 - config.lockedLpPartnerPct,
    };
  } catch (e) {
    return {
      valid: false,
      error: e instanceof Error ? e.message : "Invalid curve parameters",
      migrationQuoteThresholdSol: "—",
      sqrtStartPrice: "—",
      curveSegments: 0,
      startingFeePct: "—",
      endingFeePct: "—",
      partnerFeePct: config.partnerFeeSharePct,
      creatorFeePct: 100 - config.partnerFeeSharePct,
      partnerLockedLpPct: config.lockedLpPartnerPct,
      creatorLockedLpPct: 100 - config.lockedLpPartnerPct,
    };
  }
}

function kitIxToWeb3(ix: {
  programAddress: string;
  accounts?: ReadonlyArray<{ address: string; role: number }>;
  data?: ArrayLike<number>;
}): TransactionInstruction {
  return new TransactionInstruction({
    programId: new PublicKey(ix.programAddress),
    keys: (ix.accounts ?? []).map((a) => ({
      pubkey: new PublicKey(a.address),
      isSigner: (a.role & 2) !== 0,
      isWritable: (a.role & 1) !== 0,
    })),
    data: Buffer.from(ix.data ? Array.from(ix.data) : []),
  });
}

export async function getDevnetBalanceSol(pubkey: PublicKey): Promise<number> {
  const conn = new Connection(DEVNET_RPC_URL, "confirmed");
  const lamports = await conn.getBalance(pubkey);
  return lamports / LAMPORTS_PER_SOL;
}

export async function launchBrimOnDevnet(
  config: ContestConfig,
  wallet: SolanaWalletProvider,
  onStatus: (msg: string) => void
): Promise<DevnetLaunchProof> {
  if (!wallet.publicKey) {
    throw new Error("Connect a Solana Devnet wallet first.");
  }

  let prizePoolPk: PublicKey;
  try {
    prizePoolPk = new PublicKey(config.prizePoolWallet.trim());
  } catch {
    throw new Error("Prize Pool Wallet must be a valid Solana public key.");
  }

  const connection = new Connection(DEVNET_RPC_URL, "confirmed");
  const kitRpc = createSolanaRpc(DEVNET_RPC_URL);
  const dbcClient = new DynamicBondingCurveClient(kitRpc);

  const payerPk = wallet.publicKey;
  const balance = await connection.getBalance(payerPk);
  if (balance < 0.05 * LAMPORTS_PER_SOL) {
    throw new Error(
      `Devnet balance too low (${(balance / LAMPORTS_PER_SOL).toFixed(4)} SOL). Fund your wallet at faucet.solana.com first.`
    );
  }

  const configKeypair = Keypair.generate();
  const baseMintKeypair = Keypair.generate();

  const payerSigner = createNoopSigner(address(payerPk.toBase58()));
  const configSigner = createNoopSigner(address(configKeypair.publicKey.toBase58()));
  const baseMintSigner = createNoopSigner(address(baseMintKeypair.publicKey.toBase58()));
  const prizePoolAddr = address(prizePoolPk.toBase58());
  const quoteMintAddr = address(NATIVE_SOL_MINT);

  onStatus("Building Meteora DBC curve & createConfig2 transaction…");
  const curveConfig = buildSdkCurveParams(config);

  const { instructions: configIxs } = await dbcClient.partner.createConfig2({
    ...curveConfig,
    config: configSigner,
    feeClaimer: prizePoolAddr,
    leftoverReceiver: prizePoolAddr,
    quoteMint: quoteMintAddr,
    payer: payerSigner,
    transferFeeParameters: null,
  });

  const tx1 = new Transaction();
  for (const ix of configIxs) tx1.add(kitIxToWeb3(ix));
  const bh1 = await connection.getLatestBlockhash("confirmed");
  tx1.recentBlockhash = bh1.blockhash;
  tx1.feePayer = payerPk;
  tx1.partialSign(configKeypair);

  onStatus("Approve Transaction 1/2 (createConfig2) in your wallet…");
  const signedTx1 = await wallet.signTransaction(tx1);
  const createConfigTx = await connection.sendRawTransaction(signedTx1.serialize(), { skipPreflight: false });
  onStatus("Confirming createConfig2 on Solana Devnet…");
  await connection.confirmTransaction({ signature: createConfigTx, ...bh1 }, "confirmed");

  onStatus("Building Meteora DBC createPool transaction…");
  const { instructions: poolIxs } = await dbcClient.creator.createPool({
    name: config.contestName.trim() || "Brim Contest",
    symbol: (config.tokenSymbol.trim() || "BRIMC").toUpperCase().slice(0, 10),
    uri: "https://davisbrains.github.io/brim/brimc.json",
    payer: payerSigner,
    poolCreator: payerSigner,
    config: configSigner.address,
    baseMint: baseMintSigner,
  });

  const tx2 = new Transaction();
  for (const ix of poolIxs) tx2.add(kitIxToWeb3(ix));
  const bh2 = await connection.getLatestBlockhash("confirmed");
  tx2.recentBlockhash = bh2.blockhash;
  tx2.feePayer = payerPk;
  tx2.partialSign(baseMintKeypair);

  onStatus("Approve Transaction 2/2 (createPool) in your wallet…");
  const signedTx2 = await wallet.signTransaction(tx2);
  const createPoolTx = await connection.sendRawTransaction(signedTx2.serialize(), { skipPreflight: false });
  onStatus("Confirming createPool on Solana Devnet…");
  await connection.confirmTransaction({ signature: createPoolTx, ...bh2 }, "confirmed");

  const poolAddress = await deriveDbcPoolAddress(
    quoteMintAddr,
    baseMintSigner.address,
    configSigner.address
  );

  return {
    network: "solana-devnet",
    contestName: config.contestName,
    tokenSymbol: config.tokenSymbol.toUpperCase(),
    payerWallet: payerPk.toBase58(),
    configAddress: configKeypair.publicKey.toBase58(),
    poolAddress: String(poolAddress),
    baseMint: baseMintKeypair.publicKey.toBase58(),
    quoteMint: NATIVE_SOL_MINT,
    prizePoolWallet: prizePoolPk.toBase58(),
    createConfigTx,
    createPoolTx,
    timestamp: new Date().toISOString(),
    solscan: {
      createConfigTx: `https://solscan.io/tx/${createConfigTx}?cluster=devnet`,
      createPoolTx: `https://solscan.io/tx/${createPoolTx}?cluster=devnet`,
      configAddress: `https://solscan.io/account/${configKeypair.publicKey.toBase58()}?cluster=devnet`,
      poolAddress: `https://solscan.io/account/${String(poolAddress)}?cluster=devnet`,
      baseMint: `https://solscan.io/account/${baseMintKeypair.publicKey.toBase58()}?cluster=devnet`,
      prizePoolWallet: `https://solscan.io/account/${prizePoolPk.toBase58()}?cluster=devnet`,
    },
  };
}
