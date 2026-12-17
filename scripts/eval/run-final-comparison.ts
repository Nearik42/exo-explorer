/**
 * Final comparison: Top 3 prompt styles × Flux Dev × 6 diverse scenarios
 * Judged by Gemini Vision
 * Styles: adapter, cinematic-bio, minimal
 */
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { buildPromptForModel, SCENES, CREATURES, BIOCHEM, LOCO, ENERGY, SENSES } from "./prompt-adapter.js";

const FAL_KEY = process.env.FAL_KEY;
const GEMINI_KEY = process.env.GEMINI_API_KEY;
const DIR = path.join(process.cwd(), "data", "eval", "final-comparison");

interface Combo { world: string; complexity: string; biochemistry: string; energy: string; locomotion: string; senses: string; }

const PLANET_BG: Record<string, string> = {
  europa: "massive wall of blue-white ice stretching upward, faint glow of Jupiter visible through translucent ice far above",
  enceladus: "jagged translucent ice crystal ceiling far above, faint silvery light reflecting through ice layers",
  titan: "massive Saturn with rings visible through thick orange atmospheric haze, dim amber light filtering through clouds",
  mars: "thin salmon-pink sky visible above high layered red rock walls, two small moons faintly visible",
  "trappist-1e": "large red dwarf star low on horizon casting warm red-orange light, alien cloud formations",
};

function buildCinematicBioPrompt(c: Combo): string {
  const bg = PLANET_BG[c.world] || "alien sky";
  const scene = SCENES[c.world];
  return `Background: ${bg}. Mid-ground: ${scene?.desc}, ${scene?.light}. Foreground close-up filling most of the frame: ${CREATURES[c.complexity]}, ${BIOCHEM[c.biochemistry]}, ${LOCO[c.locomotion]}, ${ENERGY[c.energy]}, ${SENSES[c.senses]}. Soft organic biological textures throughout. Photorealistic, cinematic lighting, volumetric atmosphere, modern sci-fi nature documentary style.`;
}

function buildMinimalPrompt(c: Combo): string {
  return `${CREATURES[c.complexity]}. ${BIOCHEM[c.biochemistry]}. ${LOCO[c.locomotion]}. Environment: ${SCENES[c.world]?.desc}. Photorealistic, cinematic.`;
}

const STYLES: Record<string, (c: Combo) => string> = {
  "adapter": (c) => buildPromptForModel("flux-dev", c).positive,
  "cinematic-bio": buildCinematicBioPrompt,
  "minimal": buildMinimalPrompt,
};

const SCENARIOS: Combo[] = [
  { world: "europa", complexity: "complex", biochemistry: "carbon", energy: "chemosynthesis", locomotion: "crawling", senses: "echolocation" },
  { world: "europa", complexity: "colony", biochemistry: "carbon", energy: "thermal", locomotion: "swimming", senses: "electroreception" },
  { world: "titan", complexity: "complex", biochemistry: "ammonia", energy: "thermal", locomotion: "crawling", senses: "thermosensing" },
  { world: "enceladus", complexity: "single-cell", biochemistry: "silicon", energy: "chemosynthesis", locomotion: "sessile", senses: "chemoreception" },
  { world: "mars", complexity: "multicellular", biochemistry: "carbon", energy: "radiation", locomotion: "crawling", senses: "electroreception" },
  { world: "trappist-1e", complexity: "multicellular", biochemistry: "carbon", energy: "photosynthesis", locomotion: "crawling", senses: "echolocation" },
];

async function genFlux(prompt: string): Promise<Buffer | null> {
  const res = await fetch("https://queue.fal.run/fal-ai/flux/dev", {
    method: "POST", headers: { Authorization: `Key ${FAL_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, image_size: "square_hd", num_images: 1, enable_safety_checker: false }),
  });
  const data = await res.json();
  if (!data.status_url) return null;
  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, 2000));
    const s = await (await fetch(data.status_url, { headers: { Authorization: `Key ${FAL_KEY}` } })).json();
    if (s.status === "COMPLETED") {
      const r = await (await fetch(data.response_url, { headers: { Authorization: `Key ${FAL_KEY}` } })).json();
      return r.images?.[0]?.url ? Buffer.from(await (await fetch(r.images[0].url)).arrayBuffer()) : null;
    }
    if (s.status === "FAILED") return null;
  }
  return null;
}

async function judge(imgBuf: Buffer, params: Combo): Promise<any> {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_KEY}`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [
      { text: `STRICT scientific image critic for alien creature art. Score each 1-10 as INTEGER.
PARAMS: world=${params.world} complexity=${params.complexity} biochem=${params.biochemistry} loco=${params.locomotion}
CRITERIA:
- bioRealism: organic textures=7+, crystal/glass=3max, truly alien non-Earth=8+
- environmentMatch: matches ${params.world} environment? fire on ice=2max
- locomotionMatch: ${params.locomotion}. swimming=FULLY submerged, floating=gap above ground, crawling=limbs on ground, sessile=anchored
- creatureSize: creature fills most of the frame? large=8+, tiny/hidden=3
- creatureTypeMatch: matches ${params.complexity}? single-cell=one cell, colony=many small, complex=large apex
- noHumanoid: non-humanoid body=8+, bipedal=3max
- planetVisible: planet/moon visible in background? clearly=8+, absent=1
- cinematicQuality: modern sci-fi feel? epic=8+
- environmentDetail: atmospheric detail, particles, lighting? rich=8+
JSON ONLY (integers!): {"bioRealism":N,"environmentMatch":N,"locomotionMatch":N,"creatureSize":N,"creatureTypeMatch":N,"noHumanoid":N,"planetVisible":N,"cinematicQuality":N,"environmentDetail":N,"hardFails":[],"weaknesses":["max2"]}` },
      { inlineData: { mimeType: "image/png", data: imgBuf.toString("base64") } }
    ]}] }),
  });
  const d = await res.json();
  const text = d.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "{}";
  try {
    const s = JSON.parse(text.replace(/^```json?\n?/m, "").replace(/\n?```$/m, "").trim());
    // Ensure all values are numbers
    for (const k of ["bioRealism","environmentMatch","locomotionMatch","creatureSize","creatureTypeMatch","noHumanoid","planetVisible","cinematicQuality","environmentDetail"]) {
      if (typeof s[k] !== "number") s[k] = 0;
    }
    s.avg = (s.bioRealism+s.environmentMatch+s.locomotionMatch+s.creatureSize+s.creatureTypeMatch+s.noHumanoid+s.planetVisible+s.cinematicQuality+s.environmentDetail)/9;
    s.hardFails = s.hardFails || [];
    return s;
  } catch { return { avg: 0, hardFails: ["parse_error"] }; }
}

