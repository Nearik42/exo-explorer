import { NextRequest, NextResponse } from "next/server";
import { getAliens } from "@/lib/life/db";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const world = sp.get("world") || undefined;
    const biochemistry = sp.get("biochemistry") || undefined;
    const complexity = sp.get("complexity") || undefined;
    const sort = (sp.get("sort") as "newest" | "oldest" | "score_high" | "score_low") || "newest";
    const limit = Math.min(parseInt(sp.get("limit") || "24"), 48);
    const offset = parseInt(sp.get("offset") || "0");

    const result = getAliens({ world, biochemistry, complexity, sort, limit, offset });
    return NextResponse.json(result);
  } catch (error) {
    console.error("api/life/aliens GET failed:", error);
    return NextResponse.json(
      { error: "database_unavailable", aliens: [], total: 0, warning: "Alien database temporarily unavailable." },
      { status: 503 }
    );
  }
}
