/**
 * Test ALL available providers with model-specific prompts
 * Uses the Prompt Adapter Layer for optimal prompts per model
 * 
 * Usage:
 *   npx tsx scripts/eval/run-all-providers.ts --runs 3 --budget 5.00
 *   npx tsx scripts/eval/run-all-providers.ts --models flux-dev,sdxl,sd35,recraft
 */
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";
import { buildPromptForModel, type ModelId } from "./prompt-adapter.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const FAL_KEY = process.env.FAL_KEY;
const EVAL_DIR = path.join(process.cwd(), "data", "eval", "all-providers");

interface GenResult { url?: string; b64?: string; cost: number; }

// ═══════════ FAL.AI GENERIC HELPER ═══════════
async function falGenerate(endpoint: string, body: any): Promise<string | null> {
  const res = await fetch(`https://queue.fal.run/${endpoint}`, {
    method: "POST",
    headers: { Authorization: `Key ${FAL_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  const sUrl = data.status_url, rUrl = data.response_url;
  if (!sUrl || !rUrl) { console.error("    fal submit failed:", JSON.stringify(data).slice(0, 150)); return null; }
  
  for (let i = 0; i < 40; i++) {
    await new Promise(r => setTimeout(r, 2000));
    const s = await (await fetch(sUrl, { headers: { Authorization: `Key ${FAL_KEY}` } })).json();
    if (s.status === "COMPLETED") {
      const r = await (await fetch(rUrl, { headers: { Authorization: `Key ${FAL_KEY}` } })).json();
      return r.images?.[0]?.url || null;
    }
    if (s.status === "FAILED") { console.error("    fal failed"); return null; }
  }
  return null;
}

// ═══════════ PROVIDERS ═══════════
const providers: Record<string, (prompt: any) => Promise<GenResult | null>> = {
  "flux-dev": async (pc) => {
    const url = await falGenerate("fal-ai/flux/dev", { prompt: pc.positive, image_size: "square_hd", num_images: 1, enable_safety_checker: false });
    return url ? { url, cost: 0.025 } : null;
  },
  "flux-pro": async (pc) => {
    const url = await falGenerate("fal-ai/flux-pro/v1.1", { prompt: pc.positive, image_size: "square_hd", num_images: 1, safety_tolerance: "6" });
    return url ? { url, cost: 0.05 } : null;
  },
  sdxl: async (pc) => {
    const url = await falGenerate("fal-ai/fast-sdxl", { 
      prompt: pc.positive, negative_prompt: pc.negative || "", 
      image_size: "square_hd", num_images: 1, 
      num_inference_steps: pc.steps || 30, guidance_scale: pc.guidanceScale || 7.5,
      enable_safety_checker: false 
    });
    return url ? { url, cost: 0.003 } : null;
  },
  sd35: async (pc) => {
    const url = await falGenerate("fal-ai/stable-diffusion-v35-large", { 
      prompt: pc.positive, negative_prompt: pc.negative || "",
      image_size: "square_hd", num_images: 1,
      num_inference_steps: pc.steps || 28, guidance_scale: pc.guidanceScale || 7.0,
      enable_safety_checker: false
    });
    return url ? { url, cost: 0.035 } : null;
  },
  recraft: async (pc) => {
    const url = await falGenerate("fal-ai/recraft-v3", { 
      prompt: pc.positive, image_size: "square_hd",
      style: pc.style || "realistic_image"
    });
    return url ? { url, cost: 0.04 } : null;
  },
  ideogram: async (pc) => {
    const url = await falGenerate("fal-ai/ideogram/v2", { 
      prompt: pc.positive, image_size: "square_hd",
    });
    return url ? { url, cost: 0.03 } : null;
  },
  
  "gemini": async (pc) => {
    if (!GEMINI_API_KEY) return null;
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${GEMINI_API_KEY}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: pc.positive }] }],
          generationConfig: { responseModalities: ["IMAGE", "TEXT"] },
        }),
      });
      const data = await res.json();
      const parts = data.candidates?.[0]?.content?.parts || [];
      const imgPart = parts.find((p: any) => p.inlineData?.mimeType?.startsWith("image/"));
      if (imgPart) return { b64: imgPart.inlineData.data, cost: 0 };
    } catch {}
    return null;
  },
  "gpt-image": async (pc) => {
    const res = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: { Authorization: `Bearer ${OPENAI_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: "gpt-image-1.5", prompt: pc.positive, n: 1, size: "1024x1024", quality: "high", output_format: "png" }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const b64 = data.data?.[0]?.b64_json || data.data?.[0]?.b64;
    return b64 ? { b64, cost: 0.04 } : null;
  },
};

// ═══════════ JUDGE ═══════════
async function judge(img: GenResult, params: any): Promise<any> {
  // Use Gemini as judge (free) if available, fallback to OpenAI
  if (GEMINI_API_KEY) return judgeGemini(img, params);
  return judgeOpenAI(img, params);
}

async function judgeGemini(img: GenResult, params: any): Promise<any> {
  const imgData = img.b64 || (img.url ? Buffer.from(await (await fetch(img.url)).arrayBuffer()).toString("base64") : null);
  if (!imgData) return { weightedTotal: 0, hardFails: ["no_image"] };
  
  const prompt = `HARSH scientific image critic. Find PROBLEMS.
RULES: swimming=FULLY SUBMERGED(any above water=2max). floating=VISIBLE GAP above ground(touching=2max). crawling=limbs on ground. sessile=attached to rock. bioRealism: crystal/glass=3max, Earth-animal-copy=4max. noHumanoid: bipedal=3max. environmentMatch: fire on ice worlds=2max. noCreature: if NO creature visible at all=1.
PARAMS: world=${params.world} complexity=${params.complexity} biochem=${params.biochemistry} loco=${params.locomotion}
JSON ONLY (no other text): {"bioRealism":<1-10>,"environmentMatch":<1-10>,"locomotionMatch":<1-10>,"creatureTypeMatch":<1-10>,"noHumanoid":<1-10>,"creatureVisible":<1-10>,"hasFireOnIce":false,"hasHumanoid":false,"isCrystal":false,"noCreature":false,"weaknesses":["max2"]}`;

  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [
        { text: prompt },
        { inlineData: { mimeType: "image/png", data: imgData } }
      ]}],
    }),
  });
  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "{}";
  try {
    const s = JSON.parse(text.replace(/^```json?\n?/m, "").replace(/\n?```$/m, "").trim());
    const fails = [s.hasFireOnIce&&"fire", s.hasHumanoid&&"humanoid", s.isCrystal&&"crystal", s.noCreature&&"no_creature"].filter(Boolean);
    const w = ((s.bioRealism||0)*2.5+(s.environmentMatch||0)*1.5+(s.locomotionMatch||0)*1.5+(s.creatureTypeMatch||0)*1.5+(s.noHumanoid||0)*1.5+(s.creatureVisible||0)*1.5)/10 - fails.length*2;
    return { ...s, hardFails: fails, weightedTotal: Math.max(0, w) };
  } catch { return { weightedTotal: 0, hardFails: ["parse_error"] }; }
}

