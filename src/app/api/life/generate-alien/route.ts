import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import fs from "fs";
import path from "path";
import { type AlienParams } from "@/data/life/alien-config";
import { calculatePlausibility } from "@/lib/life/alien-plausibility";
import { deriveEnvironment, deriveEnvironmentFromPlanet } from "@/lib/life/environment-engine";
import { deriveCreatureSpec } from "@/lib/life/adaptation-engine";
import { generateLore, type AlienLore } from "@/lib/life/lore-generator";
import { generateAlienImages } from "@/lib/life/image-gen";
import {
  saveAlien,
  findAlienByParams,
  paramsHash,
  CURRENT_IMAGE_GENERATION_VERSION,
} from "@/lib/life/db";
import { fetchAllPlanets } from "@/lib/nasa-api";
import type { Planet } from "@/lib/types";
import {
  classifyPlanetType,
  getDynamicWorldTraitConstraints,
  type DynamicWorldType,
} from "@/lib/life/planet-to-world";
import { getAtmosphereConstraints, type AtmosphereConstraints } from "@/lib/life/atmosphere-constraints";
import { formatWorldLabel } from "@/lib/life/world-display";
import jwstData from "@/../public/data/jwst-atmospheres.json";
import type { CreatureSpec } from "@/lib/life/adaptation-engine";
import { checkRateLimit } from "@/lib/life/rate-limiter";
import { validateGenerateAlienBody } from "@/lib/life/request-validation";
import { detectContentType } from "@/lib/life/image-utils";

const ALIENS_DIR = path.join(process.cwd(), "data", "aliens");
const DYNAMIC_PREFIX = "dynamic:";

function persistImage(id: string, buffer: Buffer): string {
  if (!fs.existsSync(ALIENS_DIR)) fs.mkdirSync(ALIENS_DIR, { recursive: true });
  const filename = `${id}.png`;
  fs.writeFileSync(path.join(ALIENS_DIR, filename), buffer);
  return filename;
}

function normalizePlanetName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

async function resolveDynamicPlanet(world: string): Promise<Planet | null> {
  if (!world.startsWith(DYNAMIC_PREFIX)) return null;
  const rawName = world.slice(DYNAMIC_PREFIX.length).trim();
  if (!rawName) return null;

  const planets = await fetchAllPlanets();
  const normalized = normalizePlanetName(rawName);

  const exact = planets.find((p) => normalizePlanetName(p.name) === normalized);
  if (exact) return exact;

  const byId = planets.find((p) => p.id === rawName.toLowerCase().replace(/[^a-z0-9]+/g, "-"));
  if (byId) return byId;

  return planets.find((p) => normalizePlanetName(p.name).includes(normalized)) || null;
}

function resolveJwstLookupName(world: string, dynamicPlanet: Planet | null): string | null {
  if (dynamicPlanet) return dynamicPlanet.name;
  const nameMap: Record<string, string> = {
    "k2-18b": "K2-18 b",
    "trappist-1e": "TRAPPIST-1 e",
    "proxima-b": "Proxima Centauri b",
    "kepler-442b": "Kepler-442 b",
  };
  return nameMap[world] || world || null;
}

function normalizeImageError(raw: string | undefined): { code: string; message: string } {
  if (!raw) {
    return { code: "generation_failed", message: "Image generation failed for unknown reasons." };
  }
  const normalized = raw.trim();
  const simplified = normalized.includes("|retry:") ? normalized.split("|retry:")[0] : normalized;
  const parts = simplified.split(":");
  const tail = parts[parts.length - 1]?.trim() || simplified;

  switch (tail) {
    case "no_fal_key":
      return {
        code: "no_fal_key",
        message: "Image generation is not configured: missing FAL_KEY on the server.",
      };
    case "submit_failed":
      return {
        code: "provider_submit_failed",
        message: "Image provider request could not be submitted.",
      };
    case "no_image_url":
      return {
        code: "provider_no_image_url",
        message: "Image provider finished but returned no image URL.",
      };
    case "timeout":
      return {
        code: "provider_timeout",
        message: "Image generation timed out. Please retry.",
      };
    case "submit_http_401":
    case "submit_http_403":
      return {
        code: "provider_auth_error",
        message: "Image provider authentication failed. Check FAL_KEY on the server.",
      };
    case "submit_http_429":
      return {
        code: "provider_rate_limited",
        message: "Image provider is rate-limiting requests. Please retry in a minute.",
      };
    case "generation_failed":
      return {
        code: "provider_generation_failed",
        message: "Image provider failed to generate a result.",
      };
    default:
      if (tail.startsWith("submit_http_")) {
        return {
          code: "provider_submit_failed",
          message: `Image provider request failed (${tail.replace("submit_http_", "HTTP ")}).`,
        };
      }
      return {
        code: "generation_failed",
        message: `Image generation failed (${tail}).`,
      };
  }
}

