import { NextRequest, NextResponse } from "next/server";
import { refreshPlanets } from "@/lib/nasa-api";

export async function GET(req: NextRequest) {
  const configuredToken = process.env.REFRESH_TOKEN?.trim();
  if (!configuredToken) {
    return NextResponse.json(
      { error: "refresh_not_configured", message: "Set REFRESH_TOKEN to enable the /api/refresh maintenance endpoint." },
      { status: 501 }
    );
  }

  const providedToken = (req.headers.get("x-refresh-token") || "").trim();
  if (!providedToken || providedToken !== configuredToken) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const planets = await refreshPlanets();
    return NextResponse.json({
      success: true,
      total: planets.length,
      message: "Cache refreshed from NASA API",
    });
  } catch (error) {
    console.error("Failed to refresh planets:", error);
    return NextResponse.json(
      { error: "Failed to refresh planet data from NASA" },
      { status: 500 }
    );
  }
}
