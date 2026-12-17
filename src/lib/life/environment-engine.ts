/**
 * Environment Engine — deterministic physics constraints from planet data.
 * No API calls, no hallucination risk. Pure TypeScript.
 *
 * WP 4A.2: single canonical derivation path. Every world — curated hero world
 * or dynamic NASA-catalog planet — goes through the same physics estimation
 * (computeBaselinePhysics) and the same secondary-derivation pipeline
 * (buildEnvironmentConstraints). Curated worlds layer real astronomical facts
 * (CURATED_PLANET_FACTS) plus targeted corrections (CURATED_PHYSICS_OVERRIDES)
 * where the generic temperature+radius estimator can't reproduce a specific,
 * well-studied world — they are no longer a second, parallel construction path.
 */

import jwstAtmospheresData from "@/../public/data/jwst-atmospheres.json";
import {
  deriveExtremePhenomena,
  mergeCuratedPhenomena,
  type ExtremePhenomenon,
} from "./extreme-phenomena";

export type { ExtremePhenomenon };

export interface EnvironmentConstraints {
  // Raw physics
  gravity: number;
  surfaceTempK: [number, number];
  pressureAtm: number;
  lightLevel: "none" | "dim" | "moderate" | "bright" | "extreme-uv";
  medium: "liquid-water" | "liquid-methane" | "dense-atmosphere" | "thin-atmosphere" | "vacuum-surface";
  radiationLevel: "shielded" | "moderate" | "high" | "extreme";

  // Derived consequences
  maxCreatureSize: "microscopic" | "tiny" | "small" | "medium" | "large" | "colossal";
  structuralPhysics: string;
  metabolismRate: "near-frozen" | "very-slow" | "slow" | "moderate" | "fast";
  movementPhysics: string;
  bodyFluidType: string;
  breathingMethod: string;

  // Tidal locking
  tidallyLocked: boolean;
  tidalLockingInfo: string | null; // explains day/night side conditions
  daysideTemp: number | null;     // Kelvin
  nightsideTemp: number | null;   // Kelvin
  terminatorTemp: [number, number] | null; // Kelvin range at terminator

  // Text descriptions for prompt/lore
  environmentDescription: string;
  physicsDescription: string;
  scaleReference: string; // "organism can grow to X meters" etc.

  // Extreme phenomena (WP 4A.1) — derived for every world, curated worlds may add more
  extremePhenomena: ExtremePhenomenon[];

  // WP 4A.2 — atmosphere composition feeding this world's derivation (and
  // extremePhenomena); atmosphereSource says whether it came from real JWST
  // measurements or is a physics estimate (WP 4A.3 surfaces both in the UI).
  // Optional so it doesn't break object literals built before this field
  // existed (e.g. other in-flight fixtures) — every real construction path in
  // this file populates it; consumers should default to [] when absent.
  atmosphere?: string[];
  atmosphereSource: "jwst-measured" | "estimated";
}

// Minimal structural subset of Planet actually used by the baseline derivation.
// A full `Planet` satisfies this interface, so the dynamic NASA-catalog path
// needs no changes; curated worlds construct one from real astronomical facts.
export interface PlanetLike {
  name: string;
  hostname: string | null;
  radius: number | null;
  mass: number | null;
  temperature: number | null;
  distance: number | null;
  starType: string | null;
  starTemp: number | null;
  period: number | null;
  semiMajorAxis: number | null;
}

