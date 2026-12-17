// Phase B: Dynamic Worlds from Any Exoplanet
// Converts any exoplanet from the NASA database into an ExoLife-compatible world

import type { Planet } from '@/lib/types';
import type { PlanetProfile, PlanetStat } from '@/data/life/planet-stats';

export type DynamicWorldType =
  | 'Temperate Rocky World'
  | 'Lava World'
  | 'Ocean World'
  | 'Super-Earth'
  | 'Gas Giant'
  | 'Ice World'
  | 'Hot Jupiter'
  | 'Rocky Planet';

/**
 * Classify a planet into a world type based on physical properties.
 */
export function classifyPlanetType(planet: Planet): DynamicWorldType {
  const radius = planet.radius;
  const temp = planet.temperature;

  // Temperature-based ice world check first
  if (temp !== null && temp < 150) return 'Ice World';

  // Radius-based classification
  if (radius !== null) {
    // Small rocky worlds
    if (radius < 1.5) {
      if (temp !== null) {
        if (temp >= 200 && temp <= 320) return 'Temperate Rocky World';
        if (temp > 500) return 'Lava World';
      }
      return 'Rocky Planet';
    }
    // Mini-Neptunes / Super-Earths
    if (radius >= 1.5 && radius <= 4) {
      // Check for water indicators (ESI or habitable temp)
      if (temp !== null && temp >= 200 && temp <= 350 && planet.esi !== null && planet.esi > 0.5) {
        return 'Ocean World';
      }
      return 'Super-Earth';
    }
    // Gas giants
    if (radius > 4) return 'Gas Giant';
  }

  // Fallback based on existing planet type
  if (planet.type === 'hot-jupiter') return 'Hot Jupiter';
  if (planet.type === 'gas-giant') return 'Gas Giant';
  if (planet.type === 'neptune-like') return 'Super-Earth';
  return 'Rocky Planet';
}

/**
 * Estimate surface gravity from radius and mass.
 * g = (M/M_earth) / (R/R_earth)^2  in Earth g units
 */
function estimateGravity(planet: Planet): number | null {
  if (planet.mass !== null && planet.radius !== null && planet.radius > 0) {
    return planet.mass / (planet.radius * planet.radius);
  }
  // Rough estimate from radius alone (assume Earth-like density)
  if (planet.radius !== null) {
    return planet.radius; // linear approximation for rocky worlds
  }
  return null;
}

/**
 * Estimate habitability score for planets without ESI.
 */
export function estimateHabitability(planet: Planet): number {
  let score = 30; // base

  // Temperature factor (200-320K is ideal)
  if (planet.temperature !== null) {
    const temp = planet.temperature;
    if (temp >= 200 && temp <= 320) score += 30;
    else if (temp >= 150 && temp <= 400) score += 15;
    else if (temp > 1000 || temp < 50) score -= 20;
  }

  // Size factor (0.5-2 Earth radii is ideal)
  if (planet.radius !== null) {
    if (planet.radius >= 0.5 && planet.radius <= 2) score += 20;
    else if (planet.radius >= 0.3 && planet.radius <= 4) score += 10;
    else if (planet.radius > 10) score -= 10;
  }

  // Mass factor
  if (planet.mass !== null) {
    if (planet.mass >= 0.3 && planet.mass <= 5) score += 10;
    else if (planet.mass > 100) score -= 10;
  }

  return Math.max(0, Math.min(100, score));
}

/**
 * Generate stats array for the world profile.
 */
