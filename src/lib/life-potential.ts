import { JwstPlanet } from "./jwst-data";

export interface LifePotentialResult {
  score: number;
  label: string;
  color: string;
  emoji: string;
}

/**
 * Calculate a speculative Life Potential Index (0–100)
 * based on JWST atmosphere data and planet properties.
 */
export function calculateLifePotential(
  jwst: JwstPlanet,
  planetRadius: number | null
): LifePotentialResult {
  let score = 0;

  const temp = jwst.temperature_k;

  // Temperature in habitable zone (200–320K): +30
  if (temp >= 200 && temp <= 320) {
    score += 30;
  } else if (temp >= 150 && temp < 200) {
    score += 15; // cold but possible
  } else if (temp > 320 && temp <= 400) {
    score += 15; // warm but possible
  }

  // Water detected: +20
  const molecules = jwst.molecules;
  if (molecules.H2O?.detected) {
    score += 20;
  }

  // Biosignature molecule detected (DMS, O3, O2): +20
  const biosigMolecules = ["DMS", "O3", "O2"];
  const hasBiosig = biosigMolecules.some((m) => molecules[m]?.detected);
  if (hasBiosig) {
    score += 20;
  }

  // Rocky planet (radius < 2 Earth): +15
  if (planetRadius !== null && planetRadius < 2) {
    score += 15;
  }

  // Has atmosphere (any molecules detected): +15
  const hasAtmosphere = Object.values(molecules).some((m) => m.detected);
  if (hasAtmosphere) {
    score += 15;
  }

  // Deductions
  if (temp > 1000) {
    score -= 40;
  }

  if (!hasAtmosphere && Object.keys(molecules).length > 0) {
    score -= 30;
  }

  if (planetRadius !== null && planetRadius > 4) {
    score -= 20;
  }

  // Clamp 0–100
  score = Math.max(0, Math.min(100, score));

  return {
    score,
    ...getLifePotentialLabel(score),
  };
}

function getLifePotentialLabel(score: number): {
  label: string;
  color: string;
  emoji: string;
} {
  if (score >= 81)
    return { label: "Highly Promising", color: "#22c55e", emoji: "💚" };
  if (score >= 61)
    return { label: "Promising", color: "#22c55e", emoji: "🟢" };
  if (score >= 41)
    return { label: "Uncertain", color: "#eab308", emoji: "🟡" };
  if (score >= 21)
    return { label: "Unlikely", color: "#f97316", emoji: "🟠" };
  return { label: "Inhospitable", color: "#ef4444", emoji: "🔴" };
}
