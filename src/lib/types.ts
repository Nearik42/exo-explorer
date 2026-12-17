export type PlanetType =
  | "hot-jupiter"
  | "gas-giant"
  | "neptune-like"
  | "super-earth"
  | "earth-like"
  | "sub-earth";

export interface Planet {
  id: string;
  name: string;
  hostname: string;
  radius: number | null;
  mass: number | null;
  period: number | null;
  temperature: number | null;
  distance: number | null;
  discoveryYear: number;
  discoveryMethod: string;
  discFacility: string | null;
  discTelescope: string | null;
  starType: string | null;
  semiMajorAxis: number | null;
  starTemp: number | null;
  starRadius: number | null;
  starMass: number | null;
  type: PlanetType;
  habScore: number | null;
  esi: number | null;
  researchScore: number | null;
  ra: number | null;
  dec: number | null;
}

export interface NasaRawPlanet {
  pl_name: string;
  hostname: string;
  pl_rade: number | null;
  pl_bmasse: number | null;
  pl_orbper: number | null;
  pl_eqt: number | null;
  sy_dist: number | null;
  disc_year: number;
  discoverymethod: string;
  disc_facility: string | null;
  disc_telescope: string | null;
  st_spectype: string | null;
  pl_orbsmax: number | null;
  st_teff: number | null;
  st_rad: number | null;
  st_mass: number | null;
  ra?: number;
  dec?: number;
}

export interface StarData {
  hostname: string;
  ra: number | null;
  dec: number | null;
  distance: number | null;
  temperature: number | null;
  radius: number | null;
  mass: number | null;
  spectralType: string | null;
  age: number | null;
  luminosity: number | null;
  metallicity: number | null;
  logg: number | null;
  rotationPeriod: number | null;
  numStars: number | null;
  numPlanets: number | null;
}

export interface GaiaData {
  source_id: string;
  parallax: number | null;
  phot_g_mean_mag: number | null;
  bp_rp: number | null;
  teff_gspphot: number | null;
  logg_gspphot: number | null;
  mh_gspphot: number | null;
  distance_gspphot: number | null;
  radial_velocity: number | null;
}
