"use client";

import { useState, useMemo } from "react";
import { ExternalLink, Star, Thermometer, Orbit, Activity } from "lucide-react";
import candidates from "@/data/gooper-candidates.json";

interface GooperCandidate {
  tic_id: number;
  planet_prob: number;
  transit_period: number;
  transit_depth: number;
  transit_duration: number;
  transit_snr: number;
  n_transits_observed: number;
  stellar_radius: number | null;
  stellar_teff: number | null;
  toi_id: string | null;
}

const data = candidates as GooperCandidate[];

function probColor(prob: number): string {
  if (prob >= 0.99) return "text-space-success";
  if (prob >= 0.95) return "text-space-cyan";
  if (prob >= 0.90) return "text-amber-400";
  return "text-space-text-dim";
}

function depthPct(depth: number): string {
  return (depth * 100).toFixed(3);
}

function mastUrl(ticId: number): string {
  return `https://mast.stsci.edu/portal/Mashup/Clients/Mast/Portal.html?searchQuery=${ticId}`;
}

export default function GooperCandidates() {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const selected = data[selectedIdx];

  const stats = useMemo(() => {
    const probs = data.map((c) => c.planet_prob);
    const avg = probs.reduce((a, b) => a + b, 0) / probs.length;
    const above99 = probs.filter((p) => p >= 0.99).length;
    return { avg, above99, total: data.length };
  }, []);

  return (
    <div className="space-y-6">
      {/* Warning banner */}
      <div className="border border-amber-500/30 bg-amber-500/10 text-amber-400 rounded-xl p-4 space-y-1.5">
        <div className="font-semibold text-sm">Experimental — unvalidated prototype output</div>
        <p className="text-xs text-amber-400/80 leading-relaxed">
          These are raw scores from the frozen v1 XGBoost prototype (March 2026). Its feature
          pipeline has a known signal-processing bug (over-aggressive light-curve subsampling that
          can destroy transit signals), so the scores below are uncalibrated model outputs, not
          vetted planet probabilities. None of these candidates has been vetted or followed up.
          The model reached ROC-AUC 0.966 in March 2026 on known TESS objects from the catalogue it
          was trained on; that figure did not carry over to new stars. The best later vetting
          classifier reached ROC-AUC 0.94 and recall 0.52 at 95 % precision on a real TESS holdout
          (planets against eclipsing binaries, April to July 2026), below the bar of 0.97 and 0.75
          set in advance. For reference, NASA ExoMiner++ 2.0 reports recall 0.751 at 95 % precision.
        </p>
      </div>

      {/* Header stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-space-surface/60 border border-space-accent/20 rounded-xl p-4 text-center">
          <div className="text-2xl font-mono font-bold text-space-accent">3,129</div>
          <div className="text-xs text-space-text-dim mt-1">Candidates Analyzed</div>
        </div>
        <div className="bg-space-surface/60 border border-space-cyan/20 rounded-xl p-4 text-center">
          <div className="text-2xl font-mono font-bold text-space-cyan">{stats.total}</div>
          <div className="text-xs text-space-text-dim mt-1">Top Candidates</div>
        </div>
        <div className="bg-space-surface/60 border border-space-success/20 rounded-xl p-4 text-center">
          <div className="text-2xl font-mono font-bold text-space-success">{stats.above99}</div>
          <div className="text-xs text-space-text-dim mt-1">Score ≥ 0.99</div>
        </div>
        <div className="bg-space-surface/60 border border-amber-500/20 rounded-xl p-4 text-center">
          <div className="text-2xl font-mono font-bold text-amber-400">{stats.avg.toFixed(3)}</div>
          <div className="text-xs text-space-text-dim mt-1">Avg Model Score</div>
        </div>
      </div>

      {/* Main layout: list + detail */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Candidate list */}
        <div className="lg:col-span-2 space-y-1">
          <div className="hidden sm:grid sm:grid-cols-[1fr_70px_70px_60px_60px] gap-2 px-3 py-2 text-xs text-space-text-dim font-medium">
            <span>TIC ID</span>
            <span className="text-right">Period</span>
            <span className="text-right">Depth %</span>
            <span className="text-right">Score</span>
            <span className="text-right">SNR</span>
          </div>
          <div className="max-h-[600px] overflow-y-auto space-y-0.5 pr-1 scrollbar-thin">
            {data.map((c, i) => (
              <button
                key={c.tic_id}
                onClick={() => setSelectedIdx(i)}
                className={`w-full grid sm:grid-cols-[1fr_70px_70px_60px_60px] gap-2 px-3 py-2 rounded-lg text-xs items-center transition-colors text-left ${
                  i === selectedIdx
                    ? "bg-space-accent/15 border border-space-accent/40"
                    : "bg-space-surface/30 border border-space-border/30 hover:border-space-accent/20"
                }`}
              >
                <span className="text-space-cyan font-mono font-medium truncate">
                  TIC {c.tic_id}
                  {c.toi_id && (
                    <span className="text-space-text-dim/60 ml-1.5 text-[10px]">
                      TOI {c.toi_id}
                    </span>
                  )}
                </span>
                <span className="text-right font-mono text-space-text-dim">
                  {c.transit_period.toFixed(2)}d
                </span>
                <span className="text-right font-mono text-space-text-dim">
                  {depthPct(c.transit_depth)}
                </span>
                <span className={`text-right font-mono font-semibold ${probColor(c.planet_prob)}`}>
                  {c.planet_prob.toFixed(3)}
                </span>
                <span className="text-right font-mono text-space-text-dim">
                  {c.transit_snr.toFixed(1)}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Detail panel */}
        <div className="lg:col-span-3 bg-space-surface/60 border border-space-border rounded-xl p-6 space-y-6">
          {/* Header */}
          <div>
            <div className="flex items-center gap-3 mb-2">
              <Star className="h-5 w-5 text-space-cyan" />
              <h3 className="text-lg font-bold text-space-text font-mono">
                TIC {selected.tic_id}
              </h3>
              {selected.toi_id && (
                <span className="px-2 py-0.5 rounded-full bg-space-accent/15 border border-space-accent/30 text-space-accent text-xs font-medium">
                  TOI {selected.toi_id}
                </span>
              )}
            </div>
            <div className={`text-sm font-mono font-bold ${probColor(selected.planet_prob)}`}>
              {selected.planet_prob.toFixed(3)} model score — uncalibrated
            </div>
          </div>

          {/* Transit properties */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Orbit className="h-4 w-4 text-space-text-dim" />
              <h4 className="text-sm font-semibold text-space-text">Transit Properties</h4>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <DetailField label="Period" value={`${selected.transit_period.toFixed(4)} days`} />
              <DetailField label="Depth" value={`${depthPct(selected.transit_depth)}%`} />
              <DetailField label="Duration" value={`${selected.transit_duration.toFixed(2)} hours`} />
              <DetailField label="SNR" value={selected.transit_snr.toFixed(3)} />
              <DetailField label="Transits Observed" value={String(selected.n_transits_observed)} />
            </div>
          </div>

          {/* Stellar properties */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Thermometer className="h-4 w-4 text-space-text-dim" />
              <h4 className="text-sm font-semibold text-space-text">Stellar Properties</h4>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <DetailField
                label="Stellar Radius"
                value={selected.stellar_radius ? `${selected.stellar_radius.toFixed(3)} R☉` : "—"}
              />
              <DetailField
                label="Effective Temperature"
                value={selected.stellar_teff ? `${Math.round(selected.stellar_teff)} K` : "—"}
              />
            </div>
          </div>

          {/* Prototype Model Score */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Activity className="h-4 w-4 text-space-text-dim" />
              <h4 className="text-sm font-semibold text-space-text">Prototype Model Score</h4>
            </div>
            <div className="w-full bg-space-surface-light rounded-full h-3 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-space-accent to-space-cyan transition-all duration-300"
                style={{ width: `${selected.planet_prob * 100}%` }}
              />
            </div>
            <div className="flex justify-between text-xs text-space-text-dim mt-1">
              <span>0.0 — low score</span>
              <span>1.0 — high score</span>
            </div>
          </div>

          {/* Light Curve placeholder */}
          <div className="border border-space-border/50 rounded-xl p-5 bg-space-surface/30 text-center space-y-3">
            <div className="text-sm text-space-text-dim">
              TESS data via <span className="font-mono text-space-cyan">lightkurve</span> — click to explore in MAST Archive
            </div>
            <a
              href={mastUrl(selected.tic_id)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-space-accent/15 border border-space-accent/30 text-space-accent text-sm font-medium hover:bg-space-accent/25 transition-colors"
            >
              Load Light Curve
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-space-surface/40 rounded-lg px-3 py-2">
      <div className="text-[10px] text-space-text-dim uppercase tracking-wider">{label}</div>
      <div className="text-sm font-mono text-space-text mt-0.5">{value}</div>
    </div>
  );
}
