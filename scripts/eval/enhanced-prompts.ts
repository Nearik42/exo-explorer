/**
 * Enhanced prompt builder — uses FULL environment engine data
 * for scientifically accurate + cinematic alien images.
 */

import { type AlienParams } from "../../src/data/life/alien-config";
import { type EnvironmentConstraints, deriveEnvironment } from "../../src/lib/life/environment-engine";
import { deriveCreatureSpec, type CreatureSpec } from "../../src/lib/life/adaptation-engine";
import { WORLD_VISUALS, BIOCHEMISTRY_VISUALS, ENERGY_VISUALS, LOCOMOTION_VISUALS, SENSES_VISUALS } from "../../src/data/life/prompt-visuals";

// === TERRAIN DETAILS per world (concrete, not generic) ===
const TERRAIN: Record<string, string> = {
  europa: "basalt seafloor covered in pale sulfide mineral deposits, hydrothermal chimney structures venting cloudy mineral-rich fluid, scattered ice boulders fallen from the ceiling, fine white silica particles drifting like snow",
  enceladus: "smooth ice floor with cracks revealing dark subsurface water, delicate mineral towers formed by slow deposition, thin frost crystals growing from every surface, micro-geysers of warm water jetting from small fissures",
  titan: "dark hydrocarbon-coated pebbles along a methane lake shore, frozen ethane crystals on rocks, thick orange organic sediment, smooth eroded landscape shaped by methane rain over millennia",
  mars: "iron-oxide red regolith with embedded angular basalt rocks, thin white perchlorate salt crusts, frost patches in shaded crevices, ancient dried riverbed channels in the rock floor, fine airborne red dust",
  "trappist-1e": "dark basalt tidal flats with shallow warm pools, mineral-stained rock in reds and greens from dissolved metals, alien tide lines, mist rising where warm ocean meets cooler shore rocks",
  "proxima-b": "dark volcanic basalt plains, deep cracks in the crust from tectonic stress, metallic mineral veins exposed in cliff faces, permanent frost on the nightside, thin dust devils in the twilight zone",
  "kepler-442b": "warm shallow coastal shelf with orange-tinged sediment, rounded water-smoothed pebbles, dense mats of alien growth on rocks, tidal pools reflecting the amber sky, gentle surf",
  "k2-18b": "endless deep ocean surface with massive slow swells, no land visible, thick hydrogen atmosphere pressing down, occasional breaks in clouds showing dim red starlight, bioluminescent patches below the surface",
  "ganymede": "ancient grooved ice terrain with parallel ridges and troughs, deep blue-black crevasses exposing old ice layers, faint aurora shimmer reflected on ice, Jupiter's orange glow on the horizon",
};

// === MEDIUM DESCRIPTION (what the creature exists in) ===
function describemedium(env: EnvironmentConstraints, world: string): string {
  const tempC = Math.round(env.surfaceTempK[0] - 273);
  const tempCHigh = Math.round(env.surfaceTempK[1] - 273);
  switch (env.medium) {
    case "liquid-water": return `submerged in ${env.pressureAtm > 10 ? "high-pressure" : ""} saline water at ${tempC}°C to ${tempCHigh}°C, ${env.lightLevel === "none" ? "in total darkness" : env.lightLevel === "dim" ? "in near-darkness with faint ambient glow" : "in filtered dim light"}`;
    case "liquid-methane": return `immersed in liquid methane at ${tempC}°C, thick amber haze above the surface, alien cryogenic chemistry`;
    case "dense-atmosphere": return `in thick ${env.pressureAtm.toFixed(1)} atm atmosphere, ${env.lightLevel === "dim" ? "dim amber-filtered light" : "moderate filtered light"}, heavy gas density allows buoyant floating`;
    case "thin-atmosphere": return `in thin ${env.pressureAtm.toFixed(3)} atm atmosphere, ${env.lightLevel === "moderate" ? "cold distant sunlight" : "dim reddish starlight"}, near-vacuum conditions`;
    case "vacuum-surface": return `on a vacuum-exposed surface with no atmospheric protection, extreme radiation, must shelter beneath rock or ice`;
    default: return "in alien medium";
  }
}

