'use client';

// ============================================================================
// PEDESTRIAN DEAD RECKONING (PDR) STEP DETECTOR HOOK
// Uses DeviceMotionEvent accelerationIncludingGravity with low-pass gravity
// filtering and dynamic peak detection (debounce 320..1100 ms) so indoor 2D
// dot moves smoothly with every real footstep without hand-shake jitter.
// ============================================================================

import { useCallback, useEffect, useRef, useState } from 'react';

export interface UseStepPedometerOptions {
  enabled: boolean;
  strideMeters?: number;
  onStep?: (strideMeters: number, totalSteps: number) => void;
}

export interface UseStepPedometerResult {
  stepCount: number;
  isSupported: boolean;
  permissionState: 'prompt' | 'granted' | 'denied' | 'unsupported';
  requestPermission: () => Promise<boolean>;
  resetSteps: () => void;
  triggerManualStep: () => void;
}

interface DeviceMotionWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

const GRAVITY_ALPHA = 0.86; // Low-pass filter constant to isolate Earth gravity (~9.81 m/s^2)
const STEP_PEAK_THRESHOLD = 1.18; // m/s^2 dynamic vertical impulse threshold
const MIN_STEP_INTERVAL_MS = 320; // Ignore faster vibration (< 320ms)
const MAX_STEP_INTERVAL_MS = 1400; // Upper bound for continuous stride cadence

export function useStepPedometer({
  enabled,
  strideMeters = 0.68,
  onStep,
}: UseStepPedometerOptions): UseStepPedometerResult {
  const [stepCount, setStepCount] = useState(0);
  const isSupported =
    typeof window !== 'undefined' && typeof window.DeviceMotionEvent !== 'undefined';

  const [permissionState, setPermissionState] = useState<
    'prompt' | 'granted' | 'denied' | 'unsupported'
  >(() => {
    if (typeof window === 'undefined' || typeof window.DeviceMotionEvent === 'undefined') {
      return 'unsupported';
    }
    const dm = window.DeviceMotionEvent as unknown as DeviceMotionWithPermission;
    return typeof dm.requestPermission === 'function' ? 'prompt' : 'granted';
  });

  const onStepRef = useRef(onStep);
  const stepCountRef = useRef(0);
  const gravityMagRef = useRef(9.81);
  const lastStepTimeRef = useRef(0);
  const wasAboveThresholdRef = useRef(false);

  useEffect(() => {
    onStepRef.current = onStep;
  }, [onStep]);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    if (!isSupported) {
      setPermissionState('unsupported');
      return false;
    }

    const dm = window.DeviceMotionEvent as unknown as DeviceMotionWithPermission;
    if (typeof dm.requestPermission === 'function') {
      try {
        const res = await dm.requestPermission();
        if (res === 'granted') {
          setPermissionState('granted');
          return true;
        }
        setPermissionState('denied');
        return false;
      } catch {
        setPermissionState('denied');
        return false;
      }
    }

    setPermissionState('granted');
    return true;
  }, [isSupported]);

  const resetSteps = useCallback(() => {
    stepCountRef.current = 0;
    setStepCount(0);
  }, []);

  const triggerManualStep = useCallback(() => {
    stepCountRef.current += 1;
    setStepCount(stepCountRef.current);
    onStepRef.current?.(strideMeters, stepCountRef.current);
  }, [strideMeters]);

  useEffect(() => {
    if (!enabled || !isSupported) return;

    const handleMotion = (event: DeviceMotionEvent) => {
      const acc = event.accelerationIncludingGravity;
      if (!acc) return;

      const ax = acc.x ?? 0;
      const ay = acc.y ?? 0;
      const az = acc.z ?? 0;
      const magnitude = Math.sqrt(ax * ax + ay * ay + az * az);
      if (!Number.isFinite(magnitude) || magnitude < 1) return;

      // Isolate linear walking bounce from gravity via low-pass filter
      gravityMagRef.current =
        GRAVITY_ALPHA * gravityMagRef.current + (1 - GRAVITY_ALPHA) * magnitude;
      const dynamicImpulse = magnitude - gravityMagRef.current;

      const now = performance.now();
      const elapsed = now - lastStepTimeRef.current;

      if (dynamicImpulse > STEP_PEAK_THRESHOLD && !wasAboveThresholdRef.current) {
        wasAboveThresholdRef.current = true;
        if (elapsed >= MIN_STEP_INTERVAL_MS) {
          // Adaptive stride: slightly longer stride on brisk cadence (<= 550ms)
          const adaptiveStride =
            elapsed <= MAX_STEP_INTERVAL_MS && elapsed <= 550
              ? strideMeters * 1.08
              : strideMeters;

          lastStepTimeRef.current = now;
          stepCountRef.current += 1;
          setStepCount(stepCountRef.current);
          onStepRef.current?.(adaptiveStride, stepCountRef.current);
        }
      } else if (dynamicImpulse < STEP_PEAK_THRESHOLD * 0.45) {
        wasAboveThresholdRef.current = false;
      }
    };

    window.addEventListener('devicemotion', handleMotion, { passive: true });
    return () => {
      window.removeEventListener('devicemotion', handleMotion);
    };
  }, [enabled, isSupported, strideMeters]);

  return {
    stepCount,
    isSupported,
    permissionState,
    requestPermission,
    resetSteps,
    triggerManualStep,
  };
}
