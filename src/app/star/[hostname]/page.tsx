"use client";

import { useEffect, useState, useRef, use } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { Planet, StarData, GaiaData } from "@/lib/types";
import { PlanetOrb } from "@/components/planets/PlanetOrb";
import {
  getStarColor,
  getStarGradient,
  getStarDisplaySize,
  calculateLuminosity,
  getStarEarthComparisons,
  getSpectralDescription,
  getHRPosition,
  getMainSequenceLine,
} from "@/lib/star-utils";
import {
  ArrowLeft,
  Loader2,
  Thermometer,
  Ruler,
  Weight,
  Navigation,
  Star,
  Clock,
  ExternalLink,
  Orbit,
  Sun,
  Database,
} from "lucide-react";
import { PLANET_TYPE_LABELS } from "@/lib/planet-types";
import {
  formatStarTemp,
  formatStarRadius,
  formatStarMass,
  formatLuminosity,
  formatDistanceDetail,
  formatRadiusCard,
  formatPeriodCard,
} from "@/lib/format-utils";

interface PageProps {
  params: Promise<{ hostname: string }>;
}

export default function StarProfilePage({ params }: PageProps) {
  const { hostname } = use(params);
  const decodedHostname = decodeURIComponent(hostname);

  const [starData, setStarData] = useState<StarData | null>(null);
  const [planets, setPlanets] = useState<Planet[]>([]);
  const [gaiaData, setGaiaData] = useState<GaiaData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch(`/api/star?hostname=${encodeURIComponent(decodedHostname)}`)
      .then((r) => {
        if (!r.ok) throw new Error("Not found");
        return r.json();
      })
      .then((data) => {
        setStarData(data.star);
        setPlanets(data.planets || []);
        setGaiaData(data.gaia);
        setLoading(false);
      })
      .catch(() => {
        setError(true);
        setLoading(false);
      });
  }, [decodedHostname]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader2 className="h-12 w-12 text-yellow-400 animate-spin" />
        <p className="text-space-text-dim">Loading star data...</p>
      </div>
    );
  }

  if (error || (!starData && planets.length === 0)) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <p className="text-space-text text-xl">Star not found</p>
        <Link href="/explorer" className="text-space-cyan hover:underline flex items-center gap-2">
          <ArrowLeft className="h-4 w-4" /> Back to Explorer
        </Link>
      </div>
    );
  }

  const temp = starData?.temperature || planets[0]?.starTemp;
  const radius = starData?.radius || planets[0]?.starRadius;
  const mass = starData?.mass || planets[0]?.starMass;
  const luminosity = calculateLuminosity(temp || null, radius || null);
  const comparisons = getStarEarthComparisons({
    temperature: temp || null,
    radius: radius || null,
    mass: mass || null,
    distance: starData?.distance || planets[0]?.distance || null,
    age: starData?.age || null,
  });

  const distanceLy = starData?.distance ? starData.distance * 3.26156 : planets[0]?.distance ? planets[0].distance * 3.26156 : null;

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

      {/* Hero: Star Visualization + Key Stats */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="bg-space-surface border border-space-border rounded-2xl p-5 sm:p-8"
      >
        <div className="flex flex-col md:flex-row items-center gap-6 sm:gap-8">
          {/* Star Visualization */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.6, type: "spring", bounce: 0.3 }}
            className="shrink-0 relative"
          >
            <div
              className="rounded-full relative"
              style={{
                width: getStarDisplaySize(radius, 160),
                height: getStarDisplaySize(radius, 160),
                background: getStarGradient(temp || null),
                boxShadow: `0 0 ${getStarDisplaySize(radius, 40)}px ${getStarColor(temp || null)}80, 0 0 ${getStarDisplaySize(radius, 80)}px ${getStarColor(temp || null)}40`,
              }}
            />
            {/* Sun comparison circle */}
            {radius && radius !== 1.0 && (
              <div
                className="absolute border border-yellow-400/40 rounded-full pointer-events-none"
                style={{
                  width: getStarDisplaySize(1.0, 160),
                  height: getStarDisplaySize(1.0, 160),
                  left: "50%",
                  top: "50%",
                  transform: "translate(-50%, -50%)",
                }}
                title="Sun size for comparison"
              />
            )}
          </motion.div>

          <div className="flex-1 text-center md:text-left">
            <div className="flex items-center gap-3 justify-center md:justify-start">
              <Star className="h-6 w-6 text-yellow-400" />
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-space-text">
                {decodedHostname}
              </h1>
            </div>
            {starData?.spectralType && (
              <p className="text-space-text-dim mt-1 text-lg">
                {getSpectralDescription(starData.spectralType)}
              </p>
            )}

            {/* Earth Comparisons */}
            {comparisons.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-4">
                {comparisons.map((c, i) => (
                  <div
                    key={i}
                    className="inline-flex items-center gap-2 text-xs bg-space-bg/60 border border-space-border/50 rounded-lg px-3 py-2 text-space-text-dim"
                  >
                    <Sun className="h-3.5 w-3.5 text-yellow-400 shrink-0" />
                    <span>{c}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </motion.div>

      {/* Key Stats Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="bg-space-surface border border-space-border rounded-xl overflow-hidden"
      >
        <h2 className="text-lg font-semibold text-space-text px-6 py-4 border-b border-space-border flex items-center gap-2">
          <Star className="h-5 w-5 text-yellow-400" />
          Stellar Properties
        </h2>
        {[
          { icon: Thermometer, label: "Temperature", value: formatStarTemp(temp || null), color: "text-orange-400" },
          { icon: Ruler, label: "Radius", value: formatStarRadius(radius || null), sub: radius ? `${(radius * 109.2).toFixed(0)}× Earth's radius` : null },
          { icon: Weight, label: "Mass", value: formatStarMass(mass || null), sub: mass ? `${(mass * 332946).toLocaleString("en-US")}× Earth's mass` : null },
          { icon: Navigation, label: "Distance", value: distanceLy ? `${distanceLy.toFixed(1)} light-years` : "Unknown" },
          { icon: Clock, label: "Age", value: starData?.age ? `${starData.age.toFixed(1)} billion years` : "Unknown", sub: starData?.age ? `Our Sun: 4.6 billion years` : null },
          { icon: Star, label: "Spectral Type", value: starData?.spectralType || "Unknown" },
          { icon: Sun, label: "Luminosity", value: luminosity ? formatLuminosity(luminosity) : starData?.luminosity ? formatLuminosity(Math.pow(10, starData.luminosity)) : "Unknown" },
          { icon: Orbit, label: "Surface Gravity (log g)", value: starData?.logg ? starData.logg.toFixed(3) : "Unknown" },
          { icon: Star, label: "Metallicity [Fe/H]", value: starData?.metallicity != null ? starData.metallicity.toFixed(3) : "Unknown" },
        ].map((row, i, arr) => (
          <div
            key={row.label}
            className={`flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-4 px-4 sm:px-6 py-3 ${i < arr.length - 1 ? "border-b border-space-border/50" : ""}`}
          >
            <div className="flex items-center gap-2 sm:gap-4">
              <row.icon className={`h-4 w-4 ${row.color || "text-yellow-400"} shrink-0`} />
              <span className="text-xs sm:text-sm text-space-text-dim sm:w-44 shrink-0">{row.label}</span>
            </div>
            <div className="pl-6 sm:pl-0">
              <span className="text-sm text-space-text">{row.value}</span>
              {row.sub && <span className="text-xs text-space-cyan ml-2">({row.sub})</span>}
            </div>
          </div>
        ))}
      </motion.div>

      {/* Gaia DR3 Cross-Reference */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="bg-space-surface border border-space-border rounded-xl overflow-hidden"
      >
        <h2 className="text-lg font-semibold text-space-text px-6 py-4 border-b border-space-border flex items-center gap-2">
          <Database className="h-5 w-5 text-space-accent" />
          Gaia DR3 Cross-Reference
        </h2>
        <div className="p-4 sm:p-6">
          {gaiaData && gaiaData.source_id ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm">
                <span className="text-space-text-dim">Gaia Source ID:</span>
                <a
                  href={`https://gea.esac.esa.int/tap-server/tap/sync?REQUEST=doQuery&LANG=ADQL&FORMAT=html&QUERY=SELECT+*+FROM+gaiadr3.gaia_source+WHERE+source_id=${gaiaData.source_id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-space-cyan hover:underline font-mono flex items-center gap-1"
                >
                  {gaiaData.source_id}
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { label: "Parallax", value: gaiaData.parallax ? `${gaiaData.parallax.toFixed(4)} mas` : "—" },
                  { label: "G Magnitude", value: gaiaData.phot_g_mean_mag ? gaiaData.phot_g_mean_mag.toFixed(3) : "—" },
                  { label: "BP-RP Color", value: gaiaData.bp_rp ? gaiaData.bp_rp.toFixed(3) : "—" },
                  { label: "Radial Velocity", value: gaiaData.radial_velocity ? `${gaiaData.radial_velocity.toFixed(2)} km/s` : "—" },
                  { label: "Gaia Distance", value: gaiaData.distance_gspphot ? `${(gaiaData.distance_gspphot * 3.26156).toFixed(1)} light-years` : "\u2014" },
                  { label: "Gaia Metallicity", value: gaiaData.mh_gspphot != null ? gaiaData.mh_gspphot.toFixed(3) : "—" },
                ].map((item) => (
                  <div key={item.label} className="bg-space-bg/60 border border-space-border/50 rounded-lg p-3">
                    <p className="text-xs text-space-text-dim">{item.label}</p>
                    <p className="text-sm text-space-text font-mono mt-0.5">{item.value}</p>
                  </div>
                ))}
              </div>

              {/* Temperature comparison: NASA vs Gaia */}
              {gaiaData.teff_gspphot && temp && (
                <div className="bg-space-bg/60 border border-space-accent/20 rounded-lg p-4">
                  <p className="text-xs font-medium text-space-accent mb-2">Temperature Comparison</p>
                  <div className="flex items-center gap-4">
                    <div className="flex-1">
                      <p className="text-xs text-space-text-dim">NASA</p>
                      <p className="text-lg font-mono text-space-text">{formatStarTemp(temp)}</p>
                    </div>
                    <div className="text-space-text-dim text-sm">vs</div>
                    <div className="flex-1">
                      <p className="text-xs text-space-text-dim">Gaia DR3</p>
                      <p className="text-lg font-mono text-space-text">{formatStarTemp(gaiaData.teff_gspphot)}</p>
                    </div>
                    <div className="flex-1 text-right">
                      <p className="text-xs text-space-text-dim">Difference</p>
                      <p className={`text-lg font-mono ${Math.abs(temp - gaiaData.teff_gspphot) < 200 ? "text-space-success" : "text-yellow-400"}`}>
                        {Math.abs(temp - gaiaData.teff_gspphot).toLocaleString()} Kelvin
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-space-text-dim">
              No Gaia DR3 cross-reference available for this star. The star may be outside the Gaia survey coverage or the coordinates may not match within the search radius.
            </p>
          )}
        </div>
      </motion.div>

      {/* System Overview — Planets */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="bg-space-surface border border-space-border rounded-xl overflow-hidden"
      >
        <h2 className="text-lg font-semibold text-space-text px-6 py-4 border-b border-space-border flex items-center gap-2">
          <Orbit className="h-5 w-5 text-space-cyan" />
          Planetary System ({planets.length} planet{planets.length !== 1 ? "s" : ""})
        </h2>
        <div className="p-4 sm:p-6">
          {planets.length > 0 ? (
            <>
              {/* Orbital distance visualization */}
              <OrbitalDiagram planets={planets} starTemp={temp || null} />

              {/* Planet cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
                {planets
                  .sort((a, b) => (a.semiMajorAxis || 999) - (b.semiMajorAxis || 999))
                  .map((planet) => (
                    <Link key={planet.id} href={`/planet/${planet.id}`}>
                      <div className="flex items-center gap-3 bg-space-bg/60 border border-space-border/50 rounded-lg p-3 hover:border-space-accent/30 transition-all">
                        <PlanetOrb
                          type={planet.type}
                          temperature={planet.temperature}
                          radius={planet.radius}
                          period={planet.period}
                          semiMajorAxis={planet.semiMajorAxis}
                          context="list"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-space-text truncate hover:text-space-cyan transition-colors">
                            {planet.name}
                          </p>
                          <p className="text-xs text-space-text-dim">
                            {PLANET_TYPE_LABELS[planet.type]}
                          </p>
                          <div className="flex gap-3 text-xs mt-1">
                            {planet.semiMajorAxis && <span><span className="text-space-text-dim">Orbit:</span> <span className="text-space-text">{planet.semiMajorAxis.toFixed(3)} AU</span></span>}
                            {planet.radius && <span><span className="text-space-text-dim">Radius:</span> <span className="text-space-text">{formatRadiusCard(planet.radius)}</span></span>}
                            {planet.period && <span><span className="text-space-text-dim">Period:</span> <span className="text-space-text">{formatPeriodCard(planet.period)}</span></span>}
                          </div>
                        </div>
                        {planet.habScore !== null && planet.habScore > 0 && (
                          <div className="text-xs font-mono px-2 py-0.5 rounded-full bg-space-success/15 text-space-success border border-space-success/20">
                            {planet.habScore}
                          </div>
                        )}
                      </div>
                    </Link>
                  ))}
              </div>
            </>
          ) : (
            <p className="text-sm text-space-text-dim">No planets found for this star.</p>
          )}
        </div>
      </motion.div>

      {/* HR Diagram */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
        className="bg-space-surface border border-space-border rounded-xl overflow-hidden"
      >
        <h2 className="text-lg font-semibold text-space-text px-6 py-4 border-b border-space-border">
          Hertzsprung-Russell Diagram Position
        </h2>
        <div className="p-4 sm:p-6">
          <HRDiagram
            temperature={temp || null}
            luminosity={luminosity ?? (starData?.luminosity ? Math.pow(10, starData.luminosity) : null)}
            starName={decodedHostname}
          />
        </div>
      </motion.div>
    </div>
  );
}

// Orbital diagram component
function OrbitalDiagram({
  planets,
  starTemp,
}: {
  planets: Planet[];
  starTemp: number | null;
}) {
  const withOrbit = planets.filter((p) => p.semiMajorAxis);
  if (withOrbit.length === 0) return null;

  const maxAU = Math.max(...withOrbit.map((p) => p.semiMajorAxis!));
  const width = 100; // percent

  return (
    <div className="relative h-16 bg-space-bg/40 rounded-lg overflow-hidden border border-space-border/30">
      {/* Star dot */}
      <div
        className="absolute top-1/2 -translate-y-1/2 rounded-full z-10"
        style={{
          left: "4%",
          width: 12,
          height: 12,
          background: getStarColor(starTemp),
          boxShadow: `0 0 8px ${getStarColor(starTemp)}80`,
        }}
      />
      {/* Planets */}
      {withOrbit
        .sort((a, b) => a.semiMajorAxis! - b.semiMajorAxis!)
        .map((planet) => {
          const pos = 8 + (planet.semiMajorAxis! / maxAU) * 85;
          return (
            <Link key={planet.id} href={`/planet/${planet.id}`} className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-20 group" style={{ left: `${pos}%` }}>
              <PlanetOrb
                type={planet.type}
                temperature={planet.temperature}
                radius={planet.radius}
                period={planet.period}
                semiMajorAxis={planet.semiMajorAxis}
                context="list"
              />
              <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] text-space-text-dim whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity bg-space-bg/90 px-1.5 py-0.5 rounded">
                {planet.name.split(" ").pop()} — {planet.semiMajorAxis!.toFixed(3)} AU
              </div>
            </Link>
          );
        })}
      {/* Scale bar */}
      <div className="absolute bottom-1 right-2 text-[10px] text-space-text-dim/50">
        {maxAU.toFixed(2)} AU
      </div>
    </div>
  );
}

// HR Diagram component
function HRDiagram({
  temperature,
  luminosity,
  starName,
}: {
  temperature: number | null;
  luminosity: number | null;
  starName: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dpr = window.devicePixelRatio || 1;
    const width = 400;
    const height = 300;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    // Background
    ctx.fillStyle = "#0a0a1a";
    ctx.fillRect(0, 0, width, height);

    const margin = 50;

    // Axes
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(margin, margin);
    ctx.lineTo(margin, height - margin);
    ctx.lineTo(width - margin, height - margin);
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = "#94a3b8";
    ctx.font = "11px system-ui";
    ctx.textAlign = "center";
    ctx.fillText("Temperature (K) →", width / 2, height - 10);
    ctx.save();
    ctx.translate(12, height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText("Luminosity (\u00D7 Sun) \u2192", 0, 0);
    ctx.restore();

    // Temperature ticks (reversed: hot on left)
    const tempTicks = [30000, 10000, 7000, 5000, 3000];
    tempTicks.forEach((t) => {
      const logT = Math.log10(t);
      const xNorm = 1 - (logT - 3.4) / 1.2;
      const x = margin + xNorm * (width - 2 * margin);
      ctx.fillStyle = "#64748b";
      ctx.font = "9px system-ui";
      ctx.textAlign = "center";
      ctx.fillText(t >= 10000 ? `${t / 1000}k` : String(t), x, height - margin + 15);
      ctx.strokeStyle = "#1e293b40";
      ctx.beginPath();
      ctx.moveTo(x, margin);
      ctx.lineTo(x, height - margin);
      ctx.stroke();
    });

    // Luminosity ticks
    const lumTicks = [0.001, 0.01, 0.1, 1, 10, 100, 1000, 10000];
    lumTicks.forEach((l) => {
      const logL = Math.log10(l);
      const yNorm = 1 - (logL + 4) / 9;
      const y = margin + yNorm * (height - 2 * margin);
      if (y >= margin && y <= height - margin) {
        ctx.fillStyle = "#64748b";
        ctx.font = "9px system-ui";
        ctx.textAlign = "right";
        const label = l >= 1000 ? `${l / 1000}k` : l < 0.01 ? l.toExponential(0) : String(l);
        ctx.fillText(label, margin - 8, y + 3);
        ctx.strokeStyle = "#1e293b40";
        ctx.beginPath();
        ctx.moveTo(margin, y);
        ctx.lineTo(width - margin, y);
        ctx.stroke();
      }
    });

    // Main sequence line
    const msPoints = getMainSequenceLine(width, height);
    if (msPoints.length > 1) {
      ctx.strokeStyle = "#6366f140";
      ctx.lineWidth = 12;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      msPoints.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();

      ctx.strokeStyle = "#6366f180";
      ctx.lineWidth = 2;
      ctx.beginPath();
      msPoints.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();

      // Label
      ctx.fillStyle = "#6366f1";
      ctx.font = "9px system-ui";
      ctx.fillText("Main Sequence", msPoints[Math.floor(msPoints.length / 2)].x + 20, msPoints[Math.floor(msPoints.length / 2)].y - 10);
    }

    // Sun position
    const sunPos = getHRPosition(5778, 1.0, width, height);
    if (sunPos) {
      ctx.fillStyle = "#fbbf2480";
      ctx.beginPath();
      ctx.arc(sunPos.x, sunPos.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.arc(sunPos.x, sunPos.y, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fbbf24";
      ctx.font = "9px system-ui";
      ctx.textAlign = "left";
      ctx.fillText("Sun", sunPos.x + 8, sunPos.y + 3);
    }

    // This star
    if (temperature && luminosity) {
      const pos = getHRPosition(temperature, luminosity, width, height);
      if (pos) {
        const color = getStarColor(temperature);
        // Glow
        ctx.fillStyle = color + "40";
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 12, 0, Math.PI * 2);
        ctx.fill();
        // Dot
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1;
        ctx.stroke();
        // Label
        ctx.fillStyle = "#e2e8f0";
        ctx.font = "bold 10px system-ui";
        ctx.textAlign = "left";
        ctx.fillText(starName, pos.x + 10, pos.y + 3);
      }
    }
  }, [temperature, luminosity, starName]);

  if (!temperature && !luminosity) {
    return (
      <p className="text-sm text-space-text-dim">
        Insufficient data to plot this star on the HR diagram.
      </p>
    );
  }

  return (
    <div className="flex justify-center">
      <canvas
        ref={canvasRef}
        className="rounded-lg max-w-full"
        style={{ width: 400, height: 300 }}
      />
    </div>
  );
}