// === SCALE ENFORCEMENT (the key single-cell fix) ===
function describeScale(params: AlienParams, env: EnvironmentConstraints): string {
  switch (params.complexity) {
    case "single-cell":
      return `EXTREME MACRO PHOTOGRAPHY at 500x magnification. The subject is a SINGLE CELL — a microscopic blob ${env.scaleReference}. It has NO LEGS, NO EYES, NO SKELETON, NO BODY PLAN. It is an amorphous translucent cell with visible internal organelles (nucleus, vacuoles, membrane folds). Like an amoeba, radiolarian, or paramecium but alien. The cell is shown large in frame but clearly microscopic — environmental details appear as massive blurred shapes behind it.`;
    case "colony":
      return `WIDE SHOT of a swarm of 30-100+ SEPARATE small organisms, each individual distinct with gaps between them. ${env.scaleReference}. They move as a coordinated group like a murmuration. Each individual is simple-bodied — NO COMPLEX ANATOMY on any single member.`;
    case "multicellular":
      return `CREATURE PORTRAIT of a single alien animal. ${env.scaleReference}. It has differentiated body parts — distinct head/sensory region, body segments, limbs or appendages. Functional anatomy like a deep-sea invertebrate. Non-humanoid body plan.`;
    case "complex":
      return `CINEMATIC PORTRAIT of a large alien apex organism. ${env.scaleReference}. It has sophisticated sensory arrays, powerful musculature visible through skin, multiple specialized appendages. Non-humanoid — radial, asymmetric, or invertebrate-inspired body plan. Dominant presence, intelligent posture.`;
    default:
      return "alien organism";
  }
}

// === GRAVITY EFFECTS ===
function describeGravityEffects(env: EnvironmentConstraints): string {
  if (env.gravity < 0.02) return "Near-weightless: gossamer-thin membranes, fractal branching, no preferred up/down orientation, 3D-symmetric form";
  if (env.gravity < 0.15) return `Low gravity (${env.gravity}g): delicate elongated structures, thin translucent membranes, elaborate feathery extensions impossible on Earth`;
  if (env.gravity < 0.5) return `Moderate-low gravity (${env.gravity}g): lighter build than Earth life, broader flatter structures, graceful proportions`;
  if (env.gravity < 1.2) return `Near-Earth gravity (${env.gravity}g): familiar structural requirements, robust but not extreme`;
  return `High gravity (${env.gravity}g): compact stocky build, thick limbs, reinforced skeletal structure, low center of gravity`;
}

// === ENHANCED HYBRID PROMPT ===
export function buildEnhancedHybridPrompt(params: AlienParams, env: EnvironmentConstraints): string {
  const worldVis = WORLD_VISUALS[params.world];
  const terrain = TERRAIN[params.world] || "alien terrain";
  const medium = describemedium(env, params.world);
  const scale = describeScale(params, env);
  const gravity = describeGravityEffects(env);
  const biochem = BIOCHEMISTRY_VISUALS[params.biochemistry] || "";
  const energy = ENERGY_VISUALS[params.energy] || "";
  const loco = LOCOMOTION_VISUALS[params.locomotion] || "";
  const sense = SENSES_VISUALS[params.senses] || "";
  const palette = worldVis?.palette || "dark moody with bioluminescent accents";
  const lighting = worldVis?.lighting || "cinematic lighting";

  return [
    // Scene setup
    `Setting: ${terrain}. ${medium}.`,
    // Lighting
    `Lighting: ${lighting}.`,
    // The creature
    scale,
    // Physics-driven traits
    `Body physics: ${gravity}. ${env.structuralPhysics}.`,
    // Biological traits
    `Biology: ${biochem}. ${energy}. ${loco}. ${sense}.`,
    // Style
    `Color palette: ${palette}.`,
    `Style: Photorealistic xenobiology field photograph, scientifically grounded alien anatomy, volumetric lighting, cinematic depth of field. Nature documentary meets concept art. Strictly non-humanoid — no human face, no biped, no terrestrial mammal body plan. No buildings, no vehicles, no text in image.`,
  ].join("\n");
}

// === ENHANCED ADAPTER PROMPT ===
export function buildEnhancedAdapterPrompt(params: AlienParams, env: EnvironmentConstraints, spec: CreatureSpec): string {
  const worldVis = WORLD_VISUALS[params.world];
  const terrain = TERRAIN[params.world] || "alien terrain";
  const medium = describemedium(env, params.world);
  const scale = describeScale(params, env);
  const gravity = describeGravityEffects(env);
  const creatureDesc = spec.designVariants[0] || "alien organism";
  const physicsTraits = spec.visualTraits.slice(0, 5).join(". ");
  const biochem = BIOCHEMISTRY_VISUALS[params.biochemistry] || "";
  const energy = ENERGY_VISUALS[params.energy] || "";
  const sense = SENSES_VISUALS[params.senses] || "";
  const palette = worldVis?.palette || "dark moody with bioluminescent accents";
  const lighting = worldVis?.lighting || "cinematic lighting";

  return [
    // Creature first (adapter style)
    creatureDesc,
    scale,
    `Physical details: ${physicsTraits}. ${gravity}.`,
    `Biology: ${biochem}. ${energy}. ${sense}.`,
    // Environment
    `Environment: ${terrain}. ${medium}.`,
    `Lighting: ${lighting}.`,
    `Color palette: ${palette}.`,
    `Style: Photorealistic 8K, volumetric atmosphere, scientific documentary realism, cinematic composition. Non-humanoid anatomy only. No text, no architecture, no human elements.`,
  ].join("\n");
}
