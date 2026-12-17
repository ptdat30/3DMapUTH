'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { ResolvedTimeOfDay } from '@/store/useEnvironmentStore';

export type CampusTimeOfDay = ResolvedTimeOfDay;

interface CampusUrbanEnvironmentProps {
  timeOfDay: CampusTimeOfDay;
  isTwinMode: boolean;
}

// ============================================================================
// DETERMINISTIC PRNG (Zero hydration mismatch, repeatable architectural layout)
// ============================================================================
function createSeededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// Static reusable transform object for zero-allocation InstancedMesh updates
const DUMMY_OBJ = new THREE.Object3D();

// ============================================================================
// 1. INSTANCED SURROUNDING SAIGON URBAN CONTEXT BLOCKS (Apple Maps 3D Style)
// ============================================================================
interface CityBlockSpec {
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  shade: number;
}

function buildUrbanContextBlocks(): CityBlockSpec[] {
  const rand = createSeededRandom(77051);
  const blocks: CityBlockSpec[] = [];

  // Minimalist surrounding urban context blocks strictly outside UTH Campus & Võ Oanh street
  const gridCells: Array<{ minX: number; maxX: number; minZ: number; maxZ: number; hMin: number; hMax: number }> = [
    { minX: -128, maxX: -48, minZ: -95, maxZ: 27, hMin: 4.5, hMax: 15.5 },
    { minX: 48, maxX: 128, minZ: -95, maxZ: 27, hMin: 5.0, hMax: 18.0 },
    { minX: -44, maxX: 44, minZ: -118, maxZ: -38, hMin: 4.5, hMax: 16.0 },
    { minX: -125, maxX: 125, minZ: 49, maxZ: 112, hMin: 4.5, hMax: 14.5 },
  ];

  gridCells.forEach((zone) => {
    for (let x = zone.minX; x < zone.maxX; x += 15) {
      for (let z = zone.minZ; z < zone.maxZ; z += 15) {
        if (Math.abs(x % 45) < 6 || Math.abs(z % 45) < 6) continue;
        if (rand() < 0.14) continue;

        const w = 6.5 + rand() * 5.8;
        const d = 6.5 + rand() * 5.8;
        const distFromCampus = Math.hypot(x, z);
        const skylineBoost = distFromCampus > 82 && rand() > 0.72 ? 8 + rand() * 11 : 0;
        const h = zone.hMin + rand() * (zone.hMax - zone.hMin) + skylineBoost;

        const bx = x + (rand() - 0.5) * 2.2;
        const bz = z + (rand() - 0.5) * 2.2;
        const halfW = w / 2;
        const halfD = d / 2;

        // Keep all surrounding blocks strictly clear of West road (x=-41, w=6.8),
        // East road (x=+41, w=6.8, z in [-95, 39]) and Võ Oanh street (z=38.3, d=8.8) with 2.5m setback
        const roadMargin = 2.5;
        const inSideRoadZ = bz + halfD > -95 - roadMargin && bz - halfD < 39 + roadMargin;
        const hitsWestRoad = inSideRoadZ && bx + halfW > -44.4 - roadMargin && bx - halfW < -37.6 + roadMargin;
        const hitsEastRoad = inSideRoadZ && bx + halfW > 37.6 - roadMargin && bx - halfW < 44.4 + roadMargin;
        const hitsVoOanh = bz + halfD > 31.8 - roadMargin && bz - halfD < 44.8 + roadMargin;
        if (hitsWestRoad || hitsEastRoad || hitsVoOanh) continue;

        blocks.push({
          x: bx,
          z: bz,
          w,
          h,
          d,
          shade: rand(),
        });
      }
    }
  });

  return blocks;
}

interface CityWindowUniforms {
  uWindowGlow: { value: number };
  uTwinMode: { value: number };
  uTime: { value: number };
}

/**
 * Tạo vật liệu MeshStandardMaterial cho dãy nhà đô thị xung quanh UTH:
 * - Ban ngày: khối kiến trúc mờ tối giản (Apple Maps 3D).
 * - Hoàng hôn / Ban đêm: bật ánh đèn cửa sổ tính theo tọa độ thực (World-Space meters)
 *   không kéo giãn UV, không sáng trên mái nhà, chừa viền góc/chân tường gọn gàng,
 *   phối tông vàng ấm / hổ phách / trắng ngà / đèn phòng mát (0 draw call phát sinh).
 */
