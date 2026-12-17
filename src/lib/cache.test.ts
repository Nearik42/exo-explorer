import { describe, it, expect } from "vitest";
import { getCached, setCache } from "./cache";

describe("cache", () => {
  it("returns undefined for an unknown key", () => {
    expect(getCached("does-not-exist")).toBeUndefined();
  });

  it("returns the stored value for a known key", () => {
    setCache("k1", { a: 1 });
    expect(getCached<{ a: number }>("k1")).toEqual({ a: 1 });
  });

  it("stores and returns primitive values", () => {
    setCache("k2", 42);
    expect(getCached<number>("k2")).toBe(42);
  });

  it("distinguishes a cached null from a miss", () => {
    setCache("k3", null);
    expect(getCached("k3")).toBeNull();        // stored value comes back
    expect(getCached("k3-missing")).toBeUndefined(); // miss is undefined
  });
});
