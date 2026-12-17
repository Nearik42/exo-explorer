import fs from "fs";
import path from "path";
import crypto from "crypto";
import { SCENES, CREATURES, BIOCHEM, LOCO } from "./prompt-adapter.js";

const FAL_KEY = process.env.FAL_KEY;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const EVAL_DIR = path.join(process.cwd(), "data", "eval", "cosmic-zoom");

interface Combo {
  world: string; complexity: string; biochemistry: string; 
  energy: string; locomotion: string; senses: string;
}

const PLANET_VISUALS: Record<string, string> = {
  europa: "Europa, Jupiter's ice moon, bright icy blue-white sphere with brown-orange crack patterns, massive Jupiter with swirling bands visible behind it",
  enceladus: "Enceladus, Saturn's tiny ice moon, brilliant white sphere with visible south pole water geysers spraying into space, Saturn with rings in background",
  titan: "Titan, Saturn's largest moon, golden-orange sphere with thick hazy atmosphere obscuring surface, Saturn with rings behind",
  mars: "Mars, the red planet, rusty orange-red sphere with visible Valles Marineris canyon and white polar ice cap",
  "trappist-1e": "TRAPPIST-1e exoplanet, blue-green ocean world with scattered alien continents, illuminated by warm red light from a nearby red dwarf star",
};

const TRANSITION: Record<string, string> = {
  europa: "The view zooms through the cracked ice surface, descending through kilometers of blue-white ice layers into the dark subsurface ocean below",
  enceladus: "The view descends through ice geysers into cracks in the ice shell, through translucent ice caverns into the hidden ocean below",
  titan: "The view descends through thick orange atmospheric haze, through methane clouds, down to the dark methane lake shoreline below",
  mars: "The view descends through thin pink atmosphere into a deep canyon, through layers of red rock into a subsurface water pocket below",
  "trappist-1e": "The view descends through clouds into an alien coastline with strange wave patterns, red-orange starlight casting long shadows",
};

function buildCosmicZoomPrompt(combo: Combo): string {
  const planet = PLANET_VISUALS[combo.world] || "an alien planet sphere in black space";
  const transition = TRANSITION[combo.world] || "The view zooms from space into the planet surface";
  const scene = SCENES[combo.world];
  const creature = CREATURES[combo.complexity];
  const biochem = BIOCHEM[combo.biochemistry];
  const loco = LOCO[combo.locomotion];

  return `Cinematic single image showing a journey from space to alien life. Upper portion: ${planet}, stars visible in black space. ${transition}. Lower portion: ${scene?.desc || "alien environment"}, ${scene?.light || "dramatic lighting"}. In the environment: ${creature}, ${biochem}, ${loco}. The transition from space to habitat is seamless and continuous. Photorealistic, 8k, volumetric lighting, NASA-quality planet meets National Geographic wildlife documentary.`;
}

