/**
 * Visual templates for each planet class.
 * 
 * Each class gets:
 * - setting: terrain/ground description (for PLANET_BG)
 * - scene: full scene description (for WORLD_VISUALS)
 * - palette: color palette string
 * - physicsDefaults: fallback physics when NASA data is incomplete
 * - medium: primary medium for life
 * - habitabilityBase: base score before adjustments
 * - elements: likely available elements
 * - energySources: likely energy sources
 * 
 * Parametric overrides (star color, gravity, exact temp) are applied ON TOP.
 */

import { type PlanetClass, type ClassifiedPlanet } from "./planet-classifier";

export interface PlanetTemplate {
  label: string;
  setting: string;           // Terrain for image prompts
  settingVariant?: string;   // Alternative setting (for variety)
  scene: string;             // Full scene for WORLD_VISUALS
  lightingTemplate: string;  // {STAR_COLOR} and {STAR_DESC} are replaced
  palette: string;
  medium: "liquid-water" | "liquid-methane" | "dense-atmosphere" | "thin-atmosphere" | "vacuum" | "supercritical";
  physicsDefaults: {
    pressure: number;
    radiation: "low" | "moderate" | "high" | "extreme";
    waterStatus: "confirmed" | "likely" | "possible" | "unlikely" | "none";
  };
  habitabilityBase: number;  // 0-100
  elements: string[];
  energySources: string[];
  atmosphereDesc: string;
}

