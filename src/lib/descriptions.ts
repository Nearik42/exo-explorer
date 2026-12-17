import { Planet, PlanetType } from "./types";
import { PLANET_TYPE_LABELS } from "./planet-types";
import { formatTempCard, formatMiniPeriod } from "./format-utils";

// --- Planet Type natural language descriptions ---

const TYPE_DESCRIPTIONS: Record<PlanetType, string> = {
  "hot-jupiter":
    "a hot Jupiter — a massive gas giant orbiting perilously close to its host star",
  "gas-giant": "a gas giant — a massive world dominated by hydrogen and helium",
  "neptune-like":
    "a Neptune-like world — an ice giant with a thick atmosphere of hydrogen, helium, and heavier elements",
  "super-earth":
    "a super-Earth — a rocky world larger than Earth but smaller than Neptune",
  "earth-like":
    "an Earth-sized world — similar in size to our home planet",
  "sub-earth":
    "a sub-Earth — a small rocky world even smaller than our planet",
};

// --- Star type explanations ---

export const STAR_TYPE_DESCRIPTIONS: Record<string, string> = {
  O: "Blue supergiant — extremely hot and luminous, rare",
  B: "Blue-white giant — very hot, massive star",
  A: "White star — hotter than our Sun",
  F: "Yellow-white star — slightly hotter and larger than our Sun",
  G: "Yellow dwarf — same type as our Sun",
  K: "Orange dwarf — cooler and smaller than our Sun, very stable",
  M: "Red dwarf — the smallest and most common type of star, very long-lived",
};

export function getStarTypeDescription(starType: string | null): string | null {
  if (!starType) return null;
  const key = starType.charAt(0).toUpperCase();
  return STAR_TYPE_DESCRIPTIONS[key] || null;
}

// --- Discovery method explanations ---

export const METHOD_DESCRIPTIONS: Record<string, string> = {
  Transit:
    "Detected by measuring the slight dimming of starlight as the planet passes in front of its star.",
  "Radial Velocity":
    "Detected by measuring the wobble in the star's motion caused by the planet's gravitational pull.",
  "Direct Imaging":
    "Directly photographed by blocking out the star's light, revealing the planet beside it.",
  Imaging:
    "Directly photographed by blocking out the star's light, revealing the planet beside it.",
  Microlensing:
    "Detected when the planet's gravity bends light from a distant background star, acting as a cosmic lens.",
  "Transit Timing Variations":
    "Inferred from irregularities in the timing of another planet's transits, caused by gravitational interaction.",
  Astrometry:
    "Detected by precisely measuring shifts in the star's position on the sky caused by the orbiting planet.",
  "Pulsar Timing":
    "Detected by measuring tiny changes in the timing of radio pulses from a rapidly spinning neutron star.",
  "Eclipse Timing Variations":
    "Inferred from variations in the timing of eclipses in a binary star system.",
  "Orbital Brightness Modulation":
    "Detected by measuring periodic brightness changes as the planet orbits, caused by reflected light or tidal distortion.",
  "Disk Kinematics":
    "Inferred from characteristic patterns in the motion of gas and dust in a protoplanetary disk.",
};

// --- Field glossary ---

export const FIELD_GLOSSARY: Record<
  string,
  { label: string; description: string; unit?: string }
> = {
  radius: {
    label: "Planet Radius",
    description: "Size relative to Earth (1.0 = Earth-sized)",
    unit: "R\u2295",
  },
  mass: {
    label: "Planet Mass",
    description: "Weight relative to Earth (1.0 = Earth mass)",
    unit: "M\u2295",
  },
  temperature: {
    label: "Equilibrium Temperature",
    description:
      "Theoretical surface temperature based on stellar radiation, assuming no atmosphere",
    unit: "K",
  },
  period: {
    label: "Orbital Period",
    description: "Time to complete one orbit around the host star",
    unit: "days",
  },
  distance: {
    label: "Distance from Earth",
    description:
      "Distance to the star system in parsecs (1 pc \u2248 3.26 light-years)",
    unit: "pc",
  },
  semiMajorAxis: {
    label: "Semi-major Axis",
    description:
      "Average orbital distance from the host star (1 AU = Earth-Sun distance)",
    unit: "AU",
  },
  discoveryMethod: {
    label: "Discovery Method",
    description: "How the planet was detected",
  },
  starType: {
    label: "Stellar Classification",
    description:
      "Spectral type of the host star — indicates temperature, size, and color",
  },
  starTemp: {
    label: "Star Temperature",
    description: "Effective surface temperature of the host star",
    unit: "K",
  },
  habScore: {
    label: "Habitability Score",
    description:
      "Custom score (0-100) based on temperature, size, mass, and orbital position relative to the habitable zone",
  },
};

