'use client';

import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  ContactShadows,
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
import { KEYNOTE_SLIDES, PAIN_PINS } from './keynoteData';
import { useKeynoteStore } from './useKeynoteStore';
import { CS1_BUILDINGS_LAYOUT } from '@/data/cs1Layout';

useGLTF.preload('/models/cs1/toa_a.glb');
useGLTF.preload('/models/cs1/toa_b.glb');
useGLTF.preload('/models/cs1/toa_c.glb');
useGLTF.preload('/models/cs1/toa_d.glb');
useGLTF.preload('/models/cs1/toa_e.glb');
useGLTF.preload('/models/cs1/toa_f.glb');

// Full 6-building CS1 campus on Slides 01, 03, 04, 10, 11, 12; focused Toa A on Slides 08, 09, 13
const FULL_CAMPUS_SLIDES = new Set([0, 2, 3, 9, 10, 11]);
const BASE_Y = -0.32;
const STATIC_VEC = new THREE.Vector3();

/* ============================================================================
   1. Subtle Radar Scan Wave (Slide 03 Top-Down Masterplan ONLY)
   ============================================================================ */
function ScanningWaveShader() {
  const slideIndex = useKeynoteStore((s) => s.slideIndex);
  const scanPulseKey = useKeynoteStore((s) => s.scanPulseKey);
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const progressRef = useRef({ value: 1.0 });

  const shaderArgs = useMemo(
    () => ({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uProgress: { value: 1.0 },
        uColor: { value: new THREE.Color('#38bdf8') },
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
          float ring = smoothstep(radius - 0.02, radius, dist) * (1.0 - smoothstep(radius, radius + 0.012, dist));
          float trail = smoothstep(radius - 0.12, radius, dist) * (1.0 - step(radius, dist)) * 0.1;
          float fade = 1.0 - smoothstep(0.62, 1.0, uProgress);
          float alpha = (ring * 0.38 + trail) * fade;
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
    }),
    [],
  );

  useEffect(() => {
    if (slideIndex !== 3) return;
    progressRef.current.value = 0.0;
    const tween = gsap.to(progressRef.current, {
      value: 1.0,
      duration: 1.5,
      ease: 'power2.out',
    });
    return () => {
      tween.kill();
    };
  }, [slideIndex, scanPulseKey]);

  useFrame(() => {
    if (matRef.current) {
      matRef.current.uniforms.uProgress.value = progressRef.current.value;
    }
  });

  if (slideIndex !== 3) return null;

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.15, BASE_Y + 0.012, -1.75]}>
      <planeGeometry args={[12.5, 12.5]} />
      <shaderMaterial ref={matRef} args={[shaderArgs]} toneMapped={true} />
    </mesh>
  );
}

/* ============================================================================
   2. Grounded Invisible Shadow Catcher + Contact Shadows (no black disc/grid!)
   ============================================================================ */
function StudioGroundShadows() {
  const slideIndex = useKeynoteStore((s) => s.slideIndex);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, BASE_Y, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <shadowMaterial transparent opacity={0.28} />
      </mesh>
      <ContactShadows
        key={FULL_CAMPUS_SLIDES.has(slideIndex) ? 'campus' : 'single'}
        frames={1}
        position={[-0.15, BASE_Y + 0.002, -1.75]}
        opacity={0.5}
        scale={16}
        blur={2.1}
        far={4.5}
        resolution={512}
        color="#020617"
      />
    </group>
  );
}

/* ============================================================================
   3. Full 6-Building CS1 Campus Models (Tòa A–F, Authentic Layout)
      Includes Slide 03 Top-Down Masterplan labels cleanly centered on roofs
   ============================================================================ */
function buildEdgeOverlayForTree(
  tree: THREE.Object3D,
  lineMaterial: THREE.LineBasicMaterial,
): { group: THREE.Group; geometries: THREE.EdgesGeometry[] } {
  const group = new THREE.Group();
  const geometries: THREE.EdgesGeometry[] = [];
  tree.updateMatrixWorld(true);

  const rootInverse = new THREE.Matrix4().copy(tree.matrixWorld).invert();
  const relMatrix = new THREE.Matrix4();

  tree.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      if (!mesh.geometry) return;
      const edgeGeo = new THREE.EdgesGeometry(mesh.geometry, 26);
      geometries.push(edgeGeo);
      const lines = new THREE.LineSegments(edgeGeo, lineMaterial);
      relMatrix.multiplyMatrices(rootInverse, mesh.matrixWorld);
      lines.applyMatrix4(relMatrix);
      group.add(lines);
    }
  });

  group.position.copy(tree.position);
  group.rotation.copy(tree.rotation);
  group.scale.copy(tree.scale);
  return { group, geometries };
}

