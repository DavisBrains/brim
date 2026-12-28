import { Trophy, ArrowUpRight, Layers } from "lucide-react";
import type { BrimEconomics, ContestConfig } from "../types/brim";

interface ArenaPreviewProps {
  config: ContestConfig;
  economics: BrimEconomics;
}

const SAMPLE_CREATORS = [
  {
    rank: 1 as const,
    handle: "@sol_motion",
    title: "60s DBC → DAMM v2 Launch Film",
    votes: "1,420",
    badge: "1st Place",
  },
  {
    rank: 2 as const,
    handle: "@kairo_visuals",
    title: "Anti-Snipe Fee Decay Breakdown",
    votes: "1,085",
    badge: "2nd Place",
  },
  {
    rank: 3 as const,
    handle: "@mira_onchain",
    title: "Interactive Meme Pack & Thread",
    votes: "842",
    badge: "3rd Place",
  },
];

function fmtUsd(n: number): string {
  return `$${Math.round(n).toLocaleString()}`;
}

export function ArenaPreview({ config, economics }: ArenaPreviewProps) {
  return (
    <section
      id="arena"
      className="rounded-2xl border border-[#F5F2EA]/10 bg-[#101014]/90 p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-num uppercase tracking-[0.15em] text-[#F5B041]">
            <Trophy className="w-3.5 h-3.5" />
            Live Contest Arena Preview
          </div>
          <h2 className="text-xl sm:text-2xl font-display font-bold text-[#F5F2EA] mt-1">
            {config.contestName}{" "}
            <span className="text-sm font-mono-num font-semibold text-[#FF8A4C] align-middle ml-1">
              ${config.tokenSymbol}
            </span>
          </h2>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono-num">
          <div className="px-3 py-1.5 rounded-lg bg-[#08080A] border border-[#F5F2EA]/10">
            <span className="text-[#9A968E]">Pot: </span>
            <span className="text-[#FF8A4C] font-semibold">
              {fmtUsd(economics.prizePoolUsd)}
            </span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-[#08080A] border border-[#A855F7]/25">
            <span className="text-[#9A968E]">Overflow: </span>
            <span className="text-[#D8B4FE] font-semibold">
              {economics.isGraduated
                ? `${fmtUsd(economics.projectedMonthlyOverflowPoolUsd)}/mo`
                : "At Graduation"}
            </span>
          </div>
        </div>
      </div>

      {/* Podium Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {SAMPLE_CREATORS.map((creator, idx) => {
          const payout = economics.payouts[idx];
          const isFirst = creator.rank === 1;
          return (
            <div
              key={creator.handle}
              className={`rounded-xl border p-4 flex flex-col justify-between transition-colors ${
                isFirst
                  ? "border-[#F5B041]/40 bg-gradient-to-b from-[#F5B041]/10 via-[#0C0C10] to-[#0C0C10]"
                  : "border-[#F5F2EA]/10 bg-[#0C0C10]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span
                    className={`text-[11px] font-mono-num uppercase tracking-wider px-2 py-0.5 rounded ${
                      isFirst
                        ? "bg-[#F5B041]/20 text-[#F5B041] font-semibold"
                        : "bg-[#F5F2EA]/8 text-[#9A968E]"
                    }`}
                  >
                    {creator.badge} · {payout.pct}%
                  </span>
                  <span className="text-[11px] font-mono-num text-[#9A968E]">
                    {creator.votes} votes
                  </span>
                </div>

                <div className="mt-3">
                  <div className="text-sm font-semibold text-[#F5F2EA] flex items-center gap-1">
                    {creator.handle}
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#9A968E]" />
                  </div>
                  <div className="text-xs text-[#9A968E] mt-0.5">{creator.title}</div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-[#F5F2EA]/8 grid grid-cols-2 gap-2">
                <div>
                  <div className="text-[10px] font-mono-num uppercase text-[#9A968E]">
                    Pot Payout
                  </div>
                  <div className="text-base font-mono-num font-bold text-[#F5F2EA]">
                    {fmtUsd(payout.potUsd)}
                  </div>
                  <div className="text-[11px] font-mono-num text-[#FF8A4C]">
                    {payout.potSol.toFixed(2)} SOL
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-mono-num uppercase text-[#D8B4FE]">
                    Est. Overflow
                  </div>
                  <div className="text-base font-mono-num font-bold text-[#D8B4FE]">
                    {economics.isGraduated ? `${fmtUsd(payout.monthlyOverflowUsd)}/mo` : "—"}
                  </div>
                  <div className="text-[11px] font-mono-num text-[#9A968E]">
                    {economics.isGraduated
                      ? `${payout.monthlyOverflowSol.toFixed(2)} SOL/mo`
                      : "Post-grad LP"}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Transparent Onchain Fee-Routing Breakdown */}
      <div className="mt-5 rounded-xl border border-[#F5F2EA]/8 bg-[#08080A]/80 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono-num uppercase tracking-[0.14em] text-[#9A968E]">
            <Layers className="w-3.5 h-3.5 text-[#FF6414]" />
            Configured Onchain Fee Routing
          </span>
          <span className="text-[11px] font-mono-num text-[#9A968E]">
            DAMM v2 Locked LP: {config.lockedLpPartnerPct}% Partner / {100 - config.lockedLpPartnerPct}% Creator
          </span>
        </div>

        <div className="w-full h-2.5 rounded-full bg-[#16161C] overflow-hidden flex">
          <div
            className="h-full bg-gradient-to-r from-[#FF6414] to-[#F5B041]"
            style={{ width: `${config.partnerFeeSharePct}%` }}
            title="Configured Prize-Pool Fee Share"
          />
          <div
            className="h-full bg-[#F5F2EA]/25"
            style={{ width: `${100 - config.partnerFeeSharePct}%` }}
            title="Organizer / Creator Fee Share"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-num mt-2">
          <span className="text-[#FF8A4C]">
            ■ {config.partnerFeeSharePct}% Configured Prize-Pool Allocation ({fmtUsd(economics.prizePoolUsd)})
          </span>
          <span className="text-[#9A968E]">
            ■ {100 - config.partnerFeeSharePct}% Campaign Creator Fee ({fmtUsd(economics.creatorOpsUsd)})
          </span>
        </div>
      </div>
    </section>
  );
}
