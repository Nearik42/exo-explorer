/**
 * Habitat Niche System — bridges the gap between planet-level data (NASA)
 * and organism-level conditions (Environment Engine).
 *
 * Planet surface temp ≠ organism habitat temp.
 * Example: TRAPPIST-1 b surface = 230°C, but organisms in subsurface
 * thermal cracks experience 80-120°C with radiation shielding.
 *
 * This is scientifically valid — Earth extremophiles live in conditions
 * very different from Earth's 15°C average.
 */

export interface HabitatNiche {
  id: string;
  name: string;
  icon: string;
  description: string;
  whyDifferent: string;  // explains planet vs organism temp difference
  earthAnalogue: string;
  estimatedSize: string;
  survivalStrategy: string;
}

interface NicheRule {
  match: (world: string, traits: { biochemistry: string; energy: string; complexity: string; locomotion: string; senses: string }) => boolean;
  niche: HabitatNiche;
}

const NICHE_RULES: NicheRule[] = [
  // Subsurface ocean worlds (Europa, Enceladus)
  {
    match: (w, t) => ["europa", "enceladus", "ganymede"].includes(w) && t.energy === "chemosynthesis",
    niche: {
      id: "hydrothermal-vent", name: "Hydrothermal Vent Zone", icon: "🌋",
      description: "Near deep-ocean hydrothermal vents beneath kilometers of ice, where volcanic heat meets mineral-rich water.",
      whyDifferent: "While the surface is frozen solid (-160°C to -200°C), hydrothermal vents on the ocean floor create warm pockets of 20-100°C — similar to Earth's deep-sea vents.",
      earthAnalogue: "Giant tube worms & chemosynthetic archaea at mid-ocean ridges",
      estimatedSize: "1-500 μm (microscopic to barely visible)",
      survivalStrategy: "Chemosynthesis from vent minerals, pressure-resistant cell walls",
    },
  },
  {
    match: (w, t) => ["europa", "enceladus", "ganymede"].includes(w) && t.energy !== "chemosynthesis",
    niche: {
      id: "ice-subsurface", name: "Ice-Water Interface", icon: "🧊",
      description: "At the boundary between the ice shell and the subsurface ocean, where filtered light or chemical gradients provide energy.",
      whyDifferent: "The ice shell insulates the ocean below. Organisms live at the ice-water boundary where temperatures hover around -2°C to 4°C, not the surface's extreme cold.",
      earthAnalogue: "Psychrophilic algae in Antarctic sea ice",
      estimatedSize: "1-100 μm",
      survivalStrategy: "Antifreeze proteins, slow metabolism adapted to near-freezing conditions",
    },
  },
  // Titan — methane lakes
  {
    match: (w) => w === "titan",
    niche: {
      id: "methane-lake", name: "Methane Lake Shore", icon: "🏖️",
      description: "Along the shores and shallows of Titan's methane/ethane lakes, where liquid hydrocarbons pool.",
      whyDifferent: "Titan's surface is uniformly cold (-179°C), but organisms use liquid methane as solvent instead of water. The environment IS the extreme — they're adapted to it, not hiding from it.",
      earthAnalogue: "No direct analogue — hypothetical 'azotosome' membrane organisms",
      estimatedSize: "10-1000 μm",
      survivalStrategy: "Methane-based biochemistry, extremely slow metabolism, azotosome membranes",
    },
  },
  // Mars — subsurface
  {
    match: (w) => w === "mars",
    niche: {
      id: "mars-subsurface", name: "Subsurface Aquifer", icon: "💧",
      description: "In underground briny water pockets, meters below the Martian surface where radiation is blocked and temperatures are more stable.",
      whyDifferent: "Mars surface is -63°C average with lethal UV radiation. But below the regolith, subsurface aquifers could maintain -20°C to 5°C with radiation shielding.",
      earthAnalogue: "Subsurface lithoautotrophic microbial ecosystems (SLiME) in Earth's deep rock",
      estimatedSize: "0.5-50 μm",
      survivalStrategy: "Radiation-resistant DNA repair, perchlorate tolerance, minimal water requirements",
    },
  },
  // Hot worlds (TRAPPIST-1 b, 55 Cnc e) — subsurface thermal cracks
  {
    match: (w, t) => ["trappist-1-b", "55-cnc-e"].includes(w) && t.locomotion !== "floating",
    niche: {
      id: "thermal-cracks", name: "Subsurface Thermal Cracks", icon: "🪨",
      description: "Deep within rock fractures 50-200m below the scorching surface, where temperatures are significantly cooler and radiation is blocked.",
      whyDifferent: "The planet's surface is 200-500°C, but rock is an excellent insulator. Organisms in deep cracks experience only 80-150°C — still extreme, but survivable for thermophiles.",
      earthAnalogue: "Thermophilic archaea in Yellowstone hot springs & deep mines (Desulforudis audaxviator)",
      estimatedSize: "0.5-20 μm",
      survivalStrategy: "Heat-stable proteins, thermosensing for navigating thermal gradients, chemolithoautotrophy",
    },
  },
  {
    match: (w, t) => ["trappist-1-b", "55-cnc-e"].includes(w) && t.locomotion === "floating",
    niche: {
      id: "upper-atmosphere", name: "Upper Atmosphere", icon: "☁️",
      description: "Floating in the thin upper atmosphere where temperatures drop and UV can be harvested for energy.",
      whyDifferent: "While the surface bakes at 200-500°C, the upper atmosphere (if any exists) could be 0-100°C with access to stellar radiation as an energy source.",
      earthAnalogue: "Airborne microorganisms in Earth's stratosphere",
      estimatedSize: "1-50 μm",
      survivalStrategy: "Gas-filled vesicles for buoyancy, UV-harvesting pigments, desiccation resistance",
    },
  },
  // Habitable zone exoplanets — surface life possible
  {
    match: (w) => ["trappist-1e", "kepler-442b", "proxima-b", "lhs-1140-b", "k2-18b"].includes(w),
    niche: {
      id: "temperate-surface", name: "Temperate Surface / Ocean", icon: "🌊",
      description: "On the surface or in shallow oceans of a potentially habitable world, where liquid water may exist.",
      whyDifferent: "This world is in the habitable zone — organism conditions roughly match the planet's equilibrium temperature. Minor variations from altitude, latitude, or ocean depth.",
      earthAnalogue: "Marine microorganisms or surface biofilms, depending on complexity",
      estimatedSize: "Variable (μm to cm depending on complexity)",
      survivalStrategy: "Adapted to local stellar spectrum, potentially tide-locked day/night conditions",
    },
  },
  // Hot gas giants (WASP worlds, HD 189733 b)
  {
    match: (w) => ["wasp-39-b", "wasp-121-b", "hd-189733-b"].includes(w),
    niche: {
      id: "cloud-layer", name: "Atmospheric Cloud Layer", icon: "🌤️",
      description: "Suspended in specific atmospheric layers where temperature and pressure happen to be Earth-like, despite the planet being a gas giant.",
      whyDifferent: "The 'surface' of a gas giant can be 1,000°C+, but at certain altitudes (1-10 bar pressure), temperatures drop to 0-100°C. Life would float here, never touching a surface.",
      earthAnalogue: "Hypothetical Venusian cloud life (proposed by Sagan & others)",
      estimatedSize: "1-100 μm",
      survivalStrategy: "Buoyancy mechanisms, acid/UV resistance, aerial reproduction cycle",
    },
  },
];

