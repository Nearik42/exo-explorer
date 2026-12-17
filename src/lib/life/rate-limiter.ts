/**
 * Rate limiter for alien image generation.
 * Limits per IP and optionally per browser fingerprint.
 * State is persisted in SQLite (rate_limit_events table) so it survives
 * server restarts; falls back to an in-memory Map if SQLite is unavailable.
 */
import {
  getRateLimitEventTimestamps,
  recordRateLimitEvent,
  pruneRateLimitEvents,
} from "./db";

const MAX_GENERATIONS = 3;
const WINDOW_MS = 24 * 60 * 60 * 1000; // 24 hours
const PRUNE_INTERVAL_MS = 60 * 60 * 1000; // 1 hour

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number; // unix timestamp in ms
}

// Pure window arithmetic — preserves the original semantics exactly:
// 3 per 24h, remaining reported after the current request, resetAt from the
// oldest timestamp in the window. Filters out expired entries itself so
// callers can pass raw timestamp history without pre-filtering.
export function evaluateWindow(timestamps: number[], now: number): RateLimitResult {
  const withinWindow = timestamps.filter((t) => now - t < WINDOW_MS);
  const count = withinWindow.length;
  const oldest = count > 0 ? withinWindow[0] : now;
  const allowed = count < MAX_GENERATIONS;
  const remaining = allowed ? Math.max(0, MAX_GENERATIONS - count - 1) : 0;
  const resetAt = allowed ? now + WINDOW_MS : oldest + WINDOW_MS;
  return { allowed, remaining, resetAt };
}

// ---- In-memory fallback, used only when SQLite is unavailable ----
interface RateLimitEntry {
  timestamps: number[];
}
const memStore = new Map<string, RateLimitEntry>();

let cleanupTimer: ReturnType<typeof setInterval> | null = null;
function ensureMemCleanup() {
  if (cleanupTimer) return;
  cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of memStore) {
      entry.timestamps = entry.timestamps.filter((t) => now - t < WINDOW_MS);
      if (entry.timestamps.length === 0) memStore.delete(key);
    }
  }, PRUNE_INTERVAL_MS);
  if (cleanupTimer && typeof cleanupTimer === "object" && "unref" in cleanupTimer) {
    cleanupTimer.unref();
  }
}

function memTimestamps(key: string, now: number): number[] {
  ensureMemCleanup();
  let entry = memStore.get(key);
  if (!entry) {
    entry = { timestamps: [] };
    memStore.set(key, entry);
  }
  entry.timestamps = entry.timestamps.filter((t) => now - t < WINDOW_MS);
  return entry.timestamps;
}

function memRecord(key: string, now: number) {
  const entry = memStore.get(key);
  if (entry) entry.timestamps.push(now);
  else memStore.set(key, { timestamps: [now] });
}

let lastPrune = 0;

export function checkRateLimit(ip: string, fingerprint?: string): RateLimitResult {
  const now = Date.now();
  const sinceMs = now - WINDOW_MS;
  const ipKey = `ip:${ip}`;
  const fpKey = fingerprint ? `fp:${fingerprint}` : null;

  let ipTimestamps: number[];
  let fpTimestamps: number[] | null = null;
  let sqliteAvailable = true;

  try {
    if (now - lastPrune > PRUNE_INTERVAL_MS) {
      pruneRateLimitEvents(sinceMs);
      lastPrune = now;
    }
    ipTimestamps = getRateLimitEventTimestamps(ipKey, sinceMs);
    fpTimestamps = fpKey ? getRateLimitEventTimestamps(fpKey, sinceMs) : null;
  } catch (error) {
    console.warn("Rate limiter: SQLite unavailable, falling back to in-memory store.", error);
    sqliteAvailable = false;
    ipTimestamps = memTimestamps(ipKey, now);
    fpTimestamps = fpKey ? memTimestamps(fpKey, now) : null;
  }

  const ipResult = evaluateWindow(ipTimestamps, now);
  const fpResult = fpTimestamps ? evaluateWindow(fpTimestamps, now) : null;

  const allowed = ipResult.allowed && (fpResult ? fpResult.allowed : true);
  const remaining = allowed
    ? Math.min(ipResult.remaining, fpResult ? fpResult.remaining : ipResult.remaining)
    : 0;
  const resetAt = allowed
    ? now + WINDOW_MS
    : Math.min(ipResult.resetAt, fpResult ? fpResult.resetAt : ipResult.resetAt);

  if (allowed) {
    try {
      if (sqliteAvailable) {
        recordRateLimitEvent(ipKey, now);
        if (fpKey) recordRateLimitEvent(fpKey, now);
      } else {
        memRecord(ipKey, now);
        if (fpKey) memRecord(fpKey, now);
      }
    } catch (error) {
      console.warn("Rate limiter: failed to record usage in SQLite, falling back to in-memory store.", error);
      memRecord(ipKey, now);
      if (fpKey) memRecord(fpKey, now);
    }
  }

  return { allowed, remaining: Math.max(0, remaining), resetAt };
}
