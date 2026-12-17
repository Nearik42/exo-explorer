import Database from "better-sqlite3";
import path from "path";
import crypto from "crypto";

const DB_PATH = path.join(process.cwd(), "data", "aliens.db");
// v3 (WP 4D.1): environment-first prompt rewrite in image-gen.ts/prompt-builder.ts —
// bumped so cache lookups (findAlienByParams) no longer match images generated
// under the old crab-prone prompt scheme, forcing fresh regeneration.
export const CURRENT_IMAGE_GENERATION_VERSION = 3;
const USE_SINGLETON = process.env.NODE_ENV === "production";

let db: Database.Database | null = null;

function isSqliteIoError(error: unknown): boolean {
  const code = (error as { code?: string } | null)?.code;
  return typeof code === "string" && (code.startsWith("SQLITE_IOERR") || code === "SQLITE_NOTADB");
}

function closeDb(): void {
  if (!db) return;
  try {
    db.close();
  } catch {
    // no-op
  } finally {
    db = null;
  }
}

function ensureSchemaMigrations(conn: Database.Database): void {
  const cols = conn.prepare("PRAGMA table_info(aliens)").all() as Array<{ name: string }>;
  const hasSourceType = cols.some((c) => c.name === "source_type");
  const hasMetadataComplete = cols.some((c) => c.name === "metadata_complete");
  const hasScienceFeedback = cols.some((c) => c.name === "science_feedback_json");
  const hasDeletedAt = cols.some((c) => c.name === "deleted_at");
  const hasGenerationVersion = cols.some((c) => c.name === "generation_version");
  if (!hasGenerationVersion) {
    conn.exec("ALTER TABLE aliens ADD COLUMN generation_version INTEGER NOT NULL DEFAULT 1;");
  }
  if (!hasSourceType) {
    conn.exec("ALTER TABLE aliens ADD COLUMN source_type TEXT NOT NULL DEFAULT 'generated';");
  }
  if (!hasMetadataComplete) {
    conn.exec("ALTER TABLE aliens ADD COLUMN metadata_complete INTEGER NOT NULL DEFAULT 1;");
  }
  if (!hasScienceFeedback) {
    conn.exec("ALTER TABLE aliens ADD COLUMN science_feedback_json TEXT;");
  }
  if (!hasDeletedAt) {
    conn.exec("ALTER TABLE aliens ADD COLUMN deleted_at TEXT;");
  }
  conn.exec("CREATE INDEX IF NOT EXISTS idx_aliens_generation ON aliens(generation_version);");
  conn.exec("CREATE INDEX IF NOT EXISTS idx_aliens_source_type ON aliens(source_type);");
  conn.exec("CREATE INDEX IF NOT EXISTS idx_aliens_deleted_at ON aliens(deleted_at);");
}

function initializeDb(): Database.Database {
  const conn = new Database(DB_PATH);
  try {
    try {
      conn.pragma("journal_mode = WAL");
    } catch (error) {
      // Some filesystems/hosts do not reliably support WAL; degrade gracefully.
      console.warn("SQLite WAL mode unavailable, falling back to DELETE journal mode.", error);
      conn.pragma("journal_mode = DELETE");
    }
    conn.exec(`
      CREATE TABLE IF NOT EXISTS aliens (
        id TEXT PRIMARY KEY,
        params_hash TEXT UNIQUE,
        world TEXT NOT NULL,
        biochemistry TEXT NOT NULL,
        energy TEXT NOT NULL,
        complexity TEXT NOT NULL,
        locomotion TEXT NOT NULL,
        senses TEXT NOT NULL,
        plausibility INTEGER NOT NULL,
        plausibility_label TEXT NOT NULL,
        image_filename TEXT,
        description TEXT,
        lore_name TEXT,
        lore_nickname TEXT,
        lore_summary TEXT,
        lore_habitat TEXT,
        lore_biology TEXT,
        lore_behavior TEXT,
        lore_fun_fact TEXT,
        environment_json TEXT,
        creature_spec_json TEXT,
        science_feedback_json TEXT,
        generation_version INTEGER NOT NULL DEFAULT 1,
        source_type TEXT NOT NULL DEFAULT 'generated',
        metadata_complete INTEGER NOT NULL DEFAULT 1,
        deleted_at TEXT,
        created_at TEXT DEFAULT (datetime('now'))
      );
      CREATE INDEX IF NOT EXISTS idx_aliens_world ON aliens(world);
      CREATE INDEX IF NOT EXISTS idx_aliens_plausibility ON aliens(plausibility);
      CREATE INDEX IF NOT EXISTS idx_aliens_created ON aliens(created_at);
      CREATE INDEX IF NOT EXISTS idx_aliens_hash ON aliens(params_hash);
      CREATE TABLE IF NOT EXISTS rate_limit_events (key TEXT NOT NULL, ts INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS idx_rle_key_ts ON rate_limit_events(key, ts);
    `);
    ensureSchemaMigrations(conn);
    return conn;
  } catch (error) {
    try {
      const stat = conn.prepare("PRAGMA database_list").all();
      console.error("SQLite initialization failed", { DB_PATH, databaseList: stat, error });
    } catch {
      console.error("SQLite initialization failed before PRAGMA database_list", { DB_PATH, error });
    }
    try {
      conn.close();
    } catch {
      // no-op
    }
    throw error;
  }
}

