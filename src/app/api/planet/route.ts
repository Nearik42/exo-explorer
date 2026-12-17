import { NextRequest, NextResponse } from "next/server";
import { fetchPlanetById } from "@/lib/nasa-api";

export async function GET(request: NextRequest) {
  try {
    const id = request.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing id parameter" }, { status: 400 });
    }

    const planet = await fetchPlanetById(id);
    if (!planet) {
      return NextResponse.json({ error: "Planet not found" }, { status: 404 });
    }

    return NextResponse.json({ planet });
  } catch (error) {
    console.error("Failed to fetch planet:", error);
    return NextResponse.json(
      { error: "Failed to fetch planet data" },
      { status: 500 }
    );
  }
}
