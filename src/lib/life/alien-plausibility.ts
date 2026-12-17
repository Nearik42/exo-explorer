import { alienSteps, worldBaseScores, type AlienParams } from "@/data/life/alien-config";

export type PlausibilityLabel = "Highly Plausible" | "Plausible" | "Speculative" | "Very Speculative" | "Extremely Speculative";

export interface PlausibilityResult {
  score: number;
  label: PlausibilityLabel;
  reasoning: string[];
}

function getLabel(score: number): PlausibilityLabel {
  if (score >= 65) return "Highly Plausible";
  if (score >= 45) return "Plausible";
  if (score >= 30) return "Speculative";
  if (score >= 15) return "Very Speculative";
  return "Extremely Speculative";
}

/**
 * Plausibility scoring:
 * - No combination should ever reach 100% (we don't KNOW if alien life exists)
 * - Max realistic score: ~80-85 (carbon-based chemotroph on Europa)
 * - Scale: 0-85 effective range
 * - Base scores reflect scientific consensus on habitability
 */
export function calculatePlausibility(params: AlienParams): PlausibilityResult {
  const reasoning: string[] = [];
  
  // Base scores are already in worldBaseScores but we scale them down
  const rawBase = worldBaseScores[params.world] ?? 30;
  // Scale: base contributes 40% of score
  const baseScore = Math.round(rawBase * 0.4);
  reasoning.push(`${params.world} habitability basis: ${baseScore}/40`);

  let modifier = 0;
  let maxPossibleMod = 0;

  for (const step of alienSteps) {
    if (step.id === "world") continue;
    const paramValue = params[step.paramKey as keyof AlienParams];
    const option = step.options.find((o) => o.id === paramValue);
    if (option) {
      modifier += option.plausibilityModifier;
      const sign = option.plausibilityModifier >= 0 ? "+" : "";
      reasoning.push(
        `${option.label}: ${sign}${option.plausibilityModifier}`
      );
    }
    // Track max possible for normalization
    const maxOpt = Math.max(...step.options.map(o => o.plausibilityModifier));
    maxPossibleMod += maxOpt;
  }

  // Normalize modifier to contribute max 45 points (so total max = 40 + 45 = 85)
  const normalizedMod = maxPossibleMod > 0 
    ? Math.round((modifier / maxPossibleMod) * 45)
    : 0;

  const raw = baseScore + normalizedMod;
  // Hard cap at 85 — we never say "100% there IS alien life"
  const score = Math.max(5, Math.min(85, raw));
  
  reasoning.push(`Trait compatibility: ${normalizedMod}/45`);
  reasoning.push(`Final: ${score}% — ${getLabel(score)}`);
  reasoning.push(`Note: Scores are capped at 85% because extraterrestrial life remains unconfirmed.`);

  return { score, label: getLabel(score), reasoning };
}

export function generateDescription(params: AlienParams): string {
  const labels: Record<string, string> = {};
  for (const step of alienSteps) {
    const val = params[step.paramKey as keyof AlienParams];
    const opt = step.options.find((o) => o.id === val);
    if (opt) labels[step.paramKey] = opt.label;
  }

  const world = labels.world || params.world;
  const worldCapitalized = world.charAt(0).toUpperCase() + world.slice(1);

  return [
    `A hypothetical ${labels.complexity?.toLowerCase() || "unknown"}, ${labels.biochemistry?.toLowerCase() || "unknown"} organism`,
    `adapted to the extreme conditions of ${worldCapitalized}.`,
    `It derives energy through ${labels.energy?.toLowerCase() || "unknown methods"}`,
    `and moves by ${labels.locomotion?.toLowerCase() || "unknown means"}.`,
    `Its primary sensory system relies on ${labels.senses?.toLowerCase() || "unknown mechanisms"},`,
    `enabling it to detect resources and navigate its environment.`,
    `\n\n⚠️ This is speculative biology — a scientifically informed hypothesis, not a confirmed discovery.`,
  ].join(" ");
}
