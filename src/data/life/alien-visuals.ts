// Visual metadata for alien designer options
// Emojis + color accents for each option

import { ACCENT_TEAL } from "./themes";

export const OPTION_VISUALS: Record<string, { emoji: string; color: string; gradient?: string }> = {
  // Worlds — these use ProceduralPlanet, but we add a fallback emoji
  europa: { emoji: "🧊", color: "#4fc3f7", gradient: "from-cyan-900 to-blue-950" },
  enceladus: { emoji: "💎", color: "#e0e0e0", gradient: "from-gray-800 to-blue-950" },
  titan: { emoji: "🌫️", color: "#ff9800", gradient: "from-orange-900 to-amber-950" },
  mars: { emoji: "🔴", color: "#e53935", gradient: "from-red-900 to-red-950" },
  "trappist-1e": { emoji: "🌍", color: "#4caf50", gradient: "from-emerald-900 to-teal-950" },
  "proxima-b": { emoji: "🔴", color: "#ef5350", gradient: "from-red-900 to-orange-950" },
  "kepler-442b": { emoji: "🟠", color: "#ff9800", gradient: "from-amber-900 to-orange-950" },
  "k2-18b": { emoji: "🌊", color: "#26c6da", gradient: "from-cyan-900 to-blue-950" },
  "ganymede": { emoji: "🪐", color: "#78909c", gradient: "from-gray-700 to-slate-950" },

  // Biochemistry
  carbon: { emoji: "🧬", color: ACCENT_TEAL },
  silicon: { emoji: "💎", color: "#b388ff" },
  ammonia: { emoji: "❄️", color: "#80deea" },

  // Energy
  chemosynthesis: { emoji: "🌋", color: "#ff6d00" },
  radiation: { emoji: "☢️", color: "#76ff03" },
  thermal: { emoji: "🔥", color: "#ff1744" },
  photosynthesis: { emoji: "☀️", color: "#ffea00" },

  // Complexity
  "single-cell": { emoji: "🦠", color: "#69f0ae" },
  colony: { emoji: "🧫", color: "#40c4ff" },
  multicellular: { emoji: "🐙", color: "#ea80fc" },
  complex: { emoji: "🧠", color: "#ff80ab" },

  // Locomotion
  swimming: { emoji: "🏊", color: "#00b0ff" },
  crawling: { emoji: "🐛", color: "#8d6e63" },
  floating: { emoji: "🎈", color: "#ce93d8" },
  sessile: { emoji: "🌿", color: "#66bb6a" },

  // Senses
  chemoreception: { emoji: "🧪", color: "#69f0ae" },
  echolocation: { emoji: "🦇", color: "#7c4dff" },
  thermosensing: { emoji: "🌡️", color: "#ff5722" },
  electroreception: { emoji: "⚡", color: "#ffea00" },
};

// World-specific ProceduralPlanet config for the wizard
export const WORLD_PLANET_CONFIG: Record<string, { type: string; temperature: number; radius: number }> = {
  europa: { type: "earth-like", temperature: 110, radius: 0.25 },
  enceladus: { type: "earth-like", temperature: 75, radius: 0.08 },
  titan: { type: "neptune-like", temperature: 94, radius: 0.4 },
  mars: { type: "super-earth", temperature: 210, radius: 0.53 },
  "trappist-1e": { type: "earth-like", temperature: 250, radius: 0.92 },
  "proxima-b": { type: "super-earth", temperature: 230, radius: 1.1 },
  "kepler-442b": { type: "super-earth", temperature: 260, radius: 1.34 },
  "k2-18b": { type: "neptune-like", temperature: 275, radius: 2.6 },
  "ganymede": { type: "earth-like", temperature: 110, radius: 0.41 },
};
