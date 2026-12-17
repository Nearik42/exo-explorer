"use client";

import { useRef, useEffect, useState, useCallback, useMemo } from "react";

interface PhaseFluxData {
  phase: number[];
  flux: number[];
}

interface LightCurveData {
  planet: string;
  mission: string;
  period_days: number;
  transit_depth_pct?: number;
  description?: string;
  binned?: PhaseFluxData;
  preview?: PhaseFluxData;
  // Legacy fields (ignored if binned/preview exist)
  data_points?: number;
  raw?: { time: number[]; flux: number[] };
  folded?: PhaseFluxData;
}

interface LightCurveChartProps {
  data: LightCurveData;
  mode?: "full" | "preview" | "mini";
  transitDepth?: string;
}

type ViewMode = "zoomed" | "full-orbit";

// --- Fallback: client-side binning for old format ---
function binAndSmooth(phases: number[], fluxes: number[], numBins: number): { phase: number[]; flux: number[] } {
  const sorted = phases.map((p, i) => ({ p, f: fluxes[i] })).sort((a, b) => a.p - b.p);
  const pMin = sorted[0].p;
  const pMax = sorted[sorted.length - 1].p;
  const binWidth = (pMax - pMin) / numBins;
  const bins: number[][] = Array.from({ length: numBins }, () => []);

  for (const { p, f } of sorted) {
    const idx = Math.min(Math.floor((p - pMin) / binWidth), numBins - 1);
    bins[idx].push(f);
  }

  const result: { phase: number[]; flux: number[] } = { phase: [], flux: [] };
  for (let i = 0; i < numBins; i++) {
    if (bins[i].length === 0) continue;
    bins[i].sort((a, b) => a - b);
    const mid = Math.floor(bins[i].length / 2);
    const median = bins[i].length % 2 === 0 ? (bins[i][mid - 1] + bins[i][mid]) / 2 : bins[i][mid];
    result.phase.push(pMin + (i + 0.5) * binWidth);
    result.flux.push(median);
  }

  // Moving average smooth (window=3)
  const smoothed = [...result.flux];
  for (let i = 1; i < smoothed.length - 1; i++) {
    smoothed[i] = (result.flux[i - 1] + result.flux[i] + result.flux[i + 1]) / 3;
  }
  result.flux = smoothed;
  return result;
}

// --- Get sorted points from phase/flux arrays ---
function getSortedPoints(data: PhaseFluxData): { phase: number; flux: number }[] {
  const points = data.phase.map((p, i) => ({ phase: p, flux: data.flux[i] }));
  points.sort((a, b) => a.phase - b.phase);
  return points;
}

// --- Transit Diagram (SVG above chart) ---
function TransitDiagram() {
  return (
    <div className="flex items-center justify-center gap-6 sm:gap-10 py-3">
      <div className="flex flex-col items-center gap-1">
        <svg width="56" height="56" viewBox="0 0 56 56">
          <circle cx="28" cy="28" r="22" fill="#facc15" opacity="0.85" />
          <circle cx="8" cy="28" r="6" fill="#1e293b" stroke="#334155" strokeWidth="1" />
        </svg>
        <span className="text-[10px] text-slate-400">Before transit</span>
      </div>
      <div className="flex flex-col items-center gap-1">
        <svg width="56" height="56" viewBox="0 0 56 56">
          <circle cx="28" cy="28" r="22" fill="#facc15" opacity="0.85" />
          <circle cx="28" cy="28" r="6" fill="#0f172a" stroke="#334155" strokeWidth="1" />
        </svg>
        <span className="text-[10px] text-cyan-400 font-medium">Planet blocks light</span>
      </div>
      <div className="flex flex-col items-center gap-1">
        <svg width="56" height="56" viewBox="0 0 56 56">
          <circle cx="28" cy="28" r="22" fill="#facc15" opacity="0.85" />
          <circle cx="48" cy="28" r="6" fill="#1e293b" stroke="#334155" strokeWidth="1" />
        </svg>
        <span className="text-[10px] text-slate-400">After transit</span>
      </div>
    </div>
  );
}

