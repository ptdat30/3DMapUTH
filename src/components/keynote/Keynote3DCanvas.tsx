'use client';

import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  Environment,
  Html,
  Lightformer,
  OrbitControls,
  useGLTF,
} from '@react-three/drei';
import {
  Bloom,
  EffectComposer,
  ToneMapping,
  Vignette,
} from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import gsap from 'gsap';
import {
  AiLaserPreset,
  KEYNOTE_SLIDES,
  PAIN_PINS,
} from './keynoteData';

useGLTF.preload('/models/cs1/toa_a.glb');
useGLTF.preload('/models/cs1/toa_b.glb');
useGLTF.preload('/models/cs1/toa_c.glb');

interface Keynote3DCanvasProps {
  slideIndex: number; // 0-indexed (0..11)
  exploded2D: boolean;
  activeLaser: AiLaserPreset | null;
  scanPulseKey: number;
}

const BASE_Y = -0.32;
const STATIC_VEC = new THREE.Vector3();
const STATIC_COLOR_NIGHT = new THREE.Color('#060b13');
const STATIC_COLOR_ALERT = new THREE.Color('#120a0d');
const STATIC_COLOR_DAWN = new THREE.Color('#131424');

/* ============================================================================
   1. Atmospheric Floating Light Particles (Zero-Allocation GPU Buffer)
   ============================================================================ */
function AtmosphericParticles({ isDawn }: { isDawn: boolean }) {
  const pointsRef = useRef<THREE.Points>(null);

  const { geometry, material } = useMemo(() => {
    const count = 260;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const cCyan = new THREE.Color('#00e5ff');
    const cWarm = new THREE.Color('#f59e0b');
    const cWhite = new THREE.Color('#e2f4ff');

    for (let i = 0; i < count; i++) {
      const r = 2.6 + ((i * 73) % 100) * 0.095;
      const theta = ((i * 137.5) * Math.PI) / 180;
      const y = -0.3 + ((i * 29) % 100) * 0.065;
      positions[i * 3] = Math.cos(theta) * r;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(theta) * r;

      const pick = i % 5 === 0 ? cWarm : i % 3 === 0 ? cCyan : cWhite;
      colors[i * 3] = pick.r;
      colors[i * 3 + 1] = pick.g;
      colors[i * 3 + 2] = pick.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.055,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    return { geometry: geo, material: mat };
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((_, delta) => {
    if (!pointsRef.current) return;
    pointsRef.current.rotation.y += delta * (isDawn ? 0.035 : 0.022);
  });

  return <points ref={pointsRef} geometry={geometry} material={material} />;
}

/* ============================================================================
   2. Custom GLSL Radar Scanning Wave Ring (Triggers on Slide Change)
   ============================================================================ */
function ScanningWaveShader({ pulseKey }: { pulseKey: number }) {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const progressRef = useRef({ value: 1.0 });

  const shaderArgs = useMemo(
    () => ({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uProgress: { value: 1.0 },
        uColor: { value: new THREE.Color(0.0, 2.2, 2.6) }, // HDR > 1 for selective Bloom
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uProgress;
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          vec2 p = vUv - 0.5;
          float dist = length(p) * 2.0;
          float radius = uProgress * 1.02;
          float ring = smoothstep(radius - 0.075, radius, dist) * (1.0 - smoothstep(radius, radius + 0.025, dist));
          float trail = smoothstep(radius - 0.22, radius, dist) * (1.0 - step(radius, dist)) * 0.22;
          float fade = 1.0 - smoothstep(0.68, 1.0, uProgress);
          float alpha = (ring + trail) * fade;
          if (alpha < 0.005) discard;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
    }),
    [],
  );

  useEffect(() => {
    progressRef.current.value = 0.0;
    const tween = gsap.to(progressRef.current, {
      value: 1.0,
      duration: 1.45,
      ease: 'power2.out',
    });
    return () => {
      tween.kill();
    };
  }, [pulseKey]);

  useFrame(() => {
    if (matRef.current) {
      matRef.current.uniforms.uProgress.value = progressRef.current.value;
    }
  });

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, BASE_Y + 0.015, 0]}>
      <planeGeometry args={[12.5, 12.5]} />
      <shaderMaterial ref={matRef} args={[shaderArgs]} toneMapped={false} />
    </mesh>
  );
}

