// Maps exoplanet names (lowercase, from NASA DB) → ExoLife world IDs
// Used to detect if a planet detail page has a curated ExoLife world

export const EXOLIFE_PLANET_MAP: Record<string, string> = {
  // Exoplanets — NASA names → ExoLife world IDs
  'trappist-1 e': 'trappist-1e',
  'proxima centauri b': 'proxima-b',
  'proxima cen b': 'proxima-b',
  'kepler-442 b': 'kepler-442b',
  'k2-18 b': 'k2-18b',
  // Solar system bodies (in case they appear in the DB)
  'europa': 'europa',
  'enceladus': 'enceladus',
  'titan': 'titan',
  'mars': 'mars',
  'ganymede': 'ganymede',
};

// All featured ExoLife world IDs
export const FEATURED_WORLDS = [
  'europa', 'enceladus', 'titan', 'mars', 'trappist-1e',
  'proxima-b', 'kepler-442b', 'k2-18b', 'ganymede',
] as const;

// Human-readable names for featured worlds
export const FEATURED_WORLD_NAMES: Record<string, string> = {
  'europa': 'Europa',
  'enceladus': 'Enceladus',
  'titan': 'Titan',
  'mars': 'Mars',
  'trappist-1e': 'TRAPPIST-1e',
  'proxima-b': 'Proxima Centauri b',
  'kepler-442b': 'Kepler-442b',
  'k2-18b': 'K2-18b',
  'ganymede': 'Ganymede',
};

/**
 * Given a planet name from the NASA database, returns the ExoLife world ID if it exists.
 */
export function getExoLifeWorldId(planetName: string): string | null {
  const lower = planetName.toLowerCase().trim();
  return EXOLIFE_PLANET_MAP[lower] ?? null;
}
