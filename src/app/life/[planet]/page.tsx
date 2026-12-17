import { notFound } from "next/navigation";
import fs from "fs";
import path from "path";
import type { PlanetHabitability } from "@/lib/life/types";
import PlanetProfile from "@/components/life/PlanetProfile";

const planetsDir = path.join(process.cwd(), "src/data/life/planets");

function getPlanet(id: string): PlanetHabitability | null {
  const filePath = path.join(planetsDir, `${id}.json`);
  if (!fs.existsSync(filePath)) return null;
  return JSON.parse(fs.readFileSync(filePath, "utf-8"));
}

function getPlanetIds(): string[] {
  return fs
    .readdirSync(planetsDir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => f.replace(".json", ""));
}

export function generateStaticParams() {
  return getPlanetIds().map((id) => ({ planet: id }));
}

export default async function PlanetPage({
  params,
}: {
  params: Promise<{ planet: string }>;
}) {
  const { planet: planetId } = await params;
  const planet = getPlanet(planetId);
  if (!planet) notFound();

  return <PlanetProfile planet={planet} />;
}