export const CLASS_TEMPLATES: Record<PlanetClass, PlanetTemplate> = {
  ICE_MOON_SUBSURFACE: {
    label: "Ice Moon (Subsurface Ocean)",
    setting: "Dark ocean floor beneath thick ice ceiling, mineral deposits on basalt rock, hydrothermal vents releasing cloudy warm fluid, scattered silica particles drifting",
    settingVariant: "Smooth ice cavern with mineral stalactites, dim bioluminescent patches on cave walls, gentle currents carrying organic particles",
    scene: "Deep underwater cavern beneath kilometers of ice, pale blue ice ceiling with fracture lines, mineral-rich water with marine snow drifting",
    lightingTemplate: "Total darkness except for faint bioluminescent glow. {PARENT_BODY} faintly visible through ice far above. No direct starlight.",
    palette: "deep blue-black water, soft cyan bioluminescence, pale ice white, warm mineral orange near vents",
    medium: "liquid-water",
    physicsDefaults: { pressure: 10, radiation: "low", waterStatus: "confirmed" },
    habitabilityBase: 65,
    elements: ["H₂O", "NaCl", "MgSO₄", "SiO₂", "Fe"],
    energySources: ["tidal heating", "chemical reactions"],
    atmosphereDesc: "trace oxygen above ice",
  },

  METHANE_WORLD: {
    label: "Methane World",
    setting: "Dark methane lake shore with hydrocarbon-coated pebbles, frozen ethane crystals on ground, thick orange atmospheric haze above, oily sheen on liquid surface",
    scene: "Alien cryogenic landscape with methane lakes, thick orange nitrogen-methane atmosphere, hydrocarbon dunes",
    lightingTemplate: "Dim {STAR_COLOR} light heavily filtered through thick orange haze. Visibility limited. {PARENT_BODY} with rings barely visible through atmosphere.",
    palette: "deep orange haze, dark brown methane lakes, amber highlights, muted yellow",
    medium: "liquid-methane",
    physicsDefaults: { pressure: 1.5, radiation: "low", waterStatus: "none" },
    habitabilityBase: 35,
    elements: ["CH₄", "C₂H₆", "N₂", "NH₃", "HCN"],
    energySources: ["chemical reactions", "atmospheric chemistry"],
    atmosphereDesc: "thick nitrogen + methane",
  },

  DESERT_ROCKY: {
    label: "Desert Rocky World",
    setting: "Iron-oxide terrain with layered sedimentary rock, perchlorate salt crusts, frost in permanently shadowed crevices, fine dust covering everything",
    settingVariant: "Ancient dried riverbed with smooth water-carved channels, thin frost layer, wind-sculpted rock formations",
    scene: "Barren rust-colored landscape with thin atmosphere, distant mountains, fine dust in the air, frost patches",
    lightingTemplate: "Thin atmosphere allows {STAR_COLOR} light through with slight pink-salmon tint from suspended dust. Sharp shadows, no diffusion.",
    palette: "rust red, salmon pink sky, gray-brown rock, white frost patches",
    medium: "thin-atmosphere",
    physicsDefaults: { pressure: 0.006, radiation: "high", waterStatus: "possible" },
    habitabilityBase: 25,
    elements: ["Fe₂O₃", "SiO₂", "CO₂", "H₂O (ice)", "ClO₄⁻"],
    energySources: ["UV radiation", "chemical reactions"],
    atmosphereDesc: "thin CO₂",
  },

  TIDALLY_LOCKED_ROCKY: {
    label: "Tidally Locked Rocky World",
    setting: "Dark basalt tidal flat in permanent twilight zone, shallow warm pools with mineral staining, rock smoothed by constant wind from day-side",
    settingVariant: "Terminator ridge with glaciers on night side visible in distance, warm geothermal pools steaming, mossy mineral growth on wet rock",
    scene: "Twilight terminator zone between scorching day-side and frozen night-side, permanent sunset lighting, geothermal pools",
    lightingTemplate: "Huge {STAR_COLOR} star fills half the horizon, frozen at permanent sunset angle. Deep crimson twilight. Aurora streaks from stellar wind.",
    palette: "deep crimson sky, dark basalt, warm pool reflections, orange-red horizon glow",
    medium: "thin-atmosphere",
    physicsDefaults: { pressure: 0.8, radiation: "high", waterStatus: "possible" },
    habitabilityBase: 55,
    elements: ["SiO₂", "Fe", "H₂O", "CO₂", "N₂"],
    energySources: ["stellar radiation", "geothermal"],
    atmosphereDesc: "thin nitrogen + CO₂, strong stellar wind",
  },

  WARM_ROCKY_KSTAR: {
    label: "Warm Rocky World (K-Star)",
    setting: "Warm coastal shelf with orange-tinted sediment, water-smoothed pebbles, alien microbial growth mats in tide pools, gentle waves lapping",
    settingVariant: "Temperate highland plateau with mineral-rich soil, shallow warm streams, alien lichen-like growths on boulders",
    scene: "Earth-like terrain bathed in warm orange-tinted starlight, shallow seas, rocky coastlines with microbial mats",
    lightingTemplate: "Warm {STAR_COLOR} light from a stable K-type star. Long golden-hour quality. Gentle shadows, diffuse atmosphere.",
    palette: "warm amber-orange light, blue-green water, earth-toned rock, soft green-purple growth",
    medium: "liquid-water",
    physicsDefaults: { pressure: 1.0, radiation: "moderate", waterStatus: "likely" },
    habitabilityBase: 75,
    elements: ["H₂O", "N₂", "O₂", "CO₂", "SiO₂", "Fe"],
    energySources: ["photosynthesis", "chemical reactions"],
    atmosphereDesc: "nitrogen + oxygen (estimated)",
  },

  HYCEAN_OCEAN: {
    label: "Hycean World",
    setting: "Endless deep ocean with massive slow swells, no land anywhere. Thick hydrogen atmosphere pressing down, dim reddish light filtered through high clouds",
    settingVariant: "Deep ocean trench with bioluminescent organisms, extreme pressure environment, warm hydrothermal plumes rising from below",
    scene: "Vast planet-spanning ocean under thick hydrogen atmosphere, massive waves, dim filtered starlight, bioluminescent patches",
    lightingTemplate: "Dim {STAR_COLOR} light heavily filtered through thick hydrogen atmosphere. Reddish murky haze. Most light from bioluminescence below surface.",
    palette: "dark teal ocean, reddish atmospheric glow, bright bioluminescent blue-green, murky purple depths",
    medium: "liquid-water",
    physicsDefaults: { pressure: 50, radiation: "low", waterStatus: "confirmed" },
    habitabilityBase: 60,
    elements: ["H₂", "H₂O", "CH₄", "NH₃", "He"],
    energySources: ["chemosynthesis", "tidal heating"],
    atmosphereDesc: "thick hydrogen + helium",
  },

  HOT_JUPITER: {
    label: "Hot Jupiter",
    setting: "Swirling cloud bands of molten metals, violent storm vortices glowing orange-red, no solid surface visible, lightning arcs between cloud layers",
    scene: "Massive gas giant close to its star, glowing cloud tops, metallic rain, extreme winds",
    lightingTemplate: "Intense {STAR_COLOR} light baking one hemisphere. Clouds glow from internal heat. Stark terminator line between day and night.",
    palette: "orange-red clouds, yellow lightning, dark storm bands, white-hot cloud tops",
    medium: "dense-atmosphere",
    physicsDefaults: { pressure: 1000, radiation: "extreme", waterStatus: "none" },
    habitabilityBase: 5,
    elements: ["H₂", "He", "Na", "K", "TiO", "VO", "Fe (vapor)"],
    energySources: ["stellar radiation", "atmospheric convection"],
    atmosphereDesc: "hydrogen + helium, metal vapor clouds",
  },

  LAVA_WORLD: {
    label: "Lava World",
    setting: "Glowing lava plains with thin obsidian crust cracking to reveal molten rock beneath, silicate vapor atmosphere, pools of liquid metal",
    scene: "Hellish landscape of molten rock, glowing cracks in dark crust, silicate rain, no water",
    lightingTemplate: "Surface glows orange-red from internal heat. {STAR_COLOR} starlight adds harsh shadows. Silicate haze diffuses light.",
    palette: "glowing orange lava, dark obsidian crust, yellow-white hot spots, gray silicate haze",
    medium: "dense-atmosphere",
    physicsDefaults: { pressure: 0.1, radiation: "extreme", waterStatus: "none" },
    habitabilityBase: 2,
    elements: ["SiO₂", "Fe", "Al₂O₃", "MgO", "Na", "K"],
    energySources: ["thermal energy", "stellar radiation"],
    atmosphereDesc: "silicate vapor, trace sodium",
  },

  ICE_GIANT: {
    label: "Ice Giant",
    setting: "Deep atmosphere of compressed hydrogen, methane ice crystal clouds at high altitude, diamond rain at depth, blue-green color from methane absorption",
    scene: "Blue-green ice giant atmosphere, methane clouds, extreme pressure layers, diamond precipitation at depth",
    lightingTemplate: "Faint {STAR_COLOR} light from distant star. Atmosphere scatters blue-green. Internal heat provides faint glow at depth.",
    palette: "deep blue-green, white methane clouds, dark storm spots, faint internal amber glow",
    medium: "dense-atmosphere",
    physicsDefaults: { pressure: 200, radiation: "moderate", waterStatus: "unlikely" },
    habitabilityBase: 8,
    elements: ["H₂", "He", "CH₄", "NH₃", "H₂O (deep)"],
    energySources: ["atmospheric convection", "chemical reactions"],
    atmosphereDesc: "hydrogen + helium + methane",
  },

  GAS_GIANT: {
    label: "Gas Giant",
    setting: "Vast cloud bands stretching to the horizon, towering ammonia thunderstorms, Great Spot-like storm vortex, lightning illuminating cloud layers from within",
    scene: "Massive gas giant with banded clouds, giant storm systems, lightning, no solid surface",
    lightingTemplate: "{STAR_COLOR} starlight illuminating cloud tops. Lightning flashes within deep cloud layers. Moons cast shadows on cloud bands.",
    palette: "tan-brown cloud bands, white ammonia storms, red-orange storm spots, pale yellow highlights",
    medium: "dense-atmosphere",
    physicsDefaults: { pressure: 500, radiation: "high", waterStatus: "unlikely" },
    habitabilityBase: 5,
    elements: ["H₂", "He", "NH₃", "CH₄", "H₂O (deep)", "PH₃"],
    energySources: ["atmospheric convection", "lightning", "internal heat"],
    atmosphereDesc: "hydrogen + helium, ammonia clouds",
  },

  SUPER_EARTH_TEMPERATE: {
    label: "Super-Earth (Temperate)",
    setting: "Rocky terrain with thick atmosphere, scattered shallow seas visible in distance, mineral-rich soil with possible microbial surface staining",
    settingVariant: "Continental shelf with warm tidal pools, thick clouds overhead, higher gravity pressing vegetation low to the ground",
    scene: "Rocky super-Earth with thick atmosphere, moderate seas, higher gravity, possible life signatures",
    lightingTemplate: "{STAR_COLOR} light filtered through thick atmosphere. Hazy horizon. Diffuse lighting, muted shadows.",
    palette: "gray-brown rock, hazy blue sky, dark blue-green ocean, muted earth tones",
    medium: "liquid-water",
    physicsDefaults: { pressure: 2.0, radiation: "moderate", waterStatus: "likely" },
    habitabilityBase: 65,
    elements: ["N₂", "O₂", "CO₂", "H₂O", "SiO₂", "Fe"],
    energySources: ["photosynthesis", "chemical reactions", "geothermal"],
    atmosphereDesc: "thick nitrogen + CO₂ (estimated)",
  },

  WATER_WORLD: {
    label: "Water World",
    setting: "Global ocean with no land in sight, massive slow swells, water extends to the horizon in all directions, thick humid atmosphere with towering clouds",
    settingVariant: "Shallow global ocean over ice VII mantle, floating mineral-encrusted platforms from volcanic vents, warm nutrient-rich water",
    scene: "Planet entirely covered by deep ocean, no continents, thick humid atmosphere, powerful storms",
    lightingTemplate: "{STAR_COLOR} light reflecting off endless ocean. Thick cloud layer diffuses light. Bright caustic patterns underwater.",
    palette: "deep blue ocean, white cloud towers, green-blue shallow areas, dark abyss below",
    medium: "liquid-water",
    physicsDefaults: { pressure: 3.0, radiation: "moderate", waterStatus: "confirmed" },
    habitabilityBase: 55,
    elements: ["H₂O", "NaCl", "Mg", "S", "dissolved CO₂"],
    energySources: ["photosynthesis (surface)", "chemosynthesis (deep)", "tidal"],
    atmosphereDesc: "thick water vapor + nitrogen",
  },

  ROGUE_PLANET: {
    label: "Rogue Planet",
    setting: "Pitch black frozen surface with only faint starfield illumination, geothermal vents providing isolated warm oases, ice crust over liquid water mantle",
    scene: "Starlit frozen world drifting through interstellar space, no sun, only internal heat, isolated warm pockets under ice",
    lightingTemplate: "No starlight. Total darkness except faint starfield and geothermal glow from below. Bioluminescence is primary light source.",
    palette: "pitch black, faint white starfield, warm orange geothermal glow, cyan bioluminescence",
    medium: "liquid-water",
    physicsDefaults: { pressure: 0.5, radiation: "low", waterStatus: "possible" },
    habitabilityBase: 15,
    elements: ["H₂O (ice)", "N₂ (frozen)", "CO₂ (ice)", "Fe", "geothermal minerals"],
    energySources: ["geothermal (radioactive decay)", "chemical reactions"],
    atmosphereDesc: "frozen, trace hydrogen",
  },

  THIN_ATMOSPHERE_ROCKY: {
    label: "Rocky World (Thin Atmosphere)",
    setting: "Cratered gray-brown surface baked by intense starlight, sharp stark shadows, no erosion features, fine regolith dust, occasional cliff faces exposing mineral layers",
    scene: "Airless or near-airless rocky world, harsh direct starlight, extreme temperature swings, cratered terrain",
    lightingTemplate: "Harsh unfiltered {STAR_COLOR} starlight. No atmospheric diffusion. Extreme contrast between lit surfaces and pitch-black shadows. Stars visible in sky.",
    palette: "gray-brown regolith, harsh white highlights, pitch black shadows, occasional mineral color streaks",
    medium: "vacuum",
    physicsDefaults: { pressure: 0.001, radiation: "extreme", waterStatus: "none" },
    habitabilityBase: 5,
    elements: ["SiO₂", "Fe", "Al₂O₃", "Na", "S"],
    energySources: ["stellar radiation", "thermal cycling"],
    atmosphereDesc: "none or trace sodium",
  },

  DENSE_ATMOSPHERE: {
    label: "Dense Atmosphere World (Venus-like)",
    setting: "Crushing thick sulfuric acid clouds overhead, scorched basalt plains with pancake-dome volcanoes, surface glowing faintly from extreme heat, visibility under 1km",
    scene: "Venus-like hellscape with crushing atmosphere, acid clouds, volcanic terrain, extreme heat and pressure",
    lightingTemplate: "No direct starlight reaches surface. Diffuse orange-yellow glow through sulfuric acid clouds. Surface glows faintly from 450°C+ heat.",
    palette: "orange-yellow sky, dark volcanic rock, sulfur-yellow clouds, faint red surface glow",
    medium: "dense-atmosphere",
    physicsDefaults: { pressure: 90, radiation: "moderate", waterStatus: "none" },
    habitabilityBase: 3,
    elements: ["CO₂", "N₂", "SO₂", "H₂SO₄", "Fe", "basalt"],
    energySources: ["chemical reactions (atmospheric)", "thermal energy"],
    atmosphereDesc: "crushing CO₂ + sulfuric acid clouds",
  },
};