/* ============================================================================
   3. Ground Architectural Pedestal & Radar Sweep
   ============================================================================ */
function RadarPedestal({ alertMode }: { alertMode: boolean }) {
  const sweepRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (sweepRef.current) {
      sweepRef.current.rotation.z -= delta * 0.52;
    }
    if (ringRef.current) {
      const mat = ringRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.12 + 0.07 * Math.sin(state.clock.elapsedTime * 2.2);
    }
  });

  const ringColor = alertMode ? '#f97316' : '#00e5ff';

  return (
    <group position={[0, BASE_Y, 0]}>
      {/* Shadow-receiving architectural disc */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <circleGeometry args={[3.25, 96]} />
        <meshStandardMaterial
          color="#060f1c"
          roughness={0.85}
          metalness={0.18}
          transparent
          opacity={0.92}
        />
      </mesh>

      {/* Coordinate Polar Grid */}
      <polarGridHelper args={[3.2, 16, 5, 72, '#0ea5e9', '#0e2845']} position={[0, -0.01, 0]} />

      {/* Crisp Glowing Outer Ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, 0]}>
        <ringGeometry args={[3.16, 3.22, 112]} />
        <meshBasicMaterial
          color={alertMode ? [2.2, 0.85, 0.25] : [0, 1.9, 2.2]}
          toneMapped={false}
          side={THREE.DoubleSide}
          transparent
          opacity={0.85}
        />
      </mesh>

      {/* Pulsing Halo */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.007, 0]}>
        <ringGeometry args={[3.26, 3.48, 96]} />
        <meshBasicMaterial color={ringColor} side={THREE.DoubleSide} transparent opacity={0.16} />
      </mesh>

      {/* Rotating Radar Scan Sector */}
      <mesh ref={sweepRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]}>
        <circleGeometry args={[3.14, 48, 0, Math.PI / 4]} />
        <meshBasicMaterial color={ringColor} side={THREE.DoubleSide} transparent opacity={0.09} />
      </mesh>
    </group>
  );
}

/* ============================================================================
   4. Hero 3D Campus Models (Toa A Center + Wireframe/Exploded Morph + B & C Wings)
   ============================================================================ */