function generateStats(planet: Planet, worldType: DynamicWorldType): PlanetStat[] {
  const stats: PlanetStat[] = [];

  // Temperature
  if (planet.temperature !== null) {
    const tempNorm = Math.max(0, Math.min(100, (planet.temperature / 600) * 100));
    stats.push({
      label: 'Temperature',
      value: tempNorm,
      display: `${planet.temperature} K`,
      tooltip: `Equilibrium temperature: ${(planet.temperature - 273).toFixed(0)}°C`,
    });
  }

  // Gravity
  const gravity = estimateGravity(planet);
  if (gravity !== null) {
    const gravNorm = Math.max(0, Math.min(100, (gravity / 3) * 100));
    stats.push({
      label: 'Gravity',
      value: gravNorm,
      display: `~${gravity.toFixed(2)} g`,
      tooltip: 'Estimated surface gravity relative to Earth',
    });
  }

  // Radius
  if (planet.radius !== null) {
    const radNorm = Math.max(0, Math.min(100, (planet.radius / 4) * 100));
    stats.push({
      label: 'Size',
      value: radNorm,
      display: `${planet.radius.toFixed(2)} R⊕`,
      tooltip: 'Planet radius in Earth radii',
    });
  }

  // Mass
  if (planet.mass !== null) {
    const massNorm = Math.max(0, Math.min(100, Math.log10(planet.mass + 1) * 33));
    stats.push({
      label: 'Mass',
      value: massNorm,
      display: `${planet.mass.toFixed(1)} M⊕`,
      tooltip: 'Planet mass in Earth masses',
    });
  }

  // Water likelihood
  const waterScore = estimateWaterLikelihood(planet, worldType);
  stats.push({
    label: 'Water',
    value: waterScore,
    display: waterScore >= 70 ? 'Likely' : waterScore >= 40 ? 'Possible' : 'Unlikely',
    tooltip: 'Estimated likelihood of liquid water',
  });

  // Atmosphere retention
  if (planet.mass !== null) {
    const atmosScore = Math.min(100, planet.mass >= 0.5 ? 60 + Math.min(40, planet.mass * 5) : planet.mass * 100);
    stats.push({
      label: 'Atmosphere',
      value: atmosScore,
      display: atmosScore >= 70 ? 'Likely' : atmosScore >= 40 ? 'Possible' : 'Thin/None',
      tooltip: 'Atmosphere retention probability based on mass',
    });
  }

  return stats;
}

function estimateWaterLikelihood(planet: Planet, worldType: DynamicWorldType): number {
  if (worldType === 'Ocean World') return 80;
  if (worldType === 'Ice World') return 60;
  if (worldType === 'Lava World' || worldType === 'Hot Jupiter') return 5;
  if (worldType === 'Gas Giant') return 15;

  // Temperature-based
  if (planet.temperature !== null) {
    if (planet.temperature >= 200 && planet.temperature <= 350) return 65;
    if (planet.temperature >= 150 && planet.temperature <= 400) return 40;
  }
  return 25;
}

/**
 * Estimate available elements based on planet type and conditions.
 */
function estimateElements(planet: Planet, worldType: DynamicWorldType): string[] {
  const elements: string[] = [];

  switch (worldType) {
    case 'Temperate Rocky World':
    case 'Rocky Planet':
      elements.push('Si', 'Fe', 'Mg', 'O');
      if (planet.temperature !== null && planet.temperature < 400) elements.push('H₂O (?)', 'CO₂ (?)');
      break;
    case 'Ocean World':
      elements.push('H₂O', 'CO₂', 'N₂ (?)', 'Si', 'Fe');
      break;
    case 'Ice World':
      elements.push('H₂O', 'NH₃ (?)', 'CH₄ (?)', 'CO₂ (?)');
      break;
    case 'Super-Earth':
      elements.push('Si', 'Fe', 'H₂O (?)', 'CO₂ (?)', 'N₂ (?)');
      break;
    case 'Gas Giant':
    case 'Hot Jupiter':
      elements.push('H₂', 'He', 'CH₄', 'NH₃', 'H₂O');
      break;
    case 'Lava World':
      elements.push('SiO₂', 'Fe', 'Mg', 'Na', 'K');
      break;
  }

  return elements;
}

/**
 * Estimate available energy sources.
 */