function createUrbanCityWindowMaterial(): {
  material: THREE.MeshStandardMaterial;
  updateMood: (timeOfDay: CampusTimeOfDay, isTwinMode: boolean) => void;
  updateTime: (elapsedSec: number) => void;
  dispose: () => void;
} {
  const uniforms: CityWindowUniforms = {
    uWindowGlow: { value: 0 },
    uTwinMode: { value: 0 },
    uTime: { value: 0 },
  };

  const material = new THREE.MeshStandardMaterial({
    roughness: 0.88,
    metalness: 0.04,
  });

  material.customProgramCacheKey = () => 'uth-urban-city-windows-v1';

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWindowGlow = uniforms.uWindowGlow;
    shader.uniforms.uTwinMode = uniforms.uTwinMode;
    shader.uniforms.uTime = uniforms.uTime;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vCityWorldPos;
        varying vec3 vCityLocalPos;
        varying vec3 vCityNormal;
        varying vec2 vCityCenterXZ;
        `
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec4 cityWp = vec4(transformed, 1.0);
        vec4 cityCenter = vec4(0.0, 0.0, 0.0, 1.0);
        #ifdef USE_INSTANCING
          cityWp = instanceMatrix * cityWp;
          cityCenter = instanceMatrix * cityCenter;
        #endif
        cityWp = modelMatrix * cityWp;
        cityCenter = modelMatrix * cityCenter;
        vCityWorldPos = cityWp.xyz;
        vCityLocalPos = position;
        vCityNormal = normal;
        vCityCenterXZ = cityCenter.xz;
        `
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uWindowGlow;
        uniform float uTwinMode;
        uniform float uTime;
        varying vec3 vCityWorldPos;
        varying vec3 vCityLocalPos;
        varying vec3 vCityNormal;
        varying vec2 vCityCenterXZ;

        float cityHash21(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.53);
          return fract(p.x * p.y);
        }
        `
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        if (uWindowGlow > 0.01 && abs(vCityNormal.y) < 0.5) {
          // Chừa viền mép góc tường, tầng trệt & lan can mái để ô cửa sổ sắc nét như kiến trúc thật
          float horizLocal = abs(vCityNormal.x) > 0.5 ? vCityLocalPos.z : vCityLocalPos.x;
          float marginMask =
            smoothstep(0.45, 0.40, abs(horizLocal)) *
            smoothstep(0.44, 0.39, vCityLocalPos.y) *
            smoothstep(-0.44, -0.36, vCityLocalPos.y) *
            smoothstep(0.85, 1.45, vCityWorldPos.y);

          if (marginMask > 0.01) {
            // Kích thước chuẩn thực tế: mỗi tầng cao 2.4m, mỗi khoang cửa sổ rộng 1.85m
            float faceCoord = abs(vCityNormal.x) > 0.5
              ? (vCityWorldPos.z - vCityCenterXZ.y)
              : (vCityWorldPos.x - vCityCenterXZ.x);

            vec2 grid = vec2(faceCoord / 1.85, vCityWorldPos.y / 2.4);
            vec2 cellId = floor(grid);
            vec2 cellUv = fract(grid);

            // Hình chữ nhật khung cửa sổ bo gọn chống răng cưa
            float winX = smoothstep(0.14, 0.21, cellUv.x) * smoothstep(0.86, 0.79, cellUv.x);
            float winY = smoothstep(0.20, 0.28, cellUv.y) * smoothstep(0.84, 0.76, cellUv.y);
            float winMask = winX * winY * marginMask;

            // Hạt giống ngẫu nhiên riêng từng tòa + từng mặt + từng ô phòng
            float faceId = (vCityNormal.x > 0.5 ? 1.0 : 0.0)
              + (vCityNormal.x < -0.5 ? 2.0 : 0.0)
              + (vCityNormal.z > 0.5 ? 3.0 : 0.0)
              + (vCityNormal.z < -0.5 ? 4.0 : 0.0);
            vec2 bldSeed = floor(vCityCenterXZ * 0.5) + vec2(faceId * 13.7, faceId * 7.3);

            float roomRnd = cityHash21(cellId + bldSeed);
            float floorRnd = cityHash21(vec2(cellId.y, bldSeed.x * 0.37 + bldSeed.y * 0.19));
            float tintRnd = cityHash21(cellId * 1.9 + bldSeed * 2.3);

            // ~46% ô cửa sổ có đèn bật tự nhiên (một số tầng đông đèn hơn tạo cảm giác đô thị sống động)
            float litThreshold = mix(0.58, 0.42, floorRnd);
            float isLit = step(litThreshold, roomRnd);

            // Độ sáng đèn chuyển êm từ trần phòng xuống bệ cửa + nhấp nháy siêu nhẹ ở vài căn hộ
            float interiorGrad = mix(0.72, 1.15, cellUv.y);
            float subtleBreath = 0.92 + 0.08 * sin(uTime * 0.65 + roomRnd * 62.83);

            // Bảng màu đèn đô thị Sài Gòn về đêm: vàng ấm, hổ phách, trắng ngà & một ít đèn văn phòng mát
            vec3 warmGold = vec3(1.0, 0.79, 0.42);
            vec3 cozyAmber = vec3(0.98, 0.63, 0.26);
            vec3 softIvory = vec3(1.0, 0.93, 0.78);
            vec3 coolLed = vec3(0.76, 0.90, 1.0);

            vec3 winColor = tintRnd < 0.42
              ? warmGold
              : (tintRnd < 0.70 ? cozyAmber : (tintRnd < 0.87 ? softIvory : coolLed));

            // Ở chế độ Digital Twin NOC, chuyển sang tông xanh cyan công nghệ dịu mắt
            vec3 twinCyan = mix(vec3(0.14, 0.72, 0.98), vec3(0.45, 0.90, 1.0), tintRnd);
            winColor = mix(winColor, twinCyan, uTwinMode);

            // Kính cửa tối mờ nhẹ cho các ô không bật đèn giúp khối nhà có chiều sâu kiến trúc
            vec3 unlitGlass = mix(vec3(0.03, 0.05, 0.09), vec3(0.02, 0.08, 0.14), uTwinMode);
            vec3 finalWin = mix(unlitGlass, winColor * interiorGrad * subtleBreath * uWindowGlow, isLit);

            totalEmissiveRadiance += finalWin * winMask;
          }
        }
        `
      );
  };

  return {
    material,
    updateMood: (timeOfDay: CampusTimeOfDay, isTwinMode: boolean) => {
      uniforms.uTwinMode.value = isTwinMode ? 1.0 : 0.0;
      uniforms.uWindowGlow.value = isTwinMode
        ? 0.65
        : timeOfDay === 'night'
          ? 1.65
          : timeOfDay === 'sunset'
            ? 0.48
            : 0.0;
      material.transparent = isTwinMode;
      material.opacity = isTwinMode ? 0.72 : 1.0;
      material.needsUpdate = true;
    },
    updateTime: (elapsedSec: number) => {
      if (uniforms.uWindowGlow.value > 0.01) {
        uniforms.uTime.value = elapsedSec;
      }
    },
    dispose: () => {
      material.dispose();
    },
  };
}