// --- Helpers ---

function kelvinToCelsius(k: number): number {
  return Math.round(k - 273.15);
}

function formatTemp(k: number): string {
  return `${kelvinToCelsius(k).toLocaleString("en-US")}°C (${k.toLocaleString("en-US")} K)`;
}

function isHabitable(planet: Planet): boolean {
  return planet.habScore !== null && planet.habScore >= 50;
}

// --- Planet Summary Generator ---

export function generatePlanetSummary(planet: Planet): string {
  const typeDesc = TYPE_DESCRIPTIONS[planet.type];
  const label = PLANET_TYPE_LABELS[planet.type];

  // Sentence 1: Name + type + orbital info
  let s1 = `${planet.name} is ${typeDesc}`;
  if (planet.period !== null) {
    if (planet.period < 1) {
      s1 += ` with a year lasting just ${(planet.period * 24).toFixed(1)} hours`;
    } else if (planet.period < 2) {
      s1 += ` with a year lasting just ${planet.period.toFixed(2)} days`;
    } else {
      s1 += ` orbiting its host star every ${planet.period.toFixed(1)} days`;
    }
  }
  s1 += ".";

  // Sentence 2: Temperature + habitability
  let s2 = "";
  if (planet.temperature !== null) {
    if (isHabitable(planet)) {
      s2 = `With an equilibrium temperature of ${formatTemp(planet.temperature)}, it sits within the habitable zone where liquid water could potentially exist.`;
    } else if (planet.temperature > 2000) {
      s2 = `Surface temperatures reach approximately ${formatTemp(planet.temperature)}, hot enough to vaporize most metals.`;
    } else if (planet.temperature > 1000) {
      s2 = `With temperatures around ${formatTemp(planet.temperature)}, this world is far too hot for liquid water.`;
    } else if (planet.temperature < 100) {
      s2 = `At just ${formatTemp(planet.temperature)}, this is a frigid world far colder than anything in our solar system.`;
    } else {
      s2 = `Its equilibrium temperature of ${formatTemp(planet.temperature)} places it outside the habitable zone.`;
    }
  }

  // Sentence 3: Size/mass context or interesting note
  let s3 = "";
  if (planet.radius !== null) {
    if (planet.type === "earth-like" || planet.type === "super-earth") {
      if (planet.radius >= 0.8 && planet.radius <= 1.5) {
        s3 = `At ${planet.radius.toFixed(2)} Earth radii, its size suggests a rocky composition${isHabitable(planet) ? " with the potential for a substantial atmosphere" : ""}.`;
      } else {
        s3 = `At ${planet.radius.toFixed(1)} Earth radii, it is ${planet.radius > 1 ? `${planet.radius.toFixed(1)}x larger than` : `${(planet.radius * 100).toFixed(0)}% the size of`} Earth.`;
      }
    } else if (
      planet.type === "hot-jupiter" ||
      planet.type === "gas-giant"
    ) {
      const jupiterRadii = planet.radius / 11.2;
      if (jupiterRadii > 0.5) {
        s3 = `With a radius of ${jupiterRadii.toFixed(2)} Jupiter radii (${planet.radius.toFixed(1)} Earth radii), it is a truly massive world.`;
      }
    } else if (planet.type === "sub-earth") {
      s3 = `At only ${planet.radius.toFixed(2)} Earth radii, this diminutive world is smaller than our planet.`;
    }
  }

  return [s1, s2, s3].filter(Boolean).join(" ");
}

