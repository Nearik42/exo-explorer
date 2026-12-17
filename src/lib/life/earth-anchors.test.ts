import { describe, it, expect } from "vitest";
import { temperatureAnchor, pressureAnchor, gravityAnchor, lightAnchor, mediumLabel } from "./earth-anchors";

describe("temperatureAnchor", () => {
  it("cryogenic cold (Europa-like, ~100K) reads as colder than Antarctica's record", () => {
    expect(temperatureAnchor(90, 110)).toContain("Antarctica");
  });

  it("colder than liquid nitrogen for extreme cold (Enceladus night side, ~40K avg)", () => {
    expect(temperatureAnchor(20, 60)).toContain("liquid nitrogen");
  });

  it("room temperature range reads as comfortable", () => {
    expect(temperatureAnchor(285, 295)).toContain("room temperature");
  });

  it("hot rocky world (>2000K) reads as rock-melting", () => {
    expect(temperatureAnchor(2200, 2600)).toContain("vaporize rock");
  });

  it("adds a swing note for wide ranges (Mars-like, 130-308K)", () => {
    const result = temperatureAnchor(130, 308);
    expect(result).toContain("swings from");
  });

  it("omits the swing note for narrow ranges (Titan-like, 90-94K)", () => {
    const result = temperatureAnchor(90, 94);
    expect(result).not.toContain("swings from");
  });
});

describe("pressureAnchor", () => {
  it("vacuum (0 atm) is called out explicitly", () => {
    expect(pressureAnchor(0)).toContain("vacuum");
  });

  it("Mars-like thin atmosphere (0.006 atm) reads as ~35km altitude equivalent", () => {
    const result = pressureAnchor(0.006);
    expect(result).toContain("%");
    expect(result).toMatch(/3[0-9] km altitude/); // lands in the mid-30s km range
  });

  it("near sea-level (1.0-1.5 atm) reads as close to Earth normal", () => {
    expect(pressureAnchor(1.2)).toContain("sea-level");
  });

  it("92 atm reads as roughly 900m ocean depth (matches the master-plan example)", () => {
    const result = pressureAnchor(92);
    expect(result).toContain("910"); // (92-1)*10
  });

  it("K2-18b-like 100 atm reads as ~1000m depth", () => {
    const result = pressureAnchor(100);
    expect(result).toContain("990"); // (100-1)*10
  });
});

describe("gravityAnchor", () => {
  it("near-zero gravity (Enceladus-like, 0.011g) reads as weightless", () => {
    expect(gravityAnchor(0.011)).toContain("float");
  });

  it("Mars-like 0.38g reads as roughly 2.6x jump height", () => {
    const result = gravityAnchor(0.38);
    expect(result).toContain("jump");
    expect(result).toContain("2.6");
  });

  it("Earth-normal gravity (1.0-1.15g) reads as barely noticeable", () => {
    expect(gravityAnchor(1.05)).toContain("barely notice");
  });

  it("high gravity (K2-18b-like 2.6g) reads as weighing multiple times more", () => {
    const result = gravityAnchor(2.6);
    expect(result).toContain("weigh");
    expect(result).toContain("2.6");
  });
});

describe("lightAnchor", () => {
  it("none: permanent darkness", () => {
    expect(lightAnchor("none")).toContain("darkness");
  });
  it("dim: twilight comparison", () => {
    expect(lightAnchor("dim")).toContain("twilight");
  });
  it("moderate: overcast day comparison", () => {
    expect(lightAnchor("moderate")).toContain("overcast");
  });
  it("bright: clear day comparison", () => {
    expect(lightAnchor("bright")).toContain("clear day");
  });
  it("extreme-uv: damage warning", () => {
    expect(lightAnchor("extreme-uv")).toContain("damage");
  });
});

describe("mediumLabel", () => {
  it("covers every medium value with a distinct label", () => {
    const media: Array<Parameters<typeof mediumLabel>[0]> = [
      "liquid-water", "liquid-methane", "dense-atmosphere", "thin-atmosphere", "vacuum-surface",
    ];
    const labels = media.map(mediumLabel);
    expect(new Set(labels).size).toBe(media.length);
  });
});