function CampusHeroModels() {
  const slideIndex = useKeynoteStore((s) => s.slideIndex);
  const exploded2D = useKeynoteStore((s) => s.exploded2D);

  const toaA = useGLTF('/models/cs1/toa_a.glb');
  const toaB = useGLTF('/models/cs1/toa_b.glb');
  const toaC = useGLTF('/models/cs1/toa_c.glb');
  const toaD = useGLTF('/models/cs1/toa_d.glb');
  const toaE = useGLTF('/models/cs1/toa_e.glb');
  const toaF = useGLTF('/models/cs1/toa_f.glb');

  const centerGroupRef = useRef<THREE.Group>(null);
  const wingsGroupRef = useRef<THREE.Group>(null);

  const isSmokedGlass = slideIndex === 2; // Slide 03 Bài toán thực tế
  const isMasterplan = slideIndex === 3; // Slide 04 Top-Down 90°
  const showSurrounding = FULL_CAMPUS_SLIDES.has(slideIndex);

  const {
    clonedA,
    edgesA,
    surroundingBuildings,
    surroundingEdges,
    masterplanLabels,
    edgeGeometries,
    edgeMaterial,
  } = useMemo(() => {
    const cfgA = CS1_BUILDINGS_LAYOUT.find((b) => b.code === 'toa_a')!;
    const lineMat = new THREE.LineBasicMaterial({
      color: '#64748b',
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    const collectedEdgeGeos: THREE.EdgesGeometry[] = [];
    const labels: Array<{ code: string; name: string; pos: [number, number, number] }> = [];

    const aClone = toaA.scene.clone(true);
    const boxA = new THREE.Box3().setFromObject(aClone);
    const sizeA = boxA.getSize(new THREE.Vector3());
    const centerA = boxA.getCenter(new THREE.Vector3());
    const maxDimA = Math.max(sizeA.x, sizeA.y, sizeA.z, 0.001);
    const sA = 3.95 / maxDimA;
    aClone.scale.setScalar(sA);
    aClone.position.set(-centerA.x * sA, -boxA.min.y * sA + BASE_Y, -centerA.z * sA);
    aClone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData.origMaterial = mesh.material;
      }
    });
    aClone.updateMatrixWorld(true);
    const placedBoxA = new THREE.Box3().setFromObject(aClone);
    const placedCenterA = placedBoxA.getCenter(new THREE.Vector3());
    labels.push({
      code: 'toa_a',
      name: 'Tòa A',
      pos: [placedCenterA.x, placedBoxA.max.y + 0.14, placedCenterA.z],
    });

    const aEdgeRes = buildEdgeOverlayForTree(aClone, lineMat);
    collectedEdgeGeos.push(...aEdgeRes.geometries);

    const worldToKeynote = sA / cfgA.scale[0];
    const offsetX = -centerA.x * sA;
    const offsetZ = -centerA.z * sA;

    const placeFromLayout = (scene: THREE.Group, code: string) => {
      const cfg = CS1_BUILDINGS_LAYOUT.find((b) => b.code === code)!;
      const clone = scene.clone(true);
      clone.scale.set(
        cfg.scale[0] * worldToKeynote,
        cfg.scale[1] * worldToKeynote,
        cfg.scale[2] * worldToKeynote,
      );
      clone.rotation.set(cfg.rotation[0], cfg.rotation[1], cfg.rotation[2]);
      clone.updateMatrixWorld(true);

      const box = new THREE.Box3().setFromObject(clone);
      const dx = (cfg.position[0] - cfgA.position[0]) * worldToKeynote;
      const dz = (cfg.position[2] - cfgA.position[2]) * worldToKeynote;
      clone.position.set(dx + offsetX, -box.min.y + BASE_Y, dz + offsetZ);

      clone.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          mesh.userData.origMaterial = mesh.material;
        }
      });
      clone.updateMatrixWorld(true);
      const placedBox = new THREE.Box3().setFromObject(clone);
      const placedCenter = placedBox.getCenter(new THREE.Vector3());
      labels.push({
        code,
        name: cfg.shortName,
        pos: [placedCenter.x, placedBox.max.y + 0.14, placedCenter.z],
      });

      const edgeRes = buildEdgeOverlayForTree(clone, lineMat);
      collectedEdgeGeos.push(...edgeRes.geometries);
      return { clone, edgeGroup: edgeRes.group };
    };

    const placed = [
      placeFromLayout(toaB.scene, 'toa_b'),
      placeFromLayout(toaC.scene, 'toa_c'),
      placeFromLayout(toaD.scene, 'toa_d'),
      placeFromLayout(toaE.scene, 'toa_e'),
      placeFromLayout(toaF.scene, 'toa_f'),
    ];

    return {
      clonedA: aClone,
      edgesA: aEdgeRes.group,
      surroundingBuildings: placed.map((p) => p.clone),
      surroundingEdges: placed.map((p) => p.edgeGroup),
      masterplanLabels: labels,
      edgeGeometries: collectedEdgeGeos,
      edgeMaterial: lineMat,
    };
  }, [toaA.scene, toaB.scene, toaC.scene, toaD.scene, toaE.scene, toaF.scene]);

  // Slide 02: Dark smoked architectural glass (opacity 0.25)
  const smokedGlassMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#1e293b',
        transparent: true,
        opacity: 0.25,
        roughness: 0.35,
        metalness: 0.15,
        depthWrite: false,
      }),
    [],
  );

  // Slide 07 (Exploded Axonometric View): Translucent acrylic shell (opacity 0.14)
  const acrylicShellMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#cbd5e1',
        transparent: true,
        opacity: 0.14,
        roughness: 0.15,
        metalness: 0.08,
        depthWrite: false,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      smokedGlassMaterial.dispose();
      acrylicShellMaterial.dispose();
      edgeMaterial.dispose();
      edgeGeometries.forEach((g) => g.dispose());
    };
  }, [smokedGlassMaterial, acrylicShellMaterial, edgeMaterial, edgeGeometries]);

  useEffect(() => {
    const useAcrylic = slideIndex === 7 && exploded2D;

    const applyToTree = (tree: THREE.Object3D, isCenter: boolean) => {
      tree.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          if (isSmokedGlass) {
            mesh.material = smokedGlassMaterial;
            mesh.castShadow = false;
          } else if (isCenter && useAcrylic) {
            mesh.material = acrylicShellMaterial;
            mesh.castShadow = false;
          } else if (mesh.userData.origMaterial) {
            mesh.material = mesh.userData.origMaterial;
            mesh.castShadow = true;
          }
        }
      });
    };

    applyToTree(clonedA, true);
    surroundingBuildings.forEach((b) => applyToTree(b, false));
  }, [
    clonedA,
    surroundingBuildings,
    isSmokedGlass,
    exploded2D,
    slideIndex,
    smokedGlassMaterial,
    acrylicShellMaterial,
  ]);

  useEffect(() => {
    if (!centerGroupRef.current) return;
    // Lift Toa A higher (1.18) for clean Exploded Axonometric separation above 2D plan
    const targetY = slideIndex === 7 && exploded2D ? 1.18 : 0;
    gsap.to(centerGroupRef.current.position, {
      y: targetY,
      duration: 1.0,
      ease: 'power3.inOut',
    });
  }, [exploded2D, slideIndex]);

  useEffect(() => {
    if (!wingsGroupRef.current) return;
    const target = showSurrounding ? 1 : 0.001;
    gsap.to(wingsGroupRef.current.scale, {
      x: target,
      y: target,
      z: target,
      duration: 1.0,
      ease: 'power3.inOut',
    });
  }, [showSurrounding]);

  return (
    <>
      <group ref={centerGroupRef}>
        <primitive object={clonedA} />
        <primitive object={edgesA} visible={isSmokedGlass || (slideIndex === 7 && exploded2D)} />
      </group>
      <group ref={wingsGroupRef}>
        {surroundingBuildings.map((obj, idx) => (
          <primitive key={`cs1-b-${idx}`} object={obj} />
        ))}
        {surroundingEdges.map((edgeObj, idx) => (
          <primitive key={`cs1-e-${idx}`} object={edgeObj} visible={isSmokedGlass} />
        ))}
      </group>

      {/* Slide 03 Top-Down Masterplan Roof Labels */}
      {isMasterplan && (
        <group>
          {masterplanLabels.map((lbl) => (
            <Html key={lbl.code} position={lbl.pos} center zIndexRange={[14, 0]}>
              <div className="pointer-events-none whitespace-nowrap rounded-md bg-[rgba(11,17,27,0.88)] border border-white/20 px-2 py-0.5 text-[10px] font-mono font-semibold text-[#F8FAFC] shadow-sm">
                {lbl.name}
              </div>
            </Html>
          ))}
          <Html position={[-0.25, BASE_Y + 0.35, -1.65]} center zIndexRange={[12, 0]}>
            <div className="pointer-events-none whitespace-nowrap rounded-full bg-[#38BDF8]/18 border border-[#38BDF8]/60 px-3 py-1 text-[10.5px] font-mono font-bold text-[#F8FAFC] backdrop-blur-sm">
              CS1 · 192 phòng (6 tòa A–F)
            </div>
          </Html>
        </group>
      )}
    </>
  );
}

