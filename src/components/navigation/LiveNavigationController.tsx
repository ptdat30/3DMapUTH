'use client';

// ============================================================================
// HEADLESS LIVE NAVIGATION ORCHESTRATOR (3D Outdoor GPS / Simulator -> 2D Door Handoff)
//
// Logic plan:
// 1. Subscribes to active targetRoom & useLiveNavStore.
// 2. Computes A* obstacle-free 3D outdoor path from live user coordinate (or Võ Oanh
//    Gate / scanned QR station in Simulator mode) to the exact best entrance of the
//    target building (including Building B's 3 physical gates).
// 3. In GPS mode: feeds filtered Kalman/Affine fixes into OutdoorMapMatcher -> updates
//    live beacon, speaks turn-by-turn Vietnamese cues, triggers A* Auto-Reroute when
//    sustained > 10m off-route for >= 4s, and detects door Geofence <= 7.5m.
// 4. In Simulator mode: smoothly animates walking along the 3D A* path at
//    1.25 m/s * speedMultiplier, supports live off-route deviation testing to prove
//    A* Auto-Reroute on stage, and fires Door Handoff upon arriving at the entrance.
// ============================================================================

import { useEffect, useMemo, useRef } from 'react';
import { useNavigationStore } from '@/store/useNavigationStore';
import { useLiveNavStore } from '@/store/useLiveNavStore';
import { useLiveLocation } from '@/hooks/useLiveLocation';
import {
  computeCampusGeofenceStatus,
  detectNearbyBuildingEntrance,
  world3DToLatLng,
} from '@/lib/geo/cs1Calibration';
import { normalizeDegrees } from '@/lib/geo/headingFusion';
import { computeOutdoorRouteAStar } from '@/lib/routing/outdoorNavGraph';
import {
  OutdoorMapMatcher,
  samplePolylinePoseAtDistance,
} from '@/lib/routing/mapMatcher3D';
import { computeOutdoorTurnInstruction } from '@/lib/routing/turnByTurnEngine';
import {
  getRecommendedGateForPart,
  getRoomByCode,
  type BuildingBGateId,
} from '@/data/buildingB2dData';
import type { Vector3Tuple } from '@/types/navigation';

function triggerHaptic(pattern: number | number[] = 90): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore browser haptic restrictions
    }
  }
}

/**
 * Pick a single fixed perpendicular deviation heading pointing toward the open
 * central courtyard (-3.6, 2.5) so "Thử đi lệch" walks cleanly off-route in a
 * straight line instead of spinning in circles.
 */
function pickCourtyardDeviationHeading(
  x: number,
  z: number,
  routeHeadingDeg: number
): number {
  const candidates = [
    normalizeDegrees(routeHeadingDeg + 90),
    normalizeDegrees(routeHeadingDeg - 90),
  ];
  const probeDist = 8;
  const courtX = -3.6;
  const courtZ = 2.5;

  let bestHeading = candidates[0];
  let bestDist = Number.POSITIVE_INFINITY;

  for (const deg of candidates) {
    const rad = (deg * Math.PI) / 180;
    const px = x + Math.sin(rad) * probeDist;
    const pz = z - Math.cos(rad) * probeDist;
    const dist = Math.hypot(px - courtX, pz - courtZ);
    if (dist < bestDist) {
      bestDist = dist;
      bestHeading = deg;
    }
  }

  return bestHeading;
}

export interface LiveNavigationControllerProps {
  onHandoffTo2D: (
    buildingCode: 'toa_a' | 'toa_b' | 'toa_c' | 'toa_d' | 'toa_e' | 'toa_f',
    buildingBGate?: BuildingBGateId,
    entranceId?: string
  ) => void;
}