function CampusHeroModels({
  slideIndex,
  exploded2D,
}: {
  slideIndex: number;
  exploded2D: boolean;
}) {
  const toaA = useGLTF('/models/cs1/toa_a.glb');
  const toaB = useGLTF('/models/cs1/toa_b.glb');
  const toaC = useGLTF('/models/cs1/toa_c.glb');

  const centerGroupRef = useRef<THREE.Group>(null);
  const wingsGroupRef = useRef<THREE.Group>(null);

  const isWireframe = slideIndex === 1; // Slide 2: Pain Points Wireframe Mode
  const isNodeGraph = slideIndex === 4; // Slide 5: Shrink building into holographic center
  const showWings = slideIndex === 2 || slideIndex === 10 || slideIndex === 11; // Slides 3, 11, 12

  // Clone scenes once so we can safely mutate materials for wireframe / exploded ghosting
  const clonedA = useMemo(() => {
    const clone = toaA.scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const s = 4.1 / maxDim;
    clone.scale.setScalar(s);
    clone.position.set(-center.x * s, -box.min.y * s + BASE_Y, -center.z * s);
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData.origMaterial = mesh.material;
      }
    });
    return clone;
  }, [toaA.scene]);

  const clonedB = useMemo(() => {
    const clone = toaB.scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const s = 2.65 / maxDim;
    clone.scale.setScalar(s);
    clone.position.set(-center.x * s - 3.05, -box.min.y * s + BASE_Y, -center.z * s - 1.55);
    return clone;
  }, [toaB.scene]);

  const clonedC = useMemo(() => {
    const clone = toaC.scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const s = 2.45 / maxDim;
    clone.scale.setScalar(s);
    clone.position.set(-center.x * s + 3.05, -box.min.y * s + BASE_Y, -center.z * s - 1.5);
    return clone;
  }, [toaC.scene]);

  const wireMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(2.1, 0.62, 0.25),
        wireframe: true,
        transparent: true,
        opacity: 0.72,
        toneMapped: false,
      }),
    [],
  );

  const ghostMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.16,
        roughness: 0.2,
        metalness: 0.5,
        depthWrite: false,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      wireMaterial.dispose();
      ghostMaterial.dispose();
    };
  }, [wireMaterial, ghostMaterial]);

  // Swap materials cleanly when entering Wireframe (Slide 2) or Exploded 2D (Slide 7)
  useEffect(() => {
    const useExplodedGhost = slideIndex === 6 && exploded2D;
    clonedA.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (isWireframe) {
          mesh.material = wireMaterial;
        } else if (useExplodedGhost) {
          mesh.material = ghostMaterial;
        } else if (mesh.userData.origMaterial) {
          mesh.material = mesh.userData.origMaterial;
        }
      }
    });
  }, [clonedA, isWireframe, exploded2D, slideIndex, wireMaterial, ghostMaterial]);

  // Smooth GSAP morph for Center Scale (Slide 5 Node Graph) & Exploded Roof Elevation (Slide 7)
  useEffect(() => {
    if (!centerGroupRef.current) return;
    const targetScale = isNodeGraph ? 0.56 : 1.0;
    const targetY = slideIndex === 6 && exploded2D ? 0.95 : 0;

    gsap.to(centerGroupRef.current.scale, {
      x: targetScale,
      y: targetScale,
      z: targetScale,
      duration: 1.05,
      ease: 'power3.inOut',
    });
    gsap.to(centerGroupRef.current.position, {
      y: targetY,
      duration: 1.0,
      ease: 'power3.inOut',
    });
  }, [isNodeGraph, exploded2D, slideIndex]);

  // Smooth GSAP rise/hide for flanking CS1 buildings (Toa B & Toa C)
  useEffect(() => {
    if (!wingsGroupRef.current) return;
    gsap.to(wingsGroupRef.current.scale, {
      x: showWings ? 1 : 0.001,
      y: showWings ? 1 : 0.001,
      z: showWings ? 1 : 0.001,
      duration: 1.1,
      ease: 'power3.inOut',
    });
  }, [showWings]);

  return (
    <>
      <group ref={centerGroupRef}>
        <primitive object={clonedA} />
      </group>
      <group ref={wingsGroupRef} scale={[0.001, 0.001, 0.001]}>
        <primitive object={clonedB} />
        <primitive object={clonedC} />
      </group>
    </>
  );
}

/* ============================================================================
   5. Slide 2 — 3D Floating Warning Pins around Wireframe Building
   ============================================================================ */
function WarningPins3D({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return (
    <group>
      {PAIN_PINS.map((pin) => (
        <group key={pin.id} position={pin.position}>
          <mesh position={[0, -0.35, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.7, 8]} />
            <meshBasicMaterial color={[2.4, 0.75, 0.25]} toneMapped={false} />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.085, 16, 16]} />
            <meshBasicMaterial color={[2.8, 0.85, 0.25]} toneMapped={false} />
          </mesh>
          <Html position={[0, 0.22, 0]} center zIndexRange={[15, 0]}>
            <div className="pointer-events-none w-[188px] rounded-xl bg-[#120b0f]/88 backdrop-blur-md border border-amber-400/55 px-2.5 py-2 shadow-[0_0_20px_rgba(245,158,11,0.28)]">
              <div className="text-[9px] font-mono font-bold text-amber-300 tracking-wider">
                {pin.code}
              </div>
              <div className="text-[11px] font-extrabold text-white leading-snug mt-0.5">
                {pin.label}
              </div>
              <div className="text-[9.5px] text-slate-300 mt-0.5 leading-snug">
                {pin.detail}
              </div>
            </div>
          </Html>
        </group>
      ))}
    </group>
  );
}

/* ============================================================================
   6. Slide 5 — 3D Orbiting Architecture Node Graph with Glowing Splines
   ============================================================================ */
