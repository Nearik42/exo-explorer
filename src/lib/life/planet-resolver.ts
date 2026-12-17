/**
 * Planet Resolver — unified visual + physics resolution for ANY planet.
 * 
 * Priority:
 * 1. Featured Planets (handcrafted, 9 worlds) — highest quality
 * 2. Classified + Parametric (auto from NASA data) — good quality
 * 3. Class-only fallback (when NASA data incomplete) — acceptable
 * 
 * This is the single entry point for all planet-dependent prompt generation.
 */

import { type PlanetClass, type PlanetData, type ClassifiedPlanet, classifyPlanet, classifyStar, computeGravity } from "./planet-classifier";
import { CLASS_TEMPLATES, buildSettingForPlanet, buildLightingForPlanet, buildPaletteForPlanet, buildPhysicsForPlanet } from "./planet-templates";

// ─── Featured Planets (handcrafted, keep existing quality) ───────────────────

const FEATURED_SETTINGS: Record<string, string> = {
  europa: "Setting: basalt seafloor with sulfide mineral deposits, hydrothermal chimney venting cloudy fluid. Jupiter glows amber through blue-white ice ceiling far above. Total darkness except bioluminescence.",
  enceladus: "Setting: smooth ice cavern floor with mineral towers, micro-geysers of warm water from fissures. Saturn faintly visible through translucent ice. Silica snow drifting.",
  titan: "Setting: dark methane lake shore with hydrocarbon-coated pebbles, frozen ethane crystals. Saturn with rings through thick orange haze. Dim amber light.",
  mars: "Setting: iron-oxide canyon with layered red rock, perchlorate salt crusts, frost in shaded crevices. Thin salmon-pink sky, fine red dust.",
  "trappist-1e": "Setting: dark basalt tidal flat with shallow warm pools, mineral-stained rock. Large red dwarf star huge on horizon, permanent twilight.",
  "proxima-b": "Setting: dark volcanic basalt plains, deep tectonic cracks, metallic mineral veins. Huge dim red sun fills half the sky, crimson twilight, aurora streaks.",
  "kepler-442b": "Setting: warm coastal shelf with orange sediment, water-smoothed pebbles, alien growth mats in tide pools. Warm amber-orange K-star light, gentle surf.",
  "k2-18b": "Setting: endless deep ocean, massive slow swells, no land. Thick hydrogen atmosphere, dim reddish light filtered through clouds. Bioluminescent patches below surface.",
  "ganymede": "Setting: ancient grooved ice terrain with parallel ridges, deep blue-black crevasses. Jupiter's orange glow on horizon, faint aurora shimmer on ice.",
};

const FEATURED_PLANET_DATA: Record<string, PlanetData> = {
  europa: { name: "Europa", massEarth: 0.008, radiusEarth: 0.245, tempK: 100, isMoon: true, parentBody: "Jupiter" },
  enceladus: { name: "Enceladus", massEarth: 0.00002, radiusEarth: 0.04, tempK: 75, isMoon: true, parentBody: "Saturn" },
  titan: { name: "Titan", massEarth: 0.0225, radiusEarth: 0.404, tempK: 94, isMoon: true, parentBody: "Saturn", atmosphereHints: ["nitrogen", "methane"] },
  mars: { name: "Mars", massEarth: 0.107, radiusEarth: 0.532, tempK: 210, starTempK: 5778, starType: "G2 V", orbitalDistAU: 1.52 },
  "trappist-1e": { name: "TRAPPIST-1e", massEarth: 0.692, radiusEarth: 0.920, tempK: 251, starTempK: 2566, starType: "M8 V", orbitalDistAU: 0.029 },
  "proxima-b": { name: "Proxima Centauri b", massEarth: 1.07, radiusEarth: 1.03, tempK: 234, starTempK: 3042, starType: "M5.5 V", orbitalDistAU: 0.049 },
  "kepler-442b": { name: "Kepler-442b", massEarth: 2.36, radiusEarth: 1.34, tempK: 233, starTempK: 4402, starType: "K5 V", orbitalDistAU: 0.409 },
  "k2-18b": { name: "K2-18b", massEarth: 8.92, radiusEarth: 2.37, tempK: 284, starTempK: 3457, starType: "M2.5 V", orbitalDistAU: 0.143, atmosphereHints: ["H2", "CH4", "CO2"] },
  ganymede: { name: "Ganymede", massEarth: 0.025, radiusEarth: 0.413, tempK: 110, isMoon: true, parentBody: "Jupiter" },
};

// ─── Public Interface ────────────────────────────────────────────────────────

export interface ResolvedPlanetVisuals {
  setting: string;           // For image prompt background
  scene: string;             // For WORLD_VISUALS scene
  lighting: string;          // For WORLD_VISUALS lighting
  palette: string;           // Color palette string
  medium: string;            // liquid-water, liquid-methane, etc.
  className: PlanetClass;    // For debugging / display
  classLabel: string;        // Human-readable class name
  gravity: number;
  tempRange: [number, number];
  isFeatured: boolean;
  elements: string[];
  energySources: string[];
  habitabilityBase: number;
}

/**
 * Resolve visuals for ANY planet — featured, NASA catalog, or unknown.
 * 
 * @param worldId - our internal world ID (e.g. "europa", "kepler-442b") 
 *                  OR a NASA planet name (e.g. "Kepler-22 b")
 * @param nasaData - optional NASA data for catalog planets
 */