// Fallback niche for worlds not explicitly covered
const FALLBACK_NICHE: HabitatNiche = {
  id: "generic-surface", name: "Surface / Near-Surface", icon: "🌐",
  description: "On or near the world's surface, in conditions broadly matching the planet's equilibrium state.",
  whyDifferent: "Organism conditions approximate the planet's bulk properties. Microhabitat variations (depth, shelter, altitude) may create local differences.",
  earthAnalogue: "Varies by complexity — from bacteria to complex multicellular life",
  estimatedSize: "Variable",
  survivalStrategy: "Adapted to local environmental extremes",
};

export function deriveHabitatNiche(
  world: string,
  traits: { biochemistry: string; energy: string; complexity: string; locomotion: string; senses: string }
): HabitatNiche {
  const cleanWorld = world.replace(/^dynamic:/, "").toLowerCase().replace(/\s+/g, "-");
  for (const rule of NICHE_RULES) {
    if (rule.match(cleanWorld, traits)) return rule.niche;
  }
  return FALLBACK_NICHE;
}


/**
 * Get ALL possible habitat niches for a given world.
 * Used on planet detail pages to show "Possible Environments".
 * Returns multiple niches because different organisms could inhabit different zones.
 */

export interface WorldNiche {
  niche: HabitatNiche;
  /** Which trait combinations lead to this niche */
  typicalOrganism: string;
  /** Probability/likelihood label */
  likelihood: "confirmed-analogue" | "scientifically-plausible" | "speculative" | "highly-speculative";
}

