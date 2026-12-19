'use client';

import React, { Suspense, useEffect, useMemo, useRef, Component, ErrorInfo, ReactNode } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { useNavigationStore } from '@/store/useNavigationStore';
import { useEnvironmentStore } from '@/store/useEnvironmentStore';

interface CADBuildingModelProps {
  modelUrl: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number];
  buildingCode?: string;
  buildingName?: string;
  fallback?: ReactNode;
  heightOffset?: number;
  onClick?: () => void;
}

// Error Boundary to safely catch missing .glb models and render fallback
interface ErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class ModelErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.warn('CAD Model failed to load, switching to procedural fallback:', error.message, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? null;
    }
    return this.props.children;
  }
}

// Track tuned scenes without duplicating mesh hierarchies in memory
const tunedSceneSet = new WeakSet<THREE.Group>();

// ============================================================================
// MINECRAFT SPECTRAL ARROW GLOWING OUTLINE SHADER (Screen-Space Inverted Hull)
// Viền phát sáng bám sát từng đường nét 3D thật của tòa nhà + X-Ray xuyên tường
// ============================================================================
const SPECTRAL_OUTLINE_VERTEX = /* glsl */ `
  uniform float uThickness;
  uniform vec2 uResolution;

  void main() {
    vec4 clipPos = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    vec3 viewNormal = normalize(normalMatrix * normal);
    vec2 clipNormal = (projectionMatrix * vec4(viewNormal, 0.0)).xy;
    float len = length(clipNormal);
    vec2 dir = len > 0.0001 ? (clipNormal / len) : vec2(0.0, 1.0);

    // Đẩy viền theo độ dày pixel cố định trên màn hình (giống hiệu ứng Glowing Minecraft)
    clipPos.xy += dir * (uThickness / uResolution) * 2.0 * clipPos.w;
    clipPos.z += 0.0004 * clipPos.w;
    gl_Position = clipPos;
  }
`;

const SPECTRAL_OUTLINE_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;

  void main() {
    float pulse = 0.5 + 0.5 * sin(uTime * 4.5);
    vec3 glowColor = mix(uColorA, uColorB, 0.45 + 0.55 * pulse);
    gl_FragColor = vec4(glowColor, 1.0);
  }
