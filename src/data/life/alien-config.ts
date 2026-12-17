export interface AlienOption {
  id: string;
  label: string;
  description: string;
  plausibilityModifier: number;
  availableOn?: string[]; // world filter — if undefined, available on all
}

export interface AlienStep {
  id: string;
  question: string;
  paramKey: string;
  options: AlienOption[];
}

const ALL_WORLDS = ["europa", "enceladus", "titan", "mars", "trappist-1e", "proxima-b", "kepler-442b", "k2-18b", "ganymede"];
const OCEAN_WORLDS = ["europa", "enceladus", "trappist-1e", "k2-18b", "ganymede"];
const SURFACE_WORLDS = ["titan", "mars", "trappist-1e", "proxima-b", "kepler-442b"];

export const alienSteps: AlienStep[] = [
  {
    id: "world",
    question: "Choose a World for Your Organism",
    paramKey: "world",
    options: [
      {
        id: "europa",
        label: "Europa",
        description: "Jupiter's ocean moon with a subsurface ocean beneath an icy crust. Tidal heating may drive hydrothermal vents.",
        plausibilityModifier: 0,
      },
      {
        id: "enceladus",
        label: "Enceladus",
        description: "Saturn's geyser moon actively venting water vapor and organics into space. A small but promising ocean world.",
        plausibilityModifier: 0,
      },
      {
        id: "titan",
        label: "Titan",
        description: "Saturn's largest moon with a thick nitrogen atmosphere, methane lakes, and exotic hydrocarbon chemistry.",
        plausibilityModifier: 0,
      },
      {
        id: "mars",
        label: "Mars",
        description: "The Red Planet with evidence of ancient water, subsurface ice, and seasonal brines. Cold and radiation-exposed.",
        plausibilityModifier: 0,
      },
      {
        id: "trappist-1e",
        label: "TRAPPIST-1e",
        description: "A rocky exoplanet in the habitable zone of a red dwarf star. May have surface water and an atmosphere.",
        plausibilityModifier: 0,
      },
      {
        id: "proxima-b",
        label: "Proxima Centauri b",
        description: "The closest exoplanet to Earth at just 4.2 light-years. Rocky, in the habitable zone, but bombarded by stellar flares.",
        plausibilityModifier: -5,
      },
      {
        id: "kepler-442b",
        label: "Kepler-442b",
        description: "A super-Earth orbiting a calm K-type star. One of the highest Earth Similarity Index scores ever recorded.",
        plausibilityModifier: 5,
      },
      {
        id: "k2-18b",
        label: "K2-18b",
        description: "A Hycean world with a hydrogen-rich atmosphere over a global ocean. JWST detected possible biosignature gases.",
        plausibilityModifier: 3,
      },
      {
        id: "ganymede",
        label: "Ganymede",
        description: "Jupiter's largest moon — the only moon with its own magnetosphere. Harbors a deep subsurface ocean between ice layers.",
        plausibilityModifier: -3,
      },
    ],
  },
  {
    id: "biochemistry",
    question: "What Biochemical Basis Does It Use?",
    paramKey: "biochemistry",
    options: [
      {
        id: "carbon",
        label: "Carbon-based",
        description: "Like Earth life — carbon chains with water as solvent. The most well-understood biochemistry.",
        plausibilityModifier: 15,
        availableOn: ALL_WORLDS,
      },
      {
        id: "silicon",
        label: "Silicon-based",
        description: "Silicon polymers in exotic solvents. Theoretically possible but never observed in nature.",
        plausibilityModifier: -10,
        availableOn: ["titan", "mars", "trappist-1e"],
      },
      {
        id: "ammonia",
        label: "Ammonia-based",
        description: "Ammonia as solvent instead of water. Could work at very low temperatures where water freezes.",
        plausibilityModifier: -5,
        availableOn: ["titan", "enceladus", "trappist-1e"],
      },
    ],
  },
  {
    id: "energy",
    question: "How Does It Get Energy?",
    paramKey: "energy",
    options: [
      {
        id: "chemosynthesis",
        label: "Chemosynthesis",
        description: "Energy from chemical reactions — like organisms at deep-sea hydrothermal vents on Earth.",
        plausibilityModifier: 12,
        availableOn: ALL_WORLDS,
      },
      {
        id: "radiation",
        label: "Radiation Harvesting",
        description: "Converts ionizing radiation into metabolic energy, like radiotrophic fungi on Earth.",
        plausibilityModifier: -3,
        availableOn: ["europa", "mars", "trappist-1e"],
      },
      {
        id: "thermal",
        label: "Thermal Gradient",
        description: "Exploits temperature differences between hot vents and cold surroundings for energy.",
        plausibilityModifier: 5,
        availableOn: OCEAN_WORLDS,
      },
      {
        id: "photosynthesis",
        label: "Photosynthesis",
        description: "Uses light from a star to convert CO₂ and water into energy. Requires access to starlight.",
        plausibilityModifier: 10,
        availableOn: ["trappist-1e", "proxima-b", "kepler-442b", "k2-18b"],
      },
    ],
  },
  {
    id: "complexity",
    question: "How Complex Is the Organism?",
    paramKey: "complexity",
    options: [
      {
        id: "single-cell",
        label: "Single-celled",
        description: "A simple microbe — the most likely form of extraterrestrial life. Hardy and adaptable.",
        plausibilityModifier: 15,
        availableOn: ALL_WORLDS,
      },
      {
        id: "colony",
        label: "Colony Organism",
        description: "Cooperative cells forming biofilms or mats — like stromatolites on early Earth.",
        plausibilityModifier: 5,
        availableOn: ALL_WORLDS,
      },
      {
        id: "multicellular",
        label: "Multicellular",
        description: "Differentiated tissues and organs. Requires stable, energy-rich environments.",
        plausibilityModifier: -8,
        availableOn: OCEAN_WORLDS,
      },
      {
        id: "complex",
        label: "Complex / Macro-organism",
        description: "Large, sophisticated organism with specialized organ systems. Very speculative for most worlds.",
        plausibilityModifier: -20,
        availableOn: ["europa", "trappist-1e"],
      },
    ],
  },
  {
    id: "locomotion",
    question: "How Does It Move?",
    paramKey: "locomotion",
    options: [
      {
        id: "swimming",
        label: "Swimming / Jetting",
        description: "Propels through liquid using flagella, cilia, or jet propulsion like cephalopods.",
        plausibilityModifier: 8,
        availableOn: OCEAN_WORLDS,
      },
      {
        id: "crawling",
        label: "Crawling / Burrowing",
        description: "Moves along surfaces or through substrate. Suited for seafloors or underground.",
        plausibilityModifier: 3,
        availableOn: ALL_WORLDS,
      },
      {
        id: "floating",
        label: "Floating / Drifting",
        description: "Passively drifts in currents or atmosphere. Minimal energy expenditure.",
        plausibilityModifier: 5,
        availableOn: ["europa", "enceladus", "titan", "trappist-1e"],
      },
      {
        id: "sessile",
        label: "Sessile / Anchored",
        description: "Stays fixed in place, filtering nutrients from the environment. Like sponges or barnacles.",
        plausibilityModifier: 10,
        availableOn: ALL_WORLDS,
      },
    ],
  },
  {
    id: "senses",
    question: "How Does It Sense Its Environment?",
    paramKey: "senses",
    options: [
      {
        id: "chemoreception",
        label: "Chemoreception",
        description: "Detects chemical gradients — the most fundamental sense, used by all Earth life.",
        plausibilityModifier: 10,
        availableOn: ALL_WORLDS,
      },
      {
        id: "echolocation",
        label: "Echolocation",
        description: "Uses sound waves to navigate dark environments. Useful in subsurface oceans.",
        plausibilityModifier: -5,
        availableOn: OCEAN_WORLDS,
      },
      {
        id: "thermosensing",
        label: "Thermosensing",
        description: "Detects heat sources — critical for finding hydrothermal vents in dark oceans.",
        plausibilityModifier: 5,
        availableOn: ALL_WORLDS,
      },
      {
        id: "electroreception",
        label: "Electroreception",
        description: "Senses electric fields in water, like sharks and rays on Earth.",
        plausibilityModifier: 0,
        availableOn: OCEAN_WORLDS,
      },
    ],
  },
];

