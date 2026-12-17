"use client";

import { getNichesForWorld, type WorldNiche } from "@/lib/life/habitat-niche";

const LIKELIHOOD_COLORS: Record<string, { bg: string; text: string; label: string }> = {
  "confirmed-analogue": { bg: "bg-emerald-500/15", text: "text-emerald-300", label: "Confirmed Analogue" },
  "scientifically-plausible": { bg: "bg-cyan-500/15", text: "text-cyan-300", label: "Scientifically Plausible" },
  "speculative": { bg: "bg-amber-500/15", text: "text-amber-300", label: "Speculative" },
  "highly-speculative": { bg: "bg-red-500/15", text: "text-red-300", label: "Highly Speculative" },
};

export function PossibleEnvironments({ worldId, planetName }: { worldId: string; planetName: string }) {
  const niches = getNichesForWorld(worldId);
  if (niches.length === 0) return null;

  return (
    <div className="bg-space-surface border border-space-border rounded-xl p-6 space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-space-text flex items-center gap-2">
          🌍 Possible Environments on {planetName}
        </h2>
        <p className="text-sm text-space-text-dim mt-1">
          Where could life potentially exist? Based on current scientific understanding of this world&apos;s conditions.
        </p>
      </div>

      <div className="space-y-4">
        {niches.map((wn: WorldNiche) => {
          const lk = LIKELIHOOD_COLORS[wn.likelihood] || LIKELIHOOD_COLORS["speculative"];
          return (
            <div key={wn.niche.id} className="rounded-xl border border-space-border/50 overflow-hidden">
              {/* Header */}
              <div className="px-4 py-3 flex items-center justify-between" style={{ background: "rgba(255,255,255,0.02)" }}>
                <div className="flex items-center gap-2">
                  <span className="text-xl">{wn.niche.icon}</span>
                  <h3 className="text-base font-bold text-space-text">{wn.niche.name}</h3>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded-full border ${lk.bg} ${lk.text} font-semibold`}>
                  {lk.label}
                </span>
              </div>

              {/* Body */}
              <div className="px-4 py-3 space-y-3">
                <p className="text-sm text-gray-300 leading-relaxed">{wn.niche.description}</p>

                {/* Why Different */}
                <div className="rounded-lg p-3" style={{ background: "rgba(255,255,255,0.03)" }}>
                  <p className="text-[12px] text-amber-300/80">
                    <strong>⚠️ How conditions differ from surface averages:</strong> {wn.niche.whyDifferent}
                  </p>
                </div>

                {/* Details grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12px]">
                  <div>
                    <span className="text-space-text-dim">🌿 Earth Analogue:</span>
                    <p className="text-gray-300 mt-0.5 italic">{wn.niche.earthAnalogue}</p>
                  </div>
                  <div>
                    <span className="text-space-text-dim">🧬 Typical Organism:</span>
                    <p className="text-gray-300 mt-0.5">{wn.typicalOrganism}</p>
                  </div>
                  <div>
                    <span className="text-space-text-dim">📏 Estimated Size:</span>
                    <p className="text-gray-300 mt-0.5">{wn.niche.estimatedSize}</p>
                  </div>
                  <div>
                    <span className="text-space-text-dim">🛡️ Survival Strategy:</span>
                    <p className="text-gray-300 mt-0.5">{wn.niche.survivalStrategy}</p>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-[11px] text-space-text-dim">
        ⚠️ All environment descriptions are based on current peer-reviewed research and NASA/ESA mission data.
        Likelihood labels reflect current scientific consensus. No extraterrestrial life has been confirmed to date.
      </p>
    </div>
  );
}
