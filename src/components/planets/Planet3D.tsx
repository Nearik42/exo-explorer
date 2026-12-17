"use client";

import { useRef, useMemo, useEffect } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Stars } from "@react-three/drei";
import * as THREE from "three";
import { PlanetType } from "@/lib/types";

// ============================================================
// GLSL Noise (WebGL 1 compatible — no overloaded functions)
// ============================================================

const NOISE_GLSL = /* glsl */ `
vec3 mod289_3(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289_4(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute4(vec4 x) { return mod289_4(((x*34.0)+1.0)*x); }
vec4 taylorInvSqrt4(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0/6.0, 1.0/3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289_3(i);
  vec4 p = permute4(permute4(permute4(
    i.z + vec4(0.0, i1.z, i2.z, 1.0))
    + i.y + vec4(0.0, i1.y, i2.y, 1.0))
    + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0)*2.0 + 1.0;
  vec4 s1 = floor(b1)*2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt4(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}

float fbm4(vec3 p) {
  float val = 0.0, amp = 1.0, freq = 1.0, ma = 0.0;
  for (int i = 0; i < 4; i++) { val += snoise(p * freq) * amp; ma += amp; amp *= 0.5; freq *= 2.0; }
  return val / ma;
}
float fbm3(vec3 p) {
  float val = 0.0, amp = 1.0, freq = 1.0, ma = 0.0;
  for (int i = 0; i < 3; i++) { val += snoise(p * freq) * amp; ma += amp; amp *= 0.5; freq *= 2.0; }
  return val / ma;
}
`;

const VERT_SHADER = /* glsl */ `
varying vec3 vNormal;
varying vec3 vPosition;
varying vec2 vUv;
void main() {
  vNormal = normalize(normalMatrix * normal);
  vPosition = (modelMatrix * vec4(position, 1.0)).xyz;
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

// Use float for uType (int uniforms unreliable on mobile WebGL)
const FRAG_SHADER = /* glsl */ `
${NOISE_GLSL}

uniform float uSeed;
uniform float uTime;
uniform float uType; // 0.0=earth, 1.0=super-earth, 2.0=neptune, 3.0=gas-giant, 4.0=hot-jupiter, 5.0=sub-earth
uniform float uTemp; // Kelvin

varying vec3 vNormal;
varying vec3 vPosition;
varying vec2 vUv;

vec3 mx(vec3 a, vec3 b, float t) { return mix(a, b, clamp(t, 0.0, 1.0)); }

// ---- Per-type color functions ----

vec3 colorEarthLike(float lon, float lat, float n, float n2, float temp) {
  vec3 col = vec3(0.5);
  if (temp > 200.0 && temp < 330.0) {
    float sea = -0.05;
    if (n < sea) {
      col = mx(vec3(0.12, 0.31, 0.63), vec3(0.06, 0.16, 0.39), min(1.0, (sea - n) * 3.0));
    } else {
      float e = (n - sea) * 4.0;
      if (e < 0.3) col = mx(vec3(0.16, 0.47, 0.20), vec3(0.31, 0.63, 0.24), e / 0.3);
      else if (e < 0.7) col = mx(vec3(0.31, 0.63, 0.24), vec3(0.55, 0.43, 0.24), (e - 0.3) / 0.4);
      else col = mx(vec3(0.55, 0.43, 0.24), vec3(0.86, 0.86, 0.90), (e - 0.7) / 0.3);
    }
    if (abs(lat) > 0.35) col = mx(col, vec3(0.90, 0.94, 0.98), min(1.0, (abs(lat) - 0.35) * 5.0) * 0.8);
    if (n2 > 0.25) col = mx(col, vec3(0.94, 0.96, 1.0), min(0.7, (n2 - 0.25) * 2.5));
  } else if (temp >= 330.0) {
    // Hot: scorched orange/red, more extreme at higher temps
    float heat = clamp((temp - 330.0) / 1000.0, 0.0, 1.0);
    float nv = (n + 1.0) * 0.5;
    vec3 warm = mx(vec3(0.47, 0.20, 0.08), vec3(0.71, 0.31, 0.12), nv);
    vec3 lava = mx(vec3(0.3, 0.05, 0.0), vec3(0.9, 0.2, 0.0), nv);
    col = mx(warm, lava, heat);
    // Lava cracks at extreme heat
    if (heat > 0.3 && n2 > 0.2) {
      col = mx(col, vec3(1.0, 0.5, 0.1), min(0.8, (n2 - 0.2) * 3.0 * heat));
    }
  } else {
    // Cold: icy
    float cold = clamp((200.0 - temp) / 150.0, 0.0, 1.0);
    float nv = (n + 1.0) * 0.5;
    vec3 cool = mx(vec3(0.71, 0.78, 0.86), vec3(0.90, 0.94, 0.98), nv);
    vec3 frozen = mx(vec3(0.80, 0.85, 0.95), vec3(0.95, 0.97, 1.0), nv);
    col = mx(cool, frozen, cold);
    if (n < -0.2) col = mx(col, vec3(0.50, 0.55, 0.70), (-0.2 - n) * 2.0 * (1.0 - cold));
  }
  return col;
}

