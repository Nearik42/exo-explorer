"use client";

import { useEffect, useState, useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { motion } from "framer-motion";
import Link from "next/link";
import { Planet } from "@/lib/types";
import { PLANET_TYPE_LABELS } from "@/lib/planet-types";
import { PlanetOrb } from "@/components/planets/PlanetOrb";
import { Loader2, Trophy, Medal, Award, FlaskConical, Navigation } from "lucide-react";

export default function RankingsPage() {
  const [planets, setPlanets] = useState<Planet[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortLoading, setSortLoading] = useState(false);
  const [sortBy, setSortBy] = useState<"esi" | "habScore" | "researchScore" | "distance">("esi");

  useEffect(() => {
    setSortLoading(true);
    setPlanets([]);
    fetch(`/api/hab-score?limit=all&sort=${sortBy}`)
      .then((r) => r.json())
      .then((data) => {
        setPlanets(data.planets);
        setLoading(false);
        setSortLoading(false);
      })
      .catch(() => { setLoading(false); setSortLoading(false); });
  }, [sortBy]);

  if (loading && planets.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader2 className="h-12 w-12 text-space-accent animate-spin" />
        <p className="text-space-text-dim">Calculating habitability scores...</p>
      </div>
    );
  }

  if (sortLoading) {
    return (
      <div className="space-y-6">
        <RankingsTable planets={[]} sortBy={sortBy} onSortChange={setSortBy} />
        <div className="flex flex-col items-center justify-center py-12 gap-4">
          <Loader2 className="h-8 w-8 text-space-accent animate-spin" />
          <p className="text-space-text-dim text-sm">Re-sorting...</p>
        </div>
      </div>
    );
  }

  return <RankingsTable planets={planets} sortBy={sortBy} onSortChange={setSortBy} />;
}

type SortOption = "esi" | "habScore" | "researchScore" | "distance";

const SORT_OPTIONS: { key: SortOption; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: "esi", label: "ESI", icon: Trophy },
  { key: "habScore", label: "Hab Score", icon: Award },
  { key: "researchScore", label: "Research Priority", icon: FlaskConical },
  { key: "distance", label: "Closest Planets", icon: Navigation },
];