`;

interface SpectralOverlayBundle {
  outlineGroup: THREE.Group;
  updateUniforms: (time: number, width: number, height: number) => void;
}

const noopRaycast = () => {};

function buildSpectralOverlayBundle(sourceScene: THREE.Group): SpectralOverlayBundle {
  // Viền ngoài sắc nét chuẩn Mũi Tên Ác Quỷ Minecraft:
  // Dùng BackSide + depthTest=true (chỉ hiện đúng viền bao ngoài cùng, không phủ xanh lên bên trong tòa nhà)
  const outlineMat = new THREE.ShaderMaterial({
    vertexShader: SPECTRAL_OUTLINE_VERTEX,
    fragmentShader: SPECTRAL_OUTLINE_FRAGMENT,
    uniforms: {
      uThickness: { value: 4.2 },
      uResolution: { value: new THREE.Vector2(1280, 720) },
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color('#38bdf8') },
      uColorB: { value: new THREE.Color('#ffffff') },
    },
    side: THREE.BackSide,
    transparent: false,
    depthTest: true,
    depthWrite: true,
    toneMapped: false,
  });

  const outlineGroup = sourceScene.clone(true);
  outlineGroup.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.material = outlineMat;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.raycast = noopRaycast;
      mesh.renderOrder = 10;
    }
  });

  return {
    outlineGroup,
    updateUniforms: (time: number, width: number, height: number) => {
      outlineMat.uniforms.uTime.value = time;
      outlineMat.uniforms.uResolution.value.set(width, height);
    },
  };
}

const spectralCache = new WeakMap<THREE.Group, SpectralOverlayBundle>();

function SpectralBuildingOutline({ sourceScene }: { sourceScene: THREE.Group }) {
  const { size, gl } = useThree();
  const bundle = useMemo(() => {
    const cached = spectralCache.get(sourceScene);
    if (cached) return cached;
    const created = buildSpectralOverlayBundle(sourceScene);
    spectralCache.set(sourceScene, created);
    return created;
  }, [sourceScene]);

  const timeRef = useRef(0);

  useFrame((_, delta) => {
    timeRef.current += delta;
    const dpr = gl.getPixelRatio();
    const w = Math.max(1, size.width * dpr);
    const h = Math.max(1, size.height * dpr);
    bundle.updateUniforms(timeRef.current, w, h);
  });

  return <primitive object={bundle.outlineGroup} frustumCulled={true} />;
}

// Static reusable objects for zero-allocation bounding-box raycasting
const _inverseMatrix = new THREE.Matrix4();
const _ray = new THREE.Ray();
const _hitPoint = new THREE.Vector3();

// Internal GLTF Loader Mesh
function LoadedGLTFMesh({
  modelUrl,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  buildingCode,
  onClick,
}: CADBuildingModelProps) {
  const { scene } = useGLTF(modelUrl);
  const activeBuildingCode = useNavigationStore((state) => state.activeBuildingCode);
  const selectedBuildingCode = useNavigationStore((state) => state.selectedBuildingCode);
  const setSelectedBuilding = useNavigationStore((state) => state.setSelectedBuilding);

  // Đảm bảo tại mỗi thời điểm CHỈ DUY NHẤT 1 tòa nhà được highlight (ưu tiên tòa vừa chọn)
  const highlightedCode = selectedBuildingCode ?? activeBuildingCode;
  const isSelected = Boolean(buildingCode && highlightedCode === buildingCode);

  // Tune GLTF scene in-place once (avoids duplicating Object3D/Mesh graph in RAM)
  const tunedScene = useMemo(() => {
    if (tunedSceneSet.has(scene)) return scene;

    scene.traverse((child) => {
      child.frustumCulled = true;
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.frustumCulled = true;
        mesh.castShadow = true;
        mesh.receiveShadow = false;

        // CRITICAL PERFORMANCE: Bypass per-triangle raycasting on heavy CAD meshes
        // Test only the bounding box instead of tens of thousands of triangles on mouse move
        mesh.raycast = function (raycaster, intersects) {
          if (!this.geometry.boundingBox) this.geometry.computeBoundingBox();
          const box = this.geometry.boundingBox;
          if (!box) return;

          _inverseMatrix.copy(this.matrixWorld).invert();
          _ray.copy(raycaster.ray).applyMatrix4(_inverseMatrix);

          if (_ray.intersectsBox(box)) {
            if (_ray.intersectBox(box, _hitPoint)) {
              const worldPoint = _hitPoint.clone().applyMatrix4(this.matrixWorld);
              const distance = raycaster.ray.origin.distanceTo(worldPoint);
              if (distance >= raycaster.near && distance <= raycaster.far) {
                intersects.push({
                  distance,
                  point: worldPoint,
                  object: this,
                });
              }
            }
          }
        };

        if (mesh.material) {
          const origMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
          if (origMat instanceof THREE.MeshStandardMaterial) {
            origMat.roughness = Math.max(origMat.roughness ?? 0.65, 0.45);
            origMat.metalness = Math.min(origMat.metalness ?? 0.1, 0.15);
            if (origMat.color.r === 1 && origMat.color.g === 1 && origMat.color.b === 1) {
              origMat.color.set('#f8fafc');
            }
            // Limit anisotropic filtering on textures to save GPU bandwidth
            if (origMat.map) {
              origMat.map.anisotropy = 2;
            }
          }
        }
      }
    });

    tunedSceneSet.add(scene);
    return scene;
  }, [scene]);

  const handleClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    if (onClick) {
      onClick();
    } else if (buildingCode) {
      setSelectedBuilding(buildingCode);
    }
  };

  const handlePointerOver = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    document.body.style.cursor = 'pointer';
  };

  const handlePointerOut = () => {
    document.body.style.cursor = 'default';
  };

  const scaleVec: [number, number, number] =
    typeof scale === 'number' ? [scale, scale, scale] : scale;

  return (
    <group
      position={position}
      rotation={rotation}
      scale={scaleVec}
      onClick={handleClick}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
    >
      {/* 3D CAD Mesh */}
      <primitive object={tunedScene} frustumCulled={true} />

      {/* Minecraft Spectral Arrow Glowing Outline (chỉ render khi tòa nhà đang được chọn/đích đến) */}
      {isSelected && <SpectralBuildingOutline sourceScene={tunedScene} />}
    </group>
  );
}

// Static reusable vectors for zero-allocation 3D -> 2D projection in SafeHtmlOverlay
const _badgePos = new THREE.Vector3();
const _badgeNdc = new THREE.Vector3();
const _badgeCamPos = new THREE.Vector3();
const _badgeCamDir = new THREE.Vector3();

export interface SafeHtmlOverlayProps {
  position?: [number, number, number];
  distanceFactor?: number;
  zIndexRange?: [number, number];
  visible?: boolean;
  pointerEvents?: 'auto' | 'none';
  children: ReactNode;
}

/**
 * React 19 Strict Mode & Suspense-safe replacement for @react-three/drei <Html>:
 * - Creates a fresh DOM container per mount so deferred root.unmount() from a prior
 *   Strict Mode / Suspense pass can never wipe a newly mounted tag.
 * - Unmounts via queueMicrotask to avoid synchronous unmount warnings inside React render.
 * - Uses declaration-ordered effects (zero setState-in-effect) for strict ESLint compliance.
 */
export function SafeHtmlOverlay({
  position = [0, 0, 0],
  distanceFactor = 38,
  zIndexRange = [100, 0],
  visible = true,
  pointerEvents = 'auto',
  children,
}: SafeHtmlOverlayProps) {
  const { gl, camera, size, events } = useThree();
  const anchorRef = useRef<THREE.Group>(null);
  const portalRef = useRef<{ el: HTMLDivElement; root: Root } | null>(null);

  useEffect(() => {
    const parent =
      (events.connected as HTMLElement | undefined) ??
      gl.domElement.parentElement;
    if (!parent) return;

    const el = document.createElement('div');
    el.style.cssText =
      'position:absolute;top:0;left:0;display:none;transform-origin:0 0;pointer-events:none;will-change:transform;';
    parent.appendChild(el);

    const root = createRoot(el);
    portalRef.current = { el, root };

    return () => {
      portalRef.current = null;
      if (el.parentNode === parent) {
        parent.removeChild(el);
      }
      queueMicrotask(() => {
        root.unmount();
      });
    };
  }, [gl, events.connected]);

  useEffect(() => {
    const portal = portalRef.current;
    if (!portal) return;

    portal.root.render(
      <div
        style={{
          position: 'absolute',
          transform: 'translate3d(-50%, -50%, 0)',
          display: visible ? 'block' : 'none',
          pointerEvents: visible ? pointerEvents : 'none',
        }}
      >
        {children}
      </div>
    );
  }, [gl, events.connected, visible, pointerEvents, children]);

  useFrame(() => {
    const portal = portalRef.current;
    const anchor = anchorRef.current;
    if (!portal || !anchor) return;

    anchor.updateWorldMatrix(true, false);
    _badgePos.setFromMatrixPosition(anchor.matrixWorld);
    _badgeCamPos.setFromMatrixPosition(camera.matrixWorld);
    camera.getWorldDirection(_badgeCamDir);

    const isBehind =
      _badgeNdc.copy(_badgePos).sub(_badgeCamPos).angleTo(_badgeCamDir) > Math.PI / 2;
    if (isBehind || !visible) {
      if (portal.el.style.display !== 'none') portal.el.style.display = 'none';
      return;
    }

    _badgeNdc.copy(_badgePos).project(camera);
    const x = _badgeNdc.x * (size.width / 2) + size.width / 2;
    const y = -(_badgeNdc.y * (size.height / 2)) + size.height / 2;

    let cssScale = 1;
    let zIndex = Math.round((zIndexRange[0] + zIndexRange[1]) / 2);
    const dist = _badgePos.distanceTo(_badgeCamPos);
    if (camera instanceof THREE.PerspectiveCamera) {
      const vFov = (camera.fov * Math.PI) / 180;
      const scaleFov = 2 * Math.tan(vFov / 2) * dist;
      cssScale = scaleFov > 0 ? distanceFactor / scaleFov : 1;
      const slope = (zIndexRange[1] - zIndexRange[0]) / (camera.far - camera.near);
      const intercept = zIndexRange[1] - slope * camera.far;
      const minZ = Math.min(zIndexRange[0], zIndexRange[1]);
      const maxZ = Math.max(zIndexRange[0], zIndexRange[1]);
      zIndex = Math.max(minZ, Math.min(maxZ, Math.round(slope * dist + intercept)));
    }

    portal.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${cssScale.toFixed(4)})`;
    portal.el.style.zIndex = `${zIndex}`;
    if (portal.el.style.display !== 'block') portal.el.style.display = 'block';
  });

  return <group ref={anchorRef} position={position} />;
}

