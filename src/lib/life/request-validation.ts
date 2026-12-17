import { alienSteps } from "@/data/life/alien-config";

const DYNAMIC_PREFIX = "dynamic:";
const MAX_DYNAMIC_WORLD_LENGTH = 120;
const MAX_FINGERPRINT_LENGTH = 128;
const MAX_IMAGES = 4;
const MAX_IMAGE_CHARS = 4_000_000;

function optionIdSet(paramKey: string): Set<string> {
  const step = alienSteps.find((s) => s.paramKey === paramKey);
  return new Set(step ? step.options.map((o) => o.id) : []);
}

const WORLD_IDS = optionIdSet("world");
const BIOCHEMISTRY_IDS = optionIdSet("biochemistry");
const ENERGY_IDS = optionIdSet("energy");
const COMPLEXITY_IDS = optionIdSet("complexity");
const LOCOMOTION_IDS = optionIdSet("locomotion");
const SENSES_IDS = optionIdSet("senses");

export interface ValidatedGenerateAlienBody {
  world: string;
  biochemistry: string;
  energy: string;
  complexity: string;
  locomotion: string;
  senses: string;
  fingerprint?: string;
  regenerate?: boolean;
  chosenIndex?: number;
  images?: string[];
}

export type ValidationResult =
  | { ok: true; data: ValidatedGenerateAlienBody }
  | { ok: false; error: string };

function isValidWorld(value: unknown): value is string {
  if (typeof value !== "string") return false;
  if (WORLD_IDS.has(value)) return true;
  return value.startsWith(DYNAMIC_PREFIX) && value.length <= MAX_DYNAMIC_WORLD_LENGTH;
}

function isValidOption(value: unknown, allowed: Set<string>): value is string {
  return typeof value === "string" && allowed.has(value);
}

export function validateGenerateAlienBody(body: unknown): ValidationResult {
  if (typeof body !== "object" || body === null) {
    return { ok: false, error: "Request body must be a JSON object." };
  }
  const b = body as Record<string, unknown>;

  if (!isValidWorld(b.world)) {
    return { ok: false, error: "Invalid or missing 'world'." };
  }
  if (!isValidOption(b.biochemistry, BIOCHEMISTRY_IDS)) {
    return { ok: false, error: "Invalid or missing 'biochemistry'." };
  }
  if (!isValidOption(b.energy, ENERGY_IDS)) {
    return { ok: false, error: "Invalid or missing 'energy'." };
  }
  if (!isValidOption(b.complexity, COMPLEXITY_IDS)) {
    return { ok: false, error: "Invalid or missing 'complexity'." };
  }
  if (!isValidOption(b.locomotion, LOCOMOTION_IDS)) {
    return { ok: false, error: "Invalid or missing 'locomotion'." };
  }
  if (!isValidOption(b.senses, SENSES_IDS)) {
    return { ok: false, error: "Invalid or missing 'senses'." };
  }

  let fingerprint: string | undefined;
  if (b.fingerprint !== undefined) {
    if (typeof b.fingerprint !== "string" || b.fingerprint.length > MAX_FINGERPRINT_LENGTH) {
      return { ok: false, error: "Invalid 'fingerprint'." };
    }
    fingerprint = b.fingerprint;
  }

  let regenerate: boolean | undefined;
  if (b.regenerate !== undefined) {
    if (typeof b.regenerate !== "boolean") {
      return { ok: false, error: "Invalid 'regenerate'." };
    }
    regenerate = b.regenerate;
  }

  let chosenIndex: number | undefined;
  if (b.chosenIndex !== undefined) {
    const v = b.chosenIndex;
    if (typeof v !== "number" || !Number.isInteger(v) || v < 0 || v > 3) {
      return { ok: false, error: "Invalid 'chosenIndex'." };
    }
    chosenIndex = v;
  }

  let images: string[] | undefined;
  if (b.images !== undefined) {
    if (!Array.isArray(b.images) || b.images.length > MAX_IMAGES) {
      return { ok: false, error: "Invalid 'images'." };
    }
    for (const img of b.images) {
      if (typeof img !== "string" || img.length > MAX_IMAGE_CHARS) {
        return { ok: false, error: "Invalid 'images' entry." };
      }
    }
    images = b.images as string[];
  }

  return {
    ok: true,
    data: {
      world: b.world as string,
      biochemistry: b.biochemistry as string,
      energy: b.energy as string,
      complexity: b.complexity as string,
      locomotion: b.locomotion as string,
      senses: b.senses as string,
      fingerprint,
      regenerate,
      chosenIndex,
      images,
    },
  };
}
