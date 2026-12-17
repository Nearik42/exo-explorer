/**
 * Extreme phenomena — first-class, derived environmental events (WP 4A.1).
 * Deterministic rules keyed on physics already computed by environment-engine.ts.
 * Each rule cites a real, observed anchor world in a comment — no speculative stacking.
 * Kept conservative: most worlds get 0-2 phenomena, not a checklist of everything that
 * could theoretically apply.
 */

import type { EnvironmentConstraints } from "./environment-engine";

export interface ExtremePhenomenon {
  id: string;
  label: string;
  description: string;
  cause: string; // physical trigger in plain language
  promptHint: string; // short visual phrase for image-prompt use (4D.1)
}

// Structured input the derivation rules run against. Built once per world from
// either the curated PLANET_PHYSICS table or a dynamic NASA-catalog Planet —
// this is the seam that lets both paths share one rule set.
export interface ExtremePhenomenonInput {
  tempRangeK: [number, number];
  daysideTempK: number | null;
  medium: EnvironmentConstraints["medium"];
  pressureAtm: number;
  atmosphere: string[];
  /** Solid/exposed surface, as opposed to a thick gas envelope or deep ocean world. */
  rocky: boolean;
  /** Icy body with a subsurface ocean signature (dark, airless, ice-shell world). */
  icyOceanWorld: boolean;
  /** Close-orbiting planet around an active M-dwarf/red-dwarf — flare-prone. */
  hostIsActiveMDwarf: boolean;
}

function hottestTempK(input: ExtremePhenomenonInput): number {
  return Math.max(input.tempRangeK[1], input.daysideTempK ?? -Infinity);
}

function hasMethane(atmosphere: string[]): boolean {
  return atmosphere.some((a) => /methane/i.test(a));
}

export function deriveExtremePhenomena(input: ExtremePhenomenonInput): ExtremePhenomenon[] {
  const phenomena: ExtremePhenomenon[] = [];
  const hottest = hottestTempK(input);
  const avgTemp = (input.tempRangeK[0] + input.tempRangeK[1]) / 2;

  // Anchor: K2-141b, 55 Cnc e — ultra-hot rocky worlds where dayside heat vaporizes
  // rock itself; the vapor recondenses and falls as molten silicate rain.
  if (input.rocky && hottest > 2000) {
    phenomena.push({
      id: "silicate-rain",
      label: "Rock Rain",
      description:
        "Dayside heat vaporizes surface rock into the atmosphere, where it recondenses into molten silicate droplets and rains back down.",
      cause: "Dayside temperature above roughly 2000 K vaporizes rock directly from the surface.",
      promptHint: "molten silicate rain falling from a glowing white-hot sky, vaporized rock condensing into droplets",
    });
  } else if (input.rocky && hottest > 1200) {
    // Anchor: rocky worlds just short of full rock vaporization — surface stays
    // molten or partially molten without fully boiling into the atmosphere.
    phenomena.push({
      id: "molten-surface",
      label: "Molten Surface",
      description:
        "Surface temperatures stay high enough to keep large regions of the crust molten or semi-molten, especially on the permanent dayside.",
      cause: "Dayside temperature above roughly 1200 K softens or melts silicate rock at the surface.",
      promptHint: "a cracked molten-rock surface glowing orange-red, rivers of lava between cooling crust plates",
    });
  } else if (!input.rocky && hottest > 1200) {
    // Anchor: HD 189733b — supersonic winds blow silicate cloud droplets sideways,
    // "raining glass, sideways."
    phenomena.push({
      id: "glass-rain",
      label: "Glass Rain",
      description:
        "Silicate clouds condense high in the thick atmosphere and are driven by supersonic winds, producing rain of glass-like droplets blown nearly sideways.",
      cause: "A hot, thick atmosphere above ~1200 K condenses silicate vapor into clouds, driven by extreme wind speeds.",
      promptHint: "streaks of glass-like rain blown sideways through a hazy, superheated atmosphere",
    });
  }

  // Anchor: Titan — methane condenses in the cold upper atmosphere and rains onto
  // hydrocarbon lakes and seas, mirroring water's role in Earth's hydrological cycle.
  if (avgTemp < 180 && (input.medium === "liquid-methane" || hasMethane(input.atmosphere))) {
    phenomena.push({
      id: "methane-rain",
      label: "Methane Rain",
      description:
        "Methane condenses in the cold upper atmosphere and falls as rain, feeding rivers, lakes, and seas of liquid methane and ethane on the surface.",
      cause: "Surface temperature below roughly 180 K keeps methane liquid, taking over water's role in the hydrological cycle.",
      promptHint: "orange methane rain falling through a hazy nitrogen sky onto dark hydrocarbon lakes",
    });
  }

  // Anchor: Enceladus's south-polar tiger-stripe geysers, Europa's candidate plumes —
  // tidal heating keeps a subsurface ocean liquid, and fractures vent it as ice geysers.
  if (input.icyOceanWorld) {
    phenomena.push({
      id: "cryovolcanism",
      label: "Cryovolcanism",
      description:
        "Plumes of water vapor and ice erupt through fractures in the icy shell, venting material from the subsurface ocean into space.",
      cause: "Tidal heating from the parent planet keeps an ocean liquid beneath the ice, and fractures let pressurized vapor escape as geysers.",
      promptHint: "towering geysers of ice crystals and water vapor erupting from cracks in a frozen icy surface",
    });
  }

  // Anchor: Proxima Centauri b — frequent superflares from its M-dwarf host, powerful
  // enough to have plausibly stripped the atmosphere over time.
  if (input.hostIsActiveMDwarf) {
    phenomena.push({
      id: "superflares",
      label: "Stellar Superflares",
      description:
        "The host star periodically erupts in violent flares far more powerful than anything the Sun produces, blasting the planet with X-rays and charged particles.",
      cause: "Close-orbiting planets around active M-dwarf stars are regularly bathed in flare radiation many times stronger than Earth receives from the Sun.",
      promptHint: "a violent red stellar flare erupting across the sky, radiation streaking through the upper atmosphere",
    });
  }

  // Anchor: Mars — global dust storms driven by seasonal temperature swings across a
  // thin, dusty atmosphere, occasionally engulfing the entire planet for weeks.
  if (input.rocky && input.medium === "thin-atmosphere") {
    phenomena.push({
      id: "dust-storms",
      label: "Planet-Scale Dust Storms",
      description:
        "Fine dust lofted by wind can engulf the entire planet for weeks or months, blotting out the sun and reshaping the surface.",
      cause: "A thin atmosphere with fine surface dust and seasonal temperature swings drives winds strong enough to loft planet-encircling dust storms.",
      promptHint: "a vast ochre dust storm swallowing the horizon under a dimmed, hazy sky",
    });
  }

  return phenomena;
}

/**
 * Merge hand-curated phenomena (real, world-specific facts) on top of the derived
 * rule set. A curated entry with the same id replaces the generic derived one
 * (more specific text wins); curated entries with a new id are appended.
 */
export function mergeCuratedPhenomena(
  derived: ExtremePhenomenon[],
  curated: ExtremePhenomenon[] | undefined
): ExtremePhenomenon[] {
  if (!curated || curated.length === 0) return derived;
  const byId = new Map(derived.map((p) => [p.id, p]));
  for (const c of curated) byId.set(c.id, c);
  return Array.from(byId.values());
}
