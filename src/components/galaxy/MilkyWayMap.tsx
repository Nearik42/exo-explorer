"use client";

import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { toGalactic } from "@/lib/starmap-utils";
import type { StarMapSystem } from "@/app/api/starmap/route";

export interface MilkyWayMapProps {
  mode: "full" | "mini";
  systems?: StarMapSystem[];
  interactive?: boolean;
  width?: number;
  height?: number;
  className?: string;
}

// ─── Constants ──────────────────────────────────────────────────────────────

const GALAXY_RADIUS = 200; // SVG units = 50,000 ly
const LY_PER_UNIT = 250;   // 50,000 ly / 200 units
const SOL_DIST_LY = 26000;
const SOL_UNITS = SOL_DIST_LY / LY_PER_UNIT; // ~104 units from center
const TILT = 0.42;

// Kepler cone: visually exaggerated to clearly reach Perseus Arm
const CONE_ANGLE = -Math.PI / 3; // -60° = upper-right from Sol
const CONE_SPREAD = 0.08;        // opening half-angle in radians

// Deterministic decorative dots for Kepler cone
const KEPLER_DOTS = Array.from({ length: 30 }, (_, i) => {
  const t = (i + 1) / 30;
  const sideSign = i % 2 === 0 ? 1 : -1;
  const lateralFrac = (i % 7) / 7;
  return { t, sideSign, lateralFrac };
});

// ─── Helpers ────────────────────────────────────────────────────────────────

function spiralPath(
  cx: number, cy: number,
  startAngle: number, turns: number,
  rStart: number, rEnd: number,
  tilt: number,
): string {
  const points: string[] = [];
  const steps = 120;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = startAngle + t * turns * Math.PI * 2;
    const r = rStart + t * (rEnd - rStart);
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r * tilt;
    points.push(i === 0 ? `M ${x} ${y}` : `L ${x} ${y}`);
  }
  return points.join(" ");
}

function systemToSvg(
  sys: StarMapSystem,
  solSvgX: number, solSvgY: number,
  tilt: number,
): { x: number; y: number; distLy: number } | null {
  if (sys.ra == null || sys.dec == null || sys.distance == null) return null;
  const { l, b } = toGalactic(sys.ra, sys.dec);
  const distLy = sys.distance * 3.26156;
  if (distLy > 15000) return null;

  const lRad = (l * Math.PI) / 180;
  const bRad = (b * Math.PI) / 180;
  const relX = distLy * Math.cos(bRad) * Math.cos(lRad);
  const relY = distLy * Math.cos(bRad) * Math.sin(lRad);

  const svgDx = relX / LY_PER_UNIT;
  const svgDy = relY / LY_PER_UNIT;

  return {
    x: solSvgX - svgDx,
    y: solSvgY - svgDy * tilt,
    distLy,
  };
}

interface DensityCell {
  count: number;
  habCount: number;
  x: number;
  y: number;
}

function buildDensityGrid(
  positions: { x: number; y: number; hab: boolean }[],
  cellSize: number,
): DensityCell[] {
  const grid = new Map<string, DensityCell>();
  for (const p of positions) {
    const gx = Math.floor(p.x / cellSize);
    const gy = Math.floor(p.y / cellSize);
    const key = `${gx},${gy}`;
    const existing = grid.get(key);
    if (existing) {
      existing.count++;
      if (p.hab) existing.habCount++;
      existing.x = (existing.x * (existing.count - 1) + p.x) / existing.count;
      existing.y = (existing.y * (existing.count - 1) + p.y) / existing.count;
    } else {
      grid.set(key, { count: 1, habCount: p.hab ? 1 : 0, x: p.x, y: p.y });
    }
  }
  return Array.from(grid.values());
}

// ─── Component ──────────────────────────────────────────────────────────────

type ZoomLevel = "galaxy" | "kepler";

