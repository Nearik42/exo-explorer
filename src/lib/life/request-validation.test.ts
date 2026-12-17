import { describe, it, expect } from "vitest";
import { validateGenerateAlienBody } from "./request-validation";

const VALID_BODY = {
  world: "europa",
  biochemistry: "carbon",
  energy: "chemosynthesis",
  complexity: "single-cell",
  locomotion: "swimming",
  senses: "chemoreception",
};

describe("validateGenerateAlienBody", () => {
  it("accepts a fully valid body", () => {
    const result = validateGenerateAlienBody(VALID_BODY);
    expect(result.ok).toBe(true);
  });

  it("accepts a dynamic world", () => {
    const result = validateGenerateAlienBody({ ...VALID_BODY, world: "dynamic:Kepler-22 b" });
    expect(result.ok).toBe(true);
  });

  it("rejects an unknown biochemistry value", () => {
    const result = validateGenerateAlienBody({ ...VALID_BODY, biochemistry: "definitely-not-real" });
    expect(result.ok).toBe(false);
  });

  it("rejects a dynamic world longer than 120 chars", () => {
    const result = validateGenerateAlienBody({ ...VALID_BODY, world: "dynamic:" + "x".repeat(120) });
    expect(result.ok).toBe(false);
  });

  it("rejects a fingerprint longer than 128 chars", () => {
    const result = validateGenerateAlienBody({ ...VALID_BODY, fingerprint: "x".repeat(129) });
    expect(result.ok).toBe(false);
  });

  it("rejects chosenIndex: -1", () => {
    const result = validateGenerateAlienBody({ ...VALID_BODY, chosenIndex: -1 });
    expect(result.ok).toBe(false);
  });

  it("rejects chosenIndex: 1.5", () => {
    const result = validateGenerateAlienBody({ ...VALID_BODY, chosenIndex: 1.5 });
    expect(result.ok).toBe(false);
  });

  it("rejects an images entry longer than 4,000,000 chars", () => {
    const result = validateGenerateAlienBody({ ...VALID_BODY, images: ["a".repeat(4_000_001)] });
    expect(result.ok).toBe(false);
  });

  it("rejects a 5-element images array", () => {
    const result = validateGenerateAlienBody({ ...VALID_BODY, images: ["a", "b", "c", "d", "e"] });
    expect(result.ok).toBe(false);
  });
});
