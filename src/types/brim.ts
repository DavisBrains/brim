export interface ContestConfig {
  contestName: string;
  tokenSymbol: string;
  category: "Meme Cup" | "Video Challenge" | "Research Bounty" | "Custom";
  initialMarketCapSol: number;
  graduationTargetSol: number;
  prizeSplit: [number, number, number]; // 1st, 2nd, 3rd percentages summing to 100
  prizePoolWallet: string;
  startingFeeBps: number; // e.g., 5000 = 50%
  endingFeeBps: number;   // e.g., 200 = 2%
  decayDurationMinutes: number; // e.g., 60 min
  partnerFeeSharePct: number;   // e.g., 80% routed to prize pool wallet
  lockedLpPartnerPct: number;   // e.g., 60% permanently locked partner LP on DAMM v2
}

export interface ContestPreset {
  id: string;
  label: "Meme Cup" | "Video Challenge" | "Research Bounty";
  tagline: string;
  defaultVolumeUsd: number;
  config: ContestConfig;
}

export interface BrimEconomics {
  solPriceUsd: number;
  volumeUsd: number;
  volumeSol: number;
  graduationVolumeUsd: number;
  fillRatio: number;         // 0..1 for the Pot
  isGraduated: boolean;
  overflowVolumeUsd: number; // Volume past graduation
  effectiveAvgDbcFeePct: number;
  totalDbcFeesUsd: number;
  prizePoolUsd: number;
  prizePoolSol: number;
  creatorOpsUsd: number;
  payouts: {
    place: 1 | 2 | 3;
    pct: number;
    potUsd: number;
    potSol: number;
    monthlyOverflowUsd: number;
    monthlyOverflowSol: number;
  }[];
  projectedMonthlyOverflowPoolUsd: number;
  projectedMonthlyOverflowPoolSol: number;
  phase: "Launch" | "Submissions" | "Finale" | "DAMM v2 Graduated";
}

export interface DevnetLaunchProof {
  network: "solana-devnet";
  contestName: string;
  tokenSymbol: string;
  payerWallet: string;
  configAddress: string;
  poolAddress: string;
  baseMint: string;
  quoteMint: string;
  prizePoolWallet: string;
  createConfigTx: string;
  createPoolTx: string;
  timestamp: string;
  solscan: {
    createConfigTx: string;
    createPoolTx: string;
    configAddress: string;
    poolAddress: string;
    baseMint: string;
    prizePoolWallet: string;
  };
}

export const SOL_PRICE_USD = 185;

export const CONTEST_PRESETS: ContestPreset[] = [
  {
    id: "meme-cup",
    label: "Meme Cup",
    tagline: "Fast-moving community meme sprint with aggressive anti-snipe decay",
    defaultVolumeUsd: 680_000,
    config: {
      contestName: "Brim Shipmas Meme Cup",
      tokenSymbol: "BRIMC",
      category: "Meme Cup",
      initialMarketCapSol: 30,
      graduationTargetSol: 150,
      prizeSplit: [50, 30, 20],
      prizePoolWallet: "DHFfnzU4GhmbVjZurFUhd7RrWAirmBWuKexsL1N5GN6Q",
      startingFeeBps: 5000,
      endingFeeBps: 200,
      decayDurationMinutes: 60,
      partnerFeeSharePct: 80,
      lockedLpPartnerPct: 60,
    },
  },
  {
    id: "video-challenge",
    label: "Video Challenge",
    tagline: "Higher graduation target built for multi-day motion & video campaigns",
    defaultVolumeUsd: 1_150_000,
    config: {
      contestName: "Meteora Motion Masters",
      tokenSymbol: "MMVID",
      category: "Video Challenge",
      initialMarketCapSol: 40,
      graduationTargetSol: 240,
      prizeSplit: [55, 28, 17],
      prizePoolWallet: "DHFfnzU4GhmbVjZurFUhd7RrWAirmBWuKexsL1N5GN6Q",
      startingFeeBps: 4500,
      endingFeeBps: 200,
      decayDurationMinutes: 90,
      partnerFeeSharePct: 80,
      lockedLpPartnerPct: 65,
    },
  },
  {
    id: "research-bounty",
    label: "Research Bounty",
    tagline: "Deep-dive thread & protocol research arena with steady base fees",
    defaultVolumeUsd: 420_000,
    config: {
      contestName: "Solana Deep Research Open",
      tokenSymbol: "SDRO",
      category: "Research Bounty",
      initialMarketCapSol: 25,
      graduationTargetSol: 120,
      prizeSplit: [45, 35, 20],
      prizePoolWallet: "DHFfnzU4GhmbVjZurFUhd7RrWAirmBWuKexsL1N5GN6Q",
      startingFeeBps: 3500,
      endingFeeBps: 150,
      decayDurationMinutes: 45,
      partnerFeeSharePct: 75,
      lockedLpPartnerPct: 60,
    },
  },
];