/* ============================================================================
   4. Slide 02 — Refined Red GPS Drift Zone Inside B–C Corridor
   ============================================================================ */
function Slide2PainFx3D() {
  const slideIndex = useKeynoteStore((s) => s.slideIndex);
  const gpsRingRef = useRef<THREE.Mesh>(null);
  const visible = slideIndex === 2;

  const beaconPositions: Array<[number, number, number]> = useMemo(
    () => [
      [-1.15, BASE_Y + 0.08, -1.15],
      [-0.75, BASE_Y + 0.08, -1.55],
      [-0.35, BASE_Y + 0.08, -1.95],
      [0.05, BASE_Y + 0.08, -1.55],
      [0.45, BASE_Y + 0.08, -1.15],
    ],
    [],
  );

  useFrame((state) => {
    if (!visible || !gpsRingRef.current) return;
    const pulse = 1 + 0.08 * Math.sin(state.clock.elapsedTime * 2.2);
    gpsRingRef.current.scale.set(pulse, pulse, 1);
  });

  if (!visible) return null;

  return (
    <group>
      {/* Translucent red GPS error zone overflowing the B–C concrete gap */}
      <mesh
        ref={gpsRingRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[-0.35, BASE_Y + 0.015, -1.85]}
      >
        <circleGeometry args={[3.1, 96]} />
        <meshBasicMaterial
          color="#ef4444"
          transparent
          opacity={0.14}
          depthWrite={false}
          side={THREE.DoubleSide}
          toneMapped={true}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.35, BASE_Y + 0.018, -1.85]}>
        <ringGeometry args={[3.08, 3.11, 96]} />
        <meshBasicMaterial
          color="#ef4444"
          transparent
          opacity={0.55}
          side={THREE.DoubleSide}
          toneMapped={true}
        />
      </mesh>

      {beaconPositions.map((pos, idx) => (
        <group key={idx} position={pos}>
          <mesh>
            <cylinderGeometry args={[0.05, 0.05, 0.03, 16]} />
            <meshBasicMaterial color="#475569" transparent opacity={0.85} />
          </mesh>
          <mesh position={[0, 0.08, 0]} rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.18, 0.018, 0.018]} />
            <meshBasicMaterial color="#ef4444" toneMapped={true} />
          </mesh>
          <mesh position={[0, 0.08, 0]} rotation={[0, 0, -Math.PI / 4]}>
            <boxGeometry args={[0.18, 0.018, 0.018]} />
            <meshBasicMaterial color="#ef4444" toneMapped={true} />
          </mesh>
        </group>
      ))}

      {PAIN_PINS.map((pin) => {
        const isSol = pin.tone === 'solution';
        return (
          <group key={pin.id} position={pin.position}>
            <mesh position={[0, -0.18, 0]}>
              <cylinderGeometry args={[0.005, 0.005, 0.36, 8]} />
              <meshBasicMaterial color="#e2e8f0" transparent opacity={0.45} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.042, 16, 16]} />
              <meshBasicMaterial color={isSol ? '#38bdf8' : '#ef4444'} toneMapped={true} />
            </mesh>
            <Html position={[0, 0.2, 0]} center zIndexRange={[15, 0]}>
              <div
                className={`pointer-events-none w-[198px] rounded-xl backdrop-blur-md border px-3 py-2 ${
                  isSol
                    ? 'bg-[rgba(11,17,27,0.88)] border-[#38BDF8]/60'
                    : 'bg-[rgba(11,17,27,0.84)] border-white/12'
                }`}
              >
                <div
                  className={`text-[9px] font-mono font-semibold tracking-wider ${
                    isSol ? 'text-[#38BDF8]' : 'text-[#EF4444]'
                  }`}
                >
                  {pin.code}
                </div>
                <div className="text-[11px] font-bold text-[#F8FAFC] leading-snug mt-0.5">
                  {pin.label}
                </div>
                <div className="text-[9.5px] text-[#94A3B8] mt-0.5 leading-snug">
                  {pin.detail}
                </div>
              </div>
            </Html>
          </group>
        );
      })}
    </group>
  );
}