function ArchitectureNodeGraph3D({ visible }: { visible: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const pulseRefs = useRef<Array<THREE.Mesh | null>>([]);

  const nodes = useMemo(
    () => [
      { id: 'client', label: 'WebGL Client', sub: 'React 19 · Three.js', pos: new THREE.Vector3(-2.65, 1.05, 1.15) },
      { id: 'api', label: '22 Backend APIs', sub: 'Serverless · Zod', pos: new THREE.Vector3(-0.95, 1.75, -1.65) },
      { id: 'ai', label: '6 Multimodal AI', sub: 'Fast-Path · Groq · Gemini', pos: new THREE.Vector3(1.55, 1.65, -1.3) },
      { id: 'db', label: 'Aiven DB & CDN', sub: 'Prisma · 0ms Fallback', pos: new THREE.Vector3(2.65, 0.95, 1.1) },
    ],
    [],
  );

  const curves = useMemo(() => {
    const center = new THREE.Vector3(0, 0.22, 0);
    const list: THREE.CatmullRomCurve3[] = [];
    for (let i = 0; i < nodes.length - 1; i++) {
      const a = nodes[i].pos;
      const b = nodes[i + 1].pos;
      const mid = a.clone().add(b).multiplyScalar(0.5);
      mid.y += 0.32;
      list.push(new THREE.CatmullRomCurve3([a, mid, b]));
    }
    // Also connect each node down into the central building hologram
    for (const n of nodes) {
      const mid = n.pos.clone().add(center).multiplyScalar(0.5);
      mid.y += 0.25;
      list.push(new THREE.CatmullRomCurve3([n.pos, mid, center]));
    }
    return list;
  }, [nodes]);

  const tubeGeos = useMemo(
    () => curves.map((c) => new THREE.TubeGeometry(c, 32, 0.018, 8, false)),
    [curves],
  );

  useEffect(() => {
    return () => {
      tubeGeos.forEach((g) => g.dispose());
    };
  }, [tubeGeos]);

  useFrame((state) => {
    if (!visible) return;
    const t = state.clock.elapsedTime;
    curves.forEach((curve, idx) => {
      const orb = pulseRefs.current[idx];
      if (!orb) return;
      const u = (t * 0.38 + idx * 0.17) % 1;
      curve.getPointAt(u, STATIC_VEC);
      orb.position.copy(STATIC_VEC);
    });
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(t * 0.25) * 0.08;
    }
  });

  if (!visible) return null;

  return (
    <group ref={groupRef}>
      {tubeGeos.map((geo, idx) => (
        <mesh key={`tube-${idx}`} geometry={geo}>
          <meshBasicMaterial
            color={idx < 3 ? [0, 2.2, 2.6] : [0.25, 1.3, 1.8]}
            toneMapped={false}
            transparent
            opacity={idx < 3 ? 0.85 : 0.45}
          />
        </mesh>
      ))}

      {curves.map((_, idx) => (
        <mesh
          key={`orb-${idx}`}
          ref={(el) => {
            pulseRefs.current[idx] = el;
          }}
        >
          <sphereGeometry args={[0.055, 12, 12]} />
          <meshBasicMaterial color={[0.4, 2.8, 3.2]} toneMapped={false} />
        </mesh>
      ))}

      {nodes.map((n) => (
        <group key={n.id} position={n.pos}>
          <mesh>
            <icosahedronGeometry args={[0.24, 1]} />
            <meshStandardMaterial
              color="#0b1f38"
              emissive="#00e5ff"
              emissiveIntensity={1.6}
              wireframe
              toneMapped={false}
            />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.14, 18, 18]} />
            <meshBasicMaterial color={[0, 2.2, 2.6]} toneMapped={false} />
          </mesh>
          <Html position={[0, 0.36, 0]} center zIndexRange={[15, 0]}>
            <div className="pointer-events-none whitespace-nowrap rounded-xl bg-[#07111e]/88 backdrop-blur-md border border-[#00E5FF]/45 px-3 py-1.5 text-center shadow-[0_0_20px_rgba(0,229,255,0.28)]">
              <div className="text-[11px] font-extrabold text-white">{n.label}</div>
              <div className="text-[9.5px] font-mono text-[#00E5FF]">{n.sub}</div>
            </div>
          </Html>
        </group>
      ))}
    </group>
  );
}

