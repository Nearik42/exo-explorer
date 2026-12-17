import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #0a0a1a 0%, #12122a 55%, #1a1a3e 100%)",
          position: "relative",
        }}
      >
        {/* Ringed planet silhouette */}
        <div
          style={{
            position: "absolute",
            top: 80,
            right: 120,
            display: "flex",
            width: 260,
            height: 260,
            borderRadius: "50%",
            background: "radial-gradient(circle at 35% 35%, #22d3ee 0%, #0e7490 60%, transparent 75%)",
            opacity: 0.5,
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 155,
            right: 40,
            display: "flex",
            width: 440,
            height: 110,
            border: "6px solid #22d3ee",
            borderRadius: "50%",
            opacity: 0.3,
            transform: "rotate(-18deg)",
          }}
        />

        <div
          style={{
            display: "flex",
            fontSize: 84,
            fontWeight: 700,
            color: "#e2e8f0",
            letterSpacing: -2,
          }}
        >
          ExoExplorer
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 24,
            fontSize: 34,
            color: "#94a3b8",
          }}
        >
          Explore 6,000+ worlds. Imagine life on them.
        </div>
      </div>
    ),
    { ...size }
  );
}
