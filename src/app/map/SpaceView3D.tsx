"use client";

import { useRef, useMemo, useState, useCallback, useEffect } from "react";
import { Canvas, useFrame, useThree, ThreeEvent } from "@react-three/fiber";
import { OrbitControls, Stars, Html } from "@react-three/drei";
import * as THREE from "three";
import { starColor, logScale, toCartesian } from "@/lib/starmap-utils";
import type { StarMapSystem } from "@/app/api/starmap/route";

interface Props {
  systems: StarMapSystem[];
  onSelect: (sys: StarMapSystem | null) => void;
  selected: StarMapSystem | null;
}

function createCircleTexture(): THREE.Texture {
  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  gradient.addColorStop(0, "rgba(255, 255, 255, 1.0)");
  gradient.addColorStop(0.4, "rgba(255, 255, 255, 0.8)");
  gradient.addColorStop(1, "rgba(255, 255, 255, 0.0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 32, 32);
  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}

function PointsCloud({ positions, colors, count }: { positions: Float32Array; colors: Float32Array; count: number }) {
  const ref = useRef<THREE.Points>(null);
  const texture = useMemo(() => createCircleTexture(), []);

  useEffect(() => {
    if (!ref.current) return;
    const geom = ref.current.geometry;
    geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geom.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geom.attributes.position.needsUpdate = true;
    geom.attributes.color.needsUpdate = true;
  }, [positions, colors, count]);

  return (
    <points ref={ref}>
      <bufferGeometry />
      <pointsMaterial
        size={0.8}
        vertexColors
        sizeAttenuation
        transparent
        opacity={1.0}
        map={texture}
        alphaMap={texture}
        alphaTest={0.3}
      />
    </points>
  );
}

// Instanced star field using Points for performance
function StarField({
  systems,
  onSelect,
  selected,
}: Props) {
  const [hovered, setHovered] = useState<{ sys: StarMapSystem; pos: THREE.Vector3 } | null>(null);

  const { positions, colors, sizes, systemMap } = useMemo(() => {
    const pos = new Float32Array(systems.length * 3);
    const col = new Float32Array(systems.length * 3);
    const sz = new Float32Array(systems.length);
    const map = new Map<number, StarMapSystem>();
    const tempColor = new THREE.Color();

    for (let i = 0; i < systems.length; i++) {
      const sys = systems[i];
      const cart = toCartesian(sys.ra, sys.dec, sys.distance);
      const scale = logScale(sys.distance) * 30;
      const len = Math.sqrt(cart.x ** 2 + cart.y ** 2 + cart.z ** 2);
      const norm = len > 0 ? { x: cart.x / len, y: cart.y / len, z: cart.z / len } : { x: 0, y: 0, z: 0 };

      pos[i * 3] = norm.x * scale;
      pos[i * 3 + 1] = norm.z * scale; // swap y/z for Three.js coordinate system
      pos[i * 3 + 2] = norm.y * scale;

      if (sys.hasHabitable) {
        col[i * 3] = 0.133;
        col[i * 3 + 1] = 0.827;
        col[i * 3 + 2] = 0.933;
      } else if (sys.planetCount > 0) {
        col[i * 3] = 0.961;
        col[i * 3 + 1] = 0.620;
        col[i * 3 + 2] = 0.043;
      } else {
        col[i * 3] = 0.3;
        col[i * 3 + 1] = 0.3;
        col[i * 3 + 2] = 0.35;
      }

      sz[i] = sys.hasHabitable
        ? 0.12 + Math.min(sys.planetCount, 5) * 0.02
        : 0.05 + Math.min(sys.planetCount, 5) * 0.015;

      map.set(i, sys);
    }

    return { positions: pos, colors: col, sizes: sz, systemMap: map };
  }, [systems]);

  // Use individual meshes for interactivity (Points don't support raycasting well)
  // For performance, we render a Points cloud for visuals + transparent spheres for click targets
  const meshData = useMemo(() => {
    return systems.map((sys, i) => ({
      sys,
      position: new THREE.Vector3(positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]),
      color: starColor(sys.starTemp),
      size: sizes[i],
    }));
  }, [systems, positions, sizes]);

  const handleClick = useCallback(
    (sys: StarMapSystem) => {
      onSelect(sys);
    },
    [onSelect]
  );

  return (
    <>
      {/* Visual points cloud */}
      <PointsCloud positions={positions} colors={colors} count={systems.length} />

      {/* Habitable stars glow layer */}
      {meshData
        .filter((d) => d.sys.hasHabitable)
        .map((d) => (
          <mesh key={`glow-${d.sys.hostname}`} position={d.position}>
            <sphereGeometry args={[0.3, 8, 8]} />
            <meshBasicMaterial color="#22d3ee" transparent opacity={0.08} />
          </mesh>
        ))}

      {/* Invisible click targets */}
      {meshData.map((d) => (
        <mesh
          key={d.sys.hostname}
          position={d.position}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            e.stopPropagation();
            handleClick(d.sys);
          }}
          onPointerOver={(e: ThreeEvent<PointerEvent>) => {
            e.stopPropagation();
            setHovered({ sys: d.sys, pos: d.position });
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            setHovered(null);
            document.body.style.cursor = "auto";
          }}
        >
          <sphereGeometry args={[0.25, 6, 6]} />
          <meshBasicMaterial visible={false} />
        </mesh>
      ))}

      {/* Selection ring */}
      {selected &&
        (() => {
          const d = meshData.find((m) => m.sys.hostname === selected.hostname);
          return d ? (
            <mesh position={d.position}>
              <ringGeometry args={[0.3, 0.4, 24]} />
              <meshBasicMaterial color="#22d3ee" transparent opacity={0.6} side={THREE.DoubleSide} />
            </mesh>
          ) : null;
        })()}

      {/* Hover tooltip */}
      {hovered && (
        <Html position={hovered.pos} center style={{ pointerEvents: "none" }}>
          <div className="px-3 py-2 rounded-lg bg-space-bg/90 backdrop-blur border border-space-border text-sm whitespace-nowrap -translate-y-10">
            <span className="text-space-text font-medium">{hovered.sys.hostname}</span>
            <span className="text-space-text-dim ml-2">
              {(hovered.sys.distance * 3.26).toFixed(1)} ly
            </span>
          </div>
        </Html>
      )}
    </>
  );
}

