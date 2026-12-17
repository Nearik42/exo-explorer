"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import {
  JwstSpectrumPoint,
  JwstMolecule,
  MOLECULE_NAMES,
} from "@/lib/jwst-data";

/** Molecule-specific colors */
const MOLECULE_COLORS: Record<string, string> = {
  H2O: "#3b82f6", // blue
  CO2: "#f97316", // orange
  CH4: "#22c55e", // green
  SO2: "#eab308", // yellow
  CO: "#a855f7", // purple
  Na: "#f59e0b", // amber
  K: "#ec4899", // pink
  DMS: "#14b8a6", // teal
  H2S: "#84cc16", // lime
  SiO2: "#d97706", // dark amber
  VO: "#8b5cf6", // violet
  Fe: "#ef4444", // red
  Cr: "#06b6d4", // cyan
  TiO: "#f43f5e", // rose
  NH3: "#10b981", // emerald
  O2: "#60a5fa", // light blue
  O3: "#34d399", // light emerald
  N2: "#94a3b8", // slate
};

/** Molecule emojis */
const MOLECULE_EMOJI: Record<string, string> = {
  H2O: "\uD83D\uDCA7",
  CO2: "\uD83D\uDD25",
  CH4: "\uD83D\uDCA8",
  SO2: "\uD83C\uDF2B\uFE0F",
  CO: "\uD83D\uDCA8",
  Na: "\u2728",
  K: "\u2728",
  DMS: "\uD83E\uDDA0",
  H2S: "\uD83E\uDDEA",
  Fe: "\u2699\uFE0F",
  VO: "\uD83D\uDD2E",
  Cr: "\uD83D\uDD2E",
  TiO: "\uD83D\uDD2E",
  NH3: "\uD83E\uDDEA",
  O2: "\uD83C\uDF2C\uFE0F",
  O3: "\uD83D\uDEE1\uFE0F",
};

function getMoleculeColor(molecule: string): string {
  return MOLECULE_COLORS[molecule] || "#6366f1";
}

interface SpectrumChartProps {
  data: JwstSpectrumPoint[];
  wavelengthRange: number[];
  planetName?: string;
  molecules?: Record<string, JwstMolecule>;
}

interface TooltipData {
  x: number;
  y: number;
  point: JwstSpectrumPoint;
  note: string;
}

