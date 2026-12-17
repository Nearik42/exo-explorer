/**
 * Discovery Mode — TOI candidate data loading & querying.
 * Loads unconfirmed planet candidates from NASA TESS.
 */

export interface TOICandidate {
  toi: string;
  tid: number;
  ra: number;
  dec: number;
  st_tmag: number | null;
  st_teff: number | null;
  st_rad: number | null;
  st_dist: number | null;
  pl_rade: number | null;
  pl_orbper: number | null;
  pl_eqt: number | null;
  pl_trandep: number | null;
  pl_trandurh: number | null;
  pl_insol: number | null;
  tfopwg_disp: string;
  toi_created: string;
  sectors: string | null;
}

export interface TOILightCurve {
  toi: string;
  tid: number;
  period_days: number;
  transit_depth_pct: number;
  sectors?: number;
  binned: { phase: number[]; flux: number[] };
  preview: { phase: number[]; flux: number[] };
  raw?: { time: number[]; flux: number[] };
  observation_start_btjd?: number;
  observation_end_btjd?: number;
  total_days_observed?: number;
}

export type SortOption =
  | "earth-like"
  | "deepest-transit"
  | "shortest-period"
  | "brightest-star"
  | "not-assessed";

let candidatesCache: TOICandidate[] | null = null;
let cachedTOISet: Set<string> | null = null;

/** Load all TOI candidates (cached after first load) */
export async function loadTOICandidates(): Promise<TOICandidate[]> {
  if (candidatesCache) return candidatesCache;
  const res = await fetch("/data/toi-candidates.json");
  if (!res.ok) throw new Error("Failed to load TOI candidates");
  candidatesCache = await res.json();
  return candidatesCache!;
}

/** Check which TOIs have pre-cached lightcurves */
export async function loadCachedTOIs(): Promise<Set<string>> {
  if (cachedTOISet) return cachedTOISet;
  // We'll check for known cached files by trying to fetch the directory listing
  // Since we can't list a directory from client, we check against candidates
  const known = [
    "1746.02", "1895.01", "2009.01", "2080.01", "2142.01",
    "2291.01", "2294.01", "2296.01", "233.02", "4324.01",
    "4328.01", "4353.01", "4358.01", "4361.01", "4503.01",
    "4572.01", "4590.01", "4632.01", "4642.01", "4643.02",
    "5033.01", "5519.01", "5527.01", "5721.01", "6067.01",
    "6075.01", "6599.01", "6690.01", "6690.02", "6716.01",
    "687.01", "6957.01", "7049.01", "727.01", "7390.01",
    "789.02", "876.01",
  ];
  cachedTOISet = new Set(known);
  return cachedTOISet;
}

/** Load a specific TOI lightcurve from cache */
export async function loadTOILightCurve(toi: string): Promise<TOILightCurve | null> {
  try {
    const res = await fetch(`/data/discovery-cache/toi-${toi}.json`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

/** Temperature in Kelvin to habitable zone category */
export function getTemperatureZone(eqtK: number | null): "cold" | "habitable" | "hot" | "unknown" {
  if (eqtK == null) return "unknown";
  if (eqtK < 200) return "cold";
  if (eqtK <= 320) return "habitable";
  return "hot";
}

/** Temperature zone color for UI */
export function getTemperatureColor(eqtK: number | null): string {
  const zone = getTemperatureZone(eqtK);
  switch (zone) {
    case "cold": return "#60a5fa"; // blue
    case "habitable": return "#22c55e"; // green
    case "hot": return "#ef4444"; // red
    default: return "#94a3b8"; // gray
  }
}

/** Classify planet size from radius in Earth radii */
export function classifySize(radiusEarth: number | null): string {
  if (radiusEarth == null) return "Unknown size";
  if (radiusEarth < 1) return "Sub-Earth";
  if (radiusEarth < 1.6) return "Earth-sized";
  if (radiusEarth < 2.5) return "Super-Earth";
  if (radiusEarth < 6) return "Neptune-sized";
  if (radiusEarth < 15) return "Jupiter-sized";
  return "Super-Jupiter";
}

/** Earth Similarity score (simplified, 0-100) based on temp & radius */
export function toiEarthSimilarity(c: TOICandidate): number {
  let score = 0;
  // Temperature factor (Earth ~255K equilibrium)
  if (c.pl_eqt != null) {
    const tempDiff = Math.abs(c.pl_eqt - 255);
    score += Math.max(0, 50 - tempDiff * 0.25);
  }
  // Radius factor (Earth = 1)
  if (c.pl_rade != null) {
    const radDiff = Math.abs(c.pl_rade - 1);
    score += Math.max(0, 50 - radDiff * 15);
  }
  return Math.round(Math.max(0, Math.min(100, score)));
}

/** Sort candidates by a given option */
export function sortCandidates(
  candidates: TOICandidate[],
  sort: SortOption,
  assessedTOIs: Set<string>
): TOICandidate[] {
  const sorted = [...candidates];
  switch (sort) {
    case "earth-like":
      return sorted.sort((a, b) => toiEarthSimilarity(b) - toiEarthSimilarity(a));
    case "deepest-transit":
      return sorted.sort((a, b) => (b.pl_trandep ?? 0) - (a.pl_trandep ?? 0));
    case "shortest-period":
      return sorted.sort(
        (a, b) => (a.pl_orbper ?? 99999) - (b.pl_orbper ?? 99999)
      );
    case "brightest-star":
      return sorted.sort(
        (a, b) => (a.st_tmag ?? 99) - (b.st_tmag ?? 99)
      );
    case "not-assessed":
      return sorted.sort((a, b) => {
        const aAssessed = assessedTOIs.has(a.toi) ? 1 : 0;
        const bAssessed = assessedTOIs.has(b.toi) ? 1 : 0;
        return aAssessed - bAssessed;
      });
    default:
      return sorted;
  }
}

/** Filter candidates by temperature and radius ranges */
export function filterCandidates(
  candidates: TOICandidate[],
  tempRange: [number, number],
  radiusRange: [number, number]
): TOICandidate[] {
  return candidates.filter((c) => {
    if (c.pl_eqt != null) {
      const tempC = c.pl_eqt - 273.15;
      if (tempC < tempRange[0] || tempC > tempRange[1]) return false;
    }
    if (c.pl_rade != null) {
      if (c.pl_rade < radiusRange[0] || c.pl_rade > radiusRange[1]) return false;
    }
    return true;
  });
}
