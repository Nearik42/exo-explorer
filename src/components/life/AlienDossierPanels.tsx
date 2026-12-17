"use client";

import { cleanDynamicText } from "@/lib/life/world-display";
import type { EnvironmentConstraints } from "@/lib/life/environment-engine";
import { ACCENT_TEAL, ACCENT_MAGENTA } from "@/data/life/themes";

export interface AlienLorePanelData {
  name: string;
  nickname: string;
  summary: string;
  habitat: string;
  biology: string;
  behavior: string;
  funFact: string;
}

export interface AlienTraitCompatibility {
  trait: string;
  value: string;
  compatible: string;
  explanation: string;
  adaptation: string;
}

export interface AlienScienceFeedback {
  level: "grounded" | "speculative" | "highly-speculative";
  conflictPoints: number;
  summary: string;
  warnings: string[];
  recommendations: Array<{ trait: string; suggested: string[]; reason: string }>;
  dynamicWorldType: string | null;
  hasJwstContext: boolean;
}

interface AlienDossierPanelsProps {
  accent: string;
  worldLabel: string;
  lore: AlienLorePanelData | null;
  traitCompat: AlienTraitCompatibility[];
  scienceFeedback: AlienScienceFeedback | null;
  environment: EnvironmentConstraints | Record<string, any> | null;
}

function kelvinToCelsius(k: number): number {
  return Math.round((k - 273.15) * 10) / 10;
}

// Normalize environment from batch-script format to engine format
function normalizeEnv(raw: Record<string, any> | null): EnvironmentConstraints | null {
  if (!raw) return null;
  if (raw.surfaceTempK && Array.isArray(raw.surfaceTempK)) return raw as EnvironmentConstraints;
  
  let tempMin = 200, tempMax = 300;
  if (raw.tempRange) {
    const m = String(raw.tempRange).match(/-?\d+\.?\d*/g);
    if (m && m.length >= 2) {
      tempMin = parseFloat(m[0]) + 273; tempMax = parseFloat(m[1]) + 273;
    } else if (m && m.length === 1) {
      // Single temp like "~230°C" — create a ±20K range around it
      const t = parseFloat(m[0]) + 273;
      tempMin = t - 20; tempMax = t + 20;
    }
  }
  let pressure = 1;
  if (raw.pressure) {
    const pNum = String(raw.pressure).match(/(\d+\.?\d*)\s*atm/);
    if (pNum) pressure = parseFloat(pNum[1]);
    else if (/high|extreme/i.test(raw.pressure)) pressure = 2;
    else if (/low|vacuum|near/i.test(raw.pressure)) pressure = 0.01;
  }
  let gravity = 1;
  if (raw.gravity) { const g = String(raw.gravity).match(/(\d+\.?\d*)/); if (g) gravity = parseFloat(g[1]); }
  const lightKeys: Record<string, EnvironmentConstraints["lightLevel"]> = { none: "none", dim: "dim", low: "dim", moderate: "moderate", bright: "bright", intense: "bright", extreme: "extreme-uv" };
  let lightLevel: EnvironmentConstraints["lightLevel"] = "moderate";
  if (raw.light) { for (const [k, v] of Object.entries(lightKeys)) { if (String(raw.light).toLowerCase().includes(k)) { lightLevel = v; break; } } }
  const radKeys: Record<string, string> = { low: "moderate", moderate: "moderate", high: "high", extreme: "extreme" };
  let radiationLevel = "moderate";
  if (raw.radiation) { for (const [k, v] of Object.entries(radKeys)) { if (String(raw.radiation).toLowerCase().includes(k)) { radiationLevel = v; break; } } }
  return {
    gravity, surfaceTempK: [tempMin, tempMax] as [number, number], pressureAtm: pressure,
    lightLevel, medium: raw.medium || "unknown", radiationLevel,
    bodyFluidType: "unknown" as any, metabolismRate: "unknown" as any, maxCreatureSize: "unknown" as any,
    environmentDescription: raw.desc || raw.environmentDescription || "",
  } as EnvironmentConstraints;
}