export function getDb(forceReopen = false): Database.Database {
  if (!USE_SINGLETON) {
    return initializeDb();
  }
  if (forceReopen) closeDb();
  if (!db) {
    db = initializeDb();
  }
  return db;
}

function withDbRetry<T>(run: (conn: Database.Database) => T): T {
  const execute = (reopen = false): T => {
    const conn = getDb(reopen);
    const shouldClose = !USE_SINGLETON;
    try {
      return run(conn);
    } finally {
      if (shouldClose) {
        try {
          conn.close();
        } catch {
          // no-op
        }
      }
    }
  };

  try {
    return execute(false);
  } catch (error) {
    if (isSqliteIoError(error)) {
      console.warn("SQLite I/O error detected, retrying with reopened connection.", error);
      return execute(true);
    }
    throw error;
  }
}

export interface AlienRow {
  id: string;
  params_hash: string;
  world: string;
  biochemistry: string;
  energy: string;
  complexity: string;
  locomotion: string;
  senses: string;
  plausibility: number;
  plausibility_label: string;
  image_filename: string | null;
  description: string | null;
  lore_name: string | null;
  lore_nickname: string | null;
  lore_summary: string | null;
  lore_habitat: string | null;
  lore_biology: string | null;
  lore_behavior: string | null;
  lore_fun_fact: string | null;
  environment_json: string | null;
  creature_spec_json: string | null;
  science_feedback_json: string | null;
  generation_version: number;
  source_type: "generated" | "recovered";
  metadata_complete: number;
  deleted_at: string | null;
  created_at: string;
}

export function paramsHash(p: { world: string; biochemistry: string; energy: string; complexity: string; locomotion: string; senses: string }): string {
  const key = `${p.world}|${p.biochemistry}|${p.energy}|${p.complexity}|${p.locomotion}|${p.senses}`;
  return crypto.createHash("sha256").update(key).digest("hex").slice(0, 16);
}

export function findAlienByParams(
  p: { world: string; biochemistry: string; energy: string; complexity: string; locomotion: string; senses: string },
  generationVersion = CURRENT_IMAGE_GENERATION_VERSION
): AlienRow | null {
  return withDbRetry((conn) => {
    const hash = paramsHash(p);
    return (conn.prepare("SELECT * FROM aliens WHERE params_hash = ? AND generation_version = ? AND deleted_at IS NULL AND source_type = 'generated'").get(hash, generationVersion) as AlienRow) || null;
  });
}

export function saveAlien(alien: Record<string, unknown>): void {
  withDbRetry((conn) => {
    const payload: Record<string, unknown> = {
      ...alien,
      source_type: typeof alien.source_type === "string" ? alien.source_type : "generated",
      metadata_complete: Number(alien.metadata_complete ?? 1) ? 1 : 0,
      generation_version: Number(alien.generation_version ?? CURRENT_IMAGE_GENERATION_VERSION),
      science_feedback_json: alien.science_feedback_json ?? null,
      deleted_at: alien.deleted_at ?? null,
    };
    const baseHash = String(payload.params_hash || "").trim();

    const runInsert = conn.prepare(`
      INSERT INTO aliens (id, params_hash, world, biochemistry, energy, complexity, locomotion, senses,
        plausibility, plausibility_label, image_filename, description,
        lore_name, lore_nickname, lore_summary, lore_habitat, lore_biology, lore_behavior, lore_fun_fact,
        environment_json, creature_spec_json, science_feedback_json, generation_version, source_type, metadata_complete, deleted_at)
      VALUES (@id, @params_hash, @world, @biochemistry, @energy, @complexity, @locomotion, @senses,
        @plausibility, @plausibility_label, @image_filename, @description,
        @lore_name, @lore_nickname, @lore_summary, @lore_habitat, @lore_biology, @lore_behavior, @lore_fun_fact,
        @environment_json, @creature_spec_json, @science_feedback_json, @generation_version, @source_type, @metadata_complete, @deleted_at)
    `);

    const tx = conn.transaction(() => {
      if (baseHash) {
        const existing = conn.prepare("SELECT id FROM aliens WHERE params_hash = ?").get(baseHash) as { id: string } | undefined;
        if (existing) {
          let archivedHash = `${baseHash}-v${Date.now().toString(36)}`;
          while (conn.prepare("SELECT 1 FROM aliens WHERE params_hash = ?").get(archivedHash)) {
            archivedHash = `${baseHash}-v${Date.now().toString(36)}-${crypto.randomBytes(2).toString("hex")}`;
          }
          conn.prepare("UPDATE aliens SET params_hash = ? WHERE params_hash = ?").run(archivedHash, baseHash);
        }
      }
      runInsert.run(payload);
    });

    tx();
  });
}