async function judgeOpenAI(img: GenResult, params: any): Promise<any> {
  const imageContent = img.b64 
    ? { type: "image_url" as const, image_url: { url: `data:image/png;base64,${img.b64}` } }
    : { type: "image_url" as const, image_url: { url: img.url! } };
  
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${OPENAI_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "gpt-4o", temperature: 0.1, max_tokens: 300,
      messages: [{ role: "user", content: [
        { type: "text", text: `HARSH scientific image critic. Find PROBLEMS.
RULES: swimming=FULLY SUBMERGED(any above water=2max). floating=VISIBLE GAP above ground(touching=2max). crawling=limbs on ground. sessile=attached to rock. bioRealism: crystal/glass=3max, Earth-animal-copy=4max. noHumanoid: bipedal=3max. environmentMatch: fire on ice worlds=2max. noCreature: if NO creature visible at all=1.
PARAMS: world=${params.world} complexity=${params.complexity} biochem=${params.biochemistry} loco=${params.locomotion}
JSON ONLY: {"bioRealism":<1-10>,"environmentMatch":<1-10>,"locomotionMatch":<1-10>,"creatureTypeMatch":<1-10>,"noHumanoid":<1-10>,"creatureVisible":<1-10>,"hasFireOnIce":false,"hasHumanoid":false,"isCrystal":false,"noCreature":false,"weaknesses":["max2"]}` },
        imageContent
      ]}],
    }),
  });
  const data = await res.json();
  const content = data.choices?.[0]?.message?.content?.trim() || "{}";
  try {
    const s = JSON.parse(content.replace(/^```json?\n?/m, "").replace(/\n?```$/m, "").trim());
    const fails = [s.hasFireOnIce&&"fire", s.hasHumanoid&&"humanoid", s.isCrystal&&"crystal", s.noCreature&&"no_creature"].filter(Boolean);
    const w = ((s.bioRealism||0)*2.5+(s.environmentMatch||0)*1.5+(s.locomotionMatch||0)*1.5+(s.creatureTypeMatch||0)*1.5+(s.noHumanoid||0)*1.5+(s.creatureVisible||0)*1.5)/10 - fails.length*2;
    return { ...s, hardFails: fails, weightedTotal: Math.max(0, w) };
  } catch { return { weightedTotal: 0, hardFails: ["parse_error"] }; }
}

// ═══════════ MAIN ═══════════
const testSetArg = process.argv.find((_, i, a) => a[i-1] === "--test-set");
const TEST_SET = JSON.parse(fs.readFileSync(testSetArg || path.join(__dirname, "test-set-broad.json"), "utf-8"));