// --- Fun Facts Generator ---

export function generateFunFacts(planet: Planet): string[] {
  const facts: string[] = [];

  // Temperature extremes
  if (planet.temperature !== null) {
    if (planet.temperature > 3000) {
      facts.push(
        `At ${kelvinToCelsius(planet.temperature).toLocaleString("en-US")}°C (${planet.temperature.toLocaleString("en-US")} K), this planet is hotter than the surface of some stars.`
      );
    } else if (planet.temperature > 2000) {
      facts.push(
        `At ${kelvinToCelsius(planet.temperature).toLocaleString("en-US")}°C (${planet.temperature.toLocaleString("en-US")} K), temperatures here could vaporize iron.`
      );
    } else if (planet.temperature > 1500) {
      facts.push(
        `Hot enough to melt steel — surface temperatures reach ${kelvinToCelsius(planet.temperature).toLocaleString("en-US")}°C.`
      );
    } else if (planet.temperature < 50) {
      facts.push(
        `Colder than Pluto — temperatures drop to just ${planet.temperature} K (${kelvinToCelsius(planet.temperature)}\u00B0C).`
      );
    }
  }

  // Orbital period extremes
  if (planet.period !== null) {
    if (planet.period < 1) {
      facts.push(
        `A year here lasts only ${(planet.period * 24).toFixed(1)} hours — you'd celebrate hundreds of birthdays per Earth year.`
      );
    } else if (planet.period < 3) {
      facts.push(
        `A year on this world lasts just ${planet.period.toFixed(1)} Earth days.`
      );
    } else if (planet.period > 10000) {
      facts.push(
        `One orbit takes ${(planet.period / 365.25).toFixed(1)} Earth years — longer than a human lifetime.`
      );
    } else if (planet.period > 1000) {
      facts.push(
        `A single year here lasts ${(planet.period / 365.25).toFixed(1)} Earth years.`
      );
    }
  }

  // Size comparisons
  if (planet.radius !== null) {
    if (planet.radius > 15) {
      const volumeRatio = Math.round(Math.pow(planet.radius, 3));
      facts.push(
        `So large you could fit roughly ${volumeRatio.toLocaleString("en-US")} Earths inside.`
      );
    } else if (planet.radius > 10) {
      const volumeRatio = Math.round(Math.pow(planet.radius, 3));
      facts.push(
        `About ${volumeRatio.toLocaleString("en-US")} Earths could fit inside this giant.`
      );
    }
  }

  // Distance / light travel time
  if (planet.distance !== null) {
    const lightYears = planet.distance * 3.26156;
    if (lightYears < 50) {
      facts.push(
        `Relatively nearby at ${lightYears.toFixed(1)} light-years — light from this world takes ${lightYears.toFixed(1)} years to reach us.`
      );
    } else if (lightYears > 5000) {
      facts.push(
        `Light from this world takes ${Math.round(lightYears).toLocaleString("en-US")} years to reach us.`
      );
    }
  }

  // Orbital speed (if we have period and semi-major axis)
  if (planet.period !== null && planet.semiMajorAxis !== null && planet.period > 0) {
    const orbitCircumKm = 2 * Math.PI * planet.semiMajorAxis * 1.496e8; // AU to km
    const periodSeconds = planet.period * 86400;
    const speedKms = orbitCircumKm / periodSeconds;
    if (speedKms > 200) {
      facts.push(
        `Orbits its star at ${Math.round(speedKms).toLocaleString("en-US")} km/s — ${Math.round(speedKms / 30)}x faster than Earth.`
      );
    }
  }

  return facts.slice(0, 3);
}

// --- Mini summary for cards ---

export function generateMiniSummary(planet: Planet): string {
  const parts: string[] = [PLANET_TYPE_LABELS[planet.type]];

  if (planet.period !== null) {
    const periodStr = formatMiniPeriod(planet.period);
    if (periodStr) parts.push(`Orbit: ${periodStr}`);
  }

  if (planet.temperature !== null) {
    parts.push(formatTempCard(planet.temperature));
  }

  return parts.join(" \u00B7 ");
}
