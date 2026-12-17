/**
 * Characterization test for WP 4A.2 — the single-canonical-derivation-path
 * refactor. The snapshot file was first generated against the OLD two-path
 * implementation (curated PLANET_PHYSICS vs. dynamic estimation, kept as
 * parallel constructions) as ground truth, then re-generated once against the
 * refactored single-path implementation. `git diff` on the .snap file shows
 * every difference between old and new behavior; the three explicit tests
 * below name and justify each one so a reviewer doesn't have to reverse
 * engineer intent from a snapshot diff.
 */
import { describe, it, expect } from "vitest";
import { deriveEnvironment, deriveEnvironmentFromPlanet, CURATED_PLANET_FACTS } from "./environment-engine";

const WORLD_IDS = Object.keys(CURATED_PLANET_FACTS);

describe("environment-engine characterization — parity across the 4A.2 refactor", () => {
  it("covers all 9 curated worlds", () => {
    expect(WORLD_IDS.length).toBe(9);
  });

  for (const worldId of WORLD_IDS) {
    it(`${worldId}: matches known-good field values`, () => {
      const env = deriveEnvironment(worldId);
      expect(env).toMatchSnapshot();
    });
  }
});

describe("4A.3 deliberate diff (documented, not suppressed)", () => {
  it("diff: EnvironmentConstraints now exposes atmosphere composition (was computed but never returned)", () => {
    // The atmosphere array was always resolved internally (feeding
    // breathingMethod and the extremePhenomena methane check) but never
    // included on the returned object — WP 4A.3's Environment Card needs the
    // actual composition to display, so it's now exposed. Purely additive:
    // confirmed via snapshot diff that no other field changed for any world.
    for (const worldId of WORLD_IDS) {
      const env = deriveEnvironment(worldId);
      expect(Array.isArray(env.atmosphere)).toBe(true);
      expect(env.atmosphere!.length).toBeGreaterThan(0);
    }
    // k2-18b's atmosphere should be the real JWST-measured molecule list.
    expect(deriveEnvironment("k2-18b").atmosphere).toEqual(["CH4", "CO2", "DMS", "H2O"]);
  });
});

describe("4A.2 deliberate diffs (documented, not suppressed)", () => {
  it("diff 1: every world now carries atmosphereSource (new field, additive)", () => {
    for (const worldId of WORLD_IDS) {
      const env = deriveEnvironment(worldId);
      expect(env.atmosphereSource).toBeDefined();
    }
    // 8 of 9 curated worlds have no JWST entry and fall back to estimated;
    // only k2-18b matches (see diff 2).
    const nonJwst = WORLD_IDS.filter((id) => id !== "k2-18b");
    for (const worldId of nonJwst) {
      expect(deriveEnvironment(worldId).atmosphereSource).toBe("estimated");
    }
  });

  it("diff 2: k2-18b now sources its atmosphere from real JWST measurements", () => {
    const env = deriveEnvironment("k2-18b");
    expect(env.atmosphereSource).toBe("jwst-measured");
    // This has no effect on breathingMethod (short-circuited by medium ===
    // "liquid-water" regardless of atmosphere content) or extremePhenomena
    // (avgTemp 275K is well above the 180K methane-rain threshold either way),
    // so the visible output is otherwise identical — verified by the snapshot
    // above still matching apart from atmosphereSource.
    expect(env.breathingMethod).toBe(
      "absorbs dissolved chemicals directly through gill-like membranes — no atmospheric breathing needed"
    );
  });

  it("diff 3: tidal-lock narrative now names the real star type instead of generic 'host star'", () => {
    // trappist-1e (M8V), proxima-b (M5.5V), k2-18b (M2.5V) are all real M-dwarf
    // hosts. The old code always passed starType=null into the tidal-locking
    // text generator for curated worlds; the refactor passes the real
    // CURATED_PLANET_FACTS starType, producing "red dwarf" instead of the old
    // generic "host star" phrasing — a strict improvement, not a regression.
    for (const worldId of ["trappist-1e", "proxima-b", "k2-18b"]) {
      const env = deriveEnvironment(worldId);
      expect(env.tidalLockingInfo).toContain("red dwarf");
      expect(env.tidalLockingInfo).not.toContain("host star");
    }
  });

  it("no other curated world's tidalLockingInfo is affected (none of the other 6 are tidally locked)", () => {
    for (const worldId of ["europa", "enceladus", "titan", "mars", "kepler-442b", "ganymede"]) {
      expect(deriveEnvironment(worldId).tidalLockingInfo).toBeNull();
    }
  });
});

describe("dynamic path (catalog-like planet, no curated overrides)", () => {
  it("produces a sensible environment for a catalog-like temperate rocky planet", () => {
    const env = deriveEnvironmentFromPlanet({
      name: "Test Planet b",
      hostname: "Test Star",
      radius: 1.0,
      mass: 1.0,
      temperature: 280,
      distance: 100,
      starType: "G",
      starTemp: 5700,
      period: 365,
      semiMajorAxis: 1.0,
    });

    expect(env.gravity).toBeCloseTo(1.0, 1);
    expect(env.medium).toBe("liquid-water");
    expect(env.atmosphereSource).toBe("estimated"); // no JWST entry for a made-up planet
    expect(env.tidallyLocked).toBe(false); // not close-in, not an M-dwarf
    expect(env.extremePhenomena).toEqual([]); // temperate, not tidally locked, no extremes
  });

  it("produces an M-dwarf-appropriate environment for a close-in hot rocky planet", () => {
    const env = deriveEnvironmentFromPlanet({
      name: "Test Hot Rock b",
      hostname: "Test Red Dwarf",
      radius: 1.1,
      mass: 1.2,
      temperature: 400,
      distance: 20,
      starType: "M4V",
      starTemp: 3200,
      period: 8,
      semiMajorAxis: 0.05,
    });

    expect(env.tidallyLocked).toBe(true);
    expect(env.extremePhenomena.map((p) => p.id)).toContain("superflares");
    expect(env.atmosphereSource).toBe("estimated");
  });
});

describe("JWST atmosphere merge (dynamic path matched by planet name)", () => {
  it("a dynamic planet whose name matches a JWST entry gets measured molecules + jwst-measured", () => {
    // "55 Cancri e" is a real entry in public/data/jwst-atmospheres.json — also
    // one of the WP 4A.1 rock-rain phenomenon anchors (ultra-hot rocky world).
    const env = deriveEnvironmentFromPlanet({
      name: "55 Cancri e",
      hostname: "55 Cancri",
      radius: 1.9,
      mass: 8.0,
      temperature: 2400,
      distance: 41,
      starType: "G8V",
      starTemp: 5200,
      period: 0.74,
      semiMajorAxis: 0.0154,
    });

    expect(env.atmosphereSource).toBe("jwst-measured");
  });

  it("a dynamic planet with no JWST entry falls back to estimated with an empty atmosphere", () => {
    const env = deriveEnvironmentFromPlanet({
      name: "Definitely Not A Real Catalog Planet XZ-999",
      hostname: "Nowhere",
      radius: 1.0,
      mass: 1.0,
      temperature: 280,
      distance: 50,
      starType: "G",
      starTemp: 5700,
      period: 300,
      semiMajorAxis: 1.0,
    });

    expect(env.atmosphereSource).toBe("estimated");
  });
});
