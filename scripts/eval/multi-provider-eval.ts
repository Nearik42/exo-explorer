/**
 * Multi-Provider Image Generation Eval
 * 
 * Tests same prompts across multiple providers + prompt styles.
 * Human reviews results in a gallery page.
 * 
 * Usage:
 *   npx tsx scripts/eval/multi-provider-eval.ts --runs 5 --budget 3.00
 *   npx tsx scripts/eval/multi-provider-eval.ts --providers flux-dev,gpt-image --prompt-style bio
 *   npx tsx scripts/eval/multi-provider-eval.ts --gallery-only
 */
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const FAL_KEY = process.env.FAL_KEY;
const EVAL_DIR = path.join(process.cwd(), "data", "eval", "multi");
const GALLERY_FILE = path.join(EVAL_DIR, "gallery.html");

// ═══════════════════════════════════════════
// PROVIDERS
// ═══════════════════════════════════════════

interface GeneratedImage {
  provider: string;
  url?: string;
  b64?: string;
  cost: number;
}

async function generateFluxDev(prompt: string): Promise<GeneratedImage | null> {
  if (!FAL_KEY) return null;
  
  // Submit to queue
  const submitRes = await fetch("https://queue.fal.run/fal-ai/flux/dev", {
    method: "POST",
    headers: { Authorization: `Key ${FAL_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, image_size: "square_hd", num_images: 1, enable_safety_checker: false }),
  });
  const submitData = await submitRes.json();
  const requestId = submitData.request_id;
  if (!requestId) { console.error("  Flux submit failed:", JSON.stringify(submitData).slice(0, 200)); return null; }
  
  const statusUrl = submitData.status_url;
  const responseUrl = submitData.response_url;
  if (!statusUrl || !responseUrl) { console.error("  No status/response URL"); return null; }
  
  // Poll for result
  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, 2000));
    const statusRes = await fetch(statusUrl, {
      headers: { Authorization: `Key ${FAL_KEY}` },
    });
    const status = await statusRes.json();
    if (status.status === "COMPLETED") {
      const resultRes = await fetch(responseUrl, {
        headers: { Authorization: `Key ${FAL_KEY}` },
      });
      const result = await resultRes.json();
      const imgUrl = result.images?.[0]?.url;
      return imgUrl ? { provider: "flux-dev", url: imgUrl, cost: 0.025 } : null;
    }
    if (status.status === "FAILED") return null;
  }
  return null;
}

async function generateFluxSchnell(prompt: string): Promise<GeneratedImage | null> {
  if (!FAL_KEY) return null;
  
  const submitRes = await fetch("https://queue.fal.run/fal-ai/flux/schnell", {
    method: "POST",
    headers: { Authorization: `Key ${FAL_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, image_size: "square_hd", num_images: 1, enable_safety_checker: false }),
  });
  const submitData = await submitRes.json();
  const requestId = submitData.request_id;
  if (!requestId) return null;
  
  const sStatusUrl = submitData.status_url;
  const sResponseUrl = submitData.response_url;
  if (!sStatusUrl || !sResponseUrl) return null;
  
  for (let i = 0; i < 20; i++) {
    await new Promise(r => setTimeout(r, 1500));
    const statusRes = await fetch(sStatusUrl, {
      headers: { Authorization: `Key ${FAL_KEY}` },
    });
    const status = await statusRes.json();
    if (status.status === "COMPLETED") {
      const resultRes = await fetch(sResponseUrl, {
        headers: { Authorization: `Key ${FAL_KEY}` },
      });
      const result = await resultRes.json();
      const imgUrl = result.images?.[0]?.url;
      return imgUrl ? { provider: "flux-schnell", url: imgUrl, cost: 0.003 } : null;
    }
    if (status.status === "FAILED") return null;
  }
  return null;
}