/* ============================================================================
   7. Slide 7 — Glowing Neon Tube Route Path + Exploded Glowing 2D Floorplan
   ============================================================================ */
function MorphRoute3DTo2D({
  visible,
  exploded2D,
}: {
  visible: boolean;
  exploded2D: boolean;
}) {
  const runnerRef = useRef<THREE.Mesh>(null);
  const floorGroupRef = useRef<THREE.Group>(null);

  const routeCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.85, BASE_Y + 0.05, 2.45),
        new THREE.Vector3(0.95, BASE_Y + 0.05, 1.85),
        new THREE.Vector3(0.05, BASE_Y + 0.05, 1.35),
        new THREE.Vector3(-0.02, BASE_Y + 0.05, 0.55),
        new THREE.Vector3(0.65, BASE_Y + 0.05, 0.25),
      ]),
    [],
  );

  const routeGeo = useMemo(
    () => new THREE.TubeGeometry(routeCurve, 64, 0.036, 12, false),
    [routeCurve],
  );

  useEffect(() => {
    return () => {
      routeGeo.dispose();
    };
  }, [routeGeo]);

  useFrame((state) => {
    if (!visible) return;
    if (runnerRef.current) {
      const u = (state.clock.elapsedTime * 0.35) % 1;
      routeCurve.getPointAt(u, STATIC_VEC);
      runnerRef.current.position.copy(STATIC_VEC);
    }
  });

  if (!visible) return null;

  return (
    <group>
      {/* Glowing Neon Route Tube */}
      <mesh geometry={routeGeo}>
        <meshBasicMaterial color={[0, 2.4, 2.9]} toneMapped={false} />
      </mesh>

      {/* Moving Glowing Beacon along the Path */}
      <mesh ref={runnerRef}>
        <sphereGeometry args={[0.08, 16, 16]} />
        <meshBasicMaterial color={[1.6, 3.0, 3.4]} toneMapped={false} />
      </mesh>

      {/* Entrance Gate Ring Marker */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.02, BASE_Y + 0.03, 0.92]}>
        <ringGeometry args={[0.16, 0.22, 40]} />
        <meshBasicMaterial color={[0, 2.6, 3.0]} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>

      {/* Exploded View: Illuminated 2D Architectural Floorplan Revealed Inside Ground Footprint */}
      {exploded2D && (
        <group ref={floorGroupRef} position={[0, BASE_Y + 0.025, 0.1]}>
          {/* Glowing Floor Slab */}
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[3.5, 1.45]} />
            <meshBasicMaterial
              color="#071b30"
              transparent
              opacity={0.9}
              side={THREE.DoubleSide}
            />
          </mesh>
          {/* Crisp Cyan Floorplan Border + Room Partitions */}
          <lineSegments position={[0, 0.01, 0]}>
            <edgesGeometry args={[new THREE.BoxGeometry(3.48, 0.02, 1.42)]} />
            <lineBasicMaterial color={[0, 2.4, 2.8]} toneMapped={false} />
          </lineSegments>
          {[-1.1, -0.4, 0.4, 1.1].map((x) => (
            <mesh key={x} position={[x, 0.02, -0.22]}>
              <boxGeometry args={[0.58, 0.03, 0.72]} />
              <meshBasicMaterial
                color={x === 0.4 ? [0, 2.2, 2.6] : '#0e3659'}
                toneMapped={x !== 0.4}
                transparent
                opacity={x === 0.4 ? 0.85 : 0.7}
              />
            </mesh>
          ))}
          <Html position={[0.42, 0.16, -0.22]} center zIndexRange={[15, 0]}>
            <div className="pointer-events-none whitespace-nowrap rounded-lg bg-[#051220]/95 border border-[#00E5FF] px-2.5 py-1 text-[10.5px] font-mono font-bold text-[#00E5FF] shadow-[0_0_16px_rgba(0,229,255,0.5)]">
              ★ ĐÍCH A001A · TẦNG TRỆT (0.0m)
            </div>
          </Html>
        </group>
      )}
    </group>
  );
}

/* ============================================================================
   8. Slide 8 — Floating AI Core + Interactive 3D Laser Beam targeting Room
   ============================================================================ */
