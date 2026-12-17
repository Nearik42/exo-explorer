import { describe, it, expect } from "vitest";
import { evaluateWindow } from "./rate-limiter";

const WINDOW_MS = 24 * 60 * 60 * 1000;

describe("evaluateWindow", () => {
  it("allows with 0 prior timestamps, remaining 2", () => {
    const now = Date.now();
    const result = evaluateWindow([], now);
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(2);
  });

  it("allows with 2 prior timestamps, remaining 0", () => {
    const now = Date.now();
    const timestamps = [now - 1000, now - 500];
    const result = evaluateWindow(timestamps, now);
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(0);
  });

  it("denies with 3 prior timestamps within the window, resetAt = oldest + 24h", () => {
    const now = Date.now();
    const oldest = now - 1000;
    const timestamps = [oldest, now - 500, now - 100];
    const result = evaluateWindow(timestamps, now);
    expect(result.allowed).toBe(false);
    expect(result.resetAt).toBe(oldest + WINDOW_MS);
  });

  it("allows when 3 prior timestamps are all older than 24h", () => {
    const now = Date.now();
    const timestamps = [
      now - WINDOW_MS - 3000,
      now - WINDOW_MS - 2000,
      now - WINDOW_MS - 1000,
    ];
    const result = evaluateWindow(timestamps, now);
    expect(result.allowed).toBe(true);
  });
});
