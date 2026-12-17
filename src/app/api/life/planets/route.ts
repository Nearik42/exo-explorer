import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import type { PlanetHabitability } from "@/lib/life/types";

const planetsDir = path.join(process.cwd(), "src/data/life/planets");

export async function GET() {
  const files = fs
    .readdirSync(planetsDir)
    .filter((f) => f.endsWith(".json"));

  const planets: PlanetHabitability[] = files.map((f) =>
    JSON.parse(fs.readFileSync(path.join(planetsDir, f), "utf-8"))
  );

  return NextResponse.json(planets);
}
