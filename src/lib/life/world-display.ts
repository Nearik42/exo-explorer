const DYNAMIC_PREFIX = "dynamic:";

const WORLD_LABELS: Record<string, string> = {
  europa: "Europa",
  enceladus: "Enceladus",
  titan: "Titan",
  mars: "Mars",
  "trappist-1e": "TRAPPIST-1 e",
  "proxima-b": "Proxima Centauri b",
  "kepler-442b": "Kepler-442 b",
  "k2-18b": "K2-18 b",
  ganymede: "Ganymede",
  "wasp-39-b": "WASP-39 b",
  "wasp-121-b": "WASP-121 b",
  "55-cnc-e": "55 Cancri e",
  "hd-189733-b": "HD 189733 b",
  "lhs-1140-b": "LHS 1140 b",
  "trappist-1-b": "TRAPPIST-1 b",
  archive: "Recovered Archive",
  "legacy-archive": "Recovered Archive",
  unknown: "Metadata Unknown",
};

const WORLD_META: Record<string, { system: string; type: string }> = {
  europa: { system: "Jupiter", type: "Ice Moon" },
  enceladus: { system: "Saturn", type: "Ice Moon" },
  titan: { system: "Saturn", type: "Methane Moon" },
  mars: { system: "Sol", type: "Rocky Planet" },
  "trappist-1e": { system: "TRAPPIST-1", type: "Exoplanet" },
  "proxima-b": { system: "Alpha Centauri", type: "Rocky Exoplanet" },
  "kepler-442b": { system: "Kepler-442", type: "Super-Earth" },
  "k2-18b": { system: "K2-18", type: "Hycean World" },
  ganymede: { system: "Jupiter", type: "Ice Moon" },
  archive: { system: "Archive", type: "Recovered Asset" },
  "legacy-archive": { system: "Archive", type: "Recovered Asset" },
  unknown: { system: "Archive", type: "Metadata Unknown" },
};

export function isDynamicWorld(world: string): boolean {
  return world.toLowerCase().startsWith(DYNAMIC_PREFIX);
}

export function stripDynamicPrefix(world: string): string {
  if (!isDynamicWorld(world)) return world;
  return world.slice(DYNAMIC_PREFIX.length).trim();
}

export function formatWorldLabel(world: string): string {
  const cleaned = stripDynamicPrefix(world);
  if (!cleaned) return "Unknown World";
  if (WORLD_LABELS[cleaned]) return WORLD_LABELS[cleaned];
  if (isDynamicWorld(world)) return cleaned;
  return cleaned
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function getWorldMeta(world: string): { system: string; type: string } {
  if (isDynamicWorld(world)) return { system: "Catalog", type: "Dynamic Exoplanet" };
  return WORLD_META[world] || { system: "Unknown", type: "Exoworld" };
}

export function isArchiveWorld(world: string): boolean {
  const value = world.toLowerCase();
  return value === "archive" || value === "legacy-archive";
}

export function cleanDynamicText(input: string): string {
  return input.replace(/\b[Dd]ynamic:([A-Za-z0-9][A-Za-z0-9 .-]*)/g, "$1").trim();
}