export const worldBaseScores: Record<string, number> = {
  europa: 55,
  enceladus: 50,
  titan: 35,
  mars: 30,
  "trappist-1e": 45,
  "proxima-b": 40,
  "kepler-442b": 50,
  "k2-18b": 48,
  "ganymede": 35,
};

export const worldDescriptions: Record<string, { temp: string; pressure: string; environment: string }> = {
  europa: { temp: "86–132 K", pressure: "near vacuum", environment: "Subsurface ocean beneath kilometers of ice, warmed by tidal heating from Jupiter" },
  enceladus: { temp: "33–145 K", pressure: "near vacuum", environment: "Small ocean moon with active hydrothermal vents shooting water into space" },
  titan: { temp: "90–94 K", pressure: "1.5 atm", environment: "Dense nitrogen atmosphere with methane rain, lakes, and hydrocarbon dunes" },
  mars: { temp: "130–308 K", pressure: "0.006 atm", environment: "Cold desert with thin CO₂ atmosphere, subsurface ice, and ancient riverbeds" },
  "trappist-1e": { temp: "200–280 K", pressure: "~1 atm (estimated)", environment: "Rocky exoplanet in the habitable zone of a cool red dwarf star" },
  "proxima-b": { temp: "190–270 K", pressure: "Unknown", environment: "Rocky world orbiting the closest star, battered by intense stellar flares" },
  "kepler-442b": { temp: "230–290 K", pressure: "~1–2 atm (estimated)", environment: "Super-Earth in the habitable zone of a calm orange K-type star" },
  "k2-18b": { temp: "250–300 K", pressure: "High (H₂)", environment: "Hycean world — hydrogen atmosphere over a deep global ocean" },
  "ganymede": { temp: "70–152 K", pressure: "Trace", environment: "Largest moon in the solar system with its own magnetosphere and a deep buried ocean" },
};

export type AlienParams = {
  world: string;
  biochemistry: string;
  energy: string;
  complexity: string;
  locomotion: string;
  senses: string;
};

export function getAvailableOptions(step: AlienStep, selectedWorld: string): AlienOption[] {
  if (step.id === "world") return step.options;
  return step.options.filter(
    (opt) => !opt.availableOn || opt.availableOn.includes(selectedWorld)
  );
}