// ─── Parametric Override Functions ───────────────────────────────────────────

/** Replace template variables with actual planet-specific values */
export function buildSettingForPlanet(planet: ClassifiedPlanet): string {
  const template = CLASS_TEMPLATES[planet.class];
  let setting = template.setting;
  
  // Add star-specific sky description
  const skyNote = planet.starColor.type === "M" 
    ? `Huge dim red sun fills half the sky.`
    : planet.starColor.type === "K"
    ? `Warm orange ${planet.starColor.colorName} star visible on horizon.`
    : planet.starColor.type === "G"
    ? `Yellow-white sun in clear sky.`
    : `${planet.starColor.colorName} star in the sky.`;

  // Add parent body for moons
  const parentNote = planet.parentBody 
    ? `${planet.parentBody}'s glow on the horizon.` 
    : "";

  return `Setting: ${setting}. ${skyNote} ${parentNote}`.trim();
}

export function buildLightingForPlanet(planet: ClassifiedPlanet): string {
  const template = CLASS_TEMPLATES[planet.class];
  return template.lightingTemplate
    .replace(/\{STAR_COLOR\}/g, planet.starColor.colorName)
    .replace(/\{STAR_DESC\}/g, planet.starColor.lightDesc)
    .replace(/\{PARENT_BODY\}/g, planet.parentBody || "distant planet");
}

