/**
 * Adaptation Engine — derives creature specifications from environment + user traits.
 * Deterministic. No API calls.
 */

import { type EnvironmentConstraints } from "./environment-engine";
import { type AlienParams, alienSteps } from "@/data/life/alien-config";

export interface TraitCompatibility {
  trait: string;
  value: string;
  compatible: "ideal" | "plausible" | "unusual" | "implausible";
  explanation: string;
  adaptation: string;
}

export interface CreatureSpec {
  sizeEstimate: string;
  bodyPlanDescription: string;
  locomotionDescription: string;
  feedingDescription: string;
  sensingDescription: string;
  traitCompatibility: TraitCompatibility[];
  visualTraits: string[];
  survivalStrategy: string;
  ecologicalNiche: string;
  designVariants: [string, string];
}

function getLabel(paramKey: string, value: string): string {
  const step = alienSteps.find(s => s.paramKey === paramKey);
  return step?.options.find(o => o.id === value)?.label || value;
}

function assessEnergy(energy: string, env: EnvironmentConstraints): TraitCompatibility {
  const label = getLabel("energy", energy);
  
  if (energy === "photosynthesis") {
    if (env.lightLevel === "none") return {
      trait: "Energy", value: label, compatible: "implausible",
      explanation: "No light reaches this environment — photosynthesis is impossible in the traditional sense.",
      adaptation: "The organism hosts chemoluminescent symbiotic bacteria that produce faint light, which it absorbs through modified chloroplast-like organelles. Extremely inefficient (~0.01% of Earth photosynthesis) but supplemented by chemical energy."
    };
    if (env.lightLevel === "dim") return {
      trait: "Energy", value: label, compatible: "unusual",
      explanation: "Light is extremely dim here — ~100× weaker than Earth sunlight.",
      adaptation: "Evolved enormous light-catching surface area with hyper-sensitive pigments tuned to the available spectrum. Metabolism is very slow due to limited energy input."
    };
    return { trait: "Energy", value: label, compatible: "ideal", explanation: "Sufficient light available for photosynthesis.", adaptation: "Standard photosynthetic pigments adapted to the local star's spectrum." };
  }
  
  if (energy === "chemosynthesis") {
    if (env.medium.includes("water")) return {
      trait: "Energy", value: label, compatible: "ideal",
      explanation: "Hydrothermal vents provide abundant chemical energy in this subsurface ocean.",
      adaptation: "Oxidizes hydrogen sulfide or dissolved hydrogen through specialized enzyme systems, similar to Earth's deep-sea vent ecosystems."
    };
    return { trait: "Energy", value: label, compatible: "plausible", explanation: "Chemical energy sources exist but may be less concentrated than in ocean vents.", adaptation: "Metabolizes locally available chemicals from rock or atmospheric reactions." };
  }

  if (energy === "radiation") {
    if (env.radiationLevel === "extreme" || env.radiationLevel === "high") return {
      trait: "Energy", value: label, compatible: "plausible",
      explanation: "High radiation environment — radiotrophic metabolism is plausible.",
      adaptation: "Uses melanin-like pigments to capture ionizing radiation and convert it to chemical energy, similar to Chernobyl fungi (Cryptococcus neoformans) on Earth."
    };
    return { trait: "Energy", value: label, compatible: "unusual", explanation: "Radiation levels are moderate — limited energy available.", adaptation: "Concentrates trace radiation through biological amplification structures." };
  }

  if (energy === "thermal") {
    if (env.surfaceTempK[1] - env.surfaceTempK[0] > 50) return {
      trait: "Energy", value: label, compatible: "plausible",
      explanation: "Large temperature gradients exist in this environment.",
      adaptation: "Exploits temperature differential between hot vents and cold ambient water/atmosphere using biological thermoelectric conversion."
    };
    return { trait: "Energy", value: label, compatible: "unusual", explanation: "Temperature gradients are minimal.", adaptation: "Positions itself at the boundary between warm and cool microenvironments." };
  }

  return { trait: "Energy", value: label, compatible: "plausible", explanation: "Energy source is available.", adaptation: "Standard metabolic pathways." };
}

