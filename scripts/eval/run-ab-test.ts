/**
 * A/B Test: Current (verbose) prompts vs Simplified prompts
 * Uses FIXED test set for comparable results
 * 
 * Usage: npx tsx scripts/eval/run-ab-test.ts
 */
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const EVAL_DIR = path.join(process.cwd(), "data", "eval");

// Fixed test set
const TEST_SET = JSON.parse(fs.readFileSync(path.join(__dirname, "test-set.json"), "utf-8"));

// Simplified positive-only world scenes (no negations)
const SIMPLE_SCENES: Record<string, string> = {
  europa: "deep underwater cavern beneath kilometers of ice, pale blue ice ceiling with cracks of faint sunlight, mineral-white hydrothermal streams rising gently from rocky chimneys, silica particles drifting in cold dark water, bioluminescent glow",
  enceladus: "enclosed ice cavern deep inside a small moon, jagged ice crystal ceiling, dim blue-white ambient light filtering through translucent ice walls, rocky floor with warm mineral-rich water streams, white silica snow drifting slowly",
  titan: "shoreline of a dark mirror-like methane lake on Titan, thick orange atmospheric haze, Saturn with rings visible through amber sky, dark rocky terrain with hydrocarbon frost, dim amber lighting",
  mars: "rust-red rocky canyon on Mars, thin pink sky with wispy clouds, ancient dried riverbed with iron oxide boulders, thin dusty atmosphere, cold harsh sunlight casting sharp shadows",
  "trappist-1e": "tidally locked alien world, large dim red sun on horizon casting long crimson shadows, bioluminescent vegetation in permanent twilight zone, humid alien jungle-swamp with mist"
};

// Simplified locomotion (positive only)
const SIMPLE_LOCOMOTION: Record<string, string> = {
  swimming: "streamlined aquatic body, submerged in liquid, powerful tail fin, hydrodynamic shape cutting through water",
  floating: "inflated gas bladders, hovering above the ground with no surface contact, trailing tendrils dangling below",
  crawling: "multiple sturdy limbs gripping the ground, low center of gravity, armored belly plates",
  sessile: "permanently anchored to rock with thick root structures, grows upward from fixed base like coral"
};

