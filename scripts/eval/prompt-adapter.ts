/**
 * Prompt Adapter Layer — model-specific prompt formatting
 * 
 * Each model has different strengths and prompt conventions:
 * - GPT-Image: Natural language, no negative prompts
 * - Flux: Natural language, good adherence, no negatives
 * - SDXL: Tag-based, quality prefixes, HAS negative prompts
 * - SD 3.5: Natural language + negatives, 8B params, best coherence
 * - Recraft V3: Style parameter, natural language, photorealistic focus
 * - Ideogram V2: Best text rendering, natural language
 */

export interface PromptConfig {
  positive: string;
  negative?: string;
  style?: string;  // For Recraft
  guidanceScale?: number;
  steps?: number;
}

export type ModelId = "gpt-image" | "flux-dev" | "flux-schnell" | "flux-pro" | "sdxl" | "sd35" | "recraft" | "ideogram" | "gemini";

interface CreatureParams {
  world: string;
  complexity: string;
  biochemistry: string;
  energy: string;
  locomotion: string;
  senses: string;
}

// ═══════════════════════════════════════════
// SHARED CONTENT (model-agnostic descriptions)
// ═══════════════════════════════════════════

const SCENES: Record<string, { desc: string; colors: string; light: string }> = {
  europa: {
    desc: "deep underwater cavern beneath kilometers of ice, pale blue ice ceiling with cracks of dim light, seafloor with rocky formations, particles and marine snow drifting in cold dark water",
    colors: "deep blue-black water, cyan bioluminescence, white ice, warm mineral shimmer",
    light: "bioluminescent cyan glow, faint blue light through ice, soft warm mineral shimmer from below",
  },
  enceladus: {
    desc: "enclosed ice cavern deep inside a small moon, jagged translucent ice crystal ceiling, rocky floor with pale mineral-rich water streams, white silica snow drifting",
    colors: "dark water, white-blue ice crystals, warm mineral gold, silver reflections",
    light: "dim silvery glow, faint golden warmth from mineral streams, ice reflections",
  },
  titan: {
    desc: "shoreline of a dark mirror-like methane lake, thick orange atmospheric haze, Saturn with rings visible through amber sky, dark rocky terrain with hydrocarbon frost",
    colors: "deep orange haze, brown-amber terrain, black methane liquid, pale gold sky",
    light: "dim amber sunlight filtered through thick orange haze, soft diffused shadows",
  },
  mars: {
    desc: "deep Martian canyon with layered red rock walls, thin pink-salmon sky, patches of subsurface water ice, fine red dust floating in thin atmosphere",
    colors: "rust red, salmon pink, ochre, gray-white ice, brown rock",
    light: "cold distant sunlight, harsh shadows, pink sky glow",
  },
  "trappist-1e": {
    desc: "rocky alien coastline on a tidally locked world, large red dwarf star low on horizon, alien ocean with strange wave patterns, wind-sculpted rock formations",
    colors: "red-orange sky, dark teal ocean, grey-purple alien rock",
    light: "warm red-orange starlight, permanent golden hour, long dramatic shadows",
  },
};

const CREATURES: Record<string, string> = {
  "single-cell": "a single microscopic alien cell at extreme magnification, simple translucent soft body like an amoeba, visible nucleus inside, smooth organic membrane, drifting alone",
  colony: "a dense swarm of many small separate alien organisms, each individual distinct with gaps between them, moving as a coordinated school, dozens of small creatures",
  multicellular: "a single alien animal with distinct body parts, visible wet organic skin and musculature, functional evolved anatomy, sensory organs",
  complex: "a large non-humanoid alien apex organism, radial or multi-limbed body plan, specialized sensory clusters, complex organic skin patterns, clearly invertebrate-like",
};

const BIOCHEM: Record<string, string> = {
  carbon: "soft organic biological textures, wet skin, muscle fiber, cartilage, like deep-sea life",
  silicon: "thick opaque chalky shell, porous bone-like structure, matte ceramic texture like pumice or coral skeleton",
  ammonia: "pale waxy translucent flesh, frost patterns on skin, blue-white coloring, thick insulating body",
};

const LOCO: Record<string, string> = {
  swimming: "streamlined aquatic body fully submerged in liquid, muscular propulsion, hydrodynamic shape",
  crawling: "multiple sturdy limbs gripping the ground, low armored body, segmented arthropod-like",
  floating: "gas-filled body sacs providing buoyancy, hovering with gap below, trailing tendrils dangling",
  sessile: "permanently anchored to rock with thick organic holdfast, grows upward from fixed base like coral",
};

const ENERGY: Record<string, string> = {
  chemosynthesis: "feeding fronds oriented toward mineral-rich water, positioned near rocky cracks",
  radiation: "thick dark pigmented outer layer, heavy armored, dark purple-black coloring",
  thermal: "visible heat-exchange surfaces under thin skin, warm flush areas contrasting cool body",
  photosynthesis: "broad flat light-catching membrane surfaces, green or purple pigmentation",
};

