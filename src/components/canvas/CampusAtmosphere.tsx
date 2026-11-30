'use client';

import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// ============================================================================
// Bầu trời 3D Gradient, Mây trôi nhẹ & Cây xanh khuôn viên cho 3DMapUTH
// Tối ưu 60 FPS trên mobile: 100% Procedural GLSL + Low-Poly Geometry (0 texture)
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
  varying vec3 vWorldPosition;

  void main() {
    vec3 dir = normalize(vWorldPosition);
    float h = clamp(dir.y, 0.0, 1.0);

    // Chuyển màu bầu trời mượt từ chân trời sáng -> xanh da trời -> xanh sâu trên đỉnh
    vec3 sky = mix(uHorizonColor, uMidSkyColor, smoothstep(0.0, 0.28, h));
    sky = mix(sky, uZenithColor, smoothstep(0.22, 0.85, h));

    // Quầng nắng dịu nhẹ phía Đông Nam
    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    float sunHalo = pow(sunDot, 12.0) * 0.35 + pow(sunDot, 96.0) * 0.55;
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
  { x: -68, y: 40, z: -58, scale: 1.35, speed: 0.9, puffs: [[0, 0, 0, 5.2], [4.5, -0.8, 0.5, 4.1], [-4.2, -1.0, -0.4, 3.8], [1.5, 1.8, -0.5, 3.6]] },
  { x: 18, y: 46, z: -78, scale: 1.5, speed: 0.7, puffs: [[0, 0, 0, 5.5], [5.0, -0.9, 0.6, 4.3], [-4.8, -0.7, 0.3, 4.0], [0.8, 2.0, 0.0, 3.8]] },
  { x: 78, y: 38, z: -48, scale: 1.25, speed: 1.05, puffs: [[0, 0, 0, 4.8], [4.1, -0.8, -0.4, 3.7], [-3.9, -0.9, 0.5, 3.5]] },
  { x: -85, y: 44, z: 10, scale: 1.3, speed: 0.8, puffs: [[0, 0, 0, 5.0], [4.4, -0.6, 0.8, 3.9], [-4.0, -1.0, -0.6, 3.6]] },
  { x: 88, y: 42, z: 22, scale: 1.2, speed: 0.95, puffs: [[0, 0, 0, 4.6], [4.0, -0.7, 0.4, 3.6], [-3.7, -0.9, -0.5, 3.3]] },
  { x: -45, y: 48, z: -98, scale: 1.6, speed: 0.6, puffs: [[0, 0, 0, 6.0], [5.5, -1.1, 0.4, 4.6], [-5.2, -1.0, -0.3, 4.4], [1.2, 2.1, 0.2, 4.1]] },
  { x: 52, y: 50, z: -95, scale: 1.45, speed: 0.75, puffs: [[0, 0, 0, 5.4], [4.8, -0.8, 0.5, 4.2], [-4.5, -0.9, 0.2, 3.9]] },
  { x: -62, y: 36, z: 68, scale: 1.15, speed: 1.0, puffs: [[0, 0, 0, 4.5], [3.8, -0.8, 0.4, 3.5], [-3.5, -0.7, -0.3, 3.2]] },
];

// Vị trí cây xanh kiến trúc dọc vỉa hè mặt tiền Võ Oanh & rìa ngoài khuôn viên CS1
const TREE_POSITIONS: Array<[number, number, number]> = [
  // Hàng cây mặt tiền Võ Oanh (trước tường rào Tòa A)
  [-30, 0, 31],
  [-22, 0, 31],
  [-14, 0, 31],
  [14, 0, 31],
  [22, 0, 31],
  [30, 0, 31],
  // Rìa Tây (ngoài Tòa B & Tòa F)
  [-36, 0, 18],
  [-36, 0, 4],
  [-36, 0, -10],
  [-34, 0, -24],
  // Rìa Đông (ngoài Tòa E & Tòa C)
  [37, 0, 20],
  [37, 0, 6],
  [36, 0, -8],
  [32, 0, -20],
  // Rìa Bắc (phía sau Tòa D & Tòa F)
  [-18, 0, -30],
  [-6, 0, -32],
  [8, 0, -30],
  [20, 0, -26],
];

export function CampusAtmosphere() {
  const cloudsGroupRef = useRef<THREE.Group | null>(null);

  const skyMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX_SHADER,
      fragmentShader: SKY_FRAGMENT_SHADER,
      uniforms: {
        uZenithColor: { value: new THREE.Color('#3b82f6') },
        uMidSkyColor: { value: new THREE.Color('#93c5fd') },
        uHorizonColor: { value: new THREE.Color('#e0f2fe') },
        uSunDir: { value: new THREE.Vector3(45, 58, 40) },
        uSunColor: { value: new THREE.Color('#fff7ed') },
      },
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
  }, []);

  const cloudMaterial = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#e0f2fe',
      emissiveIntensity: 0.35,
      roughness: 0.92,
      metalness: 0,
      transparent: true,
      opacity: 0.92,
      fog: false,
    });
  }, []);

  const trunkMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#785a46', roughness: 0.9 }),
    []
  );
  const foliageLightMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#34d399', roughness: 0.82 }),
    []
  );
  const foliageDarkMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.85 }),
    []
  );

  // Mây trôi nhẹ nhàng qua bầu trời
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
      {/* Vòm bầu trời xanh nắng Sài Gòn */}
      <mesh material={skyMaterial} renderOrder={-10}>
        <sphereGeometry args={[260, 24, 16]} />
      </mesh>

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

      {/* Hàng cây xanh kiến trúc viền ngoài khuôn viên CS1 */}
      <group>
        {TREE_POSITIONS.map(([tx, ty, tz], idx) => {
          const isTall = idx % 2 === 0;
          const canopyMat = isTall ? foliageDarkMaterial : foliageLightMaterial;
          return (
            <group key={`tree-${idx}`} position={[tx, ty, tz]}>
              <mesh position={[0, 1.0, 0]} material={trunkMaterial} castShadow>
                <cylinderGeometry args={[0.18, 0.26, 2.0, 6]} />
              </mesh>
              <mesh position={[0, isTall ? 2.8 : 2.5, 0]} material={canopyMat} castShadow>
                <dodecahedronGeometry args={[isTall ? 1.55 : 1.3, 1]} />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}