vec3 colorSuperEarth(float lon, float lat, float n, float n2, float temp) {
  vec3 col = vec3(0.5);
  if (temp > 200.0 && temp < 400.0) {
    float sea = -0.1;
    if (n < sea) {
      col = mx(vec3(0.08, 0.24, 0.55), vec3(0.04, 0.12, 0.31), min(1.0, (sea - n) * 3.0));
    } else {
      float e = (n - sea) * 3.0;
      if (e < 0.4) col = mx(vec3(0.20, 0.51, 0.16), vec3(0.39, 0.59, 0.20), e / 0.4);
      else col = mx(vec3(0.39, 0.59, 0.20), vec3(0.63, 0.39, 0.20), (e - 0.4) / 0.6);
    }
    if (temp > 300.0 && n2 > 0.35) col = mx(col, vec3(0.86, 0.39, 0.08), min(0.8, (n2 - 0.35) * 4.0));
    if (abs(lat) > 0.3) col = mx(col, vec3(0.86, 0.92, 0.98), min(1.0, (abs(lat) - 0.3) * 4.0) * 0.7);
    if (n2 > 0.2) col = mx(col, vec3(0.92, 0.94, 0.98), min(0.6, (n2 - 0.2) * 2.0));
  } else if (temp >= 400.0) {
    float heat = clamp((temp - 400.0) / 800.0, 0.0, 1.0);
    float nv = (n + 1.0) * 0.5;
    col = mx(vec3(0.39, 0.16, 0.06), vec3(0.78, 0.35, 0.10), nv);
    if (n2 > 0.3) col = mx(col, vec3(1.0, 0.47, 0.08), min(0.9, (n2 - 0.3) * 3.0 * (0.5 + heat)));
  } else {
    float nv = (n + 1.0) * 0.5;
    col = mx(vec3(0.63, 0.71, 0.82), vec3(0.86, 0.90, 0.96), nv);
  }
  return col;
}

vec3 colorNeptune(float lon, float lat, float n, float n2, float seed, float temp) {
  // Horizontal bands — key characteristic of ice giants
  float bandN = fbm3(vec3(lon * 1.5, lat * 9.0, seed));
  float band = sin(lat * 3.14159 * 8.0) * 0.4 + bandN * 0.3;
  float bv = (band + 1.0) * 0.5;
  
  // Temperature affects color: cold=deep blue, warm=lighter
  float warmth = clamp((temp - 50.0) / 300.0, 0.0, 1.0);
  vec3 c1 = mx(vec3(0.04, 0.12, 0.35), vec3(0.08, 0.20, 0.45), warmth); // deep
  vec3 c2 = mx(vec3(0.10, 0.35, 0.70), vec3(0.20, 0.50, 0.80), warmth); // mid
  vec3 c3 = mx(vec3(0.20, 0.50, 0.85), vec3(0.40, 0.65, 0.90), warmth); // light
  
  vec3 col;
  if (bv < 0.4) col = mx(c1, c2, bv / 0.4);
  else col = mx(c2, c3, (bv - 0.4) / 0.6);
  
  // Cloud wisps
  float wisp = fbm3(vec3(lon * 4.0 + seed * 0.1, lat * 6.0, seed + 5.0));
  if (wisp > 0.3) col = mx(col, vec3(0.60, 0.75, 0.95), min(0.45, (wisp - 0.3) * 2.5));
  
  // Dark spot (like Neptune's Great Dark Spot)
  float spotDist = length(vec2(lon - 0.2, lat + 0.15));
  if (spotDist < 0.1) col = mx(col, vec3(0.02, 0.06, 0.20), (1.0 - spotDist / 0.1) * 0.6);
  
  return col;
}

