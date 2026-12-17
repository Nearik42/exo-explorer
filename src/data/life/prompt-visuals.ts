/**
 * Visual description mappings for AI image generation prompts.
 * v3: Bio-realistic. Short positive descriptions. Biological references instead of crystal/mineral.
 * 
 * Design rules:
 * - Reference REAL organisms (deep-sea, microscopic, insects) not fantasy/minerals
 * - No crystal/gem/glass metaphors — use biological textures
 * - No humanoid body plans — radial, asymmetric, or invertebrate forms
 * - Sensory organs = biological membranes, not engineering dishes
 * - Keep prompts short (~100 words max per section)
 */

export const WORLD_VISUALS: Record<string, { scene: string; lighting: string; palette: string }> = {
  europa: {
    scene: "deep underwater cavern beneath thick ice, pale blue ice ceiling with cracks of dim light, pale mineral clouds rising gently from cracks in the rocky seafloor, particles and marine snow drifting in cold dark water",
    lighting: "faint bioluminescent glow, dim blue light filtering through ice above, soft warm shimmer from mineral-rich water",
    palette: "deep blue-black water, soft cyan bioluminescence, white ice, muted warm tones",
  },
  enceladus: {
    scene: "enclosed ice cavern deep inside a small moon, jagged translucent ice ceiling, dim ambient light through ice walls, rocky floor with pale mineral clouds rising from cracks, white silica snow drifting slowly",
    lighting: "dim silvery glow, faint golden warmth from mineral streams, ice reflections",
    palette: "dark water, white-blue ice, warm mineral gold, silver",
  },
  titan: {
    scene: "shoreline of a dark mirror-like methane lake, thick orange atmospheric haze, Saturn with rings visible through amber sky, dark rocky terrain with hydrocarbon frost, cold frozen landscape",
    lighting: "dim amber sunlight filtered through thick orange haze, soft diffused shadows, cold muted tones",
    palette: "deep orange haze, brown-amber terrain, black methane liquid, pale gold",
  },
  mars: {
    scene: "deep Martian canyon with layered red rock walls, thin pink-salmon sky, patches of subsurface water ice on canyon walls, fine red dust floating in thin atmosphere",
    lighting: "cold distant sunlight, harsh shadows, pink sky glow",
    palette: "rust red, salmon pink, ochre, gray-white ice, brown rock",
  },
  "trappist-1e": {
    scene: "rocky alien coastline on a tidally locked world, large red dwarf star low and huge on horizon, alien ocean with strange wave patterns, wind-sculpted rock formations",
    lighting: "warm red-orange starlight, permanent golden hour, long dramatic shadows",
    palette: "red-orange sky, dark teal ocean, grey-purple rock",
  },
};

export const COMPLEXITY_VISUALS: Record<string, { body: string; style: string }> = {
  "single-cell": {
    body: "a single microscopic alien cell at extreme magnification, simple translucent blob like an amoeba, visible nucleus inside, smooth organic membrane, drifting alone in liquid",
    style: "extreme macro photography, soft translucent body, floating in medium",
  },
  colony: {
    body: "a swarm of many small separate alien organisms, each individual distinct with gaps between them, moving as a coordinated group like a school of fish or flock of birds",
    style: "wide shot showing the entire swarm in formation, each creature small but visible",
  },
  multicellular: {
    body: "a single alien animal with distinct body parts, visible muscle and skin texture, functional anatomy like a deep-sea creature, wet organic surfaces",
    style: "creature portrait showing full body, detailed biological anatomy, natural pose",
  },
  complex: {
    body: "a large alien organism with specialized sensory organs, manipulator limbs, non-humanoid body plan (radial, asymmetric, or invertebrate-like), complex skin patterns, large sensory cluster instead of a face",
    style: "cinematic portrait, the creature looks aware and adapted, non-humanoid alien intelligence",
  },
};

export const BIOCHEMISTRY_VISUALS: Record<string, string> = {
  carbon: "wet glistening organic skin with visible muscle fibers underneath, translucent patches showing internal organs, slick mucous coating like a deep-sea octopus",
  silicon: "thick matte chalky exoskeleton like a diatom shell, porous bone-white surface with fine ridges, rough textured like pumice or coral skeleton — NOT shiny, NOT crystalline, NOT glass",
  ammonia: "pale blue-white waxy translucent flesh, thick blubber-like insulation layer, frost condensation patterns on the skin surface, adapted to extreme cryogenic cold",
};

