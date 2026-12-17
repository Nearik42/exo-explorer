import { describe, it, expect } from "vitest";
import { buildEnvironmentFirstPrompt } from "./prompt-builder";
import type { EnvironmentConstraints } from "./environment-engine";
import type { CreatureSpec } from "./adaptation-engine";
import type { AlienParams } from "@/data/life/alien-config";

// Minimal, explicit fixtures — deliberately hand-built rather than run through
// environment-engine/adaptation-engine, so these tests only exercise
// prompt-builder.ts's own composition logic and don't drift if the upstream
// derivation numbers change.

const BASE_PARAMS: AlienParams = {
  world: "dynamic:Test World",
  biochemistry: "carbon",
  energy: "radiation",
  complexity: "complex",
  locomotion: "crawling",
  senses: "thermosensing",
};

const HIGH_GRAVITY_RED_DWARF_ENV: EnvironmentConstraints = {
  gravity: 2.4,
  surfaceTempK: [900, 2100],
  pressureAtm: 5,
  lightLevel: "dim",
  medium: "dense-atmosphere",
  radiationLevel: "high",
  maxCreatureSize: "small",
  structuralPhysics: "compact, heavily reinforced structural requirements",
  metabolismRate: "fast",
  movementPhysics: "low-slung locomotion close to the ground",
  bodyFluidType: "dense mineral-rich fluid",
  breathingMethod: "filters thick atmosphere through internal membranes",
  tidallyLocked: false,
  tidalLockingInfo: null,
  daysideTemp: null,
  nightsideTemp: null,
  terminatorTemp: null,
  environmentDescription: "A rocky world scorched by a dim red dwarf star, dense atmosphere pressing down on a cracked mineral surface.",
  physicsDescription: "Heavy gravity world.",
  scaleReference: "Small, compact organisms only.",
  extremePhenomena: [
    {
      id: "silicate-rain",
      label: "Rock Rain",
      description: "Dayside heat vaporizes surface rock, which recondenses and falls as molten silicate rain.",
      cause: "Dayside temperature above roughly 2000 K vaporizes rock directly from the surface.",
      promptHint: "molten silicate rain falling from a glowing white-hot sky, vaporized rock condensing into droplets",
    },
  ],
  atmosphereSource: "estimated",
};

const TITAN_LIKE_ENV: EnvironmentConstraints = {
  gravity: 0.14,
  surfaceTempK: [90, 94],
  pressureAtm: 1.45,
  lightLevel: "dim",
  medium: "dense-atmosphere",
  radiationLevel: "shielded",
  maxCreatureSize: "colossal",
  structuralPhysics: "balloon-like gas-filled chambers, paper-thin wing membranes",
  metabolismRate: "near-frozen",
  movementPhysics: "floating and gliding through thick low-gravity atmosphere",
  bodyFluidType: "liquid methane/ethane — a completely alien solvent",
  breathingMethod: "filters nitrogen-rich atmosphere through respiratory organs",
  tidallyLocked: false,
  tidalLockingInfo: null,
  daysideTemp: null,
  nightsideTemp: null,
  terminatorTemp: null,
  environmentDescription: "A frozen moon shrouded in thick orange haze, methane lakes dotting a hydrocarbon landscape.",
  physicsDescription: "Cold, thick-atmosphere moon.",
  scaleReference: "Organisms can grow very large in this low gravity.",
  extremePhenomena: [
    {
      id: "methane-rain",
      label: "Methane Rain",
      description: "Methane condenses in the cold upper atmosphere and falls as rain onto hydrocarbon lakes.",
      cause: "Surface temperature below roughly 180 K keeps methane liquid.",
      promptHint: "orange methane rain falling through a hazy nitrogen sky onto dark hydrocarbon lakes",
    },
  ],
  atmosphereSource: "estimated",
};

