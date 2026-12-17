// Scientifically grounded planet stats for the Alien Designer
// Sources: NASA, ESA, peer-reviewed papers
// Stats are normalized to 0-100 for visual bar display

export interface PlanetStat {
  label: string;
  value: number;     // 0-100 normalized
  display: string;   // Human-readable value
  tooltip?: string;  // Optional explanation
}

export interface PlanetProfile {
  name: string;
  system: string;
  type: string;
  habitabilityScore: number;  // 0-100
  stats: PlanetStat[];
  elements: string[];         // Key elements available
  energySources: string[];    // Available energy sources
  keyFact: string;            // One-liner standout fact
}

export const PLANET_PROFILES: Record<string, PlanetProfile> = {
  europa: {
    name: "Europa",
    system: "Jupiter System",
    type: "Ice Moon",
    habitabilityScore: 78,
    stats: [
      { label: "Temperature", value: 15, display: "86–132 K", tooltip: "Surface is -160°C, ocean may be warmer near vents" },
      { label: "Gravity", value: 13, display: "0.134 g", tooltip: "Walking would feel like floating" },
      { label: "Water", value: 95, display: "Subsurface Ocean", tooltip: "2-3x more water than all Earth's oceans combined" },
      { label: "Radiation", value: 85, display: "5.4 Sv/day", tooltip: "Jupiter's magnetosphere bombards the surface" },
      { label: "Atmosphere", value: 2, display: "Trace O₂", tooltip: "Essentially vacuum at the surface" },
      { label: "Tidal Energy", value: 90, display: "Very High", tooltip: "Jupiter's gravity heats the interior through tidal flexing" },
    ],
    elements: ["H₂O", "O₂", "H₂", "Na", "Mg", "SO₄"],
    energySources: ["Chemosynthesis", "Thermal Gradients", "Radiation"],
    keyFact: "May harbor 2-3× more liquid water than Earth",
  },
  enceladus: {
    name: "Enceladus",
    system: "Saturn System",
    type: "Ice Moon",
    habitabilityScore: 72,
    stats: [
      { label: "Temperature", value: 10, display: "33–145 K", tooltip: "Near absolute zero at surface, warmer at vents" },
      { label: "Gravity", value: 1, display: "0.011 g", tooltip: "You'd weigh ~0.7 kg — basically microgravity" },
      { label: "Water", value: 80, display: "Subsurface Ocean", tooltip: "Global ocean confirmed by Cassini mission" },
      { label: "Radiation", value: 20, display: "Low", tooltip: "Saturn's magnetosphere is much weaker than Jupiter's" },
      { label: "Atmosphere", value: 3, display: "H₂O vapor", tooltip: "Geysers create a thin water vapor envelope" },
      { label: "Tidal Energy", value: 70, display: "High", tooltip: "Saturn's tidal forces power hydrothermal vents" },
    ],
    elements: ["H₂O", "CO₂", "CH₄", "NH₃", "H₂", "SiO₂"],
    energySources: ["Chemosynthesis", "Thermal Gradients"],
    keyFact: "Active geysers shoot water + organics into space",
  },
  titan: {
    name: "Titan",
    system: "Saturn System",
    type: "Methane Moon",
    habitabilityScore: 45,
    stats: [
      { label: "Temperature", value: 8, display: "90–94 K", tooltip: "-179°C — methane exists as liquid here" },
      { label: "Gravity", value: 14, display: "0.138 g", tooltip: "Similar to our Moon" },
      { label: "Water", value: 20, display: "Subsurface (deep)", tooltip: "Possible water-ammonia ocean far below the surface" },
      { label: "Radiation", value: 5, display: "Very Low", tooltip: "Thick atmosphere blocks most radiation" },
      { label: "Atmosphere", value: 95, display: "1.5 atm N₂", tooltip: "Thicker than Earth's! 95% nitrogen, 5% methane" },
      { label: "Liquid Surface", value: 75, display: "Methane Lakes", tooltip: "Only other body with stable surface liquid" },
    ],
    elements: ["CH₄", "C₂H₆", "N₂", "HCN", "H₂O (deep)", "C₂H₂"],
    energySources: ["Chemosynthesis", "Acetylene Reduction"],
    keyFact: "The only moon with a thick atmosphere and surface lakes",
  },
  mars: {
    name: "Mars",
    system: "Sol System",
    type: "Rocky Planet",
    habitabilityScore: 35,
    stats: [
      { label: "Temperature", value: 30, display: "130–308 K", tooltip: "Summer noon at equator can reach 20°C!" },
      { label: "Gravity", value: 38, display: "0.38 g", tooltip: "About 1/3 of Earth's gravity" },
      { label: "Water", value: 35, display: "Subsurface Ice", tooltip: "Massive ice deposits detected, possible brines" },
      { label: "Radiation", value: 65, display: "0.67 mSv/day", tooltip: "No magnetic field = no radiation shield" },
      { label: "Atmosphere", value: 8, display: "0.006 atm CO₂", tooltip: "Too thin for liquid water on the surface" },
      { label: "Organics", value: 45, display: "Detected", tooltip: "Curiosity rover found organic molecules in rock" },
    ],
    elements: ["CO₂", "H₂O", "Fe₂O₃", "SiO₂", "Perchlorates", "S"],
    energySources: ["Chemosynthesis", "Radiation", "Photosynthesis (weak)"],
    keyFact: "Ancient riverbeds suggest it was once warm and wet",
  },
  "trappist-1e": {
    name: "TRAPPIST-1e",
    system: "TRAPPIST-1 (39 ly)",
    type: "Rocky Exoplanet",
    habitabilityScore: 82,
    stats: [
      { label: "Temperature", value: 55, display: "200–280 K (est.)", tooltip: "In the habitable zone — liquid water possible" },
      { label: "Gravity", value: 80, display: "~0.93 g", tooltip: "Almost identical to Earth" },
      { label: "Water", value: 70, display: "Likely (models)", tooltip: "Models predict significant water content" },
      { label: "Radiation", value: 50, display: "Moderate", tooltip: "Red dwarf flares are a concern" },
      { label: "Atmosphere", value: 60, display: "~1 atm (est.)", tooltip: "JWST is actively studying this" },
      { label: "Starlight", value: 40, display: "Dim Red", tooltip: "Star is much cooler and dimmer than our Sun" },
    ],
    elements: ["H₂O (?)", "CO₂ (?)", "N₂ (?)", "O₂ (?)", "Fe", "Si"],
    energySources: ["Photosynthesis", "Chemosynthesis", "Radiation"],
    keyFact: "Most Earth-like exoplanet discovered so far",
  },
};