async function generateGptImage(prompt: string): Promise<GeneratedImage | null> {
  if (!OPENAI_API_KEY) return null;
  
  const res = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: { Authorization: `Bearer ${OPENAI_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: "gpt-image-1.5", prompt, n: 1, size: "1024x1024", quality: "high", output_format: "png" }),
  });
  if (!res.ok) return null;
  const data = await res.json();
  const b64 = data.data?.[0]?.b64_json || data.data?.[0]?.b64;
  return b64 ? { provider: "gpt-image-1.5", b64, cost: 0.04 } : null;
}


async function generateSDXL(prompt: string, negativePrompt?: string): Promise<GeneratedImage | null> {
  if (!FAL_KEY) return null;
  
  const submitRes = await fetch("https://queue.fal.run/fal-ai/fast-sdxl", {
    method: "POST",
    headers: { Authorization: `Key ${FAL_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ 
      prompt, 
      negative_prompt: negativePrompt || "humanoid, bipedal, crystal, glass, gemstone, fire, lava, flames, text, words, letters",
      image_size: "square_hd", 
      num_images: 1,
      num_inference_steps: 25,
      enable_safety_checker: false 
    }),
  });
  const submitData = await submitRes.json();
  const sUrl = submitData.status_url;
  const rUrl = submitData.response_url;
  if (!sUrl || !rUrl) return null;
  
  for (let i = 0; i < 20; i++) {
    await new Promise(r => setTimeout(r, 1500));
    const statusRes = await fetch(sUrl, { headers: { Authorization: `Key ${FAL_KEY}` } });
    const status = await statusRes.json();
    if (status.status === "COMPLETED") {
      const resultRes = await fetch(rUrl, { headers: { Authorization: `Key ${FAL_KEY}` } });
      const result = await resultRes.json();
      const imgUrl = result.images?.[0]?.url;
      return imgUrl ? { provider: "sdxl", url: imgUrl, cost: 0.003 } : null;
    }
    if (status.status === "FAILED") return null;
  }
  return null;
}

const PROVIDERS: Record<string, (prompt: string) => Promise<GeneratedImage | null>> = {
  "flux-dev": generateFluxDev,
  "flux-schnell": generateFluxSchnell,
  "gpt-image": generateGptImage,
  "sdxl": (prompt: string) => generateSDXL(prompt),
};

// ═══════════════════════════════════════════
// PROMPT STYLES
// ═══════════════════════════════════════════

type PromptStyle = "abstract" | "bio" | "natgeo";

function buildPrompt(params: Record<string, string>, style: PromptStyle): string {
  const scenes: Record<string, string> = {
    europa: "deep underwater cavern beneath ice, pale blue ice ceiling, mineral clouds rising from rock cracks, dark cold water, bioluminescent glow",
    enceladus: "enclosed ice cavern inside a small moon, ice crystal ceiling, dark water, pale mineral streams from rocky floor",
    titan: "shoreline of dark methane lake, thick orange haze, Saturn with rings in amber sky, frozen rocky terrain",
    mars: "deep Martian canyon, layered red rock walls, pink-salmon sky, thin dusty atmosphere",
    "trappist-1e": "rocky alien coast, huge red dwarf star on horizon, alien ocean, wind-sculpted rocks",
  };
  
  const complexityMap: Record<string, Record<PromptStyle, string>> = {
    "single-cell": {
      abstract: "a single microscopic alien cell, simple translucent blob with nucleus, drifting in liquid",
      bio: "a single alien microorganism at extreme magnification, simple soft translucent body like an amoeba, one visible nucleus, smooth organic membrane",
      natgeo: "extreme macro photograph of a single alien microbe, soft translucent body, visible nucleus dot inside, floating alone, shot for a biology documentary",
    },
    colony: {
      abstract: "a swarm of many small separate alien organisms moving together",
      bio: "a dense school of small alien organisms, each one distinct and separate with gaps between them, coordinated group movement",
      natgeo: "underwater photograph of a vast swarm of small alien creatures, each individual clearly separate, moving as a coordinated school, BBC Planet Earth style",
    },
    multicellular: {
      abstract: "a single alien animal with distinct body parts and functional anatomy",
      bio: "a single alien creature with wet organic skin, visible musculature, distinct sensory organs, functional anatomy adapted to its environment",
      natgeo: "nature documentary close-up of a single alien animal, wet organic textures, detailed biological anatomy, caught in natural behavior",
    },
    complex: {
      abstract: "a large alien organism with specialized sensory organs and non-humanoid body plan",
      bio: "a large alien apex organism, non-humanoid body plan (radial, tentacled, or multi-limbed), specialized sensory clusters, complex skin patterns, clearly not bipedal",
      natgeo: "cinematic nature documentary shot of a massive non-humanoid alien predator, multiple limbs or tentacles, alien sensory organs, radial or asymmetric body, photographed like a David Attenborough special",
    },
  };
  
  const biochemMap: Record<string, string> = {
    carbon: "soft organic textures, wet skin, muscle fiber, cartilage",
    silicon: "thick opaque chalky shell, porous bone-like texture, matte ceramic surface like pumice or coral",
    ammonia: "pale waxy translucent flesh, frost patterns on skin, blue-white coloring, thick insulating body",
  };
  
  const locoMap: Record<string, string> = {
    swimming: "fully submerged in liquid, streamlined aquatic body, muscular propulsion",
    crawling: "multiple limbs gripping the ground, low body, armored segments",
    floating: "gas-filled body sacs, hovering with clear gap above ground, trailing tendrils below",
    sessile: "permanently anchored to rock, thick organic holdfast at base, feeding arms extending upward",
  };

  const creature = complexityMap[params.complexity]?.[style] || complexityMap[params.complexity]?.bio || "";
  const biochem = biochemMap[params.biochemistry] || "";
  const loco = locoMap[params.locomotion] || "";
  const scene = scenes[params.world] || "";
  
  return `${creature}. ${biochem}. ${loco}. Environment: ${scene}. Photorealistic, volumetric atmosphere, detailed textures.`;
}

