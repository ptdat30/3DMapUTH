'use client';

import React, { useRef, useMemo, useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Html, useGLTF, AdaptiveDpr, AdaptiveEvents, Environment, Lightformer } from '@react-three/drei';
import { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { useNavigationStore } from '@/store/useNavigationStore';
import { useLiveNavStore } from '@/store/useLiveNavStore';
import { useTwinStore } from '@/store/useTwinStore';
import { useEnvironmentStore, ResolvedTimeOfDay } from '@/store/useEnvironmentStore';
import { CameraRig } from './CameraRig';
import { UserLocationBeacon3D } from './UserLocationBeacon3D';
import { CADBuildingModel } from './CADBuildingModel';
import { CampusAtmosphere } from './CampusAtmosphere';
import { CampusUrbanEnvironment } from './CampusUrbanEnvironment';

// Lazy-load Digital Twin 3D layers so standard users never parse NOC Three.js code
const AlertPillars = dynamic(
  () => import('@/components/scene3d/AlertPillars').then((m) => m.AlertPillars),
  { ssr: false }
);
const BuildingHealthBadges = dynamic(
  () => import('@/components/scene3d/BuildingHealthBadges').then((m) => m.BuildingHealthBadges),
  { ssr: false }
);
const ApNodesLayer = dynamic(
  () => import('@/components/scene3d/ApNodesLayer').then((m) => m.ApNodesLayer),
  { ssr: false }
);
const FloorXRaySlice = dynamic(
  () => import('@/components/scene3d/FloorXRaySlice').then((m) => m.FloorXRaySlice),
  { ssr: false }
);
const TwinCameraRig = dynamic(
  () => import('@/components/scene3d/TwinCameraRig').then((m) => m.TwinCameraRig),
  { ssr: false }
);
import {
  CS1_BUILDINGS_LAYOUT,
  CS1_PARKINGS_LAYOUT,
  CS1BuildingConfig,
} from '@/data/cs1Layout';
import { buildCs1OutdoorRoute, CS1_QR_STATIONS } from '@/data/cs1OutdoorRouting';

// Preload 3D models for instant, stutter-free display
useGLTF.preload('/models/cs1/toa_a.glb?v=6');
useGLTF.preload('/models/cs1/toa_b.glb');
useGLTF.preload('/models/cs1/toa_c.glb');
useGLTF.preload('/models/cs1/toa_d.glb?v=9');
useGLTF.preload('/models/cs1/toa_e.glb?v=6');
useGLTF.preload('/models/cs1/toa_f.glb?v=7');

// ============================================================================
// SHARED MATERIALS (Clay Maquette Style - Pure Performance & Elegance)
// ============================================================================
function useMaquetteMaterials() {
  const materials = useMemo(() => {
    return {
      clayWhite: new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        roughness: 0.72,
        metalness: 0.05,
      }),
      clayDarker: new THREE.MeshStandardMaterial({
        color: '#e2e8f0',
        roughness: 0.8,
        metalness: 0.05,
      }),
      windowGlass: new THREE.MeshStandardMaterial({
        color: '#cbd5e1',
        roughness: 0.35,
        metalness: 0.15,
      }),
      parkingRed: new THREE.MeshStandardMaterial({
        color: '#818183',
        roughness: 0.6,
        metalness: 0.05,
      }),
      parkingMarking: new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.5,
      }),
      roadAsphalt: new THREE.MeshStandardMaterial({
        color: '#818183',
        roughness: 0.85,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
      walkwayPavement: new THREE.MeshStandardMaterial({
        color: '#f1f5f9',
        roughness: 0.75,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((mat) => mat.dispose());
    };
  }, [materials]);

  return materials;
}

// ============================================================================
// 1. TÒA A (MODEL 3D .GLB THỰC TẾ)
// ============================================================================
function BuildingA({
  config,
  materials,
}: {
  config: CS1BuildingConfig;
  materials: ReturnType<typeof useMaquetteMaterials>;
}) {
  const width = config.plotSize[0]; // 35.6m
  const depth = config.plotSize[1]; // 8.3m
  const height = config.height; // 8.5m

  const proceduralFallback = (
    <group position={config.position}>
      {/* Khối nhà chính Tòa A liền lạc duy nhất (35.6m x 8.5m x 8.3m) */}
      <mesh position={[0, 0, 0]} castShadow receiveShadow material={materials.clayWhite}>
        <boxGeometry args={[width, height, depth]} />
      </mesh>

      {/* Mái che viền (Roof Parapet) bao quanh toàn bộ khối Tòa A */}
      <mesh position={[0, height / 2 + 0.12, 0]} material={materials.clayDarker}>
        <boxGeometry args={[width + 0.4, 0.25, depth + 0.4]} />
      </mesh>

      {/* Dãy cửa sổ mặt trước & mặt sau chạy dài toàn diện */}
      {[-2.0, 0.5, 2.8].map((y, idx) => (
        <group key={`win-a-${idx}`}>
          <mesh position={[0, y, -depth / 2 - 0.04]} material={materials.windowGlass}>
            <boxGeometry args={[width - 3.0, 1.1, 0.08]} />
          </mesh>
          <mesh position={[0, y, depth / 2 + 0.04]} material={materials.windowGlass}>
            <boxGeometry args={[width - 3.0, 1.1, 0.08]} />
          </mesh>
        </group>
      ))}

      {/* Sảnh chính đón khách bề thế ở trung tâm mặt trước */}
      <group position={[0, -2.6, depth / 2 + 0.8]}>
        <mesh position={[0, 1.5, 0]} castShadow material={materials.clayDarker}>
          <boxGeometry args={[7.2, 0.25, 2.2]} />
        </mesh>
        {[-3.0, -1.0, 1.0, 3.0].map((cx) => (
          <mesh key={`col-a-${cx}`} position={[cx, 0.75, 0.8]} material={materials.clayWhite}>
            <cylinderGeometry args={[0.09, 0.09, 1.5, 8]} />
          </mesh>
        ))}
      </group>

      {/* Nhãn 3D Tòa A */}
      <Html position={[0, config.heightOffset - 4.25, 0]} center distanceFactor={28} zIndexRange={[100, 0]}>
        <div className="px-4 py-1.5 rounded-full bg-white/95 text-slate-800 text-xs font-bold shadow-lg border border-slate-200/90 whitespace-nowrap hover:scale-105 transition-transform cursor-pointer">
          {config.shortName}
        </div>
      </Html>
    </group>
  );

  return (
    <CADBuildingModel
      modelUrl={config.modelUrl || '/models/cs1/toa_a.glb?v=6'}
      position={config.position}
      rotation={config.rotation}
      scale={config.scale}
      buildingCode={config.code}
      buildingName={config.name}
      heightOffset={config.heightOffset}
      fallback={proceduralFallback}
    />
  );
}

// ============================================================================
// 2. TÒA B (MODEL 3D .GLB THỰC TẾ)
// ============================================================================
function BuildingB({
  config,
  materials,
}: {
  config: CS1BuildingConfig;
  materials: ReturnType<typeof useMaquetteMaterials>;
}) {
  const proceduralFallback = (
    <group>
      <mesh position={[-17.8, 4.75, -8.7]} material={materials.clayWhite}>
        <boxGeometry args={[24.7, 9.5, 8.4]} />
      </mesh>
      <mesh position={[-26.0, 4.75, 8.1]} material={materials.clayWhite}>
        <boxGeometry args={[8.3, 9.5, 42.0]} />
      </mesh>
    </group>
  );

  return (
    <CADBuildingModel
      modelUrl={config.modelUrl || '/models/cs1/toa_b.glb'}
      position={config.position}
      rotation={config.rotation}
      scale={config.scale}
      buildingCode={config.code}
      buildingName={config.name}
      heightOffset={config.heightOffset}
      fallback={proceduralFallback}
    />
  );
}

// ============================================================================
// 3. TÒA C (MODEL 3D .GLB THỰC TẾ)
// ============================================================================
function BuildingC({
  config,
  materials,
}: {
  config: CS1BuildingConfig;
  materials: ReturnType<typeof useMaquetteMaterials>;
}) {
  const proceduralFallback = (
    <group>
      <mesh position={[8.7, 4.25, -8.7]} material={materials.clayWhite}>
        <boxGeometry args={[22.3, 8.5, 8.4]} />
      </mesh>
      <mesh position={[15.7, 4.25, 2.3]} material={materials.clayWhite}>
        <boxGeometry args={[8.3, 8.5, 13.8]} />
      </mesh>
    </group>
  );

  return (
    <CADBuildingModel
      modelUrl={config.modelUrl || '/models/cs1/toa_c.glb'}
      position={config.position}
      rotation={config.rotation}
      scale={config.scale}
      buildingCode={config.code}
      buildingName={config.name}
      heightOffset={config.heightOffset}
      fallback={proceduralFallback}
    />
  );
}

// ============================================================================
// 4. TÒA F (MODEL 3D .GLB THỰC TẾ)
// ============================================================================
function BuildingF({
  config,
  materials,
}: {
  config: CS1BuildingConfig;
  materials: ReturnType<typeof useMaquetteMaterials>;
}) {
  const proceduralFallback = (
    <mesh position={config.position} material={materials.clayWhite}>
      <boxGeometry args={[20.5, 7.0, 8.3]} />
    </mesh>
  );

  return (
    <CADBuildingModel
      modelUrl={config.modelUrl || '/models/cs1/toa_f.glb?v=7'}
      position={config.position}
      rotation={config.rotation}
      scale={config.scale}
      buildingCode={config.code}
      buildingName={config.name}
      heightOffset={config.heightOffset}
      fallback={proceduralFallback}
    />
  );
}

// ============================================================================
// 5. TÒA D (MODEL 3D .GLB THỰC TẾ)
// ============================================================================
function BuildingD({
  config,
  materials,
}: {
  config: CS1BuildingConfig;
  materials: ReturnType<typeof useMaquetteMaterials>;
}) {
  const proceduralFallback = (
    <group position={config.position}>
      <mesh castShadow receiveShadow material={materials.clayWhite}>
        <boxGeometry args={[9.6, 8.0, 15.3]} />
      </mesh>
      <mesh position={[0, 4.1, 0]} material={materials.clayDarker}>
        <boxGeometry args={[9.9, 0.25, 15.6]} />
      </mesh>
    </group>
  );

  return (
    <CADBuildingModel
      modelUrl={config.modelUrl || '/models/cs1/toa_d.glb?v=9'}
      position={config.position}
      rotation={config.rotation}
      scale={config.scale}
      buildingCode={config.code}
      buildingName={config.name}
      heightOffset={config.heightOffset}
      fallback={proceduralFallback}
    />
  );
}

// ============================================================================
// 6. TÒA E (MODEL 3D .GLB THỰC TẾ)
// ============================================================================
function BuildingE({
  config,
  materials,
}: {
  config: CS1BuildingConfig;
  materials: ReturnType<typeof useMaquetteMaterials>;
}) {
  const proceduralFallback = (
    <group position={config.position}>
      <mesh castShadow receiveShadow material={materials.clayWhite}>
        <boxGeometry args={[8.3, 8.5, 28.9]} />
      </mesh>
      <mesh position={[0, 4.35, 0]} material={materials.clayDarker}>
        <boxGeometry args={[8.6, 0.25, 29.2]} />
      </mesh>
      {[-1.8, 0.8, 2.8].map((y, idx) => (
        <mesh key={`win-e-${idx}`} position={[-4.2, y, 0]} material={materials.windowGlass}>
          <boxGeometry args={[0.08, 1.0, 26.0]} />
        </mesh>
      ))}

      {/* Nhãn 3D Tòa E */}
      <Html position={[0, config.heightOffset - 4.25, 0]} center distanceFactor={30} zIndexRange={[100, 0]}>
        <div className="px-3.5 py-1 rounded-full bg-white/95 text-slate-800 text-xs font-bold shadow-md border border-slate-200/90 whitespace-nowrap hover:scale-105 transition-transform cursor-pointer">
          {config.shortName}
        </div>
      </Html>
    </group>
  );

  return (
    <CADBuildingModel
      modelUrl={config.modelUrl || '/models/cs1/toa_e.glb?v=6'}
      position={config.position}
      rotation={config.rotation}
      scale={config.scale}
      buildingCode={config.code}
      buildingName={config.name}
      heightOffset={config.heightOffset}
      fallback={proceduralFallback}
    />
  );
}

// ============================================================================
// 7. CÁC KHU VỰC BÃI ĐỖ XE (BÃI XE TRUNG TÂM, MẶT TIỀN & NHÀ XE)
// ============================================================================
function ParkingZones({
  materials,
  timeOfDay,
  isTwinMode,
}: {
  materials: ReturnType<typeof useMaquetteMaterials>;
  timeOfDay: ResolvedTimeOfDay;
  isTwinMode: boolean;
}) {
  const front = CS1_PARKINGS_LAYOUT[1];
  const southwest = CS1_PARKINGS_LAYOUT[2];
  const lotColor = isTwinMode
    ? '#131d30'
    : timeOfDay === 'night'
      ? '#1e293b'
      : timeOfDay === 'sunset'
        ? '#d6cdc6'
        : '#cbd5e1';

  return (
    <group>
      {/* 1. Bãi xe mặt tiền cổng chính */}
      <group position={front.position}>
        <mesh receiveShadow>
          <boxGeometry args={[front.size[0], 0.06, front.size[1]]} />
          <meshStandardMaterial color={lotColor} roughness={0.88} />
        </mesh>
      </group>

      {/* 2. Nhà xe cán bộ góc Tây Nam */}
      <group position={southwest.position}>
        <mesh receiveShadow>
          <boxGeometry args={[southwest.size[0], 0.06, southwest.size[1]]} />
          <meshStandardMaterial color={lotColor} roughness={0.88} />
        </mesh>
        <mesh position={[0, 1.8, 0]} castShadow material={materials.clayDarker}>
          <boxGeometry args={[southwest.size[0] + 0.4, 0.15, southwest.size[1] + 0.4]} />
        </mesh>
      </group>
    </group>
  );
}

// ============================================================================
// 8. CỔNG CHÍNH VÕ OANH, TƯỜNG RÀO & ĐƯỜNG NỘI BỘ
// ============================================================================
function PerimeterAndGate({ materials }: { materials: ReturnType<typeof useMaquetteMaterials> }) {
  return (
    <group>
      {/* Tường rào mặt tiền phía Nam (Z = 30.8) */}
      <mesh position={[-7.9, 1.0, 30.8]} castShadow material={materials.clayWhite}>
        <boxGeometry args={[16, 2.0, 0.3]} />
      </mesh>
      <mesh position={[13, 1.0, 30.8]} castShadow material={materials.clayWhite}>
        <boxGeometry args={[13.6, 2.0, 0.3]} />
      </mesh>

      {/* Cột Cổng Chính (Lối vào rộng 6m tại X = 0, Z = 30.8) */}
      <mesh position={[0, 1.6, 30.8]} castShadow material={materials.clayDarker}>
        <boxGeometry args={[0.7, 3.2, 0.7]} />
      </mesh>
      <mesh position={[6.4, 1.6, 30.8]} castShadow material={materials.clayDarker}>
        <boxGeometry args={[0.7, 3.2, 0.7]} />
      </mesh>

      {/* Bảng tên trường trên cổng */}
      <mesh position={[3.2, 3.3, 30.8]} material={materials.clayDarker}>
        <boxGeometry args={[7.2, 0.5, 0.35]} />
      </mesh>

      {/* Hành lang thông giữa Tòa B và Tòa C dẫn ra Tòa D (X = -0.5, Z = -13.0) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.5, 0.025, -13.0]} receiveShadow material={materials.walkwayPavement}>
        <planeGeometry args={[4.5, 12.0]} />
      </mesh>

      {/* Hành lang Đông giữa Tòa C / Tòa A và Tòa E (X = 21.0, Z = 14.0) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[21.0, 0.025, 14.0]} receiveShadow material={materials.walkwayPavement}>
        <planeGeometry args={[2.5, 26.0]} />
      </mesh>
    </group>
  );
}

// ============================================================================
// 3D QR STATIONS (QR 1 & QR 2) + TARGET BUILDING 3D HIGHLIGHT HALO
// ============================================================================
function Cs1QrAndOutdoorRouteLayer({ timeOfDay }: { timeOfDay: ResolvedTimeOfDay }) {
  const currentQr = useNavigationStore((state) => state.currentQr);
  const setCurrentQr = useNavigationStore((state) => state.setCurrentQr);
  const setRouteSteps = useNavigationStore((state) => state.setRouteSteps);
  const selectedBuildingCode = useNavigationStore((state) => state.selectedBuildingCode);
  const targetRoom = useNavigationStore((state) => state.targetRoom);
  const isNavigating = useNavigationStore((state) => state.isNavigating);
  const isNight = timeOfDay === 'night';

  const highlightedCode = selectedBuildingCode || (isNavigating ? targetRoom?.buildingCode ?? null : null);
  const highlightedBuilding = useMemo(
    () => CS1_BUILDINGS_LAYOUT.find((b) => b.code === highlightedCode) ?? null,
    [highlightedCode]
  );

  return (
    <group>
      {/* 2 Physical QR Stations on CS1 (Clickable to test switching origin) */}
      {CS1_QR_STATIONS.map((qr) => {
        const isHere = currentQr?.code === qr.code;
        return (
          <group
            key={qr.id}
            position={[qr.coordinates[0], qr.coordinates[1], qr.coordinates[2]]}
            onClick={(e) => {
              e.stopPropagation();
              setCurrentQr(qr);
              if (isNavigating && targetRoom && (targetRoom.campus ?? 'cs1') === 'cs1') {
                setRouteSteps(buildCs1OutdoorRoute(qr, targetRoom));
              }
            }}
          >
            <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.75, 1.15, 28]} />
              <meshBasicMaterial
                color={isHere ? '#2563eb' : '#10b981'}
                transparent
                opacity={isHere ? 0.65 : 0.45}
                side={THREE.DoubleSide}
              />
            </mesh>
            <mesh position={[0, 1.5, 0]} castShadow>
              <sphereGeometry args={[0.42, 16, 16]} />
              <meshStandardMaterial
                color={isHere ? '#2563eb' : '#10b981'}
                emissive={isHere ? '#1d4ed8' : '#059669'}
                emissiveIntensity={0.65}
              />
            </mesh>
            <mesh position={[0, 0.95, 0]} rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.38, 0.75, 16]} />
              <meshStandardMaterial color={isHere ? '#2563eb' : '#10b981'} />
            </mesh>
            <mesh position={[0, 1.5, 0.34]}>
              <sphereGeometry args={[0.14, 12, 12]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
            <Html position={[0, 2.5, 0]} center distanceFactor={32} zIndexRange={[100, 0]}>
              <div
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold shadow-lg border whitespace-nowrap cursor-pointer transition-transform hover:scale-105 ${
                  isHere
                    ? 'bg-blue-600 text-white border-blue-400'
                    : isNight
                      ? 'bg-slate-900/90 text-slate-100 border-slate-700/80'
                      : 'bg-white/95 text-slate-800 border-slate-200'
                }`}
              >
                <span className={isHere ? 'text-amber-300 font-extrabold' : 'text-emerald-600 font-extrabold'}>
                  {isHere ? '● BẠN Ở ĐÂY' : 'QR'}
                </span>
                <span>{qr.name}</span>
              </div>
            </Html>
          </group>
        );
      })}

      {/* Floating Target Building Beacon Pin (Viền phát sáng Spectral Arrow được render trực tiếp trên mesh 3D thật trong CADBuildingModel) */}
      {highlightedBuilding && (
        <group
          position={[
            highlightedBuilding.position[0],
            highlightedBuilding.heightOffset + 9,
            highlightedBuilding.position[2],
          ]}
        >
          <Html center distanceFactor={34} zIndexRange={[120, 0]}>
            <div className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-blue-600 text-white text-xs font-extrabold shadow-xl border-2 border-white whitespace-nowrap animate-bounce">
              <span>📍</span>
              <span>
                ĐÍCH ĐẾN: {highlightedBuilding.shortName.toUpperCase()}
                {targetRoom && targetRoom.buildingCode === highlightedBuilding.code
                  ? ` • ${targetRoom.code}`
                  : ''}
              </span>
            </div>
          </Html>
        </group>
      )}
    </group>
  );
}

// Stable default target tuple so React re-renders never reset OrbitControls.target
const DEFAULT_ORBIT_TARGET: [number, number, number] = [0, 3, 4];

// ============================================================================
// MAIN CAMPUS MAQUETTE SCENE (CƠ SỞ 1)
// ============================================================================
export function CampusMaquetteScene({ paused = false }: { paused?: boolean } = {}) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const materials = useMaquetteMaterials();
  const isTwinMode = useTwinStore((state) => state.isTwinMode);
  const selectedBuildingCode = useNavigationStore((state) => state.selectedBuildingCode);
  const isNavigating = useNavigationStore((state) => state.isNavigating);
  const isLiveActive = useLiveNavStore((state) => state.isLiveActive);
  const [hasUserInteracted, setHasUserInteracted] = useState(false);
  const [isMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768
  );
  const shadowMapSize = isMobileViewport ? 1024 : 1536;
  const timeOfDay = useEnvironmentStore((state) => state.resolvedTimeOfDay);
  const weather = useEnvironmentStore((state) => state.weather);
  const syncRealTime = useEnvironmentStore((state) => state.syncRealTime);
  const fetchLiveWeather = useEnvironmentStore((state) => state.fetchLiveWeather);

  // Tự động đồng bộ chế độ ánh sáng, thời tiết Sài Gòn & giao diện theo giờ thực tế
  useEffect(() => {
    syncRealTime();
    void fetchLiveWeather('cs1');
    const clockTimer = window.setInterval(syncRealTime, 30000);
    const weatherTimer = window.setInterval(() => void fetchLiveWeather('cs1'), 10 * 60 * 1000);
    return () => {
      window.clearInterval(clockTimer);
      window.clearInterval(weatherTimer);
    };
  }, [syncRealTime, fetchLiveWeather]);

  const shouldAutoOrbit =
    !isTwinMode && !hasUserInteracted && !selectedBuildingCode && !isNavigating && !isLiveActive;

  // Lighting presets for Day / Sunset / Night cinematic moods
  const sceneMood = useMemo(() => {
    if (isTwinMode) {
      return {
        bg: '#090D16',
        fogColor: '#090D16',
        fogRange: [45, 160] as [number, number],
        ambientColor: '#94a3b8',
        ambientIntensity: 0.6,
        hemiArgs: ['#38bdf8', '#090D16', 0.5] as [string, string, number],
        sunPos: [40, 55, 35] as [number, number, number],
        sunColor: '#e0f2fe',
        sunIntensity: 0.9,
        urbanGround: '#080e1a',
        campusGround: '#0b1120',
        plazaGround: '#131e32',
        envPreset: 'night' as const,
        envIntensity: 0.25,
      };
    }
    if (timeOfDay === 'sunset') {
      return {
        bg: '#fed7aa',
        fogColor: '#fde4c8',
        fogRange: [105, 250] as [number, number],
        ambientColor: '#ffedd5',
        ambientIntensity: 0.55,
        hemiArgs: ['#fdba74', '#6366f1', 0.65] as [string, string, number],
        sunPos: [-65, 28, -32] as [number, number, number],
        sunColor: '#fb923c',
        sunIntensity: 2.1,
        urbanGround: '#d6ccc2',
        campusGround: '#e7ddd3',
        plazaGround: '#f5ece4',
        envPreset: 'sunset' as const,
        envIntensity: 0.5,
      };
    }
    if (timeOfDay === 'night') {
      return {
        bg: '#0b1120',
        fogColor: '#131c31',
        fogRange: [95, 240] as [number, number],
        ambientColor: '#93c5fd',
        ambientIntensity: 0.42,
        hemiArgs: ['#60a5fa', '#0f172a', 0.48] as [string, string, number],
        sunPos: [45, 62, -35] as [number, number, number],
        sunColor: '#93c5fd',
        sunIntensity: 0.95,
        urbanGround: '#0f172a',
        campusGround: '#1e293b',
        plazaGround: '#273449',
        envPreset: 'night' as const,
        envIntensity: 0.35,
      };
    }
    return {
      bg: '#dbeafe',
      fogColor: '#e8f3ff',
      fogRange: [115, 265] as [number, number],
      ambientColor: '#f8fafc',
      ambientIntensity: 0.55,
      hemiArgs: ['#bae6fd', '#cbd5e1', 0.72] as [string, string, number],
      sunPos: [52, 66, 44] as [number, number, number],
      sunColor: '#fff7ed',
      sunIntensity: 1.75,
      urbanGround: '#d8e3ee',
      campusGround: '#e2ebf3',
      plazaGround: '#f4f7fb',
      envPreset: 'city' as const,
      envIntensity: 0.45,
    };
  }, [isTwinMode, timeOfDay]);

  // Ánh xạ 6 tòa nhà từ cs1Layout.ts
  const bldA = CS1_BUILDINGS_LAYOUT.find((b) => b.code === 'toa_a')!;
  const bldB = CS1_BUILDINGS_LAYOUT.find((b) => b.code === 'toa_b')!;
  const bldC = CS1_BUILDINGS_LAYOUT.find((b) => b.code === 'toa_c')!;
  const bldD = CS1_BUILDINGS_LAYOUT.find((b) => b.code === 'toa_d')!;
  const bldF = CS1_BUILDINGS_LAYOUT.find((b) => b.code === 'toa_f')!;
  const bldE = CS1_BUILDINGS_LAYOUT.find((b) => b.code === 'toa_e')!;

  return (
    <div className="w-full h-full relative select-none">
      <Canvas
        frameloop={paused ? 'demand' : 'always'}
        shadows={{ enabled: true, type: THREE.PCFSoftShadowMap }}
        dpr={isMobileViewport ? [1, 1.2] : [1, 1.5]}
        performance={{ min: 0.6 }}
        camera={{
          position: [28, 52, 92],
          fov: 36,
          near: 0.5,
          far: 340,
        }}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance',
          stencil: false,
          depth: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: timeOfDay === 'night' ? 1.05 : 1.0,
        }}
        className="w-full h-full"
      >
        {/* Adaptive resolution and event throttling for sustained 60 FPS */}
        <AdaptiveDpr pixelated />
        <AdaptiveEvents />

        {/* Bầu trời chuyển sắc & sương mù chân trời theo thời gian trong ngày */}
        <color attach="background" args={[sceneMood.bg]} />
        <fog attach="fog" args={[sceneMood.fogColor, sceneMood.fogRange[0], sceneMood.fogRange[1]]} />
        {!isTwinMode && <CampusAtmosphere timeOfDay={timeOfDay} isRaining={Boolean(weather?.isRaining)} />}

        {/* Phản xạ môi trường PBR 100% nội bộ (0 network HDR, 128px nhẹ VRAM cho mobile) */}
        <Environment resolution={128} frames={1}>
          <Lightformer
            form="ring"
            intensity={timeOfDay === 'night' ? 0.6 : 1.6}
            color={timeOfDay === 'sunset' ? '#fdba74' : timeOfDay === 'night' ? '#38bdf8' : '#e0f2fe'}
            position={[0, 45, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={60}
          />
          <Lightformer
            form="rect"
            intensity={timeOfDay === 'sunset' ? 2.4 : timeOfDay === 'night' ? 0.5 : 1.4}
            color={timeOfDay === 'sunset' ? '#fb923c' : '#fff7ed'}
            position={sceneMood.sunPos}
            scale={[24, 24, 1]}
            target={[0, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={0.7}
            color={timeOfDay === 'night' ? '#1e3a8a' : '#bae6fd'}
            position={[-40, 20, 40]}
            scale={[40, 18, 1]}
            target={[0, 0, 0]}
          />
        </Environment>

        {/* Hệ thống chiếu sáng Kiến trúc (Key Sunlight + Sky Hemisphere + Subtle Warm/Cool Fill) */}
        <ambientLight intensity={sceneMood.ambientIntensity} color={sceneMood.ambientColor} />
        <hemisphereLight args={sceneMood.hemiArgs} />
        <directionalLight
          position={sceneMood.sunPos}
          intensity={sceneMood.sunIntensity}
          color={sceneMood.sunColor}
          castShadow
          shadow-mapSize-width={shadowMapSize}
          shadow-mapSize-height={shadowMapSize}
          shadow-camera-far={185}
          shadow-camera-left={-62}
          shadow-camera-right={62}
          shadow-camera-top={62}
          shadow-camera-bottom={-62}
          shadow-bias={-0.0003}
          shadow-normalBias={0.03}
        />

        {/* Ánh sáng ấm ngược nhẹ cho mặt tiền tòa nhà khi Hoàng hôn / Đêm */}
        {(timeOfDay === 'night' || timeOfDay === 'sunset') && !isTwinMode && (
          <pointLight
            position={[0, 12, 16]}
            intensity={timeOfDay === 'night' ? 28 : 12}
            distance={60}
            decay={1.8}
            color="#fbbf24"
          />
        )}

        {/* Camera Rig (Standard Nav & Digital Twin NOC Fly-to) */}
        {!isTwinMode && <CameraRig controlsRef={controlsRef} />}
        {isTwinMode && <TwinCameraRig controlsRef={controlsRef} />}

        <OrbitControls
          ref={controlsRef}
          makeDefault
          enableDamping
          dampingFactor={0.08}
          autoRotate={shouldAutoOrbit}
          autoRotateSpeed={0.38}
          onStart={() => setHasUserInteracted(true)}
          maxPolarAngle={Math.PI / 2 - 0.08}
          minDistance={12}
          maxDistance={135}
          target={DEFAULT_ORBIT_TARGET}
        />

        {/* Nền đô thị mở rộng (hòa mượt vào đường chân trời nhờ fog) */}
        <mesh position={[0, -0.06, 0]} receiveShadow>
          <boxGeometry args={[380, 0.04, 380]} />
          <meshStandardMaterial color={sceneMood.urbanGround} roughness={0.95} />
        </mesh>

        {/* Nền khuôn viên tổng thể (Khối đế vững chắc 140m x 140m) */}
        <mesh position={[0, -0.02, 0]} receiveShadow>
          <boxGeometry args={[140, 0.04, 140]} />
          <meshStandardMaterial color={sceneMood.campusGround} roughness={0.9} />
        </mesh>

        {/* Sân nền chính của cơ sở 1 (Khối đế sân trường 68m x 64m, cao độ +0.02m) */}
        <mesh position={[0, 0.01, 3.0]} receiveShadow>
          <boxGeometry args={[68, 0.02, 64]} />
          <meshStandardMaterial color={sceneMood.plazaGround} roughness={0.82} />
        </mesh>

        {/* ================================================================ */}
        {/* CẢNH QUAN SÂN TRƯỜNG, CÂY XANH, ĐƯỜNG VÕ OANH & ĐÔ THỊ XUNG QUANH */}
        {/* ================================================================ */}
        <CampusUrbanEnvironment timeOfDay={timeOfDay} isTwinMode={isTwinMode} />

        {/* ================================================================ */}
        {/* 6 TÒA NHÀ KIẾN TRÚC CS1 (100% CẢ 6 TÒA LÀ MODEL 3D .GLB THỰC TẾ) */}
        {/* ================================================================ */}
        <BuildingA config={bldA} materials={materials} />
        <BuildingB config={bldB} materials={materials} />
        <BuildingC config={bldC} materials={materials} />
        <BuildingD config={bldD} materials={materials} />
        <BuildingF config={bldF} materials={materials} />
        <BuildingE config={bldE} materials={materials} />

        {/* 2 KHU VỰC BÃI XE PHỤ & NHÀ XE */}
        <ParkingZones materials={materials} timeOfDay={timeOfDay} isTwinMode={isTwinMode} />

        {/* CỔNG CHÍNH VÕ OANH, TƯỜNG RÀO & ĐƯỜNG NỘI BỘ */}
        <PerimeterAndGate materials={materials} />

        {/* ================================================================ */}
        {/* CÁC LỚP 3D DIGITAL TWIN NOC CHUYÊN BIỆT (CHỈ HIỂN THỊ KHI BẬT)     */}
        {/* ================================================================ */}
        {isTwinMode && (
          <>
            <AlertPillars />
            <BuildingHealthBadges />
            <ApNodesLayer />
            <FloorXRaySlice />
          </>
        )}

        {/* 2 Điểm QR Vật Lý (QR 1 & QR 2) + Tuyến Đường 3D Ngoài Trời + Live Beacon */}
        {!isTwinMode && <Cs1QrAndOutdoorRouteLayer timeOfDay={timeOfDay} />}
        {!isTwinMode && <UserLocationBeacon3D />}
      </Canvas>
    </div>
  );
}