export function getAliens(opts: {
  world?: string;
  biochemistry?: string;
  complexity?: string;
  sort?: "newest" | "oldest" | "score_high" | "score_low";
  limit?: number;
  offset?: number;
}): { aliens: AlienRow[]; total: number } {
  return withDbRetry((conn) => {
    const where: string[] = [];
    const params: Record<string, string | number> = {};

    if (opts.world) { where.push("world = @world"); params.world = opts.world; }
    if (opts.biochemistry) { where.push("biochemistry = @biochemistry"); params.biochemistry = opts.biochemistry; }
    if (opts.complexity) { where.push("complexity = @complexity"); params.complexity = opts.complexity; }
    where.push("image_filename IS NOT NULL");
    where.push("deleted_at IS NULL");

    const whereClause = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";
    const orderMap: Record<string, string> = {
      newest: "created_at DESC", oldest: "created_at ASC",
      score_high: "plausibility DESC", score_low: "plausibility ASC",
    };
    const order = orderMap[opts.sort || "newest"] || "created_at DESC";
    const limit = Math.min(parseInt(String(opts.limit || 24)), 48);
    const offset = parseInt(String(opts.offset || 0));

    const total = (conn.prepare(`SELECT COUNT(*) as c FROM aliens ${whereClause}`).get(params) as { c: number }).c;
    const aliens = conn.prepare(`SELECT * FROM aliens ${whereClause} ORDER BY ${order} LIMIT @limit OFFSET @offset`).all({ ...params, limit, offset }) as AlienRow[];
    return { aliens, total };
  });
}

export function getAlienById(id: string, options?: { includeDeleted?: boolean }): AlienRow | null {
  return withDbRetry((conn) => {
    if (options?.includeDeleted) {
      return (conn.prepare("SELECT * FROM aliens WHERE id = ?").get(id) as AlienRow) || null;
    }
    return (conn.prepare("SELECT * FROM aliens WHERE id = ? AND deleted_at IS NULL").get(id) as AlienRow) || null;
  });
}

export function softDeleteAlien(id: string): boolean {
  return withDbRetry((conn) => {
    const result = conn.prepare("UPDATE aliens SET deleted_at = datetime('now') WHERE id = ? AND deleted_at IS NULL").run(id);
    return result.changes > 0;
  });
}

export function countRateLimitEvents(key: string, sinceMs: number): number {
  return withDbRetry((conn) => {
    const row = conn
      .prepare("SELECT COUNT(*) as c FROM rate_limit_events WHERE key = ? AND ts >= ?")
      .get(key, sinceMs) as { c: number };
    return row.c;
  });
}

// Returns ascending timestamps within the window — feeds evaluateWindow's pure
// arithmetic, which needs the oldest timestamp (not just a count) for resetAt.
export function getRateLimitEventTimestamps(key: string, sinceMs: number): number[] {
  return withDbRetry((conn) => {
    const rows = conn
      .prepare("SELECT ts FROM rate_limit_events WHERE key = ? AND ts >= ? ORDER BY ts ASC")
      .all(key, sinceMs) as Array<{ ts: number }>;
    return rows.map((r) => r.ts);
  });
}

export function recordRateLimitEvent(key: string, ts: number): void {
  withDbRetry((conn) => {
    conn.prepare("INSERT INTO rate_limit_events (key, ts) VALUES (?, ?)").run(key, ts);
  });
}

export function pruneRateLimitEvents(beforeMs: number): void {
  withDbRetry((conn) => {
    conn.prepare("DELETE FROM rate_limit_events WHERE ts < ?").run(beforeMs);
  });
}
