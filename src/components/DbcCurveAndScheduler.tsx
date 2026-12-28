import { useState } from "react";
import { feeAtMinuteBps, type BrimEconomics, type ContestConfig } from "../types/brim";

interface DbcCurveAndSchedulerProps {
  config: ContestConfig;
  economics: BrimEconomics;
}

export function DbcCurveAndScheduler({ config, economics }: DbcCurveAndSchedulerProps) {
  const [scrubMinute, setScrubMinute] = useState(4);
  const clampedMinute = Math.min(scrubMinute, config.decayDurationMinutes);

  const currentFeeBps = feeAtMinuteBps(
    clampedMinute,
    config.startingFeeBps,
    config.endingFeeBps,
    config.decayDurationMinutes,
    12
  );
  const currentFeePct = (currentFeeBps / 100).toFixed(2);
  const isSniperZone = clampedMinute <= config.decayDurationMinutes * 0.2;

  // Build DBC curve SVG points (convex bonding curve rising to graduation, then flat/steady DAMM v2 zone)
  const curvePoints: { x: number; y: number }[] = [];
  const gradX = 270; // out of 360 width
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const x = 36 + t * (gradX - 36);
    const y = 152 - Math.pow(t, 1.55) * 108;
    curvePoints.push({ x, y });
  }
  const curvePath = curvePoints
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(" ");
  const dammPath = `M ${gradX} 44 Q 305 38 344 30`;

  // Marker position on DBC curve or DAMM v2 extension
  const markerT = economics.fillRatio;
  const markerX = economics.isGraduated
    ? Math.min(340, gradX + (economics.overflowVolumeUsd / 1_200_000) * 70)
    : 36 + markerT * (gradX - 36);
  const markerY = economics.isGraduated
    ? 44 - ((markerX - gradX) / 74) * 14
    : 152 - Math.pow(markerT, 1.55) * 108;

  // Build Fee Scheduler step-decay SVG path (12 discrete periods)
  const periods = 12;
  const maxFee = Math.max(config.startingFeeBps, 1000);
  const schedPoints: string[] = [];
  for (let p = 0; p <= periods; p++) {
    const t0 = p / periods;
    const x0 = 36 + t0 * 308;
    const fee = feeAtMinuteBps(
      (p / periods) * config.decayDurationMinutes,
      config.startingFeeBps,
      config.endingFeeBps,
      config.decayDurationMinutes,
      periods
    );
    const y = 150 - (fee / maxFee) * 110;
    if (p === 0) {
      schedPoints.push(`M ${x0.toFixed(1)} ${y.toFixed(1)}`);
    } else {
      const prevFee = feeAtMinuteBps(
        ((p - 1) / periods) * config.decayDurationMinutes,
        config.startingFeeBps,
        config.endingFeeBps,
        config.decayDurationMinutes,
        periods
      );
      const prevY = 150 - (prevFee / maxFee) * 110;
      schedPoints.push(`L ${x0.toFixed(1)} ${prevY.toFixed(1)}`);
      schedPoints.push(`L ${x0.toFixed(1)} ${y.toFixed(1)}`);
    }
  }
  const scrubX = 36 + (clampedMinute / Math.max(1, config.decayDurationMinutes)) * 308;
  const scrubY = 150 - (currentFeeBps / maxFee) * 110;

  return (
    <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* Left: Synchronized Meteora DBC Curve */}
      <div className="rounded-2xl border border-[#F5F2EA]/10 bg-[#101014]/90 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <div className="text-[11px] font-mono-num uppercase tracking-[0.15em] text-[#FF8A4C]">
              01 · Meteora DBC Curve
            </div>
            <h2 className="text-lg font-display font-bold text-[#F5F2EA] mt-0.5">
              Contest Phases → DAMM v2 Graduation
            </h2>
          </div>
          <span className="text-xs font-mono-num text-[#9A968E]">
            {config.initialMarketCapSol} → {config.graduationTargetSol} SOL
          </span>
        </div>

        <div className="rounded-xl bg-[#08080A] border border-[#F5F2EA]/8 p-3">
          <svg viewBox="0 0 360 180" className="w-full h-auto" aria-label="Meteora DBC Curve">
            <defs>
              <linearGradient id="dbcFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FF6414" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#FF6414" stopOpacity="0.02" />
              </linearGradient>
              <linearGradient id="dammFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#A855F7" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#A855F7" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* Phase dividers */}
            {[
              { x: 95, label: "Launch" },
              { x: 185, label: "Submissions" },
              { x: 270, label: "Graduation" },
            ].map((div) => (
              <g key={div.label}>
                <line
                  x1={div.x}
                  y1={20}
                  x2={div.x}
                  y2={155}
                  stroke="#F5F2EA"
                  strokeOpacity={div.x === 270 ? 0.28 : 0.08}
                  strokeDasharray={div.x === 270 ? "4 3" : "2 4"}
                />
              </g>
            ))}

            {/* Shaded area under DBC curve */}
            <path d={`${curvePath} L ${gradX} 152 L 36 152 Z`} fill="url(#dbcFill)" />
            {/* Shaded area under DAMM v2 zone */}
            <path d={`${dammPath} L 344 152 L ${gradX} 152 Z`} fill="url(#dammFill)" />

            {/* DBC curve stroke */}
            <path d={curvePath} fill="none" stroke="#FF6414" strokeWidth="2.6" strokeLinecap="round" />
            {/* DAMM v2 stroke */}
            <path d={dammPath} fill="none" stroke="#A855F7" strokeWidth="2.6" strokeLinecap="round" />

            {/* Live Marker */}
            <line
              x1={markerX}
              y1={markerY}
              x2={markerX}
              y2={152}
              stroke={economics.isGraduated ? "#C084FC" : "#F5B041"}
              strokeOpacity="0.55"
              strokeDasharray="2 2"
            />
            <circle
              cx={markerX}
              cy={markerY}
              r="5.5"
              fill={economics.isGraduated ? "#A855F7" : "#FF6414"}
              stroke="#F5F2EA"
              strokeWidth="2"
            />

            {/* Phase labels */}
            <text x="65" y="170" textAnchor="middle" fill="#9A968E" fontSize="9" fontFamily="JetBrains Mono, monospace">
              LAUNCH
            </text>
            <text x="140" y="170" textAnchor="middle" fill="#9A968E" fontSize="9" fontFamily="JetBrains Mono, monospace">
              SUBMISSIONS
            </text>
            <text x="228" y="170" textAnchor="middle" fill="#9A968E" fontSize="9" fontFamily="JetBrains Mono, monospace">
              FINALE
            </text>
            <text x="308" y="170" textAnchor="middle" fill="#D8B4FE" fontSize="9" fontFamily="JetBrains Mono, monospace">
              DAMM v2
            </text>
          </svg>
        </div>

        <p className="text-xs text-[#9A968E] mt-3 leading-relaxed">
          Each campaign launches its own token and bonding curve. Configured trading fees fill the prize pool during the contest, then liquidity migrates to{" "}
          <span className="text-[#D8B4FE] font-medium">DAMM v2</span> with permanently locked LP.
        </p>
      </div>

      {/* Right: Interactive Anti-Snipe Fee Scheduler Scrubber */}
      <div className="rounded-2xl border border-[#F5F2EA]/10 bg-[#101014]/90 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <div className="text-[11px] font-mono-num uppercase tracking-[0.15em] text-[#F5B041]">
              02 · DBC Fee Scheduler (Exponential)
            </div>
            <h2 className="text-lg font-display font-bold text-[#F5F2EA] mt-0.5">
              Opening Fee Decay Scrubber
            </h2>
          </div>
          <span
            className={`px-2.5 py-1 rounded-md text-xs font-mono-num font-semibold border ${
              isSniperZone
                ? "bg-[#FF6414]/15 text-[#FF8A4C] border-[#FF6414]/35"
                : "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
            }`}
          >
            {currentFeePct}% fee @ {clampedMinute}m
          </span>
        </div>

        <div className="rounded-xl bg-[#08080A] border border-[#F5F2EA]/8 p-3">
          <svg viewBox="0 0 360 180" className="w-full h-auto" aria-label="DBC Fee Scheduler Decay Chart">
            {/* Opening sniper tax zone */}
            <rect
              x="36"
              y="28"
              width="62"
              height="122"
              fill="#FF6414"
              fillOpacity="0.09"
            />
            <text x="67" y="22" textAnchor="middle" fill="#FF8A4C" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
              EARLY WINDOW
            </text>

            {/* Horizontal grid lines */}
            {[40, 95, 150].map((gy) => (
              <line key={gy} x1="36" y1={gy} x2="344" y2={gy} stroke="#F5F2EA" strokeOpacity="0.07" />
            ))}

            {/* Step-decay path */}
            <path
              d={schedPoints.join(" ")}
              fill="none"
              stroke="#F5B041"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />

            {/* Scrubber vertical line + dot */}
            <line
              x1={scrubX}
              y1={28}
              x2={scrubX}
              y2={150}
              stroke="#F5F2EA"
              strokeOpacity="0.35"
              strokeDasharray="2 2"
            />
            <circle cx={scrubX} cy={scrubY} r="5.5" fill="#F5B041" stroke="#08080A" strokeWidth="2" />

            {/* Axis labels */}
            <text x="32" y="44" textAnchor="end" fill="#9A968E" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
              {(config.startingFeeBps / 100).toFixed(0)}%
            </text>
            <text x="32" y="152" textAnchor="end" fill="#9A968E" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
              {(config.endingFeeBps / 100).toFixed(1)}%
            </text>
            <text x="36" y="170" fill="#9A968E" fontSize="9" fontFamily="JetBrains Mono, monospace">
              T+0m
            </text>
            <text x="190" y="170" textAnchor="middle" fill="#9A968E" fontSize="9" fontFamily="JetBrains Mono, monospace">
              T+{Math.round(config.decayDurationMinutes / 2)}m
            </text>
            <text x="344" y="170" textAnchor="end" fill="#9A968E" fontSize="9" fontFamily="JetBrains Mono, monospace">
              T+{config.decayDurationMinutes}m (Base)
            </text>
          </svg>
        </div>

        <div className="mt-3.5">
          <div className="flex items-center justify-between text-[11px] font-mono-num text-[#9A968E] mb-1.5">
            <span>Scrub launch window: T+{clampedMinute} min</span>
            <span>
              {isSniperZone
                ? "High opening fee taxes early snipers"
                : "Settling toward organic base fee"}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={config.decayDurationMinutes}
            step={1}
            value={clampedMinute}
            onChange={(e) => setScrubMinute(Number(e.target.value))}
            className="brim-slider"
            aria-label="Fee Scheduler Launch Window Scrubber"
          />
        </div>
      </div>
    </section>
  );
}