// ═══════════════════════════════════════════
// JUDGE
// ═══════════════════════════════════════════

async function judge(imgData: { b64?: string; url?: string }, params: Record<string, string>): Promise<any> {
  const imageContent = imgData.b64 
    ? { type: "image_url" as const, image_url: { url: `data:image/png;base64,${imgData.b64}` } }
    : { type: "image_url" as const, image_url: { url: imgData.url! } };
  
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${OPENAI_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "gpt-4o",
      messages: [{ role: "user", content: [
        { type: "text", text: `You are a HARSH scientific image critic. Find PROBLEMS.
SCORING: swimming=FULLY SUBMERGED, any above water=2 max. floating=VISIBLE GAP above ground. crawling=limbs on ground. sessile=attached to rock. bioRealism: crystal/glass=3 max, Earth animal copy=4 max, real organic tissue=7+. noHumanoid: 2arms+2legs+head=1, bipedal=3 max. environmentMatch: fire on ice worlds=2 max.
PARAMS: world=${params.world} complexity=${params.complexity} biochemistry=${params.biochemistry} locomotion=${params.locomotion}
Respond ONLY JSON: {"bioRealism":<1-10>,"environmentMatch":<1-10>,"locomotionMatch":<1-10>,"creatureTypeMatch":<1-10>,"noHumanoid":<1-10>,"noText":<1-10>,"hasFireOnIceWorld":false,"hasHumanoidForm":false,"isMadeOfCrystal":false,"weaknesses":["max 2"]}` },
        imageContent
      ]}],
      temperature: 0.1, max_tokens: 300
    }),
  });
  
  const data = await res.json();
  const content = data.choices?.[0]?.message?.content?.trim() || "{}";
  try {
    const jsonStr = content.replace(/^```json?\n?/m, "").replace(/\n?```$/m, "").trim();
    const scores = JSON.parse(jsonStr);
    const hardFails = [
      scores.hasFireOnIceWorld && "fire_on_ice",
      scores.hasHumanoidForm && "humanoid",
      scores.isMadeOfCrystal && "crystal",
    ].filter(Boolean);
    const weighted = (
      (scores.bioRealism || 0) * 2.5 + (scores.environmentMatch || 0) * 1.5 +
      (scores.locomotionMatch || 0) * 1.5 + (scores.creatureTypeMatch || 0) * 1.5 +
      (scores.noHumanoid || 0) * 2 + (scores.noText || 0) * 0.5
    ) / 9.5 - hardFails.length * 2;
    return { ...scores, hardFails, weightedTotal: Math.max(0, weighted) };
  } catch { return { weightedTotal: 0, hardFails: ["parse_error"] }; }
}

// ═══════════════════════════════════════════
// GALLERY HTML
// ═══════════════════════════════════════════