vec3 colorGasGiant(float lon, float lat, float n, float n2, float seed, float temp) {
  // Jupiter/Saturn style bands
  float bandN = fbm4(vec3(lon * 2.0, lat * 7.5, seed));
  float band = sin(lat * 3.14159 * 8.0) * 0.5 + bandN * 0.35;
  float bv = (band + 1.0) * 0.5;
  
  // Temperature affects palette: cold=muted, warm=vivid
  float warmth = clamp((temp - 100.0) / 400.0, 0.0, 1.0);
  vec3 c1 = mx(vec3(0.45, 0.30, 0.15), vec3(0.63, 0.39, 0.20), warmth);
  vec3 c2 = mx(vec3(0.60, 0.50, 0.30), vec3(0.82, 0.67, 0.39), warmth);
  vec3 c3 = mx(vec3(0.70, 0.60, 0.40), vec3(0.94, 0.82, 0.63), warmth);
  vec3 c4 = mx(vec3(0.40, 0.28, 0.14), vec3(0.71, 0.47, 0.24), warmth);
  vec3 c5 = mx(vec3(0.55, 0.45, 0.32), vec3(0.90, 0.78, 0.55), warmth);

  vec3 col;
  if (bv < 0.2) col = mx(c1, c2, bv / 0.2);
  else if (bv < 0.4) col = mx(c2, c3, (bv - 0.2) / 0.2);
  else if (bv < 0.6) col = mx(c3, c4, (bv - 0.4) / 0.2);
  else if (bv < 0.8) col = mx(c4, c5, (bv - 0.6) / 0.2);
  else col = mx(c5, c1, (bv - 0.8) / 0.2);
  
  // Great Red Spot
  float spotDist = length(vec2(lon - 0.3, (lat + 0.12) * 2.0));
  if (spotDist < 0.12) {
    float sf = 1.0 - spotDist / 0.12;
    // Swirl inside spot
    float angle = atan(lat + 0.12, lon - 0.3);
    float swirl = snoise(vec3(cos(angle) * 3.0, sin(angle) * 3.0, seed)) * 0.3;
    col = mx(col, vec3(0.75, 0.25, 0.10), sf * 0.8);
    col += vec3(swirl * sf * 0.1);
  }
  
  return col;
}

vec3 colorHotJupiter(float lon, float lat, float n, float n2, float seed, float temp, vec3 normal, vec3 lightDir) {
  // Dark bands with embers and lava
  float bandN = fbm4(vec3(lon * 2.0, lat * 6.0, seed));
  float band = sin(lat * 3.14159 * 7.0) * 0.5 + bandN * 0.35;
  float bv = (band + 1.0) * 0.5;
  
  float heat = clamp((temp - 800.0) / 2000.0, 0.0, 1.0);
  
  vec3 c1 = mx(vec3(0.16, 0.04, 0.02), vec3(0.25, 0.05, 0.02), heat);
  vec3 c2 = mx(vec3(0.35, 0.08, 0.03), vec3(0.60, 0.15, 0.03), heat);
  vec3 c3 = mx(vec3(0.55, 0.15, 0.04), vec3(0.85, 0.30, 0.06), heat);
  vec3 c4 = vec3(0.20, 0.06, 0.02);
  
  vec3 col;
  if (bv < 0.33) col = mx(c1, c2, bv / 0.33);
  else if (bv < 0.66) col = mx(c2, c3, (bv - 0.33) / 0.33);
  else col = mx(c3, c4, (bv - 0.66) / 0.34);
  
  // Embers on day side — stronger at higher temps
  float daySide = max(0.0, dot(normalize(normal), lightDir));
  float ember = fbm3(vec3(lon * 6.0, lat * 6.0, seed + 99.0));
  if (ember > 0.2) {
    float ef = (ember - 0.2) * 3.0 * daySide * (0.3 + heat * 0.7);
    col += vec3(ef * 0.8, ef * 0.3, ef * 0.05);
  }
  
  // Lava rivers at extreme temps
  if (heat > 0.4) {
    float lava = fbm3(vec3(lon * 10.0, lat * 10.0, seed + 50.0));
    if (lava > 0.4) {
      float lf = (lava - 0.4) * 3.0 * heat;
      col += vec3(lf * 0.6, lf * 0.15, 0.0);
    }
  }
  
  return col;
}