function RankingsTable({ planets, sortBy, onSortChange }: { planets: Planet[]; sortBy: SortOption; onSortChange: (s: SortOption) => void }) {
  const parentRef = useRef<HTMLDivElement>(null);
  const ROW_HEIGHT = 56;
  const CARD_HEIGHT = 88;

  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 640);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const itemHeight = isMobile ? CARD_HEIGHT : ROW_HEIGHT;

  const virtualizer = useVirtualizer({
    count: planets.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => itemHeight,
    overscan: 10,
  });

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Trophy className="h-5 w-5 text-yellow-400" />;
    if (rank === 2) return <Medal className="h-5 w-5 text-gray-300" />;
    if (rank === 3) return <Award className="h-5 w-5 text-amber-600" />;
    return (
      <span className="text-sm font-mono text-space-text-dim w-5 text-center">
        {rank}
      </span>
    );
  };

  const getEsiColor = (esi: number | null | undefined) => {
    if (esi == null) return "text-space-text-dim";
    if (esi >= 0.8) return "text-space-success";
    if (esi >= 0.6) return "text-yellow-400";
    return "text-space-text-dim";
  };

  const getScoreColor = (score: number) => {
    if (score >= 60) return "text-space-success";
    if (score >= 40) return "text-yellow-400";
    if (score >= 20) return "text-orange-400";
    return "text-space-text-dim";
  };

  const getScoreBarWidth = (score: number) => `${score}%`;

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-3"
      >
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-space-text">
            Habitability Rankings
          </h1>
          <p className="text-space-text-dim mt-1 text-sm sm:text-base">
            {planets.length.toLocaleString()} planets ranked by {sortBy === "distance" ? "proximity to Earth" : sortBy === "researchScore" ? "research priority" : "habitability score"}
          </p>
        </div>
      </motion.div>

      {/* Sort Toggle + Score Legend */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
        className="bg-space-surface border border-space-border rounded-xl p-4 space-y-3"
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:justify-between">
          <p className="text-xs sm:text-sm text-space-text-dim">
            {sortBy === "esi" && "Sorted by ESI (Earth Similarity Index) — scientific metric (0\u20131.0)"}
            {sortBy === "habScore" && "Sorted by Hab Score — custom metric (0\u2013100)"}
            {sortBy === "researchScore" && "Sorted by Research Priority — JWST observability + transit signal + brightness"}
            {sortBy === "distance" && "Sorted by distance from Earth (closest first, in light years)"}
          </p>
          <div className="flex flex-wrap items-center gap-1 bg-space-bg rounded-lg p-0.5 shrink-0">
            {SORT_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                onClick={() => onSortChange(opt.key)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md transition-colors ${sortBy === opt.key ? "bg-space-accent text-white" : "text-space-text-dim hover:text-space-text"}`}
              >
                <opt.icon className="h-3 w-3" />
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-3 sm:gap-4 text-xs">
          <span className="text-space-text-dim">Hab Score:</span>
          <span className="text-space-success">60+ Excellent</span>
          <span className="text-yellow-400">40-59 Good</span>
          <span className="text-orange-400">20-39 Fair</span>
          <span className="text-space-text-dim">&lt;20 Low</span>
          <span className="text-space-text-dim ml-2">|</span>
          <span className="text-space-text-dim">ESI:</span>
          <span className="text-space-success">&gt;0.8 Earth-like</span>
          <span className="text-yellow-400">0.6-0.8 Similar</span>
          <span className="text-space-text-dim">&lt;0.6 Different</span>
        </div>
      </motion.div>

      {/* Virtualized Rankings */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="bg-space-surface border border-space-border rounded-xl overflow-hidden"
      >
        {/* Desktop table header - hidden on mobile */}
        <div className="hidden sm:block overflow-x-auto">
          <div className="min-w-[640px]">
            <div className="grid grid-cols-[60px_1fr_120px_100px_100px_80px_80px] gap-2 px-4 py-3 border-b border-space-border text-xs text-space-text-dim font-medium">
              <div>Rank</div>
              <div>Planet</div>
              <div>Type</div>
              <div className="text-right">Temp (K)</div>
              <div className="text-right">Radius (R&#8853;)</div>
              <div className="text-right">{sortBy === "distance" ? "Distance" : sortBy === "researchScore" ? "Research" : "Hab Score"}</div>
              <div className="text-right">{sortBy === "distance" ? "" : "ESI"}</div>
            </div>
          </div>
        </div>

        {/* Virtualized rows */}
        <div
          ref={parentRef}
          style={{ height: `${Math.min(planets.length, 30) * itemHeight}px`, overflow: "auto" }}
        >
          <div
            style={{
              height: `${virtualizer.getTotalSize()}px`,
              width: "100%",
              position: "relative",
            }}
          >
            {virtualizer.getVirtualItems().map((virtualRow) => {
              const planet = planets[virtualRow.index];
              const rank = virtualRow.index + 1;
              return (
                <div
                  key={planet.id}
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: `${virtualRow.size}px`,
                    transform: `translateY(${virtualRow.start}px)`,
                  }}
                >
                  <Link href={`/planet/${planet.id}`}>
                    {/* Mobile card layout */}
                    <div className="sm:hidden group flex items-center gap-3 px-3 py-2 h-full border-b border-space-border/50 hover:bg-space-surface-light/50 transition-colors cursor-pointer">
                      <div className="flex items-center justify-center w-8 shrink-0">
                        {getRankIcon(rank)}
                      </div>
                      <PlanetOrb type={planet.type} size={32} temperature={planet.temperature} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-medium text-space-text truncate group-hover:text-space-cyan transition-colors text-sm">
                            {planet.name}
                          </p>
                          <div className="flex items-center gap-2 shrink-0">
                            {sortBy === "distance" ? (
                              <span className="text-xs font-bold font-mono text-space-cyan">
                                {planet.distance ? `${(planet.distance * 3.26).toFixed(1)} ly` : "\u2014"}
                              </span>
                            ) : sortBy === "researchScore" ? (
                              <span className="text-xs font-bold font-mono text-space-accent">
                                {planet.researchScore ?? "\u2014"}
                              </span>
                            ) : (
                              <>
                                <span className={`text-xs font-bold font-mono ${getScoreColor(planet.habScore ?? 0)}`}>
                                  {planet.habScore ?? "\u2014"}
                                </span>
                                <span className="text-space-text-dim/40 text-xs">/</span>
                                <span className={`text-xs font-bold font-mono ${getEsiColor(planet.esi)}`}>
                                  {planet.esi != null ? planet.esi.toFixed(2) : "\u2014"}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[11px] text-space-text-dim truncate">
                            {PLANET_TYPE_LABELS[planet.type]}
                          </span>
                          <span className="text-[11px] text-space-text-dim/60">
                            {planet.temperature ? `${planet.temperature}K` : ""}
                          </span>
                        </div>
                        <div className="w-full h-1 bg-space-bg rounded-full overflow-hidden mt-1.5">
                          <div
                            className="h-full bg-gradient-to-r from-space-accent to-space-cyan rounded-full"
                            style={{ width: getScoreBarWidth(planet.habScore ?? 0) }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Desktop table row */}
                    <div className="hidden sm:grid group grid-cols-[60px_1fr_120px_100px_100px_80px_80px] gap-2 px-4 h-full border-b border-space-border/50 hover:bg-space-surface-light/50 transition-colors items-center cursor-pointer min-w-[640px]">
                      <div className="flex items-center justify-center">
                        {getRankIcon(rank)}
                      </div>

                      <div className="flex items-center gap-3 min-w-0">
                        <PlanetOrb type={planet.type} size={28} temperature={planet.temperature} />
                        <div className="min-w-0">
                          <p className="font-medium text-space-text truncate group-hover:text-space-cyan transition-colors text-sm">
                            {planet.name}
                          </p>
                          <p className="text-xs text-space-text-dim">
                            {planet.discoveryYear} &middot; {planet.discoveryMethod}
                          </p>
                        </div>
                      </div>

                      <div className="text-xs text-space-text-dim">
                        {PLANET_TYPE_LABELS[planet.type]}
                      </div>

                      <div className="text-right text-sm font-mono text-space-text-dim">
                        {planet.temperature ?? "\u2014"}
                      </div>

                      <div className="text-right text-sm font-mono text-space-text-dim">
                        {planet.radius?.toFixed(2) ?? "\u2014"}
                      </div>

                      <div className="text-right">
                        {sortBy === "distance" ? (
                          <span className="text-sm font-bold font-mono text-space-cyan">
                            {planet.distance ? `${(planet.distance * 3.26).toFixed(1)} ly` : "\u2014"}
                          </span>
                        ) : sortBy === "researchScore" ? (
                          <span className="text-sm font-bold font-mono text-space-accent">
                            {planet.researchScore ?? "\u2014"}
                          </span>
                        ) : (
                          <span className={`text-sm font-bold font-mono ${getScoreColor(planet.habScore ?? 0)}`}>
                            {planet.habScore ?? "\u2014"}
                          </span>
                        )}
                      </div>

                      <div className="text-right">
                        {sortBy !== "distance" && (
                          <span className={`text-sm font-bold font-mono ${getEsiColor(planet.esi)}`}>
                            {planet.esi != null ? planet.esi.toFixed(2) : "\u2014"}
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
