/**
 * V2 Eval: Enhanced vs Current prompts
 * Generates images for test-set-v2.json, scores with Gemini judge
 */
import fs from "fs";
import path from "path";
import { deriveEnvironment } from "../../src/lib/life/environment-engine";
import { deriveCreatureSpec } from "../../src/lib/life/adaptation-engine";
import { buildHybridPrompt, buildAdapterPrompt } from "../../src/lib/life/image-gen";
import { buildEnhancedHybridPrompt, buildEnhancedAdapterPrompt } from "./enhanced-prompts";
import { type AlienParams } from "../../src/data/life/alien-config";

const FAL_KEY = process.env.FAL_KEY;
const GEMINI_KEY = process.env.GEMINI_API_KEY;
const EVAL_DIR = path.join(process.cwd(), "data/eval/v2-enhanced");

async function generateFluxImage(prompt: string): Promise<string | null> {
  if (!FAL_KEY) throw new Error("FAL_KEY missing");
  
  const submitRes = await fetch("https://queue.fal.run/fal-ai/flux/dev", {
    method: "POST",
    headers: { Authorization: `Key ${FAL_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, image_size: "square_hd", num_images: 1, enable_safety_checker: false }),
  });
  if (!submitRes.ok) { console.error(`Submit failed: ${submitRes.status}`); return null; }
  const { status_url, response_url } = await submitRes.json();
  if (!status_url || !response_url) return null;

  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, 2000));
    const st = await fetch(status_url, { headers: { Authorization: `Key ${FAL_KEY}` } });
    if (!st.ok) continue;
    const status = await st.json();
    if (status.status === "COMPLETED") {
      const res = await fetch(response_url, { headers: { Authorization: `Key ${FAL_KEY}` } });
      const result = await res.json();
      const url = result.images?.[0]?.url;
      if (!url) return null;
      const imgRes = await fetch(url);
      return Buffer.from(await imgRes.arrayBuffer()).toString("base64");
    }
    if (status.status === "FAILED") return null;
  }
  return null;
}

async function judgeImage(b64: string, params: AlienParams, promptStyle: string): Promise<{score: number, breakdown: Record<string,number>, notes: string}> {
  if (!GEMINI_KEY) throw new Error("GEMINI_API_KEY missing");

  const judgePrompt = `You are a strict scientific image judge for an alien life simulator. Rate this AI-generated image.

The image should show: A ${params.complexity} organism on ${params.world}, using ${params.biochemistry} biochemistry, ${params.energy} energy, ${params.locomotion} locomotion, ${params.senses} senses.

Rate 1-10 on each criterion:
1. **Environment Accuracy** (does the terrain/medium match the planet? water/ice/methane/rock correct?)
2. **Scale Correctness** (single-cell should look microscopic, colony=many individuals, complex=large creature)
3. **Trait Fidelity** (biochemistry, locomotion, senses visible in the design?)
4. **Cinematic Impact** (is it visually impressive, would someone share this image?)
5. **Scientific Plausibility** (does the organism look like it COULD evolve here? no fantasy elements?)
6. **Non-Humanoid** (truly alien body plan? no human face/posture/mammal body?)

Hard fails (automatic 0 for that criterion):
- Text/words visible in image
- Human face or biped stance
- Single-cell that has legs/eyes/skeleton
- Wrong planet (fire on ice moon, water on Mars surface, etc.)

Respond in JSON only: {"environment": N, "scale": N, "traits": N, "cinematic": N, "plausibility": N, "nonHumanoid": N, "overall": N, "notes": "brief explanation"}`;

  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [
        { text: judgePrompt },
        { inline_data: { mime_type: "image/png", data: b64 } },
      ]}],
      generationConfig: { temperature: 0.1, responseMimeType: "application/json" },
    }),
  });
  if (!res.ok) { console.error("Judge failed:", res.status); return { score: 0, breakdown: {}, notes: "judge_error" }; }
  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
  try {
    const j = JSON.parse(text);
    return { score: j.overall || 0, breakdown: { environment: j.environment, scale: j.scale, traits: j.traits, cinematic: j.cinematic, plausibility: j.plausibility, nonHumanoid: j.nonHumanoid }, notes: j.notes || "" };
  } catch { return { score: 0, breakdown: {}, notes: "parse_error: " + text.slice(0, 200) }; }
}

async function main() {
  const testSet: AlienParams[] = JSON.parse(fs.readFileSync(path.join(process.cwd(), "scripts/eval/test-set-v2.json"), "utf8"));
  fs.mkdirSync(EVAL_DIR, { recursive: true });

  const results: any[] = [];
  let imageCount = 0;
  const MAX_IMAGES = parseInt(process.env.MAX_IMAGES || "24");

  for (const params of testSet) {
    if (imageCount >= MAX_IMAGES) break;
    
    const env = deriveEnvironment(params.world);
    const spec = deriveCreatureSpec(params, env);
    const tag = `${params.world}_${params.complexity}`;
    
    console.log(`\n=== ${tag} ===`);

    // Current prompts
    const currentHybrid = buildHybridPrompt(params, env);
    const currentAdapter = buildAdapterPrompt(params, env, spec);
    
    // Enhanced prompts
    const enhancedHybrid = buildEnhancedHybridPrompt(params, env);
    const enhancedAdapter = buildEnhancedAdapterPrompt(params, env, spec);

    const variants = [
      { name: "current_hybrid", prompt: currentHybrid },
      { name: "enhanced_hybrid", prompt: enhancedHybrid },
    ];

    for (const v of variants) {
      if (imageCount >= MAX_IMAGES) break;
      console.log(`  Generating ${v.name}...`);
      const b64 = await generateFluxImage(v.prompt);
      if (!b64) { console.log(`  FAILED: ${v.name}`); continue; }
      
      const fname = `${tag}_${v.name}.png`;
      fs.writeFileSync(path.join(EVAL_DIR, fname), Buffer.from(b64, "base64"));
      imageCount++;
      
      console.log(`  Judging ${v.name}...`);
      const judge = await judgeImage(b64, params, v.name);
      console.log(`  Score: ${judge.score}/10 | env:${judge.breakdown.environment} scale:${judge.breakdown.scale} traits:${judge.breakdown.traits} cine:${judge.breakdown.cinematic} | ${judge.notes}`);
      
      results.push({
        params: `${params.world}/${params.complexity}/${params.biochemistry}/${params.energy}/${params.locomotion}/${params.senses}`,
        variant: v.name,
        score: judge.score,
        breakdown: judge.breakdown,
        notes: judge.notes,
        prompt: v.prompt.slice(0, 300),
        file: fname,
      });
    }
  }

  fs.writeFileSync(path.join(EVAL_DIR, "results.json"), JSON.stringify(results, null, 2));
  
  // Summary
  console.log("\n\n=== SUMMARY ===");
  const current = results.filter(r => r.variant === "current_hybrid");
  const enhanced = results.filter(r => r.variant === "enhanced_hybrid");
  
  const avg = (arr: any[]) => arr.length ? (arr.reduce((s,r) => s + r.score, 0) / arr.length).toFixed(1) : "N/A";
  const avgField = (arr: any[], field: string) => arr.length ? (arr.reduce((s,r) => s + (r.breakdown[field]||0), 0) / arr.length).toFixed(1) : "N/A";
  
  console.log(`Current Hybrid:  avg ${avg(current)}/10 (env:${avgField(current,"environment")} scale:${avgField(current,"scale")} traits:${avgField(current,"traits")} cine:${avgField(current,"cinematic")})`);
  console.log(`Enhanced Hybrid: avg ${avg(enhanced)}/10 (env:${avgField(enhanced,"environment")} scale:${avgField(enhanced,"scale")} traits:${avgField(enhanced,"traits")} cine:${avgField(enhanced,"cinematic")})`);
  console.log(`\nImages: ${imageCount}, Results: ${results.length}`);
  console.log(`Output: ${EVAL_DIR}`);
}

main().catch(console.error);