export function SpectrumChart({
  data,
  wavelengthRange,
  planetName,
  molecules,
}: SpectrumChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [tooltip, setTooltip] = useState<TooltipData | null>(null);
  const pointPositionsRef = useRef<
    { x: number; y: number; point: JwstSpectrumPoint }[]
  >([]);

  const drawChart = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || data.length === 0) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;
    const pad = { top: 70, right: 20, bottom: 60, left: 55 };
    const plotW = w - pad.left - pad.right;
    const plotH = h - pad.top - pad.bottom;

    const minWl =
      wavelengthRange[0] ||
      Math.min(...data.map((d) => d.wavelength)) - 0.5;
    const maxWl =
      wavelengthRange[1] ||
      Math.max(...data.map((d) => d.wavelength)) + 0.5;
    const maxDepth = Math.max(...data.map((d) => d.depth_ppm)) * 1.3;

    const toX = (wl: number) =>
      pad.left + ((wl - minWl) / (maxWl - minWl)) * plotW;
    const toY = (ppm: number) =>
      pad.top + plotH - (ppm / maxDepth) * plotH;

    // Clear
    ctx.clearRect(0, 0, w, h);

    // --- Color-coded wavelength region backgrounds ---
    const regions = [
      {
        min: 0.3,
        max: 0.8,
        color: "rgba(139, 92, 246, 0.08)",
        label: "Visible Light",
      },
      {
        min: 0.8,
        max: 2.5,
        color: "rgba(249, 115, 22, 0.06)",
        label: "Near Infrared",
      },
      {
        min: 2.5,
        max: 28,
        color: "rgba(239, 68, 68, 0.05)",
        label: "Mid Infrared",
      },
    ];

    for (const region of regions) {
      const x1 = Math.max(toX(region.min), pad.left);
      const x2 = Math.min(toX(region.max), pad.left + plotW);
      if (x2 > x1) {
        ctx.fillStyle = region.color;
        ctx.fillRect(x1, pad.top, x2 - x1, plotH);
        // Region label at bottom
        const midX = (x1 + x2) / 2;
        ctx.fillStyle = "#64748b";
        ctx.font = "10px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(region.label, midX, h - 3);
      }
    }

    // --- Grid lines ---
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= 4; i++) {
      const y = pad.top + (plotH / 4) * i;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + plotW, y);
      ctx.stroke();
    }

    // --- Axes ---
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, pad.top + plotH);
    ctx.lineTo(pad.left + plotW, pad.top + plotH);
    ctx.stroke();

    // --- X-axis tick labels ---
    ctx.fillStyle = "#94a3b8";
    ctx.font = "11px sans-serif";
    ctx.textAlign = "center";
    const xTicks = 5;
    for (let i = 0; i <= xTicks; i++) {
      const wl = minWl + ((maxWl - minWl) / xTicks) * i;
      const x = toX(wl);
      ctx.fillText(`${wl.toFixed(1)}μm`, x, pad.top + plotH + 20);
      ctx.beginPath();
      ctx.strokeStyle = "#1e293b";
      ctx.moveTo(x, pad.top + plotH);
      ctx.lineTo(x, pad.top + plotH + 4);
      ctx.stroke();
    }

    // --- X-axis title ---
    ctx.fillStyle = "#94a3b8";
    ctx.font = "11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
      "Light Wavelength (shorter \u2190 \u2192 longer)",
      w / 2,
      pad.top + plotH + 38
    );

    // --- Y-axis labels ---
    ctx.textAlign = "right";
    ctx.fillStyle = "#94a3b8";
    ctx.font = "11px sans-serif";
    for (let i = 0; i <= 4; i++) {
      const ppm = (maxDepth / 4) * (4 - i);
      const y = pad.top + (plotH / 4) * i;
      ctx.fillText(`${Math.round(ppm)}`, pad.left - 8, y + 4);
    }

    // --- Y-axis title ---
    ctx.save();
    ctx.translate(12, pad.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Absorption Strength", 0, 0);
    ctx.restore();

    // Sort data by wavelength
    const sorted = [...data].sort((a, b) => a.wavelength - b.wavelength);

    // --- Baseline dashed line ---
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top + plotH);
    ctx.lineTo(pad.left + plotW, pad.top + plotH);
    ctx.stroke();
    ctx.setLineDash([]);

    // --- Draw smooth bezier curve with molecule-colored segments ---
    if (sorted.length > 1) {
      // First draw the overall curve line
      ctx.beginPath();
      ctx.strokeStyle = "#6366f1";
      ctx.lineWidth = 2.5;
      ctx.moveTo(toX(sorted[0].wavelength), toY(sorted[0].depth_ppm));

      for (let i = 1; i < sorted.length; i++) {
        const prev = sorted[i - 1];
        const curr = sorted[i];
        const cpx = (toX(prev.wavelength) + toX(curr.wavelength)) / 2;
        ctx.quadraticCurveTo(
          cpx,
          toY(prev.depth_ppm),
          toX(curr.wavelength),
          toY(curr.depth_ppm)
        );
      }
      ctx.stroke();

      // Fill under curve with subtle gradient
      ctx.lineTo(toX(sorted[sorted.length - 1].wavelength), pad.top + plotH);
      ctx.lineTo(toX(sorted[0].wavelength), pad.top + plotH);
      ctx.closePath();
      ctx.fillStyle = "rgba(99, 102, 241, 0.08)";
      ctx.fill();
    }

    // --- Molecule-colored peak fills (vertical highlight bands) ---
    for (const point of sorted) {
      const x = toX(point.wavelength);
      const y = toY(point.depth_ppm);
      const color = getMoleculeColor(point.molecule);

      // Vertical colored band behind peak
      const bandWidth = Math.max(plotW * 0.04, 12);
      ctx.fillStyle = color + "15"; // very subtle
      ctx.fillRect(
        x - bandWidth / 2,
        y,
        bandWidth,
        pad.top + plotH - y
      );
    }

    // --- Data points with annotation lines and molecule badges ---
    const positions: { x: number; y: number; point: JwstSpectrumPoint }[] =
      [];

    for (const point of sorted) {
      const x = toX(point.wavelength);
      const y = toY(point.depth_ppm);
      const color = getMoleculeColor(point.molecule);
      const name = MOLECULE_NAMES[point.molecule] || point.molecule;
      const emoji = MOLECULE_EMOJI[point.molecule] || "\uD83D\uDD2C";

      positions.push({ x, y, point });

      // --- Vertical annotation line from peak to label ---
      ctx.setLineDash([2, 2]);
      ctx.strokeStyle = color + "60";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y - 8);
      ctx.lineTo(x, pad.top + 8);
      ctx.stroke();
      ctx.setLineDash([]);

      // --- Glow ring ---
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.fillStyle = color + "30";
      ctx.fill();

      // --- Data point ---
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // --- Molecule badge (pill) above the annotation line ---
      const badgeText = `${emoji} ${name}`;
      ctx.font = "bold 10px sans-serif";
      const textWidth = ctx.measureText(badgeText).width;
      const badgeW = textWidth + 12;
      const badgeH = 20;
      const badgeX = Math.max(
        pad.left,
        Math.min(x - badgeW / 2, w - pad.right - badgeW)
      );
      const badgeY = pad.top - 5;

      // Badge background
      ctx.fillStyle = color + "25";
      ctx.beginPath();
      ctx.roundRect(badgeX, badgeY - badgeH + 2, badgeW, badgeH, 10);
      ctx.fill();
      ctx.strokeStyle = color + "50";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(badgeX, badgeY - badgeH + 2, badgeW, badgeH, 10);
      ctx.stroke();

      // Badge text
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "bold 10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(badgeText, badgeX + badgeW / 2, badgeY - 4);
    }

    pointPositionsRef.current = positions;
  }, [data, wavelengthRange]);

  useEffect(() => {
    drawChart();
    window.addEventListener("resize", drawChart);
    return () => window.removeEventListener("resize", drawChart);
  }, [drawChart]);

  // --- Mouse interaction for tooltips ---
  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      let closest: (typeof pointPositionsRef.current)[0] | null = null;
      let closestDist = Infinity;

      for (const pos of pointPositionsRef.current) {
        const dist = Math.sqrt(
          (pos.x - mouseX) ** 2 + (pos.y - mouseY) ** 2
        );
        if (dist < closestDist && dist < 30) {
          closestDist = dist;
          closest = pos;
        }
      }

      if (closest) {
        const mol = closest.point.molecule;
        const molData = molecules?.[mol];
        const note = molData?.note || "";
        setTooltip({
          x: closest.x,
          y: closest.y,
          point: closest.point,
          note,
        });
      } else {
        setTooltip(null);
      }
    },
    [molecules]
  );

  const handleMouseLeave = useCallback(() => {
    setTooltip(null);
  }, []);

  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-sm text-space-text-dim">
        No spectrum data available for this planet
      </div>
    );
  }

  // --- Generate summary sentence ---
  const moleculeNames = [
    ...new Set(data.map((d) => MOLECULE_NAMES[d.molecule] || d.molecule)),
  ];
  const strongestPoint = data.reduce((a, b) =>
    a.depth_ppm > b.depth_ppm ? a : b
  );
  const strongestName =
    MOLECULE_NAMES[strongestPoint.molecule] || strongestPoint.molecule;

  const summaryText =
    planetName && moleculeNames.length > 0
      ? `This spectrum shows ${planetName} has ${formatList(moleculeNames)} in its atmosphere. The strongest signal comes from ${strongestName} at ${strongestPoint.wavelength}μm wavelength.`
      : moleculeNames.length > 0
        ? `This spectrum reveals ${formatList(moleculeNames)} in the atmosphere. The strongest signal comes from ${strongestName} at ${strongestPoint.wavelength}μm.`
        : null;

  return (
    <div className="w-full space-y-3">
      {/* Beginner-friendly explanation */}
      <div className="bg-purple-500/5 border border-purple-500/20 rounded-xl p-4">
        <p className="text-sm font-medium text-purple-300 mb-1.5">
          🔬 How We Read an Atmosphere from Space
        </p>
        <p className="text-xs text-space-text-dim leading-relaxed">
          When the planet passes in front of its star, starlight filters through
          the atmosphere. Different molecules absorb different colors
          (wavelengths) of light. Where we see{" "}
          <span className="text-space-text font-medium">
            MORE absorption (higher peaks)
          </span>
          , that molecule is present in the atmosphere. Think of it like a
          fingerprint — each molecule has a unique pattern.
        </p>
      </div>

      {/* Chart */}
      <div ref={containerRef} className="relative">
        <canvas
          ref={canvasRef}
          className="w-full cursor-crosshair"
          style={{ height: 380 }}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        />

        {/* Interactive tooltip */}
        {tooltip && (
          <div
            className="absolute pointer-events-none z-20 bg-space-bg/95 border border-space-border rounded-xl shadow-xl px-4 py-3 max-w-[260px] backdrop-blur-sm"
            style={{
              left: Math.min(
                tooltip.x - 10,
                (containerRef.current?.offsetWidth ?? 300) - 270
              ),
              top: tooltip.y + 20,
            }}
          >
            <p className="text-sm font-semibold text-space-text flex items-center gap-1.5">
              <span
                className="inline-block w-2.5 h-2.5 rounded-full"
                style={{
                  backgroundColor: getMoleculeColor(tooltip.point.molecule),
                }}
              />
              {MOLECULE_NAMES[tooltip.point.molecule] || tooltip.point.molecule}{" "}
              <span className="text-space-text-dim font-mono text-xs">
                ({tooltip.point.molecule})
              </span>
            </p>
            <p className="text-xs text-space-text-dim mt-1.5">
              Absorption:{" "}
              <span className="text-space-text font-medium">
                {tooltip.point.depth_ppm} ppm
              </span>
            </p>
            <p className="text-xs text-space-text-dim mt-1 leading-relaxed">
              This means the planet&apos;s atmosphere blocks{" "}
              <span className="text-space-text">
                {(tooltip.point.depth_ppm / 10000).toFixed(3)}%
              </span>{" "}
              more light at this wavelength because{" "}
              {(
                MOLECULE_NAMES[tooltip.point.molecule] ||
                tooltip.point.molecule
              ).toLowerCase()}{" "}
              molecules absorb it.
            </p>
            {tooltip.note && (
              <p className="text-xs text-purple-300/80 mt-1.5 italic">
                {tooltip.note}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Summary sentence */}
      {summaryText && (
        <p className="text-xs text-space-text-dim leading-relaxed text-center px-4">
          {summaryText}
        </p>
      )}
    </div>
  );
}

/** Format a list with commas and "and" */
function formatList(items: string[]): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}
