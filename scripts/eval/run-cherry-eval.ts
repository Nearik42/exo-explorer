import fs from "fs";
import path from "path";
import { deriveEnvironment } from "../../src/lib/life/environment-engine";
import { deriveCreatureSpec } from "../../src/lib/life/adaptation-engine";
import { buildHybridPrompt } from "../../src/lib/life/image-gen";
import { type AlienParams } from "../../src/data/life/alien-config";

const FAL_KEY = process.env.FAL_KEY!;
const GEMINI_KEY = process.env.GEMINI_API_KEY!;
const EVAL_DIR = path.join(process.cwd(), "data/eval/v2-cherrypick");

async function generateFluxImage(prompt: string): Promise<string | null> {
  const res = await fetch("https://queue.fal.run/fal-ai/flux/dev", {
    method: "POST", headers: { Authorization: `Key ${FAL_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, image_size: "square_hd", num_images: 1, enable_safety_checker: false }),
  });
  if (!res.ok) { console.error(`Submit: ${res.status}`); return null; }
  const { status_url, response_url } = await res.json();
  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, 2000));
    const st = await (await fetch(status_url, { headers: { Authorization: `Key ${FAL_KEY}` } })).json();
    if (st.status === "COMPLETED") {
      const result = await (await fetch(response_url, { headers: { Authorization: `Key ${FAL_KEY}` } })).json();
      const url = result.images?.[0]?.url;
      if (!url) return null;
      return Buffer.from(await (await fetch(url)).arrayBuffer()).toString("base64");
    }
    if (st.status === "FAILED") return null;
  }
  return null;
}

async function judge(b64: string, p: AlienParams) {
  const prompt = `Rate this AI alien image 1-10. Should show: ${p.complexity} on ${p.world}, ${p.biochemistry} biochemistry, ${p.energy} energy, ${p.locomotion}, ${p.senses}.
Score 1-10: environment_accuracy, scale_correctness, trait_fidelity, cinematic_impact, plausibility, non_humanoid.
Hard fails: text in image, human face, single-cell with legs, wrong planet.
JSON only: {"environment":N,"scale":N,"traits":N,"cinematic":N,"plausibility":N,"nonHumanoid":N,"overall":N,"notes":"..."}`;
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_KEY}`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: "image/png", data: b64 } }] }], generationConfig: { temperature: 0.1, responseMimeType: "application/json" } }),
  });
  const data = await res.json();
  try { return JSON.parse(data.candidates?.[0]?.content?.parts?.[0]?.text || "{}"); } catch { return { overall: 0, notes: "parse_error" }; }
}

async function main() {
  const testSet: AlienParams[] = JSON.parse(fs.readFileSync(path.join(process.cwd(), "scripts/eval/test-set-v2.json"), "utf8"));
  fs.mkdirSync(EVAL_DIR, { recursive: true });
  const results: any[] = [];

  for (const params of testSet) {
    const env = deriveEnvironment(params.world);
    const spec = deriveCreatureSpec(params, env);
    const tag = `${params.world}_${params.complexity}`;
    const prompt = buildHybridPrompt(params, env);
    
    console.log(`${tag}: generating...`);
    const b64 = await generateFluxImage(prompt);
    if (!b64) { console.log(`  FAILED`); continue; }
    
    fs.writeFileSync(path.join(EVAL_DIR, `${tag}.png`), Buffer.from(b64, "base64"));
    const j = await judge(b64, params);
    console.log(`  ${j.overall}/10 env:${j.environment} scale:${j.scale} traits:${j.traits} cine:${j.cinematic} | ${j.notes?.slice(0,80)}`);
    results.push({ tag, ...j, prompt: prompt.slice(0, 200) });
  }

  fs.writeFileSync(path.join(EVAL_DIR, "results.json"), JSON.stringify(results, null, 2));
  const avg = (f: string) => (results.reduce((s: number, r: any) => s + (r[f] || 0), 0) / results.length).toFixed(1);
  console.log(`\nAVG: overall=${avg("overall")} env=${avg("environment")} scale=${avg("scale")} traits=${avg("traits")} cine=${avg("cinematic")} plaus=${avg("plausibility")} nonH=${avg("nonHumanoid")}`);
}
main();