function SolMarker() {
  return (
    <group>
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[0.25, 16, 16]} />
        <meshBasicMaterial color="#facc15" />
      </mesh>
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[0.5, 16, 16]} />
        <meshBasicMaterial color="#facc15" transparent opacity={0.15} />
      </mesh>
      <Html position={[0, 0.5, 0]} center style={{ pointerEvents: "none" }}>
        <div className="text-xs font-bold text-yellow-300 whitespace-nowrap">Sol</div>
      </Html>
    </group>
  );
}

export default function SpaceView3D({ systems, onSelect, selected }: Props) {
  return (
    <div style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
      <Canvas
        camera={{ position: [0, 5, 20], fov: 75 }}
        gl={{ antialias: true, alpha: false }}
        style={{ width: "100%", height: "100%", background: "#0a0a1a" }}
        onPointerMissed={() => onSelect(null)}
      >
        <ambientLight intensity={0.3} />
        <Stars radius={100} depth={50} count={3000} factor={3} saturation={0} fade speed={0.5} />
        <SolMarker />
        {/* Kepler field direction indicator */}
        <mesh position={[2.5, 0, -2.5]} rotation={[0, Math.PI/4, 0]}>
          <coneGeometry args={[1.5, 5, 16, 1, true]} />
          <meshBasicMaterial color="#22d3ee" transparent opacity={0.05} side={THREE.DoubleSide} wireframe={false} />
        </mesh>
        <StarField systems={systems} onSelect={onSelect} selected={selected} />
        <OrbitControls
          enablePan
          enableZoom
          enableRotate
          minDistance={1}
          maxDistance={50}
          zoomSpeed={0.8}
        />
      </Canvas>
    </div>
  );
}
