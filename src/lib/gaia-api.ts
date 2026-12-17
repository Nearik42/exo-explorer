import { GaiaData } from "./types";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { join } from "path";
import { getCached, setCache } from "./cache";

const GAIA_TAP_URL = "https://gea.esac.esa.int/tap-server/tap/sync";
const CACHE_DIR = join(process.cwd(), "public", "data", "gaia-cache");

function ensureCacheDir() {
  if (!existsSync(CACHE_DIR)) {
    mkdirSync(CACHE_DIR, { recursive: true });
  }
}

function getCacheFilePath(hostname: string): string {
  const safe = hostname.replace(/[^a-zA-Z0-9_-]/g, "_").toLowerCase();
  return join(CACHE_DIR, `${safe}.json`);
}

function readFileCache(hostname: string): GaiaData | null {
  try {
    const path = getCacheFilePath(hostname);
    if (existsSync(path)) {
      const data = readFileSync(path, "utf-8");
      const parsed = JSON.parse(data);
      // Cache entries older than 30 days are stale
      if (parsed._timestamp && Date.now() - parsed._timestamp > 30 * 24 * 60 * 60 * 1000) {
        return null;
      }
      return parsed.data as GaiaData;
    }
  } catch {
    // Fall through
  }
  return null;
}

function writeFileCache(hostname: string, data: GaiaData | null): void {
  try {
    ensureCacheDir();
    const path = getCacheFilePath(hostname);
    writeFileSync(path, JSON.stringify({ data, _timestamp: Date.now() }));
  } catch {
    // Silently fail
  }
}

export async function fetchGaiaData(
  hostname: string,
  ra: number | null,
  dec: number | null
): Promise<GaiaData | null> {
  if (!ra || !dec) return null;

  const cacheKey = `gaia-${hostname}`;

  // 1. In-memory cache
  const memCached = getCached<GaiaData | null>(cacheKey);
  if (memCached !== undefined) return memCached;

  // 2. File cache
  const fileCached = readFileCache(hostname);
  if (fileCached) {
    setCache(cacheKey, fileCached);
    return fileCached;
  }

  // 3. Query Gaia DR3
  const query = `SELECT TOP 1 source_id,parallax,phot_g_mean_mag,bp_rp,teff_gspphot,logg_gspphot,mh_gspphot,distance_gspphot,radial_velocity FROM gaiadr3.gaia_source WHERE 1=CONTAINS(POINT('ICRS',ra,dec),CIRCLE('ICRS',${ra},${dec},0.005)) ORDER BY phot_g_mean_mag ASC`;

  try {
    const params = new URLSearchParams({
      REQUEST: "doQuery",
      LANG: "ADQL",
      FORMAT: "json",
      QUERY: query,
    });

    const response = await fetch(GAIA_TAP_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      writeFileCache(hostname, null);
      return null;
    }

    const json = await response.json();
    // Gaia TAP returns { metadata: [...], data: [[...]] }
    const metadata = json.metadata || [];
    const rows = json.data || [];

    if (rows.length === 0) {
      writeFileCache(hostname, null);
      setCache(cacheKey, null);
      return null;
    }

    const colNames = metadata.map((m: { name: string }) => m.name.toLowerCase());
    const row = rows[0];
    const getVal = (name: string) => {
      const idx = colNames.indexOf(name.toLowerCase());
      return idx >= 0 ? row[idx] : null;
    };

    const gaiaData: GaiaData = {
      source_id: String(getVal("source_id") || ""),
      parallax: getVal("parallax"),
      phot_g_mean_mag: getVal("phot_g_mean_mag"),
      bp_rp: getVal("bp_rp"),
      teff_gspphot: getVal("teff_gspphot"),
      logg_gspphot: getVal("logg_gspphot"),
      mh_gspphot: getVal("mh_gspphot"),
      distance_gspphot: getVal("distance_gspphot"),
      radial_velocity: getVal("radial_velocity"),
    };

    setCache(cacheKey, gaiaData);
    writeFileCache(hostname, gaiaData);
    return gaiaData;
  } catch {
    // Network error or timeout — cache null to avoid repeated failures
    setCache(cacheKey, null);
    return null;
  }
}
