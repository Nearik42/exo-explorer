import { NextRequest, NextResponse } from "next/server";
import { getAliens } from "@/lib/life/db";
import { readFileSync } from "fs";
import { join } from "path";

interface SeedAlien {
  name: string;
  world: string;
  worldName: string;
  biochemistry: string;
  energy: string;
  complexity: string;
  locomotion: string;
  senses: string;
  plausibility: { score: number; label: string; reasoning: string[] };
  description: string;
  imageUrl: string | null;
}

let seedCache: Record<string, SeedAlien[]> | null = null;

function loadSeedAliens(): Record<string, SeedAlien[]> {
  if (seedCache) return seedCache;
  try {
    const raw = readFileSync(join(process.cwd(), "public", "data", "seed-aliens.json"), "utf-8");
    seedCache = JSON.parse(raw);
    return seedCache!;
  } catch {
    return {};
  }
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ planetId: string }> }
) {
  const { planetId } = await params;
  const worldId = decodeURIComponent(planetId);

  // 1. Load seed aliens for this world
  const seeds = loadSeedAliens();
  const seedAliens = seeds[worldId] || [];

  // 2. Load user-created aliens from DB
  let userAliens: SeedAlien[] = [];
  try {
    const { aliens } = getAliens({ world: worldId, sort: "score_high", limit: 20 });
    userAliens = aliens.map(a => ({
      name: a.lore_name || "Unnamed Creature",
      world: a.world,
      worldName: a.world,
      biochemistry: a.biochemistry,
      energy: a.energy,
      complexity: a.complexity,
      locomotion: a.locomotion,
      senses: a.senses,
      plausibility: {
        score: a.plausibility,
        label: a.plausibility_label,
        reasoning: [],
      },
      description: a.lore_summary || a.description || "",
      imageUrl: a.image_filename ? `/data/aliens/${a.image_filename}` : null,
      isUserCreated: true,
    }));
  } catch {
    // DB may not exist yet — that's fine
  }

  // 3. Merge: user aliens first, then seeds, sorted by plausibility
  const merged = [...userAliens, ...seedAliens].sort(
    (a, b) => b.plausibility.score - a.plausibility.score
  );

  return NextResponse.json({
    worldId,
    aliens: merged,
    userCount: userAliens.length,
    seedCount: seedAliens.length,
  });
}