/* ============================================================================
   5. Slide 07 — Crisp 2D Floorplan + 4 Vertical Dashed Axonometric Leaders
   ============================================================================ */
function ExplodedAxonometricLeaders() {
  const { lineObjects, geometries, material } = useMemo(() => {
    const corners: Array<[number, number]> = [
      [-1.82, -0.65],
      [1.82, -0.65],
      [-1.82, 0.73],
      [1.82, 0.73],
    ];
    const mat = new THREE.LineDashedMaterial({
      color: '#94a3b8',
      dashSize: 0.06,
      gapSize: 0.045,
      transparent: true,
      opacity: 0.68,
    });
    const geos = corners.map(([x, z]) => {
      const pts = [
        new THREE.Vector3(x, BASE_Y + 0.02, z),
        new THREE.Vector3(x, BASE_Y + 1.18, z),
      ];
      return new THREE.BufferGeometry().setFromPoints(pts);
    });
    const objs = geos.map((g) => {
      const line = new THREE.Line(g, mat);
      line.computeLineDistances();
      return line;
    });
    return { lineObjects: objs, geometries: geos, material: mat };
  }, []);

  useEffect(() => {
    return () => {
      geometries.forEach((g) => g.dispose());
      material.dispose();
    };
  }, [geometries, material]);

  return (
    <group>
      {lineObjects.map((obj, i) => (
        <primitive key={`axon-${i}`} object={obj} />
      ))}
    </group>
  );
}