export function MilkyWayMap({
  mode,
  systems,
  interactive = false,
  width,
  height,
  className,
}: MilkyWayMapProps) {
  const isFullMode = mode === "full";
  const vw = width ?? (isFullMode ? 700 : 500);
  const vh = height ?? (isFullMode ? 700 : 500);
  const gcx = vw / 2;
  const gcy = vh / 2;
  const galaxyR = isFullMode ? GALAXY_RADIUS : 140;
  const scale = isFullMode ? 1 : 140 / GALAXY_RADIUS;

  // Sol position: right of galactic center
  const solSvgX = gcx + SOL_UNITS * scale;
  const solSvgY = gcy;

  // ─── Kepler cone geometry ─────────────────────────────────────────
  const coneLen = isFullMode ? 35 : 25;
  const coneLenExtended = isFullMode ? 60 : 42;

  // Main cone edges
  const kx1 = solSvgX + Math.cos(CONE_ANGLE - CONE_SPREAD) * coneLen;
  const ky1 = solSvgY + Math.sin(CONE_ANGLE - CONE_SPREAD) * coneLen * TILT;
  const kx2 = solSvgX + Math.cos(CONE_ANGLE + CONE_SPREAD) * coneLen;
  const ky2 = solSvgY + Math.sin(CONE_ANGLE + CONE_SPREAD) * coneLen * TILT;

  // Cone midpoint (for labels)
  const kxMid = solSvgX + Math.cos(CONE_ANGLE) * coneLen;
  const kyMid = solSvgY + Math.sin(CONE_ANGLE) * coneLen * TILT;

  // Extended cone edges (dotted)
  const kxe1 = solSvgX + Math.cos(CONE_ANGLE - CONE_SPREAD) * coneLenExtended;
  const kye1 = solSvgY + Math.sin(CONE_ANGLE - CONE_SPREAD) * coneLenExtended * TILT;
  const kxe2 = solSvgX + Math.cos(CONE_ANGLE + CONE_SPREAD) * coneLenExtended;
  const kye2 = solSvgY + Math.sin(CONE_ANGLE + CONE_SPREAD) * coneLenExtended * TILT;

  // ─── Interactive state ──────────────────────────────────────────────
  const [zoom, setZoom] = useState<ZoomLevel>("galaxy");
  const [hoveredArea, setHoveredArea] = useState<"kepler" | "sol" | null>(null);
  const [tooltip, setTooltip] = useState<{ text: string[]; x: number; y: number } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [wheelScale, setWheelScale] = useState(1);

  // Kepler zoom viewBox: centered on Sol, ~110 SVG units wide
  // Sol bottom-left, cone extends upper-right through Perseus Arm
  const keplerViewBox = `${solSvgX - 55} ${solSvgY - 55} 80 70`;

  const currentViewBox = zoom === "galaxy" ? `${gcx - galaxyR * 1.35} ${gcy - galaxyR * 0.72} ${galaxyR * 2.7} ${galaxyR * 1.45}` : keplerViewBox;

  const effectiveViewBox = useMemo(() => {
    if (wheelScale === 1) return currentViewBox;
    const [bx, by, bw, bh] = currentViewBox.split(" ").map(Number);
    const cx = bx + bw / 2;
    const cy = by + bh / 2;
    const nw = bw / wheelScale;
    const nh = bh / wheelScale;
    return `${cx - nw / 2} ${cy - nh / 2} ${nw} ${nh}`;
  }, [currentViewBox, wheelScale]);

  // ─── Exoplanet positions ────────────────────────────────────────────
  const exoPositions = useMemo(() => {
    if (!systems || systems.length === 0) return [];
    const rawPositions: { x: number; y: number; hab: boolean }[] = [];
    for (const sys of systems) {
      const pos = systemToSvg(sys, solSvgX, solSvgY, TILT);
      if (!pos) continue;
      rawPositions.push({ x: pos.x, y: pos.y, hab: sys.hasHabitable });
    }
    return buildDensityGrid(rawPositions, 2);
  }, [systems, solSvgX, solSvgY]);

  // ─── Mouse wheel zoom ──────────────────────────────────────────────
  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (!interactive) return;
    e.preventDefault();
    setWheelScale(prev => {
      const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
      return Math.max(0.5, Math.min(8, prev * factor));
    });
  }, [interactive]);

  // ─── Touch pinch zoom ────────────────────────────────────────────
  const touchRef = useRef<{ dist: number; lastScale: number } | null>(null);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (!interactive) return;
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      touchRef.current = { dist, lastScale: wheelScale };
    }
  }, [interactive, wheelScale]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!interactive || !touchRef.current || e.touches.length !== 2) return;
    e.preventDefault();
    const dx = e.touches[0].clientX - e.touches[1].clientX;
    const dy = e.touches[0].clientY - e.touches[1].clientY;
    const newDist = Math.sqrt(dx * dx + dy * dy);
    const ratio = newDist / touchRef.current.dist;
    const newScale = Math.max(0.5, Math.min(8, touchRef.current.lastScale * ratio));
    setWheelScale(newScale);
  }, [interactive]);

  const handleTouchEnd = useCallback(() => {
    touchRef.current = null;
  }, []);

  useEffect(() => { setWheelScale(1); }, [zoom]);

  // ─── Hover handler ────────────────────────────────────────────────
  const handleSvgMouseMove = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
    if (!interactive || !svgRef.current) return;
    const svg = svgRef.current;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const svgPt = pt.matrixTransform(svg.getScreenCTM()?.inverse());

    let found = false;
    for (const cell of exoPositions) {
      const dx = svgPt.x - cell.x;
      const dy = svgPt.y - cell.y;
      if (Math.hypot(dx, dy) < 3) {
        setTooltip({
          text: [`~${cell.count} planet${cell.count > 1 ? "s" : ""} from our catalog`],
          x: e.clientX,
          y: e.clientY,
        });
        found = true;
        break;
      }
    }
    if (!found && hoveredArea === null) {
      setTooltip(null);
    }
  }, [interactive, exoPositions, hoveredArea]);

  // ─── Arm labels ──────────────────────────────────────────────────
  const armLabels = isFullMode ? [
    { text: "Sagittarius Arm", x: gcx - 80, y: gcy + 30, angle: -20, opacity: 0.4 },
    { text: "Orion Spur", x: solSvgX - 15, y: solSvgY + 22, angle: -10, opacity: 0.5 },
    { text: "Perseus Arm", x: solSvgX - 55, y: solSvgY - 40, angle: -15, opacity: 0.4 },
    { text: "Outer Arm", x: gcx - 10, y: gcy - galaxyR * TILT + 15, angle: 0, opacity: 0.35 },
  ] : [];

  // ─── Sol-distance rings for Kepler zoom only ──────────────────────
  const solRings = [
    { ly: 2000, label: "2,000 ly" },
    { ly: 5000, label: "5,000 ly" },
  ];

  return (
    <div className={className ?? ""} style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <svg
        ref={svgRef}
        viewBox={effectiveViewBox}
        style={{ display: 'block', width: '100%', height: '100%', touchAction: 'none' }}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="Stylized Milky Way galaxy map showing exoplanet positions"
        onWheel={handleWheel}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onMouseMove={handleSvgMouseMove}
        onMouseLeave={() => { setTooltip(null); setHoveredArea(null); }}
      >
        <defs>
          <radialGradient id="mw-core" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#e2d4ff" stopOpacity="0.7" />
            <stop offset="30%" stopColor="#8b5cf6" stopOpacity="0.3" />
            <stop offset="60%" stopColor="#4c1d95" stopOpacity="0.15" />
            <stop offset="100%" stopColor="transparent" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="mw-disk" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.15" />
            <stop offset="50%" stopColor="#4338ca" stopOpacity="0.08" />
            <stop offset="100%" stopColor="transparent" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="mw-kepler-glow" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.05" />
          </linearGradient>
          <filter id="mw-glow">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* ══════════════════════════════════════════════════════════════
            SHARED LAYERS (both Galaxy and Kepler views)
            ══════════════════════════════════════════════════════════════ */}

        {/* Layer 1: Galaxy disk */}
        <ellipse
          cx={gcx} cy={gcy}
          rx={galaxyR * 1.15} ry={galaxyR * 0.47}
          fill="url(#mw-disk)"
        />

        {/* Layer 2: Spiral arms */}
        {[0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].map((offset, i) => (
          <path
            key={`arm-${i}`}
            d={spiralPath(gcx, gcy, offset, 0.8, 30 * scale, galaxyR * 1.1, TILT)}
            fill="none"
            stroke={`rgba(139, 92, 246, ${0.2 - i * 0.03})`}
            strokeWidth={12 + i * 2}
            strokeLinecap="round"
            opacity={0.6}
          />
        ))}

        {/* Layer 3: Core glow */}
        <ellipse
          cx={gcx} cy={gcy}
          rx={45 * scale} ry={20 * scale}
          fill="url(#mw-core)"
          filter="url(#mw-glow)"
        />

        {/* ══════════════════════════════════════════════════════════════
            GALAXY VIEW — arm labels, cone, Sol, annotations
            ══════════════════════════════════════════════════════════════ */}

        {/* Arm labels (galaxy view, full mode only) */}
        {zoom === "galaxy" && armLabels.map((label, i) => (
          <text
            key={`al-${i}`}
            x={label.x}
            y={label.y}
            fill={`rgba(148, 163, 184, ${label.opacity})`}
            fontSize="8"
            fontFamily="Inter, system-ui, sans-serif"
            fontStyle="italic"
            transform={`rotate(${label.angle} ${label.x} ${label.y})`}
          >
            {label.text}
          </text>
        ))}

        {/* Kepler cone — extended (dotted) */}
        <polygon
          points={`${solSvgX},${solSvgY} ${kxe1},${kye1} ${kxe2},${kye2}`}
          fill="rgba(34,211,238,0.06)"
          stroke="rgba(34,211,238,0.25)"
          strokeWidth="0.5"
          strokeDasharray="2 3"
        />

        {/* Kepler cone — main (solid) */}
        <polygon
          points={`${solSvgX},${solSvgY} ${kx1},${ky1} ${kx2},${ky2}`}
          fill="url(#mw-kepler-glow)"
          stroke="rgba(34,211,238,0.5)"
          strokeWidth="0.8"
          className={interactive ? "cursor-pointer" : ""}
          onMouseEnter={() => {
            if (!interactive) return;
            setHoveredArea("kepler");
            setTooltip({
              text: ["Kepler Field: 2,775 planets found", "Distance: 0–11,281 ly"],
              x: 0, y: 0,
            });
          }}
          onMouseLeave={() => {
            if (!interactive) return;
            setHoveredArea(null);
            setTooltip(null);
          }}
        />

        {/* Exoplanet dots from real data */}
        {exoPositions.map((cell, i) => {
          const r = Math.min(1.5, 0.6 + cell.count * 0.05);
          const hasHab = cell.habCount > 0;
          return (
            <g key={`exo-${i}`}>
              {hasHab && (
                <circle
                  cx={cell.x} cy={cell.y}
                  r={r + 1.5}
                  fill="rgba(34, 211, 238, 0.15)"
                />
              )}
              <circle
                cx={cell.x} cy={cell.y}
                r={r}
                fill={hasHab ? "rgba(34, 211, 238, 0.7)" : "rgba(255, 255, 255, 0.35)"}
              />
            </g>
          );
        })}

        {/* Decorative Kepler dots (when no real data) */}
        {(!systems || systems.length === 0) && KEPLER_DOTS.map((dot, i) => {
          const angle = CONE_ANGLE + dot.sideSign * dot.lateralFrac * CONE_SPREAD;
          const dist = dot.t * coneLen * (0.3 + dot.lateralFrac * 0.7);
          const px = solSvgX + Math.cos(angle) * dist;
          const py = solSvgY + Math.sin(angle) * dist * TILT;
          return (
            <circle key={`kd-${i}`} cx={px} cy={py} r={0.8} fill="rgba(34,211,238,0.6)" />
          );
        })}

        {/* Sol marker */}
        <g
          className={interactive ? "cursor-pointer" : ""}
          onMouseEnter={() => {
            if (!interactive) return;
            setHoveredArea("sol");
            setTooltip({
              text: ["Sol — Our solar system", "26,000 ly from galactic center"],
              x: 0, y: 0,
            });
          }}
          onMouseLeave={() => {
            if (!interactive) return;
            setHoveredArea(null);
            setTooltip(null);
          }}
        >
          <circle cx={solSvgX} cy={solSvgY} r={6} fill="none" stroke="rgba(250, 204, 21, 0.3)" strokeWidth="0.5">
            <animate attributeName="r" values="5;8;5" dur="3s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.6;0.2;0.6" dur="3s" repeatCount="indefinite" />
          </circle>
          <circle cx={solSvgX} cy={solSvgY} r={2} fill="#facc15" filter="url(#mw-glow)" />
        </g>

        {/* ══════════════════════════════════════════════════════════════
            GALAXY VIEW LABELS
            ══════════════════════════════════════════════════════════════ */}
        {zoom === "galaxy" && (
          <>
            {/* Sol label — to the right */}
            <text
              x={solSvgX + 8}
              y={solSvgY + 3}
              fill="#facc15"
              fontSize={isFullMode ? "9" : "7"}
              fontFamily="Inter, system-ui, sans-serif"
              fontWeight="600"
            >
              Sol
            </text>

            {/* Kepler label — at the end of the cone, away from Sol */}
            <text
              x={kxMid}
              y={kyMid - 6}
              fill="#22d3ee"
              fontSize={isFullMode ? "8" : "7"}
              fontFamily="Inter, system-ui, sans-serif"
              textAnchor="middle"
              opacity={0.8}
            >
              Kepler Field
            </text>
            {isFullMode && (
              <text
                x={kxMid}
                y={kyMid + 4}
                fill="rgba(34,211,238,0.6)"
                fontSize="7"
                fontFamily="monospace"
                textAnchor="middle"
                opacity={0.7}
              >
                2,775 planets found
              </text>
            )}
          </>
        )}

        {/* ══════════════════════════════════════════════════════════════
            KEPLER FIELD ZOOM LABELS
            ══════════════════════════════════════════════════════════════ */}
        {zoom === "kepler" && (
          <g>
            {/* Sol label — below Sol */}
            <text
              x={solSvgX}
              y={solSvgY + 5}
              fill="#facc15"
              fontSize="2.8"
              fontFamily="Inter, system-ui, sans-serif"
              fontWeight="600"
              textAnchor="middle"
            >
              Sol
            </text>

            {/* Sol-distance rings (centered on Sol, NOT galaxy center) */}
            {solRings.map((ring, i) => {
              const r = ring.ly / LY_PER_UNIT;
              return (
                <g key={`sr-${i}`}>
                  <ellipse
                    cx={solSvgX} cy={solSvgY}
                    rx={r} ry={r * TILT}
                    fill="none"
                    stroke="rgba(148, 163, 184, 0.25)"
                    strokeWidth="0.3"
                    strokeDasharray="3 5"
                  />
                  <text
                    x={solSvgX + r + 1.5}
                    y={solSvgY - 1 - (i * 3.5)}
                    fill="rgba(148, 163, 184, 0.5)"
                    fontSize="2.5"
                    fontFamily="monospace"
                  >
                    {ring.label}
                  </text>
                </g>
              );
            })}

            {/* Perseus Arm label at cone end near 5k ring */}
            <text
              x={kxMid}
              y={kyMid - 4}
              fill="#22d3ee"
              fontSize="2.5"
              fontFamily="Inter, system-ui, sans-serif"
              textAnchor="middle"
            >
              Perseus Arm
            </text>
            <text
              x={kxMid}
              y={kyMid + 2}
              fill="rgba(34,211,238,0.7)"
              fontSize="2"
              fontFamily="monospace"
              textAnchor="middle"
            >
              ~5,000 ly from Sol
            </text>

            {/* Kepler Field label — upper-left, well separated from Sol */}
            <text
              x={solSvgX - 50}
              y={solSvgY - 30}
              fill="#22d3ee"
              fontSize="2.8"
              fontFamily="Inter, system-ui, sans-serif"
            >
              Kepler Field
            </text>
            <text
              x={solSvgX - 50}
              y={solSvgY - 25}
              fill="rgba(34,211,238,0.7)"
              fontSize="2.2"
              fontFamily="monospace"
            >
              2,775 confirmed planets
            </text>
            <text
              x={solSvgX - 50}
              y={solSvgY - 20}
              fill="rgba(34,211,238,0.6)"
              fontSize="2.2"
              fontFamily="monospace"
            >
              extending into Perseus Arm
            </text>
          </g>
        )}

        {/* ══════════════════════════════════════════════════════════════
            INTERACTIVE HOVER TOOLTIPS
            ══════════════════════════════════════════════════════════════ */}
        {interactive && hoveredArea === "kepler" && (
          <g>
            <rect
              x={solSvgX - (zoom === "galaxy" ? 80 : 25)}
              y={solSvgY - (zoom === "galaxy" ? 50 : 15)}
              width={zoom === "galaxy" ? 130 : 40}
              height={zoom === "galaxy" ? 32 : 10}
              rx={zoom === "galaxy" ? 4 : 1}
              fill="rgba(18,18,42,0.95)"
              stroke="rgba(34,211,238,0.3)"
              strokeWidth={zoom === "galaxy" ? 0.8 : 0.3}
            />
            <text
              x={solSvgX - (zoom === "galaxy" ? 74 : 23)}
              y={solSvgY - (zoom === "galaxy" ? 36 : 9)}
              fill="#22d3ee"
              fontSize={zoom === "galaxy" ? 7 : 2}
              fontFamily="monospace"
            >
              Kepler Field: 2,775 planets
            </text>
            <text
              x={solSvgX - (zoom === "galaxy" ? 74 : 23)}
              y={solSvgY - (zoom === "galaxy" ? 26 : 5)}
              fill="#22d3ee"
              fontSize={zoom === "galaxy" ? 7 : 2}
              fontFamily="monospace"
            >
              Distance: 0–11,281 ly
            </text>
          </g>
        )}
        {interactive && hoveredArea === "sol" && (
          <g>
            <rect
              x={solSvgX + (zoom === "galaxy" ? 4 : 2)}
              y={solSvgY + (zoom === "galaxy" ? 10 : 3)}
              width={zoom === "galaxy" ? 135 : 40}
              height={zoom === "galaxy" ? 30 : 8}
              rx={zoom === "galaxy" ? 4 : 1}
              fill="rgba(18,18,42,0.95)"
              stroke="rgba(250,204,21,0.3)"
              strokeWidth={zoom === "galaxy" ? 0.8 : 0.3}
            />
            <text
              x={solSvgX + (zoom === "galaxy" ? 10 : 3)}
              y={solSvgY + (zoom === "galaxy" ? 24 : 7)}
              fill="#facc15"
              fontSize={zoom === "galaxy" ? 7 : 2}
              fontFamily="monospace"
            >
              Sol — Our solar system
            </text>
            <text
              x={solSvgX + (zoom === "galaxy" ? 10 : 3)}
              y={solSvgY + (zoom === "galaxy" ? 34 : 10)}
              fill="rgba(250,204,21,0.7)"
              fontSize={zoom === "galaxy" ? 7 : 2}
              fontFamily="monospace"
            >
              26,000 ly from galactic center
            </text>
          </g>
        )}
      </svg>

      {/* Zoom controls (interactive full mode only) */}
      {interactive && isFullMode && (
        <div className="flex flex-row items-center justify-center gap-2 py-2 px-4 flex-shrink-0 flex-wrap">
          <button
            onClick={() => { setZoom("galaxy"); setWheelScale(1); }}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-all ${
              zoom === "galaxy"
                ? "bg-space-accent/30 border-space-cyan/50 text-space-cyan"
                : "bg-space-bg/80 border-space-border text-space-text-dim hover:text-space-text"
            }`}
          >
            Galaxy View
          </button>
          <button
            onClick={() => { setZoom("kepler"); setWheelScale(1); }}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-all ${
              zoom === "kepler"
                ? "bg-space-accent/30 border-space-cyan/50 text-space-cyan"
                : "bg-space-bg/80 border-space-border text-space-text-dim hover:text-space-text"
            }`}
          >
            Kepler Field Zoom
          </button>
          <button
            onClick={() => setWheelScale(s => Math.max(0.3, s / 1.3))}
            className="px-3 py-1 text-sm bg-space-surface border border-space-border rounded text-space-text-dim hover:text-space-text"
          >
            −
          </button>
          <button
            onClick={() => setWheelScale(s => Math.min(10, s * 1.3))}
            className="px-3 py-1 text-sm bg-space-surface border border-space-border rounded text-space-text-dim hover:text-space-text"
          >
            +
          </button>
          <div className="text-[10px] text-space-text-dim font-mono bg-space-bg/60 px-2 py-1 rounded text-center">
            {zoom === "galaxy"
              ? "Showing: Milky Way (100,000 ly)"
              : "Showing: Sol region (12,500 ly)"}
          </div>
        </div>
      )}
    </div>
  );
}