function assessLocomotion(locomotion: string, env: EnvironmentConstraints): TraitCompatibility {
  const label = getLabel("locomotion", locomotion);

  if (locomotion === "swimming") {
    if (!env.medium.includes("water") && env.medium !== "liquid-methane") return {
      trait: "Movement", value: label, compatible: "implausible",
      explanation: "No liquid body exists on the surface for swimming.",
      adaptation: "Swims through subsurface liquid pockets or migrates between rare liquid deposits. Or: has evolved to 'swim' through loose sand/dust using undulation."
    };
    return { trait: "Movement", value: label, compatible: "ideal", explanation: `Liquid medium available. ${env.movementPhysics}`, adaptation: "Hydrodynamic body with propulsion appendages adapted to local fluid viscosity." };
  }

  if (locomotion === "floating") {
    if (env.medium === "dense-atmosphere") return {
      trait: "Movement", value: label, compatible: "ideal",
      explanation: `Thick atmosphere + low gravity (${env.gravity}g) makes floating trivially easy.`,
      adaptation: "Internal gas bladders filled with hydrogen provide effortless buoyancy. Can remain airborne indefinitely."
    };
    if (env.medium.includes("water")) return {
      trait: "Movement", value: label, compatible: "ideal",
      explanation: "Aquatic buoyancy provides natural floating capability.",
      adaptation: "Gas-filled chambers or low-density body composition maintains neutral buoyancy."
    };
    return { trait: "Movement", value: label, compatible: "unusual", explanation: "Thin atmosphere makes floating difficult.", adaptation: "Extremely low body density and large surface area enable limited gliding." };
  }

  if (locomotion === "crawling") {
    if (env.gravity < 0.02) return {
      trait: "Movement", value: label, compatible: "unusual",
      explanation: `At ${env.gravity}g, there's almost no gravity to crawl against — organism would float off the surface.`,
      adaptation: "Uses electrostatic adhesion or microscopic hooks to grip surfaces. Movement is more like climbing in zero-g than crawling."
    };
    if (env.medium.includes("water")) return {
      trait: "Movement", value: label, compatible: "plausible",
      explanation: "Crawling on the ocean floor is feasible, similar to Earth crabs and sea stars.",
      adaptation: "Weighted body sinks to bottom, multiple limbs grip rocky substrate."
    };
    return { trait: "Movement", value: label, compatible: "ideal", explanation: "Solid surface available for terrestrial locomotion.", adaptation: "Multi-limbed body plan optimized for local gravity." };
  }

  if (locomotion === "sessile") {
    return { trait: "Movement", value: label, compatible: "ideal", explanation: "Anchored lifestyle works in any environment with a solid substrate.", adaptation: "Permanently attached to rock, ice, or vent chimney. Extends feeding structures into surrounding medium." };
  }

  return { trait: "Movement", value: label, compatible: "plausible", explanation: "Movement is possible.", adaptation: "Adapted locomotion for local conditions." };
}

function assessSenses(senses: string, env: EnvironmentConstraints): TraitCompatibility {
  const label = getLabel("senses", senses);

  if (senses === "echolocation") {
    if (env.medium.includes("water")) return {
      trait: "Primary Sense", value: label, compatible: "ideal",
      explanation: "Sound travels excellently in water — echolocation is highly effective.",
      adaptation: "Emits low-frequency clicks that propagate through cold dense water. Similar to Earth dolphins but tuned to local water chemistry."
    };
    if (env.medium === "dense-atmosphere") return {
      trait: "Primary Sense", value: label, compatible: "ideal",
      explanation: "Titan's thick atmosphere carries sound very well.",
      adaptation: "Emits calls that travel far in the dense nitrogen atmosphere. Sound speed is slower than on Earth, giving precise ranging."
    };
    return { trait: "Primary Sense", value: label, compatible: "unusual", explanation: "Thin atmosphere limits sound propagation.", adaptation: "Uses ground-conducted vibrations rather than airborne sound." };
  }

  if (senses === "chemoreception") {
    return { trait: "Primary Sense", value: label, compatible: "ideal", explanation: "Chemical sensing works in any medium with dissolved or airborne molecules.", adaptation: "Elaborate chemical receptor arrays sample the local medium, detecting nutrients, threats, and mates." };
  }

  if (senses === "thermosensing") {
    if (env.surfaceTempK[1] - env.surfaceTempK[0] > 30 || env.medium.includes("water")) return {
      trait: "Primary Sense", value: label, compatible: "ideal",
      explanation: "Temperature gradients exist for thermal sensing — especially near hydrothermal vents.",
      adaptation: "Pit-organ arrays detect temperature differences as small as 0.01K, mapping the thermal landscape in total darkness."
    };
    return { trait: "Primary Sense", value: label, compatible: "plausible", explanation: "Some temperature variation exists.", adaptation: "Sensitive to subtle thermal gradients in the environment." };
  }

  if (senses === "electroreception") {
    if (env.medium.includes("water")) return {
      trait: "Primary Sense", value: label, compatible: "ideal",
      explanation: "Water conducts electrical fields — electroreception is highly effective.",
      adaptation: "Ampullae-like sensors detect bioelectric fields of other organisms and geomagnetic navigation cues."
    };
    return { trait: "Primary Sense", value: label, compatible: "unusual", explanation: "Non-aquatic environments limit electrical field propagation.", adaptation: "Detects static discharge and atmospheric electrical activity." };
  }

  return { trait: "Primary Sense", value: label, compatible: "plausible", explanation: "Sensory modality is viable.", adaptation: "Adapted sensing for local conditions." };
}

