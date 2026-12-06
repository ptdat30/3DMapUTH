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

export interface RouteMatch3DResult {
  displayX: number;
  displayZ: number;
  isSnapped: boolean;
  offRouteDistanceMeters: number;
  shouldReroute: boolean;
  segmentIndex: number;
  remainingMeters: number;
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

      if (d < bestDistUnits) {
        bestDistUnits = d;
        bestSegIdx = i;
        bestT = t;
        bestX = px;
        bestZ = pz;
      }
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
    const completedPoints: Vector3Tuple[] = [
      ...routePoints.slice(0, bestSegIdx + 1),
      splitPoint,
    ];
    const remainingPoints: Vector3Tuple[] = [
      splitPoint,
      ...routePoints.slice(bestSegIdx + 1),
    ];

    return {
      displayX: isSnapped ? bestX : userX,
      displayZ: isSnapped ? bestZ : userZ,
      isSnapped,
      offRouteDistanceMeters: Number(offRouteMeters.toFixed(1)),
      shouldReroute,
      segmentIndex: bestSegIdx,
      remainingMeters: Math.round(remainingUnits * metersPerUnit),
      progressRatio,
      completedPoints,
      remainingPoints,
    };
  }
}
