import { useMemo, useState } from "react";
import { ArrowDownRight } from "lucide-react";
import {
  CONTEST_PRESETS,
  calculateBrimEconomics,
  type ContestConfig,
  type ContestPreset,
} from "./types/brim";
import { BrimMark } from "./components/BrimMark";
import { BrimVessel } from "./components/BrimVessel";
import { DbcCurveAndScheduler } from "./components/DbcCurveAndScheduler";
import { ContestStudio } from "./components/ContestStudio";
import { ArenaPreview } from "./components/ArenaPreview";
import { DevnetLaunchPanel } from "./components/DevnetLaunchPanel";

export function App() {
  const [activePresetId, setActivePresetId] = useState<string>(CONTEST_PRESETS[0].id);
  const [config, setConfig] = useState<ContestConfig>(CONTEST_PRESETS[0].config);
  const [volumeUsd, setVolumeUsd] = useState<number>(CONTEST_PRESETS[0].defaultVolumeUsd);

  const economics = useMemo(
    () => calculateBrimEconomics(config, volumeUsd),
    [config, volumeUsd]
  );

  function handleSelectPreset(preset: ContestPreset) {
    setActivePresetId(preset.id);
    setConfig(preset.config);
    setVolumeUsd(preset.defaultVolumeUsd);
  }

  return (
    <div className="min-h-screen brim-grid-bg text-[#F5F2EA]">
      {/* Sticky Minimal Top Bar */}
      <header className="sticky top-0 z-40 border-b border-[#F5F2EA]/8 bg-[#08080A]/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <BrimMark className="w-8 h-8" />
            <div className="leading-none">
              <span className="font-display font-bold tracking-[0.06em] text-lg text-[#F5F2EA]">
                BRIM
              </span>
              <span className="hidden sm:inline-block ml-2.5 text-[11px] font-mono-num uppercase tracking-[0.14em] text-[#FF8A4C]">
                Fill the pot. Own the overflow.
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs font-mono-num text-[#9A968E]">
            <a href="#studio" className="hover:text-[#F5F2EA] transition-colors">
              Studio
            </a>
            <a href="#arena" className="hover:text-[#F5F2EA] transition-colors">
              Arena
            </a>
            <a href="#devnet" className="hover:text-[#F5F2EA] transition-colors">
              Devnet Launch
            </a>
          </nav>

          <a
            href="#devnet"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FF6414] hover:bg-[#FF7A29] text-[#08080A] font-semibold text-xs transition-colors"
          >
            Launch on Devnet
            <ArrowDownRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-20 space-y-8">
        {/* Editorial Hero Header */}
        <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#F5F2EA]/12 bg-[#101014] text-[11px] font-mono-num text-[#9A968E] mb-4">
              <img
                src="./meteora-logo.png"
                alt="Meteora"
                className="w-4 h-4 rounded-sm object-contain"
              />
              <span>Built on Meteora DBC → DAMM v2</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-display font-bold tracking-tight text-[#F5F2EA] leading-[1.08]">
              Fill the pot.{" "}
              <span className="bg-gradient-to-r from-[#FF6414] via-[#F5B041] to-[#C084FC] bg-clip-text text-transparent">
                Own the overflow.
              </span>
            </h1>

            <p className="text-sm sm:text-base text-[#9A968E] mt-4 leading-relaxed max-w-xl">
              Brim is a creator-contest launchpad built on Meteora. Give every campaign its own Dynamic Bonding Curve, route configured trading fees into the prize pot, and let winning creators share in ongoing DAMM v2 locked LP fees after graduation.
            </p>
          </div>

          {/* Official BRIM Brand Card */}
          <div className="shrink-0 hidden sm:flex items-center gap-3 rounded-xl border border-[#F5F2EA]/10 bg-[#101014] p-2.5 pr-4">
            <img
              src="./brim-logo.jpg"
              alt="BRIM — Fill the pot. Own the overflow."
              className="h-14 w-auto rounded-lg object-cover border border-[#F5F2EA]/8"
            />
            <div className="text-[11px] font-mono-num">
              <div className="text-[#F5F2EA] font-semibold">Solana Devnet</div>
              <div className="text-[#9A968E] mt-0.5">DBC SDK v3.0.1</div>
            </div>
          </div>
        </section>

        {/* Module 1a: Live Brim Vessel */}
        <BrimVessel
          config={config}
          economics={economics}
          volumeUsd={volumeUsd}
          onVolumeChange={setVolumeUsd}
        />

        {/* Module 1b: Synchronized DBC Curve & Anti-Snipe Fee Scheduler */}
        <DbcCurveAndScheduler config={config} economics={economics} />

        {/* Module 2: Contest Studio */}
        <ContestStudio
          config={config}
          activePresetId={activePresetId}
          onSelectPreset={handleSelectPreset}
          onChange={(next) => {
            setActivePresetId("custom");
            setConfig(next);
          }}
        />

        {/* Module 3: Live Contest Arena Preview */}
        <ArenaPreview config={config} economics={economics} />

        {/* Module 4: Real Solana Devnet Launch & Proof */}
        <DevnetLaunchPanel config={config} />
      </main>

      {/* Clean Standalone Protocol Footer (no personal trademark) */}
      <footer className="border-t border-[#F5F2EA]/8 bg-[#08080A]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-7 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#9A968E]">
          <div className="flex items-center gap-2.5">
            <BrimMark className="w-6 h-6" />
            <span className="font-display font-bold tracking-wider text-[#F5F2EA]">BRIM</span>
            <span className="text-[#F5F2EA]/30">·</span>
            <span>Fill the pot. Own the overflow.</span>
          </div>
          <div className="font-mono-num text-[11px]">
            Built on Meteora DBC → DAMM v2 · Solana Devnet
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