async function main() {
  const args = process.argv.slice(2);
  const maxRuns = parseInt(args.find((_, i, a) => a[i-1] === "--runs") || "3");
  const maxBudget = parseFloat(args.find((_, i, a) => a[i-1] === "--budget") || "5.00");
  const modelFilter = (args.find((_, i, a) => a[i-1] === "--models") || "flux-dev,sdxl,sd35,recraft,ideogram,gpt-image").split(",");
  
  if (!fs.existsSync(EVAL_DIR)) fs.mkdirSync(EVAL_DIR, { recursive: true });
  
  console.log("\n🧬 ALL-PROVIDERS Eval with Prompt Adapter Layer");
  console.log("═".repeat(65));
  console.log(`Models: ${modelFilter.join(", ")}`);
  console.log(`Combos: ${maxRuns} | Budget: $${maxBudget}`);
  
  const results: any[] = [];
  let totalCost = 0;
  const combos = TEST_SET.slice(0, maxRuns);
  
  for (const combo of combos) {
    console.log(`\n🌍 ${combo.world} / ${combo.complexity} / ${combo.biochemistry} / ${combo.locomotion}`);
    
    for (const modelId of modelFilter) {
      if (totalCost >= maxBudget) { console.log("⚠️ Budget!"); break; }
      
      const provFn = providers[modelId];
      if (!provFn) continue;
      
      const pc = buildPromptForModel(modelId as ModelId, combo);
      process.stdout.write(`  ${modelId.padEnd(12)}: `);
      
      try {
        const img = await provFn(pc);
        if (!img) { console.log("❌ FAIL"); continue; }
        
        // Save image
        const imgId = `${modelId}_${combo.world}_${combo.complexity}_${crypto.randomUUID().slice(0,4)}`;
        if (img.b64) {
          fs.writeFileSync(path.join(EVAL_DIR, `${imgId}.png`), Buffer.from(img.b64, "base64"));
        } else if (img.url) {
          const buf = Buffer.from(await (await fetch(img.url)).arrayBuffer());
          fs.writeFileSync(path.join(EVAL_DIR, `${imgId}.png`), buf);
        }
        
        const scores = await judge(img, combo);
        totalCost += img.cost + 0.005;
        
        results.push({ id: imgId, model: modelId, params: combo, scores, cost: img.cost, promptLen: pc.positive.length, timestamp: new Date().toISOString() });
        
        const icon = scores.weightedTotal >= 7 ? "✅" : scores.weightedTotal >= 4 ? "⚠️" : "❌";
        const fails = scores.hardFails?.length ? ` 🚫${scores.hardFails.join(",")}` : "";
        console.log(`${icon} ${scores.weightedTotal.toFixed(1)}/10 bio:${scores.bioRealism}${fails} ($${totalCost.toFixed(2)})`);
      } catch (e: any) {
        console.log(`❌ ERROR: ${e.message?.slice(0, 80)}`);
      }
    }
  }
  
  // Save results
  fs.writeFileSync(path.join(EVAL_DIR, "results.json"), JSON.stringify(results, null, 2));
  
  // Summary
  const avg = (arr: any[], k: string) => arr.length ? arr.reduce((s, r) => s + (r.scores?.[k] || 0), 0) / arr.length : 0;
  const byModel: Record<string, any[]> = {};
  for (const r of results) (byModel[r.model] = byModel[r.model] || []).push(r);
  
  console.log("\n" + "═".repeat(65));
  console.log("📊 ALL-PROVIDERS COMPARISON");
  console.log("═".repeat(65));
  console.log(`Images: ${results.length} | Cost: $${totalCost.toFixed(2)}\n`);
  console.log("Model".padEnd(14) + "Score".padEnd(8) + "Bio".padEnd(6) + "Env".padEnd(6) + "Loco".padEnd(6) + "Human".padEnd(6) + "Fails".padEnd(8) + "Cost");
  console.log("─".repeat(65));
  
  for (const [m, rs] of Object.entries(byModel).sort((a, b) => avg(b[1],"weightedTotal") - avg(a[1],"weightedTotal"))) {
    const t = (rs.reduce((s, r) => s + r.scores.weightedTotal, 0) / rs.length).toFixed(1);
    const fails = rs.filter(r => r.scores.hardFails?.length).length;
    const cost = rs.reduce((s, r) => s + r.cost, 0).toFixed(3);
    console.log(`${m.padEnd(14)}${t.padEnd(8)}${avg(rs,"bioRealism").toFixed(1).padEnd(6)}${avg(rs,"environmentMatch").toFixed(1).padEnd(6)}${avg(rs,"locomotionMatch").toFixed(1).padEnd(6)}${avg(rs,"noHumanoid").toFixed(1).padEnd(6)}${(fails+"/"+rs.length).padEnd(8)}$${cost}`);
  }
  console.log("═".repeat(65));
}

main().catch(console.error);