const WORLD_NICHES: Record<string, WorldNiche[]> = {
  europa: [
    {
      niche: {
        id: "hydrothermal-vent", name: "Hydrothermal Vent Zone", icon: "🌋",
        description: "Hydrothermal vents on Europa's ocean floor, where tidal heating from Jupiter creates warm, mineral-rich oases in the otherwise freezing subsurface ocean (~-173°C surface, but vents can reach ~77°C (350K)).",
        whyDifferent: "Europa's surface is -160°C frozen ice, but tidal heating from Jupiter's gravity drives volcanic activity on the seafloor. Vent temperatures can reach 60-80°C — comparable to Earth's deep-sea vents where thriving ecosystems exist without sunlight.",
        earthAnalogue: "Lost City hydrothermal field (Atlantic Ocean) — chemosynthetic archaea, giant tube worms (Riftia pachyptila)",
        estimatedSize: "1-500 μm",
        survivalStrategy: "Chemosynthesis from H₂ and mineral sulfides",
      },
      typicalOrganism: "Chemosynthetic single-celled or colonial organisms",
      likelihood: "scientifically-plausible",
    },
    {
      niche: {
        id: "ice-water-interface", name: "Ice-Water Interface", icon: "🧊",
        description: "The boundary layer between Europa's ice shell (15-25km thick) and the ocean below. Chemical gradients and oxidants percolating down from irradiated surface ice create a unique energy source.",
        whyDifferent: "Jupiter's radiation bombards the surface ice, creating oxidants (O₂, H₂O₂) that slowly percolate downward. Where they meet the reducing ocean water, chemical energy becomes available — similar to how Earth's cave ecosystems work.",
        earthAnalogue: "Subglacial Lake Vostok microbial communities (Antarctica), sea-ice algae",
        estimatedSize: "1-100 μm",
        survivalStrategy: "Antifreeze proteins, slow metabolism, oxidant-reductant chemistry",
      },
      typicalOrganism: "Psychrophilic (cold-loving) microorganisms",
      likelihood: "scientifically-plausible",
    },
  ],
  enceladus: [
    {
      niche: {
        id: "hydrothermal-vent", name: "Hydrothermal Vent Zone", icon: "🌋",
        description: "Enceladus has confirmed hydrothermal activity — Cassini detected silica nanoparticles and molecular hydrogen in its plumes, indicating water-rock reactions at 50-90°C on the ocean floor.",
        whyDifferent: "Surface is -198°C, but Cassini data confirms the ocean floor hosts active hydrothermal vents. The presence of H₂ is particularly significant — it's an energy source that methanogens on Earth use directly.",
        earthAnalogue: "Methanogenic archaea in Earth's deep-sea vents (Methanopyrus kandleri, grows at 122°C)",
        estimatedSize: "0.5-50 μm",
        survivalStrategy: "Methanogenesis (CO₂ + H₂ → CH₄), pressure-tolerant cell membranes",
      },
      typicalOrganism: "Methanogenic archaea or chemolithoautotrophs",
      likelihood: "scientifically-plausible",
    },
  ],
  titan: [
    {
      niche: {
        id: "methane-lake", name: "Hydrocarbon Lakes & Seas", icon: "🏖️",
        description: "Titan's surface hosts confirmed lakes and seas of liquid methane/ethane (Kraken Mare, Ligeia Mare, Ontario Lacus). At -179°C, these are the only known stable surface liquids besides Earth's oceans.",
        whyDifferent: "Titan IS cold everywhere (-179°C) — there's no warmer niche. Hypothetical life would use liquid methane as a solvent instead of water, requiring completely alien biochemistry (azotosome membranes instead of lipid bilayers).",
        earthAnalogue: "No direct Earth analogue — closest concept: hypothetical 'azotosome' membranes (Cornell 2015 study, Stevenson et al.)",
        estimatedSize: "10-1000 μm (speculation based on energy availability)",
        survivalStrategy: "Methane solvent, azotosome membranes, acetylene/hydrogen energy cycle",
      },
      typicalOrganism: "Hypothetical methane-based microorganisms",
      likelihood: "speculative",
    },
    {
      niche: {
        id: "subsurface-water", name: "Subsurface Water-Ammonia Ocean", icon: "💧",
        description: "Models predict a water-ammonia ocean 50-100km beneath Titan's ice crust. This ammonia-water mix stays liquid at -97°C and could support more 'conventional' carbon-water biochemistry.",
        whyDifferent: "Far below the frozen methane surface, ammonia acts as antifreeze maintaining a liquid water layer. This is a more Earth-like environment, but completely isolated from the surface.",
        earthAnalogue: "Deep subsurface microbial ecosystems on Earth (kilometers deep in rock)",
        estimatedSize: "0.5-50 μm",
        survivalStrategy: "Ammonia-tolerant biochemistry, chemolithoautotrophy",
      },
      typicalOrganism: "Carbon-based chemosynthetic organisms in ammonia-water",
      likelihood: "speculative",
    },
  ],
  mars: [
    {
      niche: {
        id: "subsurface-aquifer", name: "Subsurface Briny Aquifers", icon: "💧",
        description: "Radar data (MARSIS) suggests possible liquid water reservoirs beneath Mars's south polar cap, kept liquid by dissolved perchlorates that lower the freezing point to -70°C.",
        whyDifferent: "Mars surface averages -63°C with lethal UV (no ozone layer, no magnetosphere). But 1-5m of regolith blocks radiation, and subsurface brines could remain liquid at -20°C to 0°C.",
        earthAnalogue: "Don Juan Pond (Antarctica) — hypersaline, CaCl₂-rich, liquid at -50°C; Deep mine microbes (Desulforudis audaxviator)",
        estimatedSize: "0.2-10 μm",
        survivalStrategy: "Perchlorate metabolism, radiation-resistant DNA repair (like Deinococcus radiodurans), minimal water activity",
      },
      typicalOrganism: "Extremophilic chemolithoautotrophic bacteria",
      likelihood: "scientifically-plausible",
    },
    {
      niche: {
        id: "cave-system", name: "Lava Tube Cave Systems", icon: "🕳️",
        description: "Mars has confirmed lava tube entrances (Arsia Mons region). These caves provide UV shielding, stable temperatures (~-20°C year-round vs. -143°C to 35°C surface swings), and potential water ice deposits.",
        whyDifferent: "Surface is irradiated and temperature-extreme. Lava tubes maintain constant ~-20°C, block UV entirely, and may trap water ice — creating the most habitable near-surface environment on Mars.",
        earthAnalogue: "Cave-dwelling chemolithoautotrophic biofilms (Movile Cave, Romania — isolated 5.5M years, no sunlight)",
        estimatedSize: "0.5-50 μm",
        survivalStrategy: "Cave biofilm communities, chemolithotrophy from rock minerals",
      },
      typicalOrganism: "Biofilm-forming chemolithotrophs",
      likelihood: "scientifically-plausible",
    },
  ],
  "trappist-1-b": [
    {
      niche: {
        id: "thermal-cracks", name: "Subsurface Thermal Cracks", icon: "🪨",
        description: "TRAPPIST-1 b receives 4× Earth's stellar flux, making the surface likely 230-500°C. JWST (2023) found no detectable atmosphere. However, rock fractures 50-200m deep could be 80-150°C with no radiation.",
        whyDifferent: "The surface is scorched and airless (JWST confirmed). But rock insulates well — Earth's deep mines are 60°C at 3km depth with stable conditions. At 50-200m on TRAPPIST-1 b, conditions could match Earth's hottest extremophile habitats.",
        earthAnalogue: "Deep South African gold mines: Desulforudis audaxviator (lives 2.8km deep, isolated millions of years, uses radiolysis for energy)",
        estimatedSize: "0.3-10 μm",
        survivalStrategy: "Radiolysis-powered chemolithotrophy, heat-stable proteins, thermosensing",
      },
      typicalOrganism: "Thermophilic to hyperthermophilic single-celled organisms",
      likelihood: "speculative",
    },
  ],
  "55-cnc-e": [
    {
      niche: {
        id: "magma-interface", name: "Magma-Rock Interface Zone", icon: "🔥",
        description: "55 Cancri e likely has a partial magma ocean on its dayside (~2,227°C (2,500K)). At the boundary between molten and solid rock on the nightside or terminator, temperatures could drop to 227-527°C (500-800K).",
        whyDifferent: "The dayside is molten lava (2,500K+), far too hot. But the nightside of this tidally locked world is dramatically cooler. At the magma-solid rock boundary, extreme thermophilic chemistry might be possible — though this pushes the limits of what we consider 'life'.",
        earthAnalogue: "No Earth analogue — exceeds all known extremophile temperature limits (current record: 130°C / 403K for Methanopyrus kandleri strain 116)",
        estimatedSize: "Theoretical: <1 μm",
        survivalStrategy: "Hypothetical silicon-based or iron-sulfur mineral biochemistry",
      },
      typicalOrganism: "Highly speculative mineral-based proto-organisms",
      likelihood: "highly-speculative",
    },
  ],
  "trappist-1e": [
    {
      niche: {
        id: "terminator-ocean", name: "Terminator Zone Ocean", icon: "🌊",
        description: "TRAPPIST-1 e is in the habitable zone of its red dwarf star. Being tidally locked, the most habitable region is the terminator (day-night boundary) where temperatures are moderate and liquid water is most likely.",
        whyDifferent: "The permanent dayside may be too hot, the nightside frozen. But the ring-shaped terminator zone — like a permanent twilight strip circling the planet — maintains stable temperatures of -10°C to 25°C with possible oceans.",
        earthAnalogue: "Earth's temperate oceans; closest concept: Iceland's geothermally heated coastal waters under dim winter light",
        estimatedSize: "Variable — μm to meters depending on evolutionary time",
        survivalStrategy: "Adapted to dim red/infrared light, photosynthesis shifted to near-IR wavelengths",
      },
      typicalOrganism: "From microbes to potentially complex life (given enough time)",
      likelihood: "scientifically-plausible",
    },
  ],
  "proxima-b": [
    {
      niche: {
        id: "subsurface-ocean", name: "Subsurface Ocean (if present)", icon: "🌊",
        description: "Proxima b orbits the nearest star to our Sun (4.2 ly) in the habitable zone. However, Proxima Centauri has frequent violent superflares that may have stripped the atmosphere. If water exists, it's likely subsurface.",
        whyDifferent: "Superflares deliver 100× normal UV flux every few days, sterilizing exposed surfaces. Any life must be underground or in deep water. A subsurface ocean (like Europa's) could be shielded and habitable.",
        earthAnalogue: "Deep ocean life that's shielded from surface conditions; Deinococcus radiodurans (radiation-resistant)",
        estimatedSize: "1-100 μm",
        survivalStrategy: "Extreme radiation resistance, rapid DNA repair, subsurface dwelling",
      },
      typicalOrganism: "Radiation-resistant chemosynthetic microorganisms",
      likelihood: "speculative",
    },
  ],
  "kepler-442b": [
    {
      niche: {
        id: "surface-ocean", name: "Surface Ocean & Landmasses", icon: "🌍",
        description: "Kepler-442b receives 73% of Earth's stellar flux from a stable K-type star (less prone to flares than M-dwarfs). At 1.3× Earth gravity, with likely surface water, this is among the most Earth-like environments known.",
        whyDifferent: "Organism conditions closely match the planet's bulk properties. The K-type star provides warm orange light with less UV than our Sun — potentially ideal for photosynthesis shifted toward orange-red wavelengths.",
        earthAnalogue: "Earth itself — but under warmer, orange-tinted light with 30% higher gravity",
        estimatedSize: "μm to potentially meters (high gravity favors compact forms)",
        survivalStrategy: "Orange-light-adapted photosynthesis, stockier body plans due to 1.3g gravity",
      },
      typicalOrganism: "Potentially complex multicellular life (most Earth-like conditions in catalog)",
      likelihood: "scientifically-plausible",
    },
  ],
  "k2-18b": [
    {
      niche: {
        id: "hycean-ocean", name: "Hycean Ocean Surface", icon: "🌊",
        description: "K2-18b is a confirmed Hycean world — JWST detected CO₂, CH₄, and possibly DMS (dimethyl sulfide, produced by marine phytoplankton on Earth). A thick H₂ atmosphere presses down on a global ocean with no land.",
        whyDifferent: "The thick hydrogen atmosphere creates a greenhouse effect keeping the ocean at 250-300K despite the dim red dwarf star. Surface pressure is extreme (~100+ atm) but the ocean surface itself may be habitable.",
        earthAnalogue: "Earth's deep ocean (high pressure but habitable); DMS detection parallels marine phytoplankton ecosystems",
        estimatedSize: "1-1000 μm",
        survivalStrategy: "Pressure-tolerant marine organisms, possible DMS-producing biochemistry similar to Earth phytoplankton",
      },
      typicalOrganism: "Marine microorganisms — possibly photosynthetic in dim filtered light",
      likelihood: "scientifically-plausible",
    },
  ],
  "lhs-1140-b": [
    {
      niche: {
        id: "hycean-subsurface", name: "Temperate Subsurface Ocean", icon: "🌊",
        description: "LHS 1140 b may be a water world or mini-Neptune. Recent JWST observations suggest it could have a N₂-dominated atmosphere with possible surface water. At 1.7× Earth radius, it likely has deep oceans.",
        whyDifferent: "If it has surface water, conditions in the upper ocean broadly match the equilibrium temperature. Deep ocean conditions would be warmer due to pressure and potential geothermal heating.",
        earthAnalogue: "Earth's deep ocean with high pressure; possibly similar to K2-18b but smaller",
        estimatedSize: "1-500 μm",
        survivalStrategy: "Adapted to high pressure, possible chemosynthesis near ocean floor vents",
      },
      typicalOrganism: "Marine chemosynthetic or photosynthetic microorganisms",
      likelihood: "scientifically-plausible",
    },
  ],
  ganymede: [
    {
      niche: {
        id: "sandwiched-ocean", name: "Ice-Sandwiched Ocean Layer", icon: "🧊",
        description: "Ganymede's ocean is unique: sandwiched between an upper ice shell and a high-pressure ice layer below (~100km deep). Unlike Europa, the ocean may not contact rock directly, limiting chemical energy.",
        whyDifferent: "Surface is -163°C, but the ocean layer at ~100km depth is estimated at about -23 to 7°C. Ganymede's own magnetosphere provides some radiation shielding — unique among moons.",
        earthAnalogue: "Isolated deep ocean ecosystems; Ganymede's own magnetosphere is a unique feature with no Earth moon analogue",
        estimatedSize: "0.5-100 μm",
        survivalStrategy: "Energy from ice-water interface chemistry, possible salt-driven reactions",
      },
      typicalOrganism: "Chemolithoautotrophic microorganisms in a dark, pressurized ocean",
      likelihood: "speculative",
    },
  ],
  "wasp-39-b": [
    {
      niche: {
        id: "temperate-cloud", name: "Temperate Atmospheric Layer", icon: "☁️",
        description: "WASP-39 b is a hot gas giant with no surface. JWST provided the first detailed exoplanet atmosphere spectrum (2022), detecting H₂O, CO₂, SO₂, Na, and K. At certain altitude bands (0.1-1 bar), temperatures match 0-100°C.",
        whyDifferent: "The deep atmosphere is 1,000°C+, but at specific altitude bands, temperature and pressure can be Earth-like. Life would be permanently airborne — floating in clouds, never touching a surface that doesn't exist.",
        earthAnalogue: "Hypothetical Venusian cloud microbes (Greaves et al. phosphine detection debate, 2020); Earth's atmospheric microbiome",
        estimatedSize: "1-50 μm (must stay aloft)",
        survivalStrategy: "Gas vesicles for buoyancy, cloud-droplet habitat, H₂O/SO₂ chemistry",
      },
      typicalOrganism: "Hypothetical cloud-dwelling aeroplankton",
      likelihood: "highly-speculative",
    },
  ],
  "wasp-121-b": [
    {
      niche: {
        id: "ultra-hot-cloud", name: "Nightside Cloud Layer", icon: "🌙",
        description: "WASP-121 b is an ultra-hot Jupiter with metal-vaporizing dayside temps (~3,127°C (3,400K+)). JWST detected VO, TiO, and metals in the atmosphere. The nightside is dramatically cooler (~1,227°C (1,500K)) with possible exotic cloud chemistry.",
        whyDifferent: "The dayside is hotter than some stars (metals exist as gas!). But the nightside can be 500-1,700°C cooler. Even this is too hot for Earth-like chemistry, but exotic mineral-based processes are theoretically possible.",
        earthAnalogue: "No Earth analogue — temperatures exceed all known biology. Purely theoretical.",
        estimatedSize: "Theoretical: sub-μm",
        survivalStrategy: "Hypothetical high-temperature mineral catalysis (not biology as we know it)",
      },
      typicalOrganism: "Beyond current biological understanding",
      likelihood: "highly-speculative",
    },
  ],
  "hd-189733-b": [
    {
      niche: {
        id: "glass-rain-layer", name: "Mid-Atmosphere Temperate Zone", icon: "🌧️",
        description: "HD 189733 b is famous for its blue color (silicate rain — literal glass raining sideways at 7,000 km/h) and ~927°C. A narrow atmospheric layer at ~0.1 bar might reach -73 to 127°C.",
        whyDifferent: "The visible atmosphere is hellish (glass rain, 2 km/s winds). But modeling shows a narrow altitude band where conditions briefly become temperate — though the extreme wind shear would make it challenging.",
        earthAnalogue: "No Earth analogue for the environment; wind speeds far exceed any terrestrial storm",
        estimatedSize: "Theoretical: <10 μm (extreme wind survival)",
        survivalStrategy: "Hypothetical spore-like dormant forms that activate in brief calm pockets",
      },
      typicalOrganism: "Purely theoretical — most hostile atmosphere studied by JWST",
      likelihood: "highly-speculative",
    },
  ],
};

/**
 * Get all possible habitat niches for a world.
 * Returns array sorted by likelihood (most plausible first).
 */
export function getNichesForWorld(world: string): WorldNiche[] {
  const cleanWorld = world.replace(/^dynamic:/, "").toLowerCase().replace(/\s+/g, "-");
  const niches = WORLD_NICHES[cleanWorld];
  if (!niches) return [];
  
  const likelihoodOrder: Record<string, number> = {
    "confirmed-analogue": 0,
    "scientifically-plausible": 1,
    "speculative": 2,
    "highly-speculative": 3,
  };
  
  return [...niches].sort((a, b) => (likelihoodOrder[a.likelihood] ?? 9) - (likelihoodOrder[b.likelihood] ?? 9));
}