function deriveCreatureSize(complexity: string, env: EnvironmentConstraints): string {
  const sizeMap: Record<string, Record<string, string>> = {
    "single-cell": { colossal: "~2-5mm (giant for a single cell)", large: "~1-2mm", medium: "~0.5mm", small: "~0.1mm", tiny: "~0.05mm", microscopic: "~0.01mm" },
    colony: { colossal: "colony spans 10-30 meters", large: "colony spans 3-8 meters", medium: "colony spans 1-3 meters", small: "colony spans 0.3-1 meter", tiny: "colony spans 5-20cm", microscopic: "colony spans 1-5cm" },
    multicellular: { colossal: "body length 5-15 meters", large: "body length 2-5 meters", medium: "body length 0.5-2 meters", small: "body length 10-50cm", tiny: "body length 2-10cm", microscopic: "body length 0.5-2cm" },
    complex: { colossal: "body height 3-10 meters", large: "body height 1.5-3 meters", medium: "body height 0.5-1.5 meters", small: "body height 20-50cm", tiny: "body height 5-20cm", microscopic: "body height 1-5cm" },
  };
  return sizeMap[complexity]?.[env.maxCreatureSize] || "unknown size";
}

function deriveVisualTraits(params: AlienParams, env: EnvironmentConstraints): string[] {
  const traits: string[] = [];

  // Gravity-based
  if (env.gravity < 0.15) traits.push("extremely delicate and elongated body proportions impossible on Earth");
  if (env.gravity < 0.02) traits.push("perfectly 3D-symmetric — no preferred orientation in near-zero gravity");

  // Temperature-based
  if (env.metabolismRate === "near-frozen") traits.push("body appears almost frozen mid-motion, slow fluid movements");
  if (env.surfaceTempK[0] < 150) traits.push("frost-crystal patterns integrated into skin, ice forming on extremities");

  // Light-based
  if (env.lightLevel === "none") {
    traits.push("bioluminescent organs for communication and navigation in total darkness");
    traits.push("no eyes — other sensory organs dominate the head region");
  }
  if (env.lightLevel === "dim") traits.push("enormous light-gathering eyes or eye-like organs");

  // Medium-based
  if (env.medium.includes("water")) traits.push("streamlined aquatic form adapted to water resistance");
  if (env.medium === "dense-atmosphere") traits.push("gas bladders or wing-membranes for atmospheric buoyancy");

  // Biochemistry-based
  if (params.biochemistry === "silicon") traits.push("crystalline faceted body segments that refract light");
  if (params.biochemistry === "ammonia") traits.push("semi-transparent body with visible ammonia-ice internal structures");

  // Radiation-based
  if (env.radiationLevel === "high" || env.radiationLevel === "extreme") {
    if (params.energy === "radiation") traits.push("dark melanin-rich outer shell absorbing radiation");
    else traits.push("thick radiation-shielding outer layer or burrowing lifestyle");
  }

  return traits;
}

