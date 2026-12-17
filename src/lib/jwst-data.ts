import jwstData from "@/../public/data/jwst-atmospheres.json";

export interface JwstMolecule {
  detected: boolean;
  confidence: "definitive" | "probable" | "tentative";
  note: string;
}

export interface JwstSpectrumPoint {
  wavelength: number;
  molecule: string;
  depth_ppm: number;
}

export interface JwstPlanet {
  id: string;
  name: string;
  hostname: string;
  jwst_instruments: string[];
  observation_date: string | null;
  key_finding: string;
  atmosphere_type: string;
  temperature_k: number;
  molecules: Record<string, JwstMolecule>;
  biosignature_relevant: boolean;
  life_potential_notes: string;
  papers: string[];
  spectrum_wavelength_range: number[];
  spectrum_summary: JwstSpectrumPoint[];
}

const planets: JwstPlanet[] = jwstData.planets as unknown as JwstPlanet[];

/** Get JWST atmosphere data for a planet by its slug id */
export function getJwstData(planetId: string): JwstPlanet | null {
  return planets.find((p) => p.id === planetId) ?? null;
}

/** Check if a planet has JWST data */
export function hasJwstData(planetId: string): boolean {
  return planets.some((p) => p.id === planetId);
}

/** Get all JWST planets */
export function getAllJwstPlanets(): JwstPlanet[] {
  return planets;
}

/** Human-readable molecule names */
export const MOLECULE_NAMES: Record<string, string> = {
  H2O: "Water",
  CO2: "Carbon Dioxide",
  CH4: "Methane",
  SO2: "Sulfur Dioxide",
  CO: "Carbon Monoxide",
  Na: "Sodium",
  K: "Potassium",
  DMS: "Dimethyl Sulfide",
  H2S: "Hydrogen Sulfide",
  SiO2: "Sand/Silicate",
  VO: "Vanadium Oxide",
  Fe: "Iron",
  Cr: "Chromium",
  TiO: "Titanium Oxide",
  N2: "Nitrogen",
  NH3: "Ammonia",
  O2: "Oxygen",
  O3: "Ozone",
};

/** Featured planets for dashboard highlights (order matters) */
export const FEATURED_JWST_IDS = ["k2-18-b", "lhs-1140-b", "wasp-39-b", "55-cnc-e"];