function CrispIndoorFloorplan2D({ reAnchored }: { reAnchored: boolean }) {
  const wallMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#e2e8f0',
        transparent: true,
        opacity: 0.94,
      }),
    [],
  );

  const outerEdges = useMemo(
    () => new THREE.EdgesGeometry(new THREE.BoxGeometry(3.64, 0.01, 1.38)),
    [],
  );
  const targetEdges = useMemo(
    () => new THREE.EdgesGeometry(new THREE.BoxGeometry(0.68, 0.018, 0.44)),
    [],
  );

  useEffect(() => {
    return () => {
      wallMat.dispose();
      outerEdges.dispose();
      targetEdges.dispose();
    };
  }, [wallMat, outerEdges, targetEdges]);

  const walls: Array<[number, number, number, number]> = [
    [0, -0.68, 3.64, 0.025],
    [-1.08, 0.68, 1.48, 0.025],
    [1.08, 0.68, 1.48, 0.025],
    [-1.81, 0, 0.025, 1.38],
    [1.81, 0, 0.025, 1.38],
    [-0.78, -0.34, 0.022, 0.68],
    [-0.78, 0.42, 0.022, 0.52],
    [0.78, -0.34, 0.022, 0.68],
    [0.78, 0.42, 0.022, 0.52],
    [-1.4, -0.1, 0.64, 0.02],
    [-0.36, -0.1, 0.62, 0.02],
    [0.42, -0.1, 0.68, 0.02],
    [1.38, -0.1, 0.68, 0.02],
    [-1.26, -0.39, 0.018, 0.56],
    [0.06, -0.39, 0.018, 0.56],
    [1.32, 0.28, 0.018, 0.78],
  ];

  return (
    <group position={[0, BASE_Y + 0.016, 0.04]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.64, 1.38]} />
        <meshBasicMaterial color="#0f172a" transparent opacity={0.95} side={THREE.DoubleSide} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-1.3, 0.002, -0.38]}>
        <planeGeometry args={[0.96, 0.54]} />
        <meshBasicMaterial color="#1e293b" transparent opacity={0.78} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.36, 0.002, -0.38]}>
        <planeGeometry args={[0.78, 0.54]} />
        <meshBasicMaterial color="#1e293b" transparent opacity={0.78} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1.3, 0.002, -0.38]}>
        <planeGeometry args={[0.96, 0.54]} />
        <meshBasicMaterial color="#1e293b" transparent opacity={0.78} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1.3, 0.002, 0.34]}>
        <planeGeometry args={[0.96, 0.62]} />
        <meshBasicMaterial color="#1e293b" transparent opacity={0.55} />
      </mesh>

      <mesh position={[0.42, 0.006, -0.39]}>
        <boxGeometry args={[0.68, 0.014, 0.44]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.38} />
      </mesh>
      <lineSegments geometry={targetEdges} position={[0.42, 0.014, -0.39]}>
        <lineBasicMaterial color="#38bdf8" />
      </lineSegments>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 0.14]}>
        <planeGeometry args={[3.56, 0.36]} />
        <meshBasicMaterial color="#334155" transparent opacity={0.38} />
      </mesh>

      {walls.map(([x, z, w, d], i) => (
        <mesh key={i} position={[x, 0.022, z]} material={wallMat}>
          <boxGeometry args={[w, 0.04, d]} />
        </mesh>
      ))}

      <lineSegments geometry={outerEdges} position={[0, 0.02, 0]}>
        <lineBasicMaterial color="#cbd5e1" transparent opacity={0.9} />
      </lineSegments>

      {/* Clean centered interior labels — elevated clear of wall lines */}
      <Html position={[0.42, 0.12, -0.39]} center zIndexRange={[15, 0]}>
        <div className="pointer-events-none whitespace-nowrap rounded-md bg-[rgba(11,17,27,0.94)] border border-[#38BDF8]/75 px-2 py-0.5 text-[9.5px] font-mono font-semibold text-[#F8FAFC]">
          {reAnchored ? 'A001A · ✓ 0,0 m' : 'A001A · Tuyển sinh'}
        </div>
      </Html>
      <Html position={[-1.28, 0.12, -0.39]} center zIndexRange={[14, 0]}>
        <span className="pointer-events-none whitespace-nowrap rounded bg-[#0b111b]/90 px-1.5 py-0.5 text-[8.5px] font-mono text-[#cbd5e1] border border-white/10">
          Hỗ trợ SV / WC
        </span>
      </Html>
      <Html position={[1.3, 0.12, 0.36]} center zIndexRange={[14, 0]}>
        <span className="pointer-events-none whitespace-nowrap rounded bg-[#0b111b]/90 px-1.5 py-0.5 text-[8.5px] font-mono text-[#cbd5e1] border border-white/10">
          Phòng mô phỏng
        </span>
      </Html>
    </group>
  );
}