function deriveDesignVariants(params: AlienParams, env: EnvironmentConstraints, size: string): [string, string] {
  const world = getLabel("world", params.world);
  const complexity = params.complexity;
  const locomotion = params.locomotion;
  const biochem = params.biochemistry;
  
  // Base creature type varies by complexity
  const variants: Record<string, [string, string]> = {
    "single-cell": [
      `Cinematic macro shot of a single alien microbe in its natural environment on ${world}. The cell is a translucent blob with visible organelles, membrane folds, and internal structures — like a radiolarian or amoeba but alien. NO LEGS, NO EYES, NO LIMBS. ${size}. It clings to alien rock or drifts in the medium. The vast environment stretches behind it, dwarfing the tiny organism. Nature documentary macro photography.`,
      `Close-up of a single alien cell on ${world}, shown at macro scale in its habitat. A simple translucent organism with thick membrane, dark organelles inside, pseudopods or cilia for movement. NO SKELETON, NO FACE — pure cellular life. ${size}. Background shows the alien landscape blurred at shallow depth of field. Cinematic macro, like a BBC nature documentary.`,
    ],
    colony: [
      `A dense swarm of at least 100 small alien organisms clearly visible as SEPARATE INDIVIDUALS with gaps between them on ${world}, each individual is a distinct ${biochem === "silicon" ? "crystalline" : "soft-bodied"} creature ${locomotion === "floating" ? "drifting together like a murmuration of starlings" : locomotion === "swimming" ? "schooling together like a dense flock of alien fish" : "clustered together on a surface like a living reef"}. ${size}. Each individual is slightly different. They move as one coordinated superorganism.`,
      `A colonial alien organism on ${world} — a single large structure made of hundreds of fused individuals, like a giant siphonophore or living coral formation. ${size}. ${biochem === "silicon" ? "Crystalline branches with glass-like polyps" : "Organic tendrils and pods, each a semi-independent organism"}. A city of tiny creatures forming one being.`,
    ],
    multicellular: [
      `A complex alien animal on ${world}. ${size}. Its body plan is inspired by Earth deep-sea creatures but unmistakably alien — ${locomotion === "swimming" ? "sleek and hydrodynamic with undulating fins" : locomotion === "crawling" ? "multi-limbed and low-slung with armored segments" : locomotion === "floating" ? "buoyant with gas-filled chambers and trailing tendrils" : "anchored with branching feeding arms"}. Detailed alien anatomy, evolved and functional.`,
      `A bizarre alien creature on ${world}. ${size}. Its body plan has no Earth equivalent — ${locomotion === "swimming" ? "a ribbon-like form that corkscrews through the medium" : locomotion === "crawling" ? "radially symmetric like a starfish but with tool-like appendages" : locomotion === "floating" ? "a living kite-shape with fractal membrane wings" : "a tower of stacked discs, each with specialized function"}. Truly alien, yet biologically logical.`,
    ],
    complex: [
      `A highly intelligent alien macro-organism on ${world}. ${size}. Strictly non-humanoid anatomy: radial or asymmetric body plan, distributed sensory lattice, multiple manipulator tendrils, no human-like face, no bipedal stance. Complex skin signaling patterns coordinate social behavior. ${biochem === "silicon" ? "Porous ceramic-like biological armor segments with matte mineral texture." : "Dense organic tissues with layered membranes and adaptive pigmentation."}`,
      `An ancient cognition-bearing organism on ${world}. ${size}. Its intelligence emerges from networked neural tissues spread across a non-humanoid body: ${locomotion === "swimming" ? "a broad cephalopod-like mantle with many precise feeding/manipulation arms" : locomotion === "floating" ? "a buoyant multi-lobed body with long sensory filaments suspended in the medium" : "a branching sessile-to-mobile architecture with specialized functional appendages"}. Biologically plausible, evolved morphology with no human anatomy cues.`,
    ],
  };

  return variants[complexity] || variants.multicellular;
}

export function deriveCreatureSpec(params: AlienParams, env: EnvironmentConstraints): CreatureSpec {
  const size = deriveCreatureSize(params.complexity, env);
  const energyCompat = assessEnergy(params.energy, env);
  const locoCompat = assessLocomotion(params.locomotion, env);
  const senseCompat = assessSenses(params.senses, env);

  const complexLabel = getLabel("complexity", params.complexity);
  const biochemLabel = getLabel("biochemistry", params.biochemistry);
  const energyLabel = getLabel("energy", params.energy);
  const locoLabel = getLabel("locomotion", params.locomotion);
  const senseLabel = getLabel("senses", params.senses);

  return {
    sizeEstimate: size,
    bodyPlanDescription: `A ${complexLabel.toLowerCase()} ${biochemLabel.toLowerCase()} organism. ${env.structuralPhysics}. ${size}.`,
    locomotionDescription: `Moves by ${locoLabel.toLowerCase()}. ${locoCompat.adaptation}`,
    feedingDescription: `Uses ${energyLabel.toLowerCase()} for energy. ${energyCompat.adaptation}`,
    sensingDescription: `Primary sense: ${senseLabel.toLowerCase()}. ${senseCompat.adaptation}`,
    traitCompatibility: [energyCompat, locoCompat, senseCompat],
    visualTraits: deriveVisualTraits(params, env),
    survivalStrategy: `Survives through ${energyLabel.toLowerCase()} in a ${env.metabolismRate}-metabolism regime. ${env.bodyFluidType} serves as the internal solvent.`,
    ecologicalNiche: params.complexity === "single-cell" ? "primary producer or decomposer" :
      params.complexity === "colony" ? "mid-level filter feeder or cooperative hunter" :
      params.complexity === "multicellular" ? "active predator or specialized grazer" :
      "apex organism or ecosystem engineer",
    designVariants: deriveDesignVariants(params, env, size),
  };
}
