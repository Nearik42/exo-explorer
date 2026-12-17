import { Planet } from "./types";
import { hasLightCurve } from "./lightcurve-data";

/**
 * Research Priority Score (0-100)
 * Ranks planets by how promising they are for scientific study.
 */
export function calculateResearchScore(planet: Planet): number | null {
  if (!planet.radius && !planet.temperature && !planet.distance) return null;

  let score = 0;

  // Transit depth proxy (25%) - deeper transits are easier to study
  // Transit depth ~ (Rp/Rs)^2, larger planet-to-star ratio = deeper
  if (planet.radius && planet.starRadius) {
    const ratio = planet.radius * 0.00916 / planet.starRadius; // Earth radii to solar radii
    const depth = ratio * ratio;
    // Normalize: depth of 0.01 (1%) = full score, 0.0001 (0.01%) = low
    const depthScore = Math.min(1, Math.log10(depth * 10000 + 1) / Math.log10(10001));
    score += depthScore * 25;
  } else if (planet.radius) {
    // Fallback: larger planets get more points
    const depthScore = Math.min(1, planet.radius / 15);
    score += depthScore * 15;
  }

  // Host star brightness (20%) - brighter = better spectra
  // Use distance as proxy (closer = brighter apparent magnitude)
  if (planet.distance) {
    // Closer than 10pc = full points, >1000pc = ~0
    const distScore = Math.max(0, 1 - Math.log10(Math.max(1, planet.distance)) / 3);
    score += distScore * 20;
  }

  // ESI score (20%) - Earth-like = more interesting
  if (planet.esi !== null) {
    score += planet.esi * 20;
  }

  // Distance accessibility (15%) - closer = more accessible
  if (planet.distance) {
    const accessScore = Math.max(0, 1 - (planet.distance / 500));
    score += Math.max(0, accessScore) * 15;
  }

  // Has TESS data (10%)
  if (hasLightCurve(planet.id)) {
    score += 10;
  }

  // Discovery method bonus (10%) - transit method provides more data
  if (planet.discoveryMethod === "Transit") {
    score += 10;
  } else if (planet.discoveryMethod === "Radial Velocity") {
    score += 5;
  }

  return Math.round(Math.min(100, score));
}
