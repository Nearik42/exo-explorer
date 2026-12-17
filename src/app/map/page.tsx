"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import { starColor } from "@/lib/starmap-utils";
import dynamic from "next/dynamic";
import type { StarMapSystem } from "@/app/api/starmap/route";

const SpaceView3D = dynamic(() => import("./SpaceView3D"), { ssr: false });
const MilkyWayMapComponent = dynamic(
  () => import("@/components/galaxy/MilkyWayMap").then(m => ({ default: m.MilkyWayMap })),
  { ssr: false }
);

type ViewMode = "3d" | "sky" | "galactic";

const TYPE_COLORS: Record<string, string> = {
  "earth-like": "bg-emerald-400/80",
  "super-earth": "bg-green-400/80",
  "neptune-like": "bg-blue-400/80",
  "gas-giant": "bg-orange-400/80",
  "hot-jupiter": "bg-red-400/80",
  "sub-earth": "bg-gray-400/80",
};

export default function StarMapPage() {
  const [systems, setSystems] = useState<StarMapSystem[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<ViewMode>("sky");
  const [selected, setSelected] = useState<StarMapSystem | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    setIsMobile(window.innerWidth < 768);
  }, []);

  useEffect(() => {
    fetch("/api/starmap")
      .then((r) => r.json())
      .then((data) => {
        // Sort by distance, take nearest 1000
        const sorted = (data.systems as StarMapSystem[])
          .sort((a, b) => a.distance - b.distance)
          .slice(0, 1000);
        setSystems(sorted);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const handleSelect = useCallback((sys: StarMapSystem | null) => {
    setSelected(sys);
  }, []);

  if (loading) {
    return (
      <div className="-mx-4 sm:-mx-6 lg:-mx-8 -my-6 flex items-center justify-center" style={{ height: "calc(100vh - 64px)" }}>
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 text-space-cyan animate-spin" />
          <p className="text-space-text-dim text-sm">Loading star systems...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="-mx-4 sm:-mx-6 lg:-mx-8 -my-6 relative" style={{ height: "calc(100vh - 64px)" }}>
      {/* Top-left: back + title */}
      <div className="absolute top-4 left-4 z-20 flex items-center gap-3">
        <Link
          href="/"
          className="flex items-center gap-2 px-3 py-2 rounded-lg bg-space-bg/70 backdrop-blur border border-space-border text-space-text-dim hover:text-space-text transition-colors text-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="hidden sm:inline">Back</span>
        </Link>
        <h1 className="text-lg font-bold text-space-text bg-space-bg/70 backdrop-blur px-3 py-2 rounded-lg border border-space-border">
          ExoExplorer Star Map
        </h1>
        <span className="text-xs text-space-text-dim bg-space-bg/70 backdrop-blur px-2 py-1 rounded border border-space-border">
          {systems.length} systems
        </span>
      </div>

      {/* Top-right: view selector */}
      <div className="absolute top-4 right-4 z-20 flex rounded-lg border border-space-border bg-space-bg/70 backdrop-blur overflow-hidden">
        {(
          [
            { key: "3d", label: "3D Space", mobileHide: isMobile },
            { key: "sky", label: "Sky Map" },
            { key: "galactic", label: "Galactic" },
          ] as { key: ViewMode; label: string; mobileHide?: boolean }[]
        )
          .filter((v) => !v.mobileHide)
          .map((v) => (
            <button
              key={v.key}
              onClick={() => { setView(v.key); setSelected(null); }}
              className={cn(
                "px-3 py-2 text-sm font-medium transition-all",
                view === v.key
                  ? "bg-space-accent/30 text-space-cyan"
                  : "text-space-text-dim hover:text-space-text hover:bg-space-surface-light/30"
              )}
            >
              {v.label}
            </button>
          ))}
      </div>

      {/* Visualization */}
      <div className="absolute inset-0 bg-space-bg">
        {view === "3d" && !isMobile ? (
          <SpaceView3D systems={systems} onSelect={handleSelect} selected={selected} />
        ) : view === "sky" ? (
          <SkyMapView systems={systems} onSelect={handleSelect} selected={selected} />
        ) : (
          <MilkyWayMapComponent
            mode="full"
            systems={systems}
            interactive={true}
            className="absolute inset-0"
          />
        )}
      </div>

      {/* Info panel */}
      {selected && <InfoPanel system={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

// ─── SKY MAP (2D RA/Dec) ─────────────────────────────────────────────
function SkyMapView({
  systems,
  onSelect,
  selected,
}: {
  systems: StarMapSystem[];
  onSelect: (s: StarMapSystem | null) => void;
  selected: StarMapSystem | null;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<{ sys: StarMapSystem; x: number; y: number } | null>(null);
  const [habitableOnly, setHabitableOnly] = useState(true);

  // Pan/zoom state
  const viewRef = useRef({ offsetX: 0, offsetY: 0, scale: 1 });
  const dragRef = useRef<{ startX: number; startY: number; startOX: number; startOY: number } | null>(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    canvas.width = rect.width * devicePixelRatio;
    canvas.height = rect.height * devicePixelRatio;
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.scale(devicePixelRatio, devicePixelRatio);
    const w = rect.width;
    const h = rect.height;
    const v = viewRef.current;

    ctx.fillStyle = "#0a0a1a";
    ctx.fillRect(0, 0, w, h);

    const toScreenX = (ra: number) => ((ra / 360) * w * v.scale) + v.offsetX;
    const toScreenY = (dec: number) => ((1 - (dec + 90) / 180) * h * v.scale) + v.offsetY;

    // Grid
    ctx.strokeStyle = "rgba(100, 116, 139, 0.15)";
    ctx.lineWidth = 1;
    for (let ra = 0; ra <= 360; ra += 30) {
      const x = toScreenX(ra);
      ctx.beginPath();
      ctx.moveTo(x, toScreenY(-90));
      ctx.lineTo(x, toScreenY(90));
      ctx.stroke();
    }
    for (let dec = -90; dec <= 90; dec += 30) {
      const y = toScreenY(dec);
      ctx.beginPath();
      ctx.moveTo(toScreenX(0), y);
      ctx.lineTo(toScreenX(360), y);
      ctx.stroke();
    }

    // Grid labels
    ctx.fillStyle = "rgba(148, 163, 184, 0.5)";
    ctx.font = "11px Inter, sans-serif";
    for (let ra = 0; ra < 360; ra += 30) {
      const x = toScreenX(ra);
      ctx.fillText(`${ra / 15}h`, x + 3, toScreenY(90) + 14);
    }
    for (let dec = -60; dec <= 60; dec += 30) {
      const y = toScreenY(dec);
      ctx.fillText(`${dec > 0 ? "+" : ""}${dec}°`, toScreenX(0) + 3, y - 4);
    }

    // Stars
    for (const sys of systems) {
      const x = toScreenX(sys.ra);
      const y = toScreenY(sys.dec);
      if (x < -20 || x > w + 20 || y < -20 || y > h + 20) continue;

      const r = Math.max(2, Math.log(sys.planetCount + 1) * 3);
      const color = starColor(sys.starTemp);
      const dimmed = habitableOnly && !sys.hasHabitable;

      if (dimmed) ctx.globalAlpha = 0.15;

      if (sys.hasHabitable) {
        ctx.beginPath();
        ctx.arc(x, y, r + 4, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(34, 211, 238, 0.15)";
        ctx.fill();
        ctx.strokeStyle = "rgba(34, 211, 238, 0.4)";
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();

      if (selected && selected.hostname === sys.hostname) {
        ctx.strokeStyle = "#22d3ee";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      if (dimmed) ctx.globalAlpha = 1;
    }

    // Kepler Field label — RA≈290°, Dec≈45°
    const keplerX = toScreenX(290);
    const keplerY = toScreenY(45);
    ctx.strokeStyle = "rgba(34, 211, 238, 0.4)";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.strokeRect(keplerX - 40, keplerY - 30, 80, 60);
    ctx.setLineDash([]);
    // Label
    ctx.fillStyle = "#22d3ee";
    ctx.font = "bold 11px Inter, sans-serif";
    ctx.fillText("Kepler Field", keplerX - 38, keplerY - 35);
  }, [systems, selected, habitableOnly]);

  useEffect(() => {
    draw();
    const handleResize = () => draw();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [draw]);

  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault();
      const v = viewRef.current;
      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
      const newScale = Math.max(0.5, Math.min(10, v.scale * factor));
      const scaleChange = newScale / v.scale;

      v.offsetX = mouseX - scaleChange * (mouseX - v.offsetX);
      v.offsetY = mouseY - scaleChange * (mouseY - v.offsetY);
      v.scale = newScale;
      draw();
    },
    [draw]
  );

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startOX: viewRef.current.offsetX,
      startOY: viewRef.current.offsetY,
    };
  }, []);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (dragRef.current) {
        viewRef.current.offsetX = dragRef.current.startOX + (e.clientX - dragRef.current.startX);
        viewRef.current.offsetY = dragRef.current.startOY + (e.clientY - dragRef.current.startY);
        draw();
        return;
      }

      // Hover detection
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const v = viewRef.current;
      const w = rect.width;
      const h = rect.height;

      let closest: StarMapSystem | null = null;
      let closestDist = 15;

      for (const sys of systems) {
        const sx = ((sys.ra / 360) * w * v.scale) + v.offsetX;
        const sy = ((1 - (sys.dec + 90) / 180) * h * v.scale) + v.offsetY;
        const d = Math.hypot(mx - sx, my - sy);
        if (d < closestDist) {
          closest = sys;
          closestDist = d;
        }
      }

      if (closest) {
        setHover({ sys: closest, x: e.clientX, y: e.clientY });
      } else {
        setHover(null);
      }
    },
    [systems, draw]
  );

  const handleMouseUp = useCallback(() => {
    dragRef.current = null;
  }, []);

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const v = viewRef.current;
      const w = rect.width;
      const h = rect.height;

      let closest: StarMapSystem | null = null;
      let closestDist = 15;

      for (const sys of systems) {
        const sx = ((sys.ra / 360) * w * v.scale) + v.offsetX;
        const sy = ((1 - (sys.dec + 90) / 180) * h * v.scale) + v.offsetY;
        const d = Math.hypot(mx - sx, my - sy);
        if (d < closestDist) {
          closest = sys;
          closestDist = d;
        }
      }

      onSelect(closest);
    },
    [systems, onSelect]
  );

  return (
    <div ref={containerRef} className="w-full h-full relative cursor-crosshair">
      <canvas
        ref={canvasRef}
        className="absolute inset-0"
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={() => { dragRef.current = null; setHover(null); }}
        onClick={handleClick}
      />
      {/* Habitable zone filter */}
      <button
        onClick={() => setHabitableOnly((v) => !v)}
        className={cn(
          "absolute bottom-4 left-4 z-20 px-3 py-2 rounded-lg border text-sm font-medium transition-all",
          habitableOnly
            ? "bg-space-accent/30 border-space-cyan/50 text-space-cyan"
            : "bg-space-bg/70 backdrop-blur border-space-border text-space-text-dim hover:text-space-text"
        )}
      >
        {habitableOnly ? "✦ Habitable only — tap to show all" : "Show habitable only"}
      </button>
      {hover && (
        <div
          className="fixed z-30 pointer-events-none px-3 py-2 rounded-lg bg-space-bg/90 backdrop-blur border border-space-border text-sm"
          style={{ left: hover.x + 12, top: hover.y - 30 }}
        >
          <span className="text-space-text font-medium">{hover.sys.hostname}</span>
          <span className="text-space-text-dim ml-2">{(hover.sys.distance * 3.26).toFixed(1)} ly</span>
          <span className="text-space-text-dim ml-2">{hover.sys.planetCount} planet{hover.sys.planetCount !== 1 ? "s" : ""}</span>
        </div>
      )}
    </div>
  );
}


// ─── INFO PANEL ───────────────────────────────────────────────────────
function InfoPanel({
  system,
  onClose,
}: {
  system: StarMapSystem;
  onClose: () => void;
}) {
  const distLy = (system.distance * 3.26).toFixed(1);
  const bestPlanet = system.planets.reduce(
    (best, p) => ((p.habScore ?? 0) > (best.habScore ?? 0) ? p : best),
    system.planets[0]
  );

  return (
    <div className="absolute bottom-0 left-0 right-0 z-30 p-4">
      <div className="max-w-2xl mx-auto rounded-xl border border-space-border bg-space-bg/80 backdrop-blur-xl p-5">
        <div className="flex items-start justify-between mb-3">
          <div>
            <h2 className="text-lg font-bold text-space-text flex items-center gap-2">
              <span
                className="inline-block w-3 h-3 rounded-full"
                style={{ backgroundColor: starColor(system.starTemp) }}
              />
              {system.hostname}
            </h2>
            <p className="text-sm text-space-text-dim">
              {distLy} light years &middot; {system.starType || "Unknown type"} &middot;{" "}
              {system.planetCount} planet{system.planetCount !== 1 ? "s" : ""}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-space-text-dim hover:text-space-text transition-colors text-xl leading-none"
          >
            &times;
          </button>
        </div>

        <div className="flex flex-wrap gap-2 mb-3">
          {system.planets.map((p) => (
            <Link
              key={p.id}
              href={`/planet/${p.id}`}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-space-surface/80 border border-space-border hover:border-space-cyan/30 transition-colors text-sm"
            >
              <span className={cn("w-2 h-2 rounded-full", TYPE_COLORS[p.type] || "bg-gray-400/80")} />
              <span className="text-space-text">{p.name}</span>
              {p.habScore != null && p.habScore > 0 && (
                <span className="text-[10px] font-mono text-space-cyan">{p.habScore}</span>
              )}
              <ExternalLink className="h-3 w-3 text-space-text-dim" />
            </Link>
          ))}
        </div>

        {bestPlanet && (bestPlanet.habScore ?? 0) > 0 && (
          <div className="flex gap-2">
            <Link
              href={`/planet/${bestPlanet.id}`}
              className="text-xs px-3 py-1.5 rounded-lg bg-space-accent/20 text-space-cyan hover:bg-space-accent/30 transition-colors"
            >
              View {bestPlanet.name} &rarr;
            </Link>
            <Link
              href={`/life/design-your-alien?world=${encodeURIComponent(bestPlanet.name)}`}
              className="text-xs px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 transition-colors"
            >
              Design alien for {bestPlanet.name} &rarr;
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