export function LiveNavigationController({
  onHandoffTo2D,
}: LiveNavigationControllerProps) {
  void onHandoffTo2D;
  const targetRoom = useNavigationStore((s) => s.targetRoom);
  const currentCampusCode = useNavigationStore((s) => s.currentCampusCode);

  const isLiveActive = useLiveNavStore((s) => s.isLiveActive);
  const phase = useLiveNavStore((s) => s.phase);
  const mode = useLiveNavStore((s) => s.mode);
  const preferCovered = useLiveNavStore((s) => s.preferCovered);
  const simSpeedMultiplier = useLiveNavStore((s) => s.simSpeedMultiplier);
  const simPaused = useLiveNavStore((s) => s.simPaused);
  const simDeviateNonce = useLiveNavStore((s) => s.simDeviateNonce);
  const startNonce = useLiveNavStore((s) => s.startNonce);
  const updateLiveFrame = useLiveNavStore((s) => s.updateLiveFrame);
  const setPhase = useLiveNavStore((s) => s.setPhase);
  const setSensorError = useLiveNavStore((s) => s.setSensorError);

  const mapMatcherRef = useRef<OutdoorMapMatcher>(new OutdoorMapMatcher());
  const activeRoutePointsRef = useRef<Vector3Tuple[]>([]);
  const activeTargetLabelRef = useRef<string>('Tòa nhà đích');
  const announcedHandoffRef = useRef<boolean>(false);
  const simDistanceUnitsRef = useRef<number>(0);
  const simDeviationUntilRef = useRef<number>(0);
  const simDeviationHeadingRef = useRef<number | null>(null);
  const lastHandledDeviateNonceRef = useRef<number>(simDeviateNonce);
  const wasDeviatingRef = useRef<boolean>(false);
  const hasSettledAtEndRef = useRef<boolean>(false);
  const simPosRef = useRef<{ x: number; z: number; headingDeg: number }>({
    x: 2.0,
    z: 29.0,
    headingDeg: 0,
  });

  // Resolve target building code & optimal Building B gate
  const targetInfo = useMemo(() => {
    const rawBuilding = targetRoom?.buildingCode ?? 'toa_b';
    const validBuilding = (
      ['toa_a', 'toa_b', 'toa_c', 'toa_d', 'toa_e', 'toa_f'].includes(rawBuilding)
        ? rawBuilding
        : 'toa_b'
    ) as 'toa_a' | 'toa_b' | 'toa_c' | 'toa_d' | 'toa_e' | 'toa_f';

    let preferredGate: BuildingBGateId | undefined;
    if (validBuilding === 'toa_b' && targetRoom?.code) {
      const matched = getRoomByCode(targetRoom.code);
      if (matched) {
        preferredGate = getRecommendedGateForPart(matched.part);
      }
    }

    return {
      buildingCode: validBuilding,
      buildingName: targetRoom?.buildingName ?? 'Tòa Nhà B',
      preferredGate,
    };
  }, [targetRoom]);

  const isOutdoorLiveRunning =
    isLiveActive &&
    currentCampusCode === 'cs1' &&
    (phase === 'OUTDOOR_3D' || phase === 'HANDOFF_DOOR');

  // Trigger simulated off-route walk ONLY when user actively clicks "Thử đi lệch"
  useEffect(() => {
    if (simDeviateNonce === lastHandledDeviateNonceRef.current) return;
    lastHandledDeviateNonceRef.current = simDeviateNonce;
    if (simDeviateNonce > 0 && mode === 'simulator') {
      const { x, z, headingDeg } = simPosRef.current;
      simDeviationHeadingRef.current = pickCourtyardDeviationHeading(x, z, headingDeg);
      simDeviationUntilRef.current = Date.now() + 5200;
      hasSettledAtEndRef.current = false;
    }
  }, [simDeviateNonce, mode]);

  // Real GPS + Compass sensor hook (active only when mode === 'gps')
  const { errorMessage, calibration } = useLiveLocation({
    enabled: isOutdoorLiveRunning && mode === 'gps',
    mode,
    onUpdate: (snap) => {
      if (!isOutdoorLiveRunning || mode !== 'gps') return;

      const currentPoints = activeRoutePointsRef.current;
      let routePointsToUse = currentPoints;
      let didReroute = false;

      // Compute initial A* route on first GPS lock inside campus
      if (routePointsToUse.length < 2) {
        const res = computeOutdoorRouteAStar(
          snap.worldX,
          snap.worldZ,
          targetInfo.buildingCode,
          targetInfo.preferredGate,
          { preferCovered, metersPerUnit: calibration.metersPerUnit }
        );
        routePointsToUse = res.points;
        activeRoutePointsRef.current = res.points;
        activeTargetLabelRef.current = res.targetNode.label;
      }

      let match = mapMatcherRef.current.match(
        snap.worldX,
        snap.worldZ,
        routePointsToUse,
        snap.updatedAt,
        calibration.metersPerUnit
      );

      if (match.shouldReroute && snap.geofence.zone === 'INSIDE_CAMPUS') {
        const rerouted = computeOutdoorRouteAStar(
          snap.worldX,
          snap.worldZ,
          targetInfo.buildingCode,
          targetInfo.preferredGate,
          { preferCovered, metersPerUnit: calibration.metersPerUnit }
        );
        routePointsToUse = rerouted.points;
        activeRoutePointsRef.current = rerouted.points;
        activeTargetLabelRef.current = rerouted.targetNode.label;
        mapMatcherRef.current.reset();
        match = mapMatcherRef.current.match(
          snap.worldX,
          snap.worldZ,
          routePointsToUse,
          snap.updatedAt,
          calibration.metersPerUnit
        );
        didReroute = true;
        triggerHaptic([90, 60, 90]);
      }

      const instruction = computeOutdoorTurnInstruction(
        match.remainingPoints,
        activeTargetLabelRef.current,
        calibration.metersPerUnit
      );

      const rawHandoff =
        snap.geofence.zone === 'INSIDE_CAMPUS'
          ? detectNearbyBuildingEntrance(
              match.displayX,
              match.displayZ,
              targetInfo.buildingCode,
              7.5,
              calibration
            )
          : null;
      const handoff =
        rawHandoff && rawHandoff.buildingCode === targetInfo.buildingCode
          ? rawHandoff
          : null;

      if (handoff && !announcedHandoffRef.current) {
        announcedHandoffRef.current = true;
        setPhase('HANDOFF_DOOR');
        triggerHaptic([120, 80, 120]);
      }

      updateLiveFrame({
        userWorldX: match.displayX,
        userWorldZ: match.displayZ,
        userHeadingDeg: snap.headingDeg,
        accuracyMeters: snap.accuracyMeters,
        speedMps: snap.speedMps,
        signalQuality: snap.signalQuality,
        geofenceStatus: snap.geofence,
        routePoints3D: routePointsToUse,
        completedPoints3D: match.completedPoints,
        remainingPoints3D: match.remainingPoints,
        offRouteMeters: match.offRouteDistanceMeters,
        turnInstruction: instruction,
        handoffCandidate: handoff,
        didReroute,
      });
    },
  });

  useEffect(() => {
    setSensorError(mode === 'gps' ? errorMessage : null);
  }, [errorMessage, mode, setSensorError]);

  // Initialize / recompute A* path whenever live navigation starts, target changes, or covered preference changes
  useEffect(() => {
    if (!isOutdoorLiveRunning) {
      activeRoutePointsRef.current = [];
      mapMatcherRef.current.reset();
      announcedHandoffRef.current = false;
      simDistanceUnitsRef.current = 0;
      simDeviationUntilRef.current = 0;
      simDeviationHeadingRef.current = null;
      wasDeviatingRef.current = false;
      hasSettledAtEndRef.current = false;
      return;
    }

    const startState = useLiveNavStore.getState();
    const startX = startState.userWorldX;
    const startZ = startState.userWorldZ;

    announcedHandoffRef.current = false;
    simDistanceUnitsRef.current = 0;
    simDeviationUntilRef.current = 0;
    simDeviationHeadingRef.current = null;
    wasDeviatingRef.current = false;
    hasSettledAtEndRef.current = false;
    mapMatcherRef.current.reset();

    const routeRes = computeOutdoorRouteAStar(
      startX,
      startZ,
      targetInfo.buildingCode,
      targetInfo.preferredGate,
      { preferCovered, metersPerUnit: calibration.metersPerUnit }
    );

    const startPose = samplePolylinePoseAtDistance(routeRes.points, 0, 0);
    simPosRef.current = {
      x: routeRes.snappedStart.x,
      z: routeRes.snappedStart.z,
      headingDeg: startPose.headingDeg,
    };

    activeRoutePointsRef.current = routeRes.points;
    activeTargetLabelRef.current = routeRes.targetNode.label;

    const initialMatch = mapMatcherRef.current.match(
      routeRes.snappedStart.x,
      routeRes.snappedStart.z,
      routeRes.points,
      Date.now(),
      calibration.metersPerUnit
    );
    const initialInstruction = computeOutdoorTurnInstruction(
      initialMatch.remainingPoints,
      routeRes.targetNode.label,
      calibration.metersPerUnit
    );

    const fakeLatLng = world3DToLatLng(
      routeRes.snappedStart.x,
      routeRes.snappedStart.z,
      calibration
    );

    updateLiveFrame({
      userWorldX: routeRes.snappedStart.x,
      userWorldZ: routeRes.snappedStart.z,
      userHeadingDeg: startPose.headingDeg,
      accuracyMeters: mode === 'simulator' ? 4 : startState.accuracyMeters,
      speedMps: 0,
      signalQuality: mode === 'simulator' ? 'EXCELLENT' : startState.signalQuality,
      geofenceStatus: computeCampusGeofenceStatus(fakeLatLng.lat, fakeLatLng.lng, calibration),
      routePoints3D: routeRes.points,
      completedPoints3D: initialMatch.completedPoints,
      remainingPoints3D: initialMatch.remainingPoints,
      offRouteMeters: 0,
      turnInstruction: initialInstruction,
      handoffCandidate: null,
    });
  }, [
    isOutdoorLiveRunning,
    targetInfo.buildingCode,
    targetInfo.preferredGate,
    preferCovered,
    mode,
    startNonce,
    calibration,
    updateLiveFrame,
  ]);

  // Smooth 3D Outdoor Mock Live Simulator loop (1.35 m/s * multiplier + deviation auto-reroute demo)
  useEffect(() => {
    if (!isOutdoorLiveRunning || mode !== 'simulator') return;

    let rafId = 0;
    let lastTick = performance.now();

    const step = (now: number) => {
      const dtSec = Math.min(0.1, (now - lastTick) / 1000);
      lastTick = now;

      if (!simPaused && activeRoutePointsRef.current.length >= 2) {
        const currentPoints = activeRoutePointsRef.current;
        const speedMps = 1.35 * simSpeedMultiplier;
        const stepUnits = (speedMps * dtSec) / calibration.metersPerUnit;

        const nowMs = Date.now();
        const isDeviating = nowMs < simDeviationUntilRef.current;

        if (hasSettledAtEndRef.current && !isDeviating) {
          rafId = requestAnimationFrame(step);
          return;
        }

        let curX = simPosRef.current.x;
        let curZ = simPosRef.current.z;
        let headingDeg = simPosRef.current.headingDeg;
        let reachedEnd = false;

        if (isDeviating) {
          wasDeviatingRef.current = true;
          const fixedHeading =
            simDeviationHeadingRef.current ??
            pickCourtyardDeviationHeading(curX, curZ, headingDeg);
          simDeviationHeadingRef.current = fixedHeading;
          const driftAngleRad = (fixedHeading * Math.PI) / 180;
          const dx = Math.sin(driftAngleRad) * stepUnits * 1.45;
          const dz = -Math.cos(driftAngleRad) * stepUnits * 1.45;
          curX = Math.max(-19, Math.min(18, curX + dx));
          curZ = Math.max(-11, Math.min(26, curZ + dz));
          headingDeg = fixedHeading;
        } else {
          if (wasDeviatingRef.current) {
            const syncMatch = mapMatcherRef.current.match(
              curX,
              curZ,
              currentPoints,
              nowMs,
              calibration.metersPerUnit
            );
            simDistanceUnitsRef.current = syncMatch.traveledUnits;
            simDeviationHeadingRef.current = null;
            wasDeviatingRef.current = false;
          }

          simDistanceUnitsRef.current += stepUnits;
          const pose = samplePolylinePoseAtDistance(
            currentPoints,
            simDistanceUnitsRef.current,
            headingDeg
          );
          simDistanceUnitsRef.current = pose.distanceUnits;
          curX = pose.x;
          curZ = pose.z;
          headingDeg = pose.headingDeg;
          reachedEnd = pose.reachedEnd;
        }

        simPosRef.current = { x: curX, z: curZ, headingDeg };

        let routePointsToUse = currentPoints;
        let didReroute = false;
        let match = mapMatcherRef.current.match(
          curX,
          curZ,
          routePointsToUse,
          nowMs,
          calibration.metersPerUnit
        );

        if (match.shouldReroute) {
          simDeviationUntilRef.current = 0; // Stop deviating after triggering reroute
          simDeviationHeadingRef.current = null;
          wasDeviatingRef.current = false;
          hasSettledAtEndRef.current = false;
          const rerouted = computeOutdoorRouteAStar(
            curX,
            curZ,
            targetInfo.buildingCode,
            targetInfo.preferredGate,
            { preferCovered, metersPerUnit: calibration.metersPerUnit }
          );
          routePointsToUse = rerouted.points;
          activeRoutePointsRef.current = rerouted.points;
          activeTargetLabelRef.current = rerouted.targetNode.label;
          const rerouteStartPose = samplePolylinePoseAtDistance(
            rerouted.points,
            0,
            headingDeg
          );
          simDistanceUnitsRef.current = 0;
          curX = rerouted.snappedStart.x;
          curZ = rerouted.snappedStart.z;
          headingDeg = rerouteStartPose.headingDeg;
          simPosRef.current = { x: curX, z: curZ, headingDeg };
          mapMatcherRef.current.reset();
          match = mapMatcherRef.current.match(
            curX,
            curZ,
            routePointsToUse,
            nowMs,
            calibration.metersPerUnit
          );
          didReroute = true;
          triggerHaptic([90, 60, 90]);
        }

        const instruction = computeOutdoorTurnInstruction(
          match.remainingPoints,
          activeTargetLabelRef.current,
          calibration.metersPerUnit
        );

        const rawHandoff = detectNearbyBuildingEntrance(
          match.displayX,
          match.displayZ,
          targetInfo.buildingCode,
          6.2,
          calibration
        );
        const handoff =
          rawHandoff &&
          rawHandoff.buildingCode === targetInfo.buildingCode &&
          (match.remainingMeters <= 8 || reachedEnd)
            ? rawHandoff
            : null;

        if (handoff && !announcedHandoffRef.current) {
          announcedHandoffRef.current = true;
          setPhase('HANDOFF_DOOR');
          triggerHaptic([120, 80, 120]);
        }

        if (reachedEnd && !isDeviating) {
          hasSettledAtEndRef.current = true;
        }

        const simLatLng = world3DToLatLng(match.displayX, match.displayZ, calibration);

        updateLiveFrame({
          userWorldX: match.displayX,
          userWorldZ: match.displayZ,
          userHeadingDeg: headingDeg,
          accuracyMeters: 4,
          speedMps: reachedEnd ? 0 : Number(speedMps.toFixed(1)),
          signalQuality: 'EXCELLENT',
          geofenceStatus: computeCampusGeofenceStatus(
            simLatLng.lat,
            simLatLng.lng,
            calibration
          ),
          routePoints3D: routePointsToUse,
          completedPoints3D: match.completedPoints,
          remainingPoints3D: match.remainingPoints,
          offRouteMeters: match.offRouteDistanceMeters,
          turnInstruction: instruction,
          handoffCandidate: handoff,
          didReroute,
        });
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [
    isOutdoorLiveRunning,
    mode,
    simPaused,
    simSpeedMultiplier,
    preferCovered,
    calibration,
    targetInfo.buildingCode,
    targetInfo.preferredGate,
    updateLiveFrame,
    setPhase,
  ]);

  return null;
}
