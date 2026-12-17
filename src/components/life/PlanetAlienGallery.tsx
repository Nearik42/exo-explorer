"use client";

import { useEffect, useState, useRef } from "react";
// Aliens loaded from DB API
import Link from "next/link";
import { ChevronLeft, ChevronRight, Dna, FlaskConical } from "lucide-react";
import { cleanDynamicText, formatWorldLabel } from "@/lib/life/world-display";

interface SeedAlien {
  name: string;
  world: string;
  worldName?: string;
  biochemistry: string;
  energy: string;
  complexity: string;
  locomotion: string;
  senses: string;
  plausibility: { score: number; label: string; reasoning: string[] };
  description: string;
  imageUrl: string | null;
  isUserCreated?: boolean;
  id?: string;
  nickname?: string | null;
  habitat?: string | null;
  biology?: string | null;
  behavior?: string | null;
  funFact?: string | null;
}


interface DBAlien {
  id: string;
  world: string;
  biochemistry: string;
  energy: string;
  complexity: string;
  locomotion: string;
  senses: string;
  plausibility: number;
  plausibility_label: string;
  image_filename: string | null;
  description: string | null;
  lore_name: string | null;
  lore_nickname: string | null;
  lore_summary: string | null;
  lore_habitat: string | null;
  lore_biology: string | null;
  lore_behavior: string | null;
  lore_fun_fact: string | null;
}

interface GalleryData {
  worldId: string;
  aliens: SeedAlien[];
  userCount: number;
  seedCount: number;
}

interface Props {
  planetName: string;
  worldId: string | null;
  designUrl: string;
  jwstMolecules?: string[];
}

// Trait pill colors
const TRAIT_COLORS: Record<string, string> = {
  carbon: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
  silicon: "bg-orange-500/15 text-orange-400 border-orange-500/20",
  ammonia: "bg-blue-500/15 text-blue-400 border-blue-500/20",
  chemosynthesis: "bg-amber-500/15 text-amber-400 border-amber-500/20",
  radiation: "bg-red-500/15 text-red-400 border-red-500/20",
  thermal: "bg-rose-500/15 text-rose-400 border-rose-500/20",
  photosynthesis: "bg-green-500/15 text-green-400 border-green-500/20",
  swimming: "bg-cyan-500/15 text-cyan-400 border-cyan-500/20",
  crawling: "bg-yellow-500/15 text-yellow-400 border-yellow-500/20",
  floating: "bg-purple-500/15 text-purple-400 border-purple-500/20",
  sessile: "bg-stone-500/15 text-stone-400 border-stone-500/20",
  chemoreception: "bg-teal-500/15 text-teal-400 border-teal-500/20",
  echolocation: "bg-indigo-500/15 text-indigo-400 border-indigo-500/20",
  thermosensing: "bg-pink-500/15 text-pink-400 border-pink-500/20",
  electroreception: "bg-violet-500/15 text-violet-400 border-violet-500/20",
};

const TRAIT_LABELS: Record<string, string> = {
  carbon: "Carbon",
  silicon: "Silicon",
  ammonia: "Ammonia",
  chemosynthesis: "Chemosynthesis",
  radiation: "Radiation",
  thermal: "Thermal",
  photosynthesis: "Photosynthesis",
  swimming: "Swimming",
  crawling: "Crawling",
  floating: "Floating",
  sessile: "Sessile",
  chemoreception: "Chemoreception",
  echolocation: "Echolocation",
  thermosensing: "Thermosensing",
  electroreception: "Electroreception",
};

