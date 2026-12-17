import { createHash } from "crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";

const CACHE_DIR = "/tmp/alien-cache";

function ensureCacheDir() {
  if (!existsSync(CACHE_DIR)) {
    mkdirSync(CACHE_DIR, { recursive: true });
  }
}

export function getCacheHash(params: Record<string, string>): string {
  const sorted = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha256").update(sorted).digest("hex");
}

export function getCachedImage(hash: string): Buffer | null {
  ensureCacheDir();
  const path = join(CACHE_DIR, `${hash}.png`);
  if (existsSync(path)) {
    return readFileSync(path);
  }
  return null;
}

export function setCachedImage(hash: string, data: Buffer): string {
  ensureCacheDir();
  const path = join(CACHE_DIR, `${hash}.png`);
  writeFileSync(path, data);
  return path;
}
