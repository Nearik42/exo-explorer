/**
 * Environment-first image-prompt composition (WP 4D.1 — the "terrocentrism/crab
 * fix"). Earth-biased image models default to crabs, lobsters, and other
 * familiar tropes when a prompt describes a body plan directly. The fix: put
 * the ENVIRONMENT first (medium, lighting, gravity, extreme phenomena) and let
 * the organism read as a physical CONSEQUENCE of those constraints, using
 * descriptors already derived by environment-engine.ts / adaptation-engine.ts
 * rather than inventing new biology at the prompt layer. A single, explicit
 * trope-avoidance list replaces the old scattered "NO LEGS / NO EYES" hacks.
 *
 * fal.ai's flux/dev endpoint has no `negative_prompt` field (verified against
 * https://fal.ai/models/fal-ai/flux/dev/api on 2026-07-06) — trope avoidance
 * has to live in the main prompt text, same as it always did; this just makes
 * it one deliberate section instead of ad hoc phrases mixed into the
 * description.
 */

import { type AlienParams } from "@/data/life/alien-config";
import { type EnvironmentConstraints } from "@/lib/life/environment-engine";
import { type CreatureSpec } from "@/lib/life/adaptation-engine";

// EnvironmentConstraints carries lightLevel but not a separate star-color
// field; this is the visual read of each level. tidalLockingInfo (when
// present) layers real star-type language ("red dwarf" etc.) on top.
const LIGHT_DESCRIPTIONS: Record<EnvironmentConstraints["lightLevel"], string> = {
  none: "total darkness, no starlight reaches this environment",
  dim: "weak reddish-amber twilight, the dim glow of a cool star",
  moderate: "balanced warm daylight",
  bright: "intense direct sunlight, sharp high-contrast shadows",
  "extreme-uv": "harsh actinic blue-white light, searing high-energy starlight",
};

const MEDIUM_DESCRIPTIONS: Record<EnvironmentConstraints["medium"], string> = {
  "liquid-water": "submerged in dark water, particles drifting in the current",
  "liquid-methane": "beside a still, oily liquid-methane surface in cold hydrocarbon haze",
  "dense-atmosphere": "suspended within thick, soupy atmosphere, layered haze visible",
  "thin-atmosphere": "exposed on a barren surface under a thin, dusty sky",
  "vacuum-surface": "on an airless, radiation-scoured surface",
};

function gravityCue(gravity: number): string {
  if (gravity < 0.02) return "near-weightless conditions, no preferred orientation";
  if (gravity < 0.15) return "extremely low gravity, structures unnaturally elongated and delicate";
  if (gravity < 0.4) return "low gravity, taller and thinner proportions than Earth life";
  if (gravity < 1.0) return "near Earth-like gravity";
  return "heavy gravity, compressing forms into low-slung, dense, massive shapes";
}

function extremePhenomenaCue(env: EnvironmentConstraints): string | null {
  if (env.extremePhenomena.length === 0) return null;
  return env.extremePhenomena.map((p) => p.promptHint).join("; ");
}

// SCENE/ENVIRONMENT — always first. Everything here is read directly from
// EnvironmentConstraints, which is already derived for every world (curated
// or dynamic) by the WP 4A.2 canonical pipeline.
function buildSceneSection(env: EnvironmentConstraints): string {
  const parts = [
    `Scene: ${env.environmentDescription}`,
    `Medium: ${MEDIUM_DESCRIPTIONS[env.medium]}.`,
    `Lighting: ${LIGHT_DESCRIPTIONS[env.lightLevel]}.`,
    `Physics: ${gravityCue(env.gravity)}.`,
  ];
  const phenomena = extremePhenomenaCue(env);
  if (phenomena) parts.push(`Extreme conditions: ${phenomena}.`);
  return parts.join(" ");
}

// ORGANISM AS CONSEQUENCE — reuses adaptation-engine's already constraint-derived
// prose and visualTraits instead of inventing body-plan details here.
function buildOrganismSection(spec: CreatureSpec, complexity: string): string {
  const macroNote = complexity === "single-cell"
    ? "Extreme macro photography at 500x magnification, the organism fills the frame, environment reduced to a blurred backdrop. "
    : "";
  const parts = [
    `${macroNote}Organism, shown as a physical consequence of the conditions above: ${spec.bodyPlanDescription}`,
    spec.locomotionDescription,
    spec.feedingDescription,
    spec.sensingDescription,
  ];
  if (spec.visualTraits.length > 0) {
    parts.push(`Visible adaptations: ${spec.visualTraits.join(", ")}.`);
  }
  return parts.join(" ");
}

// STYLE — unchanged art direction, kept as-is per WP 4D.1 scope (no redesign).
const STYLE_SECTION =
  "Photorealistic xenobiology, cinematic depth of field, volumetric atmosphere, " +
  "8K detail, scientific nature-documentary realism, non-humanoid, no text, " +
  "no artificial structures, no vehicles, no architecture.";

// AVOID — the single canonical trope list. fal.ai flux/dev has no
// negative_prompt field, so this is embedded in the main prompt text; it
// replaces the old per-complexity "NO LEGS, NO EYES, NO SKELETON" phrases and
// buildAdapterPrompt's "Strictly non-humanoid..." line with one list that
// covers both the anatomical hacks and the Earth-animal trope problem those
// hacks were never actually aimed at.
const AVOID_SECTION =
  "Avoid: crab, lobster, insect, spider, arachnid, generic reptile, dinosaur, " +
  "dragon, Hollywood grey alien, bug-eyed monster, Earth mammal, bird, " +
  "humanoid face, human hands, bipedal human stance, cartoon, cute mascot.";

export type PromptVariant = "wide" | "portrait";

/**
 * Builds one environment-first prompt. `variant` only changes the camera
 * framing prefix — scene, organism, style, and avoid sections (and their
 * ordering) are identical between variants, so both of the two parallel
 * generations stay environment-first while still looking like distinct shots.
 */
export function buildEnvironmentFirstPrompt(
  params: AlienParams,
  env: EnvironmentConstraints,
  spec: CreatureSpec,
  variant: PromptVariant = "wide",
): string {
  const framing = variant === "wide"
    ? "Wide establishing shot showing the organism within its environment."
    : "Close creature portrait, environment visible but softly out of focus behind it.";

  return [
    framing,
    buildSceneSection(env),
    buildOrganismSection(spec, params.complexity),
    STYLE_SECTION,
    AVOID_SECTION,
  ].join(" ");
}