export const ENERGY_VISUALS: Record<string, string> = {
  chemosynthesis: "prominent feathery gill-fronds fanning out to filter mineral-rich currents, body oriented toward a hydrothermal vent or mineral crack, tube-worm-like feeding structures",
  radiation: "heavily pigmented dark purple-black outer layer like melanin armor, thick radiation-shielding hide, body hunched protectively, dark coloring absorbs ambient radiation for energy",
  thermal: "visible network of blood-vessel-like tubes under thin translucent skin, warm reddish-orange flush patches contrasting with cool gray body, heat-exchange fins or plates extended outward",
  photosynthesis: "large flat leaf-like membrane surfaces spread wide to catch light, green or deep purple photosynthetic pigmentation covering the entire upper body, solar-panel posture angled toward the star",
};

export const LOCOMOTION_VISUALS: Record<string, string> = {
  swimming: "streamlined hydrodynamic body shown mid-swim in liquid, powerful muscular tail or undulating fins propelling it forward, wake turbulence visible behind it",
  crawling: "low-slung body with multiple thick segmented limbs gripping the ground, armored arthropod-like underside, clearly touching and pushing off the surface",
  floating: "inflated gas-filled body sacs providing buoyancy, hovering weightlessly with long trailing tendrils dangling below, like a Portuguese man-of-war but alien",
  sessile: "permanently anchored to rock with thick organic holdfast root, grows upward like a sea anemone, clearly FIXED IN PLACE and not moving, filter-feeding arms extended",
};

export const SENSES_VISUALS: Record<string, string> = {
  chemoreception: "PROMINENT elaborate feathery antennae fanning wide from the head region, dense forest of sensory cilia, the antennae are the most visible feature — like giant moth antennae but alien",
  echolocation: "PROMINENT large parabolic membrane-covered ear structures on the head, visibly inflated sound-emitting throat sac, the acoustic organs dominate the head — like a bat's ears scaled up",
  thermosensing: "PROMINENT rows of pit-organ heat sensors visible as dark spots along the head and body, each pit is a visible indentation with thin membrane — like a pit viper's heat pits but covering the whole face",
  electroreception: "PROMINENT lateral line of tiny pores running the full length of the body, plus long fine whisker-like appendages tipped with glowing sensory bulbs radiating from the head",
};

/** Conceptual variation styles */
export const VARIANT_STYLES: string[] = [
  "Inspired by deep-sea Earth life: jellyfish, tube worms, anglerfish. Organic, wet, bioluminescent.",
  "Inspired by microscopic Earth life scaled up: tardigrades, radiolarians, diatoms. Rounded, textured, organic.",
];


// === NEW WORLDS ===
WORLD_VISUALS["proxima-b"] = {
  scene: "rocky alien landscape under a huge dim red sun filling half the sky, reddish twilight, barren rocky terrain with thin haze, aurora streaks from stellar flares",
  lighting: "deep red ambient light from Proxima Centauri, long shadows, crimson sky",
  palette: "deep crimson, dark rock, rust orange, black shadows, faint aurora green",
};

WORLD_VISUALS["kepler-442b"] = {
  scene: "alien coastline under warm orange starlight, shallow turquoise ocean, dense vegetation-like structures on shore, tide pools with strange growth",
  lighting: "warm amber-orange light from K-type star, golden hour perpetual, soft diffused glow",
  palette: "warm amber, turquoise water, dark teal, orange-gold sky, earth tones",
};

WORLD_VISUALS["k2-18b"] = {
  scene: "endless dark ocean under thick hydrogen atmosphere, massive swells, bioluminescent patches in deep water, no land visible, thick misty haze above",
  lighting: "dim reddish light filtering through thick cloudy hydrogen atmosphere, diffuse and moody",
  palette: "deep ocean blue-black, bioluminescent cyan, misty grey, dark red filtered light",
};

WORLD_VISUALS["ganymede"] = {
  scene: "frozen landscape with Jupiter dominating the sky, ancient grooved ice terrain, deep crevasses, faint aurora bands from magnetic field, pitch black subsurface ocean",
  lighting: "distant cold sunlight reflected off Jupiter, blue-white ice glow, aurora shimmer overhead",
  palette: "blue-white ice, dark void, Jupiter orange-tan, aurora green-purple, deep black water",
};