// === NEW WORLDS ===

PLANET_PROFILES["proxima-b"] = {
  name: "Proxima Centauri b",
  system: "Alpha Centauri (4.2 ly)",
  type: "Rocky Exoplanet",
  habitabilityScore: 68,
  stats: [
    { label: "Temperature", value: 45, display: "190–270 K (est.)", tooltip: "Depends heavily on atmosphere presence" },
    { label: "Gravity", value: 90, display: "~1.1 g", tooltip: "Slightly heavier than Earth" },
    { label: "Water", value: 50, display: "Possible", tooltip: "In habitable zone, but stellar activity is intense" },
    { label: "Radiation", value: 80, display: "Very High", tooltip: "Proxima Centauri has frequent superflares" },
    { label: "Atmosphere", value: 40, display: "Uncertain", tooltip: "Flares may have stripped it away" },
    { label: "Starlight", value: 30, display: "Dim Red", tooltip: "65% of Earth's insolation from a red dwarf" },
  ],
  elements: ["H₂O (?)", "CO₂ (?)", "N₂ (?)", "Fe", "Si", "Mg"],
  energySources: ["Photosynthesis", "Chemosynthesis", "Radiation"],
  keyFact: "The closest known exoplanet to our solar system",
};

PLANET_PROFILES["kepler-442b"] = {
  name: "Kepler-442b",
  system: "Kepler-442 (1,206 ly)",
  type: "Super-Earth",
  habitabilityScore: 84,
  stats: [
    { label: "Temperature", value: 60, display: "230–290 K (est.)", tooltip: "Smack in the habitable zone" },
    { label: "Gravity", value: 70, display: "~1.3 g (est.)", tooltip: "About 30% heavier than Earth — 2.3 Earth masses" },
    { label: "Water", value: 75, display: "Very Likely", tooltip: "Models strongly favor surface oceans" },
    { label: "Radiation", value: 30, display: "Low", tooltip: "K-type star is calmer than red dwarfs" },
    { label: "Atmosphere", value: 70, display: "Likely thick", tooltip: "Mass suggests it retained a substantial atmosphere" },
    { label: "Starlight", value: 65, display: "Warm Orange", tooltip: "73% of Earth's insolation from a K-type star" },
  ],
  elements: ["H₂O (?)", "CO₂", "N₂ (?)", "O₂ (?)", "Fe", "Si"],
  energySources: ["Photosynthesis", "Chemosynthesis"],
  keyFact: "One of the highest Earth Similarity Index scores ever recorded (ESI 0.84)",
};

