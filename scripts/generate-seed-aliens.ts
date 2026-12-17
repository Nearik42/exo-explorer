/**
 * Seed Alien Generator
 * Generates 3 scientifically plausible trait combinations per world.
 * Run: npx tsx scripts/generate-seed-aliens.ts
 */

import { alienSteps, getAvailableOptions, worldBaseScores, type AlienParams } from "../src/data/life/alien-config";
import { calculatePlausibility } from "../src/lib/life/alien-plausibility";
import { deriveEnvironment } from "../src/lib/life/environment-engine";
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { join } from "path";

// --- Worlds to generate for ---

const CURATED_WORLDS = [
  "europa", "enceladus", "titan", "mars", "trappist-1e",
  "proxima-b", "kepler-442b", "k2-18b", "ganymede",
];

// JWST planets — use dynamic trait constraints
interface JwstWorldDef {
  id: string;
  name: string;
  biochemistry: string[];
  energy: string[];
  complexity: string[];
  locomotion: string[];
  senses: string[];
}

const JWST_WORLDS: JwstWorldDef[] = [
  {
    id: "wasp-39-b",
    name: "WASP-39 b",
    biochemistry: ["silicon"],
    energy: ["radiation", "chemosynthesis"],
    complexity: ["single-cell", "colony"],
    locomotion: ["floating"],
    senses: ["chemoreception", "thermosensing"],
  },
  {
    id: "wasp-121-b",
    name: "WASP-121 b",
    biochemistry: ["silicon"],
    energy: ["radiation"],
    complexity: ["single-cell"],
    locomotion: ["floating"],
    senses: ["thermosensing", "chemoreception"],
  },
  {
    id: "55-cnc-e",
    name: "55 Cancri e",
    biochemistry: ["silicon"],
    energy: ["radiation", "thermal"],
    complexity: ["single-cell", "colony"],
    locomotion: ["crawling", "sessile"],
    senses: ["thermosensing", "chemoreception"],
  },
  {
    id: "hd-189733-b",
    name: "HD 189733 b",
    biochemistry: ["silicon", "carbon"],
    energy: ["radiation", "chemosynthesis"],
    complexity: ["single-cell", "colony"],
    locomotion: ["floating"],
    senses: ["chemoreception", "thermosensing"],
  },
  {
    id: "k2-18-b",
    name: "K2-18 b",
    biochemistry: ["carbon"],
    energy: ["chemosynthesis", "photosynthesis", "thermal"],
    complexity: ["single-cell", "colony", "multicellular"],
    locomotion: ["swimming", "floating", "sessile"],
    senses: ["chemoreception", "echolocation", "thermosensing"],
  },
  {
    id: "lhs-1140-b",
    name: "LHS 1140 b",
    biochemistry: ["carbon"],
    energy: ["chemosynthesis", "photosynthesis"],
    complexity: ["single-cell", "colony", "multicellular"],
    locomotion: ["swimming", "crawling", "sessile"],
    senses: ["chemoreception", "thermosensing", "electroreception"],
  },
  {
    id: "trappist-1-b",
    name: "TRAPPIST-1 b",
    biochemistry: ["carbon", "silicon"],
    energy: ["radiation", "thermal", "chemosynthesis"],
    complexity: ["single-cell", "colony"],
    locomotion: ["crawling", "sessile"],
    senses: ["thermosensing", "chemoreception"],
  },
];

// --- Creative name generation ---

const NAME_PREFIXES: Record<string, string[]> = {
  carbon: ["Bio", "Carbo", "Hydro", "Aqua", "Proto", "Neo"],
  silicon: ["Litho", "Pyro", "Crysto", "Ferro", "Geo", "Silico"],
  ammonia: ["Cryo", "Nitro", "Frosta", "Glacio", "Halo", "Azoto"],
};

const NAME_MIDDLES: Record<string, string[]> = {
  chemosynthesis: ["chemo", "thermo", "vent", "sulfo", "metho"],
  radiation: ["radio", "flux", "radi", "quant", "gamma"],
  thermal: ["pyro", "calor", "therm", "magmo", "igni"],
  photosynthesis: ["photo", "lumi", "solar", "chromo", "helio"],
};

