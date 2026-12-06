'use client';

// ============================================================================
// REUSABLE 2D INDOOR LIVE NAVIGATION HOOK (Corridor-Constrained PDR + Compass +
// Zero-Drift Room/QR Re-Anchor)
// Designed to plug into BuildingA..F2DNavigator & BuildingK2DNavigator.
// ============================================================================

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useStepPedometer } from '@/hooks/useStepPedometer';
import { extractCompassHeadingDeg, HeadingFusionFilter } from '@/lib/geo/headingFusion';
import {
  advanceIndoorProgressByStep,
  INDOOR_BUILDING_CALIBRATIONS,
  projectAnchorOntoRoute2D,
  splitPolyline2D,
  type IndoorBuildingCalibration,
  type Point2D,
} from '@/lib/routing/indoorCorridorSnap';

export interface UseIndoorLiveNavigationOptions {
  buildingCode: IndoorBuildingCalibration['buildingCode'];
  waypoints: Point2D[];
  totalRouteMeters: number;
  targetRoomLabel: string;
  autoStartPdr?: boolean;
  progress: number;
  onProgressChange: (nextProgress: number) => void;
}

export interface UseIndoorLiveNavigationResult {
  isLivePdrActive: boolean;
  isWalkingWrongWay: boolean;
  hasArrived: boolean;
  stepCount: number;
  compassHeadingDeg: number | null;
  displaySvgHeadingDeg: number;
  completedPathD: string;
  remainingPathD: string;
  userPoint: Point2D;
  lastAnchoredLabel: string | null;
  toggleLivePdr: () => Promise<void>;
  reAnchorToPoint: (anchorPoint: Point2D, label: string) => void;
  triggerManualStep: () => void;
}

interface DeviceOrientationWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

function triggerHaptic(pattern: number | number[] = 80): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore browser haptic restrictions
    }
  }
}

