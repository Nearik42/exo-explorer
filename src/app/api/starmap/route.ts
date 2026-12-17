import { NextResponse } from "next/server";
import { fetchAllPlanets } from "@/lib/nasa-api";

export interface StarMapSystem {
  hostname: string;
  ra: number;
  dec: number;
  distance: number;
  starType: string | null;
  starTemp: number | null;
  planetCount: number;
  planets: { id: string; name: string; type: string; habScore: number | null; esi: number | null }[];
  hasHabitable: boolean;
  maxHabScore: number;
}

export async function GET() {
  try {
    const planets = await fetchAllPlanets();

    // Group by hostname
    const starMap = new Map<string, StarMapSystem>();

    for (const p of planets) {
      if (p.ra == null || p.dec == null || p.distance == null) continue;

      const existing = starMap.get(p.hostname);
      if (existing) {
        if (existing.planets.length < 5) {
          existing.planets.push({
            id: p.id,
            name: p.name,
            type: p.type,
            habScore: p.habScore,
            esi: p.esi,
          });
        }
        existing.planetCount++;
        const hs = p.habScore ?? 0;
        if (hs > 30) existing.hasHabitable = true;
        if (hs > existing.maxHabScore) existing.maxHabScore = hs;
      } else {
        const hs = p.habScore ?? 0;
        starMap.set(p.hostname, {
          hostname: p.hostname,
          ra: p.ra,
          dec: p.dec,
          distance: p.distance,
          starType: p.starType,
          starTemp: p.starTemp,
          planetCount: 1,
          planets: [
            {
              id: p.id,
              name: p.name,
              type: p.type,
              habScore: p.habScore,
              esi: p.esi,
            },
          ],
          hasHabitable: hs > 30,
          maxHabScore: hs,
        });
      }
    }

    const systems = Array.from(starMap.values());

    return NextResponse.json({ systems, total: systems.length });
  } catch (error) {
    console.error("Failed to build star map:", error);
    return NextResponse.json(
      { error: "Failed to build star map data" },
      { status: 500 }
    );
  }
}
