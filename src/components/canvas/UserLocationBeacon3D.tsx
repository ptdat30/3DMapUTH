'use client';

// ============================================================================
// GOOGLE MAPS-STYLE 3D GROUND RIBBON ROUTE + NAVIGATION PUCK BEACON
// Replaces bulky 3D tubes with a crisp, flat ground-hugging navigation ribbon:
// 1. Dark Google Blue (#174EA6) outer casing + vibrant Google Blue (#4285F4) core ribbon.
// 2. Smoothly animated white directional chevron arrows flowing toward the destination.
// 3. Subtle muted slate-grey ribbon for the already-walked segment behind the user.
// 4. Flat Google Maps navigation arrow puck (white circle + crisp blue pointer +
//    real-scale translucent accuracy halo + heading vision cone) & red destination pin.
// ============================================================================

import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { useLiveNavStore } from '@/store/useLiveNavStore';
import { DEFAULT_METERS_PER_3D_UNIT } from '@/lib/geo/cs1Calibration';

const DEG_TO_RAD = Math.PI / 180;
const CHEVRON_SPACING_UNITS = 3.2;
const MAX_CHEVRONS = 42;

// Silky smooth radial pulse glow shader (replaces chunky ringGeometry donuts)
const DEST_PULSE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const DEST_PULSE_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  varying vec2 vUv;

  void main() {
    float dist = length(vUv - vec2(0.5)) * 2.0; // 0 at center, 1 at edge
    if (dist > 1.0) discard;

    // Soft ambient radial core glow
    float coreGlow = smoothstep(0.65, 0.0, dist) * 0.28;

    // Two thin, smooth expanding pulse waves (hairline crisp, never fat donuts)
    float p1 = fract(uTime * 0.55);
    float p2 = fract(uTime * 0.55 + 0.5);
    float r1 = mix(0.18, 0.96, p1);
    float r2 = mix(0.18, 0.96, p2);

    float w1 = exp(-pow((dist - r1) * 26.0, 2.0)) * (1.0 - p1) * 0.72;
    float w2 = exp(-pow((dist - r2) * 26.0, 2.0)) * (1.0 - p2) * 0.72;

    float alpha = clamp(coreGlow + w1 + w2, 0.0, 0.85) * smoothstep(1.0, 0.85, dist);
    gl_FragColor = vec4(uColor, alpha);
  }