function PlausibilityBadge({ score, label, reasoning }: { score: number; label: string; reasoning: string[] }) {
  const [showTooltip, setShowTooltip] = useState(false);

  const color = score >= 65
    ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
    : score >= 45
    ? "bg-amber-500/15 text-amber-400 border-amber-500/30"
    : "bg-red-500/15 text-red-400 border-red-500/30";

  const dot = score >= 65 ? "bg-emerald-400" : score >= 45 ? "bg-amber-400" : "bg-red-400";

  return (
    <div className="relative">
      <button
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
        onClick={() => setShowTooltip(!showTooltip)}
        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium border ${color} cursor-help`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
        {score}% — {label}
      </button>
      {showTooltip && reasoning.length > 0 && (
        <div className="absolute z-50 bottom-full left-0 mb-2 w-64 p-3 bg-space-bg border border-space-border rounded-lg shadow-xl text-xs text-space-text-dim">
          <p className="font-medium text-space-text mb-1.5">Why this is plausible:</p>
          <ul className="space-y-0.5">
            {reasoning.map((r, i) => (
              <li key={i}>• {r}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function AlienGalleryCard({ alien }: { alien: SeedAlien }) {
  // Placeholder gradient based on world
  const gradients: Record<string, string> = {
    europa: "from-blue-900/40 to-cyan-900/30",
    enceladus: "from-slate-800/40 to-blue-900/30",
    titan: "from-orange-900/40 to-amber-900/30",
    mars: "from-red-900/40 to-orange-900/30",
    "trappist-1e": "from-emerald-900/40 to-teal-900/30",
    "proxima-b": "from-rose-900/40 to-red-900/30",
    "kepler-442b": "from-green-900/40 to-emerald-900/30",
    "k2-18b": "from-cyan-900/40 to-blue-900/30",
    ganymede: "from-indigo-900/40 to-blue-900/30",
  };
  const gradient = gradients[alien.world] || "from-purple-900/40 to-indigo-900/30";

  return (
    <div className="flex-shrink-0 w-[280px] sm:w-[320px] bg-space-surface border border-space-border/60 rounded-xl overflow-hidden hover:border-space-accent/30 hover:shadow-lg hover:shadow-space-accent/10 transition-all cursor-pointer group">
      {/* Image or placeholder */}
      <div className={`relative h-40 bg-gradient-to-br ${gradient} flex items-center justify-center`}>
        {alien.imageUrl ? (
          <img src={alien.imageUrl} alt={alien.name} className="w-full h-full object-cover" />
        ) : (
          <div className="flex flex-col items-center gap-2">
            <div className="text-3xl">🧬</div>
            <span className="text-xs font-medium text-space-text/60">Scientific Prediction</span>
          </div>
        )}
        {alien.isUserCreated && (
          <span className="absolute top-2 right-2 text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-medium">
            Your creation
          </span>
        )}
      </div>

      {/* Content */}
      <div className="p-3 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-space-text leading-tight">{alien.name}</h4>
            {alien.nickname && (
              <p className="text-[10px] text-space-accent/70 italic">&quot;{alien.nickname}&quot;</p>
            )}
          </div>
        </div>

        <PlausibilityBadge
          score={alien.plausibility.score}
          label={alien.plausibility.label}
          reasoning={alien.plausibility.reasoning}
        />

        {/* Trait pills */}
        <div className="flex flex-wrap gap-1">
          {[alien.biochemistry, alien.energy, alien.locomotion, alien.senses].map(trait => (
            <span
              key={trait}
              className={`px-1.5 py-0.5 rounded text-[9px] font-medium border ${TRAIT_COLORS[trait] || "bg-space-bg text-space-text-dim border-space-border"}`}
            >
              {TRAIT_LABELS[trait] || trait}
            </span>
          ))}
        </div>

        {/* Description */}
        <p className="text-[11px] text-space-text-dim leading-relaxed line-clamp-2">
          {alien.description}
        </p>
      </div>
    </div>
  );
}

export function PlanetAlienGallery({ planetName, worldId, designUrl, jwstMolecules }: Props) {
  const [data, setData] = useState<GalleryData | null>(null);
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  const effectiveWorldId = worldId || planetName.toLowerCase().replace(/\s+/g, "-");

  useEffect(() => {
    fetch(`/api/life/aliens?world=${effectiveWorldId}&sort=score_high&limit=24`)
      .then(r => r.ok ? r.json() : { aliens: [], total: 0 })
      .then((result: { aliens: DBAlien[]; total: number }) => {
        const mapped = result.aliens.map(a => ({
          name: cleanDynamicText(a.lore_name || formatWorldLabel(a.world)),
          world: a.world,
          biochemistry: a.biochemistry,
          energy: a.energy,
          complexity: a.complexity,
          locomotion: a.locomotion,
          senses: a.senses,
          plausibility: {
            score: a.plausibility,
            label: a.plausibility_label,
            reasoning: [],
          },
          description: cleanDynamicText(a.lore_summary || a.description || ""),
          imageUrl: a.image_filename ? `/api/life/aliens/${a.id}/image` : null,
          isUserCreated: false,
          id: a.id,
          nickname: a.lore_nickname,
          habitat: a.lore_habitat,
          biology: a.lore_biology,
          behavior: a.lore_behavior,
          funFact: a.lore_fun_fact,
        }));
        setData({
          worldId: effectiveWorldId,
          aliens: mapped,
          userCount: 0,
          seedCount: mapped.length,
        });
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [effectiveWorldId]);

  const scroll = (dir: "left" | "right") => {
    if (!scrollRef.current) return;
    const amount = 300;
    scrollRef.current.scrollBy({ left: dir === "left" ? -amount : amount, behavior: "smooth" });
  };

  if (loading) {
    return (
      <div className="bg-space-surface border border-space-border rounded-xl p-6">
        <div className="flex items-center gap-2 text-space-text-dim text-sm">
          <Dna className="w-4 h-4 animate-pulse" />
          Loading life form predictions...
        </div>
      </div>
    );
  }

  const aliens = data?.aliens || [];
  if (aliens.length === 0) return null;

  const hasUserAliens = (data?.userCount || 0) > 0;
  const totalCount = aliens.length;

  return (
    <div className="bg-space-surface border border-space-border rounded-xl p-5 sm:p-6 space-y-4">
      {/* Header */}
      <div>
        <h3 className="text-base font-semibold text-space-text flex items-center gap-2">
          <Dna className="w-4 h-4 text-emerald-400" />
          {hasUserAliens
            ? `Life Forms of ${planetName} — ${totalCount} creatures designed`
            : `Possible Life on ${planetName} — Scientific Predictions`
          }
        </h3>
        <p className="text-xs text-space-text-dim mt-1">
          {jwstMolecules && jwstMolecules.length > 0
            ? "Based on JWST atmospheric data"
            : "Based on estimated conditions"
          }
        </p>
      </div>

      {/* JWST filter banner */}
      {jwstMolecules && jwstMolecules.length > 0 && (
        <div className="flex items-start gap-2 px-3 py-2 rounded-lg bg-indigo-500/5 border border-indigo-500/20">
          <FlaskConical className="w-3.5 h-3.5 text-indigo-400 mt-0.5 flex-shrink-0" />
          <p className="text-[11px] text-indigo-300/80 leading-relaxed">
            Filtered by real JWST observations:{" "}
            {jwstMolecules.map(mol => (
              <span key={mol} className="inline-flex items-center gap-0.5 mr-1">
                {mol} <span className="text-emerald-400">&#10003;</span>
              </span>
            ))}
            — only scientifically compatible life forms shown.
          </p>
        </div>
      )}

      {/* Carousel */}
      <div className="relative group/carousel">
        {/* Scroll buttons */}
        <button
          onClick={() => scroll("left")}
          className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-space-bg/90 border border-space-border flex items-center justify-center text-space-text-dim hover:text-space-text opacity-0 group-hover/carousel:opacity-100 transition-opacity -ml-3"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          onClick={() => scroll("right")}
          className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-space-bg/90 border border-space-border flex items-center justify-center text-space-text-dim hover:text-space-text opacity-0 group-hover/carousel:opacity-100 transition-opacity -mr-3"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        {/* Cards */}
        <div
          ref={scrollRef}
          className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-space-border scrollbar-track-transparent snap-x snap-mandatory"
          style={{ scrollbarWidth: "thin" }}
        >
          {aliens.map((alien, i) => (
            <div key={`${alien.world}-${alien.name}-${i}`} className="snap-start">
              {alien.id ? (
                <Link href={`/life/alien/${alien.id}`}>
                  <AlienGalleryCard alien={alien} />
                </Link>
              ) : (
                <AlienGalleryCard alien={alien} />
              )}
            </div>
          ))}

          {/* Design Your Own CTA card */}
          <div className="snap-start flex-shrink-0">
            <Link href={designUrl}>
              <div className="w-[280px] sm:w-[320px] h-full min-h-[260px] bg-space-surface border border-dashed border-emerald-500/30 rounded-xl flex flex-col items-center justify-center gap-3 p-6 hover:border-emerald-400/50 hover:bg-emerald-500/5 transition-all cursor-pointer group">
                <div className="w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center group-hover:bg-emerald-500/20 transition-colors">
                  <Dna className="w-6 h-6 text-emerald-400" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-semibold text-emerald-400">Design Your Own</p>
                  <p className="text-[11px] text-space-text-dim mt-1">
                    Create a custom life form for {planetName}
                  </p>
                </div>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
