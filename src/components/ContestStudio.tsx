import { Sparkles, SlidersHorizontal } from "lucide-react";
import { CONTEST_PRESETS, type ContestConfig, type ContestPreset } from "../types/brim";

interface ContestStudioProps {
  config: ContestConfig;
  activePresetId: string;
  onSelectPreset: (preset: ContestPreset) => void;
  onChange: (next: ContestConfig) => void;
}

export function ContestStudio({
  config,
  activePresetId,
  onSelectPreset,
  onChange,
}: ContestStudioProps) {
  function updateSplit(index: 0 | 1 | 2, rawVal: number) {
    const val = Math.max(5, Math.min(85, Math.round(rawVal)));
    const next: [number, number, number] = [...config.prizeSplit] as [number, number, number];
    next[index] = val;
    const otherIdx = ([0, 1, 2] as const).filter((i) => i !== index);
    const remaining = Math.max(10, 100 - val);
    const prevOtherSum = next[otherIdx[0]] + next[otherIdx[1]];
    if (prevOtherSum === 0) {
      next[otherIdx[0]] = Math.floor(remaining / 2);
      next[otherIdx[1]] = remaining - next[otherIdx[0]];
    } else {
      next[otherIdx[0]] = Math.max(5, Math.round((next[otherIdx[0]] / prevOtherSum) * remaining));
      next[otherIdx[1]] = Math.max(5, 100 - val - next[otherIdx[0]]);
    }
    onChange({ ...config, prizeSplit: next, category: "Custom" });
  }

  return (
    <section
      id="studio"
      className="rounded-2xl border border-[#F5F2EA]/10 bg-[#101014]/90 p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-num uppercase tracking-[0.15em] text-[#FF8A4C]">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Contest Studio
          </div>
          <h2 className="text-xl sm:text-2xl font-display font-bold text-[#F5F2EA] mt-1">
            Configure Your Self-Funding Campaign
          </h2>
          <p className="text-xs sm:text-sm text-[#9A968E] mt-1">
            Pick a 1-click preset or tune every Meteora DBC parameter. Changes update the Vessel, Curve, and Devnet launch config live.
          </p>
        </div>

        {/* 1-click Presets */}
        <div className="flex flex-wrap gap-2">
          {CONTEST_PRESETS.map((preset) => {
            const active = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer border ${
                  active
                    ? "bg-[#FF6414] text-[#08080A] border-[#FF6414] font-semibold shadow-[0_0_20px_rgba(255,100,20,0.35)]"
                    : "bg-[#08080A] text-[#F5F2EA]/85 border-[#F5F2EA]/12 hover:border-[#FF6414]/50"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Controls Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Contest Identity */}
        <div className="rounded-xl border border-[#F5F2EA]/8 bg-[#08080A]/75 p-4 space-y-3">
          <div className="text-[11px] font-mono-num uppercase tracking-[0.14em] text-[#9A968E]">
            Campaign Identity
          </div>
          <div>
            <label className="block text-xs text-[#9A968E] mb-1">Contest Name</label>
            <input
              type="text"
              value={config.contestName}
              onChange={(e) => onChange({ ...config, contestName: e.target.value })}
              maxLength={32}
              className="w-full rounded-lg border border-[#F5F2EA]/12 bg-[#101014] px-3 py-2 text-sm text-[#F5F2EA] focus:outline-none focus:border-[#FF6414]"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs text-[#9A968E] mb-1">Token Symbol</label>
              <input
                type="text"
                value={config.tokenSymbol}
                onChange={(e) =>
                  onChange({ ...config, tokenSymbol: e.target.value.toUpperCase().slice(0, 8) })
                }
                className="w-full rounded-lg border border-[#F5F2EA]/12 bg-[#101014] px-3 py-2 text-sm font-mono-num uppercase text-[#F5F2EA] focus:outline-none focus:border-[#FF6414]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9A968E] mb-1">Graduation (SOL)</label>
              <input
                type="number"
                min={50}
                max={600}
                step={10}
                value={config.graduationTargetSol}
                onChange={(e) =>
                  onChange({
                    ...config,
                    graduationTargetSol: Math.max(50, Math.min(600, Number(e.target.value) || 50)),
                  })
                }
                className="w-full rounded-lg border border-[#F5F2EA]/12 bg-[#101014] px-3 py-2 text-sm font-mono-num text-[#F5B041] focus:outline-none focus:border-[#FF6414]"
              />
            </div>
          </div>
        </div>

        {/* Prize Pool Wallet & Split */}
        <div className="rounded-xl border border-[#F5F2EA]/8 bg-[#08080A]/75 p-4 space-y-3">
          <div className="text-[11px] font-mono-num uppercase tracking-[0.14em] text-[#9A968E]">
            Prize Pool Routing & Split
          </div>
          <div>
            <label className="block text-xs text-[#9A968E] mb-1">
              Configured Prize-Pool Wallet (Partner Fee Claimer)
            </label>
            <input
              type="text"
              value={config.prizePoolWallet}
              onChange={(e) => onChange({ ...config, prizePoolWallet: e.target.value })}
              className="w-full rounded-lg border border-[#F5F2EA]/12 bg-[#101014] px-3 py-2 text-xs font-mono-num text-[#F5F2EA] focus:outline-none focus:border-[#FF6414]"
            />
          </div>
          <div>
            <div className="flex justify-between text-xs text-[#9A968E] mb-1">
              <span>Winner Split (1st / 2nd / 3rd)</span>
              <span className="font-mono-num text-[#F5F2EA]">
                {config.prizeSplit.join(" / ")}%
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {([0, 1, 2] as const).map((idx) => (
                <div key={idx} className="relative">
                  <input
                    type="number"
                    min={5}
                    max={85}
                    value={config.prizeSplit[idx]}
                    onChange={(e) => updateSplit(idx, Number(e.target.value))}
                    className="w-full rounded-lg border border-[#F5F2EA]/12 bg-[#101014] px-2.5 py-1.5 text-xs font-mono-num text-[#F5F2EA] focus:outline-none focus:border-[#FF6414]"
                  />
                  <span className="absolute right-2 top-1.5 text-[10px] font-mono-num text-[#9A968E]">
                    #{idx + 1}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Fee Scheduler & DAMM v2 Lock */}
        <div className="rounded-xl border border-[#F5F2EA]/8 bg-[#08080A]/75 p-4 space-y-3 md:col-span-2 lg:col-span-1">
          <div className="text-[11px] font-mono-num uppercase tracking-[0.14em] text-[#9A968E]">
            Fee Scheduler & DAMM v2 Lock
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[11px] text-[#9A968E] mb-1">Start Fee %</label>
              <input
                type="number"
                min={5}
                max={80}
                step={5}
                value={Math.round(config.startingFeeBps / 100)}
                onChange={(e) =>
                  onChange({
                    ...config,
                    startingFeeBps: Math.max(500, Math.min(8000, (Number(e.target.value) || 20) * 100)),
                  })
                }
                className="w-full rounded-lg border border-[#F5F2EA]/12 bg-[#101014] px-2.5 py-1.5 text-xs font-mono-num text-[#FF8A4C] focus:outline-none focus:border-[#FF6414]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#9A968E] mb-1">Base Fee %</label>
              <input
                type="number"
                min={0.5}
                max={5}
                step={0.5}
                value={Number((config.endingFeeBps / 100).toFixed(1))}
                onChange={(e) =>
                  onChange({
                    ...config,
                    endingFeeBps: Math.max(50, Math.min(500, Math.round((Number(e.target.value) || 2) * 100))),
                  })
                }
                className="w-full rounded-lg border border-[#F5F2EA]/12 bg-[#101014] px-2.5 py-1.5 text-xs font-mono-num text-[#F5F2EA] focus:outline-none focus:border-[#FF6414]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#9A968E] mb-1">Decay (min)</label>
              <input
                type="number"
                min={10}
                max={180}
                step={5}
                value={config.decayDurationMinutes}
                onChange={(e) =>
                  onChange({
                    ...config,
                    decayDurationMinutes: Math.max(10, Math.min(180, Number(e.target.value) || 60)),
                  })
                }
                className="w-full rounded-lg border border-[#F5F2EA]/12 bg-[#101014] px-2.5 py-1.5 text-xs font-mono-num text-[#F5B041] focus:outline-none focus:border-[#FF6414]"
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[11px] text-[#9A968E] mb-1">
              <span>DBC Prize-Pool Fee Share</span>
              <span className="font-mono-num text-[#FF8A4C]">{config.partnerFeeSharePct}% Pot / {100 - config.partnerFeeSharePct}% Creator</span>
            </div>
            <input
              type="range"
              min={50}
              max={95}
              step={5}
              value={config.partnerFeeSharePct}
              onChange={(e) => onChange({ ...config, partnerFeeSharePct: Number(e.target.value) })}
              className="brim-slider"
              aria-label="DBC Prize-Pool Fee Share"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