`;

/**
 * Sample a smooth horizontal polyline from 3D waypoints, keeping corner turns crisp
 * like Google Maps (low tension Catmull-Rom with round fillet near bends).
 */
function buildSmoothHorizontalPoints(
  points: [number, number, number][],
  y: number
): THREE.Vector3[] {
  if (points.length < 2) return [];

  const deduped: THREE.Vector3[] = [];
  for (const [x, , z] of points) {
    const v = new THREE.Vector3(x, y, z);
    const last = deduped[deduped.length - 1];
    if (!last || last.distanceTo(v) > 0.15) {
      deduped.push(v);
    }
  }
  if (deduped.length < 2) return [];

  // Create corner-rounded polyline: straight segments stay razor-straight, corners round cleanly
  const rounded: THREE.Vector3[] = [deduped[0].clone()];
  for (let i = 1; i < deduped.length - 1; i++) {
    const prev = deduped[i - 1];
    const curr = deduped[i];
    const next = deduped[i + 1];

    const vIn = new THREE.Vector3().subVectors(curr, prev);
    const vOut = new THREE.Vector3().subVectors(next, curr);
    const lenIn = vIn.length();
    const lenOut = vOut.length();
    if (lenIn < 0.05 || lenOut < 0.05) continue;

    const fillet = Math.min(1.4, lenIn * 0.32, lenOut * 0.32);
    const pBefore = curr.clone().addScaledVector(vIn.normalize(), -fillet);
    const pAfter = curr.clone().addScaledVector(vOut.normalize(), fillet);

    // Quadratic Bezier corner arc (5 smooth subdivisions)
    const steps = 5;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const omt = 1 - t;
      const px = omt * omt * pBefore.x + 2 * omt * t * curr.x + t * t * pAfter.x;
      const pz = omt * omt * pBefore.z + 2 * omt * t * curr.z + t * t * pAfter.z;
      rounded.push(new THREE.Vector3(px, y, pz));
    }
  }
  rounded.push(deduped[deduped.length - 1].clone());
  return rounded;
}

/**
 * Build a flat horizontal strip BufferGeometry of given width hugging the ground at Y.
 */
function createFlatRibbonGeometry(
  pts: THREE.Vector3[],
  width: number,
  y: number
): THREE.BufferGeometry | null {
  if (pts.length < 2) return null;

  const halfW = width * 0.5;
  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < pts.length; i++) {
    const curr = pts[i];
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];

    const tx = next.x - prev.x;
    const tz = next.z - prev.z;
    const len = Math.hypot(tx, tz);

    // Perpendicular right vector on XZ plane
    const rx = len > 1e-5 ? -tz / len : 1;
    const rz = len > 1e-5 ? tx / len : 0;

    positions.push(curr.x - rx * halfW, y, curr.z - rz * halfW);
    positions.push(curr.x + rx * halfW, y, curr.z + rz * halfW);

    if (i < pts.length - 1) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      // Upward-facing winding (+Y normal)
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Create flat white chevron arrow shape (pointing along -Z when laid flat on XZ).
 */
function createChevronGeometry(): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  // In XY plane before rotating -PI/2 around X (so +Y becomes -Z forward)
  shape.moveTo(0, 0.34);
  shape.lineTo(0.32, -0.06);
  shape.lineTo(0.2, -0.2);
  shape.lineTo(0, 0.06);
  shape.lineTo(-0.2, -0.2);
  shape.lineTo(-0.32, -0.06);
  shape.closePath();
  const geom = new THREE.ShapeGeometry(shape);
  geom.rotateX(-Math.PI / 2);
  return geom;
}

/**
 * Create flat Google Maps navigation arrow icon (pointing along -Z when laid flat on XZ).
 */
function createNavArrowGeometry(): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.62);
  shape.lineTo(0.46, -0.44);
  shape.lineTo(0, -0.22);
  shape.lineTo(-0.46, -0.44);
  shape.closePath();
  const geom = new THREE.ShapeGeometry(shape);
  geom.rotateX(-Math.PI / 2);
  return geom;
}

/**
 * Sample point + tangent heading at distance `dist` along polyline.
 */
function samplePolylineAtDistance(
  pts: THREE.Vector3[],
  cumLengths: number[],
  dist: number
): { x: number; z: number; angleY: number } | null {
  if (pts.length < 2) return null;
  const total = cumLengths[cumLengths.length - 1];
  if (dist < 0 || dist > total) return null;

  for (let i = 0; i < cumLengths.length - 1; i++) {
    const startD = cumLengths[i];
    const endD = cumLengths[i + 1];
    if (dist <= endD || i === cumLengths.length - 2) {
      const segLen = Math.max(1e-5, endD - startD);
      const t = Math.max(0, Math.min(1, (dist - startD) / segLen));
      const a = pts[i];
      const b = pts[i + 1];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      // Mesh forward is -Z => rotation.y = atan2(-dx, -dz)
      const angleY = Math.atan2(-dx, -dz);
      return {
        x: a.x + dx * t,
        z: a.z + dz * t,
        angleY,
      };
    }
  }
  return null;
}

export function UserLocationBeacon3D() {
  const isLiveActive = useLiveNavStore((s) => s.isLiveActive);
  const phase = useLiveNavStore((s) => s.phase);
  const userWorldX = useLiveNavStore((s) => s.userWorldX);
  const userWorldZ = useLiveNavStore((s) => s.userWorldZ);
  const userHeadingDeg = useLiveNavStore((s) => s.userHeadingDeg);
  const accuracyMeters = useLiveNavStore((s) => s.accuracyMeters);
  const signalQuality = useLiveNavStore((s) => s.signalQuality);
  const remainingPoints3D = useLiveNavStore((s) => s.remainingPoints3D);

  const beaconGroupRef = useRef<THREE.Group>(null);
  const headingGroupRef = useRef<THREE.Group>(null);
  const pulseRingRef = useRef<THREE.Mesh>(null);
  const destPulseMatRef = useRef<THREE.ShaderMaterial>(null);
  const chevronMeshRef = useRef<THREE.InstancedMesh>(null);

  const destPulseUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColor: { value: new THREE.Color('#3b82f6') },
    }),
    []
  );

  const smoothPosRef = useRef(new THREE.Vector3(userWorldX, 0.24, userWorldZ));
  const smoothHeadingRadRef = useRef(0);
  const dummyObjRef = useRef(new THREE.Object3D());

  // Build flat Google Maps route ribbons (casing + core fill + rounded endpoint caps)
  const remainingRibbon = useMemo(() => {
    const pts = buildSmoothHorizontalPoints(remainingPoints3D, 0.22);
    if (pts.length < 2) {
      return {
        pts: [] as THREE.Vector3[],
        cumLengths: [] as number[],
        totalLen: 0,
        casingGeom: null as THREE.BufferGeometry | null,
        coreGeom: null as THREE.BufferGeometry | null,
        endPoint: null as THREE.Vector3 | null,
      };
    }

    const cumLengths: number[] = [0];
    for (let i = 1; i < pts.length; i++) {
      cumLengths.push(cumLengths[i - 1] + pts[i].distanceTo(pts[i - 1]));
    }

    return {
      pts,
      cumLengths,
      totalLen: cumLengths[cumLengths.length - 1],
      casingGeom: createFlatRibbonGeometry(pts, 1.48, 0.2),
      coreGeom: createFlatRibbonGeometry(pts, 1.06, 0.22),
      endPoint: pts[pts.length - 1],
    };
  }, [remainingPoints3D]);

  const chevronGeom = useMemo(() => createChevronGeometry(), []);
  const navArrowGeom = useMemo(() => createNavArrowGeometry(), []);

  // Dispose procedural geometries cleanly on updates/unmount
  useEffect(() => {
    return () => {
      remainingRibbon.casingGeom?.dispose();
      remainingRibbon.coreGeom?.dispose();
    };
  }, [remainingRibbon]);

  useEffect(() => {
    return () => {
      chevronGeom.dispose();
      navArrowGeom.dispose();
    };
  }, [chevronGeom, navArrowGeom]);

  // Real-scale GPS accuracy radius
  const accuracyRadiusUnits = useMemo(() => {
    const raw = accuracyMeters / DEFAULT_METERS_PER_3D_UNIT;
    return Math.max(1.5, Math.min(10, raw));
  }, [accuracyMeters]);

  const accuracyColor =
    signalQuality === 'WEAK'
      ? '#f59e0b'
      : signalQuality === 'FAIR'
        ? '#38bdf8'
        : '#4285f4';

  useFrame(({ clock }, delta) => {
    if (!isLiveActive || !beaconGroupRef.current) return;

    const factor = 1 - Math.exp(-Math.min(delta, 0.1) * 10);
    const jumpDist = Math.hypot(
      smoothPosRef.current.x - userWorldX,
      smoothPosRef.current.z - userWorldZ
    );
    if (jumpDist > 15) {
      smoothPosRef.current.set(userWorldX, 0.28, userWorldZ);
    } else {
      smoothPosRef.current.x = THREE.MathUtils.lerp(smoothPosRef.current.x, userWorldX, factor);
      smoothPosRef.current.z = THREE.MathUtils.lerp(smoothPosRef.current.z, userWorldZ, factor);
    }
    beaconGroupRef.current.position.set(
      smoothPosRef.current.x,
      0.28,
      smoothPosRef.current.z
    );

    // Three.js Y rotation: 0 deg North (-Z), 90 deg East (+X) => rotation.y = -headingRad
    if (headingGroupRef.current) {
      const targetRad = -userHeadingDeg * DEG_TO_RAD;
      const diff = Math.atan2(
        Math.sin(targetRad - smoothHeadingRadRef.current),
        Math.cos(targetRad - smoothHeadingRadRef.current)
      );
      smoothHeadingRadRef.current += diff * factor;
      headingGroupRef.current.rotation.y = smoothHeadingRadRef.current;
    }

    // Subtle Google Maps breathing pulse ring on user puck
    if (pulseRingRef.current) {
      const t = (clock.getElapsedTime() * 0.75) % 1;
      const scale = 1 + t * 1.25;
      pulseRingRef.current.scale.set(scale, scale, 1);
      const mat = pulseRingRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - t) * 0.42;
    }

    // Drive smooth GLSL radial wave at destination entrance
    if (destPulseMatRef.current) {
      destPulseMatRef.current.uniforms.uTime.value = clock.getElapsedTime();
    }

    // Animate flat white chevron arrows flowing smoothly along the Google Blue ribbon
    if (chevronMeshRef.current) {
      const mesh = chevronMeshRef.current;
      const dummy = dummyObjRef.current;
      let count = 0;

      if (remainingRibbon.totalLen > 1.2) {
        const scrollOffset = (clock.getElapsedTime() * 2.1) % CHEVRON_SPACING_UNITS;
        for (
          let d = scrollOffset + 1.4;
          d < remainingRibbon.totalLen - 0.9 && count < MAX_CHEVRONS;
          d += CHEVRON_SPACING_UNITS
        ) {
          const sample = samplePolylineAtDistance(
            remainingRibbon.pts,
            remainingRibbon.cumLengths,
            d
          );
          if (!sample) continue;
          dummy.position.set(sample.x, 0.245, sample.z);
          dummy.rotation.set(0, sample.angleY, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          mesh.setMatrixAt(count, dummy.matrix);
          count++;
        }
      }

      // Always hide unused instances cleanly (prevents stale chevrons near arrival)
      dummy.scale.set(0, 0, 0);
      dummy.updateMatrix();
      for (let i = count; i < MAX_CHEVRONS; i++) {
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  });

  if (!isLiveActive || phase === 'IDLE') {
    return null;
  }

  return (
    <group name="google-maps-live-navigation-3d">
      {/* 1. Active Google Maps Flat Ground Ribbon (#174EA6 border + #4285F4 fill with true rounded caps) */}
      {remainingRibbon.casingGeom && remainingRibbon.coreGeom && (
        <group>
          {/* Dark Blue Outer Casing */}
          <mesh geometry={remainingRibbon.casingGeom} renderOrder={4}>
            <meshBasicMaterial color="#174ea6" side={THREE.DoubleSide} depthWrite={false} />
          </mesh>

          {/* Rounded Dark Blue Casing End Caps */}
          {remainingRibbon.pts.length >= 2 && (
            <>
              <mesh
                position={[remainingRibbon.pts[0].x, 0.2, remainingRibbon.pts[0].z]}
                rotation={[-Math.PI / 2, 0, 0]}
                renderOrder={4}
              >
                <circleGeometry args={[0.74, 28]} />
                <meshBasicMaterial color="#174ea6" depthWrite={false} />
              </mesh>
              <mesh
                position={[remainingRibbon.endPoint!.x, 0.2, remainingRibbon.endPoint!.z]}
                rotation={[-Math.PI / 2, 0, 0]}
                renderOrder={4}
              >
                <circleGeometry args={[0.74, 28]} />
                <meshBasicMaterial color="#174ea6" depthWrite={false} />
              </mesh>
            </>
          )}

          {/* Vibrant Google Blue Core Strip */}
          <mesh geometry={remainingRibbon.coreGeom} renderOrder={5}>
            <meshBasicMaterial color="#4285f4" side={THREE.DoubleSide} depthWrite={false} />
          </mesh>

          {/* Rounded Google Blue Core End Caps (eliminates any slanted ribbon cut!) */}
          {remainingRibbon.pts.length >= 2 && (
            <>
              <mesh
                position={[remainingRibbon.pts[0].x, 0.22, remainingRibbon.pts[0].z]}
                rotation={[-Math.PI / 2, 0, 0]}
                renderOrder={5}
              >
                <circleGeometry args={[0.53, 28]} />
                <meshBasicMaterial color="#4285f4" depthWrite={false} />
              </mesh>
              <mesh
                position={[remainingRibbon.endPoint!.x, 0.22, remainingRibbon.endPoint!.z]}
                rotation={[-Math.PI / 2, 0, 0]}
                renderOrder={5}
              >
                <circleGeometry args={[0.53, 28]} />
                <meshBasicMaterial color="#4285f4" depthWrite={false} />
              </mesh>
            </>
          )}

          {/* Smooth Flowing White Chevron Arrows */}
          <instancedMesh
            ref={chevronMeshRef}
            args={[chevronGeom, undefined, MAX_CHEVRONS]}
            renderOrder={6}
            frustumCulled={false}
          >
            <meshBasicMaterial
              color="#ffffff"
              transparent
              opacity={0.92}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </instancedMesh>
        </group>
      )}

      {/* 3. Ultra-Clean Destination Marker: Silky GLSL Pulse Glow + Crisp Anchor Dot + Anchored 2D Pin */}
      {remainingRibbon.endPoint && (
        <group
          position={[
            remainingRibbon.endPoint.x,
            0.24,
            remainingRibbon.endPoint.z,
          ]}
        >
          {/* Silky Smooth Hairline Pulse Shader on Ground */}
          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, -0.045, 0]}
            renderOrder={3}
          >
            <planeGeometry args={[5.4, 5.4]} />
            <shaderMaterial
              ref={destPulseMatRef}
              vertexShader={DEST_PULSE_VERTEX}
              fragmentShader={DEST_PULSE_FRAGMENT}
              uniforms={destPulseUniforms}
              transparent
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>

          {/* Crisp Small White-Rimmed Endpoint Dot sitting cleanly ON TOP of rounded ribbon end */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} renderOrder={7}>
            <circleGeometry args={[0.56, 28]} />
            <meshBasicMaterial color="#ffffff" depthWrite={false} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.022, 0]} renderOrder={8}>
            <circleGeometry args={[0.32, 28]} />
            <meshBasicMaterial color="#ea4335" depthWrite={false} />
          </mesh>

          {/* Crisp 2D Google Maps SVG Pin whose bottom tip touches the exact endpoint center */}
          <Html
            position={[0, 0.08, 0]}
            zIndexRange={[110, 0]}
            style={{
              pointerEvents: 'none',
              transform: 'translate(-50%, -100%)',
            }}
          >
            <div className="flex flex-col items-center select-none pointer-events-none pb-0.5">
              <div className="px-2 py-0.5 mb-1 rounded-full bg-slate-900/90 backdrop-blur-md text-white text-[10px] font-bold tracking-wide shadow-md border border-white/25 whitespace-nowrap">
                Cổng vào
              </div>
              <svg
                width="28"
                height="36"
                viewBox="0 0 36 46"
                fill="none"
                className="drop-shadow-[0_3px_6px_rgba(15,23,42,0.45)]"
                aria-hidden="true"
              >
                <path
                  d="M18 2C9.716 2 3 8.716 3 17C3 28.25 18 43 18 43C18 43 33 28.25 33 17C33 8.716 26.284 2 18 2Z"
                  fill="#EA4335"
                  stroke="#FFFFFF"
                  strokeWidth="2.5"
                />
                <circle cx="18" cy="17" r="5.5" fill="#FFFFFF" />
              </svg>
            </div>
          </Html>
        </group>
      )}

      {/* 4. Flat Google Maps Navigation Arrow Puck (No Bulky Sphere!) */}
      <group ref={beaconGroupRef} position={[userWorldX, 0.28, userWorldZ]}>
        {/* Real-scale Translucent GPS Accuracy Halo */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.06, 0]} renderOrder={4}>
          <circleGeometry args={[accuracyRadiusUnits, 40]} />
          <meshBasicMaterial
            color={accuracyColor}
            transparent
            opacity={0.14}
            depthWrite={false}
          />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.055, 0]} renderOrder={5}>
          <ringGeometry args={[accuracyRadiusUnits - 0.08, accuracyRadiusUnits, 40]} />
          <meshBasicMaterial
            color={accuracyColor}
            transparent
            opacity={0.42}
            depthWrite={false}
          />
        </mesh>

        {/* Subtle Pulse Ring */}
        <mesh ref={pulseRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, 0]} renderOrder={6}>
          <ringGeometry args={[0.95, 1.25, 32]} />
          <meshBasicMaterial
            color="#4285f4"
            transparent
            opacity={0.4}
            depthWrite={false}
          />
        </mesh>

        {/* Soft Drop Shadow beneath Puck */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} renderOrder={6}>
          <circleGeometry args={[1.18, 32]} />
          <meshBasicMaterial color="#0f172a" transparent opacity={0.2} depthWrite={false} />
        </mesh>

        {/* Rotating Heading Cone + Google Maps Navigation Pointer */}
        <group ref={headingGroupRef}>
          {/* Translucent Vision Beam */}
          <mesh
            rotation={[-Math.PI / 2, 0, Math.PI / 2 - Math.PI / 6]}
            position={[0, -0.02, 0]}
            renderOrder={6}
          >
            <circleGeometry args={[4.6, 24, 0, Math.PI / 3]} />
            <meshBasicMaterial
              color="#4285f4"
              transparent
              opacity={0.22}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>

          {/* Crisp White Circular Base Puck */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} renderOrder={7}>
            <circleGeometry args={[1.02, 32]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>

          {/* Crisp Google Maps Blue Navigation Arrow */}
          <mesh geometry={navArrowGeom} position={[0, 0.03, 0]} renderOrder={8}>
            <meshBasicMaterial color="#1a73e8" side={THREE.DoubleSide} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
