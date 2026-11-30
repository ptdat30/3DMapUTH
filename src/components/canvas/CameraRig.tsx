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

  const tweenRef = useRef<gsap.core.Timeline | null>(null);
  const isPortrait = size.width < size.height;

  // Tự động mở rộng góc nhìn (FOV) trên điện thoại màn hình dọc để không bị crop mất các tòa nhà
  useEffect(() => {
    syncPerspectiveFov(camera, isPortrait ? 46 : 34);
  }, [camera, isPortrait]);

  // Hủy animation camera ngay lập tức khi người dùng chủ động xoay/zoom bằng tay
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

  useEffect(() => {
    if (!controlsRef.current) return;

    if (tweenRef.current) {
      tweenRef.current.kill();
    }

    setCameraAnimating(true);

    const controls = controlsRef.current;
    const targetObj = {
      px: camera.position.x,
      py: camera.position.y,
      pz: camera.position.z,
      tx: controls.target.x,
      ty: controls.target.y,
      tz: controls.target.z,
    };

    // Trên màn hình dọc điện thoại, lùi camera ra nhẹ 15% để lấy trọn khung kiến trúc tòa nhà
    const distScale = isPortrait ? 1.15 : 1.0;
    const destPx = cameraTarget[0] + (cameraPosition[0] - cameraTarget[0]) * distScale;
    const destPy = cameraTarget[1] + (cameraPosition[1] - cameraTarget[1]) * distScale;
    const destPz = cameraTarget[2] + (cameraPosition[2] - cameraTarget[2]) * distScale;

    const tl = gsap.timeline({
      onUpdate: () => {
        camera.position.set(targetObj.px, targetObj.py, targetObj.pz);
        controls.target.set(targetObj.tx, targetObj.ty, targetObj.tz);
        controls.update();
      },
      onComplete: () => {
        setCameraAnimating(false);
      },
    });

    tl.to(targetObj, {
      px: destPx,
      py: destPy,
      pz: destPz,
      tx: cameraTarget[0],
      ty: cameraTarget[1],
      tz: cameraTarget[2],
      duration: 1.35,
      ease: 'power2.inOut',
    });

    tweenRef.current = tl;

    return () => {
      tl.kill();
    };
  }, [camera, cameraPosition, cameraTarget, controlsRef, setCameraAnimating, isPortrait]);

  return null;
}
