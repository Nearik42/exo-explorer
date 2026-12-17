// Phase C: JWST Atmosphere → Biochemistry Filter
// Generates constraints for ExoLife alien designer based on real JWST atmospheric data

export interface AtmosphereConstraints {
  allowedBiochemistry: string[];
  allowedEnergy: string[];
  blockedLocomotion: string[];
  explanation: string;
}

interface JwstMolecule {
  detected: boolean;
  confidence: string;
  note: string;
}

interface JwstPlanet {
  id: string;
  name: string;
  temperature_k: number;
  molecules: Record<string, JwstMolecule>;
  biosignature_relevant: boolean;
}

interface JwstData {
  planets: JwstPlanet[];
}

let jwstCache: JwstData | null = null;

/**
 * Load JWST atmosphere data (client-side fetch or server import).
 */
export async function loadJwstData(): Promise<JwstData> {
  if (jwstCache) return jwstCache;
  const res = await fetch('/data/jwst-atmospheres.json');
  jwstCache = await res.json();
  return jwstCache!;
}

/**
 * Find JWST data for a planet by name (fuzzy match).
 */
export function findJwstPlanet(planets: JwstPlanet[], planetName: string): JwstPlanet | null {
  const lower = planetName.toLowerCase().replace(/\s+/g, ' ').trim();
  return planets.find(p => {
    const pLower = p.name.toLowerCase().replace(/\s+/g, ' ').trim();
    return pLower === lower || p.id === lower.replace(/\s+/g, '-');
  }) ?? null;
}

/**
 * Detect which molecules are present in the atmosphere.
 */
function detectedMolecules(molecules: Record<string, JwstMolecule>): Set<string> {
  const detected = new Set<string>();
  for (const [mol, data] of Object.entries(molecules)) {
    if (data.detected) detected.add(mol.toUpperCase());
  }
  return detected;
}

/**
 * Generate atmosphere constraints from JWST data for a planet.
 * Returns null if no JWST data is available.
 */
export function getAtmosphereConstraints(
  jwstPlanets: JwstPlanet[],
  planetName: string,
  temperatureK?: number | null
): AtmosphereConstraints | null {
  const planet = findJwstPlanet(jwstPlanets, planetName);
  if (!planet) return null;

  const molecules = detectedMolecules(planet.molecules);
  const temp = temperatureK ?? planet.temperature_k;

  const allowedBiochemistry: Set<string> = new Set();
  const allowedEnergy: Set<string> = new Set();
  const blockedLocomotion: Set<string> = new Set();
  const reasons: string[] = [];

  // If essentially no molecules detected (bare rock), very constrained
  if (molecules.size === 0) {
    allowedBiochemistry.add('carbon');
    allowedEnergy.add('chemosynthesis');
    allowedEnergy.add('radiation');
    blockedLocomotion.add('floating');
    blockedLocomotion.add('flying');
    reasons.push('No atmosphere detected — only subsurface life possible.');
    return {
      allowedBiochemistry: Array.from(allowedBiochemistry),
      allowedEnergy: Array.from(allowedEnergy),
      blockedLocomotion: Array.from(blockedLocomotion),
      explanation: reasons.join(' '),
    };
  }

  // H2O detected → carbon biochemistry favored, swimming available
  if (molecules.has('H2O')) {
    allowedBiochemistry.add('carbon');
    reasons.push('Water vapor detected — carbon-based biochemistry favored.');
  }

  // DMS detected (K2-18 b biosignature) → carbon + photosynthesis
  if (molecules.has('DMS')) {
    allowedBiochemistry.add('carbon');
    allowedEnergy.add('photosynthesis');
    reasons.push('DMS (biosignature!) detected — photosynthesis strongly favored.');
  }

  // CH4 + CO2 without O2 → chemosynthesis, not photosynthesis
  if (molecules.has('CH4') && molecules.has('CO2') && !molecules.has('O2')) {
    allowedEnergy.add('chemosynthesis');
    if (!molecules.has('DMS')) {
      reasons.push('Methane + CO₂ without oxygen suggests chemosynthetic metabolism.');
    }
  }

  // SO2 or H2S → chemosynthesis strongly favored
  if (molecules.has('SO2') || molecules.has('H2S')) {
    allowedEnergy.add('chemosynthesis');
    reasons.push('Sulfur compounds detected — chemosynthesis strongly favored.');
  }

  // Extreme temperature (>1000K) → silicon biochemistry, radiation energy
  if (temp > 1000) {
    allowedBiochemistry.add('silicon');
    allowedEnergy.add('radiation');
    reasons.push('Extreme temperatures favor exotic silicon biochemistry and radiation harvesting.');
  }

  // N2 atmosphere → Earth-like, carbon favored
  if (molecules.has('N2')) {
    allowedBiochemistry.add('carbon');
    allowedEnergy.add('photosynthesis');
    allowedEnergy.add('chemosynthesis');
    reasons.push('Nitrogen atmosphere detected — Earth-like conditions possible.');
  }

  // If nothing specific matched, open up defaults
  if (allowedBiochemistry.size === 0) {
    allowedBiochemistry.add('carbon');
    allowedBiochemistry.add('silicon');
  }
  if (allowedEnergy.size === 0) {
    allowedEnergy.add('chemosynthesis');
    allowedEnergy.add('radiation');
    allowedEnergy.add('thermal');
  }

  // Detected molecule list for display
  const detectedList = Array.from(molecules).join(', ');
  const prefix = `Based on JWST data: ${detectedList} detected.`;

  return {
    allowedBiochemistry: Array.from(allowedBiochemistry),
    allowedEnergy: Array.from(allowedEnergy),
    blockedLocomotion: Array.from(blockedLocomotion),
    explanation: `${prefix} ${reasons.join(' ')}`,
  };
}

/**
 * Get a human-readable list of detected molecules for display.
 */
export function getDetectedMoleculeList(jwstPlanets: JwstPlanet[], planetName: string): string[] {
  const planet = findJwstPlanet(jwstPlanets, planetName);
  if (!planet) return [];
  return Object.entries(planet.molecules)
    .filter(([, data]) => data.detected)
    .map(([mol]) => mol);
}
