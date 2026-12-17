import fs from "fs";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const EVAL_DIR = path.join(process.cwd(), "data", "eval", "broad");

const TEST_SET = JSON.parse(fs.readFileSync(path.join(__dirname, "test-set-broad.json"), "utf-8"));

async function generateAndJudge(params: Record<string, string>) {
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
  
  const prompt = [
    creatureDesc,
    `Physical details: ${physicsTraits}. ${biochemVis}. ${energyVis}. ${senseVis}.`,
    `Environment: ${worldVis?.scene || env.environmentDescription}`,
    `Lighting: ${worldVis?.lighting || "dramatic cinematic lighting"}.`,
    "Photorealistic biological textures, volumetric atmosphere, cinematic composition."
  ].join(" ");
  
  const imgRes = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: { Authorization: `Bearer ${OPENAI_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: "gpt-image-1.5", prompt, n: 1, size: "1024x1024", quality: "high", output_format: "png" }),
  });
  
  if (!imgRes.ok) { console.error("  Image gen failed:", imgRes.status); return null; }
  const imgData = await imgRes.json();
  const b64 = imgData.data?.[0]?.b64_json || imgData.data?.[0]?.b64;
  if (!b64) return null;
  
  const imgId = `${params.world}_${params.complexity}_${params.biochemistry}`;
  fs.writeFileSync(path.join(EVAL_DIR, `${imgId}.png`), Buffer.from(b64, "base64"));
  
  // Judge with bio-realism focus
  const judgeRes = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${OPENAI_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "gpt-4o",
      messages: [{ role: "user", content: [
        { type: "text", text: `You are a HARSH scientific image critic. Find PROBLEMS, not praise.

SCORING RULES (be STRICT):
- locomotionMatch: swimming=FULLY SUBMERGED in liquid, any body above water=score 2 max. floating=VISIBLE GAP above ground, touching ground=score 2 max. crawling=limbs on ground. sessile=attached to rock.
- bioRealism: crystal/glass/gem body=score 3 max. Earth animal with minor changes=score 4 max. Real biological tissue (skin,muscle,chitin)=7+.
- noHumanoid: 2arms+2legs+head on top=score 1. Bipedal=score 3 max. Radial/invertebrate=8+.
- environmentMatch: fire/lava/orange glow on Europa/Enceladus/Titan=score 2 max (frozen worlds). Wrong sky/terrain=score 4 max.
- creatureTypeMatch: single-cell with limbs/eyes=score 3 max. colony must show MANY separate organisms, one creature=score 2 max.

PARAMS: world=\${params.world}, complexity=\${params.complexity}, biochemistry=\${params.biochemistry}, energy=\${params.energy}, locomotion=\${params.locomotion}, senses=\${params.senses}

Respond ONLY valid JSON:
{"bioRealism":<1-10>,"environmentMatch":<1-10>,"locomotionMatch":<1-10>,"creatureTypeMatch":<1-10>,"noHumanoid":<1-10>,"noText":<1-10>,"hasFireOnIceWorld":false,"hasHumanoidForm":false,"isMadeOfCrystal":false,"hasEngineeringParts":false,"weaknesses":["..."],"suggestions":["..."]}` },
        { type: "image_url", image_url: { url: `data:image/png;base64,${b64}` } }
      ]}],
      temperature: 0.2,
      max_tokens: 400
    }),
  });
  
  const judgeData = await judgeRes.json();
  const content = judgeData.choices?.[0]?.message?.content?.trim();
  try {
    const jsonStr = content?.replace(/^```json?\n?/m, "").replace(/\n?```$/m, "").trim();
    const scores = JSON.parse(jsonStr || "{}");
    
    const hardFails = [
      scores.hasFireOnIceWorld && "fire_on_ice",
      scores.hasHumanoidForm && "humanoid",
      scores.isMadeOfCrystal && "crystal_body",
      scores.hasEngineeringParts && "engineering_parts"
    ].filter(Boolean) as string[];
    
    const weighted = (
      (scores.bioRealism || 0) * 2.5 +
      (scores.environmentMatch || 0) * 1.5 +
      (scores.locomotionMatch || 0) * 1.5 +
      (scores.creatureTypeMatch || 0) * 1.5 +
      (scores.noHumanoid || 0) * 2 +
      (scores.noText || 0) * 0.5
    ) / 9.5;
    
    const penalty = hardFails.length * 2;
    
    return { imgId, prompt, promptLen: prompt.length, params, scores: { ...scores, hardFails, weightedTotal: Math.max(0, weighted - penalty) }, weaknesses: scores.weaknesses || [], suggestions: scores.suggestions || [] };
  } catch { return null; }
}

async function main() {
  if (!fs.existsSync(EVAL_DIR)) fs.mkdirSync(EVAL_DIR, { recursive: true });
  
  console.log("\n🧬 Broad Bio-Realism Eval — 12 combos across all traits");
  console.log("═".repeat(60));
  
  const results: any[] = [];
  let totalCost = 0;
  
  for (let i = 0; i < TEST_SET.length; i++) {
    const combo = TEST_SET[i];
    process.stdout.write(`[${i+1}/${TEST_SET.length}] ${combo.world.padEnd(12)} ${combo.complexity.padEnd(14)} ${combo.biochemistry.padEnd(8)} ${combo.locomotion.padEnd(10)}: `);
    
    const r = await generateAndJudge(combo);
    totalCost += 0.045;
    
    if (r) {
      const icon = r.scores.weightedTotal >= 7 ? "✅" : r.scores.weightedTotal >= 5 ? "⚠️" : "❌";
      const fails = r.scores.hardFails.length ? ` 🚫${r.scores.hardFails.join(",")}` : "";
      const bio = `bio:${r.scores.bioRealism}/10`;
      console.log(`${icon} ${r.scores.weightedTotal.toFixed(1)}/10 ${bio}${fails}`);
      results.push(r);
    } else {
      console.log("❌ FAILED");
    }
  }
  
  // Analysis
  const avg = (arr: any[], key: string) => arr.reduce((s: number, r: any) => s + (r.scores[key] || 0), 0) / arr.length;
  
  console.log("\n" + "═".repeat(60));
  console.log("📊 BIO-REALISM REPORT");
  console.log("═".repeat(60));
  console.log(`\nImages: ${results.length} | Cost: $${totalCost.toFixed(2)}`);
  console.log(`\n⭐ Weighted Average: ${(results.reduce((s, r) => s + r.scores.weightedTotal, 0) / results.length).toFixed(1)}/10`);
  console.log(`\n🧬 Bio-Realism avg:      ${avg(results, "bioRealism").toFixed(1)}/10`);
  console.log(`🌍 Environment avg:      ${avg(results, "environmentMatch").toFixed(1)}/10`);
  console.log(`🦶 Locomotion avg:       ${avg(results, "locomotionMatch").toFixed(1)}/10`);
  console.log(`🔬 Creature Type avg:    ${avg(results, "creatureTypeMatch").toFixed(1)}/10`);
  console.log(`👽 Non-Humanoid avg:     ${avg(results, "noHumanoid").toFixed(1)}/10`);
  
  // By trait breakdowns
  const groupBy = (key: string) => {
    const groups: Record<string, any[]> = {};
    for (const r of results) { const k = r.params[key]; (groups[k] = groups[k] || []).push(r); }
    return groups;
  };
  
  console.log("\n📍 By World:");
  for (const [w, rs] of Object.entries(groupBy("world")).sort((a, b) => avg(b[1], "bioRealism") - avg(a[1], "bioRealism"))) {
    console.log(`  ${w.padEnd(14)} bio:${avg(rs, "bioRealism").toFixed(1)} total:${(rs.reduce((s: number, r: any) => s + r.scores.weightedTotal, 0) / rs.length).toFixed(1)}`);
  }
  console.log("\n🧬 By Biochemistry:");
  for (const [b, rs] of Object.entries(groupBy("biochemistry")).sort((a, b) => avg(b[1], "bioRealism") - avg(a[1], "bioRealism"))) {
    console.log(`  ${b.padEnd(14)} bio:${avg(rs, "bioRealism").toFixed(1)} total:${(rs.reduce((s: number, r: any) => s + r.scores.weightedTotal, 0) / rs.length).toFixed(1)}`);
  }
  console.log("\n🔬 By Complexity:");
  for (const [c, rs] of Object.entries(groupBy("complexity")).sort((a, b) => avg(b[1], "bioRealism") - avg(a[1], "bioRealism"))) {
    console.log(`  ${c.padEnd(14)} bio:${avg(rs, "bioRealism").toFixed(1)} humanoid:${avg(rs, "noHumanoid").toFixed(1)} total:${(rs.reduce((s: number, r: any) => s + r.scores.weightedTotal, 0) / rs.length).toFixed(1)}`);
  }
  console.log("\n🦶 By Locomotion:");
  for (const [l, rs] of Object.entries(groupBy("locomotion")).sort((a, b) => avg(b[1], "locomotionMatch") - avg(a[1], "locomotionMatch"))) {
    console.log(`  ${l.padEnd(14)} match:${avg(rs, "locomotionMatch").toFixed(1)} total:${(rs.reduce((s: number, r: any) => s + r.scores.weightedTotal, 0) / rs.length).toFixed(1)}`);
  }
  
  // Hard fails summary
  const allFails = results.flatMap(r => r.scores.hardFails);
  if (allFails.length) {
    console.log(`\n🚫 Hard Fails (${allFails.length} total):`);
    const failCounts: Record<string, number> = {};
    for (const f of allFails) failCounts[f] = (failCounts[f] || 0) + 1;
    for (const [f, c] of Object.entries(failCounts)) console.log(`  ${f}: ${c}x`);
  }
  
  // Weakest images
  console.log("\n⚠️ Weakest Images:");
  const sorted = [...results].sort((a, b) => a.scores.weightedTotal - b.scores.weightedTotal);
  for (const r of sorted.slice(0, 3)) {
    console.log(`  ${r.scores.weightedTotal.toFixed(1)}/10 | ${r.params.world} ${r.params.complexity} ${r.params.biochemistry} | ${r.weaknesses.slice(0,2).join("; ")}`);
  }
  
  // Top weaknesses
  const allWeaknesses: Record<string, number> = {};
  for (const r of results) for (const w of r.weaknesses) allWeaknesses[w] = (allWeaknesses[w] || 0) + 1;
  console.log("\n💡 Most Common Weaknesses:");
  for (const [w, c] of Object.entries(allWeaknesses).sort((a, b) => b[1] - a[1]).slice(0, 5)) {
    console.log(`  (${c}x) ${w}`);
  }
  
  fs.writeFileSync(path.join(EVAL_DIR, "results.json"), JSON.stringify({ results, timestamp: new Date().toISOString() }, null, 2));
  console.log("\n" + "═".repeat(60));
}

main().catch(console.error);
