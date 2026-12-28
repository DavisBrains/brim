import type { BrimEconomics, ContestConfig } from "../types/brim";

interface BrimVesselProps {
  config: ContestConfig;
  economics: BrimEconomics;
  volumeUsd: number;
  onVolumeChange: (val: number) => void;
}

function fmtUsd(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 10_000) return `$${Math.round(n).toLocaleString()}`;
  return `$${n.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
}

function fmtSol(n: number): string {
  if (n >= 100) return `${n.toFixed(1)} SOL`;
  return `${n.toFixed(2)} SOL`;
}

export function BrimVessel({
  config,
  economics,
  volumeUsd,
  onVolumeChange,
}: BrimVesselProps) {
  // Vessel liquid coordinate mapping inside SVG (y=198 empty, y=54 brim full)
  const liquidTopY = 198 - economics.fillRatio * 144;
  const fillPct = Math.round(economics.fillRatio * 100);
  const overflowIntensity = economics.isGraduated
    ? Math.min(1, 0.4 + economics.overflowVolumeUsd / 900_000)
    : 0;

  return (
    <section className="relative rounded-2xl border border-[#F5F2EA]/10 bg-[#101014]/90 backdrop-blur-md p-5 sm:p-7 overflow-hidden">
      {/* Subtle ambient glow behind vessel */}
      <div
        className="pointer-events-none absolute -top-24 -left-16 w-80 h-80 rounded-full blur-3xl transition-opacity duration-500"
        style={{
          background: economics.isGraduated
            ? "radial-gradient(circle, rgba(168,85,247,0.22), rgba(255,100,20,0.14), transparent 70%)"
            : "radial-gradient(circle, rgba(255,100,20,0.20), transparent 70%)",
        }}
      />

      <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
        {/* Left: Animated BRIM U-Vessel */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <div className="w-full flex items-center justify-between mb-3">
            <span className="text-[11px] font-mono-num uppercase tracking-[0.16em] text-[#9A968E]">
              Live Brim Vessel
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono-num font-medium border ${
                economics.isGraduated
                  ? "bg-[#A855F7]/15 text-[#D8B4FE] border-[#A855F7]/40"
                  : "bg-[#FF6414]/15 text-[#FF8A4C] border-[#FF6414]/35"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  economics.isGraduated ? "bg-[#C084FC]" : "bg-[#FF6414]"
                }`}
              />
              {economics.phase}
            </span>
          </div>

          <div className="relative w-full max-w-[320px] aspect-[320/265] flex items-center justify-center">
            <svg
              viewBox="0 0 320 265"
              className="w-full h-full overflow-visible"
              aria-label="Animated Brim Vessel showing Pot fill and DAMM v2 Overflow"
            >
              <defs>
                {/* Inner U-vessel clip path */}
                <clipPath id="vesselInnerClip">
                  <path d="M 74 52 V 142 C 74 180 102 208 140 208 C 178 208 206 180 206 142 V 52 Z" />
                </clipPath>
                <linearGradient id="potLiquidGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FF8A2B" />
                  <stop offset="45%" stopColor="#FF6414" />
                  <stop offset="100%" stopColor="#C93B00" />
                </linearGradient>
                <linearGradient id="overflowStreamGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FF7A29" />
                  <stop offset="42%" stopColor="#F5B041" />
                  <stop offset="100%" stopColor="#A855F7" />
                </linearGradient>
                <radialGradient id="overflowPoolGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#A855F7" stopOpacity="0.65" />
                  <stop offset="100%" stopColor="#A855F7" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Graduation rim guide line */}
              <line
                x1="46"
                y1="54"
                x2="232"
                y2="54"
                stroke="#F5B041"
                strokeOpacity="0.35"
                strokeDasharray="3 4"
                strokeWidth="1"
              />
              <text
                x="46"
                y="24"
                fill="#F5B041"
                fillOpacity="0.85"
                fontSize="9.5"
                fontFamily="JetBrains Mono, monospace"
                letterSpacing="0.08em"
              >
                BRIM / GRADUATION ({config.graduationTargetSol} SOL)
              </text>

              {/* Dark interior of vessel */}
              <path
                d="M 74 52 V 142 C 74 180 102 208 140 208 C 178 208 206 180 206 142 V 52 Z"
                fill="#0B0B0F"
              />

              {/* Liquid fill inside vessel */}
              <g clipPath="url(#vesselInnerClip)">
                <g
                  style={{
                    transform: `translateY(${liquidTopY}px)`,
                    transition: "transform 300ms cubic-bezier(0.22, 1, 0.36, 1)",
                  }}
                >
                  {/* Animated double-width wave crest */}
                  <path
                    className="animate-wave"
                    d="M 0 4 Q 35 -4 70 4 T 140 4 T 210 4 T 280 4 T 350 4 T 420 4 V 210 H 0 Z"
                    fill="url(#potLiquidGrad)"
                  />
                  {/* Subtle top highlight */}
                  <path
                    className="animate-wave"
                    d="M 0 4 Q 35 -3 70 4 T 140 4 T 210 4 T 280 4 T 350 4 T 420 4"
                    fill="none"
                    stroke="#F5B041"
                    strokeOpacity="0.65"
                    strokeWidth="2"
                  />
                </g>
              </g>

              {/* Official BRIM U-vessel outer shell */}
              <path
                d="M 66 52 V 142 C 66 185 99 218 140 218 C 181 218 214 185 214 142 V 76"
                fill="none"
                stroke="#F5F2EA"
                strokeWidth="12"
                strokeLinecap="round"
              />

              {/* Center Pot Fill Percentage readout */}
              <text
                x="140"
                y="138"
                textAnchor="middle"
                fill="#F5F2EA"
                fontSize="26"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
                style={{ textShadow: "0 2px 10px rgba(0,0,0,0.75)" }}
              >
                {fillPct}%
              </text>
              <text
                x="140"
                y="156"
                textAnchor="middle"
                fill="#F5F2EA"
                fillOpacity="0.78"
                fontSize="9.5"
                fontFamily="JetBrains Mono, monospace"
                letterSpacing="0.12em"
              >
                {economics.isGraduated ? "POT FULL" : "POT FILLING"}
              </text>

              {/* Overflow stream pouring over right rim into DAMM v2 collector */}
              <g
                style={{
                  opacity: economics.isGraduated ? overflowIntensity : 0.14,
                  transition: "opacity 350ms ease",
                }}
              >
                {/* Overflow arch over right rim */}
                <path
                  d="M 194 56 C 212 36 244 38 244 68 V 176"
                  fill="none"
                  stroke="url(#overflowStreamGrad)"
                  strokeWidth={economics.isGraduated ? 12 : 6}
                  strokeLinecap="round"
                  className={economics.isGraduated ? "animate-overflow-pulse" : ""}
                />

                {/* Falling overflow droplets when graduated */}
                {economics.isGraduated && (
                  <>
                    <circle cx="244" cy="176" r="5" fill="#C084FC" className="animate-drop" />
                    <circle
                      cx="244"
                      cy="160"
                      r="3.5"
                      fill="#F5B041"
                      className="animate-drop"
                      style={{ animationDelay: "0.7s" }}
                    />
                  </>
                )}

                {/* DAMM v2 Overflow Collector Basin */}
                <ellipse
                  cx="244"
                  cy="226"
                  rx="48"
                  ry="18"
                  fill="url(#overflowPoolGlow)"
                />
                <rect
                  x="202"
                  y="208"
                  width="84"
                  height="34"
                  rx="10"
                  fill="#13101D"
                  stroke={economics.isGraduated ? "#A855F7" : "#F5F2EA"}
                  strokeOpacity={economics.isGraduated ? 0.65 : 0.18}
                  strokeWidth="1.2"
                />
                <text
                  x="244"
                  y="223"
                  textAnchor="middle"
                  fill={economics.isGraduated ? "#D8B4FE" : "#9A968E"}
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                  letterSpacing="0.08em"
                >
                  DAMM v2 LP
                </text>
                <text
                  x="244"
                  y="236"
                  textAnchor="middle"
                  fill={economics.isGraduated ? "#F5F2EA" : "#6B6760"}
                  fontSize="10.5"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {economics.isGraduated
                    ? `${fmtUsd(economics.projectedMonthlyOverflowPoolUsd)}/mo`
                    : "LOCKED"}
                </text>
              </g>
            </svg>
          </div>

          <p className="text-[11px] text-[#9A968E] text-center max-w-xs leading-relaxed mt-1">
            {economics.isGraduated
              ? "Curve graduated to DAMM v2. Locked LP generates ongoing fees for Brim's proposed winner reward share."
              : "Drag volume past the graduation line to watch the Pot fill to the brim and spill into DAMM v2 Overflow."}
          </p>
        </div>

        {/* Right: Interactive Volume Control + Live Pot & Overflow Numbers */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* Volume Slider Box */}
          <div className="rounded-xl border border-[#F5F2EA]/10 bg-[#08080A]/80 p-4 sm:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
              <div>
                <div className="text-[11px] font-mono-num uppercase tracking-[0.14em] text-[#9A968E]">
                  Simulated Contest Trading Volume
                </div>
                <div className="text-2xl sm:text-3xl font-display font-bold text-[#F5F2EA] font-mono-num mt-0.5">
                  {fmtUsd(volumeUsd)}
                  <span className="text-sm font-normal text-[#9A968E] ml-2">
                    ({Math.round(economics.volumeSol).toLocaleString()} SOL)
                  </span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-[11px] font-mono-num text-[#9A968E]">
                  Est. Graduation Volume
                </div>
                <div className="text-sm font-mono-num font-semibold text-[#F5B041]">
                  {fmtUsd(economics.graduationVolumeUsd)}
                </div>
              </div>
            </div>

            <input
              type="range"
              min={10_000}
              max={2_000_000}
              step={10_000}
              value={volumeUsd}
              onChange={(e) => onVolumeChange(Number(e.target.value))}
              className="brim-slider"
              aria-label="Simulated Contest Trading Volume"
            />
            <div className="flex justify-between text-[10px] font-mono-num text-[#9A968E] mt-2">
              <span>$10k</span>
              <span>$250k</span>
              <span>$500k</span>
              <span>$1.0M</span>
              <span>$2.0M</span>
            </div>
          </div>

          {/* Two Core Metric Cards: The Pot vs The Overflow */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="rounded-xl border border-[#FF6414]/30 bg-gradient-to-br from-[#FF6414]/12 via-[#101014] to-[#101014] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono-num uppercase tracking-[0.12em] text-[#FF8A4C] whitespace-nowrap">
                  The Pot (DBC Fees)
                </span>
                <span className="text-[10px] font-mono-num px-2 py-0.5 rounded bg-[#FF6414]/15 text-[#FF8A4C] whitespace-nowrap shrink-0">
                  {config.partnerFeeSharePct}% Split
                </span>
              </div>
              <div className="text-2xl font-mono-num font-bold text-[#F5F2EA] mt-2">
                {fmtUsd(economics.prizePoolUsd)}
              </div>
              <div className="text-xs font-mono-num text-[#F5B041] mt-0.5">
                {fmtSol(economics.prizePoolSol)} routed to prize wallet
              </div>
            </div>

            <div
              className={`rounded-xl border p-4 transition-colors ${
                economics.isGraduated
                  ? "border-[#A855F7]/40 bg-gradient-to-br from-[#A855F7]/15 via-[#101014] to-[#101014]"
                  : "border-[#F5F2EA]/10 bg-[#101014]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono-num uppercase tracking-[0.12em] text-[#D8B4FE] whitespace-nowrap">
                  Overflow (DAMM v2)
                </span>
                <span className="text-[10px] font-mono-num px-2 py-0.5 rounded bg-[#A855F7]/15 text-[#D8B4FE] whitespace-nowrap shrink-0">
                  Proposed
                </span>
              </div>
              <div className="text-2xl font-mono-num font-bold text-[#F5F2EA] mt-2">
                {economics.isGraduated
                  ? `${fmtUsd(economics.projectedMonthlyOverflowPoolUsd)}/mo`
                  : "$0 / mo"}
              </div>
              <div className="text-xs font-mono-num text-[#9A968E] mt-0.5">
                {economics.isGraduated
                  ? `~${fmtSol(economics.projectedMonthlyOverflowPoolSol)}/mo from locked LP`
                  : "Unlocks after DBC → DAMM v2 graduation"}
              </div>
            </div>
          </div>

          {/* Live 1st / 2nd / 3rd Winner Breakdown */}
          <div className="rounded-xl border border-[#F5F2EA]/10 bg-[#08080A]/65 p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-mono-num uppercase tracking-[0.14em] text-[#9A968E]">
                Live Winner Split ({config.prizeSplit.join(" / ")}%)
              </span>
              <span className="text-[11px] font-mono-num text-[#9A968E]">
                Pot Payout + Est. Monthly Overflow
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {economics.payouts.map((p) => (
                <div
                  key={p.place}
                  className="rounded-lg border border-[#F5F2EA]/8 bg-[#101014] px-3 py-2.5"
                >
                  <div className="flex items-center justify-between text-[11px] font-mono-num">
                    <span className={p.place === 1 ? "text-[#F5B041] font-semibold" : "text-[#9A968E]"}>
                      #{p.place} Place
                    </span>
                    <span className="text-[#9A968E]">{p.pct}%</span>
                  </div>
                  <div className="text-base sm:text-lg font-mono-num font-bold text-[#F5F2EA] mt-1">
                    {fmtUsd(p.potUsd)}
                  </div>
                  <div className="text-[11px] font-mono-num text-[#FF8A4C]">
                    {fmtSol(p.potSol)}
                  </div>
                  <div className="mt-1.5 pt-1.5 border-t border-[#F5F2EA]/8 text-[10px] font-mono-num text-[#D8B4FE]">
                    {economics.isGraduated
                      ? `+${fmtUsd(p.monthlyOverflowUsd)}/mo LP`
                      : "Pending grad."}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
