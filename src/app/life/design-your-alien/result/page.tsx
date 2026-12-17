"use client";

import { useSearchParams } from "next/navigation";
import { useState, useCallback, useEffect, Suspense } from "react";
import { calculatePlausibility, generateDescription } from "@/lib/life/alien-plausibility";
import { worldDescriptions, alienSteps, type AlienParams } from "@/data/life/alien-config";
import { THEME_MAP, ACCENT_BRIGHT, ACCENT_TEAL, ACCENT_MAGENTA } from "@/data/life/themes";
import type { PlanetHabitability } from "@/lib/life/types";
import type { EnvironmentConstraints } from "@/lib/life/environment-engine";
import AlienCanvas from "@/components/life/AlienCanvas";
import AlienCard from "@/components/life/AlienCard";
import AlienDossierPanels, {
  type AlienLorePanelData,
  type AlienTraitCompatibility,
  type AlienScienceFeedback,
} from "@/components/life/AlienDossierPanels";
import Link from "next/link";
import { cleanDynamicText, formatWorldLabel } from "@/lib/life/world-display";

// Dynamic planet data loader
const PLANET_IMPORTS: Record<string, () => Promise<PlanetHabitability>> = {
  europa: () => import("@/data/life/planets/europa.json").then((m) => m.default as unknown as PlanetHabitability),
  enceladus: () => import("@/data/life/planets/enceladus.json").then((m) => m.default as unknown as PlanetHabitability),
  titan: () => import("@/data/life/planets/titan.json").then((m) => m.default as unknown as PlanetHabitability),
  mars: () => import("@/data/life/planets/mars.json").then((m) => m.default as unknown as PlanetHabitability),
  "trappist-1e": () => import("@/data/life/planets/trappist-1e.json").then((m) => m.default as unknown as PlanetHabitability),
};

function getLabel(stepId: string, value: string): string {
  const step = alienSteps.find((s) => s.paramKey === stepId);
  const opt = step?.options.find((o) => o.id === value);
  return opt?.label || value;
}

function getDescription(stepId: string, value: string): string {
  const step = alienSteps.find((s) => s.paramKey === stepId);
  const opt = step?.options.find((o) => o.id === value);
  return opt?.description || "";
}

function ScoreGauge({ score, label, size = "lg" }: { score: number; label: string; size?: "lg" | "sm" }) {
  const color = score >= 65 ? ACCENT_TEAL : score >= 45 ? "#ffbe0b" : ACCENT_MAGENTA;
  const radius = size === "lg" ? 54 : 32;
  const stroke = size === "lg" ? 8 : 5;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const dim = (radius + stroke) * 2;

  return (
    <div className="flex flex-col items-center gap-1">
      <svg width={dim} height={dim} className="transform -rotate-90">
        <circle cx={radius + stroke} cy={radius + stroke} r={radius} fill="none"
          stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} />
        <circle cx={radius + stroke} cy={radius + stroke} r={radius} fill="none"
          stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 1s ease-out" }} />
      </svg>
      <div className="absolute flex flex-col items-center" style={{ marginTop: size === "lg" ? "28px" : "14px" }}>
        <span className={`font-bold font-mono ${size === "lg" ? "text-3xl" : "text-lg"}`} style={{ color }}>
          {score}%
        </span>
      </div>
      <span className="text-[10px] uppercase tracking-wider text-gray-500 mt-1">{label}</span>
    </div>
  );
}