async function genFlux(prompt: string): Promise<{ url: string; cost: number } | null> {
  const res = await fetch("https://queue.fal.run/fal-ai/flux/dev", {
    method: "POST",
    headers: { Authorization: `Key ${FAL_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, image_size: "square_hd", num_images: 1, enable_safety_checker: false }),
  });
  const data = await res.json();
  if (!data.status_url) return null;
  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, 2000));
    const s = await (await fetch(data.status_url, { headers: { Authorization: `Key ${FAL_KEY}` } })).json();
    if (s.status === "COMPLETED") {
      const r = await (await fetch(data.response_url, { headers: { Authorization: `Key ${FAL_KEY}` } })).json();
      return r.images?.[0]?.url ? { url: r.images[0].url, cost: 0.025 } : null;
    }
    if (s.status === "FAILED") return null;
  }
  return null;
}

async function genGemini(prompt: string): Promise<{ b64: string; cost: number } | null> {
  if (!GEMINI_API_KEY) return null;
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${GEMINI_API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseModalities: ["TEXT", "IMAGE"] },
      }),
    });
    const data = await res.json();
    const parts = data.candidates?.[0]?.content?.parts || [];
    const imgPart = parts.find((p: any) => p.inlineData?.mimeType?.startsWith("image/"));
    if (imgPart) return { b64: imgPart.inlineData.data, cost: 0 };
  } catch (e: any) { console.error("Gemini error:", e.message?.slice(0, 80)); }
  return null;
}

async function judge(imgUrl: string | null, imgB64: string | null, params: Combo): Promise<any> {
  const imageContent = imgB64
    ? { type: "image_url" as const, image_url: { url: `data:image/png;base64,${imgB64}` } }
    : { type: "image_url" as const, image_url: { url: imgUrl! } };

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${OPENAI_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "gpt-4o", temperature: 0.1, max_tokens: 400,
      messages: [{ role: "user", content: [
        { type: "text", text: `HARSH scientific image critic for COSMIC ZOOM compositions. Find PROBLEMS.
This image should show: planet in space (upper) → seamless transition → alien habitat (lower) → creature.
EVALUATE:
1. planetVisible (1-10): Is the planet clearly visible as a sphere in space?
2. transitionQuality (1-10): Is the space-to-habitat transition seamless or jarring?
3. creatureVisible (1-10): Is an alien creature clearly visible? No creature=1.
4. bioRealism (1-10): Is the creature biologically plausible? Crystal/glass=3max, humanoid=3max.
5. environmentMatch (1-10): Does the environment match ${params.world}? Fire on ice=2max.
6. cinematicQuality (1-10): Does it feel like a premium sci-fi film frame?
7. overallComposition (1-10): Does the eye flow naturally from planet→environment→creature?
HARD FAILS: noCreature, crystal, humanoid, fireOnIce, noPlanet
JSON ONLY: {"planetVisible":<1-10>,"transitionQuality":<1-10>,"creatureVisible":<1-10>,"bioRealism":<1-10>,"environmentMatch":<1-10>,"cinematicQuality":<1-10>,"overallComposition":<1-10>,"hardFails":["list"],"weaknesses":["max2"]}` },
        imageContent
      ]}],
    }),
  });
  const data = await res.json();
  const c = data.choices?.[0]?.message?.content?.trim() || "{}";
  try {
    const s = JSON.parse(c.replace(/^```json?\n?/m, "").replace(/\n?```$/m, "").trim());
    const avg = ((s.planetVisible||0)+(s.transitionQuality||0)+(s.creatureVisible||0)+(s.bioRealism||0)+(s.environmentMatch||0)+(s.cinematicQuality||0)+(s.overallComposition||0))/7;
    const penalty = (s.hardFails?.length || 0) * 2;
    s.weightedTotal = Math.max(0, avg - penalty);
    return s;
  } catch { return { weightedTotal: 0, hardFails: ["parse_error"] }; }
}

const TEST_SET: Combo[] = [
  { world: "europa", complexity: "complex", biochemistry: "carbon", energy: "chemosynthesis", locomotion: "crawling", senses: "echolocation" },
  { world: "europa", complexity: "single-cell", biochemistry: "silicon", energy: "chemosynthesis", locomotion: "sessile", senses: "chemoreception" },
  { world: "europa", complexity: "colony", biochemistry: "carbon", energy: "thermal", locomotion: "swimming", senses: "electroreception" },
  { world: "titan", complexity: "colony", biochemistry: "ammonia", energy: "chemosynthesis", locomotion: "floating", senses: "chemoreception" },
  { world: "titan", complexity: "complex", biochemistry: "ammonia", energy: "thermal", locomotion: "crawling", senses: "thermosensing" },
  { world: "enceladus", complexity: "complex", biochemistry: "carbon", energy: "thermal", locomotion: "swimming", senses: "echolocation" },
  { world: "mars", complexity: "multicellular", biochemistry: "carbon", energy: "radiation", locomotion: "crawling", senses: "electroreception" },
  { world: "trappist-1e", complexity: "multicellular", biochemistry: "carbon", energy: "photosynthesis", locomotion: "crawling", senses: "echolocation" },
];

async function main() {
  fs.mkdirSync(EVAL_DIR, { recursive: true });
  const results: any[] = [];
  let totalCost = 0;

  console.log("\n🎬 COSMIC ZOOM Eval");
  console.log("═".repeat(65));

  const providers = ["flux-dev"];
  if (GEMINI_API_KEY) providers.push("gemini");

  for (const combo of TEST_SET) {
    const prompt = buildCosmicZoomPrompt(combo);
    console.log(`\n🌍 ${combo.world} / ${combo.complexity} / ${combo.biochemistry} / ${combo.locomotion}`);

    for (const provider of providers) {
      process.stdout.write(`  ${provider.padEnd(12)}: `);
      try {
        let imgUrl: string | null = null;
        let imgB64: string | null = null;
        let cost = 0;

        if (provider === "flux-dev") {
          const r = await genFlux(prompt);
          if (!r) { console.log("❌ FAIL"); continue; }
          imgUrl = r.url; cost = r.cost;
        } else if (provider === "gemini") {
          const r = await genGemini(prompt);
          if (!r) { console.log("❌ FAIL"); continue; }
          imgB64 = r.b64; cost = r.cost;
        }

        // Save image
        const id = `${provider}_${combo.world}_${combo.complexity}_${crypto.randomUUID().slice(0,4)}`;
        if (imgB64) {
          fs.writeFileSync(path.join(EVAL_DIR, `${id}.png`), Buffer.from(imgB64, "base64"));
        } else if (imgUrl) {
          const buf = Buffer.from(await (await fetch(imgUrl)).arrayBuffer());
          fs.writeFileSync(path.join(EVAL_DIR, `${id}.png`), buf);
        }

        const scores = await judge(imgUrl, imgB64, combo);
        totalCost += cost + 0.005;

        results.push({ id, provider, params: combo, scores, cost, promptLen: prompt.length, prompt: prompt.slice(0, 200), timestamp: new Date().toISOString() });

        const icon = scores.weightedTotal >= 7 ? "✅" : scores.weightedTotal >= 4 ? "⚠️" : "❌";
        const fails = scores.hardFails?.length ? ` 🚫${scores.hardFails.join(",")}` : "";
        console.log(`${icon} ${scores.weightedTotal.toFixed(1)}/10 planet:${scores.planetVisible} trans:${scores.transitionQuality} creature:${scores.creatureVisible} bio:${scores.bioRealism}${fails} ($${totalCost.toFixed(2)})`);
      } catch (e: any) {
        console.log(`❌ ERROR: ${e.message?.slice(0, 80)}`);
      }
    }
  }

  fs.writeFileSync(path.join(EVAL_DIR, "results.json"), JSON.stringify(results, null, 2));
  
  // Copy to public
  for (const f of fs.readdirSync(EVAL_DIR)) {
    if (f.endsWith(".png")) fs.copyFileSync(path.join(EVAL_DIR, f), path.join(process.cwd(), "public", "eval-images", f));
  }

  // Summary
  console.log("\n" + "═".repeat(65));
  console.log(`📊 COSMIC ZOOM: ${results.length} images | $${totalCost.toFixed(2)}`);
  const avg = (k: string) => results.reduce((s, r) => s + (r.scores?.[k] || 0), 0) / results.length;
  console.log(`Planet: ${avg("planetVisible").toFixed(1)} | Transition: ${avg("transitionQuality").toFixed(1)} | Creature: ${avg("creatureVisible").toFixed(1)} | Bio: ${avg("bioRealism").toFixed(1)} | Cinematic: ${avg("cinematicQuality").toFixed(1)} | Overall: ${avg("weightedTotal").toFixed(1)}`);
  console.log("═".repeat(65));
}

main().catch(console.error);
