"use client";

import { useMemo, useRef, useEffect, useState, useCallback } from "react";
import { Planet, PlanetType } from "@/lib/types";
import { PLANET_TYPE_LABELS, PLANET_TYPE_COLORS } from "@/lib/planet-types";

interface MassRadiusChartProps {
  planets: Planet[];
}

const TYPES_TO_SHOW: PlanetType[] = [
  "earth-like",
  "super-earth",
  "neptune-like",
  "gas-giant",
  "hot-jupiter",
  "sub-earth",
];

interface DataPoint {
  x: number; // log10(mass)
  y: number; // radius
  name: string;
  mass: number;
  radius: number;
  type: PlanetType;
}

const MARGIN = { top: 20, right: 20, bottom: 45, left: 55 };
const X_DOMAIN: [number, number] = [-2, 5];
const Y_DOMAIN: [number, number] = [0.1, 30];

function mapX(val: number, width: number): number {
  const plotW = width - MARGIN.left - MARGIN.right;
  return MARGIN.left + ((val - X_DOMAIN[0]) / (X_DOMAIN[1] - X_DOMAIN[0])) * plotW;
}

function mapY(val: number, height: number): number {
  const plotH = height - MARGIN.top - MARGIN.bottom;
  const logMin = Math.log10(Y_DOMAIN[0]);
  const logMax = Math.log10(Y_DOMAIN[1]);
  const logVal = Math.log10(val);
  return MARGIN.top + plotH - ((logVal - logMin) / (logMax - logMin)) * plotH;
}

function unmapX(px: number, width: number): number {
  const plotW = width - MARGIN.left - MARGIN.right;
  return X_DOMAIN[0] + ((px - MARGIN.left) / plotW) * (X_DOMAIN[1] - X_DOMAIN[0]);
}

function unmapY(px: number, height: number): number {
  const plotH = height - MARGIN.top - MARGIN.bottom;
  const logMin = Math.log10(Y_DOMAIN[0]);
  const logMax = Math.log10(Y_DOMAIN[1]);
  const logVal = logMin + ((MARGIN.top + plotH - px) / plotH) * (logMax - logMin);
  return Math.pow(10, logVal);
}

export function MassRadiusChart({ planets }: MassRadiusChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 400 });
  const [tooltip, setTooltip] = useState<{ x: number; y: number; point: DataPoint } | null>(null);

  const data = useMemo<DataPoint[]>(() => {
    return planets
      .filter((p) => p.mass && p.radius && p.mass > 0)
      .map((p) => ({
        x: Math.log10(p.mass!),
        y: p.radius!,
        name: p.name,
        mass: p.mass!,
        radius: p.radius!,
        type: p.type,
      }));
  }, [planets]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new ResizeObserver((entries) => {
      const { width } = entries[0].contentRect;
      if (width > 0) setSize({ width, height: 400 });
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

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
    ctx.clearRect(0, 0, width, height);

    // Grid lines
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    // X grid
    for (let v = X_DOMAIN[0]; v <= X_DOMAIN[1]; v++) {
      const x = mapX(v, width);
      ctx.beginPath();
      ctx.moveTo(x, MARGIN.top);
      ctx.lineTo(x, height - MARGIN.bottom);
      ctx.stroke();
    }
    // Y grid (log scale)
    const yTicks = [0.1, 0.3, 1, 3, 10, 30];
    for (const v of yTicks) {
      const y = mapY(v, height);
      ctx.beginPath();
      ctx.moveTo(MARGIN.left, y);
      ctx.lineTo(width - MARGIN.right, y);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Draw points by type
    for (const type of TYPES_TO_SHOW) {
      const color = PLANET_TYPE_COLORS[type].color;
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.7;
      for (const d of data) {
        if (d.type !== type) continue;
        const px = mapX(d.x, width);
        const py = mapY(d.y, height);
        ctx.beginPath();
        ctx.arc(px, py, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // Axes labels
    ctx.fillStyle = "#94a3b8";
    ctx.font = "11px ui-monospace, monospace";
    ctx.textAlign = "center";
    // X ticks
    for (let v = X_DOMAIN[0]; v <= X_DOMAIN[1]; v++) {
      const x = mapX(v, width);
      ctx.fillText(String(v), x, height - MARGIN.bottom + 15);
    }
    // Y ticks
    ctx.textAlign = "right";
    for (const v of yTicks) {
      const y = mapY(v, height);
      ctx.fillText(String(v), MARGIN.left - 8, y + 4);
    }
    // Axis labels
    ctx.fillStyle = "#94a3b8";
    ctx.font = "12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("log\u2081\u2080(Mass / Earth)", width / 2, height - 5);
    ctx.save();
    ctx.translate(14, height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText("Radius (Earth)", 0, 0);
    ctx.restore();
  }, [data, size]);

  useEffect(() => {
    draw();
  }, [draw]);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas || size.width === 0) return;
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      // Find nearest point within 8px
      let nearest: DataPoint | null = null;
      let minDist = 64; // 8px squared
      for (const d of data) {
        const px = mapX(d.x, size.width);
        const py = mapY(d.y, size.height);
        const dist = (mx - px) ** 2 + (my - py) ** 2;
        if (dist < minDist) {
          minDist = dist;
          nearest = d;
        }
      }

      if (nearest) {
        setTooltip({ x: e.clientX - rect.left, y: e.clientY - rect.top, point: nearest });
      } else {
        setTooltip(null);
      }
    },
    [data, size]
  );

  return (
    <div ref={containerRef} className="relative w-full" style={{ height: 400 }}>
      <canvas
        ref={canvasRef}
        style={{ width: size.width, height: size.height }}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setTooltip(null)}
      />
      {/* Legend */}
      <div className="absolute top-2 right-4 flex flex-wrap gap-x-3 gap-y-1 text-[10px]">
        {TYPES_TO_SHOW.map((type) => (
          <div key={type} className="flex items-center gap-1">
            <div
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: PLANET_TYPE_COLORS[type].color }}
            />
            <span className="text-space-text-dim">{PLANET_TYPE_LABELS[type]}</span>
          </div>
        ))}
      </div>
      {/* Tooltip */}
      {tooltip && (
        <div
          className="absolute pointer-events-none bg-space-surface border border-space-border rounded-lg px-3 py-2 text-xs z-10"
          style={{
            left: tooltip.x + 12,
            top: tooltip.y - 10,
            transform: tooltip.x > size.width - 150 ? "translateX(-110%)" : undefined,
          }}
        >
          <p className="font-semibold text-space-text">{tooltip.point.name}</p>
          <p className="text-space-text-dim">Mass: {tooltip.point.mass.toFixed(2)} M&#8853;</p>
          <p className="text-space-text-dim">Radius: {tooltip.point.radius.toFixed(2)} R&#8853;</p>
        </div>
      )}
    </div>
  );
}