interface PhysicsBaseline {
  gravity: number;
  tempRange: [number, number];
  medium: EnvironmentConstraints["medium"];
  pressure: number;
  light: EnvironmentConstraints["lightLevel"];
  radiation: EnvironmentConstraints["radiationLevel"];
  tidallyLocked: boolean;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

// ---- Shared physics estimators — the ONE set of rules for every world ----

function estimateDynamicGravity(planet: PlanetLike): number {
  if (planet.mass !== null && planet.radius !== null && planet.radius > 0) {
    return clamp(planet.mass / (planet.radius * planet.radius), 0.02, 6);
  }
  if (planet.radius !== null && planet.radius > 0) {
    return clamp(planet.radius, 0.05, 4);
  }
  return 1.0;
}

function estimateDynamicTempRange(planet: PlanetLike): [number, number] {
  if (planet.temperature === null) return [220, 320];
  const spread = planet.temperature < 200 ? 40 : planet.temperature > 700 ? 140 : 70;
  return [
    Math.max(40, Math.round(planet.temperature - spread)),
    Math.max(60, Math.round(planet.temperature + spread)),
  ];
}

function estimateDynamicMedium(planet: PlanetLike): EnvironmentConstraints["medium"] {
  const t = planet.temperature;
  const r = planet.radius;

  if (r !== null && r > 4) return "dense-atmosphere";
  if (t !== null && t > 900) return "thin-atmosphere";
  if (t !== null && t >= 200 && t <= 340 && r !== null && r <= 2.5) return "liquid-water";
  if (t !== null && t < 180 && r !== null && r <= 4) return "liquid-methane";
  if (t !== null && t < 140) return "vacuum-surface";
  return "thin-atmosphere";
}

function estimateDynamicPressure(planet: PlanetLike, medium: EnvironmentConstraints["medium"]): number {
  if (medium === "dense-atmosphere") return 10;
  if (medium === "vacuum-surface") return 0.01;
  if (medium === "liquid-water") return 2;
  if (medium === "liquid-methane") return 1.5;
  const g = estimateDynamicGravity(planet);
  return clamp(g * 0.8, 0.05, 5);
}

function estimateDynamicLight(planet: PlanetLike): EnvironmentConstraints["lightLevel"] {
  if (planet.temperature !== null && planet.temperature > 1100) return "extreme-uv";
  if (planet.starTemp !== null) {
    if (planet.starTemp < 3600) return "dim";
    if (planet.starTemp > 7200) return "extreme-uv";
  }
  if (planet.temperature !== null && planet.temperature < 160) return "dim";
  return "moderate";
}

function estimateDynamicRadiation(planet: PlanetLike): EnvironmentConstraints["radiationLevel"] {
  if (planet.temperature !== null && planet.temperature > 1200) return "extreme";
  if (planet.starTemp !== null && planet.starTemp > 7000) return "high";
  if (planet.starType?.toUpperCase().startsWith("M")) return "high";
  return "moderate";
}

function estimateTidalLocking(planet: PlanetLike): boolean {
  // Planets are likely tidally locked if:
  // 1. Very short orbital period (< ~30 days for M-dwarf)
  // 2. Close to star (small semi-major axis)
  // 3. Around M-dwarf stars (most common case)
  if (planet.period !== null && planet.period < 30) {
    if (planet.starType?.toUpperCase().startsWith("M")) return true;
    if (planet.period < 5) return true; // very close orbit, any star type
  }
  if (planet.semiMajorAxis !== null && planet.semiMajorAxis < 0.1) return true;
  return false;
}

// Close-orbiting planet around an M-dwarf specifically (unlike estimateTidalLocking,
// this does not also fire for close orbits around other star types) — the
// superflare-phenomenon trigger. Anchor: Proxima b's flare-active M5.5V host.
function isActiveMDwarfHost(planet: PlanetLike): boolean {
  if (!planet.starType?.toUpperCase().startsWith("M")) return false;
  if (planet.period !== null && planet.period < 30) return true;
  if (planet.semiMajorAxis !== null && planet.semiMajorAxis < 0.1) return true;
  return false;
}

// A solid/exposed surface rather than a thick gas envelope or deep-ocean world —
// gates the rock-rain / molten-surface / dust-storm phenomena to bodies where
// "surface" is a meaningful concept.
function isRockySurface(medium: EnvironmentConstraints["medium"], pressureAtm: number): boolean {
  return medium !== "dense-atmosphere" && pressureAtm < 20;
}

// Dark, airless, icy body consistent with a subsurface ocean under an ice shell —
// the cryovolcanism trigger. Anchors: Europa, Enceladus (both light: "none").
function isIcyOceanWorld(
  light: EnvironmentConstraints["lightLevel"],
  medium: EnvironmentConstraints["medium"]
): boolean {
  return light === "none" && medium === "liquid-water";
}

function computeBaselinePhysics(planet: PlanetLike): PhysicsBaseline {
  const gravity = estimateDynamicGravity(planet);
  const tempRange = estimateDynamicTempRange(planet);
  const medium = estimateDynamicMedium(planet);
  const pressure = estimateDynamicPressure(planet, medium);
  const light = estimateDynamicLight(planet);
  const radiation = estimateDynamicRadiation(planet);
  const tidallyLocked = estimateTidalLocking(planet);
  return { gravity, tempRange, medium, pressure, light, radiation, tidallyLocked };
}

// ---- JWST atmosphere integration (WP 4A.2 step 3) ----
// Matched by planet name against the same public/data/jwst-atmospheres.json used
// elsewhere in the app. Kept synchronous (static import) — this file makes no API
// calls by design; loadJwstData()'s fetch-based loader in atmosphere-constraints.ts
// is for client-side UI use and isn't appropriate here.

interface JwstMoleculeEntry {
  detected: boolean;
  confidence: string;
  note: string;
}
interface JwstPlanetEntry {
  id: string;
  name: string;
  temperature_k: number;
  molecules: Record<string, JwstMoleculeEntry>;
}

const JWST_PLANETS = ((jwstAtmospheresData as { planets: unknown[] }).planets ?? []) as JwstPlanetEntry[];

function findJwstEntry(name: string): JwstPlanetEntry | null {
  const lower = name.toLowerCase().replace(/\s+/g, " ").trim();
  return (
    JWST_PLANETS.find(
      (p) => p.name.toLowerCase().replace(/\s+/g, " ").trim() === lower || p.id === lower.replace(/\s+/g, "-")
    ) ?? null
  );
}

function measuredMolecules(entry: JwstPlanetEntry): string[] {
  return Object.entries(entry.molecules)
    .filter(([, m]) => m.detected)
    .map(([mol]) => mol);
}

function resolveAtmosphere(
  planetName: string,
  fallback: string[]
): { atmosphere: string[]; atmosphereSource: EnvironmentConstraints["atmosphereSource"] } {
  const entry = findJwstEntry(planetName);
  if (entry) return { atmosphere: measuredMolecules(entry), atmosphereSource: "jwst-measured" };
  return { atmosphere: fallback, atmosphereSource: "estimated" };
}

// ---- Secondary derivation — shared by every world regardless of source ----

function deriveSize(gravity: number): { size: EnvironmentConstraints["maxCreatureSize"]; ref: string } {
  if (gravity < 0.02) return { size: "colossal", ref: "With near-zero gravity (${g}g), organisms face almost no structural limits — a creature could span 50+ meters, limited only by nutrient availability".replace("${g}", gravity.toString()) };
  if (gravity < 0.15) return { size: "colossal", ref: `At ${gravity}g, gravity barely constrains form — organisms can grow to 15-30 meters, with delicate structures impossible on Earth` };
  if (gravity < 0.4) return { size: "large", ref: `At ${gravity}g, organisms can reach 5-10 meters — larger than most Earth life but still gravity-constrained` };
  if (gravity < 1.0) return { size: "medium", ref: `At ${gravity}g, near Earth-like — organisms up to 2-5 meters, familiar body plans work` };
  return { size: "small", ref: `At ${gravity}g, higher than Earth — organisms tend smaller and more compact, max ~1 meter` };
}

function deriveStructure(gravity: number, medium: string): string {
  if (gravity < 0.02) return "near-weightless 3D-symmetric forms with no preferred up/down, gossamer-thin membranes and filaments, fractal branching";
  if (gravity < 0.15 && medium.includes("water")) return "delicate branching structures, thin translucent membranes, elaborate feathery appendages — like deep-sea glass sponges but far more intricate";
  if (gravity < 0.15 && medium.includes("atmosphere")) return "balloon-like gas-filled chambers, paper-thin wing membranes, floating forms with trailing tendrils";
  if (gravity < 0.4) return "moderately robust but still lighter than Earth equivalents, can support broad flat structures and long thin limbs";
  return "Earth-like structural requirements, needs skeleton or exoskeleton for support, compact efficient body plans";
}

function deriveMetabolism(tempRange: [number, number]): { rate: EnvironmentConstraints["metabolismRate"]; desc: string } {
  const avgTemp = (tempRange[0] + tempRange[1]) / 2;
  if (avgTemp < 100) return { rate: "near-frozen", desc: `At ${Math.round(avgTemp - 273)}°C (~${Math.round(avgTemp)}K), chemical reactions run ~500× slower than on Earth. A single metabolic cycle takes hours. Life exists in extreme slow-motion.` };
  if (avgTemp < 200) return { rate: "very-slow", desc: `At ${Math.round(avgTemp - 273)}°C (~${Math.round(avgTemp)}K), metabolism runs ~50× slower than Earth life. Movements are glacially slow but deliberate.` };
  if (avgTemp < 260) return { rate: "slow", desc: `At ${Math.round(avgTemp - 273)}°C (~${Math.round(avgTemp)}K), metabolism is sluggish but functional. Comparable to Arctic deep-sea life on Earth.` };
  if (avgTemp < 320) return { rate: "moderate", desc: `At ${Math.round(avgTemp - 273)}°C (~${Math.round(avgTemp)}K), Earth-like metabolic rates are possible. Active, responsive organisms.` };
  return { rate: "fast", desc: `At ${Math.round(avgTemp - 273)}°C (~${Math.round(avgTemp)}K), high-energy metabolism. Fast reactions, potentially short lifespans.` };
}

function deriveBodyFluid(tempRange: [number, number], medium: string): string {
  const avgTemp = (tempRange[0] + tempRange[1]) / 2;
  if (medium === "liquid-methane") return "liquid methane/ethane — a completely alien solvent that enables chemistry impossible in water";
  if (avgTemp < 200 && medium.includes("water")) return "ammonia-water antifreeze mixture — prevents freezing at cryogenic temperatures, viscous and slow-flowing";
  if (avgTemp < 250) return "glycerol-water antifreeze — biological cryoprotectant similar to Arctic fish on Earth";
  return "liquid water — the universal solvent, enabling fast chemistry and complex molecular interactions";
}

function deriveBreathing(atmosphere: string[], medium: string): string {
  if (medium.includes("water")) return "absorbs dissolved chemicals directly through gill-like membranes — no atmospheric breathing needed";
  if (atmosphere.some(a => a.includes("CO2"))) return "processes CO2 from atmosphere, possibly releasing methane or O2 as waste";
  if (atmosphere.some(a => a.includes("nitrogen"))) return "filters nitrogen-rich atmosphere through respiratory organs, extracting trace reactive gases";
  return "absorbs chemicals from surrounding medium through permeable skin";
}

function deriveMovement(gravity: number, medium: string, metabolismRate: string): string {
  if (medium.includes("water") && gravity < 0.15) {
    return "in low gravity water, buoyancy dominates — organisms drift and glide with minimal effort, using gentle undulations or cilia. Swimming is effortless but slow due to cold-slowed muscles";
  }
  if (medium.includes("water")) {
    return "aquatic movement similar to Earth oceans — swimming, jetting, tentacle propulsion. Gravity is offset by buoyancy";
  }
  if (medium === "dense-atmosphere" && gravity < 0.15) {
    return "in Titan's thick atmosphere at low gravity, flight and floating require 50× less effort than on Earth — even heavy organisms can become airborne with small gas bladders";
  }
  if (medium === "thin-atmosphere") {
    return "on a thin-atmosphere world, movement is terrestrial — walking, crawling, burrowing. No atmospheric buoyancy assistance. Dust devils and wind gusts can be hazardous";
  }
  return "movement follows roughly Earth-like physics — gravity and atmosphere are within familiar ranges";
}

function deriveTidalLockingInfo(
  locked: boolean,
  tempRange: [number, number],
  starType: string | null
): { info: string | null; daysideTemp: number | null; nightsideTemp: number | null; terminatorTemp: [number, number] | null } {
  if (!locked) return { info: null, daysideTemp: null, nightsideTemp: null, terminatorTemp: null };

  const avgTemp = (tempRange[0] + tempRange[1]) / 2;
  // Simple model: dayside ~1.4× avg, nightside ~0.5× avg, terminator ~0.8-1.0× avg
  // Based on GCM simulations (Leconte et al. 2013, Yang et al. 2014)
  const daysideTemp = Math.round(avgTemp * 1.4);
  const nightsideTemp = Math.round(avgTemp * 0.5);
  const terminatorLow = Math.round(avgTemp * 0.8);
  const terminatorHigh = Math.round(avgTemp * 1.0);

  const dC = Math.round(daysideTemp - 273);
  const nC = Math.round(nightsideTemp - 273);
  const tLowC = Math.round(terminatorLow - 273);
  const tHighC = Math.round(terminatorHigh - 273);

  const starDesc = starType?.startsWith("M") ? "red dwarf" : starType?.startsWith("K") ? "orange dwarf" : "host star";

  const info = `This world is tidally locked — one face permanently points toward its ${starDesc}, the other faces eternal darkness. ` +
    `Dayside: ~${dC}°C (${daysideTemp}K), permanently illuminated. ` +
    `Nightside: ~${nC}°C (${nightsideTemp}K), permanently dark and frozen. ` +
    `Terminator zone: ${tLowC}°C to ${tHighC}°C — the ring between day and night where conditions are most moderate and life is most likely.`;

  return { info, daysideTemp, nightsideTemp, terminatorTemp: [terminatorLow, terminatorHigh] };
}

// Builds the full EnvironmentConstraints from resolved physics + atmosphere — the
// one assembly point every world (curated or dynamic) passes through.
function buildEnvironmentConstraints(
  physics: PhysicsBaseline,
  atmosphere: string[],
  atmosphereSource: EnvironmentConstraints["atmosphereSource"],
  starType: string | null,
  environmentDescription: string,
  extremePhenomena: ExtremePhenomenon[],
  physicsDescriptionPrefix: string
): EnvironmentConstraints {
  const sizeInfo = deriveSize(physics.gravity);
  const metabolism = deriveMetabolism(physics.tempRange);
  const tidalInfo = deriveTidalLockingInfo(physics.tidallyLocked, physics.tempRange, starType);

  let envDesc = environmentDescription;
  if (tidalInfo.info) envDesc += " " + tidalInfo.info;

  return {
    gravity: physics.gravity,
    surfaceTempK: physics.tempRange,
    pressureAtm: physics.pressure,
    lightLevel: physics.light,
    medium: physics.medium,
    radiationLevel: physics.radiation,
    tidallyLocked: physics.tidallyLocked,
    tidalLockingInfo: tidalInfo.info,
    daysideTemp: tidalInfo.daysideTemp,
    nightsideTemp: tidalInfo.nightsideTemp,
    terminatorTemp: tidalInfo.terminatorTemp,
    maxCreatureSize: sizeInfo.size,
    structuralPhysics: deriveStructure(physics.gravity, physics.medium),
    metabolismRate: metabolism.rate,
    movementPhysics: deriveMovement(physics.gravity, physics.medium, metabolism.rate),
    bodyFluidType: deriveBodyFluid(physics.tempRange, physics.medium),
    breathingMethod: deriveBreathing(atmosphere, physics.medium),
    environmentDescription: envDesc,
    physicsDescription: `${physicsDescriptionPrefix} ${metabolism.desc} ${sizeInfo.ref}.`,
    scaleReference: sizeInfo.ref,
    extremePhenomena,
    atmosphere,
    atmosphereSource,
  };
}

// ---- Curated worlds: real facts + targeted corrections ----

// Real astronomical facts (mass/radius in Earth units, temperature in Kelvin,
// distance in light-years, period in days, semiMajorAxis in AU). These feed the
// same baseline estimator dynamic worlds use — gravity in particular is derived
// from real mass/radius rather than hand-picked (see CURATED_PHYSICS_OVERRIDES
// for the handful of worlds where real data still doesn't reproduce it exactly).
// Icy moons have no meaningful "host star" of their own for this model's purposes
// (starType/period/semiMajorAxis describe a planet's orbit around its star, not a
// moon's orbit around its planet) — left null, corrected via overrides instead.
const CURATED_PLANET_FACTS: Record<string, PlanetLike> = {
  europa: {
    name: "Europa", hostname: "Jupiter", radius: 0.245, mass: 0.00804,
    temperature: 102, distance: 0.0000824, starType: null, starTemp: null,
    period: null, semiMajorAxis: null,
  },
  enceladus: {
    name: "Enceladus", hostname: "Saturn", radius: 0.0396, mass: 0.0000181,
    temperature: 75, distance: 0.000151, starType: null, starTemp: null,
    period: null, semiMajorAxis: null,
  },
  titan: {
    name: "Titan", hostname: "Saturn", radius: 0.404, mass: 0.0225,
    temperature: 94, distance: 0.000151, starType: null, starTemp: null,
    period: null, semiMajorAxis: null,
  },
  mars: {
    name: "Mars", hostname: "Sun", radius: 0.532, mass: 0.107,
    temperature: 210, distance: 0.0000241, starType: "G2V", starTemp: 5778,
    period: 687, semiMajorAxis: 1.524,
  },
  "trappist-1e": {
    name: "TRAPPIST-1 e", hostname: "TRAPPIST-1", radius: 0.92, mass: 0.692,
    temperature: 251, distance: 40.7, starType: "M8V", starTemp: 2566,
    period: 6.10, semiMajorAxis: 0.02925,
  },
  "proxima-b": {
    name: "Proxima Centauri b", hostname: "Proxima Centauri", radius: 1.03, mass: 1.07,
    temperature: 234, distance: 4.24, starType: "M5.5V", starTemp: 3042,
    period: 11.19, semiMajorAxis: 0.0485,
  },
  "kepler-442b": {
    name: "Kepler-442 b", hostname: "Kepler-442", radius: 1.34, mass: 2.36,
    temperature: 233, distance: 1206, starType: "K5V", starTemp: 4402,
    period: 112.3, semiMajorAxis: 0.409,
  },
  "k2-18b": {
    name: "K2-18 b", hostname: "K2-18", radius: 2.61, mass: 8.63,
    temperature: 255, distance: 124, starType: "M2.5V", starTemp: 3457,
    period: 32.94, semiMajorAxis: 0.1591,
  },
  ganymede: {
    name: "Ganymede", hostname: "Jupiter", radius: 0.413, mass: 0.0248,
    temperature: 110, distance: 0.0000824, starType: null, starTemp: null,
    period: null, semiMajorAxis: null,
  },
};

// Corrections where the generic temperature+radius estimator can't reproduce a
// specific, well-studied world — every field lists why. This is what's left of
// the old PLANET_PHYSICS table once gravity/JWST/secondary-derivation moved to
// the shared pipeline: only the genuine divergences, not a full parallel model.
const CURATED_PHYSICS_OVERRIDES: Record<string, Partial<PhysicsBaseline>> = {
  europa: {
    // Real mass/radius reproduce ~0.1339g, not the clean 0.134 below — pinned to
    // avoid a long floating-point literal leaking into user-facing prompt text
    // (deriveSize's ref string interpolates gravity raw, unrounded).
    gravity: 0.134,
    // Estimator sees cold+small-radius and guesses a methane world (Titan-like);
    // Europa's ocean is water under ice. tempRange/pressure/light/radiation are
    // real measured/modeled values the 2-parameter estimator can't derive.
    tempRange: [90, 110], medium: "liquid-water", pressure: 1.5,
    light: "none", // fully subsurface, under 15-25 km of ice — no light reaches it
    radiation: "extreme", // Jupiter's radiation belt at the surface (shielded in the ocean)
  },
  enceladus: {
    // Estimator's gravity floor (0.02) can't represent Enceladus's true ~0.011g;
    // same cold+small-radius methane-world misclassification as Europa.
    gravity: 0.011, tempRange: [75, 200], medium: "liquid-water", pressure: 0.5,
    light: "none", // subsurface ocean, vents can locally warm well above the mean
  },
  titan: {
    // Real mass/radius reproduce ~0.1379g — pinned for the same raw-literal
    // display reason as Europa above.
    gravity: 0.138,
    // Real surface is a thick N2/CH4 atmosphere over ice, not a "liquid-methane"
    // medium in this model's sense (the lakes are a surface feature the medium
    // field doesn't represent) — thick atmosphere also shields most radiation.
    tempRange: [90, 94], medium: "dense-atmosphere", pressure: 1.45,
    radiation: "shielded",
  },
  mars: {
    // Real mass/radius reproduce ~0.3781g — pinned for the same raw-literal
    // display reason as Europa above.
    gravity: 0.38,
    // Real diurnal/seasonal extremes are far wider and more asymmetric than the
    // generic symmetric spread; thin dry CO2 atmosphere, not temperate ocean
    // temperature range; no magnetosphere raises surface radiation.
    tempRange: [130, 308], medium: "thin-atmosphere", pressure: 0.006,
    radiation: "high",
  },
  "trappist-1e": {
    // Best current mass/radius (Agol et al. 2021) gives ~0.82g; kept at the
    // existing 0.93g pending a deliberate update (flagged in the WP report,
    // not silently changed). Real light level is a warm red-orange, not "dim".
    gravity: 0.93, tempRange: [230, 290], pressure: 1.0, light: "moderate",
    tidallyLocked: true,
  },
  "proxima-b": {
    // No measured radius (non-transiting planet); Earth-density-assumption
    // estimates put gravity nearer ~1.0g. Kept at existing 1.1g, flagged rather
    // than silently changed. Thin, likely flare-stripped atmosphere, not ocean.
    gravity: 1.1, tempRange: [190, 270], medium: "thin-atmosphere", pressure: 0.8,
    radiation: "extreme", tidallyLocked: true,
  },
  "kepler-442b": {
    // Real mass/radius reproduce ~1.3143g — pinned for the same raw-literal
    // display reason as Europa above (this one is otherwise a very close match).
    gravity: 1.3,
    // Real tempRange is narrower than the generic ±70K spread around the
    // equilibrium estimate; pressure is an Earth-like-ocean-world estimate the
    // 2-parameter model has no basis to produce on its own.
    tempRange: [230, 290], pressure: 1.5,
  },
  "k2-18b": {
    // Real measured mass/radius (Benneke et al. 2019) give ~1.27g; kept at the
    // existing 2.6g pending a deliberate update (flagged in the WP report, not
    // silently changed — this is the largest gravity discrepancy found).
    // Real orbital period (32.9 d) is just above this model's tidal-locking
    // period threshold, but K2-18b is widely modeled as tidally locked; medium
    // is a deep hydrogen-atmosphere ocean the generic estimator reads as
    // thin-atmosphere at this temperature/radius combination.
    gravity: 2.6, tempRange: [250, 300], medium: "liquid-water", pressure: 100,
    radiation: "moderate", tidallyLocked: true,
  },
  ganymede: {
    // Real mass/radius reproduce ~0.1454g — pinned for the same raw-literal
    // display reason as Europa above.
    gravity: 0.146,
    // Same cold+small-radius methane misclassification as Europa/Enceladus;
    // Ganymede's own magnetosphere moderates radiation exposure.
    tempRange: [70, 152], medium: "liquid-water", pressure: 0.8, light: "none",
  },
};

// Fallback atmosphere composition when a curated world has no JWST entry
// (only k2-18b currently matches — see CURATED_PHENOMENA/report for details).
const CURATED_ATMOSPHERE_FALLBACK: Record<string, string[]> = {
  europa: ["trace O2"],
  enceladus: ["water vapor", "CO2", "ammonia"],
  titan: ["nitrogen 95%", "methane 5%", "hydrogen", "ethane"],
  mars: ["CO2 95%", "nitrogen 2.7%", "argon 1.6%"],
  "trappist-1e": ["nitrogen", "CO2", "water vapor"],
  "proxima-b": ["unknown — possibly stripped by flares"],
  "kepler-442b": ["nitrogen", "CO2", "water vapor", "O2"],
  "k2-18b": ["hydrogen", "methane", "CO2", "water vapor", "DMS"],
  ganymede: ["trace O2"],
};

// Curated worlds around a real, active M-dwarf/red-dwarf host on a close orbit —
// used as the superflare-phenomenon trigger. The generic period/semiMajorAxis
// heuristic (isActiveMDwarfHost) misses k2-18b (real period 32.9d, just over its
// 30-day threshold) even though it's a real M-dwarf host, so this is tracked
// explicitly rather than solely relying on the heuristic for curated worlds.
// proxima-b: M5.5V flare star. trappist-1e: ultracool M8V dwarf, frequent flares
// (Vida et al. 2017). k2-18b: M2.5V red dwarf.
const MDWARF_HOST_WORLDS = new Set(["proxima-b", "trappist-1e", "k2-18b"]);

// Hand-curated phenomena that replace or add to the derived set for specific
// worlds, migrated from existing flavor text in src/data/life/planets/*.json and
// this file's own environment descriptions. Same id as a derived phenomenon = the
// curated text wins; a new id is appended.
const CURATED_PHENOMENA: Record<string, ExtremePhenomenon[]> = {
  // Migrated from src/data/life/planets/enceladus.json's "Plume-Borne Microbes" scenario.
  enceladus: [
    {
      id: "cryovolcanism",
      label: "Cryovolcanism",
      description:
        "The south polar 'tiger stripe' fractures eject water vapor and ice grains at roughly 1,400 km/h, venting the subsurface ocean directly into space.",
      cause: "Tidal heating from Saturn keeps the ocean liquid; thin ice at the south pole lets pressurized vapor escape as towering geysers.",
      promptHint: "towering white geysers erupting from parallel fractures in a bright icy surface, spraying ice crystals into black space",
    },
  ],
  // Migrated from src/data/life/planets/trappist-1e.json's "Subsurface Ocean World" scenario.
  "trappist-1e": [
    {
      id: "superflares",
      label: "Stellar Superflares",
      description:
        "TRAPPIST-1, an active ultracool M8V dwarf, erupts in frequent flares that may have eroded the planet's atmosphere over billions of years.",
      cause: "Close orbit (0.029 AU, 6.1-day period) around a flare-prone ultracool dwarf exposes the planet to repeated radiation storms.",
      promptHint: "a dim red dwarf flaring violently in a twilight sky, radiation streaking across a thin atmosphere",
    },
  ],
  // Migrated from this file's own environmentDescription for proxima-b.
  "proxima-b": [
    {
      id: "superflares",
      label: "Stellar Superflares",
      description:
        "Proxima Centauri frequently erupts in violent superflares far more powerful than the Sun's, which may have stripped much of the planet's atmosphere over its lifetime.",
      cause: "Proxima b orbits an active M5.5V flare star at just 0.05 AU, well within range of repeated high-energy flare events.",
      promptHint: "a deep red dwarf star flaring brilliantly white against a dark sky, radiation washing over a thin, ruddy atmosphere",
    },
  ],
};

function deriveEnvironmentDesc(worldId: string): string {
  const descs: Record<string, string> = {
    europa: "The subsurface ocean of Europa lies beneath 15-25 km of solid ice. It is pitch black, near-freezing at about -173°C (100K), and pressurized to ~1.5 atm. Hydrothermal vents on the rocky ocean floor provide the only energy and warmth — creating oases of relative heat (up to ~77°C (350K) at the vent mouth) surrounded by near-frozen water. Jupiter looms invisibly above the ice ceiling.",
    enceladus: "Enceladus harbors a tiny subsurface ocean between its rocky core and ice shell. At just 0.011g, the water barely settles — it behaves more like a floating sphere than an ocean. Hydrothermal vents on the seafloor inject minerals and heat. The ocean is pressurized, alkaline (pH ~11-12), and rich in dissolved hydrogen and silica.",
    titan: "Titan's surface is a frozen alien landscape at -179°C (94K), shrouded in thick orange nitrogen-methane haze. Dark lakes and seas of liquid methane/ethane dot the surface — the only known stable surface liquids besides Earth. Hydrocarbon sand dunes stretch between the lakes. Saturn hangs in the sky, its rings faintly visible through the perpetual haze. Dim sunlight filters through but is ~100× weaker than Earth.",
    mars: "Mars is a cold desert world with a thin CO2 atmosphere at 0.6% of Earth's pressure. Surface temperatures swing wildly from -143°C to 35°C. The rusty red landscape features deep canyons, ancient riverbeds, and polar ice caps. Subsurface water ice exists in many regions. With no magnetosphere, the surface is bathed in UV and cosmic radiation.",
    "trappist-1e": "TRAPPIST-1e orbits a red dwarf star in the habitable zone, tidally locked with one face in permanent daylight and one in eternal night. The terminator zone between day and night sides offers stable temperatures. The star appears large and red-orange in the sky, and stellar flares periodically blast the surface with radiation. Liquid water likely exists on the surface.",
    "proxima-b": "Proxima Centauri b orbits the nearest star to our Sun at just 4.2 light-years. Its surface is bathed in deep red light from the dim M-dwarf star, which frequently erupts in violent superflares that may have stripped the atmosphere. If any atmosphere remains, the surface could harbor liquid water in the eternal twilight zone between the star-locked day and night sides.",
    "kepler-442b": "Kepler-442b is a super-Earth bathed in warm amber light from its K-type star. With 73% of Earth's stellar flux and likely surface oceans, it represents one of the most Earth-like environments ever discovered. The slightly higher gravity (1.3g) means organisms would evolve stockier and more compact than on Earth.",
    "k2-18b": "K2-18b is a Hycean world — a hydrogen-rich atmosphere pressing down on a deep global ocean with no land in sight. The thick atmosphere filters starlight into a dim reddish haze. JWST detected CO₂, CH₄, and possibly dimethyl sulfide (DMS), a gas produced by marine life on Earth. Pressure at the ocean surface may exceed 100 atm.",
    "ganymede": "Ganymede, Jupiter's largest moon and the biggest in the solar system, harbors a subsurface ocean sandwiched between ice layers roughly 100 km below the surface. Uniquely among moons, it generates its own magnetosphere, creating faint auroral bands on the ice above. The ocean is pitch black, cold, and under enormous pressure from the ice shell above.",
  };
  return descs[worldId] || "An alien world with unknown conditions.";
}

// ---- Public API ----

export function deriveEnvironmentFromPlanet(planet: PlanetLike): EnvironmentConstraints {
  const physics = computeBaselinePhysics(planet);
  const { atmosphere, atmosphereSource } = resolveAtmosphere(planet.name, []);

  const hostInfo = planet.hostname ? `orbiting ${planet.hostname}` : "with unknown host star";
  const distanceInfo = planet.distance !== null ? `at ~${Math.round(planet.distance * 3.262)} light-years` : "at unknown distance";
  const envDesc = `${planet.name} is a dynamically generated exoworld ${hostInfo} ${distanceInfo}. Estimated conditions from catalog data: temperature ${Math.round(physics.tempRange[0] - 273)}°C to ${Math.round(physics.tempRange[1] - 273)}°C (${physics.tempRange[0]}-${physics.tempRange[1]}K), gravity ${physics.gravity.toFixed(2)}g, medium ${physics.medium.replace("-", " ")}.`;

  const extremePhenomena = deriveExtremePhenomena({
    tempRangeK: physics.tempRange,
    daysideTempK: deriveTidalLockingInfo(physics.tidallyLocked, physics.tempRange, planet.starType).daysideTemp,
    medium: physics.medium,
    pressureAtm: physics.pressure,
    atmosphere,
    rocky: isRockySurface(physics.medium, physics.pressure),
    // No "none" light level in the dynamic estimator (no airless-moon case) —
    // "vacuum-surface" (very cold, airless) is the closest available proxy.
    icyOceanWorld: physics.medium === "vacuum-surface",
    hostIsActiveMDwarf: isActiveMDwarfHost(planet),
  });

  return buildEnvironmentConstraints(
    physics,
    atmosphere,
    atmosphereSource,
    planet.starType,
    envDesc,
    extremePhenomena,
    `Dynamic world estimate for ${planet.name}. Gravity: ${physics.gravity.toFixed(2)}g.`
  );
}

export function deriveEnvironment(worldId: string): EnvironmentConstraints {
  if (worldId.startsWith("dynamic:")) {
    // Dynamic worlds should ideally be resolved from real planet data in API routes.
    return {
      gravity: 0.9, surfaceTempK: [220, 360], pressureAtm: 1.2,
      lightLevel: "moderate", medium: "thin-atmosphere", radiationLevel: "moderate",
      tidallyLocked: false, tidalLockingInfo: null, daysideTemp: null, nightsideTemp: null, terminatorTemp: null,
      maxCreatureSize: "medium", structuralPhysics: "variable exoplanet conditions require compact adaptive body plans",
      metabolismRate: "moderate", movementPhysics: "movement depends on uncertain atmospheric density and gravity",
      bodyFluidType: "likely water-based or antifreeze chemistry depending on local temperature",
      breathingMethod: "unknown atmosphere chemistry — likely direct chemical exchange",
      environmentDescription: "Dynamic exoplanet world with estimated conditions from telescope catalog data.",
      physicsDescription: "Dynamic fallback profile — use planet-specific derivation when data is available.",
      scaleReference: "Organism size uncertain; estimated range from centimeters to a few meters.",
      extremePhenomena: [], // no real planet data available at this fallback — see deriveEnvironmentFromPlanet
      atmosphere: [],
      atmosphereSource: "estimated",
    };
  }

  const facts = CURATED_PLANET_FACTS[worldId];
  if (!facts) {
    // Fallback for unknown worlds
    return {
      gravity: 1.0, surfaceTempK: [250, 300], pressureAtm: 1.0,
      lightLevel: "moderate", medium: "liquid-water", radiationLevel: "moderate",
      tidallyLocked: false, tidalLockingInfo: null, daysideTemp: null, nightsideTemp: null, terminatorTemp: null,
      maxCreatureSize: "medium", structuralPhysics: "Earth-like body plans",
      metabolismRate: "moderate", movementPhysics: "standard terrestrial/aquatic movement",
      bodyFluidType: "liquid water", breathingMethod: "atmospheric gas exchange",
      environmentDescription: "An Earth-like alien world.", physicsDescription: "Physics similar to Earth.",
      scaleReference: "Organisms up to a few meters.",
      extremePhenomena: [],
      atmosphere: [],
      atmosphereSource: "estimated",
    };
  }

  const baseline = computeBaselinePhysics(facts);
  const overrides = CURATED_PHYSICS_OVERRIDES[worldId];
  const physics: PhysicsBaseline = overrides ? { ...baseline, ...overrides } : baseline;

  const { atmosphere, atmosphereSource } = resolveAtmosphere(facts.name, CURATED_ATMOSPHERE_FALLBACK[worldId] ?? []);

  const derivedPhenomena = deriveExtremePhenomena({
    tempRangeK: physics.tempRange,
    daysideTempK: deriveTidalLockingInfo(physics.tidallyLocked, physics.tempRange, facts.starType).daysideTemp,
    medium: physics.medium,
    pressureAtm: physics.pressure,
    atmosphere,
    rocky: isRockySurface(physics.medium, physics.pressure),
    icyOceanWorld: isIcyOceanWorld(physics.light, physics.medium),
    hostIsActiveMDwarf: MDWARF_HOST_WORLDS.has(worldId),
  });
  const extremePhenomena = mergeCuratedPhenomena(derivedPhenomena, CURATED_PHENOMENA[worldId]);

  return buildEnvironmentConstraints(
    physics,
    atmosphere,
    atmosphereSource,
    facts.starType,
    deriveEnvironmentDesc(worldId),
    extremePhenomena,
    `Gravity: ${physics.gravity}g.`
  );
}

export { CURATED_PLANET_FACTS };
