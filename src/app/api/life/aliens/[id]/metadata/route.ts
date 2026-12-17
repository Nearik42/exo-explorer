import { NextRequest, NextResponse } from "next/server";
import { getAlienById } from "@/lib/life/db";

function parseJson(raw: string | null): unknown | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const safe = id.replace(/[^a-z0-9-]/gi, "");
    const alien = getAlienById(safe);
    if (!alien) return NextResponse.json({ error: "not_found" }, { status: 404 });

    return NextResponse.json({
      id: alien.id,
      world: alien.world,
      sourceType: alien.source_type,
      metadataComplete: alien.metadata_complete === 1,
      createdAt: alien.created_at,
      traits: {
        biochemistry: alien.biochemistry,
        energy: alien.energy,
        complexity: alien.complexity,
        locomotion: alien.locomotion,
        senses: alien.senses,
      },
      plausibility: {
        score: alien.plausibility,
        label: alien.plausibility_label,
      },
      lore: {
        name: alien.lore_name,
        nickname: alien.lore_nickname,
        summary: alien.lore_summary || alien.description,
        habitat: alien.lore_habitat,
        biology: alien.lore_biology,
        behavior: alien.lore_behavior,
        funFact: alien.lore_fun_fact,
      },
      environment: parseJson(alien.environment_json),
      creatureSpec: parseJson(alien.creature_spec_json),
      scienceFeedback: parseJson(alien.science_feedback_json),
      image: {
        filename: alien.image_filename,
        url: alien.image_filename ? `/api/life/aliens/${alien.id}/image` : null,
      },
    });
  } catch (error) {
    console.error("api/life/aliens/[id]/metadata GET failed:", error);
    return NextResponse.json({ error: "database_unavailable" }, { status: 503 });
  }
}