vec3 colorSubEarth(float lon, float lat, float n, float n2, float seed, float temp) {
  // Moon/Mercury: grey with craters
  float nv = (n + 1.0) * 0.5;
  
  // Temp affects tint: cold=blue-grey, warm=brown-grey
  float warmth = clamp(temp / 600.0, 0.0, 1.0);
  vec3 dark = mx(vec3(0.30, 0.32, 0.38), vec3(0.35, 0.30, 0.25), warmth);
  vec3 light = mx(vec3(0.60, 0.62, 0.68), vec3(0.65, 0.58, 0.52), warmth);
  vec3 col = mx(dark, light, nv);
  
  // Craters
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float cx = sin(seed + fi * 2.4) * 0.6;
    float cy = cos(seed + fi * 1.7) * 0.4;
    float cr = 0.02 + sin(seed + fi * 3.1) * 0.015 + 0.015;
    float cd = length(vec2(lon - cx, lat - cy));
    if (cd < cr) {
      float cf = cd / cr;
      if (cf > 0.8) {
        col = mx(col, light + vec3(0.1), (cf - 0.8) * 5.0 * 0.5);
      } else {
        col = mx(col, dark - vec3(0.1), (1.0 - cf / 0.8) * 0.5);
      }
    }
  }
  return col;
}

