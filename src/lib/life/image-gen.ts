/**
 * Image generation via Flux Dev (fal.ai) — production provider
 * Two prompt styles run in parallel: "hybrid" (wide shot) and "adapter" (portrait)
 * — see prompt-builder.ts (WP 4D.1) for the environment-first composition logic.
 */

import { type AlienParams } from "@/data/life/alien-config";
import { type EnvironmentConstraints } from "@/lib/life/environment-engine";
import { type CreatureSpec } from "@/lib/life/adaptation-engine";
import { buildEnvironmentFirstPrompt } from "@/lib/life/prompt-builder";

const FAL_KEY = process.env.FAL_KEY;

// === BUILD PROMPTS ===
// Both variants are environment-first (see prompt-builder.ts); "hybrid" frames
// a wide establishing shot, "adapter" a closer creature portrait, so the two
// parallel generations still read as visually distinct choices.

export function buildHybridPrompt(params: AlienParams, env: EnvironmentConstraints, spec: CreatureSpec): string {
  return buildEnvironmentFirstPrompt(params, env, spec, "wide");
}

export function buildAdapterPrompt(params: AlienParams, env: EnvironmentConstraints, spec: CreatureSpec): string {
  return buildEnvironmentFirstPrompt(params, env, spec, "portrait");
}

// === FLUX DEV GENERATION ===

async function generateFluxImage(prompt: string): Promise<{ b64: string | null; error?: string }> {
  if (!FAL_KEY) return { b64: null, error: "no_fal_key" };

  const singleAttempt = async (candidatePrompt: string): Promise<{ b64: string | null; error?: string }> => {
    try {
      const submitRes = await fetch("https://queue.fal.run/fal-ai/flux/dev", {
        method: "POST",
        headers: { Authorization: `Key ${FAL_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: candidatePrompt,
          image_size: "square_hd",
          num_images: 1,
          enable_safety_checker: false,
        }),
      });
      if (!submitRes.ok) {
        return { b64: null, error: `submit_http_${submitRes.status}` };
      }
      const submitData = await submitRes.json().catch(() => ({}));
      if (!submitData.status_url || !submitData.response_url) return { b64: null, error: "submit_failed" };

      // Poll for completion (max ~60s)
      for (let i = 0; i < 30; i++) {
        await new Promise((r) => setTimeout(r, 2000));
        const statusRes = await fetch(submitData.status_url, {
          headers: { Authorization: `Key ${FAL_KEY}` },
        });
        if (!statusRes.ok) continue;
        const status = await statusRes.json().catch(() => ({}));

        if (status.status === "COMPLETED") {
          const resultRes = await fetch(submitData.response_url, {
            headers: { Authorization: `Key ${FAL_KEY}` },
          });
          if (!resultRes.ok) return { b64: null, error: `result_http_${resultRes.status}` };
          const result = await resultRes.json().catch(() => ({}));
          const url = result.images?.[0]?.url;
          if (!url) return { b64: null, error: "no_image_url" };

          // Download and convert to base64
          const imgRes = await fetch(url);
          if (!imgRes.ok) return { b64: null, error: `image_http_${imgRes.status}` };
          const buf = Buffer.from(await imgRes.arrayBuffer());
          return { b64: buf.toString("base64") };
        }
        if (status.status === "FAILED") {
          return { b64: null, error: "generation_failed" };
        }
      }
      return { b64: null, error: "timeout" };
    } catch (e: any) {
      return { b64: null, error: e.message?.slice(0, 100) || "network_error" };
    }
  };

  const compactPrompt =
    `${prompt.split(".").slice(0, 4).join(".")}. ` +
    "Scientific alien lifeform, non-humanoid, realistic nature documentary style, no text, no architecture.";

  const first = await singleAttempt(prompt);
  if (first.b64) return first;

  // Retry once with shorter prompt if provider failed for recoverable reasons.
  if (
    first.error &&
    !first.error.startsWith("submit_http_401") &&
    !first.error.startsWith("submit_http_403") &&
    first.error !== "no_fal_key"
  ) {
    const second = await singleAttempt(compactPrompt);
    if (second.b64) return second;
    return { b64: null, error: `${first.error}|retry:${second.error || "failed"}` };
  }

  return first;
}

// === PUBLIC API ===

export interface GeneratedImages {
  images: string[];          // base64 strings
  promptStyles: string[];    // "hybrid" | "adapter"
  errors: string[];
}

export async function generateAlienImages(
  params: AlienParams,
  env: EnvironmentConstraints,
  spec: CreatureSpec,
): Promise<GeneratedImages> {
  const hybridPrompt = buildHybridPrompt(params, env, spec);
  const adapterPrompt = buildAdapterPrompt(params, env, spec);

  // Generate both in parallel
  const [hybridResult, adapterResult] = await Promise.all([
    generateFluxImage(hybridPrompt),
    generateFluxImage(adapterPrompt),
  ]);

  const images: string[] = [];
  const promptStyles: string[] = [];
  const errors: string[] = [];

  if (hybridResult.b64) {
    images.push(hybridResult.b64);
    promptStyles.push("hybrid");
  } else if (hybridResult.error) {
    errors.push(`hybrid: ${hybridResult.error}`);
  }

  if (adapterResult.b64) {
    images.push(adapterResult.b64);
    promptStyles.push("adapter");
  } else if (adapterResult.error) {
    errors.push(`adapter: ${adapterResult.error}`);
  }

  return { images, promptStyles, errors };
}