function generateGallery(results: any[]) {
  const rows = results.map(r => {
    const imgSrc = r.localFile ? r.localFile : (r.imageUrl || "");
    const fails = r.scores.hardFails?.length ? `<span style="color:red">🚫 ${r.scores.hardFails.join(", ")}</span>` : "✅";
    const scoreColor = r.scores.weightedTotal >= 7 ? "#4CAF50" : r.scores.weightedTotal >= 4 ? "#FF9800" : "#f44336";
    return `<div class="card">
      <img src="${imgSrc}" loading="lazy" />
      <div class="info">
        <div class="score" style="background:${scoreColor}">${r.scores.weightedTotal.toFixed(1)}</div>
        <div><b>${r.provider}</b> · ${r.promptStyle}</div>
        <div>${r.params.world} · ${r.params.complexity} · ${r.params.biochemistry}</div>
        <div>bio:${r.scores.bioRealism} env:${r.scores.environmentMatch} loco:${r.scores.locomotionMatch} human:${r.scores.noHumanoid}</div>
        <div>${fails}</div>
        <div class="weak">${(r.scores.weaknesses || []).join("; ")}</div>
        <div class="vote">
          <button onclick="vote('${r.id}','good')">👍</button>
          <button onclick="vote('${r.id}','bad')">👎</button>
          <span id="v-${r.id}"></span>
        </div>
      </div>
    </div>`;
  }).join("\n");

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>ExoLife Eval Gallery</title>
<style>
  body{font-family:system-ui;background:#111;color:#eee;margin:20px}
  h1{text-align:center}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:16px}
  .card{background:#222;border-radius:12px;overflow:hidden}
  .card img{width:100%;aspect-ratio:1;object-fit:cover}
  .info{padding:12px;font-size:13px;line-height:1.6}
  .score{display:inline-block;padding:2px 10px;border-radius:6px;color:#fff;font-weight:bold;font-size:18px}
  .weak{color:#888;font-size:11px;margin-top:4px}
  .vote button{font-size:20px;border:none;background:none;cursor:pointer;padding:4px 8px}
  .filters{text-align:center;margin:20px 0}
  .filters select{background:#333;color:#eee;border:1px solid #555;padding:6px 12px;border-radius:6px;margin:0 4px}
  .summary{text-align:center;margin:20px;padding:16px;background:#1a1a2e;border-radius:12px}
</style></head><body>
<h1>🧬 ExoLife Eval Gallery</h1>
<div class="summary" id="summary"></div>
<div class="filters">
  <select onchange="filter('provider',this.value)"><option value="">All Providers</option></select>
  <select onchange="filter('style',this.value)"><option value="">All Styles</option></select>
  <select onchange="filter('world',this.value)"><option value="">All Worlds</option></select>
</div>
<div class="grid" id="grid">${rows}</div>
<script>
const votes = JSON.parse(localStorage.getItem('exo-votes') || '{}');
function vote(id, v) { votes[id]=v; localStorage.setItem('exo-votes',JSON.stringify(votes)); document.getElementById('v-'+id).textContent=v==='good'?'✅':'❌'; }
Object.entries(votes).forEach(([id,v]) => { const el=document.getElementById('v-'+id); if(el) el.textContent=v==='good'?'✅':'❌'; });
</script></body></html>`;
}

// ═══════════════════════════════════════════
// MAIN
// ═══════════════════════════════════════════

const TEST_SET = JSON.parse(fs.readFileSync(path.join(__dirname, "test-set-broad.json"), "utf-8"));

async function main() {
  const args = process.argv.slice(2);
  const maxRuns = parseInt(args.find((_, i, a) => a[i-1] === "--runs") || "5");
  const maxBudget = parseFloat(args.find((_, i, a) => a[i-1] === "--budget") || "3.00");
  const providerFilter = (args.find((_, i, a) => a[i-1] === "--providers") || "flux-dev,gpt-image").split(",");
  const styleFilter = (args.find((_, i, a) => a[i-1] === "--prompt-style") || "bio,natgeo").split(",") as PromptStyle[];
  const galleryOnly = args.includes("--gallery-only");
  
  if (!fs.existsSync(EVAL_DIR)) fs.mkdirSync(EVAL_DIR, { recursive: true });
  
  // Load existing results
  const resultsFile = path.join(EVAL_DIR, "results.json");
  let allResults: any[] = [];
  if (fs.existsSync(resultsFile)) allResults = JSON.parse(fs.readFileSync(resultsFile, "utf-8"));
  
  if (galleryOnly) {
    fs.writeFileSync(GALLERY_FILE, generateGallery(allResults));
    console.log(`Gallery: ${GALLERY_FILE} (${allResults.length} images)`);
    return;
  }
  
  console.log("\n🧬 Multi-Provider Eval");
  console.log("═".repeat(60));
  console.log(`Providers: ${providerFilter.join(", ")}`);
  console.log(`Styles: ${styleFilter.join(", ")}`);
  console.log(`Max runs: ${maxRuns} | Budget: $${maxBudget}`);
  
  let totalCost = 0;
  let runCount = 0;
  const combos = TEST_SET.slice(0, maxRuns);
  
  for (const combo of combos) {
    for (const style of styleFilter) {
      const prompt = buildPrompt(combo, style);
      
      for (const provName of providerFilter) {
        if (totalCost >= maxBudget) { console.log("\n⚠️ Budget reached!"); break; }
        
        const provFn = PROVIDERS[provName];
        if (!provFn) { console.log(`  Skip unknown provider: ${provName}`); continue; }
        
        process.stdout.write(`[${++runCount}] ${combo.world.padEnd(12)} ${combo.complexity.padEnd(14)} ${provName.padEnd(14)} ${style.padEnd(8)}: `);
        
        const img = await provFn(prompt);
        if (!img) { console.log("❌ FAILED"); continue; }
        
        // Save image locally
        const imgId = crypto.randomUUID().slice(0, 8);
        let localFile = `${imgId}_${provName}_${style}.png`;
        
        if (img.b64) {
          fs.writeFileSync(path.join(EVAL_DIR, localFile), Buffer.from(img.b64, "base64"));
        } else if (img.url) {
          try {
            const imgRes = await fetch(img.url);
            const buf = Buffer.from(await imgRes.arrayBuffer());
            fs.writeFileSync(path.join(EVAL_DIR, localFile), buf);
          } catch { localFile = ""; }
        }
        
        // Judge
        const scores = await judge(img, combo);
        totalCost += img.cost + 0.005; // judge cost
        
        const result = {
          id: imgId, provider: provName, promptStyle: style, params: combo,
          prompt, scores, localFile, imageUrl: img.url, cost: img.cost,
          timestamp: new Date().toISOString()
        };
        allResults.push(result);
        
        const icon = scores.weightedTotal >= 7 ? "✅" : scores.weightedTotal >= 4 ? "⚠️" : "❌";
        const fails = scores.hardFails?.length ? ` 🚫${scores.hardFails.join(",")}` : "";
        console.log(`${icon} ${scores.weightedTotal.toFixed(1)}/10 bio:${scores.bioRealism}${fails} ($${totalCost.toFixed(2)})`);
      }
    }
  }
  
  // Save results + gallery
  fs.writeFileSync(resultsFile, JSON.stringify(allResults, null, 2));
  fs.writeFileSync(GALLERY_FILE, generateGallery(allResults));
  
  // Summary
  console.log("\n" + "═".repeat(60));
  console.log("📊 MULTI-PROVIDER SUMMARY");
  console.log("═".repeat(60));
  console.log(`Total: ${allResults.length} images | $${totalCost.toFixed(2)}`);
  
  const byProvider: Record<string, any[]> = {};
  const byStyle: Record<string, any[]> = {};
  for (const r of allResults) {
    (byProvider[r.provider] = byProvider[r.provider] || []).push(r);
    (byStyle[r.promptStyle] = byStyle[r.promptStyle] || []).push(r);
  }
  
  const avg = (arr: any[], key: string) => arr.reduce((s: number, r: any) => s + (r.scores[key] || 0), 0) / arr.length;
  
  console.log("\n📦 By Provider:");
  for (const [p, rs] of Object.entries(byProvider)) {
    const total = rs.reduce((s: number, r: any) => s + r.scores.weightedTotal, 0) / rs.length;
    const fails = rs.filter((r: any) => r.scores.hardFails?.length > 0).length;
    console.log(`  ${p.padEnd(16)} avg:${total.toFixed(1)}/10 bio:${avg(rs,"bioRealism").toFixed(1)} fails:${fails}/${rs.length} cost:$${rs.reduce((s: number,r: any) => s + r.cost, 0).toFixed(2)}`);
  }
  
  console.log("\n🎨 By Prompt Style:");
  for (const [s, rs] of Object.entries(byStyle)) {
    const total = rs.reduce((s2: number, r: any) => s2 + r.scores.weightedTotal, 0) / rs.length;
    console.log(`  ${s.padEnd(16)} avg:${total.toFixed(1)}/10 bio:${avg(rs,"bioRealism").toFixed(1)}`);
  }
  
  console.log(`\n🌐 Gallery: file://${GALLERY_FILE}`);
  console.log("═".repeat(60));
}

main().catch(console.error);
