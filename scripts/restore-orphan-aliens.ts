import fs from "fs";
import path from "path";
import crypto from "crypto";
import Database from "better-sqlite3";

const ROOT = process.cwd();
const DB_PATH = path.join(ROOT, "data", "aliens.db");
const ALIENS_DIR = path.join(ROOT, "data", "aliens");

function makeRecoveredHash(id: string): string {
  return crypto.createHash("sha256").update(`recovered|${id}`).digest("hex").slice(0, 16);
}

function restoreOrphans() {
  if (!fs.existsSync(DB_PATH)) {
    throw new Error(`DB not found: ${DB_PATH}`);
  }
  if (!fs.existsSync(ALIENS_DIR)) {
    throw new Error(`Aliens dir not found: ${ALIENS_DIR}`);
  }

  const db = new Database(DB_PATH);
  const cols = db.prepare("PRAGMA table_info(aliens)").all() as Array<{ name: string }>;
  const hasGenerationVersion = cols.some((c) => c.name === "generation_version");
  const hasSourceType = cols.some((c) => c.name === "source_type");
  const hasMetadataComplete = cols.some((c) => c.name === "metadata_complete");
  const hasScienceFeedback = cols.some((c) => c.name === "science_feedback_json");
  const hasDeletedAt = cols.some((c) => c.name === "deleted_at");
  if (!hasGenerationVersion) {
    db.exec("ALTER TABLE aliens ADD COLUMN generation_version INTEGER NOT NULL DEFAULT 1;");
    db.exec("CREATE INDEX IF NOT EXISTS idx_aliens_generation ON aliens(generation_version);");
  }
  if (!hasSourceType) db.exec("ALTER TABLE aliens ADD COLUMN source_type TEXT NOT NULL DEFAULT 'generated';");
  if (!hasMetadataComplete) db.exec("ALTER TABLE aliens ADD COLUMN metadata_complete INTEGER NOT NULL DEFAULT 1;");
  if (!hasScienceFeedback) db.exec("ALTER TABLE aliens ADD COLUMN science_feedback_json TEXT;");
  if (!hasDeletedAt) db.exec("ALTER TABLE aliens ADD COLUMN deleted_at TEXT;");

  // Normalize older archive placeholders so they stop showing misleading fake metadata.
  db.prepare(`
    UPDATE aliens
    SET
      world = 'legacy-archive',
      biochemistry = 'unknown',
      energy = 'unknown',
      complexity = 'unknown',
      locomotion = 'unknown',
      senses = 'unknown',
      plausibility = 0,
      plausibility_label = 'Metadata unavailable',
      description = 'Recovered legacy alien image. Original trait metadata is unavailable.',
      lore_nickname = 'Recovered Archive',
      lore_summary = 'Recovered legacy alien image. This entry preserves the original visual artifact, but the original trait and world metadata was not recoverable from storage.',
      lore_habitat = 'Original habitat metadata is unavailable in this recovered archive entry.',
      lore_biology = 'Original biology metadata is unavailable in this recovered archive entry.',
      lore_behavior = 'Original behavior metadata is unavailable in this recovered archive entry.',
      source_type = 'recovered',
      metadata_complete = 0,
      science_feedback_json = NULL,
      environment_json = NULL,
      creature_spec_json = NULL
    WHERE world IN ('archive', 'legacy-archive')
       OR plausibility_label = 'Archived'
       OR source_type = 'recovered'
  `).run();

  const files = fs.readdirSync(ALIENS_DIR).filter((f) => f.endsWith(".png"));

  const knownRows = db.prepare("SELECT id, image_filename FROM aliens").all() as Array<{ id: string; image_filename: string | null }>;
  const knownIds = new Set(knownRows.map((r) => r.id));
  const knownFiles = new Set(knownRows.map((r) => r.image_filename).filter(Boolean) as string[]);

  const orphans = files.filter((f) => {
    const id = f.replace(/\.png$/i, "");
    return !knownIds.has(id) && !knownFiles.has(f);
  });

  if (orphans.length === 0) {
    console.log("No orphan alien images found.");
    return;
  }

  const insert = db.prepare(`
    INSERT INTO aliens (
      id, params_hash, world, biochemistry, energy, complexity, locomotion, senses,
      plausibility, plausibility_label, image_filename, description,
      lore_name, lore_nickname, lore_summary, lore_habitat, lore_biology, lore_behavior, lore_fun_fact,
      environment_json, creature_spec_json, science_feedback_json, generation_version, source_type, metadata_complete, deleted_at
    ) VALUES (
      @id, @params_hash, @world, @biochemistry, @energy, @complexity, @locomotion, @senses,
      @plausibility, @plausibility_label, @image_filename, @description,
      @lore_name, @lore_nickname, @lore_summary, @lore_habitat, @lore_biology, @lore_behavior, @lore_fun_fact,
      @environment_json, @creature_spec_json, @science_feedback_json, @generation_version, @source_type, @metadata_complete, @deleted_at
    )
  `);

  const tx = db.transaction((entries: string[]) => {
    for (const file of entries) {
      const id = file.replace(/\.png$/i, "");
      const short = id.slice(0, 8);
      insert.run({
        id,
        params_hash: makeRecoveredHash(id),
        world: "legacy-archive",
        biochemistry: "unknown",
        energy: "unknown",
        complexity: "unknown",
        locomotion: "unknown",
        senses: "unknown",
        plausibility: 0,
        plausibility_label: "Metadata unavailable",
        image_filename: file,
        description: "Recovered legacy alien image. Original trait metadata is unavailable.",
        lore_name: `Recovered Specimen ${short}`,
        lore_nickname: "Recovered Archive",
        lore_summary: "Recovered legacy alien image. This entry preserves the original visual artifact, but the original trait and world metadata was not recoverable from storage.",
        lore_habitat: "Original habitat metadata is unavailable in this recovered archive entry.",
        lore_biology: "Original biology metadata is unavailable in this recovered archive entry.",
        lore_behavior: "Original behavior metadata is unavailable in this recovered archive entry.",
        lore_fun_fact: "Recovered from legacy image storage.",
        environment_json: null,
        creature_spec_json: null,
        science_feedback_json: null,
        generation_version: 1,
        source_type: "recovered",
        metadata_complete: 0,
        deleted_at: null,
      });
    }
  });

  tx(orphans);
  console.log(`Restored ${orphans.length} orphan alien image(s):`);
  for (const orphan of orphans) {
    console.log(`- ${orphan}`);
  }
}

restoreOrphans();