async function generateAndJudge(params: Record<string, string>, promptStyle: "current" | "simple") {
  let prompt: string;
  
  if (promptStyle === "simple") {
    const scene = SIMPLE_SCENES[params.world] || "alien planet surface";
    const loco = SIMPLE_LOCOMOTION[params.locomotion] || "";
    const complexity: Record<string, string> = {
      "single-cell": "a single microscopic alien cell at extreme magnification, simple translucent blob with nucleus",
      "colony": "a swarm of 100+ small separate alien organisms with gaps between them",
      "multicellular": "a medium alien creature with differentiated body parts and specialized organs",
      "complex": "a large intelligent alien organism with expressive features and complex anatomy"
    };
    
    prompt = [
      complexity[params.complexity] || "alien organism",
      loco,
      `Environment: ${scene}`,
      "Photorealistic cinematic concept art, volumetric atmosphere, 8K detail."
    ].join(". ");
  } else {
    // Use the current production prompt pipeline
    const { deriveEnvironment } = await import("../../src/lib/life/environment-engine.js");
    const { deriveCreatureSpec } = await import("../../src/lib/life/adaptation-engine.js");
    const { WORLD_VISUALS, BIOCHEMISTRY_VISUALS, ENERGY_VISUALS, SENSES_VISUALS } = await import("../../src/data/life/prompt-visuals.js");
    
    const env = deriveEnvironment(params.world);
    const spec = deriveCreatureSpec(params as any, env);
    const worldVis = WORLD_VISUALS[params.world];
    const creatureDesc = spec.designVariants[0];
    const physicsTraits = spec.visualTraits.slice(0, 4).join(". ");
    const biochemVis = BIOCHEMISTRY_VISUALS[params.biochemistry] || "";
    const energyVis = ENERGY_VISUALS[params.energy] || "";
    const senseVis = SENSES_VISUALS[params.senses] || "";
    
    prompt = [
      creatureDesc,
      `Physical details: ${physicsTraits}. ${biochemVis}. ${energyVis}. ${senseVis}.`,
      `Environment: ${worldVis?.scene || env.environmentDescription}`,
      `Lighting: ${worldVis?.lighting || "dramatic cinematic lighting"}.`,
      `Color palette: ${worldVis?.palette || "dark moody with bioluminescent accents"}.`,
      "Photorealistic textures, volumetric atmosphere, cinematic composition, 8K detail."
    ].join(" ");
  }
  
  // Generate image
  const imgRes = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: { Authorization: `Bearer ${OPENAI_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: "gpt-image-1.5", prompt, n: 1, size: "1024x1024", quality: "high", output_format: "png" }),
  });
  
  if (!imgRes.ok) return null;
  const imgData = await imgRes.json();
  const b64 = imgData.data?.[0]?.b64_json || imgData.data?.[0]?.b64;
  if (!b64) return null;
  
  // Save image
  const imgId = `${promptStyle}_${params.world}_${params.complexity}_${crypto.randomUUID().slice(0,4)}`;
  fs.writeFileSync(path.join(EVAL_DIR, `${imgId}.png`), Buffer.from(b64, "base64"));
  
  // Judge
  const criteria = fs.readFileSync(path.join(__dirname, "criteria.md"), "utf-8");
  const judgeRes = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${OPENAI_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "gpt-4o",
      messages: [{ role: "user", content: [
        { type: "text", text: `Evaluate this AI-generated alien image.
PARAMS: world=${params.world}, complexity=${params.complexity}, biochemistry=${params.biochemistry}, energy=${params.energy}, locomotion=${params.locomotion}, senses=${params.senses}
PROMPT USED: ${prompt}
CRITERIA: ${criteria}
PROMPT LENGTH: ${prompt.length} chars

Respond ONLY valid JSON:
{"environmentAccuracy":<1-10>,"creatureTypeMatch":<1-10>,"scientificPlausibility":<1-10>,"noText":<1-10>,"visualQuality":<1-10>,"locomotionMatch":<1-10>,"uniqueness":<1-10>,"hardFails":[],"suggestions":["..."]}` },
        { type: "image_url", image_url: { url: `data:image/png;base64,${b64}` } }
      ]}],
      temperature: 0.2, // Lower = more deterministic
      max_tokens: 400
    }),
  });
  
  const judgeData = await judgeRes.json();
  const content = judgeData.choices?.[0]?.message?.content?.trim();
  try {
    const jsonStr = content?.replace(/^```json?\n?/m, "").replace(/\n?```$/m, "").trim();
    const scores = JSON.parse(jsonStr || "{}");
    const weighted = (
      (scores.environmentAccuracy || 0) * 2 +
      (scores.creatureTypeMatch || 0) * 2 +
      (scores.scientificPlausibility || 0) * 1.5 +
      (scores.noText || 0) * 1 +
      (scores.visualQuality || 0) * 1 +
      (scores.locomotionMatch || 0) * 1.5 +
      (scores.uniqueness || 0) * 0.5
    ) / 9.5;
    const penalty = (scores.hardFails?.length || 0) * 3;
    return { imgId, prompt, promptLen: prompt.length, scores: { ...scores, weightedTotal: Math.max(0, weighted - penalty) }, suggestions: scores.suggestions || [] };
  } catch { return null; }
}

async function main() {
  if (!fs.existsSync(EVAL_DIR)) fs.mkdirSync(EVAL_DIR, { recursive: true });
  
  console.log("\n🔬 A/B Test: Current vs Simplified Prompts");
  console.log("═".repeat(55));
  console.log(`Fixed test set: ${TEST_SET.length} combos\n`);
  
  const results: any[] = [];
  
  for (const combo of TEST_SET) {
    console.log(`\n🌍 ${combo.world} / ${combo.complexity} / ${combo.locomotion}`);
    
    // Run both styles
    for (const style of ["current", "simple"] as const) {
      process.stdout.write(`  ${style === "current" ? "📝 Verbose" : "✨ Simple"}: generating...`);
      const r = await generateAndJudge(combo, style);
      if (r) {
        const icon = r.scores.weightedTotal >= 7 ? "✅" : r.scores.weightedTotal >= 5 ? "⚠️" : "❌";
        const fails = r.scores.hardFails?.length ? ` 🚫${r.scores.hardFails.join(",")}` : "";
        console.log(` ${icon} ${r.scores.weightedTotal.toFixed(1)}/10 (${r.promptLen} chars)${fails}`);
        results.push({ ...combo, style, ...r });
      } else {
        console.log(` ❌ FAILED`);
      }
    }
  }
  
  // Summary
  const current = results.filter(r => r.style === "current");
  const simple = results.filter(r => r.style === "simple");
  
  const avgCurrent = current.reduce((s, r) => s + r.scores.weightedTotal, 0) / current.length;
  const avgSimple = simple.reduce((s, r) => s + r.scores.weightedTotal, 0) / simple.length;
  const avgLenCurrent = current.reduce((s, r) => s + r.promptLen, 0) / current.length;
  const avgLenSimple = simple.reduce((s, r) => s + r.promptLen, 0) / simple.length;
  const failsCurrent = current.filter(r => r.scores.hardFails?.length > 0).length;
  const failsSimple = simple.filter(r => r.scores.hardFails?.length > 0).length;
  
  console.log("\n" + "═".repeat(55));
  console.log("📊 A/B TEST RESULTS");
  console.log("═".repeat(55));
  console.log(`\n                  VERBOSE      SIMPLE      DIFF`);
  console.log(`  Avg Score:     ${avgCurrent.toFixed(1)}/10     ${avgSimple.toFixed(1)}/10     ${(avgSimple - avgCurrent).toFixed(1)}`);
  console.log(`  Avg Prompt:    ${Math.round(avgLenCurrent)} chars    ${Math.round(avgLenSimple)} chars    ${Math.round(avgLenSimple - avgLenCurrent)}`);
  console.log(`  Hard Fails:    ${failsCurrent}            ${failsSimple}`);
  
  console.log("\nPer-combo comparison:");
  for (const combo of TEST_SET) {
    const c = results.find(r => r.style === "current" && r.world === combo.world && r.complexity === combo.complexity);
    const s = results.find(r => r.style === "simple" && r.world === combo.world && r.complexity === combo.complexity);
    if (c && s) {
      const winner = s.scores.weightedTotal > c.scores.weightedTotal ? "← SIMPLE" : s.scores.weightedTotal < c.scores.weightedTotal ? "← VERBOSE" : "  TIE";
      console.log(`  ${combo.world.padEnd(12)} ${combo.complexity.padEnd(14)} V:${c.scores.weightedTotal.toFixed(1)} S:${s.scores.weightedTotal.toFixed(1)} ${winner}`);
    }
  }
  
  // Save full results
  fs.writeFileSync(path.join(EVAL_DIR, "ab-test-results.json"), JSON.stringify({ results, summary: { avgCurrent, avgSimple, avgLenCurrent, avgLenSimple, failsCurrent, failsSimple } }, null, 2));
  
  console.log(`\n💰 Total cost: ~$${(results.length * 0.045).toFixed(2)}`);
  console.log("═".repeat(55));
}

main().catch(console.error);
