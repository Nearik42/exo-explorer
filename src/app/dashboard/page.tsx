"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Planet } from "@/lib/types";
import { MassRadiusChart } from "@/components/charts/MassRadiusChart";
import { TempRadiusChart } from "@/components/charts/TempRadiusChart";
import { DiscoveryTimeline } from "@/components/charts/DiscoveryTimeline";
import { PLANET_TYPE_LABELS } from "@/lib/planet-types";
import { PlanetType } from "@/lib/types";
import {
  Globe,
  Thermometer,
  Star,
  TrendingUp,
  Loader2,
  Telescope,
  FlaskConical,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { LightCurveChart } from "@/components/charts/LightCurveChart";
import { AVAILABLE_LIGHTCURVES } from "@/lib/lightcurve-data";
import { JwstHighlights } from "@/components/atmosphere/JwstHighlights";
import { DiscoveryPreview } from "@/components/discovery/DiscoveryPreview";

// Lightweight chart planet — only the fields charts need
interface ChartPlanet {
  name: string;
  radius: number | null;
  mass: number | null;
  temperature: number | null;
  type: PlanetType;
  discoveryYear: number;
  discoveryMethod: string;
  habScore: number | null;
}

const getResearchNote = (planet: Planet): string => {
  if (planet.discoveryMethod === "Transit" && planet.starType && (planet.starType.includes("M") || planet.starType.includes("K"))) {
    return "Transit + bright M/K host — ideal for JWST";
  }
  if (planet.discoveryMethod === "Radial Velocity") {
    return "RV detection — mass known, atmosphere study possible";
  }
  if (planet.distance && planet.distance < 50) {
    return "Nearby — high SNR observations";
  }
  if (planet.researchScore && planet.researchScore > 55) {
    return "High observability score";
  }
  return "Strong research candidate";
};

export default function DashboardPage() {
  const [chartPlanets, setChartPlanets] = useState<ChartPlanet[]>([]);
  const [topPlanets, setTopPlanets] = useState<Planet[]>([]);
  const [allPlanets, setAllPlanets] = useState<Planet[]>([]);
  const [lightCurves, setLightCurves] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const lcEntries = Object.entries(AVAILABLE_LIGHTCURVES);
    const lcFetches = lcEntries.map(([slug, info]) =>
      fetch(info.file).then((r) => r.ok ? r.json() : null).catch(() => null).then((d) => [slug, d] as const)
    );

    Promise.all([
      fetch("/api/planets/chart-data").then((r) => r.json()),
      fetch("/api/hab-score?limit=10").then((r) => r.json()),
      fetch("/api/planets?limit=200&sort=researchScore&order=desc").then((r) => r.json()),
      ...lcFetches,
    ])
      .then(([chartData, habData, researchData, ...lcResults]) => {
        setChartPlanets((chartData as any).planets);
        setTopPlanets((habData as any).planets);
        setAllPlanets((researchData as any).planets || []);
        const lcMap: Record<string, any> = {};
        for (const result of lcResults) {
          const [slug, data] = result as [string, any];
          if (data) lcMap[slug] = data;
        }
        setLightCurves(lcMap);
        setLoading(false);
      })
      .catch((e) => {
        setError(e.message);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader2 className="h-12 w-12 text-space-accent animate-spin" />
        <p className="text-space-text-dim text-lg">
          Fetching data from NASA Exoplanet Archive...
        </p>
        <p className="text-space-text-dim text-sm">
          First load may take a few seconds
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <p className="text-space-danger text-lg">Failed to load planet data</p>
        <p className="text-space-text-dim text-sm">{error}</p>
      </div>
    );
  }

  const withTemp = chartPlanets.filter((p) => p.temperature);
  const withHab = chartPlanets.filter((p) => p.habScore && p.habScore > 0);

  const typeCounts = chartPlanets.reduce(
    (acc, p) => {
      acc[p.type] = (acc[p.type] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  const topHabScore = topPlanets[0]?.habScore;

  // Intelligence sections
  const mostResearchable = allPlanets
    .filter((p) => p.researchScore !== null && p.researchScore > 0)
    .sort((a, b) => (b.researchScore ?? 0) - (a.researchScore ?? 0))
    .slice(0, 5);

  const stats = [
    {
      label: "Total Planets",
      value: chartPlanets.length.toLocaleString(),
      icon: Globe,
      color: "text-space-accent",
    },
    {
      label: "With Temperature",
      value: withTemp.length.toLocaleString(),
      icon: Thermometer,
      color: "text-space-cyan",
    },
    {
      label: "Habitable Candidates",
      value: withHab.length.toLocaleString(),
      icon: Star,
      color: "text-space-success",
    },
    {
      label: "Top Hab Score",
      value: topHabScore ? String(topHabScore) : "\u2014",
      icon: TrendingUp,
      color: "text-yellow-400",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-space-accent via-space-cyan to-space-success bg-clip-text text-transparent">
          Exoplanet Overview
        </h1>
        <p className="text-space-text-dim mt-2 text-base sm:text-lg">
          Exploring {chartPlanets.length.toLocaleString()} worlds beyond our solar system
        </p>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: i * 0.1 }}
            className="bg-space-surface border border-space-border rounded-xl p-3 sm:p-4"
          >
            <div className="flex items-center gap-2 sm:gap-3">
              <stat.icon className={`h-4 w-4 sm:h-5 sm:w-5 ${stat.color}`} />
              <div>
                <p className="text-xl sm:text-2xl font-bold text-space-text">
                  {stat.value}
                </p>
                <p className="text-[10px] sm:text-xs text-space-text-dim">{stat.label}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
      {/* Planet Type Distribution */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.45 }}
        className="flex flex-wrap gap-2 sm:gap-3"
      >
        {(Object.entries(typeCounts) as [PlanetType, number][])
          .sort((a, b) => b[1] - a[1])
          .map(([type, count]) => (
            <div
              key={type}
              className="flex items-center gap-2 bg-space-surface border border-space-border rounded-lg px-2.5 sm:px-3 py-1 sm:py-1.5 text-xs sm:text-sm"
            >
              <div
                className={`planet-orb planet-${type}`}
                style={{ width: 16, height: 16 }}
              />
              <span className="text-space-text-dim">
                {PLANET_TYPE_LABELS[type as PlanetType]}
              </span>
              <span className="text-space-text font-mono font-semibold">
                {count.toLocaleString()}
              </span>
            </div>
          ))}
      </motion.div>


      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="bg-space-surface border border-space-border rounded-xl p-4"
        >
          <h2 className="text-lg font-semibold text-space-text mb-4">
            Mass vs Radius
          </h2>
          <MassRadiusChart planets={chartPlanets as Planet[]} />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="bg-space-surface border border-space-border rounded-xl p-4"
        >
          <h2 className="text-lg font-semibold text-space-text mb-4">
            Temperature vs Radius
            <span className="text-xs text-space-success ml-2 font-normal">
              Habitable Zone highlighted
            </span>
          </h2>
          <TempRadiusChart planets={chartPlanets as Planet[]} />
        </motion.div>
      </div>

      {/* Discovery Timeline */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
        className="bg-space-surface border border-space-border rounded-xl p-4"
      >
        <h2 className="text-lg font-semibold text-space-text mb-4">
          Discoveries Over Time
        </h2>
        <DiscoveryTimeline planets={chartPlanets as Planet[]} />
      </motion.div>


      {/* Intelligence Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.5 }}
        className="grid grid-cols-1 lg:grid-cols-2 gap-6"
      >
        {/* Top Habitable Candidates */}
        {topPlanets.length > 0 && (
          <div className="bg-space-surface border border-space-border rounded-xl p-4">
            <h2 className="text-base font-semibold text-space-text mb-3 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-400" />
              Top Habitable Candidates
            </h2>
            <div className="space-y-2">
              {topPlanets.slice(0, 5).map((planet, i) => {
                const notable = planet.esi && planet.esi > 0.85
                  ? "Highly Earth-similar"
                  : planet.distance && planet.distance < 20
                  ? `Only ${Math.round((planet.distance ?? 0) * 3.26)} ly away`
                  : planet.starType?.includes("M")
                  ? "M-dwarf host star"
                  : "Habitable zone candidate";
                return (
                  <Link key={planet.id} href={`/planet/${planet.id}`}>
                    <div className="flex items-start gap-3 px-3 py-2.5 rounded-lg hover:bg-space-bg/60 transition-colors group">
                      <span className="text-xs font-mono text-amber-400/60 w-5 pt-0.5">{i + 1}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-space-text group-hover:text-space-cyan transition-colors">{planet.name}</p>
                        <p className="text-xs text-space-text-dim/70 mt-0.5">{notable}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-sm font-bold text-amber-400">{planet.habScore}</div>
                        <div className="text-[10px] text-space-text-dim">hab score</div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
            <Link href="/rankings" className="block text-center text-xs text-space-text-dim hover:text-space-cyan mt-2 transition-colors">
              View full habitability rankings &rarr;
            </Link>
          </div>
        )}

        {/* Most Researchable Planets */}
        {mostResearchable.length > 0 && (
          <div className="bg-space-surface border border-space-border rounded-xl p-4">
            <h2 className="text-base font-semibold text-space-text mb-3 flex items-center gap-2">
              <FlaskConical className="h-4 w-4 text-space-accent" />
              Most Researchable Planets
            </h2>
            <div className="space-y-2">
              {mostResearchable.map((planet, i) => (
                <Link key={planet.id} href={`/planet/${planet.id}`}>
                  <div className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-space-bg/60 transition-colors group">
                    <span className="text-xs font-mono text-space-text-dim w-5">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-space-text truncate group-hover:text-space-cyan transition-colors">{planet.name}</p>
                      <p className="text-xs text-space-text-dim">{planet.discoveryMethod} &middot; {planet.discoveryYear}</p>
                      <p className="text-[11px] text-space-text-dim/70 italic mt-0.5">{getResearchNote(planet)}</p>
                    </div>
                    <div className="text-sm font-mono font-bold text-space-accent">
                      {planet.researchScore}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
            <Link href="/explorer?sort=researchScore" className="block text-center text-xs text-space-text-dim hover:text-space-cyan mt-2 transition-colors">
              View all in Explorer &rarr;
            </Link>
          </div>
        )}
      </motion.div>

      {/* JWST Atmosphere Discoveries */}
      <div>
        <JwstHighlights />
        <div className="text-center mt-4">
          <a href="/explorer?discoveryMethod=Transit" className="text-xs text-space-text-dim hover:text-space-cyan transition-colors">
            View JWST-observed planets in Explorer →
          </a>
        </div>
      </div>

      {/* Telescope Data — TESS + Unconfirmed */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.6 }}
        className="space-y-6"
      >
        <h2 className="text-lg font-semibold text-space-text flex items-center gap-2">
          <Telescope className="h-5 w-5 text-space-accent" />
          Telescope Data
        </h2>

        {/* TESS Light Curves subsection */}
        {Object.keys(lightCurves).length > 0 && (
          <div>
            <h3 className="text-sm font-medium text-space-text-dim mb-3">Real TESS Light Curves</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {Object.entries(AVAILABLE_LIGHTCURVES).slice(0, 8).map(([slug, info]) => {
                const lcData = lightCurves[slug];
                if (!lcData) return null;
                return (
                  <Link key={slug} href={`/planet/${slug}`}>
                    <motion.div
                      whileHover={{ scale: 1.03, y: -4 }}
                      className="bg-space-surface border border-space-border rounded-xl p-3 hover:border-space-accent/40 hover:shadow-[0_0_25px_rgba(99,102,241,0.15)] transition-all duration-300 cursor-pointer"
                    >
                      <p className="text-sm font-medium text-space-text mb-1 truncate">
                        {lcData.planet}
                      </p>
                      <div className="w-full" style={{ height: 150 }}>
                        <LightCurveChart data={lcData} mode="mini" transitDepth={info.transitDepth} />
                      </div>
                      <div className="mt-2 space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span><span className="text-space-text-dim">Depth:</span> <span className="text-space-accent font-mono">{info.transitDepth}</span></span>
                          <span><span className="text-space-text-dim">Period:</span> <span className="text-space-text font-mono">{info.period}d</span></span>
                        </div>
                        <p className="text-[10px] text-space-text-dim leading-relaxed line-clamp-2">
                          {info.description}
                        </p>
                      </div>
                    </motion.div>
                  </Link>
                );
              })}
            </div>
            {Object.keys(AVAILABLE_LIGHTCURVES).length > 8 && (
              <p className="text-center text-xs text-space-text-dim mt-3">
                Showing 8 of {Object.keys(AVAILABLE_LIGHTCURVES).length} light curves.
                Visit any planet detail page to explore all available telescope data.
              </p>
            )}
          </div>
        )}

        {/* Unconfirmed Candidates subsection */}
        <div>
          <h3 className="text-sm font-medium text-space-text-dim mb-3">Unconfirmed Candidates (TOIs)</h3>
          <DiscoveryPreview />
        </div>
      </motion.div>
    </div>
  );
}
