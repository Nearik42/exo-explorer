import { NasaRawPlanet, Planet, StarData } from "./types";
import { classifyPlanet } from "./planet-types";
import { calculateHabScore, calculateESI } from "./hab-score";
import { calculateResearchScore } from "./research-score";
import { getCached, setCache } from "./cache";
import { readFileSync, writeFileSync, existsSync } from "fs";
import { join } from "path";

const NASA_TAP_BASE =
  "https://exoplanetarchive.ipac.caltech.edu/TAP/sync";

const QUERY = `SELECT pl_name,hostname,pl_rade,pl_bmasse,pl_orbper,pl_eqt,sy_dist,disc_year,discoverymethod,disc_facility,disc_telescope,st_spectype,pl_orbsmax,st_teff,st_rad,st_mass,ra,dec FROM pscomppars`;

const CACHE_KEY = "nasa-planets";
const CACHE_FILE = join(process.cwd(), "public", "data", "planets-cache.json");

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function transformPlanet(raw: NasaRawPlanet): Planet {
  const type = classifyPlanet(raw.pl_rade, raw.pl_eqt);
  const planet: Planet = {
    id: slugify(raw.pl_name),
    name: raw.pl_name,
    hostname: raw.hostname || raw.pl_name.replace(/\s+[a-z]$/i, ""),
    radius: raw.pl_rade,
    mass: raw.pl_bmasse,
    period: raw.pl_orbper,
    temperature: raw.pl_eqt,
    distance: raw.sy_dist,
    discoveryYear: raw.disc_year,
    discoveryMethod: raw.discoverymethod,
    discFacility: raw.disc_facility,
    discTelescope: raw.disc_telescope,
    starType: raw.st_spectype,
    semiMajorAxis: raw.pl_orbsmax,
    starTemp: raw.st_teff,
    starRadius: raw.st_rad,
    starMass: raw.st_mass,
    type,
    habScore: null,
    esi: null,
    researchScore: null,
    ra: raw.ra ?? null,
    dec: raw.dec ?? null,
  };
  planet.habScore = calculateHabScore(planet);
  planet.esi = calculateESI(planet);
  planet.researchScore = calculateResearchScore(planet);
  return planet;
}

function readFromJsonFile(): Planet[] | null {
  try {
    if (existsSync(CACHE_FILE)) {
      const data = readFileSync(CACHE_FILE, "utf-8");
      const planets = JSON.parse(data) as Planet[];
      if (Array.isArray(planets) && planets.length > 0) {
        return planets;
      }
    }
  } catch {
    // File read failed, fall through
  }
  return null;
}

function writeToJsonFile(planets: Planet[]): void {
  try {
    writeFileSync(CACHE_FILE, JSON.stringify(planets));
  } catch (err) {
    console.error("Failed to write cache file:", err);
  }
}

async function fetchFromNasa(): Promise<Planet[]> {
  const url = `${NASA_TAP_BASE}?query=${encodeURIComponent(QUERY)}&format=json`;
  const response = await fetch(url, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(30_000) });

  if (!response.ok) {
    throw new Error(`NASA API error: ${response.status}`);
  }

  const raw: NasaRawPlanet[] = await response.json();
  return raw.map(transformPlanet);
}

export async function fetchAllPlanets(): Promise<Planet[]> {
  // 1. Check in-memory cache
  const cached = getCached<Planet[]>(CACHE_KEY);
  if (cached) return cached;

  // 2. Check JSON file cache
  const fromFile = readFromJsonFile();
  if (fromFile) {
    setCache(CACHE_KEY, fromFile);
    return fromFile;
  }

  // 3. Fetch from NASA (last resort)
  const planets = await fetchFromNasa();
  setCache(CACHE_KEY, planets);
  writeToJsonFile(planets);
  return planets;
}

export async function refreshPlanets(): Promise<Planet[]> {
  const planets = await fetchFromNasa();
  setCache(CACHE_KEY, planets);
  writeToJsonFile(planets);
  return planets;
}

export async function fetchPlanetById(id: string): Promise<Planet | null> {
  const planets = await fetchAllPlanets();
  return planets.find((p) => p.id === id) || null;
}

export async function fetchStarData(hostname: string): Promise<StarData | null> {
  const cacheKey = `star-${hostname}`;
  const cached = getCached<StarData>(cacheKey);
  if (cached) return cached;

  const query = `SELECT hostname,ra,dec,sy_dist,st_teff,st_rad,st_mass,st_spectype,st_age,st_lum,st_met,st_logg,st_rotp,sy_snum,sy_pnum FROM ps WHERE hostname='${hostname.replace(/'/g, "''")}' AND default_flag=1 LIMIT 1`;
  const url = `${NASA_TAP_BASE}?query=${encodeURIComponent(query)}&format=json`;

  try {
    const response = await fetch(url, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(30_000) });
    if (!response.ok) return null;
    const rows = await response.json();
    if (!Array.isArray(rows) || rows.length === 0) return null;

    const raw = rows[0];
    const star: StarData = {
      hostname: raw.hostname,
      ra: raw.ra,
      dec: raw.dec,
      distance: raw.sy_dist,
      temperature: raw.st_teff,
      radius: raw.st_rad,
      mass: raw.st_mass,
      spectralType: raw.st_spectype,
      age: raw.st_age,
      luminosity: raw.st_lum,
      metallicity: raw.st_met,
      logg: raw.st_logg,
      rotationPeriod: raw.st_rotp,
      numStars: raw.sy_snum,
      numPlanets: raw.sy_pnum,
    };
    setCache(cacheKey, star);
    return star;
  } catch {
    return null;
  }
}

export async function fetchPlanetsByHost(hostname: string): Promise<Planet[]> {
  const planets = await fetchAllPlanets();
  return planets.filter((p) => p.hostname === hostname);
}