const SENSES: Record<string, string> = {
  chemoreception: "elaborate feathery antennae fanning from head, dense cilia arrays",
  echolocation: "large membrane-covered ear openings, sound-emitting throat sac",
  thermosensing: "rows of pit-organ heat sensors along head, thin membrane-covered pits",
  electroreception: "lateral line of tiny pores along body, fine whisker appendages with sensory bulbs",
};

// ═══════════════════════════════════════════
// MODEL-SPECIFIC ADAPTERS
// ═══════════════════════════════════════════

function buildBaseContent(p: CreatureParams): string {
  const scene = SCENES[p.world];
  return [
    CREATURES[p.complexity],
    BIOCHEM[p.biochemistry],
    LOCO[p.locomotion],
    ENERGY[p.energy],
    SENSES[p.senses],
    `Environment: ${scene?.desc || "alien planet surface"}`,
  ].join(". ");
}

const adapters: Record<ModelId, (p: CreatureParams) => PromptConfig> = {
  // GPT-Image: Natural language, no negatives, "photorealistic" keyword
  "gpt-image": (p) => ({
    positive: `${buildBaseContent(p)}. Lighting: ${SCENES[p.world]?.light}. Photorealistic biological textures, volumetric atmosphere, cinematic composition.`,
  }),

  // Flux Dev/Pro: Natural language, good adherence, descriptive
  "flux-dev": (p) => ({
    positive: `${buildBaseContent(p)}. Lighting: ${SCENES[p.world]?.light}. Color palette: ${SCENES[p.world]?.colors}. Photorealistic, volumetric atmosphere, cinematic composition, detailed biological textures.`,
  }),

  "gemini": (p) => ({
    positive: `${buildBaseContent(p)}. Lighting: ${SCENES[p.world]?.light}. Color palette: ${SCENES[p.world]?.colors}. Photorealistic, volumetric atmosphere, cinematic composition, detailed biological textures, speculative alien biology.`,
  }),

  "flux-schnell": (p) => ({
    positive: `${buildBaseContent(p)}. ${SCENES[p.world]?.light}. Photorealistic alien creature concept art.`,
  }),

  "flux-pro": (p) => ({
    positive: `${buildBaseContent(p)}. Lighting: ${SCENES[p.world]?.light}. Color palette: ${SCENES[p.world]?.colors}. Photorealistic cinematic concept art, volumetric atmosphere, 8K detail, speculative biology, nature documentary quality.`,
  }),

  // SDXL: Tag-based, quality prefixes, NEEDS negative prompts, guidance 7-8
  sdxl: (p) => ({
    positive: `masterpiece, best quality, highly detailed, 8k uhd, cinematic lighting, photorealistic, concept art, ${CREATURES[p.complexity]}, ${BIOCHEM[p.biochemistry]}, ${LOCO[p.locomotion]}, ${ENERGY[p.energy]}, ${SENSES[p.senses]}, ${SCENES[p.world]?.desc}, ${SCENES[p.world]?.light}, color palette ${SCENES[p.world]?.colors}, volumetric atmosphere, alien creature, speculative biology, nature documentary`,
    negative: "humanoid, bipedal, two arms two legs, human face, crystal, glass, gemstone, shiny mineral, fire, lava, flames, glowing magma, text, words, letters, watermark, signature, low quality, blurry, deformed, ugly, monochrome, grayscale, black and white, cars, vehicles, buildings, architecture, robots, mechanical",
    guidanceScale: 7.5,
    steps: 30,
  }),

  // SD 3.5 Large: Natural language + negatives, best coherence, 8B params
  sd35: (p) => ({
    positive: `A photorealistic image of ${CREATURES[p.complexity]}. ${BIOCHEM[p.biochemistry]}. ${LOCO[p.locomotion]}. ${ENERGY[p.energy]}. ${SENSES[p.senses]}. The scene is set in ${SCENES[p.world]?.desc}. ${SCENES[p.world]?.light}. The color palette features ${SCENES[p.world]?.colors}. Cinematic composition, volumetric atmosphere, detailed biological textures, speculative biology concept art.`,
    negative: "humanoid, bipedal, crystal, glass, fire, lava, text, watermark, low quality, blurry, cars, buildings, robots",
    guidanceScale: 7.0,
    steps: 28,
  }),

  // Recraft V3: Has style parameter, natural language, photorealistic
  recraft: (p) => ({
    positive: `${buildBaseContent(p)}. ${SCENES[p.world]?.light}. Color palette: ${SCENES[p.world]?.colors}. Detailed biological textures, speculative alien biology.`,
    style: "realistic_image",
  }),

  // Ideogram V2: Natural language, strong prompt following
  ideogram: (p) => ({
    positive: `Photorealistic concept art of ${CREATURES[p.complexity]}. ${BIOCHEM[p.biochemistry]}. ${LOCO[p.locomotion]}. In ${SCENES[p.world]?.desc}. ${SCENES[p.world]?.light}. Cinematic, volumetric, biological textures.`,
  }),
};

export function buildPromptForModel(model: ModelId, params: CreatureParams): PromptConfig {
  const adapter = adapters[model];
  if (!adapter) throw new Error(`Unknown model: ${model}`);
  return adapter(params);
}

// Export for CLI testing
export { SCENES, CREATURES, BIOCHEM, LOCO, ENERGY, SENSES };
