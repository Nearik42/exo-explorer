"use client";

import { useRef } from "react";
import { THEME_MAP, ACCENT_BRIGHT, ACCENT_TEAL, ACCENT_MAGENTA } from "@/data/life/themes";
import { formatWorldLabel, getWorldMeta } from "@/lib/life/world-display";

interface AlienCanvasProps {
  imageUrl: string | null;
  world: string;
  plausibilityScore: number;
  plausibilityLabel: string;
  conditions: string;
  traits?: Array<{ label: string; value: string }>;
}

const THEME_STYLES: Record<string, { accent: string; glow: string; bg: string }> = {
  ocean: { accent: ACCENT_BRIGHT.ocean, glow: "0 0 30px rgba(0, 245, 212, 0.4)", bg: "rgba(10, 22, 40, 0.9)" },
  cosmic: { accent: ACCENT_BRIGHT.cosmic, glow: "0 0 30px rgba(255, 0, 110, 0.4)", bg: "rgba(13, 2, 33, 0.9)" },
};

function getScoreColor(score: number) {
  if (score >= 65) return ACCENT_TEAL;
  if (score >= 45) return "#ffbe0b";
  return ACCENT_MAGENTA;
}

export default function AlienCanvas({
  imageUrl,
  world,
  plausibilityScore,
  plausibilityLabel,
  conditions,
  traits = [],
}: AlienCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const theme = THEME_MAP[world] || "ocean";
  const colors = THEME_STYLES[theme];
  const worldLabel = formatWorldLabel(world);
  const worldMeta = getWorldMeta(world);
  const scoreUnavailable = plausibilityLabel.toLowerCase().includes("metadata unavailable");
  const scoreColor = scoreUnavailable ? "#94a3b8" : getScoreColor(plausibilityScore);

  const handleDownload = async () => {
    try {
      const { default: html2canvas } = await import("html2canvas");
      if (!containerRef.current) return;
      const canvas = await html2canvas(containerRef.current, {
        backgroundColor: "#0a0a1a",
        scale: 2,
      });
      const link = document.createElement("a");
      link.download = `alien-${world}-${Date.now()}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch {
      if (imageUrl) {
        const link = document.createElement("a");
        link.download = `alien-${world}-${Date.now()}.png`;
        link.href = imageUrl;
        link.click();
      }
    }
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div
        ref={containerRef}
        className="w-full max-w-[560px] rounded-xl overflow-hidden"
        style={{
          border: `2px solid ${colors.accent}`,
          boxShadow: colors.glow,
          background: "#0a0a1a",
        }}
      >
        {/* Full image — no overlays blocking it */}
        <div className="relative w-full aspect-square">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={`Hypothetical alien life on ${worldLabel}`}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center" style={{ background: colors.bg }}>
              <p className="text-gray-500 text-lg">Generating...</p>
            </div>
          )}

          {/* Minimal floating badges on the image — small and transparent */}
          <div
            className="absolute top-3 right-3 flex flex-col items-center px-3 py-1.5 rounded-lg"
            style={{ background: "rgba(0,0,0,0.5)", backdropFilter: "blur(8px)" }}
          >
            <span className="text-xl font-bold font-mono" style={{ color: scoreColor }}>
              {scoreUnavailable ? "N/A" : `${plausibilityScore}%`}
            </span>
            <span className="text-[9px] uppercase tracking-wider text-gray-400">
              {scoreUnavailable ? "Archive" : plausibilityLabel}
            </span>
          </div>

          <div
            className="absolute top-3 left-3 px-3 py-1.5 rounded-full flex items-center gap-1.5"
            style={{ background: "rgba(0,0,0,0.45)", backdropFilter: "blur(8px)" }}
          >
            <span className="text-[13px] font-bold text-white/90">{worldLabel}</span>
            <span className="text-[10px] text-white/60">
              · {worldMeta.system} · {worldMeta.type}
            </span>
          </div>
        </div>

        {/* Info panel BELOW the image */}
        <div className="px-4 py-3 space-y-2" style={{ background: colors.bg }}>
          {/* Conditions */}
          <p className="text-[11px] text-gray-400">{conditions}</p>

          {/* Trait chips */}
          {traits.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {traits.map((t) => (
                <span
                  key={t.label}
                  className="px-2 py-0.5 rounded text-[10px] font-medium"
                  style={{
                    background: `${colors.accent}12`,
                    color: colors.accent,
                    border: `1px solid ${colors.accent}25`,
                  }}
                >
                  {t.label}: {t.value}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <button
          onClick={handleDownload}
          className="px-5 py-2 rounded-lg text-sm font-medium transition-all hover:opacity-80"
          style={{ background: colors.accent, color: "#0a0a1a" }}
        >
          Download PNG
        </button>
        <button
          onClick={() => navigator.clipboard.writeText(window.location.href)}
          className="px-5 py-2 rounded-lg text-sm font-medium transition-all hover:opacity-80 border"
          style={{ borderColor: `${colors.accent}50`, color: colors.accent }}
        >
          Copy Link
        </button>
      </div>
    </div>
  );
}