function estimateEnergySources(planet: Planet, worldType: DynamicWorldType): string[] {
  const sources: string[] = [];

  // Chemosynthesis is almost always possible
  sources.push('Chemosynthesis');

  // Photosynthesis — needs star access and reasonable conditions
  if (worldType !== 'Gas Giant' && planet.temperature !== null && planet.temperature < 600) {
    sources.push('Photosynthesis');
  }

  // Thermal gradients — ocean or ice worlds
  if (['Ocean World', 'Ice World'].includes(worldType)) {
    sources.push('Thermal Gradients');
  }

  // Radiation — high-radiation environments
  if (planet.temperature !== null && planet.temperature > 500) {
    sources.push('Radiation');
  }

  return sources;
}

/**
 * Generate an ExoLife-compatible PlanetProfile from any NASA exoplanet.
 */
export function generateWorldFromPlanet(planet: Planet): PlanetProfile {
  const worldType = classifyPlanetType(planet);
  const habScore = planet.esi !== null
    ? Math.round(planet.esi * 100)
    : estimateHabitability(planet);

  return {
    name: planet.name,
    system: planet.hostname ? `${planet.hostname} (${planet.distance ? `${Math.round(planet.distance * 3.262)} ly` : 'distance unknown'})` : 'Unknown system',
    type: worldType,
    habitabilityScore: habScore,
    stats: generateStats(planet, worldType),
    elements: estimateElements(planet, worldType),
    energySources: estimateEnergySources(planet, worldType),
    keyFact: generateKeyFact(planet, worldType),
  };
}

function generateKeyFact(planet: Planet, worldType: DynamicWorldType): string {
  if (planet.esi !== null && planet.esi > 0.8) {
    return `One of the most Earth-like planets known (ESI ${planet.esi.toFixed(2)})`;
  }
  if (worldType === 'Ocean World') {
    return 'Conditions may support a global ocean beneath a thick atmosphere';
  }
  if (worldType === 'Lava World') {
    return 'Surface temperatures hot enough to melt rock — an extreme environment';
  }
  if (worldType === 'Ice World') {
    return 'Frozen world that may harbor subsurface liquid water';
  }
  if (worldType === 'Gas Giant' || worldType === 'Hot Jupiter') {
    return 'Massive gas world — life limited to floating organisms in cloud layers';
  }
  if (planet.temperature !== null && planet.temperature >= 200 && planet.temperature <= 320) {
    return 'Temperature in the habitable zone — liquid water may exist on the surface';
  }
  return `Discovered in ${planet.discoveryYear} via ${planet.discoveryMethod}`;
}

/**
 * Get available trait options for a dynamically generated world.
 * Gas giants restrict to floating only. Ice worlds restrict certain options.
 */
export function getDynamicWorldTraitConstraints(worldType: DynamicWorldType): {
  biochemistry: string[];
  energy: string[];
  locomotion: string[];
} {
  switch (worldType) {
    case 'Gas Giant':
    case 'Hot Jupiter':
      return {
        biochemistry: ['carbon', 'silicon'],
        energy: ['chemosynthesis', 'radiation'],
        locomotion: ['floating'],
      };
    case 'Lava World':
      return {
        biochemistry: ['silicon'],
        energy: ['radiation', 'thermal'],
        locomotion: ['crawling', 'sessile'],
      };
    case 'Ice World':
      return {
        biochemistry: ['carbon', 'ammonia'],
        energy: ['chemosynthesis', 'thermal'],
        locomotion: ['swimming', 'crawling', 'sessile'],
      };
    case 'Ocean World':
      return {
        biochemistry: ['carbon'],
        energy: ['chemosynthesis', 'photosynthesis', 'thermal'],
        locomotion: ['swimming', 'floating', 'crawling', 'sessile'],
      };
    default:
      return {
        biochemistry: ['carbon', 'silicon', 'ammonia'],
        energy: ['chemosynthesis', 'photosynthesis', 'radiation', 'thermal'],
        locomotion: ['swimming', 'crawling', 'floating', 'sessile'],
      };
  }
}
