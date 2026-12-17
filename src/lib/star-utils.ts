/**
 * Star color and HR diagram utilities
 */

// Temperature to star color (HR diagram color scale)
export function getStarColor(temperature: number | null): string {
  if (!temperature) return "#ffffff";
  if (temperature < 2000) return "#ff3300";
  if (temperature < 3000) return "#ff6633";
  if (temperature < 3500) return "#ff8855";
  if (temperature < 4000) return "#ffaa77";
  if (temperature < 5000) return "#ffcc99";
  if (temperature < 5500) return "#ffe5bb";
  if (temperature < 6000) return "#fff4e0";
  if (temperature < 7000) return "#ffffff";
  if (temperature < 8000) return "#e0e8ff";
  if (temperature < 10000) return "#b8ccff";
  if (temperature < 15000) return "#99bbff";
  if (temperature < 25000) return "#7799ff";
  return "#5577ff";
}

// Get CSS gradient for star visualization
export function getStarGradient(temperature: number | null): string {
  const baseColor = getStarColor(temperature);
  return `radial-gradient(circle at 35% 35%, #ffffff, ${baseColor} 60%, ${adjustBrightness(baseColor, -40)} 100%)`;
}

// Adjust hex color brightness
function adjustBrightness(hex: string, amount: number): string {
  const num = parseInt(hex.replace("#", ""), 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 0xff) + amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) + amount));
  const b = Math.max(0, Math.min(255, (num & 0xff) + amount));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

// Star size relative to display (clamped for visualization)
export function getStarDisplaySize(radius: number | null, baseSize: number = 120): number {
  if (!radius) return baseSize;
  // Sun = 1.0 → baseSize, cap at 3x baseSize
  return Math.max(40, Math.min(baseSize * 3, baseSize * Math.sqrt(radius)));
}

// Calculate luminosity from temperature and radius (in solar units)
export function calculateLuminosity(temperature: number | null, radius: number | null): number | null {
  if (!temperature || !radius) return null;
  return Math.pow(radius, 2) * Math.pow(temperature / 5778, 4);
}

// HR Diagram position helpers
// Returns normalized x,y for positioning on an HR diagram canvas
export function getHRPosition(
  temperature: number | null,
  luminosity: number | null,
  width: number,
  height: number
): { x: number; y: number } | null {
  if (!temperature || luminosity === null || luminosity === undefined) return null;

  // HR diagram: x = log10(temp), inverted (hot = left)
  // y = log10(luminosity), inverted (bright = top)
  const logTemp = Math.log10(temperature);
  const logLum = Math.log10(Math.max(0.0001, luminosity));

  // Temperature range: ~2500K to ~40000K → log: 3.4 to 4.6
  const xNorm = 1 - (logTemp - 3.4) / 1.2;
  // Luminosity range: 0.0001 to 100000 → log: -4 to 5
  const yNorm = 1 - (logLum + 4) / 9;

  const margin = 40;
  return {
    x: margin + xNorm * (width - 2 * margin),
    y: margin + yNorm * (height - 2 * margin),
  };
}

// Main sequence line points for HR diagram
export function getMainSequenceLine(width: number, height: number): { x: number; y: number }[] {
  // Main sequence: rough temp/luminosity pairs
  const msPoints: [number, number][] = [
    [40000, 100000],
    [25000, 10000],
    [10000, 100],
    [7500, 10],
    [6000, 1.5],
    [5778, 1.0], // Sun
    [5000, 0.5],
    [4000, 0.1],
    [3500, 0.03],
    [3000, 0.005],
    [2500, 0.001],
  ];

  return msPoints
    .map(([temp, lum]) => getHRPosition(temp, lum, width, height))
    .filter((p): p is { x: number; y: number } => p !== null);
}

// Spectral type description
export function getSpectralDescription(spectralType: string | null): string {
  if (!spectralType) return "Unknown spectral type";
  const firstChar = spectralType.charAt(0).toUpperCase();
  const descriptions: Record<string, string> = {
    O: "Rare, extremely hot and luminous blue star",
    B: "Hot, luminous blue-white star",
    A: "White or blue-white main sequence star",
    F: "Yellow-white star, slightly hotter than the Sun",
    G: "Yellow star similar to our Sun",
    K: "Orange star, cooler and smaller than the Sun",
    M: "Red dwarf, the most common type of star",
    L: "Cool brown dwarf",
    T: "Cool methane brown dwarf",
    Y: "Ultra-cool brown dwarf",
  };
  return descriptions[firstChar] || `Spectral type ${spectralType}`;
}

// Earth comparison strings
export function getStarEarthComparisons(star: {
  temperature: number | null;
  radius: number | null;
  mass: number | null;
  distance: number | null;
  age: number | null;
}): string[] {
  const comparisons: string[] = [];

  if (star.radius) {
    if (star.radius < 0.9) {
      comparisons.push(`${(star.radius * 100).toFixed(0)}% the size of our Sun`);
    } else if (star.radius < 1.1) {
      comparisons.push("Roughly the same size as our Sun");
    } else {
      comparisons.push(`${star.radius.toFixed(1)}x larger than our Sun`);
    }
  }

  if (star.temperature) {
    const sunTemp = 5778;
    if (star.temperature < sunTemp * 0.9) {
      comparisons.push(`${((sunTemp - star.temperature) / sunTemp * 100).toFixed(0)}% cooler than our Sun`);
    } else if (star.temperature > sunTemp * 1.1) {
      comparisons.push(`${((star.temperature - sunTemp) / sunTemp * 100).toFixed(0)}% hotter than our Sun`);
    } else {
      comparisons.push("Similar temperature to our Sun");
    }
  }

  if (star.distance) {
    const ly = star.distance * 3.26156;
    comparisons.push(`${ly.toFixed(1)} light-years away`);
  }

  if (star.age) {
    comparisons.push(`Age: ${star.age.toFixed(1)} billion years (our Sun: 4.6 billion years)`);
  }

  return comparisons;
}
