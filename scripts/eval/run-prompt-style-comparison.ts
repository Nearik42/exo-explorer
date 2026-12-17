/**
 * Prompt Style Comparison: Same scenarios × multiple providers × multiple prompt styles
 * Goal: Find optimal prompt+provider combo
 */
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { buildPromptForModel, SCENES, CREATURES, BIOCHEM, LOCO, ENERGY, SENSES, type ModelId } from "./prompt-adapter.js";

const FAL_KEY = process.env.FAL_KEY;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const EVAL_DIR = path.join(process.cwd(), "data", "eval", "style-comparison");

interface Combo {
  world: string; complexity: string; biochemistry: string;
  energy: string; locomotion: string; senses: string;
}

// 3 prompt styles to compare
type PromptStyle = "adapter" | "minimal" | "cosmic-zoom";

function buildMinimalPrompt(c: Combo): string {
  return `${CREATURES[c.complexity]}. ${BIOCHEM[c.biochemistry]}. ${LOCO[c.locomotion]}. Environment: ${SCENES[c.world]?.desc}. Photorealistic.`;
}

function buildCosmicZoomPrompt(c: Combo): string {
  const PLANET_VIS: Record<string, string> = {
    europa: "Europa, icy blue-white sphere with brown-orange cracks, Jupiter behind",
    enceladus: "Enceladus, white sphere with south pole geysers, Saturn behind",
    titan: "Titan, golden-orange sphere with thick haze, Saturn behind",
    mars: "Mars, rusty red sphere with Valles Marineris, white polar cap",
    "trappist-1e": "TRAPPIST-1e, blue-green ocean world, red dwarf star nearby",
  };
  const TRANS: Record<string, string> = {
    europa: "zooms through cracked ice into dark subsurface ocean",
    enceladus: "descends through ice geysers into hidden ocean",
    titan: "descends through orange haze to methane lake shore",
    mars: "descends through thin pink atmosphere into deep canyon",
    "trappist-1e": "descends through clouds to alien coastline",
  };
  return `Cinematic image: space to alien life. Upper: ${PLANET_VIS[c.world]}, stars. View ${TRANS[c.world]}. Lower: ${CREATURES[c.complexity]}, ${BIOCHEM[c.biochemistry]}, ${LOCO[c.locomotion]}. ${SCENES[c.world]?.light}. Photorealistic, volumetric, NASA meets NatGeo.`;
}

function getPrompt(style: PromptStyle, combo: Combo, model: string): string {
  if (style === "adapter") return buildPromptForModel(model as ModelId, combo).positive;
  if (style === "minimal") return buildMinimalPrompt(combo);
  return buildCosmicZoomPrompt(combo);
}

// Providers
async function genFlux(prompt: string): Promise<{ url: string } | null> {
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
      return r.images?.[0]?.url ? { url: r.images[0].url } : null;
    }
    if (s.status === "FAILED") return null;
  }
  return null;
}

async function genGemini(prompt: string): Promise<{ b64: string } | null> {
  if (!GEMINI_API_KEY) return null;
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${GEMINI_API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseModalities: ["IMAGE", "TEXT"] } }),
  });
  const data = await res.json();
  const img = data.candidates?.[0]?.content?.parts?.find((p: any) => p.inlineData?.mimeType?.startsWith("image/"));
  return img ? { b64: img.inlineData.data } : null;
}