function SpatialAiLaser3D({
  visible,
  activeLaser,
}: {
  visible: boolean;
  activeLaser: AiLaserPreset | null;
}) {
  const coreRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  const corePos = useMemo(() => new THREE.Vector3(-0.35, 1.95, 0.55), []);

  const laserTransform = useMemo(() => {
    if (!activeLaser) return null;
    const target = new THREE.Vector3(...activeLaser.targetPos);
    const dir = target.clone().sub(corePos);
    const length = dir.length();
    const mid = corePos.clone().add(target).multiplyScalar(0.5);
    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize(),
    );
    return { mid, quat, length, target };
  }, [activeLaser, corePos]);

  useFrame((state, delta) => {
    if (!visible) return;
    if (coreRef.current) {
      coreRef.current.rotation.y += delta * 1.1;
      coreRef.current.rotation.x += delta * 0.45;
      coreRef.current.position.y = corePos.y + Math.sin(state.clock.elapsedTime * 2.2) * 0.08;
    }
    if (ringRef.current) {
      const s = 1 + 0.35 * Math.sin(state.clock.elapsedTime * 4.5);
      ringRef.current.scale.set(s, s, 1);
    }
  });

  if (!visible) return null;

  return (
    <group>
      {/* Floating Glowing AI Core Orb */}
      <mesh ref={coreRef} position={corePos}>
        <octahedronGeometry args={[0.2, 1]} />
        <meshBasicMaterial color={[0.2, 2.6, 3.2]} toneMapped={false} wireframe />
      </mesh>
      <mesh position={corePos}>
        <sphereGeometry args={[0.1, 16, 16]} />
        <meshBasicMaterial color={[0.6, 3.0, 3.4]} toneMapped={false} />
      </mesh>

      {/* Active Laser Beam from AI Core -> Target Room */}
      {laserTransform && (
        <group>
          <mesh position={laserTransform.mid} quaternion={laserTransform.quat}>
            <cylinderGeometry args={[0.022, 0.022, laserTransform.length, 12]} />
            <meshBasicMaterial color={[0.1, 2.8, 3.4]} toneMapped={false} />
          </mesh>
          <mesh
            ref={ringRef}
            position={[laserTransform.target.x, laserTransform.target.y + 0.03, laserTransform.target.z]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <ringGeometry args={[0.14, 0.21, 32]} />
            <meshBasicMaterial color={[0.2, 2.8, 3.4]} toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
          <Html
            position={[laserTransform.target.x, laserTransform.target.y + 0.32, laserTransform.target.z]}
            center
            zIndexRange={[15, 0]}
          >
            <div className="pointer-events-none whitespace-nowrap rounded-xl bg-[#051220]/92 border border-[#00E5FF] px-3 py-1.5 shadow-[0_0_22px_rgba(0,229,255,0.48)]">
              <div className="text-[9.5px] font-mono font-bold text-[#00E5FF]">
                AI TARGET LOCKED · {activeLaser?.roomCode}
              </div>
              <div className="text-[11px] font-bold text-white">{activeLaser?.roomName}</div>
            </div>
          </Html>
        </group>
      )}
    </group>
  );
}

/* ============================================================================
   9. Slide 10 — 3D Glowing Telemetry Bar Columns beside Campus
   ============================================================================ */
