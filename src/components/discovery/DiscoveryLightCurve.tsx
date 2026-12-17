"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import { TOILightCurve } from "@/lib/discovery-data";

interface DiscoveryLightCurveProps {
  data: TOILightCurve;
}

type TabId = "phase" | "raw" | "individual";

const TABS: { id: TabId; label: string }[] = [
  { id: "phase", label: "Phase-Folded Transit" },
  { id: "raw", label: "Raw Timeline" },
  { id: "individual", label: "Individual Transits" },
];

// Convert BTJD to calendar date string
function btjdToDate(btjd: number): string {
  // BTJD + 2457000 = JD, JD epoch is Jan 1, 4713 BC 12:00 UT
  // JD 2451545.0 = 2000-01-01T12:00:00Z (J2000)
  const jd = btjd + 2457000;
  const unixMs = (jd - 2440587.5) * 86400000;
  const d = new Date(unixMs);
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

// --- Canvas drawing helpers ---

const COLORS = {
  bg: "#0f1729",
  surface: "#1a2340",
  border: "#2a3a5c",
  text: "#c8d6e5",
  textDim: "#6b7a99",
  accent: "#6366f1",
  cyan: "#22d3ee",
  success: "#22c55e",
  danger: "#ef4444",
  orange: "#f59e0b",
  line: "#818cf8",
  grid: "#1e2d4d",
};

const TRANSIT_COLORS = ["#22d3ee", "#818cf8", "#f59e0b", "#22c55e", "#f472b6"];

function drawGrid(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number,
  xTicks: { val: number; label: string }[],
  yTicks: { val: number; label: string }[],
  xMin: number, xMax: number, yMin: number, yMax: number
) {
  ctx.strokeStyle = COLORS.grid;
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);

  for (const tick of xTicks) {
    const px = x + ((tick.val - xMin) / (xMax - xMin)) * w;
    ctx.beginPath();
    ctx.moveTo(px, y);
    ctx.lineTo(px, y + h);
    ctx.stroke();
    ctx.fillStyle = COLORS.textDim;
    ctx.font = "11px monospace";
    ctx.textAlign = "center";
    ctx.fillText(tick.label, px, y + h + 16);
  }

  for (const tick of yTicks) {
    const py = y + h - ((tick.val - yMin) / (yMax - yMin)) * h;
    ctx.beginPath();
    ctx.moveTo(x, py);
    ctx.lineTo(x + w, py);
    ctx.stroke();
    ctx.fillStyle = COLORS.textDim;
    ctx.font = "11px monospace";
    ctx.textAlign = "right";
    ctx.fillText(tick.label, x - 6, py + 4);
  }

  ctx.setLineDash([]);
}

function drawBezierLine(
  ctx: CanvasRenderingContext2D,
  points: { x: number; y: number }[],
  color: string,
  lineWidth: number = 2.5
) {
  if (points.length < 2) return;
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);

  for (let i = 1; i < points.length - 1; i++) {
    const cpx = (points[i].x + points[i + 1].x) / 2;
    const cpy = (points[i].y + points[i + 1].y) / 2;
    ctx.quadraticCurveTo(points[i].x, points[i].y, cpx, cpy);
  }
  const last = points[points.length - 1];
  ctx.lineTo(last.x, last.y);
  ctx.stroke();
}

function drawGradientFill(
  ctx: CanvasRenderingContext2D,
  points: { x: number; y: number }[],
  bottomY: number,
  color: string
) {
  if (points.length < 2) return;
  const grad = ctx.createLinearGradient(0, Math.min(...points.map(p => p.y)), 0, bottomY);
  grad.addColorStop(0, color + "30");
  grad.addColorStop(1, color + "00");

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(points[0].x, bottomY);
  ctx.lineTo(points[0].x, points[0].y);

  for (let i = 1; i < points.length - 1; i++) {
    const cpx = (points[i].x + points[i + 1].x) / 2;
    const cpy = (points[i].y + points[i + 1].y) / 2;
    ctx.quadraticCurveTo(points[i].x, points[i].y, cpx, cpy);
  }
  const last = points[points.length - 1];
  ctx.lineTo(last.x, last.y);
  ctx.lineTo(last.x, bottomY);
  ctx.closePath();
  ctx.fill();
}

