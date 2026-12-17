"use client";

import { useMemo, useRef, useEffect, useState, useCallback } from "react";
import { Planet } from "@/lib/types";

interface TempRadiusChartProps {
  planets: Planet[];
}

interface DataPoint {
  x: number; // temperature
  y: number; // radius
  name: string;
  temp: number;
  radius: number;
  habScore: number | null;
  esi: number | null;
}

const MARGIN_DESKTOP = { top: 28, right: 20, bottom: 45, left: 55 };
const MARGIN_MOBILE = { top: 28, right: 20, bottom: 38, left: 45 };
const X_DOMAIN: [number, number] = [100, 10000]; // log scale
const Y_DOMAIN: [number, number] = [0.1, 30]; // log scale

function getMargin(width: number) {
  return width < 500 ? MARGIN_MOBILE : MARGIN_DESKTOP;
}

function mapX(val: number, width: number): number {
  const M = getMargin(width);
  const plotW = width - M.left - M.right;
  const logMin = Math.log10(X_DOMAIN[0]);
  const logMax = Math.log10(X_DOMAIN[1]);
  return M.left + ((Math.log10(val) - logMin) / (logMax - logMin)) * plotW;
}

function mapY(val: number, height: number, width: number): number {
  const M = getMargin(width);
  const plotH = height - M.top - M.bottom;
  const logMin = Math.log10(Y_DOMAIN[0]);
  const logMax = Math.log10(Y_DOMAIN[1]);
  return M.top + plotH - ((Math.log10(val) - logMin) / (logMax - logMin)) * plotH;
}

export function TempRadiusChart({ planets }: TempRadiusChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 400 });
  const [tooltip, setTooltip] = useState<{ x: number; y: number; point: DataPoint } | null>(null);

  const data = useMemo<DataPoint[]>(() => {
    return planets
      .filter((p) => p.temperature && p.radius && p.temperature > 0 && p.radius > 0)
      .map((p) => ({
        x: p.temperature!,
        y: p.radius!,
        name: p.name,
        temp: p.temperature!,
        radius: p.radius!,
        habScore: p.habScore,
        esi: p.esi,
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
    const isMobile = width < 500;
    const M = getMargin(width);
    ctx.clearRect(0, 0, width, height);

    // Grid lines
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    const xTicks = [100, 200, 500, 1000, 2000, 5000, 10000];
    for (const v of xTicks) {
      const x = mapX(v, width);
      ctx.beginPath();
      ctx.moveTo(x, M.top);
      ctx.lineTo(x, height - M.bottom);
      ctx.stroke();
    }
    const yTicks = [0.1, 0.3, 1, 3, 10, 30];
    for (const v of yTicks) {
      const y = mapY(v, height, width);
      ctx.beginPath();
      ctx.moveTo(M.left, y);
      ctx.lineTo(width - M.right, y);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Habitable Zone rectangle (200-330K, 0.5-2.0 Re)
    const hzX1 = mapX(200, width);
    const hzX2 = mapX(330, width);
    const hzY1 = mapY(2.0, height, width);
    const hzY2 = mapY(0.5, height, width);
    // Fill
    ctx.fillStyle = "rgba(34, 197, 94, 0.15)";
    ctx.fillRect(hzX1, hzY1, hzX2 - hzX1, hzY2 - hzY1);
    // Border
    ctx.strokeStyle = "rgba(74, 222, 128, 0.5)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(hzX1, hzY1, hzX2 - hzX1, hzY2 - hzY1);
    ctx.setLineDash([]);
    ctx.lineWidth = 1;

    // Earth reference marker (255K, 1.0 R⊕)
    const earthX = mapX(255, width);
    const earthY = mapY(1.0, height, width);
    ctx.save();
    ctx.shadowColor = "rgba(74, 222, 128, 0.6)";
    ctx.shadowBlur = 8;
    ctx.fillStyle = "#4ade80";
    ctx.beginPath();
    ctx.arc(earthX, earthY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(earthX, earthY, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1;

    // Draw points
    ctx.fillStyle = "#6366f1";
    ctx.globalAlpha = 0.5;
    for (const d of data) {
      if (d.x < X_DOMAIN[0] || d.x > X_DOMAIN[1]) continue;
      if (d.y < Y_DOMAIN[0] || d.y > Y_DOMAIN[1]) continue;
      const px = mapX(d.x, width);
      const py = mapY(d.y, height, width);
      ctx.beginPath();
      ctx.arc(px, py, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Axes labels
    const tickFont = isMobile ? 9 : 11;
    ctx.fillStyle = "#94a3b8";
    ctx.font = `${tickFont}px ui-monospace, monospace`;
    ctx.textAlign = "center";
    for (const v of xTicks) {
      const x = mapX(v, width);
      ctx.fillText(v >= 1000 ? `${v / 1000}k` : String(v), x, height - M.bottom + 15);
    }
    ctx.textAlign = "right";
    for (const v of yTicks) {
      const y = mapY(v, height, width);
      ctx.fillText(String(v), M.left - 8, y + 4);
    }
    ctx.fillStyle = "#94a3b8";
    ctx.font = `${isMobile ? 10 : 12}px sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText("Eq. Temperature (K)", width / 2, height - (isMobile ? 2 : 5));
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

      // Check Earth marker first
      const earthPx = mapX(255, size.width);
      const earthPy = mapY(1.0, size.height, size.width);
      const earthDist = (mx - earthPx) ** 2 + (my - earthPy) ** 2;
      if (earthDist < 144) {
        setTooltip({
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
          point: { x: 255, y: 1.0, name: "Earth (reference)", temp: 255, radius: 1.0, habScore: null, esi: null },
        });
        return;
      }

      let nearest: DataPoint | null = null;
      let minDist = 64;
      for (const d of data) {
        if (d.x < X_DOMAIN[0] || d.x > X_DOMAIN[1]) continue;
        if (d.y < Y_DOMAIN[0] || d.y > Y_DOMAIN[1]) continue;
        const px = mapX(d.x, size.width);
        const py = mapY(d.y, size.height, size.width);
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
    <div ref={containerRef} className="relative w-full" style={{ height: 420 }}>
      <canvas
        ref={canvasRef}
        style={{ width: size.width, height: size.height }}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setTooltip(null)}
      />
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
          <p className="text-space-text-dim">Temp: {tooltip.point.temp} K</p>
          <p className="text-space-text-dim">Radius: {tooltip.point.radius.toFixed(2)} R&#8853;</p>
          {tooltip.point.habScore != null && tooltip.point.habScore > 0 && (
            <p className="text-space-success">Hab Score: {tooltip.point.habScore}</p>
          )}
        </div>
      )}
    </div>
  );
}