function TelemetryBars3D({ visible }: { visible: boolean }) {
  const barRefs = useRef<Array<THREE.Mesh | null>>([]);

  const bars = useMemo(
    () => [
      { label: '100%', sub: '31/31 QA', h: 1.85, x: 2.35, z: -0.9 },
      { label: '96', sub: 'Lighthouse', h: 1.72, x: 2.35, z: -0.2 },
      { label: '<15ms', sub: 'Fast-Path', h: 1.62, x: 2.35, z: 0.5 },
      { label: '60fps', sub: 'WebGL', h: 1.85, x: 2.35, z: 1.2 },
    ],
    [],
  );

  useEffect(() => {
    if (!visible) return;
    bars.forEach((b, i) => {
      const mesh = barRefs.current[i];
      if (!mesh) return;
      mesh.scale.y = 0.01;
      gsap.to(mesh.scale, {
        y: 1,
        duration: 1.0,
        delay: 0.15 + i * 0.1,
        ease: 'power3.out',
      });
    });
  }, [visible, bars]);

  if (!visible) return null;

  return (
    <group>
      {bars.map((b, i) => (
        <group key={b.sub} position={[b.x, BASE_Y, b.z]}>
          <mesh
            ref={(el) => {
              barRefs.current[i] = el;
            }}
            position={[0, b.h / 2, 0]}
          >
            <boxGeometry args={[0.26, b.h, 0.26]} />
            <meshBasicMaterial
              color={i % 2 === 0 ? [0, 1.9, 2.3] : [0.25, 1.5, 2.1]}
              toneMapped={false}
              transparent
              opacity={0.82}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ============================================================================
   10. Camera Choreography & Dynamic Lighting Controller (GSAP)
   ============================================================================ */
function CameraAndLightingRig({
  slideIndex,
  activeLaser,
}: {
  slideIndex: number;
  activeLaser: AiLaserPreset | null;
}) {
  const { camera, scene } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const rimLightRef = useRef<THREE.DirectionalLight>(null);
  const warmLightRef = useRef<THREE.PointLight>(null);

  const spec = KEYNOTE_SLIDES[slideIndex] ?? KEYNOTE_SLIDES[0];

  // Smooth GSAP Camera Flight on Slide Change OR AI Laser Room Lock
  useEffect(() => {
    const camPos =
      slideIndex === 7 && activeLaser ? activeLaser.camPos : spec.camPos;
    const target =
      slideIndex === 7 && activeLaser ? activeLaser.targetPos : spec.target;

    const tl = gsap.timeline();
    tl.to(
      camera.position,
      {
        x: camPos[0],
        y: camPos[1],
        z: camPos[2],
        duration: 1.35,
        ease: 'power3.inOut',
      },
      0,
    );

    if (controlsRef.current) {
      tl.to(
        controlsRef.current.target,
        {
          x: target[0],
          y: target[1],
          z: target[2],
          duration: 1.35,
          ease: 'power3.inOut',
        },
        0,
      );
    }

    if (camera instanceof THREE.PerspectiveCamera) {
      tl.to(
        camera,
        {
          fov: spec.fov,
          duration: 1.2,
          ease: 'power2.inOut',
          onUpdate: () => camera.updateProjectionMatrix(),
        },
        0,
      );
    }

    return () => {
      tl.kill();
    };
  }, [slideIndex, activeLaser, spec, camera]);

  // Dynamic Lighting Mood Transition (Night -> Alert -> Scan -> Golden Dawn on Slide 11)
  useEffect(() => {
    const isDawn = spec.lighting === 'dawn';
    const isAlert = spec.lighting === 'alert';

    const bgColor = isDawn
      ? STATIC_COLOR_DAWN
      : isAlert
        ? STATIC_COLOR_ALERT
        : STATIC_COLOR_NIGHT;

    if (scene.background instanceof THREE.Color) {
      gsap.to(scene.background, {
        r: bgColor.r,
        g: bgColor.g,
        b: bgColor.b,
        duration: 1.2,
      });
    }

    if (keyLightRef.current) {
      const targetColor = isDawn
        ? new THREE.Color('#ffd394')
        : isAlert
          ? new THREE.Color('#ffcab0')
          : new THREE.Color('#fff9f2');
      gsap.to(keyLightRef.current.color, {
        r: targetColor.r,
        g: targetColor.g,
        b: targetColor.b,
        duration: 1.2,
      });
      gsap.to(keyLightRef.current, {
        intensity: isDawn ? 2.15 : 1.65,
        duration: 1.2,
      });
    }

    if (rimLightRef.current) {
      const rimTarget = isDawn
        ? new THREE.Color('#f59e0b')
        : isAlert
          ? new THREE.Color('#f97316')
          : new THREE.Color('#00e5ff');
      gsap.to(rimLightRef.current.color, {
        r: rimTarget.r,
        g: rimTarget.g,
        b: rimTarget.b,
        duration: 1.2,
      });
    }

    if (warmLightRef.current) {
      gsap.to(warmLightRef.current, {
        intensity: isDawn ? 2.2 : 1.45,
        duration: 1.2,
      });
    }
  }, [spec.lighting, scene]);

  const allowAutoOrbit =
    slideIndex === 0 || slideIndex === 10 || slideIndex === 11;

  return (
    <>
      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.055}
        enablePan={false}
        enableZoom={slideIndex === 0 || slideIndex === 6 || slideIndex === 7}
        autoRotate={allowAutoOrbit}
        autoRotateSpeed={slideIndex === 10 ? 0.55 : 0.72}
        minDistance={2.2}
        maxDistance={10.5}
        maxPolarAngle={Math.PI / 2.06}
      />

      {/* True Architectural Studio Lighting — Neutral White Key + Warm Interior Glow + Subtle Cyan Rim */}
      <hemisphereLight args={['#f8fafc', '#132035', 0.92]} />
      <directionalLight
        ref={keyLightRef}
        position={[5.8, 8.2, 5.0]}
        intensity={1.65}
        color="#fff9f2"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0007}
      />
      <directionalLight
        ref={rimLightRef}
        position={[-6.2, 3.4, -5.6]}
        intensity={0.9}
        color="#00e5ff"
      />
      {/* Warm architectural light spilling from lobby & golden dome */}
      <pointLight
        ref={warmLightRef}
        position={[0, BASE_Y + 0.65, 0.8]}
        intensity={1.45}
        distance={5.2}
        decay={1.7}
        color="#f59e0b"
      />
      <pointLight
        position={[0.2, BASE_Y + 1.55, 0.35]}
        intensity={0.85}
        distance={3.8}
        decay={1.6}
        color="#ffd28a"
      />
    </>
  );
}

/* ============================================================================
   MAIN PERSISTENT 3D CANVAS EXPORT
   ============================================================================ */
export function Keynote3DCanvas({
  slideIndex,
  exploded2D,
  activeLaser,
  scanPulseKey,
}: Keynote3DCanvasProps) {
  const isDawn = slideIndex === 10;
  const isAlert = slideIndex === 1;

  return (
    <div className="absolute inset-0 z-0 h-screen w-screen">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [9.5, 4.2, 10.5], fov: 35, near: 0.1, far: 120 }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          stencil: false,
        }}
      >
        <color attach="background" args={['#060b13']} />
        <fog attach="fog" args={['#060b13', 11, 28]} />

        {/* Procedural Studio Environment (100% Offline, zero HDR network stall) */}
        <Environment resolution={256} frames={1}>
          <Lightformer
            form="rect"
            intensity={1.1}
            color="#f8fafc"
            scale={[10, 6, 1]}
            position={[0, 8, 4]}
            rotation={[Math.PI / 2.5, 0, 0]}
          />
          <Lightformer
            form="ring"
            intensity={0.75}
            color="#38bdf8"
            scale={8}
            position={[-8, 3, -6]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="circle"
            intensity={0.6}
            color="#f59e0b"
            scale={4}
            position={[7, 2, 4]}
            target={[0, 0, 0]}
          />
        </Environment>

        <CameraAndLightingRig slideIndex={slideIndex} activeLaser={activeLaser} />

        <Suspense fallback={null}>
          <CampusHeroModels slideIndex={slideIndex} exploded2D={exploded2D} />
        </Suspense>

        <RadarPedestal alertMode={isAlert} />
        <ScanningWaveShader pulseKey={scanPulseKey} />
        <AtmosphericParticles isDawn={isDawn} />

        <WarningPins3D visible={slideIndex === 1} />
        <ArchitectureNodeGraph3D visible={slideIndex === 4} />
        <MorphRoute3DTo2D visible={slideIndex === 6} exploded2D={exploded2D} />
        <SpatialAiLaser3D visible={slideIndex === 7} activeLaser={activeLaser} />
        <TelemetryBars3D visible={slideIndex === 9} />

        {/* Cinematic Post-Processing: Selective Bloom + Film Vignette + ACESFilmic */}
        <EffectComposer multisampling={0}>
          <Bloom
            mipmapBlur
            luminanceThreshold={1.08}
            intensity={0.72}
            radius={0.6}
          />
          <Vignette eskil={false} offset={0.22} darkness={0.56} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