/** Exponential Fee Scheduler formula matching Meteora DBC FeeSchedulerExponential */
export function feeAtMinuteBps(
  minute: number,
  startingFeeBps: number,
  endingFeeBps: number,
  totalMinutes: number,
  periods = 12
): number {
  if (totalMinutes <= 0 || minute >= totalMinutes) return endingFeeBps;
  if (minute <= 0) return startingFeeBps;
  const periodLen = totalMinutes / periods;
  const k = Math.min(periods, Math.floor(minute / periodLen));
  const ratio = endingFeeBps / Math.max(startingFeeBps, 1);
  const fee = startingFeeBps * Math.pow(ratio, k / periods);
  return Math.max(endingFeeBps, Math.round(fee));
}

export function calculateBrimEconomics(
  config: ContestConfig,
  volumeUsd: number
): BrimEconomics {
  const solPriceUsd = SOL_PRICE_USD;
  const volumeSol = volumeUsd / solPriceUsd;

  // Approximate cumulative trading volume needed to fill the bonding curve to graduation:
  // ~18x the graduation quote target in two-way trading turnover.
  const graduationVolumeUsd = Math.max(120_000, config.graduationTargetSol * solPriceUsd * 16);
  const fillRatio = Math.min(1, volumeUsd / graduationVolumeUsd);
  const isGraduated = volumeUsd >= graduationVolumeUsd;
  const overflowVolumeUsd = Math.max(0, volumeUsd - graduationVolumeUsd);

  // Weighted average DBC fee: small opening sniper window + base fee for organic flow
  const baseFeePct = config.endingFeeBps / 100;
  const sniperBoostPct = Math.min(1.6, ((config.startingFeeBps - config.endingFeeBps) / 10000) * 2.2);
  const effectiveAvgDbcFeePct = baseFeePct + sniperBoostPct * (1 - fillRatio * 0.45);

  const dbcVolumeUsd = Math.min(volumeUsd, graduationVolumeUsd);
  const totalDbcFeesUsd = dbcVolumeUsd * (effectiveAvgDbcFeePct / 100);
  const prizePoolUsd = totalDbcFeesUsd * (config.partnerFeeSharePct / 100);
  const prizePoolSol = prizePoolUsd / solPriceUsd;
  const creatorOpsUsd = totalDbcFeesUsd - prizePoolUsd;

  // Post-graduation DAMM v2 Overflow (proposed winner yield model):
  // Assumes post-graduation monthly volume scales with overflow traction, at 2.0% DAMM v2 LP fee,
  // with configured locked partner LP share allocated to Brim's proposed winner reward pool.
  const dammFeeRate = 0.02;
  const projectedMonthlyDammVolumeUsd = isGraduated
    ? Math.max(overflowVolumeUsd * 1.35, graduationVolumeUsd * 0.45)
    : 0;
  const projectedMonthlyOverflowPoolUsd =
    projectedMonthlyDammVolumeUsd * dammFeeRate * (config.lockedLpPartnerPct / 100);
  const projectedMonthlyOverflowPoolSol = projectedMonthlyOverflowPoolUsd / solPriceUsd;

  const payouts = ([1, 2, 3] as const).map((place, idx) => {
    const pct = config.prizeSplit[idx];
    const potUsd = prizePoolUsd * (pct / 100);
    const monthlyOverflowUsd = projectedMonthlyOverflowPoolUsd * (pct / 100);
    return {
      place,
      pct,
      potUsd,
      potSol: potUsd / solPriceUsd,
      monthlyOverflowUsd,
      monthlyOverflowSol: monthlyOverflowUsd / solPriceUsd,
    };
  });

  let phase: BrimEconomics["phase"] = "Launch";
  if (isGraduated) phase = "DAMM v2 Graduated";
  else if (fillRatio >= 0.72) phase = "Finale";
  else if (fillRatio >= 0.25) phase = "Submissions";

  return {
    solPriceUsd,
    volumeUsd,
    volumeSol,
    graduationVolumeUsd,
    fillRatio,
    isGraduated,
    overflowVolumeUsd,
    effectiveAvgDbcFeePct,
    totalDbcFeesUsd,
    prizePoolUsd,
    prizePoolSol,
    creatorOpsUsd,
    payouts,
    projectedMonthlyOverflowPoolUsd,
    projectedMonthlyOverflowPoolSol,
    phase,
  };
}
