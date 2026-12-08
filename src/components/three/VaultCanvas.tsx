"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import * as THREE from "three";

function CryptographicVaultMesh({ reducedMotion }: { reducedMotion: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  const torusGeo = useMemo(() => new THREE.TorusKnotGeometry(0.92, 0.26, 180, 28, 2, 3), []);
  const torusMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#52525B",
        metalness: 0.72,
        roughness: 0.26,
        emissive: "#064E3B",
        emissiveIntensity: 0.24,
      }),
    [],
  );

  const torusWireMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: "#10B981",
        wireframe: true,
        transparent: true,
        opacity: 0.14,
      }),
    [],
  );

  const wireGeo = useMemo(() => new THREE.IcosahedronGeometry(2.05, 1), []);
  const wireMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: "#10B981",
        wireframe: true,
        transparent: true,
        opacity: 0.24,
      }),
    [],
  );

  const ringGeo = useMemo(() => new THREE.TorusGeometry(2.35, 0.012, 16, 120), []);
  const ringMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: "#10B981",
        transparent: true,
        opacity: 0.45,
      }),
    [],
  );

  const nodeGeo = useMemo(() => new THREE.OctahedronGeometry(0.055, 0), []);
  const nodeMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: "#10B981",
      }),
    [],
  );

  const nodePositions = useMemo(() => {
    const pts: [number, number, number][] = [];
    const count = 8;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      pts.push([Math.cos(angle) * 2.35, Math.sin(angle) * 2.35, 0]);
    }
    return pts;
  }, []);

  // Explicit GPU resource disposal on unmount
  useEffect(() => {
    return () => {
      torusGeo.dispose();
      torusMat.dispose();
      torusWireMat.dispose();
      wireGeo.dispose();
      wireMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      nodeGeo.dispose();
      nodeMat.dispose();
    };
  }, [torusGeo, torusMat, torusWireMat, wireGeo, wireMat, ringGeo, ringMat, nodeGeo, nodeMat]);

  useFrame((state, delta) => {
    if (reducedMotion) return;
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.22;
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        state.pointer.y * 0.28,
        0.05,
      );
      groupRef.current.rotation.z = THREE.MathUtils.lerp(
        groupRef.current.rotation.z,
        -state.pointer.x * 0.2,
        0.05,
      );
    }
    if (ringRef.current) {
      ringRef.current.rotation.z -= delta * 0.14;
    }
  });

  return (
    <Float
      speed={reducedMotion ? 0 : 1.4}
      rotationIntensity={reducedMotion ? 0 : 0.12}
      floatIntensity={reducedMotion ? 0 : 0.2}
      floatingRange={[-0.06, 0.06]}
    >
      <group ref={groupRef}>
        <mesh geometry={torusGeo} material={torusMat} />
        <mesh geometry={torusGeo} material={torusWireMat} scale={1.006} />
        <mesh geometry={wireGeo} material={wireMat} />
        <group ref={ringRef} rotation={[Math.PI / 3.2, 0.3, 0]}>
          <mesh geometry={ringGeo} material={ringMat} />
          {nodePositions.map((pos, idx) => (
            <mesh key={idx} position={pos} geometry={nodeGeo} material={nodeMat} />
          ))}
        </group>
      </group>
    </Float>
  );
}

export function VaultCanvasFallback() {
  return (
    <div
      className="flex h-full w-full items-center justify-center rounded-[6px] border border-white/[0.08] bg-[#111114]/60"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 200 200"
        className="h-44 w-44 text-emerald-500/40"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
      >
        <circle cx="100" cy="100" r="76" strokeDasharray="4 4" />
        <circle cx="100" cy="100" r="52" className="text-white/15" />
        <polygon points="100,34 157,67 157,133 100,166 43,133 43,67" className="text-emerald-500/60" />
      </svg>
    </div>
  );
}

export default function VaultCanvas() {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return (
    <div className="relative mx-auto flex h-[360px] w-full items-center justify-center sm:h-[440px] lg:h-[520px]">
      <Suspense fallback={<VaultCanvasFallback />}>
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 0, 5.7], fov: 44 }}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        >
          <ambientLight intensity={0.95} />
          <directionalLight position={[4, 5, 4]} intensity={2.8} color="#FAFAFA" />
          <directionalLight position={[-4, 2, -3]} intensity={1.5} color="#D4D4D8" />
          <pointLight position={[-4, -3, 3]} intensity={4.0} color="#10B981" />
          <pointLight position={[3, -3, -2]} intensity={2.2} color="#34D399" />
          <CryptographicVaultMesh reducedMotion={reducedMotion} />
        </Canvas>
      </Suspense>
    </div>
  );
}