function MorphRoute3DTo2D() {
  const slideIndex = useKeynoteStore((s) => s.slideIndex);
  const exploded2D = useKeynoteStore((s) => s.exploded2D);
  const reAnchored = useKeynoteStore((s) => s.reAnchored);
  const reAnchorCount = useKeynoteStore((s) => s.reAnchorCount);

  const visible = slideIndex === 7;
  const runnerRef = useRef<THREE.Mesh>(null);
  const driftRingRef = useRef<THREE.Mesh>(null);
  const pdrProgressRef = useRef(0.18);
  const driftScaleRef = useRef({ value: 0.45 });

  const outdoorCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.85, BASE_Y + 0.04, 2.45),
        new THREE.Vector3(0.95, BASE_Y + 0.04, 1.85),
        new THREE.Vector3(0.05, BASE_Y + 0.04, 1.32),
        new THREE.Vector3(0.0, BASE_Y + 0.04, 0.72),
      ]),
    [],
  );

  const indoorCorridorCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.0, BASE_Y + 0.048, 0.72),
        new THREE.Vector3(0.0, BASE_Y + 0.048, 0.14),
        new THREE.Vector3(0.42, BASE_Y + 0.048, 0.14),
        new THREE.Vector3(0.42, BASE_Y + 0.048, -0.35),
      ]),
    [],
  );

  const outdoorGeo = useMemo(
    () => new THREE.TubeGeometry(outdoorCurve, 48, 0.014, 10, false),
    [outdoorCurve],
  );
  const indoorGeo = useMemo(
    () => new THREE.TubeGeometry(indoorCorridorCurve, 36, 0.012, 10, false),
    [indoorCorridorCurve],
  );

  useEffect(() => {
    return () => {
      outdoorGeo.dispose();
      indoorGeo.dispose();
    };
  }, [outdoorGeo, indoorGeo]);

  useEffect(() => {
    if (reAnchorCount === 0) return;
    gsap.to(driftScaleRef.current, {
      value: 0.22,
      duration: 0.45,
      ease: 'power3.out',
    });
  }, [reAnchorCount]);

  useFrame((_, delta) => {
    if (!visible) return;
    const activeCurve = exploded2D ? indoorCorridorCurve : outdoorCurve;
    pdrProgressRef.current = (pdrProgressRef.current + delta * (exploded2D ? 0.18 : 0.26)) % 1;

    if (runnerRef.current) {
      activeCurve.getPointAt(pdrProgressRef.current, STATIC_VEC);
      runnerRef.current.position.copy(STATIC_VEC);
    }

    if (driftRingRef.current && exploded2D) {
      if (!reAnchored) {
        driftScaleRef.current.value = Math.min(1.25, driftScaleRef.current.value + delta * 0.14);
      } else {
        driftScaleRef.current.value = Math.min(0.4, driftScaleRef.current.value + delta * 0.04);
      }
      const s = driftScaleRef.current.value;
      driftRingRef.current.scale.set(s, s, 1);
      driftRingRef.current.position.set(STATIC_VEC.x, BASE_Y + 0.036, STATIC_VEC.z);
    }
  });

  if (!visible) return null;

  return (
    <group>
      <mesh geometry={outdoorGeo}>
        <meshBasicMaterial color={[0.35, 1.35, 1.75]} toneMapped={false} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.0, BASE_Y + 0.025, 0.72]}>
        <ringGeometry args={[0.09, 0.115, 36]} />
        <meshBasicMaterial color="#38bdf8" side={THREE.DoubleSide} toneMapped={true} />
      </mesh>

      <mesh ref={runnerRef}>
        <sphereGeometry args={[0.045, 16, 16]} />
        <meshBasicMaterial color="#f8fafc" toneMapped={true} />
      </mesh>

      {exploded2D && (
        <group>
          <ExplodedAxonometricLeaders />
          <CrispIndoorFloorplan2D reAnchored={reAnchored} />

          <mesh geometry={indoorGeo}>
            <meshBasicMaterial color={[0.3, 1.3, 1.7]} toneMapped={false} />
          </mesh>

          <mesh ref={driftRingRef} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.16, 0.19, 36]} />
            <meshBasicMaterial
              color={reAnchored ? '#38bdf8' : '#94a3b8'}
              transparent
              opacity={0.78}
              side={THREE.DoubleSide}
              toneMapped={true}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}

