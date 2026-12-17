import { NextRequest, NextResponse } from "next/server";
import { fetchStarData, fetchPlanetsByHost } from "@/lib/nasa-api";
import { fetchGaiaData } from "@/lib/gaia-api";

export async function GET(request: NextRequest) {
  try {
    const hostname = request.nextUrl.searchParams.get("hostname");
    if (!hostname) {
      return NextResponse.json({ error: "Missing hostname parameter" }, { status: 400 });
    }

    const [starData, planets] = await Promise.all([
      fetchStarData(hostname),
      fetchPlanetsByHost(hostname),
    ]);

    if (!starData && planets.length === 0) {
      return NextResponse.json({ error: "Star not found" }, { status: 404 });
    }

    // Cross-reference with Gaia DR3
    let gaiaData = null;
    if (starData?.ra && starData?.dec) {
      gaiaData = await fetchGaiaData(hostname, starData.ra, starData.dec);
    }

    return NextResponse.json({
      star: starData,
      planets,
      gaia: gaiaData,
    });
  } catch (error) {
    console.error("Failed to fetch star data:", error);
    return NextResponse.json(
      { error: "Failed to fetch star data" },
      { status: 500 }
    );
  }
}
