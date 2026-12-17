"use client";

import { useRef, useEffect, useMemo, useCallback } from "react";
import { PlanetType } from "@/lib/types";

interface ProceduralPlanetProps {
  name: string;
  type: PlanetType;
  temperature?: number | null;
  radius?: number | null;
  displaySize?: number; // px
  animate?: boolean;
}

// --- Seed / Hash ---
function djb2(str: string): number {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

// Seeded PRNG (mulberry32)
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- 2D Value Noise ---
function createNoise2D(seed: number) {
  const SIZE = 256;
  const rng = mulberry32(seed);
  const perm = new Uint8Array(SIZE * 2);
  const grad = new Float32Array(SIZE);

  // Fill gradient table
  for (let i = 0; i < SIZE; i++) {
    grad[i] = rng() * 2 - 1;
    perm[i] = i;
  }
  // Shuffle
  for (let i = SIZE - 1; i > 0; i--) {
    const j = (rng() * (i + 1)) | 0;
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  for (let i = 0; i < SIZE; i++) perm[i + SIZE] = perm[i];

  function fade(t: number) {
    return t * t * t * (t * (t * 6 - 15) + 10);
  }
  function lerp(a: number, b: number, t: number) {
    return a + t * (b - a);
  }
  function hash(x: number, y: number) {
    return perm[(perm[x & 255] + y) & 255];
  }

  return function noise(x: number, y: number): number {
    const xi = Math.floor(x) & 255;
    const yi = Math.floor(y) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const u = fade(xf);
    const v = fade(yf);
    const aa = grad[hash(xi, yi)];
    const ab = grad[hash(xi, yi + 1)];
    const ba = grad[hash(xi + 1, yi)];
    const bb = grad[hash(xi + 1, yi + 1)];
    return lerp(lerp(aa, ba, u), lerp(ab, bb, u), v);
  };
}

// Fractal Brownian Motion (layered noise)
function fbm(
  noise: (x: number, y: number) => number,
  x: number,
  y: number,
  octaves: number = 4,
  lacunarity: number = 2.0,
  gain: number = 0.5
): number {
  let value = 0;
  let amplitude = 1;
  let frequency = 1;
  let maxAmp = 0;
  for (let i = 0; i < octaves; i++) {
    value += noise(x * frequency, y * frequency) * amplitude;
    maxAmp += amplitude;
    amplitude *= gain;
    frequency *= lacunarity;
  }
  return value / maxAmp; // normalize to ~[-1, 1]
}

// --- Color helpers ---
function lerpColor(
  r1: number, g1: number, b1: number,
  r2: number, g2: number, b2: number,
  t: number
): [number, number, number] {
  return [
    r1 + (r2 - r1) * t,
    g1 + (g2 - g1) * t,
    b1 + (b2 - b1) * t,
  ];
}

function hexToRgb(hex: string): [number, number, number] {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

// --- Planet rendering ---
const RES = 512;

function renderPlanet(
  ctx: CanvasRenderingContext2D,
  name: string,
  type: PlanetType,
  temperature: number | null,
  xOffset: number = 0
) {
  const seed = djb2(name);
  const rng = mulberry32(seed);
  const noise = createNoise2D(seed);
  const noise2 = createNoise2D(seed + 12345);

  const cx = RES / 2;
  const cy = RES / 2;
  const r = RES / 2 - 16; // leave room for atmosphere glow

  const imageData = ctx.createImageData(RES, RES);
  const data = imageData.data;

  // Seed-driven variations
  const noiseScale = 3.0 + rng() * 2.0;
  const cloudScale = 4.0 + rng() * 3.0;
  const colorShift = rng();
  const bandCount = 5 + (rng() * 6) | 0;
  const stormCount = 1 + ((rng() * 3) | 0);
  const storms: { sx: number; sy: number; sr: number }[] = [];
  for (let i = 0; i < stormCount; i++) {
    storms.push({
      sx: rng() * 2 - 1,
      sy: (rng() * 1.2 - 0.6),
      sr: 0.05 + rng() * 0.08,
    });
  }
  const craterCount = 5 + ((rng() * 10) | 0);
  const craters: { cx: number; cy: number; cr: number }[] = [];
  for (let i = 0; i < craterCount; i++) {
    craters.push({
      cx: rng() * 2 - 1,
      cy: rng() * 2 - 1,
      cr: 0.03 + rng() * 0.08,
    });
  }

  const temp = temperature ?? 300;

  for (let py = 0; py < RES; py++) {
    for (let px = 0; px < RES; px++) {
      const dx = (px - cx) / r;
      const dy = (py - cy) / r;
      const dist2 = dx * dx + dy * dy;

      if (dist2 > 1.0) continue; // outside planet

      // Spherical mapping for texture
      const dist = Math.sqrt(dist2);
      const nz = Math.sqrt(1 - dist2);
      // Longitude/latitude for spherical projection
      const lon = Math.atan2(dx, nz) / Math.PI + xOffset;
      const lat = Math.asin(dy) / Math.PI;

      let cr = 0, cg = 0, cb = 0;

      switch (type) {
        case "earth-like": {
          const n = fbm(noise, lon * noiseScale, lat * noiseScale, 4);
          const moisture = fbm(noise2, lon * noiseScale * 0.7, lat * noiseScale * 0.7, 3);

          if (temp > 200 && temp < 330) {
            // Temperate: oceans + continents
            const seaLevel = -0.05 + colorShift * 0.15;
            if (n < seaLevel) {
              // Ocean
              const depth = (seaLevel - n) * 3;
              [cr, cg, cb] = lerpColor(30, 80, 160, 15, 40, 100, Math.min(1, depth));
            } else {
              // Land
              const elevation = (n - seaLevel) * 4;
              if (elevation < 0.3) {
                // Lowland green
                [cr, cg, cb] = lerpColor(40, 120, 50, 80, 160, 60, elevation / 0.3);
                if (moisture > 0.2) { cg += 20; }
              } else if (elevation < 0.7) {
                // Highland brown
                [cr, cg, cb] = lerpColor(80, 160, 60, 140, 110, 60, (elevation - 0.3) / 0.4);
              } else {
                // Mountain / snow
                [cr, cg, cb] = lerpColor(140, 110, 60, 220, 220, 230, (elevation - 0.7) / 0.3);
              }
            }
            // Ice caps
            if (Math.abs(lat) > 0.35) {
              const iceFactor = Math.min(1, (Math.abs(lat) - 0.35) * 5);
              [cr, cg, cb] = lerpColor(cr, cg, cb, 230, 240, 250, iceFactor * 0.8);
            }
            // Clouds
            const cloud = fbm(noise2, lon * cloudScale + 0.5, lat * cloudScale, 3);
            if (cloud > 0.25) {
              const cloudOpacity = Math.min(0.7, (cloud - 0.25) * 2.5);
              [cr, cg, cb] = lerpColor(cr, cg, cb, 240, 245, 255, cloudOpacity);
            }
          } else if (temp >= 330) {
            // Hot: scorched
            const n2 = (n + 1) * 0.5;
            [cr, cg, cb] = lerpColor(120, 50, 20, 180, 80, 30, n2);
            if (n > 0.3) {
              [cr, cg, cb] = lerpColor(cr, cg, cb, 200, 60, 20, (n - 0.3) * 2);
            }
          } else {
            // Cold: icy
            const n2 = (n + 1) * 0.5;
            [cr, cg, cb] = lerpColor(180, 200, 220, 230, 240, 250, n2);
            // Some darker patches
            if (n < -0.2) {
              [cr, cg, cb] = lerpColor(cr, cg, cb, 130, 150, 180, (-0.2 - n) * 3);
            }
          }
          break;
        }

        case "super-earth": {
          const n = fbm(noise, lon * noiseScale, lat * noiseScale, 4);
          const volcNoise = fbm(noise2, lon * noiseScale * 1.5, lat * noiseScale * 1.5, 3);

          if (temp > 200 && temp < 400) {
            const seaLevel = -0.1 + colorShift * 0.15;
            if (n < seaLevel) {
              const depth = (seaLevel - n) * 3;
              [cr, cg, cb] = lerpColor(20, 60, 140, 10, 30, 80, Math.min(1, depth));
            } else {
              const elevation = (n - seaLevel) * 3;
              if (elevation < 0.4) {
                [cr, cg, cb] = lerpColor(50, 130, 40, 100, 150, 50, elevation / 0.4);
              } else {
                [cr, cg, cb] = lerpColor(100, 150, 50, 160, 100, 50, (elevation - 0.4) / 0.6);
              }
            }
            // Volcanic spots if warm
            if (temp > 300 && volcNoise > 0.35) {
              const vf = (volcNoise - 0.35) * 4;
              [cr, cg, cb] = lerpColor(cr, cg, cb, 220, 100, 20, Math.min(0.8, vf));
            }
          } else if (temp >= 400) {
            // Very hot super-earth
            const n2 = (n + 1) * 0.5;
            [cr, cg, cb] = lerpColor(100, 40, 15, 200, 90, 25, n2);
            // Lava veins
            if (volcNoise > 0.3) {
              const vf = (volcNoise - 0.3) * 3;
              [cr, cg, cb] = lerpColor(cr, cg, cb, 255, 120, 20, Math.min(0.9, vf));
            }
          } else {
            // Cold super-earth
            const n2 = (n + 1) * 0.5;
            [cr, cg, cb] = lerpColor(160, 180, 210, 220, 230, 245, n2);
          }
          // Ice caps (thicker than earth-like)
          if (Math.abs(lat) > 0.3) {
            const iceFactor = Math.min(1, (Math.abs(lat) - 0.3) * 4);
            [cr, cg, cb] = lerpColor(cr, cg, cb, 220, 235, 250, iceFactor * 0.7);
          }
          // Clouds
          const cloud = fbm(noise2, lon * cloudScale, lat * cloudScale, 3);
          if (cloud > 0.2) {
            const co = Math.min(0.6, (cloud - 0.2) * 2);
            [cr, cg, cb] = lerpColor(cr, cg, cb, 235, 240, 250, co);
          }
          break;
        }

        case "neptune-like": {
          // Horizontal banding + smooth blue-cyan
          const bandNoise = fbm(noise, lon * 1.5, lat * noiseScale * 3, 3);
          const band = Math.sin(lat * Math.PI * bandCount) * 0.4 + bandNoise * 0.3;
          const base = (band + 1) * 0.5;

          const r1 = hexToRgb("#1a4a7a");
          const r2 = hexToRgb("#3498db");
          const r3 = hexToRgb("#5dade2");
          if (base < 0.4) {
            [cr, cg, cb] = lerpColor(...r1, ...r2, base / 0.4);
          } else {
            [cr, cg, cb] = lerpColor(...r2, ...r3, (base - 0.4) / 0.6);
          }
          // Color shift for uniqueness
          cr += (colorShift - 0.5) * 30;
          cg += (colorShift - 0.5) * 15;

          // Cloud wisps
          const wisp = fbm(noise2, lon * cloudScale * 0.8 + 0.3, lat * 8, 3);
          if (wisp > 0.35) {
            const wo = Math.min(0.4, (wisp - 0.35) * 2);
            [cr, cg, cb] = lerpColor(cr, cg, cb, 220, 230, 250, wo);
          }
          break;
        }

        case "gas-giant": {
          // Jupiter/Saturn style bands
          const bandPhase = rng() * Math.PI * 2;
          const bandN = fbm(noise, lon * 2, lat * noiseScale * 2.5, 4);
          const band = Math.sin(lat * Math.PI * bandCount + bandPhase) * 0.5 + bandN * 0.35;
          const bv = (band + 1) * 0.5;

          // Multi-color bands
          const colors: [number, number, number][] = [
            [160 + colorShift * 40, 100 + colorShift * 30, 50],    // brown
            [210, 170 + colorShift * 30, 100],                      // tan
            [230, 200, 160],                                        // cream
            [180 + colorShift * 30, 120, 60],                       // dark brown
            [240, 220, 180],                                        // light
          ];
          const ci = bv * (colors.length - 1);
          const ci0 = Math.floor(ci);
          const ci1 = Math.min(colors.length - 1, ci0 + 1);
          const ct = ci - ci0;
          [cr, cg, cb] = lerpColor(...colors[ci0], ...colors[ci1], ct);

          // Storm spots
          for (const storm of storms) {
            const sdx = lon - storm.sx;
            const sdy = lat - storm.sy;
            const sd = Math.sqrt(sdx * sdx + sdy * sdy);
            if (sd < storm.sr) {
              const sf = 1 - sd / storm.sr;
              [cr, cg, cb] = lerpColor(cr, cg, cb, cr * 0.6, cg * 0.5, cb * 0.4, sf * 0.7);
              // Swirl detail
              const swirl = fbm(noise2, lon * 12, lat * 12, 2);
              cr += swirl * 15;
              cg += swirl * 10;
            }
          }
          break;
        }

        case "hot-jupiter": {
          // Dark red/orange/black bands with embers
          const bandN = fbm(noise, lon * 2, lat * noiseScale * 2, 4);
          const band = Math.sin(lat * Math.PI * bandCount) * 0.5 + bandN * 0.35;
          const bv = (band + 1) * 0.5;

          const colors: [number, number, number][] = [
            [40, 10, 5],       // near-black
            [120, 30, 10],     // dark red
            [180, 60, 15],     // red-orange
            [80, 20, 8],       // dark
            [200, 80, 20],     // bright orange
          ];
          const ci = bv * (colors.length - 1);
          const ci0 = Math.floor(ci);
          const ci1 = Math.min(colors.length - 1, ci0 + 1);
          const ct = ci - ci0;
          [cr, cg, cb] = lerpColor(...colors[ci0], ...colors[ci1], ct);

          // Ember/lava spots on "day side" (left side)
          const ember = fbm(noise2, lon * 6, lat * 6, 3);
          if (ember > 0.3 && dx < 0.2) {
            const ef = (ember - 0.3) * 3 * Math.max(0, 0.5 - dx);
            cr = Math.min(255, cr + ef * 180);
            cg = Math.min(255, cg + ef * 60);
            cb = Math.min(255, cb + ef * 10);
          }

          // Storm spots
          for (const storm of storms) {
            const sdx = lon - storm.sx;
            const sdy = lat - storm.sy;
            const sd = Math.sqrt(sdx * sdx + sdy * sdy);
            if (sd < storm.sr) {
              const sf = 1 - sd / storm.sr;
              [cr, cg, cb] = lerpColor(cr, cg, cb, 220, 60, 10, sf * 0.6);
            }
          }
          break;
        }

        case "sub-earth": {
          // Moon/Mercury: grey with craters
          const n = fbm(noise, lon * noiseScale * 1.5, lat * noiseScale * 1.5, 4);
          const base = (n + 1) * 0.5;
          [cr, cg, cb] = lerpColor(90, 95, 100, 170, 175, 180, base);

          // Craters
          for (const crater of craters) {
            const cdx = lon - crater.cx;
            const cdy = lat - crater.cy;
            const cd = Math.sqrt(cdx * cdx + cdy * cdy);
            if (cd < crater.cr) {
              const cf = cd / crater.cr;
              if (cf > 0.85) {
                // Crater rim (brighter)
                [cr, cg, cb] = lerpColor(cr, cg, cb, 200, 200, 210, (cf - 0.85) * 5);
              } else {
                // Crater floor (darker)
                const depth = 1 - cf / 0.85;
                [cr, cg, cb] = lerpColor(cr, cg, cb, 60, 62, 65, depth * 0.5);
              }
            }
          }
          break;
        }
      }

      // --- Lighting ---
      // Lambertian-like illumination: light from upper-left
      const lightX = -0.5;
      const lightY = -0.3;
      const lightZ = 0.8;
      const lightLen = Math.sqrt(lightX * lightX + lightY * lightY + lightZ * lightZ);
      const dot = (dx * lightX + dy * lightY + nz * lightZ) / lightLen;
      const lighting = Math.max(0.08, dot * 0.5 + 0.5);

      cr *= lighting;
      cg *= lighting;
      cb *= lighting;

      // Specular highlight
      if (dot > 0.85) {
        const spec = ((dot - 0.85) / 0.15) * 0.3;
        cr = Math.min(255, cr + spec * 255);
        cg = Math.min(255, cg + spec * 255);
        cb = Math.min(255, cb + spec * 255);
      }

      // Limb darkening
      const limb = 1 - dist;
      const limbFactor = Math.pow(limb, 0.3);
      cr *= limbFactor;
      cg *= limbFactor;
      cb *= limbFactor;

      const idx = (py * RES + px) * 4;
      data[idx] = Math.max(0, Math.min(255, cr | 0));
      data[idx + 1] = Math.max(0, Math.min(255, cg | 0));
      data[idx + 2] = Math.max(0, Math.min(255, cb | 0));
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imageData, 0, 0);

  // Atmosphere rim glow
  const glowColors: Record<PlanetType, string> = {
    "earth-like": "rgba(100, 180, 255, 0.6)",
    "super-earth": "rgba(80, 200, 120, 0.5)",
    "neptune-like": "rgba(60, 140, 255, 0.6)",
    "gas-giant": "rgba(200, 160, 80, 0.4)",
    "hot-jupiter": "rgba(255, 60, 20, 0.6)",
    "sub-earth": "rgba(150, 150, 160, 0.2)",
  };

  const atmosGrad = ctx.createRadialGradient(cx, cy, r * 0.92, cx, cy, r + 12);
  atmosGrad.addColorStop(0, "transparent");
  atmosGrad.addColorStop(0.5, glowColors[type]);
  atmosGrad.addColorStop(1, "transparent");

  ctx.globalCompositeOperation = "screen";
  ctx.beginPath();
  ctx.arc(cx, cy, r + 12, 0, Math.PI * 2);
  ctx.fillStyle = atmosGrad;
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";
}

export function ProceduralPlanet({
  name,
  type,
  temperature,
  radius,
  displaySize = 300,
  animate = true,
}: ProceduralPlanetProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<number>(0);
  const renderedRef = useRef<string>("");

  const planetKey = useMemo(
    () => `${name}-${type}-${temperature}-${radius}`,
    [name, type, temperature, radius]
  );

  const render = useCallback(
    (xOffset: number = 0) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.clearRect(0, 0, RES, RES);
      renderPlanet(ctx, name, type, temperature ?? null, xOffset);
    },
    [name, type, temperature]
  );

  useEffect(() => {
    // Render static frame immediately
    render(0);
    renderedRef.current = planetKey;

    if (!animate) return;

    let offset = 0;
    let lastTime = 0;
    const FPS_INTERVAL = 1000 / 30; // 30fps throttle

    function tick(time: number) {
      frameRef.current = requestAnimationFrame(tick);
      const delta = time - lastTime;
      if (delta < FPS_INTERVAL) return;
      lastTime = time - (delta % FPS_INTERVAL);
      offset += 0.002; // very slow rotation
      render(offset);
    }

    frameRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameRef.current);
  }, [planetKey, animate, render]);

  // Atmosphere glow color for CSS shadow
  const glowColor = useMemo(() => {
    const colors: Record<PlanetType, string> = {
      "earth-like": "rgba(100, 180, 255, 0.35)",
      "super-earth": "rgba(80, 200, 120, 0.3)",
      "neptune-like": "rgba(60, 140, 255, 0.35)",
      "gas-giant": "rgba(200, 160, 80, 0.25)",
      "hot-jupiter": "rgba(255, 60, 20, 0.4)",
      "sub-earth": "rgba(150, 150, 160, 0.15)",
    };
    return colors[type];
  }, [type]);

  return (
    <div
      className="procedural-planet-wrapper"
      style={{
        width: displaySize,
        height: displaySize,
        position: "relative",
      }}
    >
      {/* Pulsing glow behind planet */}
      <div
        className="procedural-planet-glow"
        style={{
          position: "absolute",
          inset: -displaySize * 0.1,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${glowColor} 0%, transparent 70%)`,
          animation: "procedural-glow-pulse 4s ease-in-out infinite",
        }}
      />
      <canvas
        ref={canvasRef}
        width={RES}
        height={RES}
        style={{
          width: displaySize,
          height: displaySize,
          borderRadius: "50%",
          position: "relative",
        }}
      />
      <style jsx>{`
        @keyframes procedural-glow-pulse {
          0%, 100% { opacity: 0.6; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.08); }
        }
      `}</style>
    </div>
  );
}
