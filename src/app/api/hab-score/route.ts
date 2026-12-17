import { NextRequest, NextResponse } from "next/server";
import { fetchAllPlanets } from "@/lib/nasa-api";

export async function GET(request: NextRequest) {
  try {
    const planets = await fetchAllPlanets();

    const { searchParams } = request.nextUrl;
    const limitParam = searchParams.get("limit");
    // Default 50, allow "all" or any number up to total count
    const limit = limitParam === "all"
      ? planets.length
      : Math.min(parseInt(limitParam || "50"), planets.length);

    const sortBy = searchParams.get("sort") || "esi";

    const filtered = sortBy === "distance"
      ? planets.filter((p) => p.distance !== null && p.distance > 0)
      : planets.filter((p) => (p.habScore !== null && p.habScore > 0) || (p.esi !== null && p.esi > 0));

    const ranked = filtered
      .sort((a, b) => {
        if (sortBy === "habScore") return (b.habScore ?? 0) - (a.habScore ?? 0);
        if (sortBy === "researchScore") return (b.researchScore ?? 0) - (a.researchScore ?? 0);
        if (sortBy === "distance") return (a.distance ?? 999999) - (b.distance ?? 999999);
        return (b.esi ?? 0) - (a.esi ?? 0);
      })
      .slice(0, limit);

    return NextResponse.json({
      total: ranked.length,
      planets: ranked,
    });
  } catch (error) {
    console.error("Failed to calculate hab scores:", error);
    return NextResponse.json(
      { error: "Failed to calculate habitability scores" },
      { status: 500 }
    );
  }
}