function UrbanContextCity({
  timeOfDay,
  isTwinMode,
}: {
  timeOfDay: CampusTimeOfDay;
  isTwinMode: boolean;
}) {
  const blocks = useMemo(() => buildUrbanContextBlocks(), []);
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const cityShader = useMemo(() => createUrbanCityWindowMaterial(), []);

  useEffect(() => {
    return () => {
      cityShader.dispose();
    };
  }, [cityShader]);

  useEffect(() => {
    cityShader.updateMood(timeOfDay, isTwinMode);
  }, [timeOfDay, isTwinMode, cityShader]);

  useFrame(({ clock }) => {
    cityShader.updateTime(clock.getElapsedTime());
  });

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const color = new THREE.Color();

    blocks.forEach((b, i) => {
      DUMMY_OBJ.position.set(b.x, b.h / 2 - 0.04, b.z);
      DUMMY_OBJ.rotation.set(0, 0, 0);
      DUMMY_OBJ.scale.set(b.w, b.h, b.d);
      DUMMY_OBJ.updateMatrix();
      mesh.setMatrixAt(i, DUMMY_OBJ.matrix);

      if (isTwinMode) {
        color.set('#0f172a').offsetHSL(0.01, 0, b.shade * 0.05);
      } else if (timeOfDay === 'night') {
        color.set('#141e33').offsetHSL(0.01, 0.03, b.shade * 0.05);
      } else if (timeOfDay === 'sunset') {
        color.set('#e2d9d3').offsetHSL(0, 0, (b.shade - 0.5) * 0.08);
      } else {
        color.set('#e6edf5').offsetHSL(0, -0.02, (b.shade - 0.5) * 0.06);
      }
      mesh.setColorAt(i, color);
    });

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [blocks, timeOfDay, isTwinMode]);

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, blocks.length]}
      material={cityShader.material}
      receiveShadow
    >
      <boxGeometry args={[1, 1, 1]} />
    </instancedMesh>
  );
}

