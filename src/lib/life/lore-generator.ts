/**
 * Lore Generator — creates alien species name and scientific dossier.
 * Uses o4-mini for creative text grounded in deterministic constraints.
 */

import { type EnvironmentConstraints } from "./environment-engine";
import { type CreatureSpec } from "./adaptation-engine";
import { type AlienParams } from "@/data/life/alien-config";
import { formatWorldLabel } from "./world-display";

export interface AlienLore {
  name: string;
  nickname: string;
  summary: string;
  habitat: string;
  biology: string;
  behavior: string;
  funFact: string;
}

const SYSTEM_PROMPT = `You are a xenobiologist writing field notes about hypothetical alien organisms.
Rules:
- Be scientifically grounded but creative
- Use the provided physical constraints as HARD FACTS — do not contradict them
- Do not invent physics that contradicts the constraints
- Temperature, gravity, atmosphere data are real scientific data — respect them
- The creature's biology should logically follow from its environment
- Write in English, concise and engaging
- No markdown formatting in the JSON values
- Return valid JSON only`;

export async function generateLore(
  params: AlienParams,
  env: EnvironmentConstraints,
  spec: CreatureSpec,
): Promise<AlienLore> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return fallbackLore(params, env, spec);
  }

  const worldLabel = formatWorldLabel(params.world);

  const userPrompt = `Generate a xenobiology field report for this organism.

ENVIRONMENT (hard facts — do not contradict):
- World: ${worldLabel}
- Gravity: ${env.gravity}g
- Temperature: ${env.surfaceTempK[0]}-${env.surfaceTempK[1]}K (${Math.round(env.surfaceTempK[0] - 273)}°C to ${Math.round(env.surfaceTempK[1] - 273)}°C)
- Pressure: ${env.pressureAtm} atm
- Light: ${env.lightLevel}
- Medium: ${env.medium}
- Radiation: ${env.radiationLevel}
- Body fluid: ${env.bodyFluidType}
- Metabolism: ${env.metabolismRate}
- Max size possible: ${env.maxCreatureSize}
- Environment: ${env.environmentDescription}

CREATURE TRAITS:
- Complexity: ${params.complexity}
- Biochemistry: ${params.biochemistry}
- Energy: ${params.energy}
- Locomotion: ${params.locomotion}
- Senses: ${params.senses}
- Estimated size: ${spec.sizeEstimate}
- Body plan: ${spec.bodyPlanDescription}
- Feeding: ${spec.feedingDescription}
- Movement: ${spec.locomotionDescription}
- Sensing: ${spec.sensingDescription}
- Ecological niche: ${spec.ecologicalNiche}

Respond with ONLY valid JSON (no markdown, no code fences):
{
  "name": "Latin-inspired species name, 2-3 words (e.g. 'Titan Luminaris' or 'Cryo Vermis')",
  "nickname": "short memorable English nickname, 1-2 words (e.g. 'Ice Drifter' or 'Vent Crawler')",
  "summary": "1 sentence TL;DR of what this organism is",
  "habitat": "2-3 sentences: where exactly it lives, what the immediate environment looks like, use specific numbers from the constraints",
  "biology": "3-4 sentences: body plan, how it feeds, metabolism speed, unique adaptations to this specific environment",
  "behavior": "2-3 sentences: daily behavior cycle, social patterns, survival strategies",
  "funFact": "1 surprising or fascinating fact about this organism"
}`;

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "o4-mini",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
        temperature: 1, // o4-mini requires temperature 1
      }),
      signal: AbortSignal.timeout(60_000),
    });

    if (!res.ok) {
      console.error("Lore generation failed:", res.status);
      return fallbackLore(params, env, spec);
    }

    const data = await res.json();
    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content) return fallbackLore(params, env, spec);

    // Parse JSON — handle potential markdown fences
    const jsonStr = content.replace(/^```json?\n?/m, "").replace(/\n?```$/m, "").trim();
    const lore = JSON.parse(jsonStr) as AlienLore;
    
    // Validate required fields
    if (!lore.name || !lore.summary) return fallbackLore(params, env, spec);
    
    return lore;
  } catch (err) {
    console.error("Lore generation error:", err);
    return fallbackLore(params, env, spec);
  }
}

function fallbackLore(params: AlienParams, env: EnvironmentConstraints, spec: CreatureSpec): AlienLore {
  const world = formatWorldLabel(params.world);
  return {
    name: `${world} ${params.complexity === "colony" ? "Collective" : "Organism"} ${params.biochemistry.charAt(0).toUpperCase()}${params.senses.charAt(0).toUpperCase()}`,
    nickname: `${world} ${params.complexity === "single-cell" ? "Microbe" : params.complexity === "colony" ? "Swarm" : params.complexity === "complex" ? "Sapient" : "Creature"}`,
    summary: `A ${params.complexity} ${params.biochemistry}-based organism on ${world}, using ${params.energy} for energy.`,
    habitat: env.environmentDescription,
    biology: `${spec.bodyPlanDescription} ${spec.feedingDescription}`,
    behavior: `${spec.locomotionDescription} ${spec.sensingDescription}`,
    funFact: `At ${env.gravity}g gravity, this organism can grow to ${spec.sizeEstimate}.`,
  };
}
