"use client";

import { cn } from "@/lib/utils";
import { PlanetType } from "@/lib/types";
import { useMemo } from "react";

interface PlanetOrbProps {
  type: PlanetType;
  size?: number;
  maxSize?: number;
  temperature?: number | null;
  radius?: number | null;
  period?: number | null;
  semiMajorAxis?: number | null;
  className?: string;
  context?: "list" | "detail";
}

/**
 * Get gradient colors based on equilibrium temperature (Kelvin).
 * Falls back to type-based colors if temperature is unknown.
 */
function getTempColors(temperature: number | null | undefined, type: PlanetType) {
  if (temperature != null) {
    if (temperature > 1500) {
      return {
        highlight: "#fffbe6",
        color: "#ff4500",
        shadow: "#8b0000",
        glow: "rgba(255, 69, 0, 0.5)",
        pulse: true,
      };
    }
    if (temperature > 1000) {
      return {
        highlight: "#fbbf24",
        color: "#ea580c",
        shadow: "#7c2d12",
        glow: "rgba(234, 88, 12, 0.45)",
        pulse: false,
      };
    }
    if (temperature > 500) {
      return {
        highlight: "#f59e0b",
        color: "#b45309",
        shadow: "#78350f",
        glow: "rgba(180, 83, 9, 0.35)",
        pulse: false,
      };
    }
    if (temperature > 330) {
      return {
        highlight: "#fde68a",
        color: "#d4a056",
        shadow: "#92400e",
        glow: "rgba(212, 160, 86, 0.3)",
        pulse: false,
      };
    }
    if (temperature > 200) {
      // Habitable zone!
      return {
        highlight: "#67e8f9",
        color: "#0891b2",
        shadow: "#134e4a",
        glow: "rgba(34, 197, 94, 0.35)",
        pulse: false,
      };
    }
    if (temperature > 100) {
      return {
        highlight: "#e0f2fe",
        color: "#7dd3fc",
        shadow: "#0c4a6e",
        glow: "rgba(125, 211, 252, 0.3)",
        pulse: false,
      };
    }
    // < 100K
    return {
      highlight: "#cbd5e1",
      color: "#64748b",
      shadow: "#1e293b",
      glow: "rgba(100, 116, 139, 0.25)",
      pulse: false,
    };
  }

  // Fallback: type-based colors
  const typeColors: Record<PlanetType, { highlight: string; color: string; shadow: string; glow: string }> = {
    "hot-jupiter": { highlight: "#fbbf24", color: "#f97316", shadow: "#7c2d12", glow: "rgba(249, 115, 22, 0.4)" },
    "gas-giant": { highlight: "#fcd34d", color: "#d97706", shadow: "#78350f", glow: "rgba(217, 119, 6, 0.4)" },
    "neptune-like": { highlight: "#93c5fd", color: "#3b82f6", shadow: "#1e3a5f", glow: "rgba(59, 130, 246, 0.4)" },
    "super-earth": { highlight: "#86efac", color: "#22c55e", shadow: "#14532d", glow: "rgba(34, 197, 94, 0.4)" },
    "earth-like": { highlight: "#67e8f9", color: "#06b6d4", shadow: "#164e63", glow: "rgba(6, 182, 212, 0.4)" },
    "sub-earth": { highlight: "#c4b5fd", color: "#a78bfa", shadow: "#3b0764", glow: "rgba(167, 139, 250, 0.4)" },
  };
  return { ...typeColors[type], pulse: false };
}

/**
 * Calculate orb size based on planet radius (Earth radii).
 */
function getOrbSize(
  radius: number | null | undefined,
  context: "list" | "detail",
  fallbackSize: number
): number {
  if (radius == null) return fallbackSize;

  if (context === "detail") {
    // min 80px, max 300px, scale roughly logarithmic for big planets
    if (radius <= 1) return Math.max(80, radius * 100);
    if (radius <= 4) return Math.min(300, 100 + radius * 30);
    return Math.min(300, 100 + Math.log2(radius) * 60);
  }

  // list context: min 24px, max 64px
  if (radius <= 1) return Math.max(24, radius * 36);
  if (radius <= 4) return Math.min(64, 36 + radius * 6);
  return Math.min(64, 36 + Math.log2(radius) * 10);
}

/**
 * Rotation animation duration inversely proportional to orbital period.
 * Fast orbit = fast visual rotation.
 */
function getRotationDuration(period: number | null | undefined): number {
  if (period == null || period <= 0) return 20;
  // Clamp: 4s (very fast orbit) to 60s (very slow orbit)
  // period in days; < 1 day = very fast, > 1000 days = very slow
  const duration = Math.max(4, Math.min(60, 4 + Math.log10(period + 1) * 15));
  return duration;
}

/**
 * Atmosphere glow thickness based on planet radius.
 * Gas giants get extra thick glow.
 */
function getGlowSpread(radius: number | null | undefined, type: PlanetType): number {
  const base = 12;
  const isGasGiant = type === "gas-giant" || type === "hot-jupiter" || type === "neptune-like";
  if (radius == null) return base;
  const scaled = base + (radius > 1 ? Math.min(30, radius * 3) : 0);
  return isGasGiant ? scaled + 10 : scaled;
}

/**
 * Star illumination: brighter for planets closer to their star.
 */
function getStarBrightness(semiMajorAxis: number | null | undefined): number {
  if (semiMajorAxis == null || semiMajorAxis <= 0) return 0.55;
  // Close to star (< 0.1 AU) = very bright highlight
  // Far from star (> 10 AU) = dim highlight
  return Math.max(0.3, Math.min(0.85, 0.85 - Math.log10(semiMajorAxis + 0.01) * 0.2));
}

export function PlanetOrb({
  type,
  size,
  maxSize,
  temperature,
  radius,
  period,
  semiMajorAxis,
  className,
  context = "list",
}: PlanetOrbProps) {
  const colors = useMemo(() => getTempColors(temperature, type), [temperature, type]);
  const rawSize = size ?? getOrbSize(radius, context, context === "detail" ? 100 : 40);
  const orbSize = maxSize ? Math.min(rawSize, maxSize) : rawSize;
  const rotationDuration = useMemo(() => getRotationDuration(period), [period]);
  const glowSpread = useMemo(() => getGlowSpread(radius, type), [radius, type]);
  const starBrightness = useMemo(() => getStarBrightness(semiMajorAxis), [semiMajorAxis]);

  const style: React.CSSProperties = {
    width: orbSize,
    height: orbSize,
    borderRadius: "50%",
    background: `
      radial-gradient(circle at 30% 30%, rgba(255,255,255,${starBrightness}) 0%, transparent 50%),
      linear-gradient(135deg, ${colors.highlight} 0%, ${colors.color} 45%, ${colors.shadow} 100%)
    `,
    backgroundSize: "100% 100%, 200% 200%",
    boxShadow: `
      0 0 ${glowSpread}px ${colors.glow},
      0 0 ${glowSpread * 2}px ${colors.glow.replace(/[\d.]+\)$/, "0.15)")},
      inset -8px -4px 12px rgba(0,0,0,0.5)
    `,
    animation: `planet-gradient-shift ${rotationDuration}s ease-in-out infinite alternate${colors.pulse ? ", planet-pulse 2s ease-in-out infinite" : ""}`,
    transition: "box-shadow 0.3s ease, transform 0.3s ease",
  };

  return (
    <div
      className={cn("planet-orb-enhanced", className)}
      style={style}
    />
  );
}
