import { NextRequest, NextResponse } from "next/server";
import { fetchAllPlanets } from "@/lib/nasa-api";

export async function GET(request: NextRequest) {
  try {
    const planets = await fetchAllPlanets();
    const { searchParams } = request.nextUrl;

    let filtered = planets;

    const search = searchParams.get("search");
    if (search) {
      const q = search.toLowerCase();
      filtered = filtered.filter((p) => p.name.toLowerCase().includes(q));
    }

    const method = searchParams.get("method");
    if (method) {
      filtered = filtered.filter(
        (p) => p.discoveryMethod.toLowerCase() === method.toLowerCase()
      );
    }

    const type = searchParams.get("type");
    if (type) filtered = filtered.filter((p) => p.type === type);

    const yearFrom = searchParams.get("yearFrom") || searchParams.get("yearMin");
    const yearTo = searchParams.get("yearTo") || searchParams.get("yearMax");
    if (yearFrom) filtered = filtered.filter((p) => p.discoveryYear >= +yearFrom);
    if (yearTo) filtered = filtered.filter((p) => p.discoveryYear <= +yearTo);

    // Sorting
    const sort = searchParams.get("sort") || "name";
    const order = searchParams.get("order") || "asc";
    const dir = order === "desc" ? -1 : 1;

    filtered.sort((a, b) => {
      const av = a[sort as keyof typeof a];
      const bv = b[sort as keyof typeof b];
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === "string" && typeof bv === "string") {
        return av.localeCompare(bv) * dir;
      }
      return ((av as number) - (bv as number)) * dir;
    });

    // Pagination
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const limit = Math.min(200, Math.max(1, parseInt(searchParams.get("limit") || "50")));
    const total = filtered.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;
    const paginated = filtered.slice(start, start + limit);

    return NextResponse.json({
      planets: paginated,
      total,
      page,
      totalPages,
    });
  } catch (error) {
    console.error("Failed to fetch planets:", error);
    return NextResponse.json(
      { error: "Failed to fetch planet data from NASA" },
      { status: 500 }
    );
  }
}