const NAME_SUFFIXES: Record<string, string[]> = {
  swimming: ["fin", "jet", "pod", "naut", "vex"],
  crawling: ["crawler", "worm", "pede", "borer", "tread"],
  floating: ["drift", "glider", "plume", "veil", "wisp"],
  sessile: ["coral", "stalk", "root", "anchor", "crest"],
};

function generateName(params: AlienParams): string {
  const prefixes = NAME_PREFIXES[params.biochemistry] || NAME_PREFIXES.carbon;
  const middles = NAME_MIDDLES[params.energy] || NAME_MIDDLES.chemosynthesis;
  const suffixes = NAME_SUFFIXES[params.locomotion] || NAME_SUFFIXES.sessile;

  // Deterministic but varied: use hash of world+traits
  const hash = simpleHash(`${params.world}-${params.biochemistry}-${params.energy}-${params.locomotion}`);
  const prefix = prefixes[hash % prefixes.length];
  const middle = middles[(hash >> 4) % middles.length];
  const suffix = suffixes[(hash >> 8) % suffixes.length];

  // Capitalize and combine
  const name = prefix + middle + suffix;
  return name.charAt(0).toUpperCase() + name.slice(1);
}

function simpleHash(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

// --- Description generation ---

function generateDescription(params: AlienParams, worldName: string): string {
  const env = deriveEnvironment(params.world);

  const biochemDesc: Record<string, string> = {
    carbon: "carbon-based",
    silicon: "silicon-based",
    ammonia: "ammonia-solvent",
  };

  const energyDesc: Record<string, string> = {
    chemosynthesis: "harvesting chemical energy from its environment",
    radiation: "converting ambient radiation into metabolic fuel",
    thermal: "exploiting temperature gradients for energy",
    photosynthesis: "capturing starlight through photosynthetic pigments",
  };

  const locoDesc: Record<string, string> = {
    swimming: "propelling through liquid",
    crawling: "creeping along surfaces",
    floating: "drifting passively in currents",
    sessile: "anchored firmly in place",
  };

  const bio = biochemDesc[params.biochemistry] || params.biochemistry;
  const energy = energyDesc[params.energy] || params.energy;
  const loco = locoDesc[params.locomotion] || params.locomotion;
  const medium = env?.medium?.replace(/-/g, " ") || "its environment";

  const reasons: string[] = [];

  if (params.energy === "chemosynthesis" && (params.world === "europa" || params.world === "enceladus")) {
    reasons.push("Hydrothermal vents provide the chemical gradients needed for chemosynthesis, mirroring deep-sea ecosystems on Earth.");
  } else if (params.energy === "photosynthesis") {
    reasons.push(`Starlight reaching ${worldName} enables photosynthetic metabolism, a proven energy strategy.`);
  } else if (params.energy === "radiation") {
    reasons.push("High radiation levels make radiation harvesting viable, similar to radiotrophic fungi found in Chernobyl.");
  } else if (params.energy === "thermal") {
    reasons.push("Temperature differences between volcanic vents and cold surroundings create exploitable thermal gradients.");
  }

  if (params.biochemistry === "carbon") {
    reasons.push("Carbon chemistry in liquid water is the most well-understood basis for life.");
  } else if (params.biochemistry === "silicon") {
    reasons.push("Extreme temperatures favor silicon-based polymers that remain stable where carbon compounds break down.");
  } else if (params.biochemistry === "ammonia") {
    reasons.push("At cryogenic temperatures, ammonia remains liquid and could serve as an alternative solvent to water.");
  }

  return `A ${bio} organism ${loco} through ${medium}, ${energy}. ${reasons[0] || ""} ${reasons[1] || ""}`.trim();
}

// --- Generate combos for curated worlds ---

function getAvailableTraits(worldId: string): {
  biochemistry: string[];
  energy: string[];
  complexity: string[];
  locomotion: string[];
  senses: string[];
} {
  const result: Record<string, string[]> = {};
  for (const step of alienSteps) {
    if (step.id === "world") continue;
    const opts = getAvailableOptions(step, worldId);
    result[step.paramKey] = opts.map(o => o.id);
  }
  return result as any;
}

function generateCombosForWorld(worldId: string, worldName: string, count: number): SeedAlien[] {
  const traits = getAvailableTraits(worldId);
  const combos: AlienParams[] = [];
  const seen = new Set<string>();

  // Generate all valid combos, score them, pick diverse top ones
  for (const bio of traits.biochemistry) {
    for (const energy of traits.energy) {
      for (const complexity of traits.complexity) {
        for (const loco of traits.locomotion) {
          for (const sense of traits.senses) {
            const key = `${bio}-${energy}-${loco}`;
            if (seen.has(key)) continue; // Unique bio+energy+loco combos
            seen.add(key);
            combos.push({
              world: worldId,
              biochemistry: bio,
              energy,
              complexity,
              locomotion: loco,
              senses: sense,
            });
          }
        }
      }
    }
  }

  // Score all combos
  const scored = combos.map(params => ({
    params,
    plausibility: calculatePlausibility(params),
  }));

  // Sort by score descending
  scored.sort((a, b) => b.plausibility.score - a.plausibility.score);

  // Pick diverse combos: ensure different bio+energy+loco combinations
  const picked: typeof scored = [];
  const usedKeys = new Set<string>();

  for (const s of scored) {
    const key = `${s.params.biochemistry}-${s.params.energy}-${s.params.locomotion}`;
    if (usedKeys.has(key)) continue;
    usedKeys.add(key);
    picked.push(s);
    if (picked.length >= count) break;
  }

  return picked.map(({ params, plausibility }) => ({
    name: generateName(params),
    world: worldId,
    worldName,
    biochemistry: params.biochemistry,
    energy: params.energy,
    complexity: params.complexity,
    locomotion: params.locomotion,
    senses: params.senses,
    plausibility: {
      score: plausibility.score,
      label: plausibility.label,
      reasoning: plausibility.reasoning,
    },
    description: generateDescription(params, worldName),
    imageUrl: null,
  }));
}

// --- Generate combos for JWST worlds ---

function generateCombosForJwstWorld(def: JwstWorldDef): SeedAlien[] {
  const combos: AlienParams[] = [];
  const seen = new Set<string>();

  for (const bio of def.biochemistry) {
    for (const energy of def.energy) {
      for (const complexity of def.complexity) {
        for (const loco of def.locomotion) {
          for (const sense of def.senses) {
            const key = `${bio}-${energy}-${loco}`;
            if (seen.has(key)) continue;
            seen.add(key);
            combos.push({
              world: def.id,
              biochemistry: bio,
              energy,
              complexity,
              locomotion: loco,
              senses: sense,
            });
          }
        }
      }
    }
  }

  // For JWST worlds we don't have worldBaseScores, use manual scoring
  const scored = combos.map(params => {
    // Manual plausibility for non-curated worlds
    let score = 25; // base for JWST hot worlds
    if (params.biochemistry === "carbon") score += 10;
    if (params.biochemistry === "silicon" && ["wasp-39-b", "wasp-121-b", "55-cnc-e"].includes(def.id)) score += 8;
    if (params.energy === "chemosynthesis") score += 8;
    if (params.energy === "radiation") score += 5;
    if (params.complexity === "single-cell") score += 10;
    if (params.complexity === "colony") score += 3;
    if (params.locomotion === "floating") score += 5;
    if (params.locomotion === "sessile") score += 6;
    // Boost habitable-zone JWST worlds
    if (["k2-18-b", "lhs-1140-b"].includes(def.id)) score += 15;
    if (def.id === "trappist-1-b") score += 5;

    score = Math.min(85, Math.max(5, score));
    const label = score >= 65 ? "Highly Plausible" as const
      : score >= 45 ? "Plausible" as const
      : score >= 30 ? "Speculative" as const
      : score >= 15 ? "Very Speculative" as const
      : "Extremely Speculative" as const;

    return {
      params,
      plausibility: {
        score,
        label,
        reasoning: [
          `${def.name}: JWST-observed exoplanet`,
          `${params.biochemistry} biochemistry in ${def.name} conditions`,
          `${params.energy} energy source`,
          `Final: ${score}% — ${label}`,
        ],
      },
    };
  });

  scored.sort((a, b) => b.plausibility.score - a.plausibility.score);

  const picked: typeof scored = [];
  const usedKeys = new Set<string>();
  for (const s of scored) {
    const key = `${s.params.biochemistry}-${s.params.energy}-${s.params.locomotion}`;
    if (usedKeys.has(key)) continue;
    usedKeys.add(key);
    picked.push(s);
    if (picked.length >= 3) break;
  }

  return picked.map(({ params, plausibility }) => ({
    name: generateName(params),
    world: def.id,
    worldName: def.name,
    biochemistry: params.biochemistry,
    energy: params.energy,
    complexity: params.complexity,
    locomotion: params.locomotion,
    senses: params.senses,
    plausibility,
    description: generateJwstDescription(params, def),
    imageUrl: null,
  }));
}

function generateJwstDescription(params: AlienParams, def: JwstWorldDef): string {
  const bio = params.biochemistry === "carbon" ? "carbon-based" : params.biochemistry === "silicon" ? "silicon-based" : "ammonia-solvent";
  const loco = params.locomotion === "floating" ? "drifting through atmospheric layers"
    : params.locomotion === "swimming" ? "propelling through liquid"
    : params.locomotion === "crawling" ? "creeping along surfaces"
    : "anchored to stable substrates";

  const hotWorlds = ["wasp-39-b", "wasp-121-b", "hd-189733-b"];
  const lavaWorlds = ["55-cnc-e"];

  if (hotWorlds.includes(def.id)) {
    return `A ${bio} extremophile ${loco} in the superheated atmosphere of ${def.name}. At temperatures exceeding 1000K, only the most exotic biochemistries could persist — this organism thrives on radiation and atmospheric chemistry.`;
  }
  if (lavaWorlds.includes(def.id)) {
    return `A ${bio} organism surviving on the molten surface of ${def.name}, ${loco}. Extreme heat favors silicon polymers and radiation harvesting, making this one of the most alien life forms imaginable.`;
  }
  if (def.id === "trappist-1-b") {
    return `A ${bio} organism on the innermost TRAPPIST-1 world, ${loco}. Despite intense stellar radiation, subsurface or twilight-zone niches could shelter chemosynthetic life.`;
  }
  return `A ${bio} organism adapted to ${def.name}, ${loco}. JWST observations of this world's atmosphere inform which biochemistries and energy sources are scientifically plausible.`;
}

// --- Types ---

interface SeedAlien {
  name: string;
  world: string;
  worldName: string;
  biochemistry: string;
  energy: string;
  complexity: string;
  locomotion: string;
  senses: string;
  plausibility: {
    score: number;
    label: string;
    reasoning: string[];
  };
  description: string;
  imageUrl: string | null;
}

// --- Main ---

function main() {
  const result: Record<string, SeedAlien[]> = {};

  // Curated worlds
  const worldNames: Record<string, string> = {
    europa: "Europa", enceladus: "Enceladus", titan: "Titan", mars: "Mars",
    "trappist-1e": "TRAPPIST-1e", "proxima-b": "Proxima Centauri b",
    "kepler-442b": "Kepler-442b", "k2-18b": "K2-18b", ganymede: "Ganymede",
  };

  for (const worldId of CURATED_WORLDS) {
    const aliens = generateCombosForWorld(worldId, worldNames[worldId], 3);
    result[worldId] = aliens;
    console.log(`✓ ${worldNames[worldId]}: ${aliens.length} aliens (scores: ${aliens.map(a => a.plausibility.score).join(", ")})`);
  }

  // JWST worlds
  for (const def of JWST_WORLDS) {
    const aliens = generateCombosForJwstWorld(def);
    result[def.id] = aliens;
    console.log(`✓ ${def.name}: ${aliens.length} aliens (scores: ${aliens.map(a => a.plausibility.score).join(", ")})`);
  }

  // Write output
  const outDir = join(process.cwd(), "public", "data");
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, "seed-aliens.json");
  writeFileSync(outPath, JSON.stringify(result, null, 2));

  const totalAliens = Object.values(result).reduce((sum, arr) => sum + arr.length, 0);
  console.log(`\n✅ Generated ${totalAliens} seed aliens across ${Object.keys(result).length} worlds`);
  console.log(`📄 Written to: ${outPath}`);
}

main();
