import { Planet } from "./types";

export function calculateHabScore(planet: Planet): number {
  let score = 0;

  // Temperature (40%) - optimal 200-330K, Earth=255K
  if (planet.temperature) {
    const tempDiff = Math.abs(planet.temperature - 265);
    score += Math.max(0, 40 - (tempDiff / 65) * 40);
  }

  // Radius (25%) - optimal 0.5-2.0 Earth radii
  if (planet.radius) {
    if (planet.radius >= 0.5 && planet.radius <= 2.0) {
      const radiusPenalty = Math.abs(planet.radius - 1.0);
      score += Math.max(0, 25 - radiusPenalty * 25);
    }
  }

  // Mass (20%) - optimal 0.5-5.0 Earth masses, peak at 1.0
  if (planet.mass) {
    if (planet.mass < 0.5) {
      // Below 0.5: penalize (can't hold atmosphere)
      score += 20 * (planet.mass / 0.5) * 0.5;
    } else if (planet.mass <= 5.0) {
      // Sweet spot: 0.5-5.0, peak at 1.0
      const logMass = Math.log10(planet.mass);
      const logPeak = 0; // log10(1.0) = 0
      const logRange = Math.log10(5.0); // ~0.7
      score += 20 * Math.max(0, 1 - Math.abs(logMass - logPeak) / logRange);
    }
    // Above 5.0: 0 points (likely mini-Neptune)
  }

  // Orbit in HZ (15%) - based on stellar luminosity
  if (planet.semiMajorAxis && planet.starTemp && planet.starRadius) {
    const luminosity =
      Math.pow(planet.starRadius, 2) *
      Math.pow(planet.starTemp / 5778, 4);
    const hzInner = Math.sqrt(luminosity / 1.1);
    const hzOuter = Math.sqrt(luminosity / 0.53);
    if (
      planet.semiMajorAxis >= hzInner &&
      planet.semiMajorAxis <= hzOuter
    ) {
      score += 15;
    }
  }

  // Confidence penalty: M-dwarf tidal locking risk
  if (planet.starTemp && planet.starTemp < 3500) {
    score -= 5;
  }

  // Capped at 75 — no planet has confirmed habitability. Score reflects potential, not confirmation.
  return Math.min(75, Math.max(0, Math.round(score)));
}

export function calculateESI(planet: Planet): number | null {
  // Earth Similarity Index (Schulze-Makuch et al. 2011)
  // ESI = product of (1 - |xi - xi_earth| / (xi + xi_earth))^(wi/n)
  // Uses: radius, density, escape velocity, surface temperature
  if (!planet.radius || !planet.temperature) return null;

  const earthRadius = 1.0;
  const earthTemp = 288; // K (actual surface temp)

  // Radius similarity
  const esiR = Math.pow(1 - Math.abs(planet.radius - earthRadius) / (planet.radius + earthRadius), 0.57);

  // Density estimation from mass and radius (if mass available)
  let esiRho = 1.0; // default to Earth-like if no mass data
  if (planet.mass && planet.radius) {
    const relDensity = planet.mass / Math.pow(planet.radius, 3);
    const earthDensity = 1.0;
    esiRho = Math.pow(1 - Math.abs(relDensity - earthDensity) / (relDensity + earthDensity), 1.07);
  }

  // Temperature similarity (eq temp as proxy for surface temp)
  const esiT = Math.pow(1 - Math.abs(planet.temperature - earthTemp) / (planet.temperature + earthTemp), 5.58);

  // Escape velocity estimation: v_esc proportional to sqrt(mass/radius)
  let esiV = 1.0;
  if (planet.mass && planet.radius) {
    const relVesc = Math.sqrt(planet.mass / planet.radius);
    const earthVesc = 1.0;
    esiV = Math.pow(1 - Math.abs(relVesc - earthVesc) / (relVesc + earthVesc), 0.70);
  }

  // Global ESI
  const esiInterior = Math.sqrt(esiR * esiRho);
  const esiSurface = Math.sqrt(esiT * esiV);
  const esi = Math.sqrt(esiInterior * esiSurface);

  return Math.round(esi * 100) / 100;
}
