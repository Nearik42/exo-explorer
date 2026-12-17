"use client";

import { useEffect, useState, use } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { Planet } from "@/lib/types";
import { PLANET_TYPE_LABELS } from "@/lib/planet-types";
import { PlanetOrb } from "@/components/planets/PlanetOrb";
import { ProceduralPlanet } from "@/components/planets/ProceduralPlanet";
import { Planet3D } from "@/components/planets/Planet3D";
import {
  ArrowLeft,
  Loader2,
  Thermometer,
  Ruler,
  Weight,
  Calendar,
  Orbit,
  Star,
  Navigation,
  Clock,
  ExternalLink,
  Sparkles,
  Heart,
  GitCompareArrows,
  Search,
  X,
  Telescope,
  Info,
  Satellite,
  FlaskConical,
} from "lucide-react";
import { getStarColor } from "@/lib/star-utils";
import { LightCurveChart } from "@/components/charts/LightCurveChart";
import { AVAILABLE_LIGHTCURVES, getLightCurveInfo } from "@/lib/lightcurve-data";
import { useFavorites } from "@/lib/useFavorites";
import {
  generatePlanetSummary,
  generateFunFacts,
  FIELD_GLOSSARY,
  METHOD_DESCRIPTIONS,
  getStarTypeDescription,
} from "@/lib/descriptions";
import { InfoTooltip } from "@/components/ui/InfoTooltip";
import { AtmosphereSection } from "@/components/atmosphere/AtmosphereSection";
import { getExoLifeWorldId, FEATURED_WORLDS, FEATURED_WORLD_NAMES } from "@/lib/life/planet-mapping";
import { PlanetAlienGallery } from "@/components/life/PlanetAlienGallery";
import { PossibleEnvironments } from "@/components/life/PossibleEnvironments";
import { generateWorldFromPlanet, classifyPlanetType } from "@/lib/life/planet-to-world";
import { getJwstData } from "@/lib/jwst-data";
import {
  formatTempDetail,
  formatRadiusDetail,
  formatMassDetail,
  formatPeriodDetail,
  formatDistanceDetail,
  formatStarTemp,
  formatStarRadius,
  formatRadiusCard,
  formatMassCard,
  formatPeriodCard,
  formatTempCard,
  kelvinToCelsius,
  parsecToLy,
} from "@/lib/format-utils";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function PlanetDetailPage({ params }: PageProps) {
  const { id } = use(params);
  const [planet, setPlanet] = useState<Planet | null>(null);
  const [loading, setLoading] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const { isFavorite, toggleFavorite } = useFavorites();

  // Light curve state
  const [lightCurveData, setLightCurveData] = useState<any>(null);
  const [lightCurveStatus, setLightCurveStatus] = useState<"loading" | "found" | "none">("loading");

  // Comparison state
  const [showCompare, setShowCompare] = useState(false);
  const [compareSearch, setCompareSearch] = useState("");
  const [compareResults, setCompareResults] = useState<Planet[]>([]);
  const [comparePlanet, setComparePlanet] = useState<Planet | null>(null);
  const [compareLoading, setCompareLoading] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 640);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  useEffect(() => {
    fetch(`/api/planet?id=${encodeURIComponent(id)}`)
      .then((r) => r.json())
      .then((data) => {
        setPlanet(data.planet || null);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  // Light curve data fetch
  const lcInfo = planet ? getLightCurveInfo(planet.id) : null;
  useEffect(() => {
    if (!planet) return;
    const info = getLightCurveInfo(planet.id);
    if (!info) {
      setLightCurveStatus("none");
      return;
    }
    fetch(info.file)
      .then((r) => {
        if (!r.ok) throw new Error("not found");
        return r.json();
      })
      .then((d) => {
        setLightCurveData(d);
        setLightCurveStatus("found");
      })
      .catch(() => setLightCurveStatus("none"));
  }, [planet]);

  // Comparison search
  useEffect(() => {
    if (!compareSearch || compareSearch.length < 2) {
      setCompareResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setCompareLoading(true);
      try {
        const res = await fetch(`/api/planets?search=${encodeURIComponent(compareSearch)}&limit=8`);
        const json = await res.json();
        setCompareResults((json.planets || []).filter((p: Planet) => p.id !== id));
      } catch {
        setCompareResults([]);
      } finally {
        setCompareLoading(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [compareSearch, id]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader2 className="h-12 w-12 text-space-accent animate-spin" />
        <p className="text-space-text-dim">Loading planet data...</p>
      </div>
    );
  }

  if (!planet) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <p className="text-space-text text-xl">Planet not found</p>
        <Link
          href="/explorer"
          className="text-space-cyan hover:underline flex items-center gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Explorer
        </Link>
      </div>
    );
  }

  const earthComparison = planet.radius
    ? planet.radius < 0.9
      ? `${(planet.radius * 100).toFixed(0)}% of Earth's size`
      : planet.radius < 1.1
        ? "Similar to Earth"
        : `${planet.radius.toFixed(1)}x Earth's size`
    : null;

  const summary = generatePlanetSummary(planet);
  const funFacts = generateFunFacts(planet);
  const starTypeDesc = getStarTypeDescription(planet.starType);
  const methodDesc = METHOD_DESCRIPTIONS[planet.discoveryMethod] || null;

  const dataRows = [
    {
      icon: Thermometer,
      glossaryKey: "temperature",
      label: FIELD_GLOSSARY.temperature.label,
      value: formatTempDetail(planet.temperature),
    },
    {
      icon: Ruler,
      glossaryKey: "radius",
      label: FIELD_GLOSSARY.radius.label,
      value: formatRadiusDetail(planet.radius),
      sub: earthComparison,
    },
    {
      icon: Weight,
      glossaryKey: "mass",
      label: FIELD_GLOSSARY.mass.label,
      value: formatMassDetail(planet.mass),
    },
    {
      icon: Clock,
      glossaryKey: "period",
      label: FIELD_GLOSSARY.period.label,
      value: formatPeriodDetail(planet.period),
    },
    {
      icon: Orbit,
      glossaryKey: "semiMajorAxis",
      label: FIELD_GLOSSARY.semiMajorAxis.label,
      value: planet.semiMajorAxis
        ? `${planet.semiMajorAxis.toFixed(4)} AU`
        : "Unknown",
    },
    {
      icon: Navigation,
      glossaryKey: "distance",
      label: FIELD_GLOSSARY.distance.label,
      value: formatDistanceDetail(planet.distance),
    },
    {
      icon: Calendar,
      glossaryKey: "discoveryMethod",
      label: FIELD_GLOSSARY.discoveryMethod.label,
      value: `${planet.discoveryYear} via ${planet.discoveryMethod}`,
      detail: methodDesc,
    },
    {
      icon: Star,
      glossaryKey: "starType",
      label: FIELD_GLOSSARY.starType.label,
      value: planet.starType || "Unknown",
      detail: starTypeDesc,
    },
  ];

  const starRows = [
    {
      label: FIELD_GLOSSARY.starTemp.label,
      glossaryKey: "starTemp",
      value: formatStarTemp(planet.starTemp),
    },
    {
      label: "Stellar Radius",
      value: planet.starRadius
        ? `${formatStarRadius(planet.starRadius)}`
        : "Unknown",
    },
  ];

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Back */}
      <Link
        href="/explorer"
        className="inline-flex items-center gap-2 text-sm text-space-text-dim hover:text-space-cyan transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Explorer
      </Link>

      {/* Hero Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="bg-space-surface border border-space-border rounded-2xl p-5 sm:p-8 flex flex-col md:flex-row items-center gap-6 sm:gap-8"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.6, type: "spring", bounce: 0.4 }}
          className="shrink-0 mx-auto md:mx-0"
        >
          <Planet3D
            name={planet.name}
            type={planet.type}
            temperature={planet.temperature}
            size={isMobile ? 250 : 350}
            animate={true}
            showStars={false}
          />
        </motion.div>

        <div className="flex-1 text-center md:text-left">
          <div className="flex items-center gap-3 justify-center md:justify-start">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-space-text">
              {planet.name}
            </h1>
            <button
              onClick={() => toggleFavorite(planet.id)}
              className={`p-2 rounded-full transition-all ${
                isFavorite(planet.id)
                  ? "text-red-400 hover:text-red-300 bg-red-400/10"
                  : "text-space-text-dim hover:text-red-400 hover:bg-red-400/10"
              }`}
              title={isFavorite(planet.id) ? "Remove from favorites" : "Add to favorites"}
            >
              <Heart className={`h-5 w-5 ${isFavorite(planet.id) ? "fill-current" : ""}`} />
            </button>
          </div>
          <p className="text-space-text-dim mt-1 text-lg">
            {PLANET_TYPE_LABELS[planet.type]}
          </p>

          {((planet.habScore !== null && planet.habScore > 0) || planet.esi !== null) && (
            <div className="mt-4 flex flex-wrap gap-3">
              {planet.habScore !== null && planet.habScore > 0 && (
                <div className="inline-flex items-center gap-3 bg-space-bg border border-space-border rounded-xl px-5 py-3">
                  <div>
                    <p className="text-xs text-space-text-dim">
                      Hab Score (Custom)
                    </p>
                    <p className="text-3xl font-bold text-space-success font-mono">
                      {planet.habScore}
                      <span className="text-sm text-space-text-dim font-normal">
                        /100
                      </span>
                    </p>
                    <p className="text-[10px] text-space-text-dim mt-1 max-w-[180px]">
                      Custom score based on temperature, size, mass, and orbital position
                    </p>
                  </div>
                  <div className="w-16 h-16 relative">
                    <svg
                      className="w-16 h-16 -rotate-90"
                      viewBox="0 0 36 36"
                    >
                      <path
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        fill="none"
                        stroke="#1e293b"
                        strokeWidth="3"
                      />
                      <path
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        fill="none"
                        stroke="#22c55e"
                        strokeWidth="3"
                        strokeDasharray={`${planet.habScore}, 100`}
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>
                </div>
              )}
              {planet.esi !== null && (
                <div className="inline-flex items-center gap-3 bg-space-bg border border-space-border rounded-xl px-5 py-3">
                  <div>
                    <p className="text-xs text-space-text-dim">
                      ESI (Scientific)
                    </p>
                    <p className="text-3xl font-bold font-mono" style={{ color: planet.esi >= 0.8 ? "#22c55e" : planet.esi >= 0.6 ? "#facc15" : "#94a3b8" }}>
                      {planet.esi.toFixed(2)}
                      <span className="text-sm text-space-text-dim font-normal">
                        /1.0
                      </span>
                    </p>
                    <p className="text-[10px] text-space-text-dim mt-1 max-w-[180px]">
                      Earth Similarity Index &mdash; scientific metric. Values &gt;0.8 indicate strong Earth-likeness.
                    </p>
                  </div>
                  <div className="w-16 h-16 relative">
                    <svg
                      className="w-16 h-16 -rotate-90"
                      viewBox="0 0 36 36"
                    >
                      <path
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        fill="none"
                        stroke="#1e293b"
                        strokeWidth="3"
                      />
                      <path
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        fill="none"
                        stroke="#6366f1"
                        strokeWidth="3"
                        strokeDasharray={`${planet.esi * 100}, 100`}
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Earth Size Comparison */}
          {planet.radius && (
            <div className="mt-5 bg-space-bg/60 border border-space-border rounded-xl px-5 py-4 overflow-hidden">
              <p className="text-xs text-space-text-dim mb-3 uppercase tracking-wider">
                Size Comparison
              </p>
              <div className="flex items-end gap-4 sm:gap-6 justify-center md:justify-start">
                <div className="flex flex-col items-center gap-1.5">
                  <ProceduralPlanet
                    name="Earth"
                    type="earth-like"
                    temperature={255}
                    displaySize={isMobile ? 40 : 60}
                    animate={false}
                  />
                  <span className="text-xs text-space-text-dim">Earth</span>
                  <span className="text-[10px] text-space-text-dim/60">1.0× Earth</span>
                </div>
                <div className="flex flex-col items-center gap-1.5">
                  {(() => {
                    const maxCompareSize = isMobile ? 180 : 300;
                    const scaledSize = Math.max(12, Math.min(maxCompareSize, planet.radius * 60));
                    const notToScale = planet.radius > 15;
                    return (
                      <>
                        <ProceduralPlanet
                          name={planet.name}
                          type={planet.type}
                          temperature={planet.temperature}
                          displaySize={scaledSize}
                          animate={false}
                        />
                        <span className="text-xs text-space-text-dim">{planet.name}</span>
                        <span className="text-[10px] text-space-text-dim/60">
                          {formatRadiusCard(planet.radius)}
                        </span>
                        {notToScale && (
                          <span className="text-[10px] text-space-text-dim/50 italic">
                            Not to full scale
                          </span>
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>
              <p className="text-xs text-space-cyan mt-3">
                {planet.radius < 0.9
                  ? `This planet is ${(planet.radius * 100).toFixed(0)}% the size of Earth`
                  : planet.radius < 1.1
                    ? "This planet is roughly the same size as Earth!"
                    : `This planet is ${planet.radius.toFixed(1)}x the size of Earth`}
              </p>
            </div>
          )}
        </div>
      </motion.div>

      {/* Summary */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.15 }}
        className="bg-space-surface border border-space-border rounded-xl p-5 sm:p-6"
      >
        <p className="text-sm sm:text-base text-space-text leading-relaxed">
          {summary}
        </p>
        {funFacts.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-4">
            {funFacts.map((fact, i) => (
              <div
                key={i}
                className="inline-flex items-start gap-2 text-xs text-space-text-dim bg-space-bg/60 border border-space-border/50 rounded-lg px-3 py-2"
              >
                <Sparkles className="h-3.5 w-3.5 text-space-accent shrink-0 mt-0.5" />
                <span>{fact}</span>
              </div>
            ))}
          </div>
        )}
      </motion.div>

      {/* Planet Data */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="bg-space-surface border border-space-border rounded-xl overflow-hidden"
      >
        <h2 className="text-lg font-semibold text-space-text px-6 py-4 border-b border-space-border">
          Planet Properties
        </h2>
        {dataRows.map((row, i) => (
          <div
            key={row.glossaryKey}
            className={`flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-4 px-4 sm:px-6 py-3 ${
              i < dataRows.length - 1 ? "border-b border-space-border/50" : ""
            }`}
          >
            <div className="flex items-center gap-2 sm:gap-4">
              <row.icon className="h-4 w-4 text-space-accent shrink-0" />
              <span className="text-xs sm:text-sm text-space-text-dim sm:w-40 shrink-0 flex items-center gap-1.5">
                {row.label}
                <InfoTooltip
                  text={FIELD_GLOSSARY[row.glossaryKey].description}
                />
              </span>
            </div>
            <div className="pl-6 sm:pl-0">
              <span className="text-sm text-space-text">{row.value}</span>
              {row.sub && (
                <span className="text-xs text-space-cyan ml-2">
                  ({row.sub})
                </span>
              )}
              {"detail" in row && row.detail && (
                <p className="text-xs text-space-text-dim mt-1">
                  {row.detail}
                </p>
              )}
            </div>
          </div>
        ))}
      </motion.div>

      {/* Host Star — Enhanced with link to star page */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="bg-space-surface border border-space-border rounded-xl overflow-hidden"
      >
        <h2 className="text-lg font-semibold text-space-text px-6 py-4 border-b border-space-border flex items-center gap-2">
          <Star className="h-5 w-5 text-yellow-400" />
          Host Star
        </h2>
        <div className="p-4 sm:p-6">
          <Link href={`/star/${encodeURIComponent(planet.hostname)}`}>
            <div className="flex items-center gap-4 bg-space-bg/60 border border-space-border/50 rounded-xl p-4 hover:border-yellow-400/30 hover:shadow-[0_0_15px_rgba(250,204,21,0.1)] transition-all group">
              <div
                className="rounded-full shrink-0"
                style={{
                  width: 48,
                  height: 48,
                  background: `radial-gradient(circle at 35% 35%, #ffffff, ${getStarColor(planet.starTemp)} 60%)`,
                  boxShadow: `0 0 12px ${getStarColor(planet.starTemp)}60`,
                }}
              />
              <div className="flex-1 min-w-0">
                <p className="text-base font-semibold text-space-text group-hover:text-yellow-400 transition-colors">
                  {planet.hostname}
                </p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs mt-1">
                  {planet.starTemp && <span><span className="text-space-text-dim">Temp:</span> <span className="text-space-text">{formatStarTemp(planet.starTemp)}</span></span>}
                  {planet.starRadius && <span><span className="text-space-text-dim">Radius:</span> <span className="text-space-text">{formatStarRadius(planet.starRadius)}</span></span>}
                  {planet.distance && <span><span className="text-space-text-dim">Distance:</span> <span className="text-space-text">{formatDistanceDetail(planet.distance)}</span></span>}
                  {planet.starType && <span><span className="text-space-text-dim">Type:</span> <span className="text-space-text">{planet.starType}</span></span>}
                </div>
              </div>
              <ExternalLink className="h-4 w-4 text-space-text-dim group-hover:text-yellow-400 transition-colors shrink-0" />
            </div>
          </Link>
        </div>
      </motion.div>

      {/* Multi-Telescope Discovery Data */}
      {(planet.discFacility || planet.discTelescope) && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.32 }}
          className="bg-space-surface border border-space-border rounded-xl overflow-hidden"
        >
          <h2 className="text-lg font-semibold text-space-text px-6 py-4 border-b border-space-border flex items-center gap-2">
            <Satellite className="h-5 w-5 text-space-accent" />
            Discovery & Observation
          </h2>
          <div className="p-4 sm:p-6 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {planet.discFacility && (
                <div className="bg-space-bg/60 border border-space-border/50 rounded-lg p-3">
                  <p className="text-xs text-space-text-dim">Discovery Facility</p>
                  <p className="text-sm text-space-text mt-0.5 font-medium">{planet.discFacility}</p>
                </div>
              )}
              {planet.discTelescope && (
                <div className="bg-space-bg/60 border border-space-border/50 rounded-lg p-3">
                  <p className="text-xs text-space-text-dim">Discovery Telescope</p>
                  <p className="text-sm text-space-text mt-0.5 font-medium">{planet.discTelescope}</p>
                </div>
              )}
              <div className="bg-space-bg/60 border border-space-border/50 rounded-lg p-3">
                <p className="text-xs text-space-text-dim">Discovery Method</p>
                <p className="text-sm text-space-text mt-0.5 font-medium">{planet.discoveryMethod}</p>
              </div>
              <div className="bg-space-bg/60 border border-space-border/50 rounded-lg p-3">
                <p className="text-xs text-space-text-dim">Discovery Year</p>
                <p className="text-sm text-space-text mt-0.5 font-medium">{planet.discoveryYear}</p>
              </div>
            </div>
            {/* Known telescope archives */}
            <TelescopeLinks facility={planet.discFacility} planetName={planet.name} />
          </div>
        </motion.div>
      )}

      {/* Research Priority Score */}
      {planet.researchScore !== null && planet.researchScore > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.33 }}
          className="bg-space-surface border border-space-border rounded-xl p-5 sm:p-6"
        >
          <div className="flex items-center gap-3 mb-3">
            <FlaskConical className="h-5 w-5 text-space-accent" />
            <h2 className="text-lg font-semibold text-space-text">Research Priority Score</h2>
          </div>
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 relative">
              <svg className="w-20 h-20 -rotate-90" viewBox="0 0 36 36">
                <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#1e293b" strokeWidth="3" />
                <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#6366f1" strokeWidth="3" strokeDasharray={`${planet.researchScore}, 100`} strokeLinecap="round" />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-xl font-bold font-mono text-space-accent">{planet.researchScore}</span>
              </div>
            </div>
            <div className="flex-1">
              <p className="text-sm text-space-text-dim leading-relaxed">
                Composite score based on transit depth, host star brightness, Earth similarity, distance accessibility, and available telescope data.
                {planet.researchScore >= 70 ? " This planet is a high-priority research target." : planet.researchScore >= 40 ? " This planet has moderate research potential." : " Limited data availability reduces research priority."}
              </p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Telescope Data */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.35 }}
        className="bg-space-surface border border-space-border rounded-xl overflow-hidden"
      >
        <h2 className="text-lg font-semibold text-space-text px-6 py-4 border-b border-space-border flex items-center gap-2">
          <Telescope className="h-5 w-5 text-space-accent" />
          Telescope Data
        </h2>
        <div className="p-4 sm:p-6">
          {lightCurveStatus === "loading" && (
            <div className="flex items-center gap-2 text-space-text-dim text-sm">
              <Loader2 className="h-4 w-4 animate-spin" />
              Checking for observation data...
            </div>
          )}
          {lightCurveStatus === "found" && lightCurveData && lcInfo && (
            <div className="space-y-4">
              <p className="text-sm text-space-text-dim leading-relaxed">
                This light curve shows real observations from NASA&apos;s TESS telescope.
                Each dip in brightness indicates the planet transiting (passing in front of) its host star.
              </p>
              <LightCurveChart data={lightCurveData} transitDepth={lcInfo.transitDepth} />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
                <div className="bg-space-bg/60 border border-space-border/50 rounded-lg p-3">
                  <div className="flex items-center gap-1.5 mb-1">
                    <Info className="h-3 w-3 text-space-accent" />
                    <p className="text-xs font-medium text-space-text">What is a Light Curve?</p>
                  </div>
                  <p className="text-xs text-space-text-dim leading-relaxed">
                    A light curve measures the brightness of a star over time.
                    When a planet passes in front of the star, it blocks a tiny fraction of starlight, creating a measurable dip.
                  </p>
                </div>
                <div className="bg-space-bg/60 border border-space-border/50 rounded-lg p-3">
                  <div className="flex items-center gap-1.5 mb-1">
                    <Info className="h-3 w-3 text-space-cyan" />
                    <p className="text-xs font-medium text-space-text">Transit Depth</p>
                  </div>
                  <p className="text-xs text-space-text-dim leading-relaxed">
                    The depth of the dip tells us the planet&apos;s size relative to its star.
                    A deeper dip means a larger planet. This planet blocks about {lcInfo.transitDepth} of its star&apos;s light.
                  </p>
                </div>
                <div className="bg-space-bg/60 border border-space-border/50 rounded-lg p-3">
                  <div className="flex items-center gap-1.5 mb-1">
                    <Info className="h-3 w-3 text-space-success" />
                    <p className="text-xs font-medium text-space-text">Orbital Period</p>
                  </div>
                  <p className="text-xs text-space-text-dim leading-relaxed">
                    The time between dips reveals the planet&apos;s orbital period &mdash;
                    how long it takes to complete one orbit. This planet orbits every {lightCurveData.period_days.toFixed(2)} days.
                  </p>
                </div>
              </div>
            </div>
          )}
          {lightCurveStatus === "none" && (
            <div className="space-y-3">
              <p className="text-sm text-space-text-dim">
                No TESS light curve available for this planet. Light curves are currently available for:
              </p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(AVAILABLE_LIGHTCURVES).map(([slug, info]) => (
                  <Link
                    key={slug}
                    href={`/planet/${slug}`}
                    className="inline-flex items-center gap-1.5 text-xs bg-space-bg/60 border border-space-border/50 rounded-lg px-3 py-1.5 text-space-text-dim hover:text-space-cyan hover:border-space-accent/30 transition-colors"
                  >
                    <Telescope className="h-3 w-3" />
                    {slug.replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase())}
                    <span className="text-space-text-dim/60">({info.transitDepth})</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </motion.div>

      {/* JWST Atmosphere Analysis */}
      <AtmosphereSection planetId={planet.id} planetRadius={planet.radius} />

      {/* Possible Environments */}
      <PossibleEnvironments worldId={planet.id} planetName={planet.name} />

      {/* Alien Gallery */}
      <AlienGallerySection planet={planet} />

      {/* ExoLife — Alien Designer CTA */}
      <ExoLifeCTA planet={planet} />

      {/* Compare Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
        className="bg-space-surface border border-space-border rounded-xl p-5 sm:p-6"
      >
        {!showCompare && !comparePlanet ? (
          <button
            onClick={() => setShowCompare(true)}
            className="flex items-center gap-2 text-sm text-space-text-dim hover:text-space-cyan transition-colors mx-auto"
          >
            <GitCompareArrows className="h-4 w-4" />
            Compare with another planet...
          </button>
        ) : !comparePlanet ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-space-text">Select a planet to compare</h3>
              <button
                onClick={() => { setShowCompare(false); setCompareSearch(""); setCompareResults([]); }}
                className="text-space-text-dim hover:text-space-text"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-space-text-dim" />
              <input
                type="text"
                autoFocus
                placeholder="Search planet name..."
                value={compareSearch}
                onChange={(e) => setCompareSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-space-bg border border-space-border rounded-lg text-sm text-space-text placeholder:text-space-text-dim/50 focus:outline-none focus:border-space-accent/50"
              />
            </div>
            {compareLoading && (
              <div className="flex justify-center py-2">
                <Loader2 className="h-4 w-4 animate-spin text-space-text-dim" />
              </div>
            )}
            {compareResults.length > 0 && (
              <div className="max-h-60 overflow-y-auto space-y-1">
                {compareResults.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      setComparePlanet(p);
                      setShowCompare(false);
                      setCompareSearch("");
                      setCompareResults([]);
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left hover:bg-space-surface-light/50 transition-colors"
                  >
                    <PlanetOrb type={p.type} temperature={p.temperature} radius={p.radius} period={p.period} semiMajorAxis={p.semiMajorAxis} context="list" />
                    <div className="min-w-0">
                      <p className="text-sm text-space-text truncate">{p.name}</p>
                      <p className="text-xs text-space-text-dim">{PLANET_TYPE_LABELS[p.type]}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
            {compareSearch.length >= 2 && !compareLoading && compareResults.length === 0 && (
              <p className="text-xs text-space-text-dim text-center py-2">No planets found</p>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-space-text">Planet Comparison</h3>
              <button
                onClick={() => setComparePlanet(null)}
                className="text-xs text-space-text-dim hover:text-space-cyan transition-colors flex items-center gap-1"
              >
                <X className="h-3 w-3" />
                Clear comparison
              </button>
            </div>
            {/* Side-by-side header */}
            <div className="grid grid-cols-[1fr_auto_1fr] gap-4 items-center">
              <div className="flex flex-col items-center gap-2">
                <ProceduralPlanet name={planet.name} type={planet.type} temperature={planet.temperature} radius={planet.radius} displaySize={isMobile ? 80 : 120} animate={false} />
                <p className="text-sm font-medium text-space-text text-center">{planet.name}</p>
                <p className="text-xs text-space-text-dim">{PLANET_TYPE_LABELS[planet.type]}</p>
              </div>
              <div className="text-space-text-dim text-lg font-bold">vs</div>
              <div className="flex flex-col items-center gap-2">
                <ProceduralPlanet name={comparePlanet.name} type={comparePlanet.type} temperature={comparePlanet.temperature} radius={comparePlanet.radius} displaySize={isMobile ? 80 : 120} animate={false} />
                <p className="text-sm font-medium text-space-text text-center">{comparePlanet.name}</p>
                <p className="text-xs text-space-text-dim">{PLANET_TYPE_LABELS[comparePlanet.type]}</p>
              </div>
            </div>
            {/* Comparison rows */}
            <div className="space-y-1">
              {([
                { label: "Hab Score", key: "habScore" as const, unit: "/100", higherBetter: true },
                { label: "ESI", key: "esi" as const, unit: "", higherBetter: true },
                { label: "Temperature", key: "temperature" as const, unit: "", closerTo: 255 },
                { label: "Radius", key: "radius" as const, unit: "", closerTo: 1 },
                { label: "Mass", key: "mass" as const, unit: "", closerTo: 1 },
                { label: "Period", key: "period" as const, unit: "" },
                { label: "Distance", key: "distance" as const, unit: "", lowerBetter: true },
              ] as const).map((row) => {
                const a = planet[row.key];
                const b = comparePlanet[row.key];
                let aColor = "text-space-text";
                let bColor = "text-space-text";

                if (a != null && b != null) {
                  if ("closerTo" in row && row.closerTo != null) {
                    const aDiff = Math.abs((a as number) - row.closerTo);
                    const bDiff = Math.abs((b as number) - row.closerTo);
                    aColor = aDiff < bDiff ? "text-green-400" : aDiff > bDiff ? "text-red-400" : "text-space-text";
                    bColor = bDiff < aDiff ? "text-green-400" : bDiff > aDiff ? "text-red-400" : "text-space-text";
                  } else if ("higherBetter" in row) {
                    aColor = a > b ? "text-green-400" : a < b ? "text-red-400" : "text-space-text";
                    bColor = b > a ? "text-green-400" : b < a ? "text-red-400" : "text-space-text";
                  } else if ("lowerBetter" in row) {
                    aColor = a < b ? "text-green-400" : a > b ? "text-red-400" : "text-space-text";
                    bColor = b < a ? "text-green-400" : b > a ? "text-red-400" : "text-space-text";
                  }
                }

                const fmt = (v: number | null): string => {
                  if (v == null) return "\u2014";
                  if (row.key === "esi") return v.toFixed(2);
                  if (row.key === "temperature") return formatTempCard(v);
                  if (row.key === "radius") return formatRadiusCard(v);
                  if (row.key === "mass") return formatMassCard(v);
                  if (row.key === "period") return formatPeriodCard(v);
                  if (row.key === "distance") return formatDistanceDetail(v);
                  return String(v);
                };

                return (
                  <div key={row.key} className="grid grid-cols-[1fr_auto_1fr] gap-4 items-center py-2 border-b border-space-border/30 last:border-0">
                    <p className={`text-sm font-mono text-right ${aColor}`}>{fmt(a as number | null)}{a != null ? row.unit : ""}</p>
                    <p className="text-xs text-space-text-dim text-center w-24 sm:w-32">{row.label}</p>
                    <p className={`text-sm font-mono ${bColor}`}>{fmt(b as number | null)}{b != null ? row.unit : ""}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </motion.div>

      {/* NASA Link */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.45 }}
        className="flex justify-center"
      >
        <a
          href={`https://exoplanetarchive.ipac.caltech.edu/overview/${encodeURIComponent(planet.name)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 bg-space-surface border border-space-border rounded-lg text-sm text-space-text-dim hover:text-space-cyan hover:border-space-accent/30 transition-all"
        >
          <ExternalLink className="h-4 w-4" />
          View on NASA Exoplanet Archive
        </a>
      </motion.div>
    </div>
  );
}

function ExoLifeCTA({ planet }: { planet: Planet }) {
  const featuredWorldId = getExoLifeWorldId(planet.name);
  const dynamicWorld = !featuredWorldId ? generateWorldFromPlanet(planet) : null;
  const worldType = !featuredWorldId ? classifyPlanetType(planet) : null;

  // Featured world — glowing CTA to curated ExoLife world
  if (featuredWorldId) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.38 }}
      >
        <Link href={`/life/design-your-alien?world=${featuredWorldId}`}>
          <div className="relative bg-space-surface border border-emerald-500/30 rounded-xl p-5 sm:p-6 overflow-hidden group hover:border-emerald-400/50 transition-all cursor-pointer">
            {/* Glow effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/5 via-cyan-500/5 to-emerald-500/5 group-hover:from-emerald-500/10 group-hover:via-cyan-500/10 group-hover:to-emerald-500/10 transition-all" />
            <div className="relative flex items-start gap-4">
              <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center text-2xl">
                🧬
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="text-base font-semibold text-space-text">
                    What could live on {planet.name}?
                  </h3>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-medium">
                    ⭐ Featured World
                  </span>
                </div>
                <p className="text-sm text-space-text-dim leading-relaxed">
                  Design alien life forms adapted to this world&apos;s unique conditions — enhanced data from scientific studies.
                </p>
                <span className="inline-flex items-center gap-1.5 mt-3 text-sm font-medium text-emerald-400 group-hover:text-emerald-300 transition-colors">
                  Open Alien Designer →
                </span>
              </div>
            </div>
          </div>
        </Link>
      </motion.div>
    );
  }

  // Dynamic world — auto-generated from telescope data
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.38 }}
    >
      <Link href={`/life/design-your-alien?planet=${encodeURIComponent(planet.name)}`}>
        <div className="relative bg-space-surface border border-space-accent/20 rounded-xl p-5 sm:p-6 overflow-hidden group hover:border-space-accent/40 transition-all cursor-pointer">
          <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/5 via-purple-500/5 to-indigo-500/5 group-hover:from-indigo-500/10 group-hover:via-purple-500/10 group-hover:to-indigo-500/10 transition-all" />
          <div className="relative flex items-start gap-4">
            <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-space-accent/10 flex items-center justify-center text-2xl">
              🧬
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="text-base font-semibold text-space-text">
                  What could live on {planet.name}?
                </h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-space-accent/10 text-space-accent font-medium">
                  🔬 Auto-generated
                </span>
              </div>
              <p className="text-sm text-space-text-dim leading-relaxed">
                Design alien life for this {worldType} — world profile auto-generated from telescope data.
              </p>
              {dynamicWorld && (
                <div className="flex flex-wrap gap-2 mt-2">
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-space-bg border border-space-border/50 text-space-text-dim">
                    Habitability: {dynamicWorld.habitabilityScore}%
                  </span>
                  {dynamicWorld.energySources.slice(0, 2).map(src => (
                    <span key={src} className="text-[10px] px-2 py-0.5 rounded-full bg-amber-900/20 text-amber-400/80">
                      {src}
                    </span>
                  ))}
                </div>
              )}
              <span className="inline-flex items-center gap-1.5 mt-3 text-sm font-medium text-space-accent group-hover:text-space-cyan transition-colors">
                Open Alien Designer →
              </span>
            </div>
          </div>
        </div>
      </Link>

      {/* Featured worlds hint */}
      <div className="mt-3 bg-space-surface/50 border border-space-border/30 rounded-lg px-4 py-3">
        <p className="text-xs text-space-text-dim mb-2">
          ⭐ Enhanced worlds with curated scientific data:
        </p>
        <div className="flex flex-wrap gap-1.5">
          {FEATURED_WORLDS.map(wId => (
            <Link
              key={wId}
              href={`/life/design-your-alien?world=${wId}`}
              className="text-[10px] px-2 py-1 rounded-lg bg-space-bg/60 border border-space-border/50 text-space-text-dim hover:text-emerald-400 hover:border-emerald-500/30 transition-colors"
            >
              {FEATURED_WORLD_NAMES[wId]}
            </Link>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

function AlienGallerySection({ planet }: { planet: Planet }) {
  const featuredWorldId = getExoLifeWorldId(planet.name);
  const designUrl = featuredWorldId
    ? `/life/design-your-alien?world=${featuredWorldId}`
    : `/life/design-your-alien?planet=${encodeURIComponent(planet.name)}`;
  const jwst = getJwstData(planet.id);
  const jwstMolecules = jwst
    ? Object.entries(jwst.molecules)
        .filter(([, value]) => value.detected)
        .map(([key]) => key)
    : [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.42 }}
    >
      <PlanetAlienGallery
        planetName={planet.name}
        worldId={featuredWorldId}
        designUrl={designUrl}
        jwstMolecules={jwstMolecules}
      />
    </motion.div>
  );
}

function TelescopeLinks({ facility, planetName }: { facility: string | null; planetName: string }) {
  const telescopes: { name: string; match: string[]; url: string; description: string }[] = [
    {
      name: "TESS (NASA)",
      match: ["tess", "transiting exoplanet survey"],
      url: `https://mast.stsci.edu/portal/Mashup/Clients/Mast/Portal.html?searchQuery=${encodeURIComponent(planetName)}`,
      description: "Transiting Exoplanet Survey Satellite — all-sky transit survey",
    },
    {
      name: "Kepler/K2 (NASA)",
      match: ["kepler", "k2"],
      url: `https://exoplanetarchive.ipac.caltech.edu/cgi-bin/TblView/nph-tblView?app=ExoTbls&config=keplerstellar`,
      description: "Kepler space telescope — deep field transit photometry",
    },
    {
      name: "JWST (NASA/ESA)",
      match: ["jwst", "james webb"],
      url: `https://mast.stsci.edu/search/ui/#/jwst?radius=3&target=${encodeURIComponent(planetName)}`,
      description: "James Webb Space Telescope — infrared spectroscopy",
    },
    {
      name: "Spitzer (NASA)",
      match: ["spitzer"],
      url: `https://sha.ipac.caltech.edu/applications/Spitzer/SHA/`,
      description: "Spitzer Space Telescope — infrared photometry",
    },
  ];

  const facilityLower = (facility || "").toLowerCase();
  const matched = telescopes.filter((t) => t.match.some((m) => facilityLower.includes(m)));

  if (matched.length === 0 && !facility) return null;

  return (
    <div className="space-y-2 mt-2">
      <p className="text-xs text-space-text-dim uppercase tracking-wider">Archive Links</p>
      <div className="flex flex-wrap gap-2">
        {matched.map((t) => (
          <a
            key={t.name}
            href={t.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs bg-space-bg/60 border border-space-border/50 rounded-lg px-3 py-2 text-space-text-dim hover:text-space-cyan hover:border-space-accent/30 transition-colors"
          >
            <Telescope className="h-3 w-3" />
            {t.name}
            <ExternalLink className="h-2.5 w-2.5" />
          </a>
        ))}
        <a
          href={`https://exoplanetarchive.ipac.caltech.edu/overview/${encodeURIComponent(planetName)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs bg-space-bg/60 border border-space-border/50 rounded-lg px-3 py-2 text-space-text-dim hover:text-space-cyan hover:border-space-accent/30 transition-colors"
        >
          <Telescope className="h-3 w-3" />
          NASA Exoplanet Archive
          <ExternalLink className="h-2.5 w-2.5" />
        </a>
      </div>
    </div>
  );
}