export function buildPaletteForPlanet(planet: ClassifiedPlanet): string {
  const template = CLASS_TEMPLATES[planet.class];
  // Tint palette based on star color
  if (planet.starColor.type === "M") {
    return template.palette + ", deep red tint from M-dwarf star";
  }
  if (planet.starColor.type === "K") {
    return template.palette + ", warm amber tint from K-star";
  }
  return template.palette;
}

/** Compute full physics for a classified planet */
export function buildPhysicsForPlanet(planet: ClassifiedPlanet): {
  gravity: number;
  tempRange: [number, number];
  pressure: number;
  light: string;
  medium: string;
  radiation: string;
  atmosphere: string[];
  waterStatus: string;
  energySources: string[];
} {
  const template = CLASS_TEMPLATES[planet.class];
  return {
    gravity: planet.gravity,
    tempRange: planet.tempRange,
    pressure: template.physicsDefaults.pressure,
    light: planet.class === "ICE_MOON_SUBSURFACE" ? "none"
      : planet.class === "ROGUE_PLANET" ? "none"
      : planet.starColor.type === "M" ? "red-dim"
      : planet.starColor.type === "K" ? "orange-warm"
      : "full-spectrum",
    medium: template.medium,
    radiation: template.physicsDefaults.radiation,
    atmosphere: [template.atmosphereDesc],
    waterStatus: template.physicsDefaults.waterStatus,
    energySources: template.energySources,
  };
}