type ScienceLevel = "grounded" | "speculative" | "highly-speculative";

interface ScienceFeedback {
  level: ScienceLevel;
  conflictPoints: number;
  summary: string;
  warnings: string[];
  recommendations: Array<{ trait: string; suggested: string[]; reason: string }>;
  dynamicWorldType: DynamicWorldType | null;
  hasJwstContext: boolean;
}

function buildScienceFeedback(input: {
  params: AlienParams;
  spec: CreatureSpec;
  dynamicPlanet: Planet | null;
  atmosphereConstraints: AtmosphereConstraints | null;
}): ScienceFeedback {
  const { params, spec, dynamicPlanet, atmosphereConstraints } = input;
  const warnings: string[] = [];
  const recommendations: Array<{ trait: string; suggested: string[]; reason: string }> = [];

  let conflictPoints = 0;
  let dynamicWorldType: DynamicWorldType | null = null;

  if (dynamicPlanet) {
    dynamicWorldType = classifyPlanetType(dynamicPlanet);
    const dyn = getDynamicWorldTraitConstraints(dynamicWorldType);

    if (!dyn.biochemistry.includes(params.biochemistry)) {
      conflictPoints += 2;
      warnings.push(`Biochemistry '${params.biochemistry}' is unusual for ${dynamicWorldType}.`);
      recommendations.push({
        trait: "biochemistry",
        suggested: dyn.biochemistry,
        reason: `${dynamicWorldType} typically supports these chemistries.`,
      });
    }
    if (!dyn.energy.includes(params.energy)) {
      conflictPoints += 2;
      warnings.push(`Energy source '${params.energy}' is weakly supported for ${dynamicWorldType}.`);
      recommendations.push({
        trait: "energy",
        suggested: dyn.energy,
        reason: `${dynamicWorldType} conditions favor these metabolic pathways.`,
      });
    }
    if (!dyn.locomotion.includes(params.locomotion)) {
      conflictPoints += 2;
      warnings.push(`Locomotion '${params.locomotion}' conflicts with expected medium/physics of ${dynamicWorldType}.`);
      recommendations.push({
        trait: "locomotion",
        suggested: dyn.locomotion,
        reason: `${dynamicWorldType} physics favor these movement strategies.`,
      });
    }
  }

  if (atmosphereConstraints) {
    if (!atmosphereConstraints.allowedBiochemistry.includes(params.biochemistry)) {
      conflictPoints += 3;
      warnings.push(`JWST atmosphere evidence does not support '${params.biochemistry}' as primary biochemistry.`);
      recommendations.push({
        trait: "biochemistry",
        suggested: atmosphereConstraints.allowedBiochemistry,
        reason: "Based on detected molecules from JWST observations.",
      });
    }
    if (!atmosphereConstraints.allowedEnergy.includes(params.energy)) {
      conflictPoints += 3;
      warnings.push(`JWST atmosphere evidence weakly supports '${params.energy}' as dominant energy strategy.`);
      recommendations.push({
        trait: "energy",
        suggested: atmosphereConstraints.allowedEnergy,
        reason: "Detected molecules imply different likely metabolic pathways.",
      });
    }
    if (atmosphereConstraints.blockedLocomotion.includes(params.locomotion)) {
      conflictPoints += 2;
      warnings.push(`JWST-inferred conditions conflict with locomotion '${params.locomotion}'.`);
      const fallback = ["sessile", "crawling", "floating", "swimming"].filter(
        (v) => !atmosphereConstraints.blockedLocomotion.includes(v)
      );
      recommendations.push({
        trait: "locomotion",
        suggested: fallback,
        reason: "Based on atmospheric/physical plausibility from observations.",
      });
    }
  }

  for (const tc of spec.traitCompatibility) {
    if (tc.compatible === "unusual") conflictPoints += 1;
    if (tc.compatible === "implausible") conflictPoints += 2;
  }

  let level: ScienceLevel = "grounded";
  if (conflictPoints >= 7) level = "highly-speculative";
  else if (conflictPoints >= 3) level = "speculative";

  const summary =
    level === "grounded"
      ? "Scientifically grounded combination: traits align well with known constraints."
      : level === "speculative"
        ? "Speculative combination: some traits conflict with likely planetary conditions."
        : "Highly speculative combination: multiple traits conflict with observed/derived constraints.";

  return {
    level,
    conflictPoints,
    summary,
    warnings,
    recommendations,
    dynamicWorldType,
    hasJwstContext: !!atmosphereConstraints,
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Validate the request shape before spending any rate-limit quota or doing work.
    const validation = validateGenerateAlienBody(body);
    if (!validation.ok) {
      return NextResponse.json(
        { error: "invalid_request", message: validation.error },
        { status: 400 }
      );
    }
    const validated = validation.data;

    // Rate limiting — check before any expensive work
    const xff = req.headers.get("x-forwarded-for");
    const ip = (xff ? xff.split(",").map((s) => s.trim()).filter(Boolean).pop() : null)
      || req.headers.get("x-real-ip")
      || "unknown";
    const fingerprint = validated.fingerprint;
    const rateLimit = checkRateLimit(ip, fingerprint);

    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          error: "rate_limited",
          message: "You have used all 3 free generations for today. Come back tomorrow or use your own API key (coming soon).",
          remaining: 0,
          resetAt: rateLimit.resetAt,
        },
        { status: 429 }
      );
    }

    const params: AlienParams = {
      world: validated.world,
      biochemistry: validated.biochemistry,
      energy: validated.energy,
      complexity: validated.complexity,
      locomotion: validated.locomotion,
      senses: validated.senses,
    };
    const forceRegenerate = validated.regenerate === true;
    const chosenIndex = validated.chosenIndex;
    const hash = paramsHash(params);
    const warnings: string[] = [];

    let dynamicPlanet: Planet | null = null;
    if (params.world.startsWith(DYNAMIC_PREFIX)) {
      try {
        dynamicPlanet = await resolveDynamicPlanet(params.world);
        if (!dynamicPlanet) {
          warnings.push(`Dynamic world '${params.world}' could not be resolved to a catalog planet. Using dynamic fallback environment.`);
        }
      } catch (err) {
        warnings.push(`Dynamic world lookup failed for '${params.world}'. Using dynamic fallback environment.`);
        console.warn("dynamic world lookup failed:", err);
      }
    }

    const plausibility = calculatePlausibility(params);
    const env = dynamicPlanet ? deriveEnvironmentFromPlanet(dynamicPlanet) : deriveEnvironment(params.world);
    const spec = deriveCreatureSpec(params, env);

    const jwstLookupName = resolveJwstLookupName(params.world, dynamicPlanet);
    const atmosphereConstraints = jwstLookupName
      ? getAtmosphereConstraints(
          (jwstData.planets || []) as any,
          jwstLookupName,
          dynamicPlanet?.temperature ?? null
        )
      : null;

    const scienceFeedback = buildScienceFeedback({
      params,
      spec,
      dynamicPlanet,
      atmosphereConstraints,
    });
    const loreParams: AlienParams = {
      ...params,
      world: dynamicPlanet?.name || formatWorldLabel(params.world),
    };

    const baseResponse = {
      env, spec,
      plausibilityScore: plausibility.score,
      plausibilityLabel: plausibility.label,
      reasoning: plausibility.reasoning,
      traitCompatibility: spec.traitCompatibility,
      scienceFeedback,
      warnings,
      dynamicWorldResolved: !!dynamicPlanet,
      dynamicWorldName: dynamicPlanet?.name || null,
    };

    // === CHOICE MODE: User picked from 2 variants ===
    if (chosenIndex !== undefined && validated.images) {
      const chosen = validated.images[chosenIndex];
      if (chosen) {
        const buffer = Buffer.from(chosen, "base64");
        if (buffer.length > 3_000_000 || !["image/png", "image/jpeg"].includes(detectContentType(buffer))) {
          return NextResponse.json(
            { error: "invalid_request", message: "Invalid or oversized image data." },
            { status: 400 }
          );
        }
        const alienId = randomUUID();
        const filename = persistImage(alienId, buffer);
        const lore = await generateLore(loreParams, env, spec);
        let persisted = true;

        try {
          saveAlien({
            id: alienId, params_hash: hash, ...params,
            plausibility: plausibility.score, plausibility_label: plausibility.label,
            image_filename: filename, description: lore.summary,
            lore_name: lore.name, lore_nickname: lore.nickname,
            lore_summary: lore.summary, lore_habitat: lore.habitat,
            lore_biology: lore.biology, lore_behavior: lore.behavior,
            lore_fun_fact: lore.funFact,
            environment_json: JSON.stringify(env),
            creature_spec_json: JSON.stringify(spec),
            science_feedback_json: JSON.stringify(scienceFeedback),
            generation_version: CURRENT_IMAGE_GENERATION_VERSION,
            source_type: "generated",
            metadata_complete: 1,
          });
        } catch (error) {
          persisted = false;
          warnings.push("Alien could not be persisted to database; returning non-cached result.");
          console.warn("saveAlien failed (choice mode):", error);
          try { fs.unlinkSync(path.join(ALIENS_DIR, filename)); } catch {}
        }

        return NextResponse.json({
          imageUrl: `data:image/png;base64,${chosen}`,
          alienId: persisted ? alienId : null, cached: false, chosen: true, persisted,
          lore, remaining: rateLimit.remaining, ...baseResponse,
        });
      }
    }

    // === CACHE CHECK ===
    if (!forceRegenerate) {
      let existing = null;
      try {
        existing = findAlienByParams(params);
      } catch (error) {
        warnings.push("Cache lookup unavailable (database I/O); generated fresh response.");
        console.warn("findAlienByParams failed:", error);
      }
      if (existing?.image_filename) {
        const safeName = existing.image_filename.replace(/[^a-z0-9-_.]/gi, "");
        const imgPath = path.join(ALIENS_DIR, safeName);
        if (fs.existsSync(imgPath)) {
          const buffer = fs.readFileSync(imgPath);
          const base64 = buffer.toString("base64");
          const lore: AlienLore | null = existing.lore_name ? {
            name: existing.lore_name, nickname: existing.lore_nickname || "",
            summary: existing.lore_summary || "", habitat: existing.lore_habitat || "",
            biology: existing.lore_biology || "", behavior: existing.lore_behavior || "",
            funFact: existing.lore_fun_fact || "",
          } : null;

          return NextResponse.json({
            imageUrl: `data:image/png;base64,${base64}`,
            alienId: existing.id, cached: true, existing: true,
            lore, remaining: rateLimit.remaining, ...baseResponse,
          });
        }
      }
    }

    // === GENERATE: Two variants via Flux Dev ===
    const { images, promptStyles, errors } = await generateAlienImages(params, env, spec);

    if (images.length === 0) {
      const lore = await generateLore(loreParams, env, spec);
      const normalizedError = normalizeImageError(errors[0]);
      return NextResponse.json({
        imageUrl: null, images: null, alienId: null, cached: false,
        lore,
        error: normalizedError.code,
        errorMessage: normalizedError.message,
        errorDetails: errors,
        fallback: true,
        remaining: rateLimit.remaining, ...baseResponse,
      });
    }

    // If only 1 succeeded, auto-save with lore
    if (images.length === 1) {
      const buffer = Buffer.from(images[0], "base64");
      const alienId = randomUUID();
      const filename = persistImage(alienId, buffer);
      const lore = await generateLore(loreParams, env, spec);
      let persisted = true;

      try {
        saveAlien({
          id: alienId, params_hash: hash, ...params,
          plausibility: plausibility.score, plausibility_label: plausibility.label,
          image_filename: filename, description: lore.summary,
          lore_name: lore.name, lore_nickname: lore.nickname,
          lore_summary: lore.summary, lore_habitat: lore.habitat,
          lore_biology: lore.biology, lore_behavior: lore.behavior,
          lore_fun_fact: lore.funFact,
          environment_json: JSON.stringify(env),
          creature_spec_json: JSON.stringify(spec),
          science_feedback_json: JSON.stringify(scienceFeedback),
          generation_version: CURRENT_IMAGE_GENERATION_VERSION,
          source_type: "generated",
          metadata_complete: 1,
        });
      } catch (error) {
        persisted = false;
        warnings.push("Alien could not be persisted to database; returning non-cached result.");
        console.warn("saveAlien failed (single image mode):", error);
        try { fs.unlinkSync(path.join(ALIENS_DIR, filename)); } catch {}
      }

      return NextResponse.json({
        imageUrl: `data:image/png;base64,${images[0]}`,
        alienId: persisted ? alienId : null, cached: false, lore, promptStyle: promptStyles[0], persisted,
        remaining: rateLimit.remaining, ...baseResponse,
      });
    }

    // === RETURN BOTH for user choice ===
    return NextResponse.json({
      imageUrl: null, images, promptStyles,
      alienId: null, cached: false, chooseFrom: images.length,
      remaining: rateLimit.remaining, ...baseResponse,
    });
  } catch (error) {
    console.error("generate-alien error:", error);
    return NextResponse.json({ error: "internal" }, { status: 500 });
  }
}
