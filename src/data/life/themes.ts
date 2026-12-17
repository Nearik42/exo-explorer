// Single source of truth for the "bright" accent pair — was previously
// hardcoded as `theme === "ocean" ? "#00f5d4" : "#ff006e"` in several
// components. Kept as JS constants (not just CSS custom properties) because
// several consumers need a literal hex string for Canvas 2D drawing or for
// hex+alpha-suffix tricks (e.g. `${accent}cc`), which var() cannot do.
// Mirrors --color-life-accent-bright / --color-life-accent-teal /
// --color-life-accent-magenta in src/app/globals.css — keep both in sync.
export const ACCENT_BRIGHT: Record<"ocean" | "cosmic", string> = {
  ocean: "#00f5d4",
  cosmic: "#ff006e",
};
export const ACCENT_TEAL = "#00f5d4";
export const ACCENT_MAGENTA = "#ff006e";

export const THEME_MAP: Record<string, "ocean" | "cosmic"> = {
  europa: "ocean",
  enceladus: "ocean",
  titan: "cosmic",
  mars: "cosmic",
  "trappist-1e": "ocean",
  "proxima-b": "cosmic",
  "kepler-442b": "ocean",
  "k2-18b": "ocean",
  "ganymede": "ocean",
  archive: "cosmic",
  "legacy-archive": "cosmic",
  unknown: "cosmic",
};

export const themeConfig = {
  ocean: {
    name: "Deep Ocean",
    emoji: "🌊",
    description: "Bioluminescent deep sea environment",
  },
  cosmic: {
    name: "Cosmic Alien",
    emoji: "✨",
    description: "Exotic non-water environments",
  },
};