function FactorBar({ label, value, icon }: { label: string; value: number; icon: string }) {
  const color = value >= 70 ? ACCENT_TEAL : value >= 40 ? "#ffbe0b" : ACCENT_MAGENTA;
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-[11px]">
        <span className="text-gray-400">{icon} {label}</span>
        <span className="font-mono" style={{ color }}>{value}%</span>
      </div>
      <div className="h-1.5 rounded-full" style={{ background: "rgba(255,255,255,0.06)" }}>
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${value}%`, background: color }} />
      </div>
    </div>
  );
}

function WaterBadge({ status }: { status: string }) {
  const map: Record<string, { color: string; text: string }> = {
    confirmed: { color: ACCENT_TEAL, text: "💧 Confirmed" },
    likely: { color: "#00b4d8", text: "💧 Likely" },
    possible: { color: "#ffbe0b", text: "💧 Possible" },
    none: { color: ACCENT_MAGENTA, text: "🚫 None" },
  };
  const s = map[status] || map.possible;
  return (
    <span className="px-2 py-0.5 rounded text-[10px] font-bold" style={{ background: `${s.color}20`, color: s.color, border: `1px solid ${s.color}30` }}>
      {s.text}
    </span>
  );
}

function kelvinToCelsius(k: number): number {
  return Math.round((k - 273.15) * 10) / 10;
}

function ResultContent() {
  const searchParams = useSearchParams();
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageOptions, setImageOptions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [planet, setPlanet] = useState<PlanetHabitability | null>(null);
  const [environment, setEnvironment] = useState<EnvironmentConstraints | null>(null);
  const [showReasoning, setShowReasoning] = useState(false);
  const [viewMode, setViewMode] = useState<"dossier" | "card">("dossier");
  const [lore, setLore] = useState<AlienLorePanelData | null>(null);
  const [traitCompat, setTraitCompat] = useState<AlienTraitCompatibility[]>([]);
  const [generatedAlienId, setGeneratedAlienId] = useState<string | null>(null);
  const [scienceFeedback, setScienceFeedback] = useState<AlienScienceFeedback | null>(null);

  const params: AlienParams = {
    world: searchParams.get("world") || "",
    biochemistry: searchParams.get("biochemistry") || "",
    energy: searchParams.get("energy") || "",
    complexity: searchParams.get("complexity") || "",
    locomotion: searchParams.get("locomotion") || "",
    senses: searchParams.get("senses") || "",
  };

  const plausibility = calculatePlausibility(params);

  // Auto-load existing alien or generate on first visit
  useEffect(() => {
    if (!imageUrl && !loading && !error) handleGenerate(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const description = generateDescription(params);
  const worldInfo = worldDescriptions[params.world];
  const worldLabel = formatWorldLabel(params.world);
  const conditions = environment
    ? `${environment.surfaceTempK[0]}-${environment.surfaceTempK[1]} K (${kelvinToCelsius(environment.surfaceTempK[0])} to ${kelvinToCelsius(environment.surfaceTempK[1])}°C), ${environment.pressureAtm} atm`
    : worldInfo
      ? `${worldInfo.temp}, ${worldInfo.pressure}`
      : "";
  const theme = THEME_MAP[params.world] || "ocean";
  const accent = ACCENT_BRIGHT[theme];

  // Load planet data
  useEffect(() => {
    const loader = PLANET_IMPORTS[params.world];
    if (loader) loader().then(setPlanet).catch(() => {});
  }, [params.world]);

  const handleChoose = useCallback(async (index: number) => {
    setLoading(true);
    try {
      const res = await fetch("/api/life/generate-alien", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...params, chosenIndex: index, images: imageOptions }),
      });
      const data = await res.json();
      if (data.env) setEnvironment(data.env);
      if (data.lore) setLore(data.lore);
      if (data.traitCompatibility) setTraitCompat(data.traitCompatibility);
      if (data.scienceFeedback) setScienceFeedback(data.scienceFeedback);
      if (data.alienId) setGeneratedAlienId(data.alienId);
      if (data.imageUrl) {
        setImageUrl(data.imageUrl);
        setImageOptions([]);
      }
    } catch { setError("Failed to save selection."); }
    finally { setLoading(false); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageOptions]);

  const handleGenerate = useCallback(async (regenerate = false) => {
    setLoading(true);
    setError(null);
    setImageOptions([]);
    try {
      const res = await fetch("/api/life/generate-alien", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...params, regenerate }),
      });
      const data = await res.json();
      if (data.env) setEnvironment(data.env);
      if (data.lore) setLore(data.lore);
      if (data.traitCompatibility) setTraitCompat(data.traitCompatibility);
      if (data.scienceFeedback) setScienceFeedback(data.scienceFeedback);
      if (data.alienId) setGeneratedAlienId(data.alienId);

      if (data.error === "rate_limited") {
        setError("You have used all 3 free generations for today. Come back tomorrow or use your own API key (coming soon).");
      } else if (data.error === "policy") {
        setError("Image generation was blocked by content policy. Try different parameters.");
      } else if (data.error === "no_fal_key") {
        setError("Image generation ist nicht konfiguriert: FAL_KEY fehlt auf dem Server.");
      } else if (data.error === "provider_auth_error") {
        setError("Image provider authentication failed on the server (check FAL_KEY).");
      } else if (data.error === "provider_rate_limited") {
        setError("Image provider is rate-limiting requests. Please retry in about one minute.");
      } else if (data.error === "provider_timeout") {
        setError("Bildgenerierung ist in ein Timeout gelaufen. Bitte erneut versuchen.");
      } else if (data.error) {
        setError(data.errorMessage || "Image generation failed. Please try again.");
      } else if (data.images && data.images.length > 1) {
        setImageOptions(data.images);
      } else if (data.imageUrl) {
        setImageUrl(data.imageUrl);
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.world, params.biochemistry, params.energy, params.complexity, params.locomotion, params.senses]);

  const traits = [
    { key: "biochemistry", icon: "🧬", label: "Biochemistry" },
    { key: "energy", icon: "⚡", label: "Energy Source" },
    { key: "complexity", icon: "🔬", label: "Complexity" },
    { key: "locomotion", icon: "🏃", label: "Movement" },
    { key: "senses", icon: "👁️", label: "Primary Sense" },
  ];
  const conflictingTraits = traitCompat.filter(
    (tc) => tc.compatible === "unusual" || tc.compatible === "implausible"
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <Link
          href={`/life/design-your-alien?${searchParams.toString()}`}
          className="text-sm hover:opacity-80 flex items-center gap-1"
          style={{ color: accent }}
        >
          ← Back to Designer
        </Link>
        <Link
          href="/life/gallery"
          className="text-sm hover:opacity-80 px-3 py-1 rounded-lg"
          style={{ border: `1px solid ${accent}30`, color: accent }}
        >
          🖼️ View Gallery
        </Link>
      </div>
      {generatedAlienId && (
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <Link
            href={`/life/alien/${generatedAlienId}`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all hover:scale-[1.02]"
            style={{ background: accent, color: "#0a0a1a", boxShadow: `0 0 20px ${accent}30` }}
          >
            View Full Dossier →
          </Link>
          <a
            href={`/api/life/aliens/${generatedAlienId}/metadata`}
            download="alien-metadata.json"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium bg-life-bg-secondary text-life-text-secondary border border-life-border"
          >
            🧾 Download Metadata JSON
          </a>
        </div>
      )}


      {/* View mode toggle */}
      {imageUrl && (
        <div className="flex gap-2 mb-4">
          <button onClick={() => setViewMode("dossier")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all${viewMode === "dossier" ? "" : " bg-life-bg-secondary text-life-text-secondary"}`}
            style={{
              ...(viewMode === "dossier" ? { background: `${accent}20`, color: accent } : {}),
              border: `1px solid ${viewMode === "dossier" ? accent : "transparent"}`,
            }}>📋 Dossier</button>
          <button onClick={() => setViewMode("card")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all${viewMode === "card" ? "" : " bg-life-bg-secondary text-life-text-secondary"}`}
            style={{
              ...(viewMode === "card" ? { background: `${accent}20`, color: accent } : {}),
              border: `1px solid ${viewMode === "card" ? accent : "transparent"}`,
            }}>🃏 Collectible Card</button>
        </div>
      )}

      {/* Card View */}
      {viewMode === "card" && imageUrl ? (
        <div className="flex justify-center py-8">
          <AlienCard
            imageUrl={imageUrl}
            params={params}
            plausibilityScore={plausibility.score}
            plausibilityLabel={plausibility.label}
            loreName={lore?.name ? cleanDynamicText(lore.name) : undefined}
            loreNickname={lore?.nickname ? cleanDynamicText(lore.nickname) : undefined}
            loreSummary={lore?.summary ? cleanDynamicText(lore.summary) : undefined}
          />
        </div>
      ) : (
      <div className="grid lg:grid-cols-5 gap-8">
        {/* LEFT COLUMN — Image */}
        <div className="lg:col-span-2">
          {imageUrl ? (
            <AlienCanvas
              imageUrl={imageUrl}
              world={params.world}
              plausibilityScore={plausibility.score}
              plausibilityLabel={plausibility.label}
              conditions={conditions}
              traits={traits.map(t => ({
                label: `${t.icon} ${t.label}`,
                value: getLabel(t.key, params[t.key as keyof AlienParams]),
              }))}
            />
          ) : (
          imageOptions.length > 0 ? (
            <div className="space-y-3">
              <p className="text-center text-sm" style={{ color: accent }}>✨ Choose your favorite variant</p>
              <div className="grid grid-cols-2 gap-3">
                {imageOptions.map((img, i) => (
                  <button key={i} onClick={() => handleChoose(i)} disabled={loading}
                    className="relative rounded-xl overflow-hidden border-2 transition-all hover:scale-[1.02] hover:shadow-lg group"
                    style={{ borderColor: `${accent}30` }}
                  >
                    <img src={`data:image/png;base64,${img}`} alt={`Variant ${i + 1}`}
                      className="w-full aspect-square object-cover" />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all flex items-center justify-center">
                      <span className="opacity-0 group-hover:opacity-100 text-white font-bold text-lg drop-shadow-lg transition-all">
                        ✓ Choose
                      </span>
                    </div>
                    <div className="absolute top-2 left-2 px-2 py-0.5 rounded text-[10px] font-bold"
                      style={{ background: `${accent}90`, color: "#0a0a1a" }}>#{i + 1}</div>
                  </button>
                ))}
              </div>
              <button onClick={() => handleGenerate(true)} disabled={loading}
                className="w-full py-2 rounded-lg text-sm font-medium transition-all hover:opacity-80 disabled:opacity-40 bg-life-bg-secondary"
                style={{ color: accent, border: `1px solid ${accent}25` }}>
                {loading ? "Generating..." : "🔄 Generate New Options"}
              </button>
            </div>
          ) : (
            <div
              className="aspect-square rounded-xl flex flex-col items-center justify-center gap-4 bg-life-bg-secondary"
              style={{ border: `2px dashed ${accent}30` }}
            >
              {loading ? (
                <div className="flex flex-col items-center gap-3">
                  <div className="w-14 h-14 border-4 rounded-full animate-spin border-life-bg-tertiary"
                    style={{ borderTopColor: accent }} />
                  <p className="text-gray-500">Generating your alien...</p>
                  <p className="text-[11px] text-gray-600">This takes ~15 seconds</p>
                </div>
              ) : error ? (
                <div className="text-center px-6">
                  <p className="mb-3 text-red-400">{error}</p>
                  <button onClick={() => handleGenerate(false)} className="px-4 py-2 rounded-lg text-sm"
                    style={{ background: accent, color: "#0a0a1a" }}>
                    Retry
                  </button>
                </div>
              ) : (
                <>
                  <div className="text-6xl mb-2">{theme === "ocean" ? "🌊" : "✨"}</div>
                  <p className="text-gray-400 text-lg">Ready to visualize</p>
                  <button onClick={() => handleGenerate(false)}
                    className="px-8 py-3 rounded-xl font-semibold text-lg transition-all hover:scale-105"
                    style={{ background: accent, color: "#0a0a1a", boxShadow: `0 0 30px ${accent}40` }}>
                    🎨 Generate Image
                  </button>
                  <p className="text-[11px] text-gray-600">Powered by Flux Dev • 2 variants generated</p>
                </>
              )}
            </div>
          ))}
          
          {/* Regenerate button below image */}
          {imageUrl && (
            <button onClick={() => handleGenerate(true)} disabled={loading}
              className="mt-3 w-full py-2 rounded-lg text-sm font-medium transition-all hover:opacity-80 disabled:opacity-40 bg-life-bg-secondary"
              style={{ color: accent, border: `1px solid ${accent}25` }}>
              {loading ? "Generating..." : "🔄 Regenerate Image"}
            </button>
          )}
        </div>

        {/* RIGHT COLUMN — Dossier */}
        <div className="lg:col-span-3 space-y-4">


          <AlienDossierPanels
            accent={accent}
            worldLabel={worldLabel}
            lore={lore}
            traitCompat={traitCompat}
            scienceFeedback={scienceFeedback}
            environment={environment}
          />
          {/* ═══ Organism Profile ═══ */}
          <div className="rounded-xl p-4 space-y-3 bg-life-bg-secondary" style={{ border: `1px solid ${accent}15` }}>
            <h2 className="text-sm font-bold uppercase tracking-wider" style={{ color: accent }}>
              🧬 Organism Profile
            </h2>
            {traits.map((t) => {
              const val = params[t.key as keyof AlienParams];
              const lbl = getLabel(t.key, val);
              const desc = getDescription(t.key, val);
              return (
                <div key={t.key} className="flex gap-3 items-start">
                  <span className="text-lg mt-0.5">{t.icon}</span>
                  <div className="min-w-0">
                    <div className="text-xs text-gray-500">{t.label}</div>
                    <div className="text-sm font-medium text-life-text-primary">{lbl}</div>
                    {desc && <div className="text-[11px] text-gray-500 mt-0.5 leading-snug">{desc}</div>}
                  </div>
                </div>
              );
            })}
          </div>

          {/* ═══ Plausibility Assessment ═══ */}
          <div className="rounded-xl p-4 bg-life-bg-secondary" style={{ border: `1px solid ${accent}15` }}>
            <h2 className="text-sm font-bold uppercase tracking-wider mb-3" style={{ color: accent }}>
              📊 Plausibility Assessment
            </h2>
            <div className="flex items-center gap-4 mb-3">
              <div className="relative">
                <ScoreGauge score={plausibility.score} label={plausibility.label} />
              </div>
              <p className="text-sm text-gray-400 leading-relaxed flex-1">
                {plausibility.score >= 65
                  ? "This organism's traits align well with known science and the conditions on this world."
                  : plausibility.score >= 45
                  ? "This organism is within the realm of scientific possibility, but specific traits are speculative for this environment."
                  : "This is a highly creative combination — interesting to explore but scientifically unlikely."}
              </p>
            </div>
            {conflictingTraits.length > 0 && (
              <div className="mb-2 space-y-1">
                {conflictingTraits.slice(0, 3).map((tc, i) => (
                  <p key={`${tc.trait}-${i}`} className="text-[11px] text-amber-300/90">
                    • {tc.trait}: {tc.value} is {tc.compatible} — {tc.explanation}
                  </p>
                ))}
              </div>
            )}
            <p className="text-[10px] text-gray-600 italic">
              ⚠️ Capped at 85% — extraterrestrial life remains unconfirmed
            </p>
            <button
              onClick={() => setShowReasoning(!showReasoning)}
              className="text-[11px] mt-2 hover:opacity-80 transition-all"
              style={{ color: accent }}
            >
              {showReasoning ? "▾ Hide" : "▸ Show"} scoring breakdown
            </button>
            {showReasoning && (
              <ul className="mt-2 space-y-0.5 text-[11px] text-gray-500 font-mono">
                {plausibility.reasoning.map((r, i) => <li key={i}>• {r}</li>)}
              </ul>
            )}
          </div>

          {/* ═══ World Environment ═══ */}
          {planet && (
            <div className="rounded-xl p-4 space-y-3 bg-life-bg-secondary" style={{ border: `1px solid ${accent}15` }}>
              <h2 className="text-sm font-bold uppercase tracking-wider" style={{ color: accent }}>
                🌍 {planet.name} — {planet.subtitle}
              </h2>
              <p className="text-[11px] text-gray-400 leading-relaxed">{worldInfo?.environment}</p>

              {/* Condition chips */}
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-lg p-2" style={{ background: "rgba(255,255,255,0.03)" }}>
                  <div className="text-[10px] text-gray-500">🌡️ Temperature</div>
                  <div className="text-sm font-mono text-life-text-primary">
                    {planet.conditions.surfaceTemp.min}–{planet.conditions.surfaceTemp.max} K
                  </div>
                </div>
                <div className="rounded-lg p-2" style={{ background: "rgba(255,255,255,0.03)" }}>
                  <div className="text-[10px] text-gray-500">⚖️ Gravity</div>
                  <div className="text-sm font-mono text-life-text-primary">
                    {planet.conditions.gravity.value}g
                  </div>
                </div>
                <div className="rounded-lg p-2" style={{ background: "rgba(255,255,255,0.03)" }}>
                  <div className="text-[10px] text-gray-500">💨 Pressure</div>
                  <div className="text-sm font-mono text-life-text-primary">
                    {planet.conditions.pressure.value} atm
                  </div>
                </div>
                <div className="rounded-lg p-2" style={{ background: "rgba(255,255,255,0.03)" }}>
                  <div className="text-[10px] text-gray-500">💧 Water</div>
                  <WaterBadge status={planet.conditions.water} />
                </div>
              </div>

              {/* Atmosphere */}
              <div>
                <div className="text-[10px] text-gray-500 mb-1">🌬️ Atmosphere</div>
                <div className="flex flex-wrap gap-1">
                  {planet.conditions.atmosphere.map((a) => (
                    <span key={a} className="px-2 py-0.5 rounded text-[10px] text-life-text-secondary"
                      style={{ background: "rgba(255,255,255,0.05)" }}>{a}</span>
                  ))}
                </div>
              </div>

              {/* Energy sources */}
              <div>
                <div className="text-[10px] text-gray-500 mb-1">⚡ Energy Sources</div>
                <div className="flex flex-wrap gap-1">
                  {planet.conditions.energySources.map((e) => (
                    <span key={e} className="px-2 py-0.5 rounded text-[10px] font-medium"
                      style={{ background: `${accent}10`, color: accent, border: `1px solid ${accent}20` }}>{e}</span>
                  ))}
                </div>
              </div>

              {/* Habitability Factors */}
              <div className="space-y-2 pt-1">
                <div className="text-[10px] text-gray-500 uppercase tracking-wider">Habitability Factors</div>
                <FactorBar label="Water" value={planet.habitability.factors.water} icon="💧" />
                <FactorBar label="Energy" value={planet.habitability.factors.energy} icon="⚡" />
                <FactorBar label="Chemistry" value={planet.habitability.factors.chemistry} icon="🧪" />
                <FactorBar label="Stability" value={planet.habitability.factors.stability} icon="🛡️" />
              </div>
            </div>
          )}

          {/* ═══ Biosignatures ═══ */}
          {planet && (
            <div className="rounded-xl p-4 space-y-2 bg-life-bg-secondary" style={{ border: `1px solid ${accent}15` }}>
              <h2 className="text-sm font-bold uppercase tracking-wider" style={{ color: accent }}>
                🔬 Biosignatures
              </h2>
              <div>
                <div className="text-[10px] text-gray-500 mb-1">Detected</div>
                <div className="flex flex-wrap gap-1">
                  {planet.biosignatures.detected.map((b) => (
                    <span key={b} className="px-2 py-0.5 rounded text-[10px]"
                      style={{ background: `${ACCENT_TEAL}15`, color: ACCENT_TEAL, border: `1px solid ${ACCENT_TEAL}25` }}>✓ {b}</span>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-gray-500 mb-1">Theoretical</div>
                <div className="flex flex-wrap gap-1">
                  {planet.biosignatures.theoretical.map((b) => (
                    <span key={b} className="px-2 py-0.5 rounded text-[10px] text-life-text-secondary"
                      style={{ background: "rgba(255,255,255,0.05)" }}>? {b}</span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ═══ Active Missions ═══ */}
          {planet && planet.missions.length > 0 && (
            <div className="rounded-xl p-4 space-y-2 bg-life-bg-secondary" style={{ border: `1px solid ${accent}15` }}>
              <h2 className="text-sm font-bold uppercase tracking-wider" style={{ color: accent }}>
                🚀 Missions
              </h2>
              {planet.missions.map((m) => {
                const statusColor = m.status === "active" ? ACCENT_TEAL : m.status === "planned" ? "#ffbe0b" : "#666";
                return (
                  <div key={m.name} className="flex items-start gap-3">
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase mt-0.5"
                      style={{ background: `${statusColor}20`, color: statusColor }}>
                      {m.status}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-life-text-primary">
                        {m.name} <span className="text-gray-600 text-[11px]">({m.agency}, {m.year})</span>
                      </div>
                      <div className="text-[11px] text-gray-500">{m.relevance}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ═══ Speculative Biology ═══ */}
          {planet && (
            <div className="rounded-xl p-4 space-y-3 bg-life-bg-secondary" style={{ border: `1px solid ${accent}15` }}>
              <h2 className="text-sm font-bold uppercase tracking-wider" style={{ color: accent }}>
                🧫 Speculative Biology
              </h2>
              <p className="text-[11px] text-gray-400 italic">{planet.speculativeBiology.mostLikely}</p>
              {planet.speculativeBiology.scenarios.slice(0, 2).map((s) => (
                <div key={s.name} className="rounded-lg p-3" style={{ background: "rgba(255,255,255,0.02)" }}>
                  <div className="flex justify-between items-start mb-1">
                    <span className="text-[12px] font-semibold text-life-text-primary">{s.name}</span>
                    <span className="text-[10px] font-mono px-1.5 rounded"
                      style={{ background: `${accent}15`, color: accent }}>{s.plausibility}%</span>
                  </div>
                  <p className="text-[11px] text-gray-400 leading-relaxed">{s.description}</p>
                  <p className="text-[10px] text-gray-600 mt-1">
                    🌍 Earth analog: <span className="italic">{s.earthAnalog}</span>
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      )}
    </div>
  );
}

export default function AlienResultPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-12 h-12 border-4 rounded-full animate-spin border-life-bg-tertiary border-t-life-accent-primary" />
      </div>
    }>
      <ResultContent />
    </Suspense>
  );
}
