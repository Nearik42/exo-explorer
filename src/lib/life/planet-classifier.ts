/**
 * Planet Classification System
 * 
 * Classifies any exoplanet into one of 15 archetypes based on physical parameters.
 * Each archetype maps to visual templates, physics defaults, and prompt descriptions.
 * 
 * Data sources: NASA Exoplanet Archive (mass, radius, temperature, star type)
 * Fallback: reasonable estimates from available parameters
 */

// ─── Types ───────────────────────────────────────────────────────────────────

export type PlanetClass =
  | "ICE_MOON_SUBSURFACE"    // Europa, Enceladus, Ganymede
  | "METHANE_WORLD"          // Titan
  | "DESERT_ROCKY"           // Mars
  | "TIDALLY_LOCKED_ROCKY"   // TRAPPIST-1e, Proxima-b (M-dwarf HZ)
  | "WARM_ROCKY_KSTAR"       // Kepler-442b (K-star HZ)
  | "HYCEAN_OCEAN"           // K2-18b (H2 atmosphere + ocean)
  | "HOT_JUPITER"            // WASP-39b, HD 209458b
  | "LAVA_WORLD"             // 55 Cancri e, Kepler-10b
  | "ICE_GIANT"              // Uranus/Neptune analogs
  | "GAS_GIANT"              // Jupiter/Saturn analogs
  | "SUPER_EARTH_TEMPERATE"  // Kepler-22b, Kepler-62f
  | "WATER_WORLD"            // Full ocean, no land
  | "ROGUE_PLANET"           // No star, internal heat only
  | "THIN_ATMOSPHERE_ROCKY"  // Mercury analog
  | "DENSE_ATMOSPHERE"       // Venus analog

export interface PlanetData {
  name: string;
  /** Earth masses (null if unknown) */
  massEarth?: number | null;
  /** Earth radii (null if unknown) */
  radiusEarth?: number | null;
  /** Equilibrium temperature in Kelvin (null if unknown) */
  tempK?: number | null;
  /** Host star effective temperature in Kelvin */
  starTempK?: number | null;
  /** Spectral type string e.g. "M3 V", "G2 V", "K2 V" */
  starType?: string | null;
  /** Semi-major axis in AU */
  orbitalDistAU?: number | null;
  /** Is this a moon? */
  isMoon?: boolean;
  /** Parent body name (for moons) */
  parentBody?: string | null;
  /** Known atmosphere composition hints */
  atmosphereHints?: string[];
}

export interface ClassifiedPlanet extends PlanetData {
  class: PlanetClass;
  /** Computed surface gravity in Earth g */
  gravity: number;
  /** Estimated temperature range [min, max] in K */
  tempRange: [number, number];
  /** Whether tidally locked to star */
  tidallyLocked: boolean;
  /** Star color descriptor */
  starColor: StarColor;
}

export interface StarColor {
  type: "M" | "K" | "G" | "F" | "A" | "B" | "unknown";
  colorName: string;    // "deep red", "orange", "yellow-white", etc.
  lightDesc: string;    // "dim crimson light", "warm amber light", etc.
  hexPrimary: string;   // for UI gradients
}

// ─── Star Classification ─────────────────────────────────────────────────────

export function classifyStar(starTempK?: number | null, starType?: string | null): StarColor {
  // From spectral type string
  const spec = starType?.charAt(0)?.toUpperCase();
  if (spec === "M" || (starTempK && starTempK < 3700)) {
    return { type: "M", colorName: "deep red", lightDesc: "dim crimson light from a red dwarf star", hexPrimary: "#cc3333" };
  }
  if (spec === "K" || (starTempK && starTempK >= 3700 && starTempK < 5200)) {
    return { type: "K", colorName: "warm orange", lightDesc: "warm amber-orange light from a K-type star", hexPrimary: "#e68a00" };
  }
  if (spec === "G" || (starTempK && starTempK >= 5200 && starTempK < 6000)) {
    return { type: "G", colorName: "yellow-white", lightDesc: "bright yellow-white sunlight similar to Earth", hexPrimary: "#fff4cc" };
  }
  if (spec === "F" || (starTempK && starTempK >= 6000 && starTempK < 7500)) {
    return { type: "F", colorName: "white", lightDesc: "intense white light from a hot F-type star", hexPrimary: "#ffffff" };
  }
  if (spec === "A" || spec === "B" || (starTempK && starTempK >= 7500)) {
    return { type: "A", colorName: "blue-white", lightDesc: "harsh blue-white light with strong UV radiation", hexPrimary: "#aaccff" };
  }
  return { type: "unknown", colorName: "pale", lightDesc: "dim ambient light", hexPrimary: "#cccccc" };
}

// ─── Gravity Calculation ─────────────────────────────────────────────────────

export function computeGravity(massEarth?: number | null, radiusEarth?: number | null): number {
  if (massEarth && radiusEarth && radiusEarth > 0) {
    return massEarth / (radiusEarth * radiusEarth);
  }
  // Estimate from radius using mass-radius relation
  if (radiusEarth) {
    const estMass = radiusEarth < 1.5 ? Math.pow(radiusEarth, 3.7) : Math.pow(radiusEarth, 2.1);
    return estMass / (radiusEarth * radiusEarth);
  }
  if (massEarth) {
    const estRadius = massEarth < 2 ? Math.pow(massEarth, 0.27) : Math.pow(massEarth, 0.48);
    return massEarth / (estRadius * estRadius);
  }
  return 1.0; // Earth default
}

