import { NextResponse } from "next/server";
import { fetchAllPlanets } from "@/lib/nasa-api";

export async function GET() {
  try {
    const planets = await fetchAllPlanets();

    // Return only the fields needed for charts — ~300KB instead of 1.7MB
    const chartData = planets.map((p) => ({
      name: p.name,
      radius: p.radius,
      mass: p.mass,
      temperature: p.temperature,
      type: p.type,
      discoveryYear: p.discoveryYear,
      discoveryMethod: p.discoveryMethod,
      habScore: p.habScore,
    }));

    return NextResponse.json({
      total: chartData.length,
      planets: chartData,
    });
  } catch (error) {
    console.error("Failed to fetch chart data:", error);
    return NextResponse.json(
      { error: "Failed to fetch chart data" },
      { status: 500 }
    );
  }
}