const MARGIN_DESKTOP = { top: 30, right: 20, bottom: 50, left: 65 };
const MARGIN_MOBILE = { top: 25, right: 15, bottom: 42, left: 52 };

function getMargin(width: number) {
  return width < 500 ? MARGIN_MOBILE : MARGIN_DESKTOP;
}

export function LightCurveChart({
  data,
  mode = "full",
  transitDepth,
}: LightCurveChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const chartHeight = mode === "mini" ? 150 : mode === "preview" ? 220 : 400;
  const [size, setSize] = useState({ width: 0, height: chartHeight });
  const [viewMode, setViewMode] = useState<ViewMode>("zoomed");
  const [tooltip, setTooltip] = useState<{
    x: number;
    y: number;
    xVal: number;
    yVal: number;
  } | null>(null);

  // Resolve transit depth label
  const depthLabel = useMemo(() => {
    if (transitDepth) return transitDepth;
    if (data.transit_depth_pct) return `${data.transit_depth_pct.toFixed(3)}%`;
    return "—";
  }, [transitDepth, data.transit_depth_pct]);

  // Resolve data sources with fallbacks
  const previewPoints = useMemo(() => {
    if (data.preview) return getSortedPoints(data.preview);
    // Fallback: bin folded data for preview
    if (data.folded) {
      const binned = binAndSmooth(data.folded.phase, data.folded.flux, 35);
      return getSortedPoints(binned);
    }
    return [];
  }, [data]);

  const binnedPoints = useMemo(() => {
    if (data.binned) return getSortedPoints(data.binned);
    // Fallback: bin folded data
    if (data.folded) {
      const binned = binAndSmooth(data.folded.phase, data.folded.flux, 80);
      return getSortedPoints(binned);
    }
    return [];
  }, [data]);

  // Draw a smooth line through points using quadratic bezier curves
  function drawSmoothLine(
    ctx: CanvasRenderingContext2D,
    screenPoints: { px: number; py: number }[]
  ) {
    if (screenPoints.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(screenPoints[0].px, screenPoints[0].py);

    if (screenPoints.length === 2) {
      ctx.lineTo(screenPoints[1].px, screenPoints[1].py);
    } else {
      for (let i = 0; i < screenPoints.length - 1; i++) {
        const curr = screenPoints[i];
        const next = screenPoints[i + 1];
        const cpx = (curr.px + next.px) / 2;
        const cpy = (curr.py + next.py) / 2;
        if (i === 0) {
          ctx.lineTo(cpx, cpy);
        } else {
          ctx.quadraticCurveTo(curr.px, curr.py, cpx, cpy);
        }
      }
      const last = screenPoints[screenPoints.length - 1];
      ctx.lineTo(last.px, last.py);
    }
  }

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || size.width === 0) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = size.width * dpr;
    canvas.height = size.height * dpr;
    ctx.scale(dpr, dpr);

    const { width, height } = size;
    const isMobile = width < 500;
    const isMini = mode === "mini";
    const isPreview = mode === "preview";
    const M = isMini
      ? { top: 12, right: 12, bottom: 12, left: 12 }
      : getMargin(width);
    ctx.clearRect(0, 0, width, height);

    const plotW = width - M.left - M.right;
    const plotH = height - M.top - M.bottom;

    // ==========================================
    // MINI / PREVIEW MODE — clean smooth line
    // ==========================================
    if (isMini || isPreview) {
      const points = previewPoints;
      if (points.length === 0) return;

      // Auto-scale Y tightly around data for dramatic dip
      let fMin = Infinity, fMax = -Infinity;
      for (const p of points) {
        if (p.flux < fMin) fMin = p.flux;
        if (p.flux > fMax) fMax = p.flux;
      }
      const dipDepth = fMax - fMin || 0.0001;
      const yPad = dipDepth * 0.2;
      const yMin = fMin - yPad;
      const yMax = fMax + yPad;
      const xMin = points[0].phase;
      const xMax = points[points.length - 1].phase;

      const mx = (v: number) => M.left + ((v - xMin) / (xMax - xMin)) * plotW;
      const my = (v: number) => M.top + plotH - ((v - yMin) / (yMax - yMin)) * plotH;

      const screenPts = points.map(p => ({ px: mx(p.phase), py: my(p.flux) }));

      // Gradient fill below the line
      const gradient = ctx.createLinearGradient(0, M.top, 0, M.top + plotH);
      gradient.addColorStop(0, "rgba(34, 211, 238, 0.25)");
      gradient.addColorStop(1, "rgba(34, 211, 238, 0.0)");
      ctx.fillStyle = gradient;
      drawSmoothLine(ctx, screenPts);
      ctx.lineTo(screenPts[screenPts.length - 1].px, M.top + plotH);
      ctx.lineTo(screenPts[0].px, M.top + plotH);
      ctx.closePath();
      ctx.fill();

      // Glow effect (wide, subtle)
      ctx.strokeStyle = "rgba(34, 211, 238, 0.2)";
      ctx.lineWidth = isMini ? 6 : 8;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      drawSmoothLine(ctx, screenPts);
      ctx.stroke();

      // Main line — thick, bright cyan
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = isMini ? 3 : 3;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      drawSmoothLine(ctx, screenPts);
      ctx.stroke();

      // Preview mode gets minimal axes
      if (isPreview) {
        // Grid lines
        ctx.strokeStyle = "#1e293b";
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        const xTickCount = 5;
        const xStep = (xMax - xMin) / xTickCount;
        for (let i = 0; i <= xTickCount; i++) {
          const x = mx(xMin + i * xStep);
          ctx.beginPath();
          ctx.moveTo(x, M.top);
          ctx.lineTo(x, height - M.bottom);
          ctx.stroke();
        }
        const yTickCount = 4;
        const yStep = (yMax - yMin) / yTickCount;
        for (let i = 0; i <= yTickCount; i++) {
          const y = my(yMin + i * yStep);
          ctx.beginPath();
          ctx.moveTo(M.left, y);
          ctx.lineTo(width - M.right, y);
          ctx.stroke();
        }
        ctx.setLineDash([]);

        // Tick labels
        const tickFont = isMobile ? 9 : 11;
        ctx.fillStyle = "#94a3b8";
        ctx.font = `${tickFont}px ui-monospace, monospace`;
        ctx.textAlign = "center";
        for (let i = 0; i <= xTickCount; i++) {
          const v = xMin + i * xStep;
          ctx.fillText(v.toFixed(2), mx(v), height - M.bottom + 12);
        }
        ctx.textAlign = "right";
        for (let i = 0; i <= yTickCount; i++) {
          const v = yMin + i * yStep;
          ctx.fillText(v.toFixed(4), M.left - 6, my(v) + 4);
        }
      }

      return;
    }

    // ==========================================
    // FULL MODE — detailed chart with annotations
    // ==========================================
    const points = binnedPoints;
    if (points.length === 0) return;

    const isZoomed = viewMode === "zoomed";

    // Filter points to view range
    const phaseMin = isZoomed ? -0.1 : -0.5;
    const phaseMax = isZoomed ? 0.1 : 0.5;
    const viewPoints = points.filter(p => p.phase >= phaseMin && p.phase <= phaseMax);
    if (viewPoints.length === 0) return;

    // Compute Y range — tight around data for dramatic dip
    let fMin = Infinity, fMax = -Infinity;
    for (const p of viewPoints) {
      if (p.flux < fMin) fMin = p.flux;
      if (p.flux > fMax) fMax = p.flux;
    }

    let yMin: number, yMax: number;
    if (isZoomed) {
      const dipDepth = fMax - fMin || 0.0001;
      yMin = fMin - dipDepth * 0.3;
      yMax = fMax + dipDepth * 0.5;
    } else {
      const range = fMax - fMin || 0.0001;
      yMin = fMin - range * 0.15;
      yMax = fMax + range * 0.15;
    }

    const mx = (v: number) => M.left + ((v - phaseMin) / (phaseMax - phaseMin)) * plotW;
    const my = (v: number) => M.top + plotH - ((v - yMin) / (yMax - yMin)) * plotH;

    // Grid lines
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    const xTickCount = isMobile ? 5 : 8;
    const xStep = (phaseMax - phaseMin) / xTickCount;
    for (let i = 0; i <= xTickCount; i++) {
      const x = mx(phaseMin + i * xStep);
      ctx.beginPath();
      ctx.moveTo(x, M.top);
      ctx.lineTo(x, height - M.bottom);
      ctx.stroke();
    }
    const yTickCount = 5;
    const yStep = (yMax - yMin) / yTickCount;
    for (let i = 0; i <= yTickCount; i++) {
      const y = my(yMin + i * yStep);
      ctx.beginPath();
      ctx.moveTo(M.left, y);
      ctx.lineTo(width - M.right, y);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Transit region highlight (subtle)
    if (isZoomed) {
      const trHalf = 0.03;
      const trX1 = mx(-trHalf);
      const trX2 = mx(trHalf);
      ctx.fillStyle = "rgba(34, 211, 238, 0.03)";
      ctx.fillRect(trX1, M.top, trX2 - trX1, plotH);
      ctx.strokeStyle = "rgba(34, 211, 238, 0.12)";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(trX1, M.top);
      ctx.lineTo(trX1, height - M.bottom);
      ctx.moveTo(trX2, M.top);
      ctx.lineTo(trX2, height - M.bottom);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // "Normal" baseline at max flux
    const baselineFlux = fMax;
    const baseY = my(baselineFlux);
    ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(M.left, baseY);
    ctx.lineTo(width - M.right, baseY);
    ctx.stroke();
    ctx.setLineDash([]);

    // "Normal" label
    ctx.fillStyle = "#94a3b8";
    ctx.font = `${isMobile ? 9 : 11}px sans-serif`;
    ctx.textAlign = "right";
    ctx.fillText("Normal", width - M.right - 6, baseY - 7);

    // Smooth line through binned data
    const screenPts = viewPoints.map(p => ({ px: mx(p.phase), py: my(p.flux) }));

    // Gradient fill
    const gradient = ctx.createLinearGradient(0, M.top, 0, M.top + plotH);
    gradient.addColorStop(0, "rgba(34, 211, 238, 0.12)");
    gradient.addColorStop(1, "rgba(34, 211, 238, 0.0)");
    ctx.fillStyle = gradient;
    drawSmoothLine(ctx, screenPts);
    ctx.lineTo(screenPts[screenPts.length - 1].px, M.top + plotH);
    ctx.lineTo(screenPts[0].px, M.top + plotH);
    ctx.closePath();
    ctx.fill();

    // Glow
    ctx.strokeStyle = "rgba(34, 211, 238, 0.2)";
    ctx.lineWidth = 6;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    drawSmoothLine(ctx, screenPts);
    ctx.stroke();

    // Main line
    ctx.strokeStyle = "#22d3ee";
    ctx.lineWidth = 2.5;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    drawSmoothLine(ctx, screenPts);
    ctx.stroke();

    // Annotations (zoomed view only)
    if (isZoomed && viewPoints.length > 0) {
      // Find the dip minimum
      let dipFlux = Infinity;
      for (const p of viewPoints) {
        if (p.flux < dipFlux) dipFlux = p.flux;
      }
      const centerX = mx(0);
      const dipY = my(dipFlux);

      // Compute actual transit depth
      const actualDepth = ((fMax - dipFlux) / fMax) * 100;
      const depthText = `Transit: -${actualDepth.toFixed(2)}%`;

      // Arrow pointing down to dip
      const arrowStartY = Math.max(dipY - 45, M.top + 20);
      const arrowEndY = dipY - 8;

      ctx.strokeStyle = "#f97316";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(centerX, arrowStartY);
      ctx.lineTo(centerX, arrowEndY);
      ctx.stroke();

      // Arrowhead
      ctx.fillStyle = "#f97316";
      ctx.beginPath();
      ctx.moveTo(centerX - 5, arrowEndY - 6);
      ctx.lineTo(centerX, arrowEndY);
      ctx.lineTo(centerX + 5, arrowEndY - 6);
      ctx.fill();

      // Depth label badge
      ctx.font = `bold ${isMobile ? 10 : 12}px sans-serif`;
      const textW = ctx.measureText(depthText).width;
      const badgeX = centerX - textW / 2 - 8;
      const badgeY = arrowStartY - 24;
      const badgeW = textW + 16;
      const badgeH = 22;

      ctx.fillStyle = "rgba(249, 115, 22, 0.15)";
      ctx.beginPath();
      ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 6);
      ctx.fill();
      ctx.strokeStyle = "rgba(249, 115, 22, 0.4)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 6);
      ctx.stroke();

      ctx.fillStyle = "#fb923c";
      ctx.textAlign = "center";
      ctx.fillText(depthText, centerX, badgeY + 15);

      // Small planet+star icon at dip bottom
      const iconY = dipY + 2;
      ctx.fillStyle = "rgba(250, 204, 21, 0.6)";
      ctx.beginPath();
      ctx.arc(centerX, iconY, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(centerX, iconY, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.arc(centerX, iconY, 3.5, 0, Math.PI * 2);
      ctx.stroke();

      // Phase region labels
      ctx.font = `${isMobile ? 9 : 10}px sans-serif`;
      ctx.fillStyle = "#64748b";
      ctx.textAlign = "left";
      ctx.fillText("Before transit", M.left + 8, height - M.bottom - 8);
      ctx.textAlign = "center";
      ctx.fillStyle = "#22d3ee";
      ctx.fillText("Planet in front of star", centerX, height - M.bottom - 8);
      ctx.textAlign = "right";
      ctx.fillStyle = "#64748b";
      ctx.fillText("After transit", width - M.right - 8, height - M.bottom - 8);
    }

    // Axes tick labels
    const tickFont = isMobile ? 9 : 11;
    ctx.fillStyle = "#94a3b8";
    ctx.font = `${tickFont}px ui-monospace, monospace`;
    ctx.textAlign = "center";
    for (let i = 0; i <= xTickCount; i++) {
      const v = phaseMin + i * xStep;
      ctx.fillText(v.toFixed(isZoomed ? 3 : 2), mx(v), height - M.bottom + 15);
    }
    ctx.textAlign = "right";
    for (let i = 0; i <= yTickCount; i++) {
      const v = yMin + i * yStep;
      ctx.fillText(v.toFixed(4), M.left - 6, my(v) + 4);
    }

    // Axis labels
    ctx.fillStyle = "#94a3b8";
    ctx.font = `${isMobile ? 10 : 12}px sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("Orbital Phase", width / 2, height - (isMobile ? 2 : 5));
    ctx.save();
    ctx.translate(14, height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText("Normalized Flux", 0, 0);
    ctx.restore();
  }, [size, viewMode, mode, previewPoints, binnedPoints]);

  useEffect(() => {
    draw();
  }, [draw]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new ResizeObserver((entries) => {
      const { width } = entries[0].contentRect;
      if (width > 0) setSize({ width, height: chartHeight });
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, [chartHeight]);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (mode === "mini") return;
      const canvas = canvasRef.current;
      if (!canvas || size.width === 0) return;
      const rect = canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      const M = mode === "preview" ? getMargin(size.width) : getMargin(size.width);
      if (
        mouseX < M.left ||
        mouseX > size.width - M.right ||
        mouseY < M.top ||
        mouseY > size.height - M.bottom
      ) {
        setTooltip(null);
        return;
      }

      const points = mode === "preview" ? previewPoints : binnedPoints;
      const isZoomed = viewMode === "zoomed";
      const phaseMin = mode === "preview"
        ? (points.length > 0 ? points[0].phase : -0.5)
        : (isZoomed ? -0.1 : -0.5);
      const phaseMax = mode === "preview"
        ? (points.length > 0 ? points[points.length - 1].phase : 0.5)
        : (isZoomed ? 0.1 : 0.5);

      let fMin = Infinity, fMax = -Infinity;
      for (const p of points) {
        if (p.phase < phaseMin || p.phase > phaseMax) continue;
        if (p.flux < fMin) fMin = p.flux;
        if (p.flux > fMax) fMax = p.flux;
      }
      const dipDepth = fMax - fMin || 0.0001;
      const yMin = fMin - dipDepth * 0.3;
      const yMax = fMax + dipDepth * 0.5;

      const plotW = size.width - M.left - M.right;
      const plotH = size.height - M.top - M.bottom;
      const toX = (val: number) => M.left + ((val - phaseMin) / (phaseMax - phaseMin)) * plotW;
      const toY = (val: number) => M.top + plotH - ((val - yMin) / (yMax - yMin)) * plotH;

      let nearest: { phase: number; flux: number } | null = null;
      let minDist = 400;
      for (const p of points) {
        if (p.phase < phaseMin || p.phase > phaseMax) continue;
        const px = toX(p.phase);
        const py = toY(p.flux);
        const dist = (mouseX - px) ** 2 + (mouseY - py) ** 2;
        if (dist < minDist) {
          minDist = dist;
          nearest = p;
        }
      }

      if (nearest) {
        setTooltip({ x: mouseX, y: mouseY, xVal: nearest.phase, yVal: nearest.flux });
      } else {
        setTooltip(null);
      }
    },
    [size, mode, viewMode, previewPoints, binnedPoints]
  );

  return (
    <div className="space-y-2">
      {/* Transit Diagram — full mode, zoomed view */}
      {mode === "full" && viewMode === "zoomed" && <TransitDiagram />}

      {/* View mode tabs — full mode only */}
      {mode === "full" && (
        <div className="flex gap-1 bg-space-bg/60 rounded-lg p-1 w-fit">
          <button
            onClick={() => {
              setViewMode("zoomed");
              setTooltip(null);
            }}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              viewMode === "zoomed"
                ? "bg-cyan-600 text-white"
                : "text-space-text-dim hover:text-space-text"
            }`}
          >
            Transit Close-up
          </button>
          <button
            onClick={() => {
              setViewMode("full-orbit");
              setTooltip(null);
            }}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              viewMode === "full-orbit"
                ? "bg-cyan-600 text-white"
                : "text-space-text-dim hover:text-space-text"
            }`}
          >
            Full Orbit
          </button>
        </div>
      )}

      <div
        ref={containerRef}
        className="relative w-full"
        style={{ height: chartHeight + (mode === "mini" ? 0 : 20) }}
      >
        <canvas
          ref={canvasRef}
          style={{ width: size.width, height: size.height }}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setTooltip(null)}
        />
        {tooltip && mode !== "mini" && (
          <div
            className="absolute pointer-events-none bg-space-surface border border-space-border rounded-lg px-3 py-2 text-xs z-10"
            style={{
              left: tooltip.x + 12,
              top: tooltip.y - 10,
              transform:
                tooltip.x > size.width - 160 ? "translateX(-110%)" : undefined,
            }}
          >
            <p className="text-space-text-dim">
              Phase:{" "}
              <span className="text-space-text font-mono">
                {tooltip.xVal.toFixed(4)}
              </span>
            </p>
            <p className="text-space-text-dim">
              Flux:{" "}
              <span className="text-space-text font-mono">
                {tooltip.yVal.toFixed(6)}
              </span>
            </p>
          </div>
        )}
      </div>

      {/* Explanatory text */}
      {mode === "full" && viewMode === "zoomed" && (
        <p className="text-xs text-space-text-dim leading-relaxed bg-space-bg/40 border border-space-border/30 rounded-lg px-3 py-2">
          This zoomed view shows the averaged transit shape. The bright cyan line
          is the median of many measurements, revealing the clean dip
          caused by the planet crossing its star.
        </p>
      )}

      {/* Metadata */}
      {mode === "full" && (
        <div className="flex flex-wrap gap-3 text-xs text-space-text-dim">
          <span>
            Mission: <span className="text-space-text">{data.mission}</span>
          </span>
          <span>
            Period:{" "}
            <span className="text-space-text">
              {data.period_days.toFixed(4)} days
            </span>
          </span>
          {data.transit_depth_pct && (
            <span>
              Transit depth:{" "}
              <span className="text-space-text">
                {data.transit_depth_pct.toFixed(3)}%
              </span>
            </span>
          )}
        </div>
      )}
    </div>
  );
}