function drawDots(
  ctx: CanvasRenderingContext2D,
  points: { x: number; y: number }[],
  color: string,
  radius: number = 3
) {
  ctx.fillStyle = color;
  for (const p of points) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Generate nice tick values
function niceTicksY(min: number, max: number, count: number): { val: number; label: string }[] {
  const range = max - min;
  const step = range / count;
  const ticks: { val: number; label: string }[] = [];
  for (let i = 0; i <= count; i++) {
    const val = min + step * i;
    ticks.push({ val, label: val.toFixed(4) });
  }
  return ticks;
}

function niceTicksX(min: number, max: number, count: number, decimals: number = 2): { val: number; label: string }[] {
  const range = max - min;
  const step = range / count;
  const ticks: { val: number; label: string }[] = [];
  for (let i = 0; i <= count; i++) {
    const val = min + step * i;
    ticks.push({ val, label: val.toFixed(decimals) });
  }
  return ticks;
}

// ===================== COMPONENT =====================

export function DiscoveryLightCurve({ data }: DiscoveryLightCurveProps) {
  const [activeTab, setActiveTab] = useState<TabId>("phase");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const drawPhase = useCallback((ctx: CanvasRenderingContext2D, width: number, height: number) => {
    const preview = data.preview;
    if (!preview || preview.phase.length === 0) return;

    // Filter to transit zoom range: -0.15 to +0.15
    const xMin = -0.15;
    const xMax = 0.15;
    const filtered: { phase: number; flux: number }[] = [];
    for (let i = 0; i < preview.phase.length; i++) {
      if (preview.phase[i] >= xMin && preview.phase[i] <= xMax) {
        filtered.push({ phase: preview.phase[i], flux: preview.flux[i] });
      }
    }

    // If not enough points in preview for this range, use binned data
    let chartPoints = filtered;
    if (filtered.length < 5 && data.binned) {
      const binnedFiltered: { phase: number; flux: number }[] = [];
      for (let i = 0; i < data.binned.phase.length; i++) {
        if (data.binned.phase[i] >= xMin && data.binned.phase[i] <= xMax) {
          binnedFiltered.push({ phase: data.binned.phase[i], flux: data.binned.flux[i] });
        }
      }
      chartPoints = binnedFiltered;
    }

    if (chartPoints.length < 2) return;

    chartPoints.sort((a, b) => a.phase - b.phase);

    // Auto-scale Y tightly: dip fills ~40% of chart height
    const fluxValues = chartPoints.map(p => p.flux);
    const fluxMin = Math.min(...fluxValues);
    const fluxMax = Math.max(...fluxValues);
    const fluxRange = fluxMax - fluxMin;
    const padding = fluxRange * 0.8; // Extra padding so dip fills ~40%
    const yMin = fluxMin - padding * 0.3;
    const yMax = fluxMax + padding * 0.5;

    const margin = { top: 50, right: 30, bottom: 45, left: 70 };
    const plotW = width - margin.left - margin.right;
    const plotH = height - margin.top - margin.bottom;

    // Title
    ctx.fillStyle = COLORS.text;
    ctx.font = "bold 13px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Phase-folded view — all transits stacked on top of each other", width / 2, 20);
    ctx.font = "11px system-ui, sans-serif";
    ctx.fillStyle = COLORS.textDim;
    ctx.fillText("If a real planet exists, stacking all observations reveals a clear dip pattern", width / 2, 38);

    // Grid
    const xTicks = niceTicksX(xMin, xMax, 6, 2);
    const yTicks = niceTicksY(yMin, yMax, 4);
    drawGrid(ctx, margin.left, margin.top, plotW, plotH, xTicks, yTicks, xMin, xMax, yMin, yMax);

    // X-axis label
    ctx.fillStyle = COLORS.textDim;
    ctx.font = "11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Orbital Phase", width / 2, height - 4);

    // Map data to pixels
    const points = chartPoints.map(p => ({
      x: margin.left + ((p.phase - xMin) / (xMax - xMin)) * plotW,
      y: margin.top + plotH - ((p.flux - yMin) / (yMax - yMin)) * plotH,
    }));

    // Gradient fill
    drawGradientFill(ctx, points, margin.top + plotH, COLORS.cyan);

    // Bezier line
    drawBezierLine(ctx, points, COLORS.cyan, 2.5);

    // Data dots
    drawDots(ctx, points, COLORS.cyan, 3);

    // Normal brightness dashed line at fluxMax
    const normalY = margin.top + plotH - ((fluxMax - yMin) / (yMax - yMin)) * plotH;
    ctx.strokeStyle = COLORS.textDim;
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(margin.left, normalY);
    ctx.lineTo(margin.left + plotW, normalY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = COLORS.textDim;
    ctx.font = "10px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("Normal brightness", margin.left + plotW - 110, normalY - 6);

    // Arrow pointing to dip
    const dipPoint = points.reduce((min, p) => p.y > min.y ? p : min, points[0]);
    const arrowStartY = dipPoint.y - 25;

    ctx.strokeStyle = COLORS.orange;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(dipPoint.x, arrowStartY);
    ctx.lineTo(dipPoint.x, dipPoint.y - 8);
    ctx.stroke();

    // Arrowhead
    ctx.fillStyle = COLORS.orange;
    ctx.beginPath();
    ctx.moveTo(dipPoint.x, dipPoint.y - 5);
    ctx.lineTo(dipPoint.x - 4, dipPoint.y - 12);
    ctx.lineTo(dipPoint.x + 4, dipPoint.y - 12);
    ctx.closePath();
    ctx.fill();

    // Dip label
    const depthPct = ((fluxMax - fluxMin) * 100).toFixed(3);
    ctx.fillStyle = COLORS.orange;
    ctx.font = "bold 11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`Transit dip: ${depthPct}%`, dipPoint.x, arrowStartY - 6);
  }, [data]);

  const drawRaw = useCallback((ctx: CanvasRenderingContext2D, width: number, height: number) => {
    const raw = data.raw;
    if (!raw || raw.time.length === 0) return;

    const timeStart = raw.time[0];
    const times = raw.time.map(t => t - timeStart);
    const flux = raw.flux;
    const timeMax = times[times.length - 1];

    const margin = { top: 50, right: 30, bottom: 55, left: 70 };
    const plotW = width - margin.left - margin.right;
    const plotH = height - margin.top - margin.bottom;

    // Title
    ctx.fillStyle = COLORS.text;
    ctx.font = "bold 13px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Raw observations over time", width / 2, 20);
    ctx.font = "11px system-ui, sans-serif";
    ctx.fillStyle = COLORS.textDim;
    ctx.fillText("Regular, repeating dips suggest a planet orbiting the star. Red lines show expected dips.", width / 2, 38);

    // Y range
    const fluxMin = Math.min(...flux);
    const fluxMax = Math.max(...flux);
    const fluxRange = fluxMax - fluxMin;
    const yPad = fluxRange * 0.15;
    const yMin = fluxMin - yPad;
    const yMax = fluxMax + yPad;

    // Grid
    const xTicks = niceTicksX(0, timeMax, 5, 0);
    const yTicks = niceTicksY(yMin, yMax, 4);
    drawGrid(ctx, margin.left, margin.top, plotW, plotH, xTicks, yTicks, 0, timeMax, yMin, yMax);

    // X-axis label
    ctx.fillStyle = COLORS.textDim;
    ctx.font = "11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Time (days from start)", width / 2, height - 18);

    // Observation date range
    if (data.observation_start_btjd && data.observation_end_btjd) {
      const startDate = btjdToDate(data.observation_start_btjd);
      const endDate = btjdToDate(data.observation_end_btjd);
      const totalDays = Math.round(data.total_days_observed ?? timeMax);
      const sectors = data.sectors ?? "?";
      ctx.fillText(
        `Observed: ${startDate} to ${endDate} (${totalDays} days, ${sectors} sectors)`,
        width / 2, height - 4
      );
    }

    // Transit markers (vertical red dashed lines every period)
    const period = data.period_days;
    if (period > 0) {
      ctx.strokeStyle = COLORS.danger + "60";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);

      // Find first transit by locating the lowest flux point
      let firstTransit = 0;
      let minFlux = Infinity;
      for (let i = 0; i < Math.min(raw.time.length, 200); i++) {
        if (raw.flux[i] < minFlux) {
          minFlux = raw.flux[i];
          firstTransit = times[i] % period;
        }
      }

      for (let t = firstTransit; t <= timeMax; t += period) {
        const px = margin.left + (t / timeMax) * plotW;
        ctx.beginPath();
        ctx.moveTo(px, margin.top);
        ctx.lineTo(px, margin.top + plotH);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    // Data points as small dots
    const points = times.map((t, i) => ({
      x: margin.left + (t / timeMax) * plotW,
      y: margin.top + plotH - ((flux[i] - yMin) / (yMax - yMin)) * plotH,
    }));

    ctx.fillStyle = COLORS.cyan + "80";
    for (const p of points) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [data]);

  const drawIndividual = useCallback((ctx: CanvasRenderingContext2D, width: number, height: number) => {
    const raw = data.raw;
    if (!raw || raw.time.length === 0) return;

    const period = data.period_days;
    const timeStart = raw.time[0];
    const times = raw.time.map(t => t - timeStart);
    const timeMax = times[times.length - 1];

    // Find approximate first transit
    let firstTransit = 0;
    let minFlux = Infinity;
    for (let i = 0; i < Math.min(raw.time.length, 200); i++) {
      if (raw.flux[i] < minFlux) {
        minFlux = raw.flux[i];
        firstTransit = times[i] % period;
      }
    }

    // Extract transit windows: ±0.1 phase around each transit center
    const phaseWindow = 0.1;
    const timeWindow = phaseWindow * period;
    const transits: { phase: number; flux: number }[][] = [];
    const transitCenters: number[] = [];

    for (let t = firstTransit; t <= timeMax; t += period) {
      transitCenters.push(t);
    }

    for (const center of transitCenters) {
      const transit: { phase: number; flux: number }[] = [];
      for (let i = 0; i < times.length; i++) {
        const dt = times[i] - center;
        if (Math.abs(dt) <= timeWindow) {
          transit.push({ phase: dt / period, flux: raw.flux[i] });
        }
      }
      if (transit.length >= 5) {
        transits.push(transit);
      }
    }

    // Take up to 5 transits
    const selected = transits.slice(0, 5);

    const margin = { top: 50, right: 30, bottom: 45, left: 70 };
    const plotW = width - margin.left - margin.right;
    const plotH = height - margin.top - margin.bottom;

    // Title
    ctx.fillStyle = COLORS.text;
    ctx.font = "bold 13px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Individual transit events overlaid", width / 2, 20);
    ctx.font = "11px system-ui, sans-serif";
    ctx.fillStyle = COLORS.textDim;
    ctx.fillText("Each color shows one transit event. Consistent shapes = likely a real planet.", width / 2, 38);

    if (selected.length === 0) {
      ctx.fillStyle = COLORS.textDim;
      ctx.font = "13px system-ui, sans-serif";
      ctx.fillText("Not enough data to extract individual transits", width / 2, height / 2);
      return;
    }

    // Y/X range from all transits
    const allFlux = selected.flatMap(t => t.map(p => p.flux));
    const allPhase = selected.flatMap(t => t.map(p => p.phase));
    const xMin = Math.min(...allPhase);
    const xMax = Math.max(...allPhase);
    const fluxMin = Math.min(...allFlux);
    const fluxMax = Math.max(...allFlux);
    const fluxRange = fluxMax - fluxMin;
    const yPad = fluxRange * 0.5;
    const yMin = fluxMin - yPad * 0.3;
    const yMax = fluxMax + yPad * 0.5;

    // Grid
    const xTicks = niceTicksX(xMin, xMax, 4, 3);
    const yTicks = niceTicksY(yMin, yMax, 4);
    drawGrid(ctx, margin.left, margin.top, plotW, plotH, xTicks, yTicks, xMin, xMax, yMin, yMax);

    ctx.fillStyle = COLORS.textDim;
    ctx.font = "11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Orbital Phase", width / 2, height - 4);

    // Draw each transit
    for (let t = 0; t < selected.length; t++) {
      const transit = selected[t];
      const color = TRANSIT_COLORS[t % TRANSIT_COLORS.length];
      transit.sort((a, b) => a.phase - b.phase);

      const points = transit.map(p => ({
        x: margin.left + ((p.phase - xMin) / (xMax - xMin)) * plotW,
        y: margin.top + plotH - ((p.flux - yMin) / (yMax - yMin)) * plotH,
      }));

      drawBezierLine(ctx, points, color, 2);
      drawDots(ctx, points, color, 2.5);
    }

    // Legend
    const legendX = margin.left + 10;
    let legendY = margin.top + 14;
    for (let t = 0; t < selected.length; t++) {
      const color = TRANSIT_COLORS[t % TRANSIT_COLORS.length];
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(legendX, legendY, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COLORS.textDim;
      ctx.font = "10px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`Transit ${t + 1}`, legendX + 10, legendY + 4);
      legendY += 16;
    }
  }, [data]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = container.getBoundingClientRect();
    const width = rect.width;
    const height = 340;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    // Background
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, width, height);

    // Border
    ctx.strokeStyle = COLORS.border;
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, width - 1, height - 1);

    switch (activeTab) {
      case "phase":
        drawPhase(ctx, width, height);
        break;
      case "raw":
        drawRaw(ctx, width, height);
        break;
      case "individual":
        drawIndividual(ctx, width, height);
        break;
    }
  }, [activeTab, drawPhase, drawRaw, drawIndividual]);

  useEffect(() => {
    draw();
    const handleResize = () => draw();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [draw]);

  const hasRaw = !!data.raw && data.raw.time.length > 0;

  return (
    <div className="space-y-2">
      {/* Tabs */}
      <div className="flex gap-1.5 flex-wrap">
        {TABS.map((tab) => {
          const disabled = tab.id !== "phase" && !hasRaw;
          return (
            <button
              key={tab.id}
              onClick={() => !disabled && setActiveTab(tab.id)}
              disabled={disabled}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                activeTab === tab.id
                  ? "bg-space-accent/20 border-space-accent text-space-accent"
                  : disabled
                  ? "bg-space-bg/20 border-space-border text-space-text-dim/40 cursor-not-allowed"
                  : "bg-space-bg/40 border-space-border text-space-text-dim hover:text-space-text hover:border-space-text-dim"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Canvas chart */}
      <div ref={containerRef} className="w-full">
        <canvas ref={canvasRef} className="rounded-lg" />
      </div>
    </div>
  );
}