// Judge (Gemini Vision)
async function judge(imgB64: string, params: Combo): Promise<any> {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [
        { text: `STRICT scientific image critic for alien creature art. Find ALL problems.
SCORING RULES:
- bioRealism: organic biological textures=7+. Crystal/glass/gem body=3max. Earth-animal copy=4max. Truly alien=8+.
- environmentMatch: Must match ${params.world}. Fire/lava on ice worlds=2max. Wrong planet colors=4max.
- locomotionMatch: ${params.locomotion}. Swimming=FULLY submerged. Floating=visible gap above ground. Crawling=limbs on ground. Sessile=attached to rock.
- creatureTypeMatch: ${params.complexity}. Single-cell=one microscopic organism. Colony=many separate small organisms. Complex=large apex creature.
- noHumanoid: Two legs+two arms+head=3max. Non-humanoid body plan=8+.
- creatureVisible: Clear creature in image=8+. No creature at all=1.
RESPOND JSON ONLY: {"bioRealism":<1-10>,"environmentMatch":<1-10>,"locomotionMatch":<1-10>,"creatureTypeMatch":<1-10>,"noHumanoid":<1-10>,"creatureVisible":<1-10>,"hasFireOnIce":bool,"hasHumanoid":bool,"isCrystal":bool,"noCreature":bool,"weaknesses":["max 2 short"]}` },
        { inlineData: { mimeType: "image/png", data: imgB64 } }
      ]}],
    }),
  });
  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "{}";
  try {
    const s = JSON.parse(text.replace(/^```json?\n?/m, "").replace(/\n?```$/m, "").trim());
    const fails = [s.hasFireOnIce && "fire", s.hasHumanoid && "humanoid", s.isCrystal && "crystal", s.noCreature && "no_creature"].filter(Boolean);
    s.hardFails = fails;
    s.weightedTotal = Math.max(0, ((s.bioRealism||0)*2.5+(s.environmentMatch||0)*1.5+(s.locomotionMatch||0)*1.5+(s.creatureTypeMatch||0)*1.5+(s.noHumanoid||0)*1.5+(s.creatureVisible||0)*1.5)/10 - fails.length*2);
    return s;
  } catch { return { weightedTotal: 0, hardFails: ["parse_error"] }; }
}

// Reference scenarios — diverse, covering strengths and weaknesses
const SCENARIOS: Combo[] = [
  { world: "europa", complexity: "complex", biochemistry: "carbon", energy: "chemosynthesis", locomotion: "crawling", senses: "echolocation" },
  { world: "europa", complexity: "colony", biochemistry: "carbon", energy: "thermal", locomotion: "swimming", senses: "electroreception" },
  { world: "titan", complexity: "complex", biochemistry: "ammonia", energy: "thermal", locomotion: "crawling", senses: "thermosensing" },
  { world: "enceladus", complexity: "single-cell", biochemistry: "silicon", energy: "chemosynthesis", locomotion: "sessile", senses: "chemoreception" },
  { world: "mars", complexity: "multicellular", biochemistry: "carbon", energy: "radiation", locomotion: "crawling", senses: "electroreception" },
];

const STYLES: PromptStyle[] = ["adapter", "minimal", "cosmic-zoom"];
const MODELS = ["flux-dev", "gemini"];

