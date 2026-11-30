'use client';

import { useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import gsap from 'gsap';
import { useNavigationStore } from '@/store/useNavigationStore';

interface CameraRigProps {
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}

function syncPerspectiveFov(cam: THREE.Camera, targetFov: number): void {
  if (cam instanceof THREE.PerspectiveCamera && cam.fov !== targetFov) {
    cam.fov = targetFov;
    cam.updateProjectionMatrix();
  }
}

export function CameraRig({ controlsRef }: CameraRigProps) {
  const { camera, size } = useThree();
  const cameraPosition = useNavigationStore((state) => state.cameraPosition);
  const cameraTarget = useNavigationStore((state) => state.cameraTarget);
  const setCameraAnimating = useNavigationStore((state) => state.setCameraAnimating);

  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const isPortrait = size.width < size.height;

  // Mở rộng FOV tự động trên màn hình dọc điện thoại để luôn lấy trọn kiến trúc
  useEffect(() => {
    syncPerspectiveFov(camera, isPortrait ? 46 : 34);
  }, [camera, isPortrait]);

  // Dừng chuyển động camera ngay khi người dùng chạm tay xoay/zoom
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    const handleUserStart = () => {
      if (tweenRef.current) {
        tweenRef.current.kill();
        tweenRef.current = null;
        setCameraAnimating(false);
      }
    };

    controls.addEventListener('start', handleUserStart);
    return () => {
      controls.removeEventListener('start', handleUserStart);
    };
  }, [controlsRef, setCameraAnimating]);

  // Chuyển động bay vòng cung điện ảnh (Cinematic Drone Arc) tránh cắt ngang mái nhà
  useEffect(() => {
    if (!controlsRef.current) return;

    if (tweenRef.current) {
      tweenRef.current.kill();
    }

    setCameraAnimating(true);

    const controls = controlsRef.current;
    const startPos = camera.position.clone();
    const startTarget = controls.target.clone();

    const distScale = isPortrait ? 1.15 : 1.0;
    const endTarget = new THREE.Vector3(cameraTarget[0], cameraTarget[1], cameraTarget[2]);
    const endPos = new THREE.Vector3(
      cameraTarget[0] + (cameraPosition[0] - cameraTarget[0]) * distScale,
      cameraTarget[1] + (cameraPosition[1] - cameraTarget[1]) * distScale,
      cameraTarget[2] + (cameraPosition[2] - cameraTarget[2]) * distScale
    );

    const travelDist = startPos.distanceTo(endPos);
    // Tạo độ nâng vòng cung (parabolic arc) tỉ lệ với quãng đường bay như flycam thật
    const arcLift = travelDist > 12 ? Math.min(20, travelDist * 0.22) : 0;
    // Thời lượng tự động thích ứng theo khoảng cách (0.95s gần -> 1.65s xa)
    const duration = Math.max(0.95, Math.min(1.65, 0.8 + travelDist * 0.011));

    const state = { progress: 0 };

    const tween = gsap.to(state, {
      progress: 1,
      duration,
      ease: 'power3.inOut',
      onUpdate: () => {
        const t = state.progress;
        const px = THREE.MathUtils.lerp(startPos.x, endPos.x, t);
        const py = THREE.MathUtils.lerp(startPos.y, endPos.y, t) + Math.sin(t * Math.PI) * arcLift;
        const pz = THREE.MathUtils.lerp(startPos.z, endPos.z, t);

        const tx = THREE.MathUtils.lerp(startTarget.x, endTarget.x, t);
        const ty = THREE.MathUtils.lerp(startTarget.y, endTarget.y, t);
        const tz = THREE.MathUtils.lerp(startTarget.z, endTarget.z, t);

        camera.position.set(px, py, pz);
        controls.target.set(tx, ty, tz);
        controls.update();
      },
      onComplete: () => {
        setCameraAnimating(false);
      },
    });

    tweenRef.current = tween;

    return () => {
      tween.kill();
    };
  }, [camera, cameraPosition, cameraTarget, controlsRef, setCameraAnimating, isPortrait]);

  return null;
}
