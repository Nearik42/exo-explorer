/**
 * ExoLife Prompt Evaluation Pipeline (Autoresearch-inspired)
 * 
 * Usage:
 *   npx tsx src/scripts/eval/run-eval.ts --runs 5 --budget 2.00
 *   npx tsx src/scripts/eval/run-eval.ts --runs 10 --worlds europa,titan
 *   npx tsx src/scripts/eval/run-eval.ts --runs 3 --complexity colony --dry-run
 * 
 * Flags:
 *   --runs N        Max number of images to generate (default: 5)
 *   --budget N.NN   Max dollar budget (default: 1.00)
 *   --worlds x,y    Comma-separated worlds to test (default: all)
 *   --complexity x  Test specific complexity only
 *   --dry-run       Show what would be generated without calling APIs
 *   --report-only   Just analyze existing results, don't generate new
 */

import fs from "fs";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const EVAL_DIR = path.join(process.cwd(), "data", "eval");
const RESULTS_FILE = path.join(EVAL_DIR, "results.json");

// Cost estimates
const COST_PER_IMAGE = 0.04; // gpt-image-1.5 high quality
const COST_PER_JUDGE = 0.005; // gpt-4o vision analysis

interface EvalConfig {
  maxRuns: number;
  maxBudget: number;
  worlds: string[];
  complexity?: string;
  dryRun: boolean;
  reportOnly: boolean;
}

interface EvalResult {
  id: string;
  timestamp: string;
  world: string;
  complexity: string;
  biochemistry: string;
  energy: string;
  locomotion: string;
  senses: string;
  prompt: string;
  imageFile: string;
  scores: {
    environmentAccuracy: number;
    creatureTypeMatch: number;
    scientificPlausibility: number;
    noText: number;
    visualQuality: number;
    uniqueness: number;
    hardFails: string[];
    weightedTotal: number;
  };
  suggestions: string[];
  cost: number;
}

interface EvalReport {
  runDate: string;
  totalCost: number;
  totalImages: number;
  results: EvalResult[];
  summary: {
    avgScore: number;
    byWorld: Record<string, number>;
    byComplexity: Record<string, number>;
    weakestAreas: string[];
    topSuggestions: string[];
  };
}

// All possible trait values
const WORLDS = ["europa", "enceladus", "titan", "mars", "trappist-1e"];
const COMPLEXITIES = ["single-cell", "colony", "multicellular", "complex"];
const BIOCHEMISTRIES = ["carbon", "silicon", "ammonia"];
const ENERGIES = ["chemosynthesis", "radiation", "thermal", "photosynthesis"];
const LOCOMOTIONS = ["swimming", "crawling", "floating", "sessile"];
const SENSES_LIST = ["chemoreception", "echolocation", "thermosensing", "electroreception"];

function parseArgs(): EvalConfig {
  const args = process.argv.slice(2);
  const config: EvalConfig = {
    maxRuns: 5,
    maxBudget: 1.00,
    worlds: WORLDS,
    dryRun: false,
    reportOnly: false,
  };

  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case "--runs": config.maxRuns = parseInt(args[++i]) || 5; break;
      case "--budget": config.maxBudget = parseFloat(args[++i]) || 1.00; break;
      case "--worlds": config.worlds = args[++i].split(","); break;
      case "--complexity": config.complexity = args[++i]; break;
      case "--dry-run": config.dryRun = true; break;
      case "--report-only": config.reportOnly = true; break;
    }
  }
  return config;
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateTestCombos(config: EvalConfig): Array<Record<string, string>> {
  const combos: Array<Record<string, string>> = [];
  const complexities = config.complexity ? [config.complexity] : COMPLEXITIES;

  // Generate diverse combos across worlds and complexities
  for (const world of config.worlds) {
    for (const complexity of complexities) {
      combos.push({
        world,
        complexity,
        biochemistry: pickRandom(BIOCHEMISTRIES),
        energy: pickRandom(ENERGIES),
        locomotion: pickRandom(LOCOMOTIONS),
        senses: pickRandom(SENSES_LIST),
      });
    }
  }

  // Shuffle and limit
  const shuffled = combos.sort(() => Math.random() - 0.5);
  return shuffled.slice(0, config.maxRuns);
}