const BASE_SPEC: CreatureSpec = {
  sizeEstimate: "body height 20-50cm",
  bodyPlanDescription: "A complex carbon-based organism. Compact, heavily reinforced structural requirements. body height 20-50cm.",
  locomotionDescription: "Moves by crawling. Low-slung, heavily built limbs grip the dense surface.",
  feedingDescription: "Uses radiation for energy. Dark melanin-rich outer shell absorbing radiation for energy.",
  sensingDescription: "Primary sense: thermosensing. Pit-organ arrays detect temperature differences across the scorched surface.",
  traitCompatibility: [],
  visualTraits: [
    "dark melanin-rich outer shell absorbing radiation",
    "thick radiation-shielding outer layer",
  ],
  survivalStrategy: "Survives through radiation harvesting in a fast-metabolism regime.",
  ecologicalNiche: "apex organism or ecosystem engineer",
  designVariants: ["variant one text", "variant two text"],
};

describe("buildEnvironmentFirstPrompt", () => {
  it("orders the scene/environment section before the organism section", () => {
    const prompt = buildEnvironmentFirstPrompt(BASE_PARAMS, HIGH_GRAVITY_RED_DWARF_ENV, BASE_SPEC);
    const sceneIndex = prompt.indexOf(HIGH_GRAVITY_RED_DWARF_ENV.environmentDescription);
    const organismIndex = prompt.indexOf(BASE_SPEC.bodyPlanDescription);
    expect(sceneIndex).toBeGreaterThanOrEqual(0);
    expect(organismIndex).toBeGreaterThan(sceneIndex);
  });

  it("includes constraint-derived descriptors for a high-gravity world (heavy gravity cue + spec.visualTraits)", () => {
    const prompt = buildEnvironmentFirstPrompt(BASE_PARAMS, HIGH_GRAVITY_RED_DWARF_ENV, BASE_SPEC);
    expect(prompt).toContain("heavy gravity");
    expect(prompt).toContain("dark melanin-rich outer shell absorbing radiation");
  });

  it("includes the extreme-phenomena promptHint for a high-gravity rock-rain world", () => {
    const prompt = buildEnvironmentFirstPrompt(BASE_PARAMS, HIGH_GRAVITY_RED_DWARF_ENV, BASE_SPEC);
    expect(prompt).toContain("molten silicate rain falling from a glowing white-hot sky");
  });

  it("includes methane weather in the scene for a Titan-like world", () => {
    const prompt = buildEnvironmentFirstPrompt(BASE_PARAMS, TITAN_LIKE_ENV, BASE_SPEC);
    expect(prompt).toContain("orange methane rain falling through a hazy nitrogen sky");
  });

  it("includes a single explicit trope-avoidance list and no banned literal hacks", () => {
    const prompt = buildEnvironmentFirstPrompt(BASE_PARAMS, HIGH_GRAVITY_RED_DWARF_ENV, BASE_SPEC);
    expect(prompt).toContain("Avoid:");
    expect(prompt).toContain("crab");
    expect(prompt).toContain("lobster");
    expect(prompt).toContain("insect");
    expect(prompt).not.toContain("NO LEGS");
    expect(prompt).not.toContain("NO EYES");
    expect(prompt).not.toContain("NO SKELETON");
  });

  it("gives wide and portrait variants different framing but the same environment-first ordering", () => {
    const wide = buildEnvironmentFirstPrompt(BASE_PARAMS, HIGH_GRAVITY_RED_DWARF_ENV, BASE_SPEC, "wide");
    const portrait = buildEnvironmentFirstPrompt(BASE_PARAMS, HIGH_GRAVITY_RED_DWARF_ENV, BASE_SPEC, "portrait");
    expect(wide).not.toBe(portrait);
    expect(wide).toContain("Wide establishing shot");
    expect(portrait).toContain("Close creature portrait");
    // Both must still keep environment before organism.
    for (const prompt of [wide, portrait]) {
      const sceneIndex = prompt.indexOf(HIGH_GRAVITY_RED_DWARF_ENV.environmentDescription);
      const organismIndex = prompt.indexOf(BASE_SPEC.bodyPlanDescription);
      expect(organismIndex).toBeGreaterThan(sceneIndex);
    }
  });
});