// ============================================================================
// 2. SÂN TRỐNG / BÃI ĐỖ XE TRUNG TÂM PHẲNG RỘNG (CHUẨN THỰC TẾ CƠ SỞ 1)
// Không cây, không cột cờ, không cột đèn — chỉ mặt sân rộng & vạch kẻ bãi xe mảnh
// ============================================================================
function CentralOpenParkingYard({
  timeOfDay,
  isTwinMode,
}: {
  timeOfDay: CampusTimeOfDay;
  isTwinMode: boolean;
}) {
  const stripesRef = useRef<THREE.InstancedMesh>(null);

  const yardSurface = isTwinMode
    ? '#131d30'
    : timeOfDay === 'night'
      ? '#1e293b'
      : timeOfDay === 'sunset'
        ? '#d6cdc6'
        : '#cbd5e1';

  const borderTrim = isTwinMode
    ? '#1e3a5f'
    : timeOfDay === 'night'
      ? '#334155'
      : timeOfDay === 'sunset'
        ? '#e7ddd3'
        : '#e2e8f0';

  const lineColor = isTwinMode
    ? '#38bdf8'
    : timeOfDay === 'night'
      ? '#64748b'
      : '#f8fafc';

  const lineOpacity = isTwinMode ? 0.25 : timeOfDay === 'night' ? 0.35 : 0.65;

  // Batch all 16 parking bay dividers into 1 single InstancedMesh draw call
  useEffect(() => {
    const mesh = stripesRef.current;
    if (!mesh) return;
    const bayXs = [-16.5, -13.0, -9.5, -6.0, -2.5, 1.0, 4.5, 8.0];
    let idx = 0;
    bayXs.forEach((bx) => {
      DUMMY_OBJ.position.set(bx, 0.09, -5.2);
      DUMMY_OBJ.rotation.set(-Math.PI / 2, 0, 0);
      DUMMY_OBJ.scale.set(0.12, 4.2, 1);
      DUMMY_OBJ.updateMatrix();
      mesh.setMatrixAt(idx++, DUMMY_OBJ.matrix);

      DUMMY_OBJ.position.set(bx, 0.09, 5.2);
      DUMMY_OBJ.rotation.set(-Math.PI / 2, 0, 0);
      DUMMY_OBJ.scale.set(0.12, 4.2, 1);
      DUMMY_OBJ.updateMatrix();
      mesh.setMatrixAt(idx++, DUMMY_OBJ.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, []);

  return (
    <group position={[-4.1, 0, 2.7]}>
      {/* Viền sân đá mỏng bao quanh bãi xe trung tâm */}
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <boxGeometry args={[33.4, 0.04, 18.8]} />
        <meshStandardMaterial color={borderTrim} roughness={0.85} />
      </mesh>

      {/* Mặt sân bãi xe trung tâm rộng phẳng (32.4m x 17.8m) */}
      <mesh position={[0, 0.065, 0]} receiveShadow>
        <boxGeometry args={[32.4, 0.04, 17.8]} />
        <meshStandardMaterial color={yardSurface} roughness={0.88} />
      </mesh>

      {/* Đường trục chính chạy ngang giữa bãi xe */}
      <mesh position={[0, 0.09, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[30.5, 0.14]} />
        <meshBasicMaterial color={lineColor} transparent opacity={lineOpacity * 0.7} />
      </mesh>

      {/* 16 vạch chia ô bãi xe gộp thành 1 draw call duy nhất */}
      <instancedMesh ref={stripesRef} args={[undefined, undefined, 16]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color={lineColor} transparent opacity={lineOpacity} />
      </instancedMesh>
    </group>
  );
}

// ============================================================================
// 3. ĐƯỜNG VÕ OANH, VỈA HÈ, CỔNG CHÍNH UTH & XE CỘ LƯỚT NHẸ
// ============================================================================
interface VehicleSpec {
  laneZ: number;
  dir: 1 | -1;
  speed: number;
  offset: number;
  color: string;
  length: number;
}

const VEHICLES: VehicleSpec[] = [
  { laneZ: 36.2, dir: 1, speed: 6.2, offset: -55, color: '#f8fafc', length: 3.6 },
  { laneZ: 36.2, dir: 1, speed: 5.4, offset: 12, color: '#3b82f6', length: 3.4 },
  { laneZ: 36.2, dir: 1, speed: 6.8, offset: 68, color: '#e2e8f0', length: 3.8 },
  { laneZ: 40.4, dir: -1, speed: 5.8, offset: 52, color: '#0ea5e9', length: 5.4 },
  { laneZ: 40.4, dir: -1, speed: 6.5, offset: -18, color: '#f8fafc', length: 3.5 },
  { laneZ: 40.4, dir: -1, speed: 5.2, offset: -74, color: '#64748b', length: 3.4 },
];

function VoOanhBoulevardAndGate({
  timeOfDay,
  isTwinMode,
}: {
  timeOfDay: CampusTimeOfDay;
  isTwinMode: boolean;
}) {
  const vehicleRefs = useRef<Array<THREE.Group | null>>([]);
  const roadMarkingsRef = useRef<THREE.InstancedMesh>(null);
  const warmGlow = timeOfDay === 'night' || timeOfDay === 'sunset';

  // Batch 24 lane dashes + 5 zebra stripes = 29 markings into 1 InstancedMesh draw call
  useEffect(() => {
    const mesh = roadMarkingsRef.current;
    if (!mesh) return;
    let idx = 0;
    for (let i = 0; i < 24; i++) {
      DUMMY_OBJ.position.set(-110 + i * 9.5, 0.042, 38.3);
      DUMMY_OBJ.rotation.set(-Math.PI / 2, 0, 0);
      DUMMY_OBJ.scale.set(4.2, 0.22, 1);
      DUMMY_OBJ.updateMatrix();
      mesh.setMatrixAt(idx++, DUMMY_OBJ.matrix);
    }
    [-2.2, -1.1, 0, 1.1, 2.2].forEach((dz) => {
      DUMMY_OBJ.position.set(3.2, 0.045, 38.3 + dz);
      DUMMY_OBJ.rotation.set(-Math.PI / 2, 0, 0);
      DUMMY_OBJ.scale.set(5.2, 0.55, 1);
      DUMMY_OBJ.updateMatrix();
      mesh.setMatrixAt(idx++, DUMMY_OBJ.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    VEHICLES.forEach((v, idx) => {
      const grp = vehicleRefs.current[idx];
      if (!grp) return;
      const span = 210;
      const raw = ((v.offset + t * v.speed * v.dir + span / 2) % span + span) % span - span / 2;
      grp.position.x = raw;
    });
  });

  const roadColor = isTwinMode ? '#0f172a' : timeOfDay === 'night' ? '#1e293b' : '#334155';
  const sidewalkColor = isTwinMode ? '#162033' : timeOfDay === 'night' ? '#273449' : '#e2e8f0';

  return (
    <group>
      {/* Cổng Chính UTH nổi bật với dầm xanh Royal Blue */}
      <group position={[3.2, 0, 29.0]}>
        <mesh position={[0, 3.65, 0]} castShadow>
          <boxGeometry args={[8.4, 0.92, 0.65]} />
          <meshStandardMaterial
            color="#1d4ed8"
            roughness={0.35}
            metalness={0.12}
            emissive={warmGlow ? '#1e40af' : '#000000'}
            emissiveIntensity={warmGlow ? 0.55 : 0}
          />
        </mesh>
        <mesh position={[0, 4.18, 0]}>
          <boxGeometry args={[8.6, 0.14, 0.72]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.4} />
        </mesh>
        <mesh position={[-3.2, 0.45, 0]}>
          <boxGeometry args={[0.95, 0.9, 0.95]} />
          <meshStandardMaterial color="#1e3a8a" roughness={0.6} />
        </mesh>
        <mesh position={[3.2, 0.45, 0]}>
          <boxGeometry args={[0.95, 0.9, 0.95]} />
          <meshStandardMaterial color="#1e3a8a" roughness={0.6} />
        </mesh>
      </group>

      {/* Vỉa hè phía Bắc (sát tường rào trường) & phía Nam đường Võ Oanh */}
      <mesh position={[0, 0.04, 31.8]} receiveShadow>
        <boxGeometry args={[240, 0.08, 4.4]} />
        <meshStandardMaterial color={sidewalkColor} roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.04, 44.8]} receiveShadow>
        <boxGeometry args={[240, 0.08, 4.6]} />
        <meshStandardMaterial color={sidewalkColor} roughness={0.85} />
      </mesh>

      {/* Lòng đường nhựa Đường Võ Oanh (rộng 8.8m) */}
      <mesh position={[0, 0.01, 38.3]} receiveShadow>
        <boxGeometry args={[240, 0.04, 8.8]} />
        <meshStandardMaterial color={roadColor} roughness={0.88} />
      </mesh>

      {/* Đường nhánh vuông góc phía Đông & Tây tạo lưới phố đô thị */}
      <mesh position={[-41.0, 0.008, -28]} receiveShadow>
        <boxGeometry args={[6.8, 0.03, 134]} />
        <meshStandardMaterial color={roadColor} roughness={0.9} />
      </mesh>
      <mesh position={[41.0, 0.008, -28]} receiveShadow>
        <boxGeometry args={[6.8, 0.03, 134]} />
        <meshStandardMaterial color={roadColor} roughness={0.9} />
      </mesh>

      {/* 24 vạch phân làn + 5 vạch Zebra gộp thành 1 draw call duy nhất */}
      <instancedMesh ref={roadMarkingsRef} args={[undefined, undefined, 29]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color={isTwinMode ? '#38bdf8' : '#f8fafc'} transparent opacity={0.82} />
      </instancedMesh>

      {/* Dòng xe tối giản lướt êm trên đường Võ Oanh */}
      {!isTwinMode &&
        VEHICLES.map((v, idx) => (
          <group
            key={`veh-${idx}`}
            ref={(el) => {
              vehicleRefs.current[idx] = el;
            }}
            position={[v.offset, 0.45, v.laneZ]}
            rotation={[0, v.dir === 1 ? 0 : Math.PI, 0]}
          >
            <mesh castShadow>
              <boxGeometry args={[v.length, 0.62, 1.55]} />
              <meshStandardMaterial color={v.color} roughness={0.35} metalness={0.2} />
            </mesh>
            <mesh position={[-0.15, 0.48, 0]}>
              <boxGeometry args={[v.length * 0.58, 0.46, 1.32]} />
              <meshStandardMaterial color="#1e293b" roughness={0.2} metalness={0.4} />
            </mesh>
            <mesh position={[v.length / 2 + 0.03, -0.05, 0]}>
              <boxGeometry args={[0.06, 0.18, 1.25]} />
              <meshStandardMaterial
                color="#fef9c3"
                emissive="#fef08a"
                emissiveIntensity={warmGlow ? 2.5 : 0.2}
                toneMapped={!warmGlow}
              />
            </mesh>
            <mesh position={[-v.length / 2 - 0.03, -0.05, 0]}>
              <boxGeometry args={[0.06, 0.16, 1.25]} />
              <meshStandardMaterial
                color="#ef4444"
                emissive="#ef4444"
                emissiveIntensity={warmGlow ? 2.0 : 0.15}
                toneMapped={!warmGlow}
              />
            </mesh>
          </group>
        ))}
    </group>
  );
}

// ============================================================================
// MAIN URBAN ENVIRONMENT COMPOSER
// ============================================================================
export const CampusUrbanEnvironment = React.memo(function CampusUrbanEnvironment({
  timeOfDay,
  isTwinMode,
}: CampusUrbanEnvironmentProps) {
  return (
    <group>
      <CentralOpenParkingYard timeOfDay={timeOfDay} isTwinMode={isTwinMode} />
      <VoOanhBoulevardAndGate timeOfDay={timeOfDay} isTwinMode={isTwinMode} />
      <UrbanContextCity timeOfDay={timeOfDay} isTwinMode={isTwinMode} />
    </group>
  );
});
