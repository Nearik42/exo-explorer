/**
 * Batch generates full aliens (lore + image) for all seed aliens
 * and saves them to the SQLite database.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "fs";
import { join } from "path";
import { randomUUID, createHash } from "crypto";
import Database from "better-sqlite3";

// Load seed aliens
const seedPath = join(process.cwd(), "src", "data", "life", "seed-aliens.json");
const seedData: Record<string, SeedAlien[]> = JSON.parse(readFileSync(seedPath, "utf-8"));

interface SeedAlien {
  name: string;
  world: string;
  worldName?: string;
  biochemistry: string;
  energy: string;
  complexity: string;
  locomotion: string;
  senses: string;
  plausibility: { score: number; label: string; reasoning: string[] };
  description: string;
  imageUrl: string | null;
}

// DB setup
const DB_PATH = join(process.cwd(), "data", "aliens.db");
const ALIENS_DIR = join(process.cwd(), "data", "aliens");
if (!existsSync(ALIENS_DIR)) mkdirSync(ALIENS_DIR, { recursive: true });

const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.exec(`
  CREATE TABLE IF NOT EXISTS aliens (
    id TEXT PRIMARY KEY,
    params_hash TEXT UNIQUE,
    world TEXT NOT NULL,
    biochemistry TEXT NOT NULL,
    energy TEXT NOT NULL,
    complexity TEXT NOT NULL,
    locomotion TEXT NOT NULL,
    senses TEXT NOT NULL,
    plausibility INTEGER NOT NULL,
    plausibility_label TEXT NOT NULL,
    image_filename TEXT,
    description TEXT,
    lore_name TEXT,
    lore_nickname TEXT,
    lore_summary TEXT,
    lore_habitat TEXT,
    lore_biology TEXT,
    lore_behavior TEXT,
    lore_fun_fact TEXT,
    environment_json TEXT,
    creature_spec_json TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_aliens_world ON aliens(world);
  CREATE INDEX IF NOT EXISTS idx_aliens_hash ON aliens(params_hash);
`);

const insertStmt = db.prepare(`
  INSERT INTO aliens (id, params_hash, world, biochemistry, energy, complexity, locomotion, senses,
    plausibility, plausibility_label, image_filename, description,
    lore_name, lore_nickname, lore_summary, lore_habitat, lore_biology, lore_behavior, lore_fun_fact,
    environment_json, creature_spec_json)
  VALUES (@id, @params_hash, @world, @biochemistry, @energy, @complexity, @locomotion, @senses,
    @plausibility, @plausibility_label, @image_filename, @description,
    @lore_name, @lore_nickname, @lore_summary, @lore_habitat, @lore_biology, @lore_behavior, @lore_fun_fact,
    @environment_json, @creature_spec_json)
  ON CONFLICT(params_hash) DO UPDATE SET
    image_filename = @image_filename,
    lore_name = @lore_name, lore_nickname = @lore_nickname,
    lore_summary = @lore_summary, lore_habitat = @lore_habitat,
    lore_biology = @lore_biology, lore_behavior = @lore_behavior,
    lore_fun_fact = @lore_fun_fact,
    description = @description
`);

function paramsHash(p: SeedAlien): string {
  const key = `${p.world}|${p.biochemistry}|${p.energy}|${p.complexity}|${p.locomotion}|${p.senses}`;
  return createHash("sha256").update(key).digest("hex").slice(0, 16);
}

// Environment data for worlds
const WORLD_ENV: Record<string, { gravity: string; tempRange: string; medium: string; pressure: string; light: string; radiation: string; desc: string }> = {
  europa: { gravity: "0.13g", tempRange: "-220°C to -160°C", medium: "subsurface ocean", pressure: "high (ocean depth)", light: "none (sub-ice)", radiation: "extreme (Jupiter)", desc: "Subsurface ocean beneath kilometers of ice, heated by tidal forces from Jupiter" },
  enceladus: { gravity: "0.01g", tempRange: "-200°C to 0°C (near vents)", medium: "subsurface ocean", pressure: "moderate", light: "none", radiation: "moderate (Saturn)", desc: "Tiny moon with hydrothermal vents feeding a subsurface ocean, plumes of water escape into space" },
  titan: { gravity: "0.14g", tempRange: "-180°C to -170°C", medium: "methane/ethane lakes", pressure: "1.5 atm (thick N₂ atmosphere)", light: "dim (10% Earth)", radiation: "low", desc: "Dense orange atmosphere, methane rain, hydrocarbon lakes and rivers" },
  mars: { gravity: "0.38g", tempRange: "-60°C to 20°C", medium: "thin CO₂ atmosphere / subsurface", pressure: "0.006 atm", light: "43% Earth", radiation: "high (no magnetosphere)", desc: "Thin atmosphere, iron oxide surface, subsurface water ice, seasonal CO₂ frost" },
  "trappist-1e": { gravity: "0.93g", tempRange: "-27°C to 30°C (estimated)", medium: "possible ocean/atmosphere", pressure: "possibly Earth-like", light: "dim red (M-dwarf)", radiation: "moderate (flares)", desc: "Rocky world in the habitable zone of a red dwarf, possible tidally locked with permanent day/night sides" },
  "proxima-b": { gravity: "~1.1g", tempRange: "-39°C to 30°C (estimated)", medium: "possible atmosphere", pressure: "unknown", light: "dim red (M-dwarf)", radiation: "high (stellar flares)", desc: "Nearest exoplanet, rocky, tidally locked, intense stellar flares from Proxima Centauri" },
  "kepler-442b": { gravity: "~1.3g", tempRange: "0°C to 40°C (estimated)", medium: "possible ocean/land", pressure: "possibly Earth-like", light: "60% Earth (K-dwarf)", radiation: "moderate", desc: "Super-Earth in habitable zone of a K-type star, one of the most Earth-like worlds known" },
  "k2-18b": { gravity: "~1.1g", tempRange: "-10°C to 20°C (estimated)", medium: "hydrogen-rich atmosphere over ocean", pressure: "high", light: "moderate (M-dwarf)", radiation: "moderate", desc: "Hycean world — hydrogen atmosphere over deep water ocean, JWST detected water, methane, possibly DMS" },
  ganymede: { gravity: "0.15g", tempRange: "-200°C to -120°C", medium: "subsurface ocean", pressure: "near-vacuum surface", light: "low", radiation: "extreme (Jupiter)", desc: "Largest moon in solar system, own magnetic field, subsurface ocean sandwiched between ice layers" },
  "wasp-39-b": { gravity: "~0.3g", tempRange: "~900°C", medium: "hot gas giant atmosphere", pressure: "very high", light: "intense", radiation: "high", desc: "Hot Saturn with puffed-up atmosphere, JWST found CO₂, SO₂, water vapor" },
  "wasp-121-b": { gravity: "~1g", tempRange: "~2500°C", medium: "ultra-hot atmosphere", pressure: "extreme", light: "extreme", radiation: "extreme", desc: "Ultra-hot Jupiter, metal rain, tidally distorted into egg shape, vaporized metals in atmosphere" },
  "55-cnc-e": { gravity: "~2g", tempRange: "~2000°C", medium: "lava ocean surface", pressure: "unknown", light: "extreme (very close orbit)", radiation: "extreme", desc: "Super-Earth lava world, possible magma ocean, 18-hour orbit, dayside temperature melts rock" },
  "hd-189733-b": { gravity: "~1g", tempRange: "~1000°C", medium: "hostile atmosphere", pressure: "very high", light: "intense", radiation: "high", desc: "Hot Jupiter with 7000 km/h winds and sideways glass rain (silicate particles)" },
  "lhs-1140-b": { gravity: "~1.4g", tempRange: "-20°C to 10°C (estimated)", medium: "possible ocean under hydrogen atmosphere", pressure: "moderate-high", light: "dim red (M-dwarf)", radiation: "low-moderate", desc: "Rocky super-Earth in habitable zone, JWST suggests possible atmosphere, excellent target for biosignature search" },
  "trappist-1-b": { gravity: "~0.9g", tempRange: "~230°C", medium: "stripped atmosphere or thin", pressure: "low", light: "red (M-dwarf, very close)", radiation: "extreme (stellar wind)", desc: "Innermost TRAPPIST-1 planet, too hot for surface water, likely stripped atmosphere, extreme tidal heating" },
};

// Lore generation via Gemini
const GEMINI_KEY = process.env.GEMINI_API_KEY;

async function generateLore(alien: SeedAlien, worldEnv: typeof WORLD_ENV[string]): Promise<{
  name: string; nickname: string; summary: string; habitat: string; biology: string; behavior: string; funFact: string;
}> {
  if (!GEMINI_KEY) return fallbackLore(alien, worldEnv);
  
  const prompt = `You are a xenobiologist writing field notes. Generate a JSON object for this alien organism.

ENVIRONMENT:
- World: ${alien.worldName || alien.world}
- Gravity: ${worldEnv.gravity}
- Temperature: ${worldEnv.tempRange}
- Medium: ${worldEnv.medium}
- Pressure: ${worldEnv.pressure}
- Light: ${worldEnv.light}
- Radiation: ${worldEnv.radiation}
- Description: ${worldEnv.desc}

CREATURE:
- Biochemistry: ${alien.biochemistry}
- Energy source: ${alien.energy}
- Complexity: ${alien.complexity}
- Locomotion: ${alien.locomotion}
- Senses: ${alien.senses}
- Base description: ${alien.description}

Return ONLY valid JSON (no markdown):
{
  "name": "Creative scientific species name (Latin-ish, 1-2 words)",
  "nickname": "Fun common name (2-3 words, like 'Ice Drifter' or 'Lava Lurker')",
  "summary": "One paragraph species overview (3-4 sentences)",
  "habitat": "Where on this world it lives and why (2-3 sentences)",
  "biology": "Key biological features and adaptations (2-3 sentences)",
  "behavior": "How it behaves, feeds, reproduces (2-3 sentences)",
  "funFact": "One surprising or fun scientific fact about this species (1-2 sentences)"
}`;

  try {
    const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.8, maxOutputTokens: 600 },
      }),
    });
    const data = await resp.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const cleaned = text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    return JSON.parse(cleaned);
  } catch (e) {
    console.error(`  ⚠️ Gemini failed for ${alien.name}: ${e}`);
    return fallbackLore(alien, worldEnv);
  }
}

function fallbackLore(alien: SeedAlien, worldEnv: typeof WORLD_ENV[string]) {
  return {
    name: alien.name,
    nickname: `${alien.world} ${alien.locomotion}er`,
    summary: alien.description,
    habitat: `Found in the ${worldEnv.medium} of ${alien.worldName || alien.world}, where ${worldEnv.desc.toLowerCase()}.`,
    biology: `A ${alien.biochemistry}-based ${alien.complexity} organism that derives energy from ${alien.energy}. It moves via ${alien.locomotion} and senses its environment through ${alien.senses}.`,
    behavior: `This organism has adapted to the extreme conditions of ${alien.worldName || alien.world}, surviving in ${worldEnv.tempRange} temperatures.`,
    funFact: `Its ${alien.senses} is uniquely adapted to the ${worldEnv.medium} environment of ${alien.worldName || alien.world}.`,
  };
}

// Image generation via Flux Dev (fal.ai)
const FAL_KEY = process.env.FAL_KEY;

const COMPLEXITY_DESC: Record<string, string> = {
  "single-cell": "microscopic single-celled alien organism, translucent blob with visible organelles, macro photography",
  colony: "swarm of 30+ small alien organisms in coordinated formation, each with simple organic body",
  multicellular: "alien animal with segmented body and specialized limbs, non-humanoid body plan, visible sensory organs",
  complex: "large alien apex creature, non-humanoid radial body plan, powerful muscular structure, multiple sensory organs",
};

const BIOCHEM_VISUAL: Record<string, string> = {
  carbon: "organic textures, bioluminescent edges, translucent membranes",
  silicon: "crystalline structures, geometric patterns, mineral-like surfaces",
  ammonia: "flowing liquid ammonia textures, cold blue-purple tones, frost patterns",
};

const WORLD_SCENE: Record<string, string> = {
  europa: "deep blue subsurface ocean, ice ceiling above glowing faintly, Jupiter visible through translucent ice",
  enceladus: "dark ocean near hydrothermal vent, mineral chimneys, Saturn's light filtering through ice",
  titan: "thick orange haze, methane lake shore, distant Saturn with rings",
  mars: "rust-red canyon with thin pink sky, ancient dried riverbed, two small moons",
  "trappist-1e": "large red dwarf star on horizon, deep crimson sky, possible ocean reflecting red light",
  "proxima-b": "red-tinged twilight zone, permanent sunset, rocky terrain, stellar flares on horizon",
  "kepler-442b": "amber-lit landscape under K-dwarf star, gentle hills with alien vegetation patterns",
  "k2-18b": "vast ocean under thick hydrogen atmosphere, deep blue-green water, hazy sky",
  ganymede: "subsurface ocean between ice layers, faint magnetic aurora glow, deep blue darkness",
  "wasp-39-b": "turbulent hot gas giant atmosphere, sulfur-yellow clouds, intense starlight from above",
  "wasp-121-b": "ultra-hot atmosphere with vaporized metal streaks, hellish orange-red glow, egg-shaped horizon",
  "55-cnc-e": "glowing lava ocean, molten rock surface, extreme starlight from nearby sun",
  "hd-189733-b": "violent blue atmosphere, glass rain streaking sideways, massive storm systems",
  "lhs-1140-b": "rocky coastline under dim red star, gentle waves, hydrogen-rich hazy sky",
  "trappist-1-b": "scorched rocky surface near massive red dwarf, intense tidal cracks, dim red-orange glow",
};

async function generateImage(alien: SeedAlien, lore: { name: string; nickname: string }): Promise<Buffer | null> {
  if (!FAL_KEY) { console.error("  ⚠️ No FAL_KEY"); return null; }

  const creature = COMPLEXITY_DESC[alien.complexity] || "alien creature";
  const biochem = BIOCHEM_VISUAL[alien.biochemistry] || "organic textures";
  const scene = WORLD_SCENE[alien.world] || "alien landscape";

  const prompt = `Cinematic xenobiology photograph. ${creature}. ${biochem}. The creature uses ${alien.energy} for energy and moves by ${alien.locomotion}. Set in: ${scene}. Species: "${lore.name}" (${lore.nickname}). Hyper-detailed, nature documentary style, dramatic cinematic lighting, 8K quality, concept art meets scientific illustration.`;

  try {
    const resp = await fetch("https://queue.fal.run/fal-ai/flux/dev", {
      method: "POST",
      headers: { Authorization: `Key ${FAL_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt,
        image_size: "square_hd",
        num_inference_steps: 28,
        guidance_scale: 3.5,
        num_images: 1,
        enable_safety_checker: false,
      }),
    });

    const data = await resp.json();
    
    // fal.ai queue mode - need to poll
    if (data.request_id) {
      const statusUrl = data.status_url || `https://queue.fal.run/fal-ai/flux/requests/${data.request_id}/status`;
      const responseUrl = data.response_url || `https://queue.fal.run/fal-ai/flux/requests/${data.request_id}`;
      for (let i = 0; i < 60; i++) {
        await new Promise(r => setTimeout(r, 2000));
        const statusResp = await fetch(statusUrl, {
          headers: { Authorization: `Key ${FAL_KEY}` },
        });
        const status = await statusResp.json();
        if (status.status === "COMPLETED") {
          const resultResp = await fetch(responseUrl, {
            headers: { Authorization: `Key ${FAL_KEY}` },
          });
          const result = await resultResp.json();
          const imgUrl = result.images?.[0]?.url;
          if (imgUrl) {
            const imgResp = await fetch(imgUrl);
            return Buffer.from(await imgResp.arrayBuffer());
          }
          break;
        }
        if (status.status === "FAILED") { console.error(`  ⚠️ fal.ai failed`); break; }
      }
      return null;
    }

    // Direct response
    const imgUrl = data.images?.[0]?.url;
    if (imgUrl) {
      const imgResp = await fetch(imgUrl);
      return Buffer.from(await imgResp.arrayBuffer());
    }
    console.error("  ⚠️ No image URL in response:", JSON.stringify(data).slice(0, 200));
    return null;
  } catch (e) {
    console.error(`  ⚠️ Image gen failed: ${e}`);
    return null;
  }
}

// === MAIN ===
async function main() {
  const allAliens = Object.values(seedData).flat();
  console.log(`\n🧬 Batch generating ${allAliens.length} full aliens (lore + image)\n`);

  let done = 0;
  let failed = 0;

  for (const alien of allAliens) {
    const hash = paramsHash(alien);
    
    // Check if already exists with image
    const existing = db.prepare("SELECT id, image_filename FROM aliens WHERE params_hash = ?").get(hash) as { id: string; image_filename: string | null } | undefined;
    if (existing?.image_filename) {
      console.log(`⏭️  ${alien.name} (${alien.world}) — already has image, skipping`);
      done++;
      continue;
    }

    const worldEnv = WORLD_ENV[alien.world];
    if (!worldEnv) {
      console.error(`❌ No env data for world: ${alien.world}`);
      failed++;
      continue;
    }

    process.stdout.write(`🧬 [${done + failed + 1}/${allAliens.length}] ${alien.name} (${alien.worldName || alien.world})...`);
    const alienId = existing?.id || randomUUID();

    // 1. Generate lore
    const lore = await generateLore(alien, worldEnv);
    process.stdout.write(" lore✓");

    // 2. Generate image
    const imgBuffer = await generateImage(alien, lore);
    let filename: string | null = null;
    if (imgBuffer) {
      filename = `${alienId}.png`;
      writeFileSync(join(ALIENS_DIR, filename), imgBuffer);
      process.stdout.write(" img✓");
    } else {
      process.stdout.write(" img✗");
    }

    // 3. Save to DB
    insertStmt.run({
      id: alienId,
      params_hash: hash,
      world: alien.world,
      biochemistry: alien.biochemistry,
      energy: alien.energy,
      complexity: alien.complexity,
      locomotion: alien.locomotion,
      senses: alien.senses,
      plausibility: alien.plausibility.score,
      plausibility_label: alien.plausibility.label,
      image_filename: filename,
      description: lore.summary,
      lore_name: lore.name,
      lore_nickname: lore.nickname,
      lore_summary: lore.summary,
      lore_habitat: lore.habitat,
      lore_biology: lore.biology,
      lore_behavior: lore.behavior,
      lore_fun_fact: lore.funFact,
      environment_json: JSON.stringify(worldEnv),
      creature_spec_json: null,
    });

    done++;
    console.log(` → ${lore.name} "${lore.nickname}" (${alien.plausibility.score}%)`);

    // Rate limit: 100ms between requests
    await new Promise(r => setTimeout(r, 100));
  }

  console.log(`\n✅ Done! ${done} generated, ${failed} failed`);
  console.log(`📊 Total aliens in DB: ${(db.prepare("SELECT COUNT(*) as c FROM aliens").get() as {c:number}).c}`);
  console.log(`🖼️  With images: ${(db.prepare("SELECT COUNT(*) as c FROM aliens WHERE image_filename IS NOT NULL").get() as {c:number}).c}`);
}

main().catch(console.error);
