/**
 * Earth-anchor comparisons for the Environment Card (WP 4A.3) — the NASA Eyes on
 * Exoplanets edutainment pattern: every raw number gets a vivid, physically
 * grounded comparison to something on Earth. Pure functions, ranges not
 * per-world hardcoding, so dynamic (non-curated) worlds get anchors too.
 */

import type { EnvironmentConstraints } from "./environment-engine";

export function temperatureAnchor(minK: number, maxK: number): string {
  const avg = (minK + maxK) / 2;
  const spread = maxK - minK;
  const rangeNote = spread > 60
    ? ` (swings from ${Math.round(minK - 273)}°C to ${Math.round(maxK - 273)}°C)`
    : "";

  if (avg < 77) return `Colder than liquid nitrogen (-196°C) — colder than anywhere on Earth${rangeNote}.`;
  if (avg < 184) return `Colder than Antarctica's coldest recorded temperature (-89°C)${rangeNote}.`;
  if (avg < 273) return `Below freezing everywhere — like a deep Earth winter or a polar ice cap${rangeNote}.`;
  if (avg < 298) return `Close to a comfortable Earth room temperature${rangeNote}.`;
  if (avg < 313) return `Like a hot summer day on Earth${rangeNote}.`;
  if (avg < 373) return `Hot enough to feel like a sauna — nearing water's boiling point${rangeNote}.`;
  if (avg < 600) return `Hotter than boiling water — nothing liquid survives at the surface${rangeNote}.`;
  if (avg < 1811) return `Hot enough to melt lead and glow red-hot${rangeNote}.`;
  return `Hot enough to melt or vaporize rock${rangeNote}.`;
}

// Barometric approximation: altitude_km = -H * ln(atm), scale height H=7km —
// a simplified constant (Earth's real scale height varies 6-8.5km by layer),
// tuned to land close to standard-atmosphere reference points (e.g. ~0.006 atm
// ≈ 36 km, close to the real ~35 km stratosphere figure at that pressure).
const SCALE_HEIGHT_KM = 7;

export function pressureAnchor(atm: number): string {
  if (atm <= 0) return "Essentially a vacuum — no meaningful atmosphere.";
  if (atm < 1) {
    const altitudeKm = Math.round(-SCALE_HEIGHT_KM * Math.log(atm));
    const pct = atm * 100;
    const pctStr = pct < 1 ? `${pct.toFixed(2)}%` : `${Math.round(pct)}%`;
    return `${pctStr} of Earth's air pressure — like Earth's atmosphere at roughly ${altitudeKm} km altitude.`;
  }
  if (atm < 1.5) return "Close to Earth's sea-level pressure.";
  // ~10 m of water column per additional atm past the surface.
  const depthM = Math.round((atm - 1) * 10);
  return `Crushing pressure — equivalent to roughly ${depthM.toLocaleString()} m deep in Earth's oceans.`;
}

export function gravityAnchor(g: number): string {
  if (g < 0.05) return "You'd float almost weightlessly — a gentle push could send you drifting.";
  if (g < 1) {
    const jumpMultiplier = 1 / g;
    return `You could jump about ${jumpMultiplier.toFixed(1)}× higher than on Earth.`;
  }
  if (g < 1.15) return "Very close to Earth-normal gravity — you'd barely notice the difference.";
  return `You'd weigh about ${g.toFixed(1)}× as much — standing up would take real effort.`;
}

export function lightAnchor(level: EnvironmentConstraints["lightLevel"]): string {
  switch (level) {
    case "none":
      return "No sunlight ever reaches here — permanent darkness.";
    case "dim":
      return "Only a dim, reddish glow reaches the surface — like a deep, unending twilight.";
    case "moderate":
      return "Daylight roughly like an overcast day on Earth.";
    case "bright":
      return "Bright, direct starlight — comparable to a clear day on Earth.";
    case "extreme-uv":
      return "Intense, UV-heavy starlight strong enough to damage unprotected life within minutes.";
  }
}

const MEDIUM_LABELS: Record<EnvironmentConstraints["medium"], string> = {
  "liquid-water": "Liquid water ocean or surface",
  "liquid-methane": "Liquid methane/ethane lakes and rivers",
  "dense-atmosphere": "Thick, high-pressure atmosphere",
  "thin-atmosphere": "Thin, wispy atmosphere over exposed surface",
  "vacuum-surface": "Airless surface exposed to space",
};

export function mediumLabel(medium: EnvironmentConstraints["medium"]): string {
  return MEDIUM_LABELS[medium];
}