void main() {
  vec3 nPos = normalize(vPosition);
  float lon = atan(nPos.x, nPos.z) / 3.14159 + uTime * 0.02;
  float lat = asin(clamp(nPos.y, -1.0, 1.0)) / 3.14159;
  
  vec3 noiseP = vec3(lon * 3.0 + uSeed, lat * 3.0, uSeed * 0.1);
  vec3 noiseP2 = vec3(lon * 4.0 + uSeed + 12.345, lat * 4.0, uSeed * 0.1 + 5.0);
  float n = fbm4(noiseP);
  float n2 = fbm3(noiseP2);
  
  vec3 lightDir = normalize(vec3(-0.5, 0.3, 0.8));
  vec3 color = vec3(0.5);
  
  // Float comparison with 0.5 tolerance (robust on all GPUs)
  if (uType < 0.5) {
    color = colorEarthLike(lon, lat, n, n2, uTemp);
  } else if (uType < 1.5) {
    color = colorSuperEarth(lon, lat, n, n2, uTemp);
  } else if (uType < 2.5) {
    color = colorNeptune(lon, lat, n, n2, uSeed, uTemp);
  } else if (uType < 3.5) {
    color = colorGasGiant(lon, lat, n, n2, uSeed, uTemp);
  } else if (uType < 4.5) {
    color = colorHotJupiter(lon, lat, n, n2, uSeed, uTemp, vNormal, lightDir);
  } else {
    color = colorSubEarth(lon, lat, n, n2, uSeed, uTemp);
  }
  
  // ---- Lighting ----
  float diff = max(0.08, dot(vNormal, lightDir) * 0.5 + 0.5);
  color *= diff;
  
  // Specular
  vec3 viewDir = normalize(cameraPosition - vPosition);
  vec3 halfDir = normalize(lightDir + viewDir);
  float spec = pow(max(0.0, dot(vNormal, halfDir)), 32.0) * 0.25;
  color += vec3(spec);
  
  // Limb darkening
  float limb = dot(vNormal, viewDir);
  color *= 0.5 + 0.5 * limb;
  
  gl_FragColor = vec4(color, 1.0);
}
`;

// Atmosphere glow
const ATMOS_VERT = /* glsl */ `
varying vec3 vNormal;
varying vec3 vPosition;
void main() {
  vNormal = normalize(normalMatrix * normal);
  vPosition = (modelMatrix * vec4(position, 1.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const ATMOS_FRAG = /* glsl */ `
uniform vec3 uAtmosColor;
uniform float uAtmosIntensity;
varying vec3 vNormal;
varying vec3 vPosition;
void main() {
  vec3 viewDir = normalize(cameraPosition - vPosition);
  float rim = 1.0 - max(0.0, dot(vNormal, viewDir));
  float glow = pow(rim, 3.0) * uAtmosIntensity;
  gl_FragColor = vec4(uAtmosColor, glow);
}
`;

// ============================================================
// Ring
// ============================================================

function PlanetRing({ innerRadius, outerRadius, color, opacity }: {
  innerRadius: number; outerRadius: number; color: string; opacity: number;
}) {
  const ringGeo = useMemo(() => {
    const geo = new THREE.RingGeometry(innerRadius, outerRadius, 64);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const dist = Math.sqrt(x * x + y * y);
      uv.setXY(i, (dist - innerRadius) / (outerRadius - innerRadius), 0.5);
    }
    return geo;
  }, [innerRadius, outerRadius]);

  return (
    <mesh rotation={[-Math.PI / 2 * 0.85, 0, 0]} geometry={ringGeo}>
      <meshBasicMaterial color={color} side={THREE.DoubleSide} transparent opacity={opacity} />
    </mesh>
  );
}

// ============================================================
// Type mappings
// ============================================================

const TYPE_MAP: Record<PlanetType, number> = {
  "earth-like": 0, "super-earth": 1, "neptune-like": 2,
  "gas-giant": 3, "hot-jupiter": 4, "sub-earth": 5,
};

const ATMOS_COLORS: Record<PlanetType, [number, number, number]> = {
  "earth-like": [0.39, 0.71, 1.0],
  "super-earth": [0.31, 0.78, 0.47],
  "neptune-like": [0.24, 0.55, 1.0],
  "gas-giant": [0.78, 0.63, 0.31],
  "hot-jupiter": [1.0, 0.24, 0.08],
  "sub-earth": [0.59, 0.59, 0.63],
};

const ATMOS_INTENSITY: Record<PlanetType, number> = {
  "earth-like": 1.0, "super-earth": 0.8, "neptune-like": 1.2,
  "gas-giant": 0.6, "hot-jupiter": 1.4, "sub-earth": 0.2,
};

function djb2(str: string): number {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) hash = ((hash << 5) + hash + str.charCodeAt(i)) | 0;
  return Math.abs(hash);
}

// ============================================================
// Planet Sphere — updates uniforms reactively via useFrame
// ============================================================

function PlanetSphere({ name, type, temperature, animate }: {
  name: string; type: PlanetType; temperature: number; animate: boolean;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const seed = useMemo(() => (djb2(name) % 10000) / 100, [name]);

  // Create uniforms once, update reactively in useFrame
  const uniforms = useMemo(() => ({
    uSeed: { value: seed },
    uTime: { value: 0.0 },
    uType: { value: TYPE_MAP[type] as number },
    uTemp: { value: temperature as number },
  }), []); // eslint-disable-line react-hooks/exhaustive-deps

  // Update uniforms when props change (critical for reactivity!)
  useFrame((_, delta) => {
    if (matRef.current) {
      matRef.current.uniforms.uSeed.value = seed;
      matRef.current.uniforms.uType.value = TYPE_MAP[type];
      matRef.current.uniforms.uTemp.value = temperature;
      if (animate) {
        matRef.current.uniforms.uTime.value += delta;
      }
    }
    if (animate && meshRef.current) {
      meshRef.current.rotation.y += delta * 0.08;
    }
  });

  const atmosUniforms = useMemo(() => ({
    uAtmosColor: { value: new THREE.Vector3(...ATMOS_COLORS[type]) },
    uAtmosIntensity: { value: ATMOS_INTENSITY[type] },
  }), [type]);

  const hasRings = type === "gas-giant" || type === "neptune-like";

  return (
    <group>
      <mesh ref={meshRef}>
        <sphereGeometry args={[1, 64, 64]} />
        <shaderMaterial
          ref={matRef}
          vertexShader={VERT_SHADER}
          fragmentShader={FRAG_SHADER}
          uniforms={uniforms}
        />
      </mesh>

      <mesh>
        <sphereGeometry args={[1.08, 64, 64]} />
        <shaderMaterial
          vertexShader={ATMOS_VERT}
          fragmentShader={ATMOS_FRAG}
          uniforms={atmosUniforms}
          transparent
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {hasRings && (
        <PlanetRing
          innerRadius={1.4}
          outerRadius={2.2}
          color={type === "gas-giant" ? "#c9a84c" : "#6699cc"}
          opacity={type === "gas-giant" ? 0.4 : 0.25}
        />
      )}
    </group>
  );
}

// ============================================================
// Preset texture planet
// ============================================================

function PresetPlanet({ textureUrl, animate, type }: {
  textureUrl: string; animate: boolean; type: PlanetType;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const texture = useMemo(() => {
    if (!textureUrl) return null;
    return new THREE.TextureLoader().load(textureUrl);
  }, [textureUrl]);

  const atmosUniforms = useMemo(() => ({
    uAtmosColor: { value: new THREE.Vector3(...ATMOS_COLORS[type]) },
    uAtmosIntensity: { value: ATMOS_INTENSITY[type] },
  }), [type]);

  useFrame((_, delta) => {
    if (animate && meshRef.current) meshRef.current.rotation.y += delta * 0.08;
  });

  if (!texture) return (
    <mesh><sphereGeometry args={[1, 64, 64]} /><meshStandardMaterial color="#333" /></mesh>
  );

  return (
    <group>
      <mesh ref={meshRef}>
        <sphereGeometry args={[1, 64, 64]} />
        <meshStandardMaterial map={texture} />
      </mesh>
      <mesh>
        <sphereGeometry args={[1.08, 64, 64]} />
        <shaderMaterial vertexShader={ATMOS_VERT} fragmentShader={ATMOS_FRAG}
          uniforms={atmosUniforms} transparent side={THREE.BackSide} depthWrite={false} />
      </mesh>
    </group>
  );
}

// ============================================================
// Public component
// ============================================================

interface Planet3DProps {
  name: string;
  type: PlanetType;
  temperature?: number | null;
  size?: number;
  animate?: boolean;
  showStars?: boolean;
  className?: string;
  textureMode?: "procedural" | "preset" | "ai";
  presetTexture?: string;
}

export function Planet3D({
  name, type, temperature, size = 400, animate = true,
  showStars = true, className = "", textureMode = "procedural", presetTexture,
}: Planet3DProps) {
  const temp = temperature ?? 300;

  return (
    <div className={className} style={{ width: size, height: size }}>
      <Canvas
        camera={{ position: [0, 0, 3.0], fov: 45 }}
        gl={{ antialias: true, alpha: true }}
        style={{ background: "transparent" }}
      >
        <ambientLight intensity={0.15} />
        <directionalLight position={[-5, 3, 8]} intensity={1.2} />

        {textureMode === "procedural" ? (
          <PlanetSphere name={name} type={type} temperature={temp} animate={animate} />
        ) : (
          <PresetPlanet textureUrl={presetTexture || ""} animate={animate} type={type} />
        )}

        {showStars && <Stars radius={50} depth={50} count={2000} factor={4} saturation={0} fade speed={0.5} />}
        <OrbitControls enableZoom enablePan={false} minDistance={1.5} maxDistance={6} />
      </Canvas>
    </div>
  );
}