async function generateImage(params: Record<string, string>): Promise<{ b64: string; prompt: string } | null> {
  // Dynamic import to use the project's buildPrompt
  // We'll construct the prompt inline here to avoid import issues
  const { deriveEnvironment } = await import("../../src/lib/life/environment-engine.js");
  const { deriveCreatureSpec } = await import("../../src/lib/life/adaptation-engine.js");
  const { WORLD_VISUALS, BIOCHEMISTRY_VISUALS, ENERGY_VISUALS, SENSES_VISUALS } = await import("../../src/data/life/prompt-visuals.js");

  const env = deriveEnvironment(params.world);
  const spec = deriveCreatureSpec(params as any, env);
  const worldVis = WORLD_VISUALS[params.world];
  const creatureDesc = spec.designVariants[0]; // Always use variant 0 for consistency
  const physicsTraits = spec.visualTraits.slice(0, 4).join(". ");
  const biochemVis = BIOCHEMISTRY_VISUALS[params.biochemistry] || "";
  const energyVis = ENERGY_VISUALS[params.energy] || "";
  const senseVis = SENSES_VISUALS[params.senses] || "";

  const prompt = [
    creatureDesc,
    `Physical details: ${physicsTraits}. ${biochemVis}. ${energyVis}. ${senseVis}.`,
    `Environment: ${worldVis?.scene || env.environmentDescription}`,
    `Lighting: ${worldVis?.lighting || "dramatic cinematic lighting"}.`,
    `Color palette: ${worldVis?.palette || "dark moody with bioluminescent accents"}.`,
    `Photorealistic textures, volumetric atmosphere, cinematic composition, 8K detail.`,
    `Do not include any text, words, labels, or writing in the image.`,
  ].join(" ");

  const res = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: { Authorization: `Bearer ${OPENAI_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: "gpt-image-1.5", prompt, n: 1, size: "1024x1024", quality: "high", output_format: "png" }),
  });

  if (!res.ok) return null;
  const data = await res.json();
  const b64 = data.data?.[0]?.b64_json || data.data?.[0]?.b64;
  return b64 ? { b64, prompt } : null;
}

async function judgeImage(imageB64: string, params: Record<string, string>, prompt: string): Promise<EvalResult["scores"] & { suggestions: string[] }> {
  const criteriaFile = path.join(__dirname, "criteria.md");
  const criteria = fs.existsSync(criteriaFile) ? fs.readFileSync(criteriaFile, "utf-8") : "Evaluate the image quality.";

  const judgePrompt = `You are evaluating an AI-generated image of a hypothetical alien organism.

PARAMETERS USED:
- World: ${params.world}
- Complexity: ${params.complexity}
- Biochemistry: ${params.biochemistry}
- Energy: ${params.energy}
- Locomotion: ${params.locomotion}
- Senses: ${params.senses}

IMAGE GENERATION PROMPT USED:
${prompt}

EVALUATION CRITERIA:
${criteria}

Score each dimension 1-10 and list any hard fails. Also provide 2-3 specific suggestions for improving the prompt.

Respond with ONLY valid JSON (no markdown):
{
  "environmentAccuracy": <1-10>,
  "creatureTypeMatch": <1-10>,
  "scientificPlausibility": <1-10>,
  "noText": <1-10>,
  "visualQuality": <1-10>,
  "uniqueness": <1-10>,
  "locomotionMatch": <1-10>,
  "hardFails": ["list of hard fails or empty array"],
  "suggestions": ["specific prompt improvement 1", "specific prompt improvement 2"]
}`;

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${OPENAI_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "gpt-4o",
      messages: [{
        role: "user",
        content: [
          { type: "text", text: judgePrompt },
          { type: "image_url", image_url: { url: `data:image/png;base64,${imageB64}` } },
        ],
      }],
      temperature: 0.3,
      max_tokens: 500,
    }),
  });

  if (!res.ok) {
    console.error("Judge API error:", res.status);
    return {
      environmentAccuracy: 0, creatureTypeMatch: 0, scientificPlausibility: 0,
      noText: 0, visualQuality: 0, uniqueness: 0,
      hardFails: ["judge_api_error"], weightedTotal: 0, suggestions: [],
    };
  }

  const data = await res.json();
  const content = data.choices?.[0]?.message?.content?.trim();
  try {
    const jsonStr = content?.replace(/^```json?\n?/m, "").replace(/\n?```$/m, "").trim();
    const scores = JSON.parse(jsonStr || "{}");
    
    // Calculate weighted total
    const weighted = (
      (scores.environmentAccuracy || 0) * 2 +
      (scores.creatureTypeMatch || 0) * 2 +
      (scores.scientificPlausibility || 0) * 1.5 +
      (scores.noText || 0) * 1 +
      (scores.visualQuality || 0) * 1 +
      (scores.uniqueness || 0) * 0.5 +
      (scores.locomotionMatch || 0) * 1.5
    ) / 9.5; // Normalize to 1-10 scale

    const hardFailPenalty = (scores.hardFails?.length || 0) * 3;

    return {
      ...scores,
      weightedTotal: Math.max(0, weighted - hardFailPenalty),
      suggestions: scores.suggestions || [],
    };
  } catch {
    console.error("Failed to parse judge response:", content);
    return {
      environmentAccuracy: 0, creatureTypeMatch: 0, scientificPlausibility: 0,
      noText: 0, visualQuality: 0, uniqueness: 0,
      hardFails: ["parse_error"], weightedTotal: 0, suggestions: [],
    };
  }
}

function generateReport(results: EvalResult[]): EvalReport {
  const avgScore = results.reduce((s, r) => s + r.scores.weightedTotal, 0) / results.length;
  
  const byWorld: Record<string, number> = {};
  const byComplexity: Record<string, number> = {};
  const worldCounts: Record<string, number> = {};
  const complexCounts: Record<string, number> = {};

  for (const r of results) {
    byWorld[r.world] = (byWorld[r.world] || 0) + r.scores.weightedTotal;
    worldCounts[r.world] = (worldCounts[r.world] || 0) + 1;
    byComplexity[r.complexity] = (byComplexity[r.complexity] || 0) + r.scores.weightedTotal;
    complexCounts[r.complexity] = (complexCounts[r.complexity] || 0) + 1;
  }

  for (const w of Object.keys(byWorld)) byWorld[w] /= worldCounts[w];
  for (const c of Object.keys(byComplexity)) byComplexity[c] /= complexCounts[c];

  // Find weakest areas
  const allScoreKeys = ["environmentAccuracy", "creatureTypeMatch", "scientificPlausibility", "noText", "visualQuality", "uniqueness"] as const;
  const avgByDimension: Record<string, number> = {};
  for (const key of allScoreKeys) {
    avgByDimension[key] = results.reduce((s, r) => s + (r.scores[key] || 0), 0) / results.length;
  }
  const weakestAreas = Object.entries(avgByDimension)
    .sort((a, b) => a[1] - b[1])
    .slice(0, 3)
    .map(([k, v]) => `${k}: ${v.toFixed(1)}/10`);

  // Aggregate suggestions
  const suggestionCounts: Record<string, number> = {};
  for (const r of results) {
    for (const s of r.suggestions) {
      suggestionCounts[s] = (suggestionCounts[s] || 0) + 1;
    }
  }
  const topSuggestions = Object.entries(suggestionCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([s, c]) => `(${c}x) ${s}`);

  return {
    runDate: new Date().toISOString(),
    totalCost: results.reduce((s, r) => s + r.cost, 0),
    totalImages: results.length,
    results,
    summary: { avgScore, byWorld, byComplexity, weakestAreas, topSuggestions },
  };
}

async function main() {
  const config = parseArgs();
  
  console.log("\n🔬 ExoLife Prompt Evaluation Pipeline");
  console.log("═".repeat(50));
  console.log(`Max runs: ${config.maxRuns}`);
  console.log(`Budget: $${config.maxBudget.toFixed(2)}`);
  console.log(`Worlds: ${config.worlds.join(", ")}`);
  console.log(`Complexity: ${config.complexity || "all"}`);
  console.log(`Dry run: ${config.dryRun}`);
  console.log("");

  if (!fs.existsSync(EVAL_DIR)) fs.mkdirSync(EVAL_DIR, { recursive: true });

  if (config.reportOnly) {
    if (fs.existsSync(RESULTS_FILE)) {
      const existing = JSON.parse(fs.readFileSync(RESULTS_FILE, "utf-8")) as EvalReport;
      printReport(existing);
    } else {
      console.log("No existing results found.");
    }
    return;
  }

  const combos = generateTestCombos(config);
  console.log(`📋 Generated ${combos.length} test combinations\n`);

  if (config.dryRun) {
    for (const c of combos) {
      const costEst = COST_PER_IMAGE + COST_PER_JUDGE;
      console.log(`  [DRY] ${c.world} / ${c.complexity} / ${c.biochemistry} / ${c.energy} — est. $${costEst.toFixed(3)}`);
    }
    console.log(`\n💰 Estimated total: $${(combos.length * (COST_PER_IMAGE + COST_PER_JUDGE)).toFixed(2)}`);
    return;
  }

  if (!OPENAI_API_KEY) {
    console.error("❌ OPENAI_API_KEY not set");
    process.exit(1);
  }

  const results: EvalResult[] = [];
  let totalCost = 0;

  for (let i = 0; i < combos.length; i++) {
    const combo = combos[i];
    const estCost = COST_PER_IMAGE + COST_PER_JUDGE;

    // Budget check
    if (totalCost + estCost > config.maxBudget) {
      console.log(`\n⚠️  Budget limit reached ($${totalCost.toFixed(2)} / $${config.maxBudget.toFixed(2)}). Stopping.`);
      break;
    }

    console.log(`\n[${i + 1}/${combos.length}] 🌍 ${combo.world} / 🔬 ${combo.complexity} / 🧬 ${combo.biochemistry}`);
    console.log(`  Generating image...`);

    const imgResult = await generateImage(combo);
    if (!imgResult) {
      console.log(`  ❌ Image generation failed, skipping`);
      continue;
    }

    // Save image
    const imgId = crypto.randomUUID().slice(0, 8);
    const imgFile = `eval_${imgId}.png`;
    fs.writeFileSync(path.join(EVAL_DIR, imgFile), Buffer.from(imgResult.b64, "base64"));

    console.log(`  Judging image...`);
    const scores = await judgeImage(imgResult.b64, combo, imgResult.prompt);

    const cost = COST_PER_IMAGE + COST_PER_JUDGE;
    totalCost += cost;

    const result: EvalResult = {
      id: imgId,
      timestamp: new Date().toISOString(),
      ...combo,
      prompt: imgResult.prompt,
      imageFile: imgFile,
      scores: {
        environmentAccuracy: scores.environmentAccuracy,
        creatureTypeMatch: scores.creatureTypeMatch,
        scientificPlausibility: scores.scientificPlausibility,
        noText: scores.noText,
        visualQuality: scores.visualQuality,
        uniqueness: scores.uniqueness,
        hardFails: scores.hardFails || [],
        weightedTotal: scores.weightedTotal,
      },
      suggestions: scores.suggestions || [],
      cost,
    };
    results.push(result);

    const scoreColor = scores.weightedTotal >= 7 ? "✅" : scores.weightedTotal >= 5 ? "⚠️" : "❌";
    console.log(`  ${scoreColor} Score: ${scores.weightedTotal.toFixed(1)}/10 | Cost: $${cost.toFixed(3)} | Total: $${totalCost.toFixed(2)}`);
    if (scores.hardFails?.length) console.log(`  🚫 Hard fails: ${scores.hardFails.join(", ")}`);
    if (scores.suggestions?.length) console.log(`  💡 ${scores.suggestions[0]}`);
  }

  // Generate and save report
  const report = generateReport(results);
  fs.writeFileSync(RESULTS_FILE, JSON.stringify(report, null, 2));
  
  printReport(report);
}

function printReport(report: EvalReport) {
  console.log("\n" + "═".repeat(50));
  console.log("📊 EVALUATION REPORT");
  console.log("═".repeat(50));
  console.log(`Date: ${report.runDate}`);
  console.log(`Images evaluated: ${report.totalImages}`);
  console.log(`Total cost: $${report.totalCost.toFixed(2)}`);
  console.log(`\n⭐ Average Score: ${report.summary.avgScore.toFixed(1)}/10`);

  console.log("\n📍 Scores by World:");
  for (const [world, score] of Object.entries(report.summary.byWorld).sort((a, b) => b[1] - a[1])) {
    const bar = "█".repeat(Math.round(score));
    console.log(`  ${world.padEnd(12)} ${bar} ${score.toFixed(1)}`);
  }

  console.log("\n🔬 Scores by Complexity:");
  for (const [comp, score] of Object.entries(report.summary.byComplexity).sort((a, b) => b[1] - a[1])) {
    const bar = "█".repeat(Math.round(score));
    console.log(`  ${comp.padEnd(14)} ${bar} ${score.toFixed(1)}`);
  }

  console.log("\n⚠️  Weakest Areas:");
  for (const area of report.summary.weakestAreas) {
    console.log(`  • ${area}`);
  }

  console.log("\n💡 Top Suggestions:");
  for (const sug of report.summary.topSuggestions) {
    console.log(`  • ${sug}`);
  }

  console.log("\n" + "═".repeat(50));
}

main().catch(console.error);
