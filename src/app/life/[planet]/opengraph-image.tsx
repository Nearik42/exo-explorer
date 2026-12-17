import { ImageResponse } from "next/og";
import fs from "fs";
import path from "path";
import type { PlanetHabitability } from "@/lib/life/types";
import { deriveEnvironment } from "@/lib/life/environment-engine";
import { temperatureAnchor, gravityAnchor } from "@/lib/life/earth-anchors";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const planetsDir = path.join(process.cwd(), "src/data/life/planets");

function getPlanet(id: string): PlanetHabitability | null {
  const filePath = path.join(planetsDir, `${id}.json`);
  if (!fs.existsSync(filePath)) return null;
  return JSON.parse(fs.readFileSync(filePath, "utf-8"));
}

// Same static params as the page itself — App Router generates one OG image
// per prerendered path when this matches the page's own generateStaticParams.
export function generateStaticParams() {
  return fs
    .readdirSync(planetsDir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => ({ planet: f.replace(".json", "") }));
}

export default async function PlanetOpengraphImage({
  params,
}: {
  params: Promise<{ planet: string }>;
}) {
  const { planet: planetId } = await params;
  const planet = getPlanet(planetId);

  // Fallback for an unknown id (shouldn't happen for prerendered paths, but
  // ImageResponse has no notFound() equivalent — degrade to the site generic).
  if (!planet) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%", height: "100%", display: "flex",
            alignItems: "center", justifyContent: "center",
            background: "linear-gradient(135deg, #0a0a1a 0%, #12122a 55%, #1a1a3e 100%)",
            fontSize: 64, fontWeight: 700, color: "#e2e8f0",
          }}
        >
          ExoExplorer
        </div>
      ),
      { ...size }
    );
  }

  const env = deriveEnvironment(planet.id);
  const [minK, maxK] = env.surfaceTempK;
  const avgC = Math.round((minK + maxK) / 2 - 273);
  const phenomenon = env.extremePhenomena[0];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          padding: 72,
          background: "linear-gradient(135deg, #0a0a1a 0%, #12122a 55%, #1a1a3e 100%)",
          position: "relative",
        }}
      >
        {/* Ringed planet silhouette — same motif as the site-wide OG image */}
        <div
          style={{
            position: "absolute",
            top: 60,
            right: 100,
            display: "flex",
            width: 220,
            height: 220,
            borderRadius: "50%",
            background: "radial-gradient(circle at 35% 35%, #22d3ee 0%, #0e7490 60%, transparent 75%)",
            opacity: 0.45,
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 130,
            right: 30,
            display: "flex",
            width: 380,
            height: 95,
            border: "6px solid #22d3ee",
            borderRadius: "50%",
            opacity: 0.28,
            transform: "rotate(-18deg)",
          }}
        />

        <div style={{ display: "flex", fontSize: 20, color: "#22d3ee", letterSpacing: 2, textTransform: "uppercase" }}>
          ExoLife
        </div>

        <div style={{ display: "flex", fontSize: 72, fontWeight: 700, color: "#e2e8f0", letterSpacing: -1.5, marginTop: 12 }}>
          {planet.name}
        </div>
        <div style={{ display: "flex", fontSize: 30, color: "#94a3b8", marginTop: 8, maxWidth: 760 }}>
          {planet.subtitle}
        </div>

        {/* Stat chips — real values from the environment engine, with Earth anchors */}
        <div style={{ display: "flex", gap: 24, marginTop: 48 }}>
          <div
            style={{
              display: "flex", flexDirection: "column", width: 460,
              padding: "20px 24px", borderRadius: 16,
              background: "rgba(34,211,238,0.08)", border: "1px solid rgba(34,211,238,0.3)",
            }}
          >
            <div style={{ display: "flex", fontSize: 24, fontWeight: 700, color: "#e2e8f0" }}>
              🌡️ {avgC}°C avg
            </div>
            <div style={{ display: "flex", fontSize: 18, color: "#94a3b8", marginTop: 6 }}>
              {temperatureAnchor(minK, maxK)}
            </div>
          </div>
          <div
            style={{
              display: "flex", flexDirection: "column", width: 460,
              padding: "20px 24px", borderRadius: 16,
              background: "rgba(34,211,238,0.08)", border: "1px solid rgba(34,211,238,0.3)",
            }}
          >
            <div style={{ display: "flex", fontSize: 24, fontWeight: 700, color: "#e2e8f0" }}>
              🪐 {env.gravity}g
            </div>
            <div style={{ display: "flex", fontSize: 18, color: "#94a3b8", marginTop: 6 }}>
              {gravityAnchor(env.gravity)}
            </div>
          </div>
        </div>

        {phenomenon && (
          <div
            style={{
              display: "flex", alignItems: "center", gap: 10, marginTop: 24,
              padding: "12px 20px", borderRadius: 999, alignSelf: "flex-start",
              background: "rgba(245,158,11,0.12)", border: "1px solid rgba(245,158,11,0.4)",
            }}
          >
            <div style={{ display: "flex", fontSize: 22 }}>⚠️</div>
            <div style={{ display: "flex", fontSize: 22, fontWeight: 600, color: "#f59e0b" }}>
              {phenomenon.label}
            </div>
          </div>
        )}

        <div style={{ display: "flex", flex: 1 }} />
        <div style={{ display: "flex", fontSize: 20, color: "#64748b" }}>
          exo-explorer.com
        </div>
      </div>
    ),
    { ...size }
  );
}