export function resolveWorldVisuals(
  worldId: string, 
  nasaData?: PlanetData
): ResolvedPlanetVisuals {
  const normalizedId = worldId.toLowerCase().replace(/\s+/g, "-");
  
  // ── Priority 1: Featured Planets ──
  if (FEATURED_SETTINGS[normalizedId]) {
    const data = FEATURED_PLANET_DATA[normalizedId];
    const classified = classifyPlanet(data);
    const template = CLASS_TEMPLATES[classified.class];
    
    // Import existing WORLD_VISUALS for featured planets
    return {
      setting: FEATURED_SETTINGS[normalizedId],
      scene: template.scene,
      lighting: buildLightingForPlanet(classified),
      palette: buildPaletteForPlanet(classified),
      medium: template.medium,
      className: classified.class,
      classLabel: template.label,
      gravity: classified.gravity,
      tempRange: classified.tempRange,
      isFeatured: true,
      elements: template.elements,
      energySources: template.energySources,
      habitabilityBase: template.habitabilityBase,
    };
  }

  // ── Priority 2: Classified from NASA data ──
  if (nasaData) {
    const classified = classifyPlanet(nasaData);
    const template = CLASS_TEMPLATES[classified.class];
    
    return {
      setting: buildSettingForPlanet(classified),
      scene: template.scene,
      lighting: buildLightingForPlanet(classified),
      palette: buildPaletteForPlanet(classified),
      medium: template.medium,
      className: classified.class,
      classLabel: template.label,
      gravity: classified.gravity,
      tempRange: classified.tempRange,
      isFeatured: false,
      elements: template.elements,
      energySources: template.energySources,
      habitabilityBase: template.habitabilityBase,
    };
  }

  // ── Priority 3: Try to classify from name pattern ──
  // Some well-known patterns
  const fallbackData = guessFromName(worldId);
  if (fallbackData) {
    const classified = classifyPlanet(fallbackData);
    const template = CLASS_TEMPLATES[classified.class];
    
    return {
      setting: buildSettingForPlanet(classified),
      scene: template.scene,
      lighting: buildLightingForPlanet(classified),
      palette: buildPaletteForPlanet(classified),
      medium: template.medium,
      className: classified.class,
      classLabel: template.label,
      gravity: classified.gravity,
      tempRange: classified.tempRange,
      isFeatured: false,
      elements: template.elements,
      energySources: template.energySources,
      habitabilityBase: template.habitabilityBase,
    };
  }

  // ── Fallback: Super-Earth Temperate (safest default) ──
  const defaultClass: PlanetClass = "SUPER_EARTH_TEMPERATE";
  const template = CLASS_TEMPLATES[defaultClass];
  return {
    setting: `Setting: ${template.setting}. Pale starlight illuminating the terrain.`,
    scene: template.scene,
    lighting: template.lightingTemplate.replace(/\{STAR_COLOR\}/g, "pale"),
    palette: template.palette,
    medium: template.medium,
    className: defaultClass,
    classLabel: template.label,
    gravity: 1.0,
    tempRange: [250, 310],
    isFeatured: false,
    elements: template.elements,
    energySources: template.energySources,
    habitabilityBase: template.habitabilityBase,
  };
}

/** Try to guess planet type from name patterns */
function guessFromName(name: string): PlanetData | null {
  const n = name.toLowerCase();
  // Hot Jupiters often have WASP, HAT-P, HD prefix and "b" suffix
  if ((n.includes("wasp") || n.includes("hat-p")) && !n.includes("c")) {
    return { name, massEarth: 300, radiusEarth: 12, tempK: 1200, starTempK: 5500, starType: "G" };
  }
  // Kepler planets — mostly small, in HZ
  if (n.startsWith("kepler")) {
    return { name, massEarth: 3, radiusEarth: 1.5, tempK: 280, starTempK: 4500, starType: "K" };
  }
  // TRAPPIST system
  if (n.includes("trappist")) {
    return { name, massEarth: 0.8, radiusEarth: 0.95, tempK: 255, starTempK: 2566, starType: "M8 V" };
  }
  // TOI planets
  if (n.startsWith("toi")) {
    return { name, massEarth: 5, radiusEarth: 2.0, tempK: 350, starTempK: 4000, starType: "K" };
  }
  return null;
}

// ─── NASA API Helper ─────────────────────────────────────────────────────────

const NASA_TAP_URL = "https://exoplanetarchive.ipac.caltech.edu/TAP/sync";

/** Fetch planet data from NASA Exoplanet Archive */
export async function fetchNASAPlanetData(planetName: string): Promise<PlanetData | null> {
  try {
    const query = `SELECT pl_name,pl_bmasse,pl_rade,pl_eqt,st_teff,st_spectype,pl_orbsmax FROM ps WHERE pl_name='${planetName.replace(/'/g, "''")}' AND default_flag=1`;
    const url = `${NASA_TAP_URL}?query=${encodeURIComponent(query)}&format=json`;
    
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    
    const data = await res.json();
    if (!data || data.length === 0) return null;
    
    const row = data[0];
    return {
      name: row.pl_name,
      massEarth: row.pl_bmasse,
      radiusEarth: row.pl_rade,
      tempK: row.pl_eqt,
      starTempK: row.st_teff,
      starType: row.st_spectype,
      orbitalDistAU: row.pl_orbsmax,
    };
  } catch {
    return null; // Network error, timeout, etc.
  }
}