function lightContext(level: EnvironmentConstraints["lightLevel"]): { label: string; approx: string } {
  const map: Record<EnvironmentConstraints["lightLevel"], { label: string; approx: string }> = {
    none: { label: "No sunlight", approx: "~0 W/m² (subsurface / fully dark)" },
    dim: { label: "Very dim", approx: "~1-30 W/m² (twilight, under ice/haze)" },
    moderate: { label: "Moderate", approx: "~100-600 W/m² (habitable surface-like)" },
    bright: { label: "Bright", approx: "~700-1400 W/m² (high surface irradiance)" },
    "extreme-uv": { label: "Extreme UV", approx: "very high UV flux (surface sterilization risk)" },
  };
  return map[level];
}

export default function AlienDossierPanels({
  accent,
  worldLabel,
  lore,
  traitCompat,
  scienceFeedback,
  environment: rawEnvironment,
}: AlienDossierPanelsProps) {
  const environment = normalizeEnv(rawEnvironment);
  return (
    <>
      {lore && (
        <div className={`rounded-xl p-4 space-y-3 bg-[image:linear-gradient(135deg,var(--color-life-bg-secondary),${accent}08)]`} style={{ border: `1px solid ${accent}25` }}>
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-lg font-bold" style={{ color: accent }}>{cleanDynamicText(lore.name)}</h2>
              <p className="text-xs text-gray-500 italic">&quot;{cleanDynamicText(lore.nickname)}&quot;</p>
            </div>
            <span className="text-2xl">🧬</span>
          </div>
          <p className="text-[15px] text-gray-300 leading-relaxed">{cleanDynamicText(lore.summary)}</p>
        </div>
      )}

      {lore?.habitat && (
        <div className="rounded-xl p-4 space-y-2 bg-life-bg-secondary" style={{ border: `1px solid ${accent}15` }}>
          <h2 className="text-base font-bold uppercase tracking-wider" style={{ color: accent }}>📍 Habitat</h2>
          <p className="text-sm text-gray-300 leading-relaxed">{cleanDynamicText(lore.habitat)}</p>
        </div>
      )}

      {lore?.biology && (
        <div className="rounded-xl p-4 space-y-2 bg-life-bg-secondary" style={{ border: `1px solid ${accent}15` }}>
          <h2 className="text-base font-bold uppercase tracking-wider" style={{ color: accent }}>🔬 Biology</h2>
          <p className="text-sm text-gray-300 leading-relaxed">{cleanDynamicText(lore.biology)}</p>
        </div>
      )}

      {lore?.behavior && (
        <div className="rounded-xl p-4 space-y-2 bg-life-bg-secondary" style={{ border: `1px solid ${accent}15` }}>
          <h2 className="text-base font-bold uppercase tracking-wider" style={{ color: accent }}>🏃 Behavior</h2>
          <p className="text-sm text-gray-300 leading-relaxed">{cleanDynamicText(lore.behavior)}</p>
        </div>
      )}

      {lore?.funFact && (
        <div className="rounded-xl p-3 flex gap-2 items-start" style={{ background: `${accent}08`, border: `1px solid ${accent}15` }}>
          <span className="text-lg">💡</span>
          <p className="text-sm text-gray-300 italic leading-relaxed">{cleanDynamicText(lore.funFact)}</p>
        </div>
      )}

      {traitCompat.length > 0 && (
        <div className="rounded-xl p-4 space-y-2 bg-life-bg-secondary" style={{ border: `1px solid ${accent}15` }}>
          <h2 className="text-sm font-bold uppercase tracking-wider" style={{ color: accent }}>⚖️ Trait Compatibility</h2>
          {traitCompat.map((tc, i) => {
            const compatColor = tc.compatible === "ideal" ? ACCENT_TEAL : tc.compatible === "plausible" ? "#90be6d" : tc.compatible === "unusual" ? "#ffbe0b" : ACCENT_MAGENTA;
            const compatIcon = tc.compatible === "ideal" ? "✅" : tc.compatible === "plausible" ? "👍" : tc.compatible === "unusual" ? "⚠️" : "❌";
            return (
              <div key={i} className="rounded-lg p-2" style={{ background: "rgba(255,255,255,0.02)" }}>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs">{compatIcon}</span>
                  <span className="text-sm font-semibold text-life-text-primary">{tc.trait}: {tc.value}</span>
                  <span className="text-[10px] px-1.5 rounded font-bold" style={{ background: `${compatColor}20`, color: compatColor }}>{tc.compatible}</span>
                </div>
                <p className="text-[11px] text-gray-400">{tc.explanation}</p>
                {tc.compatible !== "ideal" && <p className="text-[11px] mt-0.5" style={{ color: accent }}>↪ {tc.adaptation}</p>}
              </div>
            );
          })}
        </div>
      )}

      {scienceFeedback && (
        <div className="rounded-xl p-4 space-y-2 bg-life-bg-secondary" style={{ border: `1px solid ${accent}15` }}>
          <h2 className="text-sm font-bold uppercase tracking-wider" style={{ color: accent }}>🧠 Scientific Context</h2>
          <div className="flex items-center gap-2 text-[11px]">
            <span
              className="px-2 py-0.5 rounded-full font-semibold"
              style={{
                background:
                  scienceFeedback.level === "grounded"
                    ? "rgba(16,185,129,0.15)"
                    : scienceFeedback.level === "speculative"
                      ? "rgba(245,158,11,0.15)"
                      : "rgba(239,68,68,0.15)",
                color:
                  scienceFeedback.level === "grounded"
                    ? "#10b981"
                    : scienceFeedback.level === "speculative"
                      ? "#f59e0b"
                      : "#ef4444",
              }}
            >
              {scienceFeedback.level}
            </span>
            <span className="text-gray-400">conflict points: {scienceFeedback.conflictPoints}</span>
            {scienceFeedback.dynamicWorldType && (
              <span className="text-indigo-300">dynamic world: {scienceFeedback.dynamicWorldType}</span>
            )}
            {scienceFeedback.hasJwstContext && <span className="text-cyan-300">JWST context active</span>}
          </div>
          <p className="text-sm text-gray-300 leading-relaxed">{scienceFeedback.summary}</p>
          {scienceFeedback.warnings.length > 0 && (
            <div className="space-y-1">
              {scienceFeedback.warnings.map((w, i) => (
                <p key={i} className="text-[11px] text-amber-300/90">• {w}</p>
              ))}
            </div>
          )}
          {scienceFeedback.recommendations.length > 0 && (
            <div className="space-y-1">
              {scienceFeedback.recommendations.map((r, i) => (
                <p key={`${r.trait}-${i}`} className="text-[11px] text-gray-400">
                  ↪ {r.trait}: {r.suggested.join(", ")} ({r.reason})
                </p>
              ))}
            </div>
          )}
        </div>
      )}

      {environment && (
        <div className="rounded-xl p-4 space-y-3 bg-life-bg-secondary" style={{ border: `1px solid ${accent}15` }}>
          <h2 className="text-sm font-bold uppercase tracking-wider" style={{ color: accent }}>
            🌡️ Environment Snapshot ({worldLabel})
          </h2>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg p-3" style={{ background: "rgba(255,255,255,0.03)" }}>
              <div className="text-[10px] text-gray-500">🌡️ Temperature</div>
              <div className="text-sm font-mono text-white">
                {kelvinToCelsius(environment.surfaceTempK[0])}°C to {kelvinToCelsius(environment.surfaceTempK[1])}°C
              </div>
              <div className="text-[10px] font-mono text-gray-500">
                ({environment.surfaceTempK[0]}–{environment.surfaceTempK[1]} K)
              </div>
              <div className={`text-[11px] mt-1 ${(() => {
                const avg = (kelvinToCelsius(environment.surfaceTempK[0]) + kelvinToCelsius(environment.surfaceTempK[1])) / 2;
                const diff = Math.abs(avg - 15);
                return diff < 20 ? "text-emerald-400" : diff < 100 ? "text-amber-400" : "text-red-400";
              })()}`}>
                {(() => {
                  const avg = (kelvinToCelsius(environment.surfaceTempK[0]) + kelvinToCelsius(environment.surfaceTempK[1])) / 2;
                  const diff = Math.round(avg - 15);
                  if (Math.abs(diff) < 5) return "🌍 Similar to Earth average (15°C)";
                  return diff > 0 ? `🌍 ${diff}°C warmer than Earth average (15°C)` : `🌍 ${Math.abs(diff)}°C colder than Earth average (15°C)`;
                })()}
              </div>
            </div>
            <div className="rounded-lg p-3" style={{ background: "rgba(255,255,255,0.03)" }}>
              <div className="text-[10px] text-gray-500">⚖️ Pressure</div>
              <div className="text-sm font-mono text-white">{environment.pressureAtm} atm</div>
              <div className={`text-[11px] mt-1 ${
                Math.abs(environment.pressureAtm - 1) < 0.3 ? "text-emerald-400" : Math.abs(environment.pressureAtm - 1) < 2 ? "text-amber-400" : "text-red-400"
              }`}>
                {environment.pressureAtm === 1 ? "🌍 Same as Earth sea level" :
                 environment.pressureAtm > 1 ? `🌍 ${Math.round(environment.pressureAtm * 10) / 10}× Earth sea level` :
                 `🌍 ${Math.round(environment.pressureAtm * 100)}% of Earth sea level`}
              </div>
            </div>
            <div className="rounded-lg p-3" style={{ background: "rgba(255,255,255,0.03)" }}>
              <div className="text-[10px] text-gray-500">🏋️ Gravity</div>
              <div className="text-sm font-mono text-white">{environment.gravity}g</div>
              <div className={`text-[11px] mt-1 ${
                Math.abs(environment.gravity - 1) < 0.2 ? "text-emerald-400" : Math.abs(environment.gravity - 1) < 1 ? "text-amber-400" : "text-red-400"
              }`}>
                🌍 {environment.gravity === 1 ? "Same as Earth" :
                 `${Math.round(environment.gravity * 10) / 10}× Earth — you\u0027d weigh ${Math.round(70 * environment.gravity)}kg here (70kg on Earth)`}
              </div>
              <div className="text-[11px] text-gray-400 mt-0.5">
                {environment.gravity > 1.5 ? "Compact, robust morphologies favored" : environment.gravity > 1 ? "Slightly stockier builds favored" : environment.gravity < 0.5 ? "Larger or delicate forms possible" : "Similar body plans to Earth life possible"}
              </div>
            </div>
            <div className="rounded-lg p-3" style={{ background: "rgba(255,255,255,0.03)" }}>
              <div className="text-[10px] text-gray-500">☀️ Light Intensity</div>
              <div className="text-sm text-white">{lightContext(environment.lightLevel).label}</div>
              <div className="text-[11px] text-gray-400">{lightContext(environment.lightLevel).approx}</div>
              <div className={`text-[11px] mt-1 ${
                environment.lightLevel === "moderate" ? "text-emerald-400" : environment.lightLevel === "dim" || environment.lightLevel === "bright" ? "text-amber-400" : "text-red-400"
              }`}>
                🌍 {environment.lightLevel === "moderate" ? "Similar to Earth surface" :
                 environment.lightLevel === "none" ? "No sunlight — very different from Earth" :
                 environment.lightLevel === "dim" ? "Much dimmer than Earth surface" :
                 environment.lightLevel === "bright" ? "Brighter than Earth surface" :
                 "Extreme UV — lethal for unshielded Earth life"}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-3 pt-1">
            <span className="text-xs px-2 py-1 rounded-md bg-white/5 text-gray-300">
              💧 Medium: {environment.medium.replace(/-/g, " ")}
            </span>
            <span className="text-xs px-2 py-1 rounded-md bg-white/5 text-gray-300">
              ☢️ Radiation: {environment.radiationLevel}
            </span>
            {"tidallyLocked" in environment && (environment as any).tidallyLocked && (
              <span className="text-xs px-2 py-1 rounded-md bg-purple-500/15 text-purple-300 border border-purple-500/20">
                🔒 Tidally Locked
              </span>
            )}
          </div>
          {"tidalLockingInfo" in environment && (environment as any).tidalLockingInfo && (
            <div className="rounded-lg p-3 mt-2" style={{ background: "rgba(139,92,246,0.05)", border: "1px solid rgba(139,92,246,0.15)" }}>
              <p className="text-[11px] text-purple-300/90 leading-relaxed">
                🔒 {(environment as any).tidalLockingInfo}
              </p>
              {(environment as any).terminatorTemp && (
                <div className="flex gap-4 mt-2 text-[11px]">
                  <span className="text-red-400">☀️ Dayside: {Math.round((environment as any).daysideTemp - 273)}°C</span>
                  <span className="text-purple-300">🌗 Terminator: {Math.round((environment as any).terminatorTemp[0] - 273)}°C to {Math.round((environment as any).terminatorTemp[1] - 273)}°C</span>
                  <span className="text-blue-400">🌑 Nightside: {Math.round((environment as any).nightsideTemp - 273)}°C</span>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </>
  );
}