/* ============================================================================
   6. Slide 08 — Subtle Locating Beacon Point (NO Saturn sphere!) + Fine Beam
      Directly targets 2nd-floor East wing A204 ([1.05, 0.38, 0.16])
   ============================================================================ */
function SpatialAiLaser3D() {
  const slideIndex = useKeynoteStore((s) => s.slideIndex);
  const activeLaser = useKeynoteStore((s) => s.activeLaser);

  const visible = slideIndex === 8;
  const haloRef = useRef<THREE.Mesh>(null);
  // Placed slightly in front-above the East facade so the beam hits the 2nd floor cleanly without piercing the roof
  const originPos = useMemo(() => new THREE.Vector3(0.95, 1.38, 1.05), []);

  const laserTransform = useMemo(() => {
    if (!activeLaser) return null;
    const target = new THREE.Vector3(...activeLaser.targetPos);
    const dir = target.clone().sub(originPos);
    const length = dir.length();
    const mid = originPos.clone().add(target).multiplyScalar(0.5);
    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize(),
    );
    return { mid, quat, length, target };
  }, [activeLaser, originPos]);

  const roomEdgesGeo = useMemo(() => {
    if (!activeLaser) return null;
    return new THREE.EdgesGeometry(new THREE.BoxGeometry(...activeLaser.roomBoxSize));
  }, [activeLaser]);

  useEffect(() => {
    return () => {
      roomEdgesGeo?.dispose();
    };
  }, [roomEdgesGeo]);

  useFrame((state) => {
    if (!visible || !haloRef.current) return;
    haloRef.current.lookAt(state.camera.position);
  });

  if (!visible) return null;

  return (
    <group>
      {/* Tiny refined locating point (replaces heavy Saturn grey sphere + torus) */}
      <mesh position={originPos}>
        <sphereGeometry args={[0.036, 20, 20]} />
        <meshBasicMaterial color={[0.85, 1.45, 1.75]} toneMapped={false} />
      </mesh>
      <mesh ref={haloRef} position={originPos}>
        <ringGeometry args={[0.06, 0.072, 32]} />
        <meshBasicMaterial
          color="#38bdf8"
          transparent
          opacity={0.78}
          side={THREE.DoubleSide}
          toneMapped={true}
        />
      </mesh>

      {laserTransform && activeLaser && roomEdgesGeo && (
        <group>
          {/* Razor-thin beam from front-above directly onto 2nd-floor room box */}
          <mesh position={laserTransform.mid} quaternion={laserTransform.quat}>
            <cylinderGeometry args={[0.006, 0.006, laserTransform.length, 10]} />
            <meshBasicMaterial color={[0.3, 1.35, 1.8]} toneMapped={false} />
          </mesh>

          <mesh position={laserTransform.target}>
            <boxGeometry args={activeLaser.roomBoxSize} />
            <meshBasicMaterial
              color="#38bdf8"
              transparent
              opacity={0.42}
              depthWrite={false}
              toneMapped={true}
            />
          </mesh>
          <lineSegments position={laserTransform.target} geometry={roomEdgesGeo}>
            <lineBasicMaterial color="#e0f2fe" transparent opacity={0.95} />
          </lineSegments>

          <Html
            position={[
              laserTransform.target.x,
              laserTransform.target.y + activeLaser.roomBoxSize[1] + 0.24,
              laserTransform.target.z,
            ]}
            center
            zIndexRange={[15, 0]}
          >
            <div className="pointer-events-none whitespace-nowrap rounded-xl bg-[rgba(11,17,27,0.92)] backdrop-blur-md border border-[#38BDF8]/65 px-3 py-1.5">
              <div className="text-[9.5px] font-mono font-semibold text-[#38BDF8]">
                ĐÃ ĐỊNH VỊ · {activeLaser.roomCode}
              </div>
              <div className="text-[11px] font-bold text-[#F8FAFC]">{activeLaser.roomName}</div>
            </div>
          </Html>
        </group>
      )}
    </group>
  );
}

/* ============================================================================
   7. Studio Camera & Architectural Lighting Rig (True Dawn on Slide 11!)
   ============================================================================ */