async function main() {
  fs.mkdirSync(DIR, { recursive: true });
  fs.mkdirSync(path.join(process.cwd(), "public", "eval-images"), { recursive: true });
  const results: any[] = [];
  let cost = 0;

  console.log("\n🏆 FINAL COMPARISON: Flux Dev × 3 Prompt Styles × 6 Scenarios");
  console.log("═".repeat(80));
  console.log(`Styles: ${Object.keys(STYLES).join(", ")} | Total: ${6 * 3} = 18 images\n`);

  for (const combo of SCENARIOS) {
    console.log(`\n🌍 ${combo.world} / ${combo.complexity} / ${combo.biochemistry} / ${combo.locomotion}`);
    for (const [style, buildFn] of Object.entries(STYLES)) {
      const prompt = buildFn(combo);
      process.stdout.write(`  ${style.padEnd(15)}: `);
      const buf = await genFlux(prompt);
      if (!buf) { console.log("❌ FAIL"); continue; }
      cost += 0.025;

      const id = `flux_${style}_${combo.world}_${combo.complexity}_${crypto.randomUUID().slice(0,4)}`;
      fs.writeFileSync(path.join(DIR, `${id}.png`), buf);
      fs.copyFileSync(path.join(DIR, `${id}.png`), path.join(process.cwd(), "public", "eval-images", `${id}.png`));

      await new Promise(r => setTimeout(r, 1000));
      const scores = await judge(buf, combo);
      await new Promise(r => setTimeout(r, 1500));

      results.push({ id, style, params: combo, scores, cost: 0.025, promptLen: prompt.length, timestamp: new Date().toISOString() });
      const fails = scores.hardFails?.length ? ` 🚫${scores.hardFails.join(",")}` : "";
      console.log(`avg:${scores.avg?.toFixed(1)} bio:${scores.bioRealism} env:${scores.environmentMatch} size:${scores.creatureSize} planet:${scores.planetVisible} cine:${scores.cinematicQuality}${fails}`);
    }
  }

  fs.writeFileSync(path.join(DIR, "results.json"), JSON.stringify(results, null, 2));

  // Summary
  const avg = (arr: any[], k: string) => arr.reduce((s, r) => s + (r.scores?.[k] || 0), 0) / arr.length;
  console.log("\n" + "═".repeat(80));
  console.log("📊 STYLE COMPARISON (Flux Dev only)");
  console.log("─".repeat(80));
  console.log("Style".padEnd(16) + "Avg".padEnd(6) + "Bio".padEnd(5) + "Env".padEnd(5) + "Loco".padEnd(5) + "Size".padEnd(5) + "Planet".padEnd(7) + "Cine".padEnd(5) + "EnvDet".padEnd(7) + "Fails".padEnd(6) + "Chars");
  console.log("─".repeat(80));
  for (const style of Object.keys(STYLES)) {
    const rs = results.filter(r => r.style === style);
    const f = rs.filter(r => r.scores.hardFails?.length).length;
    const pLen = Math.round(rs.reduce((s,r) => s+r.promptLen, 0)/rs.length);
    console.log(`${style.padEnd(16)}${avg(rs,"avg").toFixed(1).padEnd(6)}${avg(rs,"bioRealism").toFixed(1).padEnd(5)}${avg(rs,"environmentMatch").toFixed(1).padEnd(5)}${avg(rs,"locomotionMatch").toFixed(1).padEnd(5)}${avg(rs,"creatureSize").toFixed(1).padEnd(5)}${avg(rs,"planetVisible").toFixed(1).padEnd(7)}${avg(rs,"cinematicQuality").toFixed(1).padEnd(5)}${avg(rs,"environmentDetail").toFixed(1).padEnd(7)}${(f+"/"+rs.length).padEnd(6)}${pLen}`);
  }
  console.log("═".repeat(80));
  console.log(`Total: ${results.length} images | $${cost.toFixed(2)}`);
}

main().catch(console.error);
