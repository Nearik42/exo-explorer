/**
 * Beginner-friendly formatting utilities for planet and star stats.
 * No cryptic single-letter units — always relate to familiar references.
 */

const JUPITER_RADIUS_IN_EARTH = 11.209;
const JUPITER_MASS_IN_EARTH = 317.8;

// --- Temperature ---

/** Kelvin to Celsius */
export function kelvinToCelsius(k: number): number {
  return k - 273.15;
}

/** Format for cards (compact): just Celsius */
export function formatTempCard(k: number | null): string {
  if (k == null) return "Unknown";
  const c = kelvinToCelsius(k);
  return `${Math.round(c)}\u00B0C`;
}

/** Format for detail pages: Kelvin (Celsius) */
export function formatTempDetail(k: number | null): string {
  if (k == null) return "Unknown";
  const c = kelvinToCelsius(k);
  return `${k.toLocaleString("en-US")} Kelvin (${Math.round(c)}\u00B0C)`;
}

// --- Radius ---

/** Format for cards: "1.07\u00D7 Earth" or with Jupiter for gas giants */
export function formatRadiusCard(r: number | null): string {
  if (r == null) return "Unknown";
  if (r > 3) {
    const jupR = r / JUPITER_RADIUS_IN_EARTH;
    return `${r.toFixed(1)}\u00D7 Earth (${jupR.toFixed(1)}\u00D7 Jupiter)`;
  }
  return `${r.toFixed(2)}\u00D7 Earth`;
}

/** Format for detail pages */
export function formatRadiusDetail(r: number | null): string {
  if (r == null) return "Unknown";
  if (r > 3) {
    const jupR = r / JUPITER_RADIUS_IN_EARTH;
    return `${r.toFixed(3)}\u00D7 Earth radius (${jupR.toFixed(2)}\u00D7 Jupiter)`;
  }
  return `${r.toFixed(3)}\u00D7 Earth radius`;
}

// --- Mass ---

/** Format for cards */
export function formatMassCard(m: number | null): string {
  if (m == null) return "Unknown";
  if (m > 10) {
    const jupM = m / JUPITER_MASS_IN_EARTH;
    return `${m.toFixed(0)}\u00D7 Earth (${jupM.toFixed(1)}\u00D7 Jupiter)`;
  }
  return `${m.toFixed(1)}\u00D7 Earth`;
}

/** Format for detail pages */
export function formatMassDetail(m: number | null): string {
  if (m == null) return "Unknown";
  if (m > 10) {
    const jupM = m / JUPITER_MASS_IN_EARTH;
    return `${m.toFixed(3)}\u00D7 Earth mass (${jupM.toFixed(2)}\u00D7 Jupiter)`;
  }
  return `${m.toFixed(3)}\u00D7 Earth mass`;
}

// --- Orbital Period ---

/** Format period with context for extreme values */
export function formatPeriodCard(d: number | null): string {
  if (d == null) return "Unknown";
  if (d < 1) {
    return `${(d * 24).toFixed(1)} hours`;
  }
  if (d > 365) {
    const years = d / 365.25;
    return `${d.toFixed(0)} days (~${years.toFixed(1)} years)`;
  }
  return `${d.toFixed(1)} days`;
}

/** Format period for detail pages */
export function formatPeriodDetail(d: number | null): string {
  if (d == null) return "Unknown";
  if (d < 1) {
    return `${(d * 24).toFixed(1)} hours (ultra-short orbit!)`;
  }
  if (d > 365) {
    const years = d / 365.25;
    return `${d.toFixed(2)} days (~${years.toFixed(2)} years)`;
  }
  return `${d.toFixed(2)} days`;
}

// --- Distance ---

/** Parsecs to light-years */
export function parsecToLy(pc: number): number {
  return pc * 3.26156;
}

/** Format distance: always light-years */
export function formatDistanceDetail(pc: number | null): string {
  if (pc == null) return "Unknown";
  const ly = parsecToLy(pc);
  return `${ly.toFixed(1)} light-years`;
}

// --- Star stats ---

export function formatStarRadius(r: number | null): string {
  if (r == null) return "Unknown";
  return `${r.toFixed(3)}\u00D7 Sun`;
}

export function formatStarMass(m: number | null): string {
  if (m == null) return "Unknown";
  return `${m.toFixed(3)}\u00D7 Sun`;
}

export function formatStarTemp(k: number | null): string {
  if (k == null) return "Unknown";
  const c = kelvinToCelsius(k);
  return `${k.toLocaleString("en-US")} Kelvin (${Math.round(c).toLocaleString("en-US")}\u00B0C)`;
}

export function formatLuminosity(l: number | null): string {
  if (l == null) return "Unknown";
  return `${l.toFixed(4)}\u00D7 Sun`;
}

/** Mini summary for PlanetCard subtitle */
export function formatMiniPeriod(d: number | null): string {
  if (d == null) return "";
  if (d < 1) return `${(d * 24).toFixed(1)} hours`;
  if (d > 365) return `~${(d / 365.25).toFixed(1)} years`;
  return `${d.toFixed(1)} days`;
}