async function main() {
  fs.mkdirSync(EVAL_DIR, { recursive: true });
  fs.mkdirSync(path.join(process.cwd(), "public", "eval-images"), { recursive: true });
  const results: any[] = [];
  let totalCost = 0;

  console.log("\n🔬 PROMPT STYLE × PROVIDER Comparison");
  console.log("═".repeat(75));
  console.log(`Models: ${MODELS.join(", ")} | Styles: ${STYLES.join(", ")} | Scenarios: ${SCENARIOS.length}`);
  console.log(`Total images: ${SCENARIOS.length * STYLES.length * MODELS.length} = ${SCENARIOS.length * STYLES.length * MODELS.length}\n`);

  for (const combo of SCENARIOS) {
    console.log(`\n🌍 ${combo.world} / ${combo.complexity} / ${combo.biochemistry} / ${combo.locomotion}`);

    for (const style of STYLES) {
      for (const model of MODELS) {
        const prompt = getPrompt(style, combo, model);
        process.stdout.write(`  ${model.padEnd(10)} ${style.padEnd(13)}: `);

        try {
          let imgB64: string | null = null;
          let cost = 0;

          if (model === "flux-dev") {
            const r = await genFlux(prompt);
            if (!r) { console.log("❌ FAIL"); continue; }
            imgB64 = Buffer.from(await (await fetch(r.url)).arrayBuffer()).toString("base64");
            cost = 0.025;
          } else {
            const r = await genGemini(prompt);
            if (!r) { console.log("❌ FAIL"); continue; }
            imgB64 = r.b64;
            cost = 0;
          }

          const id = `${model}_${style}_${combo.world}_${combo.complexity}_${crypto.randomUUID().slice(0,4)}`;
          fs.writeFileSync(path.join(EVAL_DIR, `${id}.png`), Buffer.from(imgB64, "base64"));
          fs.copyFileSync(path.join(EVAL_DIR, `${id}.png`), path.join(process.cwd(), "public", "eval-images", `${id}.png`));

          // Rate limit for Gemini
          if (model === "gemini") await new Promise(r => setTimeout(r, 3000));

          const scores = await judge(imgB64, combo);
          totalCost += cost;
          await new Promise(r => setTimeout(r, 1000)); // Judge rate limit

          results.push({ id, model, promptStyle: style, params: combo, scores, cost, promptLen: prompt.length, timestamp: new Date().toISOString() });

          const icon = scores.weightedTotal >= 7 ? "✅" : scores.weightedTotal >= 4 ? "⚠️" : "❌";
          const fails = scores.hardFails?.length ? ` 🚫${scores.hardFails.join(",")}` : "";
          console.log(`${icon} ${scores.weightedTotal.toFixed(1)}/10 bio:${scores.bioRealism}${fails} ($${totalCost.toFixed(2)})`);
        } catch (e: any) {
          console.log(`❌ ERR: ${e.message?.slice(0, 60)}`);
        }
      }
    }
  }

  fs.writeFileSync(path.join(EVAL_DIR, "results.json"), JSON.stringify(results, null, 2));

  // Summary tables
  const avg = (arr: any[], k: string) => arr.length ? arr.reduce((s, r) => s + (r.scores?.[k] || 0), 0) / arr.length : 0;

  console.log("\n" + "═".repeat(75));
  console.log("📊 BY MODEL × STYLE");
  console.log("─".repeat(75));
  console.log("Model      Style         Score  Bio   Env   Loco  Fails  Prompt");
  console.log("─".repeat(75));

  for (const model of MODELS) {
    for (const style of STYLES) {
      const rs = results.filter(r => r.model === model && r.promptStyle === style);
      if (!rs.length) continue;
      const t = avg(rs, "weightedTotal").toFixed(1);
      const fails = rs.filter(r => r.scores.hardFails?.length).length;
      const pLen = Math.round(avg(rs, "promptLen") || rs.reduce((s,r) => s + r.promptLen, 0) / rs.length);
      console.log(`${model.padEnd(10)} ${style.padEnd(13)} ${t.padEnd(6)} ${avg(rs,"bioRealism").toFixed(1).padEnd(6)}${avg(rs,"environmentMatch").toFixed(1).padEnd(6)}${avg(rs,"locomotionMatch").toFixed(1).padEnd(6)}${(fails+"/"+rs.length).padEnd(7)}${pLen} chars`);
    }
  }

  console.log("\n📊 BY MODEL (overall)");
  for (const model of MODELS) {
    const rs = results.filter(r => r.model === model);
    const cost = rs.reduce((s, r) => s + r.cost, 0);
    console.log(`  ${model}: ${avg(rs,"weightedTotal").toFixed(1)}/10 bio:${avg(rs,"bioRealism").toFixed(1)} fails:${rs.filter(r => r.scores.hardFails?.length).length}/${rs.length} cost:$${cost.toFixed(3)}`);
  }

  console.log("\n📊 BY STYLE (overall)");
  for (const style of STYLES) {
    const rs = results.filter(r => r.promptStyle === style);
    console.log(`  ${style}: ${avg(rs,"weightedTotal").toFixed(1)}/10 bio:${avg(rs,"bioRealism").toFixed(1)} fails:${rs.filter(r => r.scores.hardFails?.length).length}/${rs.length}`);
  }

  console.log("\n" + "═".repeat(75));
  console.log(`Total: ${results.length} images | $${totalCost.toFixed(2)}`);
}

main().catch(console.error);
