// ============================================================================
// 3D OUTDOOR MAP MATCHING & OFF-ROUTE HYSTERESIS ENGINE
//
// Logic plan:
// 1. Project user's filtered (X, Z) onto the active 3D polyline route.
// 2. Hysteresis bands prevent flickering:
//    - <= 6.0m from route: smoothly snap beacon onto route polyline.
//    - 6.0m .. 10.0m: show raw position without triggering reroute yet.
//    - > 10.0m sustained for >= 4.0s: flag `shouldReroute = true`.
// 3. Slice active route into `completedPoints` (dimmed) and `remainingPoints`
//    (highlighted ahead of the user) plus compute remaining distance in meters.
// ============================================================================

import type { Vector3Tuple } from '@/types/navigation';
import { DEFAULT_METERS_PER_3D_UNIT } from '@/lib/geo/cs1Calibration';
import { normalizeDegrees } from '@/lib/geo/headingFusion';

export interface PolylinePose3D {
  x: number;
  z: number;
  headingDeg: number;
  distanceUnits: number;
  totalUnits: number;
  reachedEnd: boolean;
}

/**
 * Sample an exact position & travel heading along a 3D outdoor polyline at `distanceUnits`
 * from the start. Advances seamlessly across all waypoints and 90-degree corners.
 */
export function samplePolylinePoseAtDistance(
  routePoints: Vector3Tuple[],
  distanceUnits: number,
  fallbackHeadingDeg = 0
): PolylinePose3D {
  if (routePoints.length === 0) {
    return {
      x: 0,
      z: 0,
      headingDeg: normalizeDegrees(fallbackHeadingDeg),
      distanceUnits: 0,
      totalUnits: 0,
      reachedEnd: true,
    };
  }

  if (routePoints.length === 1) {
    return {
      x: routePoints[0][0],
      z: routePoints[0][2],
      headingDeg: normalizeDegrees(fallbackHeadingDeg),
      distanceUnits: 0,
      totalUnits: 0,
      reachedEnd: true,
    };
  }

  let totalUnits = 0;
  for (let i = 0; i < routePoints.length - 1; i++) {
    totalUnits += Math.hypot(
      routePoints[i + 1][0] - routePoints[i][0],
      routePoints[i + 1][2] - routePoints[i][2]
    );
  }

  const clampedDist = Math.max(0, Math.min(distanceUnits, totalUnits));
  const reachedEnd = totalUnits <= 1e-4 || distanceUnits >= totalUnits - 1e-3;

  let acc = 0;
  let lastValidHeading = normalizeDegrees(fallbackHeadingDeg);

  for (let i = 0; i < routePoints.length - 1; i++) {
    const [ax, , az] = routePoints[i];
    const [bx, , bz] = routePoints[i + 1];
    const vx = bx - ax;
    const vz = bz - az;
    const segLen = Math.hypot(vx, vz);
    if (segLen < 1e-5) continue;

    lastValidHeading = normalizeDegrees((Math.atan2(vx, -vz) * 180) / Math.PI);

    if (clampedDist <= acc + segLen + 1e-6) {
      const t = Math.max(0, Math.min(1, (clampedDist - acc) / segLen));
      return {
        x: ax + vx * t,
        z: az + vz * t,
        headingDeg: lastValidHeading,
        distanceUnits: clampedDist,
        totalUnits,
        reachedEnd,
      };
    }

    acc += segLen;
  }

  const endPt = routePoints[routePoints.length - 1];
  return {
    x: endPt[0],
    z: endPt[2],
    headingDeg: lastValidHeading,
    distanceUnits: totalUnits,
    totalUnits,
    reachedEnd: true,
  };
}

export interface RouteMatch3DResult {
  displayX: number;
  displayZ: number;
  isSnapped: boolean;
  offRouteDistanceMeters: number;
  shouldReroute: boolean;
  segmentIndex: number;
  remainingMeters: number;
  traveledUnits: number;
  totalUnits: number;
  progressRatio: number; // 0..1
  completedPoints: Vector3Tuple[];
  remainingPoints: Vector3Tuple[];
}

const SNAP_THRESHOLD_METERS = 6.2;
const OFF_ROUTE_THRESHOLD_METERS = 10.0;
const OFF_ROUTE_SUSTAIN_MS = 4000;

export class OutdoorMapMatcher {
  private offRouteSinceMs: number | null = null;

  public reset(): void {
    this.offRouteSinceMs = null;
  }

