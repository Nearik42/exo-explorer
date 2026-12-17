"use client";

import { Suspense, useState, useEffect } from "react";
import { useQueryState } from "nuqs";
import { useRouter, useSearchParams } from "next/navigation";
import { alienSteps, getAvailableOptions, type AlienParams } from "@/data/life/alien-config";
import { OPTION_VISUALS, WORLD_PLANET_CONFIG } from "@/data/life/alien-visuals";
import { PLANET_PROFILES } from "@/data/life/planet-stats";
import { THEME_MAP, ACCENT_BRIGHT } from "@/data/life/themes";
import { generateWorldFromPlanet, classifyPlanetType, getDynamicWorldTraitConstraints } from "@/lib/life/planet-to-world";
import { loadJwstData, getAtmosphereConstraints, getDetectedMoleculeList } from "@/lib/life/atmosphere-constraints";
import type { Planet } from "@/lib/types";
import type { PlanetProfile } from "@/data/life/planet-stats";
import type { AtmosphereConstraints } from "@/lib/life/atmosphere-constraints";
import dynamic from "next/dynamic";

const ProceduralPlanet = dynamic(
  () => import("@/components/planets/ProceduralPlanet").then(m => m.ProceduralPlanet),
  { ssr: false, loading: () => <div className="w-16 h-16 rounded-full animate-pulse bg-gray-800" /> }
);

const PARAM_KEYS = ["world", "biochemistry", "energy", "complexity", "locomotion", "senses"] as const;

const STEP_ICONS = ["🌍", "🧬", "⚡", "🔬", "🏃", "👁️"];
const STEP_LABELS = ["World", "Chemistry", "Energy", "Complexity", "Movement", "Senses"];

function DesignYourAlienContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const planetParam = searchParams.get("planet");
  const [currentStep, setCurrentStep] = useState(0);

  // Dynamic planet state (when ?planet= is provided)
  const [dynamicPlanet, setDynamicPlanet] = useState<Planet | null>(null);
  const [dynamicProfile, setDynamicProfile] = useState<PlanetProfile | null>(null);
  const [dynamicLoading, setDynamicLoading] = useState(!!planetParam);

  // JWST constraints
  const [jwstConstraints, setJwstConstraints] = useState<AtmosphereConstraints | null>(null);
  const [jwstMolecules, setJwstMolecules] = useState<string[]>([]);

  const [world, setWorld] = useQueryState("world", { defaultValue: "" });
  const [biochemistry, setBiochemistry] = useQueryState("biochemistry", { defaultValue: "" });
  const [energy, setEnergy] = useQueryState("energy", { defaultValue: "" });
  const [complexity, setComplexity] = useQueryState("complexity", { defaultValue: "" });
  const [locomotion, setLocomotion] = useQueryState("locomotion", { defaultValue: "" });
  const [senses, setSenses] = useQueryState("senses", { defaultValue: "" });

  const params: AlienParams = { world, biochemistry, energy, complexity, locomotion, senses };
  const setters = [setWorld, setBiochemistry, setEnergy, setComplexity, setLocomotion, setSenses];

  // Load dynamic planet data when ?planet= is provided
  useEffect(() => {
    if (!planetParam) return;
    setDynamicLoading(true);
    fetch(`/api/planets?search=${encodeURIComponent(planetParam)}&limit=1`)
      .then(r => r.json())
      .then(data => {
        const planets = data.planets || [];
        // Find exact match or best match
        const match = planets.find((p: Planet) => p.name.toLowerCase() === planetParam.toLowerCase()) || planets[0];
        if (match) {
          setDynamicPlanet(match);
          const profile = generateWorldFromPlanet(match);
          setDynamicProfile(profile);
          // Auto-select this as "world" using the planet name as ID
          if (!world) {
            setWorld(`dynamic:${match.name}`);
            setCurrentStep(1); // Skip to biochemistry step
          }
        }
      })
      .catch(() => {})
      .finally(() => setDynamicLoading(false));
  }, [planetParam]); // eslint-disable-line react-hooks/exhaustive-deps

  // Load JWST constraints for the selected world
  useEffect(() => {
    const planetName = dynamicPlanet?.name || world;
    if (!planetName) {
      setJwstConstraints(null);
      setJwstMolecules([]);
      return;
    }
    loadJwstData().then(data => {
      // Map world IDs to planet names for lookup
      const nameMap: Record<string, string> = {
        'k2-18b': 'K2-18 b',
        'trappist-1e': 'TRAPPIST-1 e',
        'proxima-b': 'Proxima Centauri b',
        'kepler-442b': 'Kepler-442 b',
      };
      const lookupName = nameMap[world] || planetName;
      const constraints = getAtmosphereConstraints(data.planets, lookupName, dynamicPlanet?.temperature);
      const molecules = getDetectedMoleculeList(data.planets, lookupName);
      setJwstConstraints(constraints);
      setJwstMolecules(molecules);
    }).catch(() => {});
  }, [world, dynamicPlanet]);

  const isDynamic = world.startsWith("dynamic:");
  const dynamicWorldType = dynamicPlanet ? classifyPlanetType(dynamicPlanet) : null;
  const dynamicTraits = dynamicWorldType ? getDynamicWorldTraitConstraints(dynamicWorldType) : null;

  const step = alienSteps[currentStep];

  // For dynamic worlds, filter options based on world type constraints
  const getOptions = () => {
    if (step.id === "world") return getAvailableOptions(step, world);
    // Creative mode for dynamic worlds: keep all options visible and explain constraints instead of hiding traits.
    if (isDynamic) return step.options;
    return getAvailableOptions(step, world);
  };

  const options = getOptions();
  const currentValue = params[step.paramKey as keyof AlienParams];

  const handleSelect = (id: string) => {
    setters[currentStep](id);
    for (let i = currentStep + 1; i < setters.length; i++) setters[i]("");
  };

  const canGoNext = currentValue !== "";
  const isLastStep = currentStep === alienSteps.length - 1;
  const filledSteps = PARAM_KEYS.filter((k) => params[k] !== "").length;

  const handleNext = () => {
    if (isLastStep) {
      const resultParams = { ...params };
      // For dynamic worlds, pass the actual world info
      if (isDynamic && dynamicPlanet) {
        resultParams.world = `dynamic:${dynamicPlanet.name}`;
      }
      const qs = new URLSearchParams(resultParams).toString();
      router.push(`/life/design-your-alien/result?${qs}`);
    } else {
      setCurrentStep((s) => s + 1);
    }
  };

  const theme = THEME_MAP[world] || (isDynamic ? "cosmic" : "ocean");
  const pageAccent = ACCENT_BRIGHT[theme];
  const isWorldStep = step.id === "world";

  if (dynamicLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
        <div className="w-12 h-12 rounded-full animate-pulse bg-gray-800" />
        <p className="text-life-text-secondary">Loading planet data for {planetParam}...</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      {/* Dynamic world banner */}
      {isDynamic && dynamicProfile && (
        <div className="mb-6 bg-indigo-500/5 border border-indigo-500/20 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <span className="text-lg">🔬</span>
            <div className="flex-1">
              <p className="text-sm font-medium text-life-text-primary">
                Auto-generated world: <span className="text-indigo-400">{dynamicProfile.name}</span>
              </p>
              <p className="text-xs mt-0.5 text-life-text-secondary">
                {dynamicProfile.type} — Habitability: {dynamicProfile.habitabilityScore}% — {dynamicProfile.keyFact}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* JWST Atmosphere Constraints Banner */}
      {jwstConstraints && currentStep > 0 && (
        <div className="mb-6 bg-cyan-500/5 border border-cyan-500/20 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <span className="text-lg mt-0.5">🔬</span>
            <div className="flex-1">
              <p className="text-sm font-medium text-life-text-primary">
                Based on JWST atmospheric data
              </p>
              {jwstMolecules.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {jwstMolecules.map(mol => (
                    <span key={mol} className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 font-medium">
                      {mol}
                    </span>
                  ))}
                </div>
              )}
              <p className="text-xs mt-2 text-life-text-secondary">
                {jwstConstraints.explanation}
              </p>
            </div>
          </div>
        </div>
      )}
      {!jwstConstraints && currentStep > 0 && world && (
        <div className="mb-6 bg-gray-500/5 border border-gray-500/10 rounded-xl p-3">
          <p className="text-xs text-center text-life-text-secondary">
            No JWST atmospheric data available for this world — all options are open for speculation.
          </p>
        </div>
      )}

      {/* Step Progress — visual icons */}
      <div className="flex items-center justify-center gap-1 mb-8">
        {alienSteps.map((s, i) => {
          const filled = i < filledSteps;
          const active = i === currentStep;
          const val = params[PARAM_KEYS[i]];
          const vis = val ? OPTION_VISUALS[val] : null;
          // For dynamic worlds, show planet emoji for world step
          const displayEmoji = (isDynamic && i === 0) ? "🔬" : (vis?.emoji || STEP_ICONS[i]);
          return (
            <div key={s.id} className="flex items-center gap-1">
              <button
                onClick={() => {
                  // For dynamic worlds, don't go back to world step
                  if (isDynamic && i === 0) return;
                  if (i <= filledSteps) setCurrentStep(i);
                }}
                className="flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg transition-all"
                style={{
                  background: active ? `${pageAccent}15` : "transparent",
                  border: active ? `2px solid ${pageAccent}40` : "2px solid transparent",
                  opacity: (isDynamic && i === 0) ? 0.6 : (i > filledSteps ? 0.3 : 1),
                }}
              >
                <span className="text-lg">{displayEmoji}</span>
                <span
                  className={`text-[9px] font-semibold uppercase tracking-wider${active ? "" : " text-life-text-secondary"}`}
                  style={active ? { color: pageAccent } : undefined}>
                  {STEP_LABELS[i]}
                </span>
              </button>
              {i < alienSteps.length - 1 && (
                <div
                  className={`w-4 h-0.5 rounded${filled ? "" : " bg-life-bg-tertiary"}`}
                  style={filled ? { background: pageAccent } : undefined}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Question */}
      <h2 className="text-2xl md:text-3xl font-bold mb-2 text-center" style={{ color: pageAccent }}>
        {step.question}
      </h2>
      <p className="text-sm text-center mb-6 opacity-50">
        Step {currentStep + 1} of {alienSteps.length}
      </p>

      {/* Options Grid */}
      <div className={isWorldStep
        ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        : "grid grid-cols-1 sm:grid-cols-2 gap-3"
      }>
        {options.map((opt) => {
          const selected = currentValue === opt.id;
          const vis = OPTION_VISUALS[opt.id] || { emoji: "❓", color: "#888" };
          const planetCfg = isWorldStep ? WORLD_PLANET_CONFIG[opt.id] : null;

          // Apply dynamic-world and JWST scientific guidance (soft constraints, no hard blocks)
          const dynamicAllowed =
            isDynamic && dynamicTraits && (
              (step.paramKey === "biochemistry" && dynamicTraits.biochemistry) ||
              (step.paramKey === "energy" && dynamicTraits.energy) ||
              (step.paramKey === "locomotion" && dynamicTraits.locomotion)
            );
          const isDynamicRecommended = Array.isArray(dynamicAllowed) ? dynamicAllowed.includes(opt.id) : false;
          const isDynamicConflict = Array.isArray(dynamicAllowed) ? !dynamicAllowed.includes(opt.id) : false;

          const isJwstRecommended = jwstConstraints && !isWorldStep && (
            (step.paramKey === "biochemistry" && jwstConstraints.allowedBiochemistry.includes(opt.id)) ||
            (step.paramKey === "energy" && jwstConstraints.allowedEnergy.includes(opt.id))
          );
          const isJwstConflict = !!(
            jwstConstraints && !isWorldStep && (
              (step.paramKey === "biochemistry" && !jwstConstraints.allowedBiochemistry.includes(opt.id)) ||
              (step.paramKey === "energy" && !jwstConstraints.allowedEnergy.includes(opt.id)) ||
              (step.paramKey === "locomotion" && jwstConstraints.blockedLocomotion.includes(opt.id))
            )
          );

          return (
            <button
              key={opt.id}
              onClick={() => handleSelect(opt.id)}
              className={`text-left rounded-xl border-2 transition-all overflow-hidden group hover:scale-[1.02]${selected ? "" : " bg-life-bg-secondary"}`}
              style={{
                ...(selected ? { background: `${vis.color}10` } : {}),
                borderColor: selected
                  ? vis.color
                  : isJwstConflict || isDynamicConflict
                    ? "rgba(248,113,113,0.45)"
                    : isJwstRecommended || isDynamicRecommended
                      ? `${vis.color}30`
                      : "transparent",
                boxShadow: selected ? `0 0 20px ${vis.color}25` : "none",
              }}
            >
              {/* World cards — show procedural planet + stats */}
              {isWorldStep && planetCfg ? (
                (() => { const profile = PLANET_PROFILES[opt.id]; return (
                <div className="flex flex-col p-4 gap-3">
                  <div className="flex items-center gap-4">
                    <div className="relative flex-shrink-0">
                      <ProceduralPlanet
                        name={opt.id}
                        type={planetCfg.type as import("@/lib/types").PlanetType}
                        temperature={planetCfg.temperature}
                        radius={planetCfg.radius}
                        displaySize={70}
                        animate={selected}
                      />
                      {selected && (
                        <div className="absolute inset-0 rounded-full"
                          style={{ boxShadow: `0 0 20px ${vis.color}50` }} />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div
                        className={`font-bold text-base${selected ? "" : " text-life-text-primary"}`}
                        style={selected ? { color: vis.color } : undefined}>
                        {opt.label}
                      </div>
                      <div className="text-[10px] text-gray-500">{profile?.system} · {profile?.type}</div>
                      {profile && (
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className="text-[10px] text-gray-500">Habitability</span>
                          <div className="flex-1 h-1.5 rounded-full bg-gray-800 overflow-hidden">
                            <div className="h-full rounded-full transition-all" style={{
                              width: `${profile.habitabilityScore}%`,
                              background: profile.habitabilityScore >= 70 ? "var(--color-life-accent-teal)" : profile.habitabilityScore >= 50 ? "#ffbe0b" : "#ff6b35",
                            }} />
                          </div>
                          <span className="text-[10px] font-mono font-bold" style={{
                            color: profile.habitabilityScore >= 70 ? "var(--color-life-accent-teal)" : profile.habitabilityScore >= 50 ? "#ffbe0b" : "#ff6b35",
                          }}>{profile.habitabilityScore}%</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <p className="text-[11px] text-gray-500 leading-relaxed">{opt.description}</p>

                  {/* Stats bars */}
                  {profile && (
                    <div className="space-y-1.5">
                      {profile.stats.slice(0, 4).map(stat => (
                        <div key={stat.label} className="flex items-center gap-2" title={stat.tooltip}>
                          <span className="text-[9px] text-gray-500 w-16 text-right flex-shrink-0">{stat.label}</span>
                          <div className="flex-1 h-1 rounded-full bg-gray-800 overflow-hidden">
                            <div className="h-full rounded-full" style={{
                              width: `${stat.value}%`,
                              background: vis.color,
                              opacity: 0.7,
                            }} />
                          </div>
                          <span className="text-[8px] text-gray-600 w-16 flex-shrink-0">{stat.display}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Elements + Energy chips */}
                  {profile && (
                    <div className="flex flex-wrap gap-1">
                      {profile.elements.slice(0, 4).map(el => (
                        <span key={el} className="text-[8px] px-1.5 py-0.5 rounded-full" style={{ background: `${vis.color}12`, color: `${vis.color}cc` }}>{el}</span>
                      ))}
                      {profile.energySources.map(src => (
                        <span key={src} className="text-[8px] px-1.5 py-0.5 rounded-full bg-amber-900/20 text-amber-400/80">{src}</span>
                      ))}
                    </div>
                  )}

                  {/* Key fact */}
                  {profile && (
                    <div className="text-[9px] text-gray-400 italic border-l-2 pl-2" style={{ borderColor: `${vis.color}40` }}>
                      {profile.keyFact}
                    </div>
                  )}
                </div>
                ); })()
              ) : (
                /* Trait cards — emoji + info */
                <div className="flex items-start gap-3 p-4">
                  <div className="flex-shrink-0 w-12 h-12 rounded-lg flex items-center justify-center text-2xl"
                    style={{ background: `${vis.color}12` }}>
                    {vis.emoji}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <span
                        className={`font-semibold text-sm${selected ? "" : " text-life-text-primary"}`}
                        style={selected ? { color: vis.color } : undefined}>
                        {opt.label}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {isDynamicRecommended && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-300">Physics</span>
                        )}
                        {isDynamicConflict && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-red-500/10 text-red-300">speculative</span>
                        )}
                        {isJwstRecommended && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400">JWST</span>
                        )}
                        {isJwstConflict && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-red-500/10 text-red-400">evidence conflict</span>
                        )}
                        <span className="text-[10px] px-1.5 py-0.5 rounded font-mono"
                          style={{
                            background: opt.plausibilityModifier >= 0 ? `${vis.color}15` : "rgba(255,100,100,0.1)",
                            color: opt.plausibilityModifier >= 0 ? vis.color : "#ff6b6b",
                          }}>
                          {opt.plausibilityModifier >= 0 ? "+" : ""}{opt.plausibilityModifier}
                        </span>
                      </div>
                    </div>
                    <p className="text-[11px] text-gray-500 leading-relaxed">{opt.description}</p>
                  </div>
                  {/* Selection indicator */}
                  {selected && (
                    <div className="flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center mt-1"
                      style={{ background: vis.color }}>
                      <span className="text-[10px] text-black font-bold">✓</span>
                    </div>
                  )}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Current selections — compact chips */}
      {filledSteps > 0 && (
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <span className="text-[10px] uppercase tracking-wider text-gray-600">Selected:</span>
          {PARAM_KEYS.map((key, i) => {
            const val = params[key];
            if (!val) return null;
            // For dynamic world, show custom chip
            if (isDynamic && key === "world") {
              return (
                <span
                  key={key}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium"
                  style={{ background: "rgba(99,102,241,0.15)", color: "#818cf8", border: "1px solid rgba(99,102,241,0.2)" }}
                >
                  <span>🔬</span>
                  {dynamicProfile?.name || val}
                </span>
              );
            }
            const vis = OPTION_VISUALS[val];
            const stepDef = alienSteps.find((s) => s.paramKey === key);
            const opt = stepDef?.options.find((o) => o.id === val);
            return (
              <button
                key={key}
                onClick={() => setCurrentStep(i)}
                className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium transition-all hover:opacity-80"
                style={{ background: `${vis?.color || "#888"}15`, color: vis?.color || "#888", border: `1px solid ${vis?.color || "#888"}20` }}
              >
                <span>{vis?.emoji}</span>
                {opt?.label || val}
              </button>
            );
          })}
        </div>
      )}

      {/* Navigation */}
      <div className="flex justify-between mt-8">
        <button
          onClick={() => {
            if (currentStep > 0) {
              // For dynamic worlds, don't go back to step 0
              if (isDynamic && currentStep === 1) return;
              setCurrentStep((s) => s - 1);
            }
          }}
          disabled={currentStep === 0 || (isDynamic && currentStep === 1)}
          className="px-6 py-2.5 rounded-xl font-medium transition-all disabled:opacity-20 bg-life-bg-tertiary text-life-text-primary"
        >
          ← Back
        </button>
        <button
          onClick={handleNext}
          disabled={!canGoNext}
          className={`px-8 py-2.5 rounded-xl font-semibold transition-all disabled:opacity-20 hover:scale-105${canGoNext ? "" : " bg-life-bg-tertiary"}`}
          style={{
            ...(canGoNext ? { background: pageAccent } : {}),
            color: "#0a0a1a",
            boxShadow: canGoNext ? `0 0 20px ${pageAccent}30` : "none",
          }}
        >
          {isLastStep ? "🎨 Generate Your Alien" : "Next →"}
        </button>
      </div>
    </div>
  );
}

export default function DesignYourAlienPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-[50vh]">
        <p className="text-life-text-secondary">Loading alien designer...</p>
      </div>
    }>
      <DesignYourAlienContent />
    </Suspense>
  );
}