// ─── Tidal Locking Estimate ──────────────────────────────────────────────────

export function estimateTidalLock(orbitalDistAU?: number | null, starTempK?: number | null): boolean {
  if (!orbitalDistAU || !starTempK) return false;
  // M-dwarfs: HZ planets very close → likely tidally locked
  if (starTempK < 3700 && orbitalDistAU < 0.3) return true;
  // K-dwarfs: possibly locked if very close
  if (starTempK < 5200 && orbitalDistAU < 0.15) return true;
  return false;
}

// ─── Temperature Estimation ──────────────────────────────────────────────────

export function estimateTemp(data: PlanetData): [number, number] {
  if (data.tempK) {
    // ±30K range for day/night variation
    const variation = data.isMoon ? 20 : 30;
    return [data.tempK - variation, data.tempK + variation];
  }
  // Estimate from star + distance
  if (data.starTempK && data.orbitalDistAU) {
    const starR = data.starTempK > 5000 ? 1.0 : data.starTempK > 3700 ? 0.6 : 0.3;
    const teq = data.starTempK * Math.sqrt(starR / (2 * data.orbitalDistAU));
    return [teq - 30, teq + 30];
  }
  return [250, 310]; // temperate default
}

// ─── Main Classification ─────────────────────────────────────────────────────

export function classifyPlanet(data: PlanetData): ClassifiedPlanet {
  const gravity = computeGravity(data.massEarth, data.radiusEarth);
  const starColor = classifyStar(data.starTempK, data.starType);
  const tidallyLocked = estimateTidalLock(data.orbitalDistAU, data.starTempK);
  const tempRange = estimateTemp(data);
  const avgTemp = (tempRange[0] + tempRange[1]) / 2;
  const mass = data.massEarth ?? (data.radiusEarth ? Math.pow(data.radiusEarth, 2.5) : 1);
  const radius = data.radiusEarth ?? 1;

  let cls: PlanetClass;

  // ── Classification Decision Tree ──

  // 1. Moons
  if (data.isMoon) {
    if (avgTemp < 150 && radius < 0.6) {
      cls = "ICE_MOON_SUBSURFACE";
    } else if (data.atmosphereHints?.some(a => a.includes("methane") || a.includes("nitrogen")) && avgTemp < 120) {
      cls = "METHANE_WORLD";
    } else {
      cls = "ICE_MOON_SUBSURFACE"; // default for moons
    }
  }
  // 2. Rogue planets (no star data)
  else if (!data.starTempK && !data.orbitalDistAU) {
    cls = "ROGUE_PLANET";
  }
  // 3. Lava worlds (extreme heat, rocky)
  else if (avgTemp > 1500 && radius < 3) {
    cls = "LAVA_WORLD";
  }
  // 4. Hot Jupiters (gas giants, hot)
  else if (radius > 6 && avgTemp > 800) {
    cls = "HOT_JUPITER";
  }
  // 5. Gas Giants (large, cooler)
  else if (radius > 8 || (mass > 50 && radius > 5)) {
    cls = "GAS_GIANT";
  }
  // 6. Ice Giants
  else if (radius > 3.5 && radius <= 8 && avgTemp < 200) {
    cls = "ICE_GIANT";
  }
  // 7. Dense atmosphere Venus-analog
  else if (avgTemp > 600 && avgTemp <= 1500 && radius < 3) {
    cls = "DENSE_ATMOSPHERE";
  }
  // 8. Thin atmosphere Mercury-analog (very hot or very close, small)
  else if (avgTemp > 400 && avgTemp <= 600 && radius < 1.5) {
    cls = "THIN_ATMOSPHERE_ROCKY";
  }
  // 9. Temperate zone planets (200-350K)
  else if (avgTemp >= 200 && avgTemp <= 350) {
    // Sub-classify temperate planets
    if (data.atmosphereHints?.includes("H2") || (radius > 2 && mass > 5)) {
      cls = "HYCEAN_OCEAN";
    } else if (tidallyLocked && starColor.type === "M") {
      cls = "TIDALLY_LOCKED_ROCKY";
    } else if (starColor.type === "K") {
      cls = "WARM_ROCKY_KSTAR";
    } else if (radius > 1.5 && mass > 3) {
      cls = "WATER_WORLD";
    } else if (radius > 1.3) {
      cls = "SUPER_EARTH_TEMPERATE";
    } else {
      cls = "SUPER_EARTH_TEMPERATE";
    }
  }
  // 10. Cold rocky (Mars-like)
  else if (avgTemp < 200 && radius < 2) {
    cls = "DESERT_ROCKY";
  }
  // 11. Cold super-earth
  else if (avgTemp < 200 && radius >= 2 && radius <= 3.5) {
    cls = "ICE_GIANT"; // miniNeptune territory
  }
  // Fallback
  else {
    cls = "SUPER_EARTH_TEMPERATE";
  }

  return { ...data, class: cls, gravity, tempRange, tidallyLocked, starColor };
}
