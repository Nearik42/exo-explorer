import { PlanetType } from "./types";

export function classifyPlanet(
  radius: number | null,
  temperature: number | null
): PlanetType {
  if (!radius) return "neptune-like";

  if (radius > 6 && temperature && temperature > 1000) return "hot-jupiter";
  if (radius > 6) return "gas-giant";
  if (radius >= 2) return "neptune-like";
  if (radius >= 1.25) return "super-earth";
  if (radius >= 0.5) return "earth-like";
  return "sub-earth";
}

export const PLANET_TYPE_LABELS: Record<PlanetType, string> = {
  "hot-jupiter": "Hot Jupiter",
  "gas-giant": "Gas Giant",
  "neptune-like": "Neptune-like",
  "super-earth": "Super-Earth",
  "earth-like": "Earth-like",
  "sub-earth": "Sub-Earth",
};

export const PLANET_TYPE_COLORS: Record<PlanetType, { color: string; highlight: string; shadow: string; glow: string }> = {
  "hot-jupiter": {
    color: "#f97316",
    highlight: "#fbbf24",
    shadow: "#7c2d12",
    glow: "rgba(249, 115, 22, 0.4)",
  },
  "gas-giant": {
    color: "#d97706",
    highlight: "#fcd34d",
    shadow: "#78350f",
    glow: "rgba(217, 119, 6, 0.4)",
  },
  "neptune-like": {
    color: "#3b82f6",
    highlight: "#93c5fd",
    shadow: "#1e3a5f",
    glow: "rgba(59, 130, 246, 0.4)",
  },
  "super-earth": {
    color: "#22c55e",
    highlight: "#86efac",
    shadow: "#14532d",
    glow: "rgba(34, 197, 94, 0.4)",
  },
  "earth-like": {
    color: "#06b6d4",
    highlight: "#67e8f9",
    shadow: "#164e63",
    glow: "rgba(6, 182, 212, 0.4)",
  },
  "sub-earth": {
    color: "#a78bfa",
    highlight: "#c4b5fd",
    shadow: "#3b0764",
    glow: "rgba(167, 139, 250, 0.4)",
  },
};
