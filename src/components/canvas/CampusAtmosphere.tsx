'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CampusTimeOfDay } from './CampusUrbanEnvironment';

// ============================================================================
// Bầu trời 3D Gradient, Mây trôi & Sao đêm cho 3DMapUTH
// Hỗ trợ 3 chế độ ánh sáng: Sáng nắng (Day) / Hoàng hôn (Sunset) / Đêm (Night)
// 100% Procedural GLSL + Low-Poly Clouds (0 texture, mượt 60 FPS)
// ============================================================================

const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPosition;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uZenithColor;
  uniform vec3 uMidSkyColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform float uSunStrength;
  varying vec3 vWorldPosition;

  void main() {
    vec3 dir = normalize(vWorldPosition);
    float h = clamp(dir.y, 0.0, 1.0);

    vec3 sky = mix(uHorizonColor, uMidSkyColor, smoothstep(0.0, 0.28, h));
    sky = mix(sky, uZenithColor, smoothstep(0.22, 0.85, h));

    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    float sunHalo = (pow(sunDot, 10.0) * 0.38 + pow(sunDot, 84.0) * 0.65) * uSunStrength;
    sky += uSunColor * sunHalo;

    gl_FragColor = vec4(sky, 1.0);
  }
`;

interface CloudSpec {
  x: number;
  y: number;
  z: number;
  scale: number;
  speed: number;
  puffs: Array<[number, number, number, number]>;
}

const CLOUD_SPECS: CloudSpec[] = [
  { x: -68, y: 42, z: -62, scale: 1.35, speed: 0.9, puffs: [[0, 0, 0, 5.2], [4.5, -0.8, 0.5, 4.1], [-4.2, -1.0, -0.4, 3.8], [1.5, 1.8, -0.5, 3.6]] },
  { x: 18, y: 48, z: -82, scale: 1.5, speed: 0.7, puffs: [[0, 0, 0, 5.5], [5.0, -0.9, 0.6, 4.3], [-4.8, -0.7, 0.3, 4.0], [0.8, 2.0, 0.0, 3.8]] },
  { x: 78, y: 40, z: -52, scale: 1.25, speed: 1.05, puffs: [[0, 0, 0, 4.8], [4.1, -0.8, -0.4, 3.7], [-3.9, -0.9, 0.5, 3.5]] },
  { x: -88, y: 46, z: 8, scale: 1.3, speed: 0.8, puffs: [[0, 0, 0, 5.0], [4.4, -0.6, 0.8, 3.9], [-4.0, -1.0, -0.6, 3.6]] },
  { x: 92, y: 44, z: 20, scale: 1.2, speed: 0.95, puffs: [[0, 0, 0, 4.6], [4.0, -0.7, 0.4, 3.6], [-3.7, -0.9, -0.5, 3.3]] },
  { x: -45, y: 50, z: -102, scale: 1.6, speed: 0.6, puffs: [[0, 0, 0, 6.0], [5.5, -1.1, 0.4, 4.6], [-5.2, -1.0, -0.3, 4.4], [1.2, 2.1, 0.2, 4.1]] },
  { x: 52, y: 52, z: -98, scale: 1.45, speed: 0.75, puffs: [[0, 0, 0, 5.4], [4.8, -0.8, 0.5, 4.2], [-4.5, -0.9, 0.2, 3.9]] },
  { x: -64, y: 38, z: 72, scale: 1.15, speed: 1.0, puffs: [[0, 0, 0, 4.5], [3.8, -0.8, 0.4, 3.5], [-3.5, -0.7, -0.3, 3.2]] },
];

const SKY_PRESETS: Record<
  CampusTimeOfDay,
  {
    zenith: string;
    mid: string;
    horizon: string;
    sunDir: [number, number, number];
    sunColor: string;
    sunStrength: number;
    cloudColor: string;
    cloudEmissive: string;
    cloudOpacity: number;
  }
> = {
  day: {
    zenith: '#2563eb',
    mid: '#7dd3fc',
    horizon: '#eef6ff',
    sunDir: [55, 62, 42],
    sunColor: '#fffbeb',
    sunStrength: 1.0,
    cloudColor: '#ffffff',
    cloudEmissive: '#e0f2fe',
    cloudOpacity: 0.9,
  },
  sunset: {
    zenith: '#312e81',
    mid: '#f472b6',
    horizon: '#fed7aa',
    sunDir: [-75, 22, -45],
    sunColor: '#fb923c',
    sunStrength: 1.35,
    cloudColor: '#ffedd5',
    cloudEmissive: '#fb923c',
    cloudOpacity: 0.84,
  },
  night: {
    zenith: '#020617',
    mid: '#0f172a',
    horizon: '#1e293b',
    sunDir: [50, 68, -45],
    sunColor: '#bae6fd',
    sunStrength: 0.45,
    cloudColor: '#1e293b',
    cloudEmissive: '#334155',
    cloudOpacity: 0.35,
  },
};

interface CampusAtmosphereProps {
  timeOfDay?: CampusTimeOfDay;
  isRaining?: boolean;
}

// Procedural 3D Rain Streaks (1 draw call via LineSegments, zero allocation in useFrame)
const RAIN_COUNT = 340;
function LiveSaigonRain3D({ isNight }: { isNight: boolean }) {
  const linesRef = useRef<THREE.LineSegments | null>(null);

  const { geometry, speeds } = useMemo(() => {
    const positions = new Float32Array(RAIN_COUNT * 2 * 3);
    const vel = new Float32Array(RAIN_COUNT);
    let seed = 424242;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < RAIN_COUNT; i++) {
      const x = (rand() - 0.5) * 140;
      const y = rand() * 58 + 2;
      const z = (rand() - 0.5) * 140;
      const len = 1.9 + rand() * 1.4;
      vel[i] = 36 + rand() * 16;

      const idx = i * 6;
      positions[idx] = x;
      positions[idx + 1] = y;
      positions[idx + 2] = z;
      positions[idx + 3] = x - 0.25;
      positions[idx + 4] = y - len;
      positions[idx + 5] = z - 0.12;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return { geometry: geo, speeds: vel };
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame((_, delta) => {
    const mesh = linesRef.current;
    if (!mesh) return;
    const dt = Math.min(delta, 0.05);
    const posAttr = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;

    for (let i = 0; i < RAIN_COUNT; i++) {
      const idx = i * 6;
      const dy = speeds[i] * dt;
      arr[idx + 1] -= dy;
      arr[idx + 4] -= dy;
      if (arr[idx + 1] < 0.2) {
        const dropLen = arr[idx + 1] - arr[idx + 4];
        arr[idx + 1] = 58 + (i % 7) * 1.5;
        arr[idx + 4] = arr[idx + 1] - Math.max(1.8, Math.abs(dropLen));
      }
    }
    posAttr.needsUpdate = true;
  });

  return (
    <lineSegments ref={linesRef} geometry={geometry} frustumCulled={false}>
      <lineBasicMaterial
        color={isNight ? '#7dd3fc' : '#bae6fd'}
        transparent
        opacity={isNight ? 0.48 : 0.42}
        depthWrite={false}
      />
    </lineSegments>
  );
}

export function CampusAtmosphere({ timeOfDay = 'day', isRaining = false }: CampusAtmosphereProps) {
  const cloudsGroupRef = useRef<THREE.Group | null>(null);

  const skyMaterial = useMemo(() => {
    const p = SKY_PRESETS[timeOfDay];
    return new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX_SHADER,
      fragmentShader: SKY_FRAGMENT_SHADER,
      uniforms: {
        uZenithColor: { value: new THREE.Color(p.zenith) },
        uMidSkyColor: { value: new THREE.Color(p.mid) },
        uHorizonColor: { value: new THREE.Color(p.horizon) },
        uSunDir: { value: new THREE.Vector3(...p.sunDir) },
        uSunColor: { value: new THREE.Color(p.sunColor) },
        uSunStrength: { value: p.sunStrength },
      },
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
  }, [timeOfDay]);

  const cloudMaterial = useMemo(() => {
    const p = SKY_PRESETS[timeOfDay];
    return new THREE.MeshStandardMaterial({
      color: p.cloudColor,
      emissive: p.cloudEmissive,
      emissiveIntensity: 0.35,
      roughness: 0.92,
      metalness: 0,
      transparent: true,
      opacity: p.cloudOpacity,
      fog: false,
    });
  }, [timeOfDay]);

  // Procedural starfield for Night mode
  const starGeometry = useMemo(() => {
    const count = 240;
    const positions = new Float32Array(count * 3);
    let seed = 918273;
    const nextRand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < count; i++) {
      const theta = nextRand() * Math.PI * 2;
      const phi = nextRand() * Math.PI * 0.42;
      const r = 225;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi) + 12;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      skyMaterial.dispose();
      cloudMaterial.dispose();
    };
  }, [skyMaterial, cloudMaterial]);

  useEffect(() => {
    return () => {
      starGeometry.dispose();
    };
  }, [starGeometry]);

  useFrame((_, delta) => {
    const group = cloudsGroupRef.current;
    if (!group) return;
    const clampedDelta = Math.min(delta, 0.05);

    group.children.forEach((child, idx) => {
      const spec = CLOUD_SPECS[idx];
      if (!spec) return;
      child.position.x += spec.speed * clampedDelta;
      if (child.position.x > 135) {
        child.position.x = -135;
      }
    });
  });

  return (
    <group>
      {/* Vòm bầu trời chuyển sắc theo thời gian trong ngày */}
      <mesh material={skyMaterial} renderOrder={-10}>
        <sphereGeometry args={[260, 24, 16]} />
      </mesh>

      {/* Bầu trời sao nhẹ khi bật chế độ Đêm */}
      {timeOfDay === 'night' && (
        <points geometry={starGeometry} renderOrder={-9}>
          <pointsMaterial color="#e0f2fe" size={1.6} sizeAttenuation transparent opacity={0.85} fog={false} />
        </points>
      )}

      {/* Hiệu ứng mưa Sài Gòn 3D thực tế khi Open-Meteo báo có mưa */}
      {isRaining && <LiveSaigonRain3D isNight={timeOfDay === 'night'} />}

      {/* Lớp mây trắng 3D bồng bềnh trôi chậm trên cao */}
      <group ref={cloudsGroupRef}>
        {CLOUD_SPECS.map((cloud, idx) => (
          <group
            key={`cloud-${idx}`}
            position={[cloud.x, cloud.y, cloud.z]}
            scale={[cloud.scale, cloud.scale * 0.62, cloud.scale * 0.8]}
          >
            {cloud.puffs.map(([px, py, pz, r], pIdx) => (
              <mesh
                key={`puff-${idx}-${pIdx}`}
                position={[px, py, pz]}
                material={cloudMaterial}
              >
                <sphereGeometry args={[r, 10, 8]} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    </group>
  );
}