export function useIndoorLiveNavigation({
  buildingCode,
  waypoints,
  totalRouteMeters,
  targetRoomLabel,
  autoStartPdr = false,
  progress,
  onProgressChange,
}: UseIndoorLiveNavigationOptions): UseIndoorLiveNavigationResult {
  void targetRoomLabel;
  const [isLivePdrActive, setIsLivePdrActive] = useState(autoStartPdr);
  const [isWalkingWrongWay, setIsWalkingWrongWay] = useState(false);
  const [compassHeadingDeg, setCompassHeadingDeg] = useState<number | null>(null);
  const [displaySvgHeadingDeg, setDisplaySvgHeadingDeg] = useState<number>(0);
  const [lastAnchoredLabel, setLastAnchoredLabel] = useState<string | null>(null);

  const calibration = INDOOR_BUILDING_CALIBRATIONS[buildingCode];
  const headingFilterRef = useRef(new HeadingFusionFilter(0.28));
  const latestCompassRef = useRef<number | null>(null);
  const progressRef = useRef(progress);
  const waypointsRef = useRef(waypoints);
  const totalMetersRef = useRef(totalRouteMeters);
  const announcedArrivalRef = useRef(false);

  useEffect(() => {
    progressRef.current = progress;
    if (progress < 0.85) {
      announcedArrivalRef.current = false;
    }
  }, [progress]);

  useEffect(() => {
    waypointsRef.current = waypoints;
  }, [waypoints]);

  useEffect(() => {
    totalMetersRef.current = totalRouteMeters;
  }, [totalRouteMeters]);

  // Listen to device compass while indoor PDR is active
  useEffect(() => {
    if (!isLivePdrActive || typeof window === 'undefined') return;
    let hasAbsolute = false;

    const handleOrientation = (ev: DeviceOrientationEvent, isAbs: boolean) => {
      if (!isAbs && hasAbsolute) return;
      if (isAbs) hasAbsolute = true;

      const raw = extractCompassHeadingDeg(ev);
      if (raw === null) return;
      const smoothed = headingFilterRef.current.update(raw);
      if (smoothed !== null) {
        latestCompassRef.current = smoothed;
        setCompassHeadingDeg(smoothed);
        setDisplaySvgHeadingDeg(
          (smoothed - calibration.mapNorthOffsetDeg + 360) % 360
        );
      }
    };

    const onAbs = (e: Event) => handleOrientation(e as DeviceOrientationEvent, true);
    const onStd = (e: DeviceOrientationEvent) => handleOrientation(e, false);

    window.addEventListener('deviceorientationabsolute', onAbs, { passive: true });
    window.addEventListener('deviceorientation', onStd, { passive: true });
    return () => {
      window.removeEventListener('deviceorientationabsolute', onAbs);
      window.removeEventListener('deviceorientation', onStd);
    };
  }, [isLivePdrActive, calibration.mapNorthOffsetDeg]);

  // Step pedometer moves dot along 2D corridor on every detected footstep
  const pedometer = useStepPedometer({
    enabled: isLivePdrActive,
    strideMeters: 0.68,
    onStep: (strideMeters) => {
      const res = advanceIndoorProgressByStep({
        waypoints: waypointsRef.current,
        currentProgress: progressRef.current,
        strideMeters,
        totalRouteMeters: totalMetersRef.current,
        compassHeadingDeg: latestCompassRef.current,
        mapNorthOffsetDeg: calibration.mapNorthOffsetDeg,
      });

      setIsWalkingWrongWay(res.isWalkingWrongWay);
      setDisplaySvgHeadingDeg(res.displaySvgHeadingDeg);
      onProgressChange(res.nextProgress);

      if (res.isWalkingWrongWay) {
        triggerHaptic([70, 50, 70]);
      } else if (res.nextProgress >= 0.96 && !announcedArrivalRef.current) {
        announcedArrivalRef.current = true;
        triggerHaptic([120, 80, 140]);
      }
    },
  });

  const toggleLivePdr = useCallback(async () => {
    if (isLivePdrActive) {
      setIsLivePdrActive(false);
      setIsWalkingWrongWay(false);
      return;
    }

    // Request iOS motion & orientation permissions inside user gesture
    await pedometer.requestPermission();
    if (typeof window !== 'undefined' && typeof window.DeviceOrientationEvent !== 'undefined') {
      const doe = window.DeviceOrientationEvent as unknown as DeviceOrientationWithPermission;
      if (typeof doe.requestPermission === 'function') {
        try {
          await doe.requestPermission();
        } catch {
          // Continue with pedometer even if compass denied
        }
      }
    }

    setIsLivePdrActive(true);
    triggerHaptic(60);
  }, [isLivePdrActive, pedometer]);

  // Zero-Drift Re-Anchor: snap dot immediately to 0m error at any scanned QR / passed room
  const reAnchorToPoint = useCallback(
    (anchorPoint: Point2D, label: string) => {
      const snappedProgress = projectAnchorOntoRoute2D(waypointsRef.current, anchorPoint);
      onProgressChange(snappedProgress);
      setIsWalkingWrongWay(false);
      setLastAnchoredLabel(label);
      triggerHaptic(80);
    },
    [onProgressChange]
  );

  const split = useMemo(() => splitPolyline2D(waypoints, progress), [waypoints, progress]);

  const effectiveHeading =
    compassHeadingDeg !== null ? displaySvgHeadingDeg : split.pose.tangentSvgAngleDeg;

  const hasArrived = progress >= 0.96;

  return {
    isLivePdrActive,
    isWalkingWrongWay,
    hasArrived,
    stepCount: pedometer.stepCount,
    compassHeadingDeg,
    displaySvgHeadingDeg: effectiveHeading,
    completedPathD: split.completedPathD,
    remainingPathD: split.remainingPathD,
    userPoint: { x: split.pose.x, y: split.pose.y },
    lastAnchoredLabel,
    toggleLivePdr,
    reAnchorToPoint,
    triggerManualStep: pedometer.triggerManualStep,
  };
}
