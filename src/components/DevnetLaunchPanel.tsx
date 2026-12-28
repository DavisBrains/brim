import { useMemo, useState } from "react";
import {
  Rocket,
  Wallet,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Terminal,
  Coins,
  ChevronDown,
} from "lucide-react";
import type { ContestConfig, DevnetLaunchProof } from "../types/brim";
import {
  DEMO_DEVNET_WALLET,
  METEORA_DBC_PROGRAM_ID,
  VERIFIED_DEVNET_PROOF,
} from "../data/devnetProof";
import {
  getAvailableWallets,
  getDevnetBalanceSol,
  launchBrimOnDevnet,
  previewSdkCurve,
  type SolanaWalletProvider,
} from "../lib/meteoraDbc";

interface DevnetLaunchPanelProps {
  config: ContestConfig;
}

function shortAddr(a: string): string {
  if (a.length <= 18) return a;
  return `${a.slice(0, 8)}…${a.slice(-8)}`;
}

export function DevnetLaunchPanel({ config }: DevnetLaunchPanelProps) {
  const [connectedWallet, setConnectedWallet] = useState<{
    name: string;
    provider: SolanaWalletProvider;
    pubkey: string;
    balanceSol: number | null;
  } | null>(null);

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [launching, setLaunching] = useState(false);
  const [liveProof, setLiveProof] = useState<DevnetLaunchProof | null>(VERIFIED_DEVNET_PROOF);

  const sdkPreview = useMemo(() => previewSdkCurve(config), [config]);
  const [inspectSdk, setInspectSdk] = useState(false);

  async function handleConnect(preferred: "phantom" | "solflare") {
    setErrorMsg(null);
    const wallets = getAvailableWallets();
    const target = wallets.find((w) => w.id === preferred);
    if (!target || !target.provider) {
      setErrorMsg(
        `${preferred === "phantom" ? "Phantom" : "Solflare"} extension not detected in this browser. Install it or open this page in your wallet browser switched to Solana Devnet.`
      );
      return;
    }
    try {
      const resp = await target.provider.connect();
      const pk = resp.publicKey ?? target.provider.publicKey;
      if (!pk) throw new Error("Wallet did not return a public key.");
      const bal = await getDevnetBalanceSol(pk).catch(() => null);
      setConnectedWallet({
        name: target.name,
        provider: target.provider,
        pubkey: pk.toBase58(),
        balanceSol: bal,
      });
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Wallet connection cancelled.");
    }
  }

  async function handleLaunch() {
    if (!connectedWallet) return;
    setErrorMsg(null);
    setLaunching(true);
    setStatusMsg("Preparing real Meteora DBC Devnet transactions…");
    try {
      const result = await launchBrimOnDevnet(
        config,
        connectedWallet.provider,
        (msg) => setStatusMsg(msg)
      );
      setLiveProof(result);
      setStatusMsg("Confirmed on Solana Devnet! Config and Pool are live.");
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Devnet transaction failed.");
      setStatusMsg(null);
    } finally {
      setLaunching(false);
    }
  }

  return (
    <section
      id="devnet"
      className="rounded-2xl border border-[#FF6414]/25 bg-gradient-to-b from-[#141112] via-[#101014] to-[#101014] p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-num uppercase tracking-[0.15em] text-[#FF8A4C]">
            <Rocket className="w-3.5 h-3.5" />
            Real Solana Devnet Execution · @meteora-ag/dynamic-bonding-curve-sdk
          </div>
          <h2 className="text-xl sm:text-2xl font-display font-bold text-[#F5F2EA] mt-1">
            Launch & Verify on Meteora DBC (Devnet)
          </h2>
          <p className="text-xs sm:text-sm text-[#9A968E] mt-1 max-w-2xl">
            Every parameter in Contest Studio compiles directly into real{" "}
            <code className="text-[#F5B041] font-mono-num">buildCurveWithMarketCap</code>,{" "}
            <code className="text-[#F5B041] font-mono-num">createConfig2</code>, and{" "}
            <code className="text-[#F5B041] font-mono-num">createPool</code> instructions against the live Meteora DBC program.
          </p>
        </div>

        <a
          href={`https://solscan.io/account/${METEORA_DBC_PROGRAM_ID}?cluster=devnet`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#08080A] border border-[#F5F2EA]/12 text-xs font-mono-num text-[#F5F2EA]/90 hover:border-[#FF6414]/50 transition-colors"
        >
          DBC Program: {shortAddr(METEORA_DBC_PROGRAM_ID)}
          <ExternalLink className="w-3.5 h-3.5 text-[#FF8A4C]" />
        </a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Live Compiled SDK Parameters + Wallet Launch */}
        <div className="lg:col-span-7 space-y-4">
          {/* Collapsible raw SDK config */}
          <div className="rounded-xl border border-[#F5F2EA]/10 bg-[#08080A]">
            <button
              type="button"
              onClick={() => setInspectSdk((v) => !v)}
              aria-expanded={inspectSdk}
              className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono-num uppercase tracking-[0.12em] text-[#9A968E] whitespace-nowrap">
                <Terminal className="w-3.5 h-3.5 text-[#F5B041] shrink-0" />
                Inspect raw SDK config
              </span>
              <span className="inline-flex items-center gap-2">
                <span
                  className={`text-[10px] font-mono-num px-2 py-0.5 rounded whitespace-nowrap shrink-0 ${
                    sdkPreview.valid
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "bg-red-500/15 text-red-300"
                  }`}
                >
                  {sdkPreview.valid ? "SDK VALID" : "CHECK PARAMS"}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[#9A968E] transition-transform ${inspectSdk ? "rotate-180" : ""}`}
                />
              </span>
            </button>

            {inspectSdk && (
              <div className="px-4 pb-4">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs font-mono-num">
                  <div className="rounded-lg bg-[#101014] border border-[#F5F2EA]/6 p-2.5">
                    <div className="text-[10px] text-[#9A968E]">Migration Quote</div>
                    <div className="text-[#F5B041] font-semibold mt-0.5">
                      {sdkPreview.migrationQuoteThresholdSol} SOL
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#101014] border border-[#F5F2EA]/6 p-2.5">
                    <div className="text-[10px] text-[#9A968E]">Fee Scheduler</div>
                    <div className="text-[#FF8A4C] font-semibold mt-0.5">
                      {sdkPreview.startingFeePct} → {sdkPreview.endingFeePct}
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#101014] border border-[#F5F2EA]/6 p-2.5">
                    <div className="text-[10px] text-[#9A968E]">DBC Fee Split</div>
                    <div className="text-[#F5F2EA] font-semibold mt-0.5">
                      {sdkPreview.partnerFeePct}% / {sdkPreview.creatorFeePct}%
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#101014] border border-[#F5F2EA]/6 p-2.5">
                    <div className="text-[10px] text-[#9A968E]">Migration Target</div>
                    <div className="text-[#D8B4FE] font-semibold mt-0.5">MET_DAMM_V2</div>
                  </div>
                  <div className="rounded-lg bg-[#101014] border border-[#F5F2EA]/6 p-2.5">
                    <div className="text-[10px] text-[#9A968E]">Locked LP Split</div>
                    <div className="text-[#D8B4FE] font-semibold mt-0.5">
                      {sdkPreview.partnerLockedLpPct}% / {sdkPreview.creatorLockedLpPct}%
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#101014] border border-[#F5F2EA]/6 p-2.5">
                    <div className="text-[10px] text-[#9A968E]">sqrtStartPrice</div>
                    <div className="text-[#9A968E] mt-0.5 truncate">{sdkPreview.sqrtStartPrice}</div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Wallet Connection & Launch CTA */}
          <div className="rounded-xl border border-[#F5F2EA]/10 bg-[#08080A] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-[#9A968E]">
                <Wallet className="w-4 h-4 text-[#FF8A4C]" />
                {connectedWallet ? (
                  <span className="font-mono-num text-[#F5F2EA]">
                    {connectedWallet.name}: {shortAddr(connectedWallet.pubkey)}
                    {connectedWallet.balanceSol !== null && (
                      <span className="text-[#F5B041] ml-2">
                        ({connectedWallet.balanceSol.toFixed(3)} SOL)
                      </span>
                    )}
                  </span>
                ) : (
                  <span>Connect a Solana Devnet wallet to execute live transactions</span>
                )}
              </div>

              <a
                href="https://faucet.solana.com"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-mono-num text-[#F5B041] hover:underline"
              >
                <Coins className="w-3.5 h-3.5" />
                Need Devnet SOL? Faucet
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 mt-4">
              {!connectedWallet ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleConnect("phantom")}
                    className="px-4 py-2.5 rounded-lg bg-[#FF6414] hover:bg-[#FF7A29] text-[#08080A] font-semibold text-xs sm:text-sm transition-colors cursor-pointer"
                  >
                    Connect Phantom (Devnet)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleConnect("solflare")}
                    className="px-4 py-2.5 rounded-lg bg-[#16161C] hover:bg-[#1E1E26] text-[#F5F2EA] border border-[#F5F2EA]/15 font-medium text-xs sm:text-sm transition-colors cursor-pointer"
                  >
                    Connect Solflare (Devnet)
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={launching || !sdkPreview.valid}
                    onClick={handleLaunch}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#FF6414] hover:bg-[#FF7A29] disabled:opacity-50 text-[#08080A] font-semibold text-sm transition-colors cursor-pointer"
                  >
                    <Rocket className="w-4 h-4" />
                    {launching ? "Executing on Devnet…" : `Launch ${config.tokenSymbol} on Devnet`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConnectedWallet(null)}
                    className="px-3.5 py-2.5 rounded-lg bg-[#16161C] text-[#9A968E] hover:text-[#F5F2EA] text-xs font-mono-num border border-[#F5F2EA]/10 cursor-pointer"
                  >
                    Disconnect
                  </button>
                </>
              )}
            </div>

            {statusMsg && (
              <div className="mt-3 flex items-center gap-2 text-xs font-mono-num text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-lg px-3 py-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{statusMsg}</span>
              </div>
            )}

            {errorMsg && (
              <div className="mt-3 flex items-start gap-2 text-xs text-amber-200 bg-amber-500/10 border border-amber-500/25 rounded-lg px-3 py-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#F5B041]" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Onchain Proof Card */}
        <div className="lg:col-span-5 rounded-xl border border-[#F5F2EA]/10 bg-[#08080A] p-4 sm:p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-[11px] font-mono-num uppercase tracking-[0.12em] text-[#F5B041] whitespace-nowrap">
                Onchain Devnet Proof
              </span>
              <span
                className={`text-[10px] font-mono-num px-2 py-0.5 rounded border whitespace-nowrap shrink-0 ${
                  liveProof
                    ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                    : "bg-[#FF6414]/15 text-[#FF8A4C] border-[#FF6414]/30"
                }`}
              >
                {liveProof ? "VERIFIED ON DEVNET" : "READY TO LAUNCH"}
              </span>
            </div>

            {liveProof ? (
              <div className="space-y-2.5 text-xs font-mono-num">
                <p className="text-[11px] text-[#9A968E] leading-relaxed mb-1">
                  {liveProof.contestName} · <span className="text-[#FF8A4C]">{liveProof.tokenSymbol}</span> · confirmed on Solana Devnet via Meteora DBC.
                </p>
                {[
                  { label: "createConfig2 TX", val: liveProof.createConfigTx, url: liveProof.solscan.createConfigTx },
                  { label: "createPool TX", val: liveProof.createPoolTx, url: liveProof.solscan.createPoolTx },
                  { label: "Config Account", val: liveProof.configAddress, url: liveProof.solscan.configAddress },
                  { label: "DBC Pool", val: liveProof.poolAddress, url: liveProof.solscan.poolAddress },
                  { label: "Token Mint", val: liveProof.baseMint, url: liveProof.solscan.baseMint },
                  { label: "Prize Pool Wallet", val: liveProof.prizePoolWallet, url: liveProof.solscan.prizePoolWallet },
                ].map((row) => (
                  <a
                    key={row.label}
                    href={row.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between rounded-lg bg-[#101014] border border-[#F5F2EA]/8 hover:border-[#FF6414]/50 px-3 py-2 transition-colors"
                  >
                    <span className="text-[#9A968E] whitespace-nowrap">{row.label}</span>
                    <span className="inline-flex items-center gap-1.5 text-[#F5F2EA] whitespace-nowrap">
                      {shortAddr(row.val)}
                      <ExternalLink className="w-3 h-3 text-[#FF8A4C]" />
                    </span>
                  </a>
                ))}
              </div>
            ) : (
              <div className="space-y-3 text-xs text-[#9A968E] leading-relaxed">
                <p>
                  Connect Phantom or Solflare on <strong className="text-[#F5F2EA]">Solana Devnet</strong> and click{" "}
                  <strong className="text-[#FF8A4C]">Launch</strong> to sign real{" "}
                  <code className="text-[#F5B041] font-mono-num">createConfig2</code> and{" "}
                  <code className="text-[#F5B041] font-mono-num">createPool</code> transactions — Solscan Devnet links appear here immediately.
                </p>
                <div className="rounded-lg bg-[#101014] border border-[#F5F2EA]/8 p-3 font-mono-num text-[11px] space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-[#9A968E]">Network</span>
                    <span className="text-[#F5F2EA]">Solana Devnet</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#9A968E]">Program</span>
                    <a
                      href={`https://solscan.io/account/${METEORA_DBC_PROGRAM_ID}?cluster=devnet`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#FF8A4C] hover:underline inline-flex items-center gap-1"
                    >
                      {shortAddr(METEORA_DBC_PROGRAM_ID)}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#9A968E]">Demo Wallet</span>
                    <a
                      href={`https://solscan.io/account/${DEMO_DEVNET_WALLET}?cluster=devnet`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#F5B041] hover:underline inline-flex items-center gap-1"
                    >
                      {shortAddr(DEMO_DEVNET_WALLET)}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-[#F5F2EA]/8 text-[11px] text-[#9A968E]">
            Zero synthetic hashes. Every Solscan link on this panel corresponds to a real Solana Devnet account or confirmed transaction.
          </div>
        </div>
      </div>
    </section>
  );
}