// Standalone Building Name Tag rendered OUTSIDE <Suspense> so GLB loading never races/unmounts it
function BuildingNameBadge({
  position = [0, 0, 0],
  scale = 1,
  buildingCode,
  buildingName,
  heightOffset = 12.0,
  onClick,
}: Pick<
  CADBuildingModelProps,
  'position' | 'scale' | 'buildingCode' | 'buildingName' | 'heightOffset' | 'onClick'
>) {
  const viewMode = useNavigationStore((state) => state.viewMode);
  const activeBuildingCode = useNavigationStore((state) => state.activeBuildingCode);
  const selectedBuildingCode = useNavigationStore((state) => state.selectedBuildingCode);
  const setSelectedBuilding = useNavigationStore((state) => state.setSelectedBuilding);
  const timeOfDay = useEnvironmentStore((state) => state.resolvedTimeOfDay);
  const isNight = timeOfDay === 'night';
  const isSunset = timeOfDay === 'sunset';

  if (!buildingName) return null;

  const highlightedCode = selectedBuildingCode ?? activeBuildingCode;
  const isSelected = Boolean(buildingCode && highlightedCode === buildingCode);
  const scaleY = typeof scale === 'number' ? scale : scale[1];
  const worldY = position[1] + (heightOffset + 1.85) * scaleY;

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (onClick) {
      onClick();
    } else if (buildingCode) {
      setSelectedBuilding(buildingCode);
    }
  };

  const CS3_TAG_OVERRIDES: Record<string, { badge: string; label: string }> = {
    toa_h: { badge: 'H', label: 'Khu Nhà H' },
    toa_i_lon: { badge: 'I', label: 'Tòa I Lớn' },
    toa_i_duong: { badge: 'I', label: 'Tòa I Nhỏ' },
    xuong_oto: { badge: 'X', label: 'Xưởng Thực Hành Ô Tô' },
    toa_j: { badge: 'J', label: 'Tòa J (KTX)' },
    toa_k: { badge: 'K', label: 'Khu Nhà K' },
    toa_l: { badge: 'L', label: 'Phòng Gym' },
    nha_da_nang: { badge: 'ĐN', label: 'Nhà Đa Năng' },
  };
  const override = buildingCode ? CS3_TAG_OVERRIDES[buildingCode] : undefined;
  const letter = override
    ? override.badge
    : buildingCode
      ? buildingCode.replace(/^toa_/i, '').toUpperCase().slice(0, 2)
      : '';
  const shortSubtitle = override
    ? override.label
    : buildingName.includes('(')
      ? buildingName.split('(')[1].replace(')', '').split('&')[0].trim()
      : buildingName;

  return (
    <SafeHtmlOverlay
      position={[position[0], worldY, position[2]]}
      distanceFactor={38}
      zIndexRange={[100, 0]}
      visible={viewMode === 'OVERALL_CAMPUS'}
      pointerEvents={viewMode === 'OVERALL_CAMPUS' ? 'auto' : 'none'}
    >
      <button
        type="button"
        onClick={handleClick}
        className={`group flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full text-[11px] font-bold shadow-[0_6px_20px_rgba(15,23,42,0.18)] sm:backdrop-blur-md transition-all duration-300 hover:scale-105 whitespace-nowrap cursor-pointer border ${
          isSelected
            ? 'bg-blue-600 text-white border-white/80 ring-2 ring-sky-300/80'
            : isNight
              ? 'bg-slate-900/90 hover:bg-sky-400 text-slate-100 hover:text-slate-950 border-slate-700/85'
              : isSunset
                ? 'bg-amber-50/92 hover:bg-amber-600 text-slate-900 hover:text-white border-amber-200/90'
                : 'bg-white/92 hover:bg-blue-600 text-slate-800 hover:text-white border-white/90'
        }`}
      >
        {letter && (
          <span
            className={`min-w-5 h-5 px-1 rounded-full shrink-0 flex items-center justify-center text-[10px] font-black leading-none transition-colors ${
              isSelected
                ? 'bg-white text-blue-600'
                : isNight
                  ? 'bg-sky-400 text-slate-950 group-hover:bg-slate-950 group-hover:text-sky-400'
                  : isSunset
                    ? 'bg-amber-500 text-white group-hover:bg-white group-hover:text-amber-600'
                    : 'bg-blue-600 text-white group-hover:bg-white group-hover:text-blue-600'
            }`}
          >
            {letter}
          </span>
        )}
        <span className="tracking-tight">{shortSubtitle}</span>
      </button>
    </SafeHtmlOverlay>
  );
}

/**
 * Universal CAD Building Model Loader
 * Connects the Python `text-to-cad` / `cadgen` skill exports directly to React Three Fiber.
 *
 * Supports:
 * - Direct `.glb` loading from `/public/models/...`
 * - Automatic shadows and clay maquette material tuning
 * - Seamless fallback to procedural 3D React component if `.glb` has not been generated yet
 */
export function CADBuildingModel({
  modelUrl,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  buildingCode,
  buildingName,
  fallback,
  heightOffset = 12.0,
  onClick,
}: CADBuildingModelProps) {
  return (
    <>
      <ModelErrorBoundary fallback={fallback ?? null}>
        <Suspense fallback={fallback ?? null}>
          <LoadedGLTFMesh
            modelUrl={modelUrl}
            position={position}
            rotation={rotation}
            scale={scale}
            buildingCode={buildingCode}
            onClick={onClick}
          />
        </Suspense>
      </ModelErrorBoundary>

      {buildingName && (
        <BuildingNameBadge
          position={position}
          scale={scale}
          buildingCode={buildingCode}
          buildingName={buildingName}
          heightOffset={heightOffset}
          onClick={onClick}
        />
      )}
    </>
  );
}