  public match(
    userX: number,
    userZ: number,
    routePoints: Vector3Tuple[],
    nowMs = Date.now(),
    metersPerUnit = DEFAULT_METERS_PER_3D_UNIT
  ): RouteMatch3DResult {
    if (routePoints.length < 2) {
      return {
        displayX: userX,
        displayZ: userZ,
        isSnapped: false,
        offRouteDistanceMeters: 0,
        shouldReroute: false,
        segmentIndex: 0,
        remainingMeters: 0,
        traveledUnits: 0,
        totalUnits: 0,
        progressRatio: 0,
        completedPoints: [],
        remainingPoints: routePoints,
      };
    }

    let bestSegIdx = 0;
    let bestT = 0;
    let bestX = routePoints[0][0];
    let bestZ = routePoints[0][2];
    let bestDistUnits = Number.POSITIVE_INFINITY;

    const segLengths: number[] = [];
    let totalUnits = 0;

    for (let i = 0; i < routePoints.length - 1; i++) {
      const [ax, , az] = routePoints[i];
      const [bx, , bz] = routePoints[i + 1];
      const abx = bx - ax;
      const abz = bz - az;
      const lenSq = abx * abx + abz * abz;
      const len = Math.sqrt(lenSq);
      segLengths.push(len);
      totalUnits += len;

      const t =
        lenSq > 1e-8
          ? Math.max(0, Math.min(1, ((userX - ax) * abx + (userZ - az) * abz) / lenSq))
          : 0;
      const px = ax + t * abx;
      const pz = az + t * abz;
      const d = Math.hypot(userX - px, userZ - pz);

      // Prefer the forward segment on near-ties at shared corners so progress advances cleanly
      if (d < bestDistUnits - 1e-4 || (Math.abs(d - bestDistUnits) <= 1e-4 && i > bestSegIdx)) {
        bestDistUnits = d;
        bestSegIdx = i;
        bestT = t;
        bestX = px;
        bestZ = pz;
      }
    }

    // Promote corner endpoint (t ≈ 1) onto the start of the outgoing segment
    if (bestT >= 0.999 && bestSegIdx < routePoints.length - 2) {
      bestSegIdx += 1;
      bestT = 0;
      bestX = routePoints[bestSegIdx][0];
      bestZ = routePoints[bestSegIdx][2];
    }

    const offRouteMeters = bestDistUnits * metersPerUnit;
    const isSnapped = offRouteMeters <= SNAP_THRESHOLD_METERS;

    let shouldReroute = false;
    if (offRouteMeters > OFF_ROUTE_THRESHOLD_METERS) {
      if (this.offRouteSinceMs === null) {
        this.offRouteSinceMs = nowMs;
      } else if (nowMs - this.offRouteSinceMs >= OFF_ROUTE_SUSTAIN_MS) {
        shouldReroute = true;
        this.offRouteSinceMs = nowMs; // Reset timer after firing reroute
      }
    } else {
      this.offRouteSinceMs = null;
    }

    // Calculate distance traveled & remaining
    let traveledUnits = 0;
    for (let i = 0; i < bestSegIdx; i++) {
      traveledUnits += segLengths[i];
    }
    traveledUnits += segLengths[bestSegIdx] * bestT;
    const remainingUnits = Math.max(0, totalUnits - traveledUnits);
    const progressRatio = totalUnits > 1e-4 ? Math.min(1, traveledUnits / totalUnits) : 1;

    const splitPoint: Vector3Tuple = [bestX, 0.35, bestZ];
    const segStartPt = routePoints[bestSegIdx];
    const distFromSegStart = Math.hypot(bestX - segStartPt[0], bestZ - segStartPt[2]);
    const completedPoints: Vector3Tuple[] =
      distFromSegStart > 0.05
        ? [...routePoints.slice(0, bestSegIdx + 1), splitPoint]
        : routePoints.slice(0, bestSegIdx + 1);

    const nextCornerPt = routePoints[bestSegIdx + 1];
    const distToNextCorner = Math.hypot(nextCornerPt[0] - bestX, nextCornerPt[2] - bestZ);
    const remainingPoints: Vector3Tuple[] =
      distToNextCorner < 0.05 && bestSegIdx + 2 < routePoints.length
        ? [splitPoint, ...routePoints.slice(bestSegIdx + 2)]
        : [splitPoint, ...routePoints.slice(bestSegIdx + 1)];

    return {
      displayX: isSnapped ? bestX : userX,
      displayZ: isSnapped ? bestZ : userZ,
      isSnapped,
      offRouteDistanceMeters: Number(offRouteMeters.toFixed(1)),
      shouldReroute,
      segmentIndex: bestSegIdx,
      remainingMeters: Math.round(remainingUnits * metersPerUnit),
      traveledUnits,
      totalUnits,
      progressRatio,
      completedPoints,
      remainingPoints,
    };
  }
}