function CameraAndLightingRig() {
  const slideIndex = useKeynoteStore((s) => s.slideIndex);
  const activeLaser = useKeynoteStore((s) => s.activeLaser);

  const { camera, scene } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight>(null);
  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const rimLightRef = useRef<THREE.DirectionalLight>(null);
  const warmLightRef = useRef<THREE.PointLight>(null);

  const spec = KEYNOTE_SLIDES[slideIndex] ?? KEYNOTE_SLIDES[0];

  useEffect(() => {
    const camPos = slideIndex === 8 && activeLaser ? activeLaser.camPos : spec.camPos;
    const target = slideIndex === 8 && activeLaser ? activeLaser.targetPos : spec.target;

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

  useEffect(() => {
    const isDawn = spec.lighting === 'dawn';

    if (keyLightRef.current) {
      const targetColor = new THREE.Color(isDawn ? '#FDE68A' : '#ffffff');
      gsap.to(keyLightRef.current.color, {
        r: targetColor.r,
        g: targetColor.g,
        b: targetColor.b,
        duration: 1.1,
      });
      gsap.to(keyLightRef.current, {
        intensity: isDawn ? 2.35 : 1.7,
        duration: 1.1,
      });
    }

    if (hemiLightRef.current) {
      const skyColor = new THREE.Color(isDawn ? '#FEF3C7' : '#f8fafc');
      const groundColor = new THREE.Color(isDawn ? '#475569' : '#1e293b');
      gsap.to(hemiLightRef.current.color, {
        r: skyColor.r,
        g: skyColor.g,
        b: skyColor.b,
        duration: 1.1,
      });
      gsap.to(hemiLightRef.current.groundColor, {
        r: groundColor.r,
        g: groundColor.g,
        b: groundColor.b,
        duration: 1.1,
      });
      gsap.to(hemiLightRef.current, {
        intensity: isDawn ? 1.25 : 0.95,
        duration: 1.1,
      });
    }

    if (scene.fog instanceof THREE.Fog) {
      const fogTarget = new THREE.Color(isDawn ? '#2d2a2e' : '#0b111b');
      gsap.to(scene.fog.color, {
        r: fogTarget.r,
        g: fogTarget.g,
        b: fogTarget.b,
        duration: 1.1,
      });
    }

    if (warmLightRef.current) {
      gsap.to(warmLightRef.current, {
        intensity: isDawn ? 1.65 : 0.9,
        duration: 1.1,
      });
    }
  }, [spec.lighting, scene]);

  const allowAutoOrbit = slideIndex === 0 || slideIndex === 11;

  return (
    <>
      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.055}
        enablePan={false}
        enableZoom={slideIndex === 0 || slideIndex === 7 || slideIndex === 8}
        autoRotate={allowAutoOrbit}
        autoRotateSpeed={slideIndex === 11 ? 0.42 : 0.48}
        minDistance={2.0}
        maxDistance={18.5}
        maxPolarAngle={Math.PI / 2.02}
      />

      <hemisphereLight ref={hemiLightRef} args={['#f8fafc', '#1e293b', 0.95]} />
      <directionalLight
        ref={keyLightRef}
        position={[6.2, 9.0, 5.5]}
        intensity={1.7}
        color="#ffffff"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0007}
      />
      <directionalLight
        ref={rimLightRef}
        position={[-6.8, 3.6, -6.2]}
        intensity={0.58}
        color="#94a3b8"
      />
      <pointLight
        ref={warmLightRef}
        position={[0, BASE_Y + 0.65, 0.85]}
        intensity={0.9}
        distance={5.0}
        decay={1.8}
        color="#fde68a"
      />
    </>
  );
}

/* ============================================================================
   MAIN PERSISTENT 3D CANVAS (Cleanly hidden on Slides 04, 05, 06!)
   ============================================================================ */
export const Keynote3DCanvas = React.memo(function Keynote3DCanvas() {
  const slideIndex = useKeynoteStore((s) => s.slideIndex);
  const hidden = Boolean(KEYNOTE_SLIDES[slideIndex]?.hideCanvas);

  return (
    <div
      className={`absolute inset-0 z-0 h-screen w-screen transition-opacity duration-500 ${
        hidden ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [9.5, 4.2, 10.8], fov: 35, near: 0.1, far: 140 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
          stencil: false,
        }}
      >
        <fog attach="fog" args={['#0b111b', 25, 95]} />

        <Environment resolution={256} frames={1}>
          <Lightformer
            form="rect"
            intensity={1.08}
            color="#f8fafc"
            scale={[10, 6, 1]}
            position={[0, 8, 4]}
            rotation={[Math.PI / 2.5, 0, 0]}
          />
          <Lightformer
            form="ring"
            intensity={0.44}
            color="#cbd5e1"
            scale={8}
            position={[-8, 3, -6]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="circle"
            intensity={0.5}
            color="#fde68a"
            scale={4}
            position={[7, 2, 4]}
            target={[0, 0, 0]}
          />
        </Environment>

        <CameraAndLightingRig />

        <Suspense fallback={null}>
          <CampusHeroModels />
        </Suspense>

        <StudioGroundShadows />
        <ScanningWaveShader />

        <Slide2PainFx3D />
        <MorphRoute3DTo2D />
        <SpatialAiLaser3D />

        <EffectComposer multisampling={0}>
          <Bloom
            mipmapBlur
            luminanceThreshold={1.15}
            intensity={0.22}
            radius={0.35}
          />
          <Vignette eskil={false} offset={0.3} darkness={0.32} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      </Canvas>
    </div>
  );
});
