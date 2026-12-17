import { describe, it, expect } from "vitest";
import { deriveExtremePhenomena, mergeCuratedPhenomena, type ExtremePhenomenonInput } from "./extreme-phenomena";

const BASE: ExtremePhenomenonInput = {
  tempRangeK: [250, 300],
  daysideTempK: null,
  medium: "liquid-water",
  pressureAtm: 1,
  atmosphere: [],
  rocky: true,
  icyOceanWorld: false,
  hostIsActiveMDwarf: false,
};

function ids(input: ExtremePhenomenonInput): string[] {
  return deriveExtremePhenomena(input).map((p) => p.id);
}

describe("deriveExtremePhenomena", () => {
  it("K2-141b-like ultra-hot rocky world includes rock rain", () => {
    const result = ids({
      ...BASE,
      tempRangeK: [500, 2500],
      daysideTempK: 2700,
      medium: "thin-atmosphere",
      rocky: true,
    });
    expect(result).toContain("silicate-rain");
  });

  it("hot gaseous world (HD 189733b-style) gets glass rain, not rock rain", () => {
    const result = ids({
      ...BASE,
      tempRangeK: [1000, 1500],
      daysideTempK: 1400,
      medium: "dense-atmosphere",
      rocky: false,
    });
    expect(result).toContain("glass-rain");
    expect(result).not.toContain("silicate-rain");
  });

  it("hot rocky world just below vaporization gets molten-surface, not rock rain", () => {
    const result = ids({
      ...BASE,
      tempRangeK: [800, 1500],
      daysideTempK: 1600,
      rocky: true,
    });
    expect(result).toContain("molten-surface");
    expect(result).not.toContain("silicate-rain");
  });

  it("Titan-like cold methane world includes methane rain", () => {
    const result = ids({
      ...BASE,
      tempRangeK: [90, 94],
      medium: "dense-atmosphere",
      atmosphere: ["nitrogen 95%", "methane 5%"],
      rocky: false,
    });
    expect(result).toContain("methane-rain");
  });

  it("cold liquid-methane medium alone (no atmosphere text) still triggers methane rain", () => {
    const result = ids({
      ...BASE,
      tempRangeK: [80, 120],
      medium: "liquid-methane",
      atmosphere: [],
    });
    expect(result).toContain("methane-rain");
  });

  it("Mars-like thin-atmosphere rocky world includes dust storms", () => {
    const result = ids({
      ...BASE,
      tempRangeK: [130, 308],
      medium: "thin-atmosphere",
      rocky: true,
    });
    expect(result).toContain("dust-storms");
  });

  it("icy ocean world (Europa/Enceladus-like) includes cryovolcanism", () => {
    const result = ids({
      ...BASE,
      tempRangeK: [90, 110],
      icyOceanWorld: true,
    });
    expect(result).toContain("cryovolcanism");
  });

  it("active M-dwarf host includes superflares", () => {
    const result = ids({
      ...BASE,
      hostIsActiveMDwarf: true,
    });
    expect(result).toContain("superflares");
  });

  it("temperate Earth-like world stays empty or minimal", () => {
    const result = deriveExtremePhenomena({
      ...BASE,
      tempRangeK: [270, 300],
      medium: "liquid-water",
      rocky: true,
      icyOceanWorld: false,
      hostIsActiveMDwarf: false,
    });
    expect(result.length).toBe(0);
  });

  it("does not stack rock-rain and dust-storms — a world is either scorching or thin-atmosphere-dusty in these fixtures", () => {
    // Sanity check on conservatism: a merely-thin-atmosphere Mars-like world at
    // moderate temperature should not also claim it's raining rocks.
    const result = ids({
      ...BASE,
      tempRangeK: [130, 308],
      medium: "thin-atmosphere",
      rocky: true,
    });
    expect(result).not.toContain("silicate-rain");
  });
});

describe("mergeCuratedPhenomena", () => {
  it("returns derived list unchanged when no curated entries exist", () => {
    const derived = deriveExtremePhenomena({ ...BASE, icyOceanWorld: true });
    const merged = mergeCuratedPhenomena(derived, undefined);
    expect(merged).toEqual(derived);
  });

  it("curated entry with a matching id replaces the derived (generic) one", () => {
    const derived = deriveExtremePhenomena({ ...BASE, icyOceanWorld: true });
    const genericCryo = derived.find((p) => p.id === "cryovolcanism");
    expect(genericCryo).toBeDefined();

    const merged = mergeCuratedPhenomena(derived, [
      {
        id: "cryovolcanism",
        label: "Cryovolcanism",
        description: "Enceladus-specific migrated flavor text.",
        cause: "Specific cause text.",
        promptHint: "specific prompt hint",
      },
    ]);

    const mergedCryo = merged.find((p) => p.id === "cryovolcanism");
    expect(merged.length).toBe(derived.length); // no duplicate, same count
    expect(mergedCryo?.description).toBe("Enceladus-specific migrated flavor text.");
    expect(mergedCryo?.description).not.toBe(genericCryo?.description);
  });

  it("curated entry with a new id is appended alongside derived ones", () => {
    const derived = deriveExtremePhenomena(BASE); // no phenomena from these base flags
    const merged = mergeCuratedPhenomena(derived, [
      {
        id: "custom-phenomenon",
        label: "Custom",
        description: "d",
        cause: "c",
        promptHint: "p",
      },
    ]);
    expect(merged.length).toBe(derived.length + 1);
    expect(merged.map((p) => p.id)).toContain("custom-phenomenon");
  });
});