PLANET_PROFILES["k2-18b"] = {
  name: "K2-18b",
  system: "K2-18 (124 ly)",
  type: "Hycean World",
  habitabilityScore: 75,
  stats: [
    { label: "Temperature", value: 50, display: "250–300 K (est.)", tooltip: "Potentially warm enough for liquid water" },
    { label: "Gravity", value: 55, display: "~2.6 g (est.)", tooltip: "8.6 Earth masses — significantly heavier" },
    { label: "Water", value: 85, display: "H₂-rich ocean", tooltip: "JWST detected CO₂ and CH₄ — consistent with ocean world" },
    { label: "Radiation", value: 35, display: "Moderate", tooltip: "Red dwarf but less active than Proxima" },
    { label: "Atmosphere", value: 90, display: "Thick H₂", tooltip: "Hydrogen-rich atmosphere confirmed by JWST" },
    { label: "Biosignature", value: 60, display: "DMS hint", tooltip: "JWST tentatively detected dimethyl sulfide — produced by life on Earth" },
  ],
  elements: ["H₂O", "CO₂", "CH₄", "DMS (?)", "H₂", "N₂"],
  energySources: ["Chemosynthesis", "Photosynthesis (red-shifted)"],
  keyFact: "JWST detected possible biosignature gas (dimethyl sulfide) in its atmosphere",
};

PLANET_PROFILES["ganymede"] = {
  name: "Ganymede",
  system: "Jupiter System",
  type: "Ice Moon",
  habitabilityScore: 55,
  stats: [
    { label: "Temperature", value: 12, display: "70–152 K", tooltip: "Surface is around -160°C" },
    { label: "Gravity", value: 15, display: "0.146 g", tooltip: "Slightly more than our Moon" },
    { label: "Water", value: 85, display: "Subsurface Ocean", tooltip: "Ocean sandwiched between ice layers, ~100km deep" },
    { label: "Radiation", value: 55, display: "Moderate", tooltip: "Own magnetosphere provides partial shielding!" },
    { label: "Atmosphere", value: 5, display: "Trace O₂", tooltip: "Thin oxygen exosphere detected by Hubble" },
    { label: "Magnetic Field", value: 70, display: "Yes!", tooltip: "Only moon in the solar system with its own magnetosphere" },
  ],
  elements: ["H₂O", "O₂", "MgSO₄", "Fe", "Si", "Na"],
  energySources: ["Chemosynthesis", "Thermal Gradients", "Radiation"],
  keyFact: "The only moon with its own magnetosphere — and the largest moon in the solar system",
};
