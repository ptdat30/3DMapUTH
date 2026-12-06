// ============================================================================
// INDOOR 2D CORRIDOR-CONSTRAINED PDR ENGINE
// Translates real pedestrian footsteps + compass heading into smooth live movement
// along any 2D SVG building floorplan route (BuildingA..F / BuildingK).
//
// Logic plan:
// 1. Each building floorplan defines `pixelsPerMeter` and `mapNorthOffsetDeg`
//    (orientation of real North relative to SVG -Y axis).
// 2. On every detected footstep (`strideMeters ≈ 0.68m`), compare the user's compass
//    direction against the tangent direction of the active SVG route segment:
//    - Aligned (|delta| <= 80 deg): advance dot forward along the corridor.
//    - Reversed (|delta| >= 105 deg): move dot backward & flag `isWalkingWrongWay`.
// 3. Provide instant Zero-Drift Re-Anchor (`projectAnchorOntoRoute2D`) when the user
//    scans a QR code or taps the nearest room sign they just walked past.
// ============================================================================

import { normalizeDegrees, shortestAngleDeltaDeg } from '@/lib/geo/headingFusion';

export interface Point2D {
  x: number;
  y: number;
}

export interface IndoorBuildingCalibration {
  buildingCode: 'toa_a' | 'toa_b' | 'toa_c' | 'toa_d' | 'toa_e' | 'toa_f' | 'toa_k';
  pixelsPerMeter: number;
  mapNorthOffsetDeg: number; // Real-world compass azimuth of SVG "up" (-Y)
}

export const INDOOR_BUILDING_CALIBRATIONS: Record<
  IndoorBuildingCalibration['buildingCode'],
  IndoorBuildingCalibration
> = {
  toa_a: { buildingCode: 'toa_a', pixelsPerMeter: 18.0, mapNorthOffsetDeg: 0 },
  toa_b: { buildingCode: 'toa_b', pixelsPerMeter: 16.5, mapNorthOffsetDeg: 90 },
  toa_c: { buildingCode: 'toa_c', pixelsPerMeter: 16.5, mapNorthOffsetDeg: 270 },
  toa_d: { buildingCode: 'toa_d', pixelsPerMeter: 17.5, mapNorthOffsetDeg: 0 },
  toa_e: { buildingCode: 'toa_e', pixelsPerMeter: 16.0, mapNorthOffsetDeg: 270 },
  toa_f: { buildingCode: 'toa_f', pixelsPerMeter: 17.0, mapNorthOffsetDeg: 0 },
  toa_k: { buildingCode: 'toa_k', pixelsPerMeter: 17.0, mapNorthOffsetDeg: 0 },
};

export interface SampledRoutePose2D {
  x: number;
  y: number;
  tangentSvgAngleDeg: number; // Clockwise from SVG -Y (0 = up, 90 = right, 180 = down, 270 = left)
  segmentIndex: number;
  totalLengthPx: number;
  traveledPx: number;
}

/**
 * Sample position & SVG tangent heading along a 2D polyline at normalized progress t in [0, 1].
 */
export function samplePolyline2D(waypoints: Point2D[], progress: number): SampledRoutePose2D {
  if (waypoints.length === 0) {
    return { x: 0, y: 0, tangentSvgAngleDeg: 0, segmentIndex: 0, totalLengthPx: 0, traveledPx: 0 };
  }
  if (waypoints.length === 1) {
    return {
      x: waypoints[0].x,
      y: waypoints[0].y,
      tangentSvgAngleDeg: 0,
      segmentIndex: 0,
      totalLengthPx: 0,
      traveledPx: 0,
    };
  }

  const clamped = Math.max(0, Math.min(1, progress));
  const segLengths: number[] = [];
  let totalLengthPx = 0;

  for (let i = 0; i < waypoints.length - 1; i++) {
    const len = Math.hypot(waypoints[i + 1].x - waypoints[i].x, waypoints[i + 1].y - waypoints[i].y);
    segLengths.push(len);
    totalLengthPx += len;
  }

  if (totalLengthPx < 1e-4) {
    return {
      x: waypoints[0].x,
      y: waypoints[0].y,
      tangentSvgAngleDeg: 0,
      segmentIndex: 0,
      totalLengthPx: 0,
      traveledPx: 0,
    };
  }

  const targetDist = clamped * totalLengthPx;
  let accum = 0;

  for (let i = 0; i < segLengths.length; i++) {
    const segLen = segLengths[i];
    if (accum + segLen >= targetDist || i === segLengths.length - 1) {
      const localT = segLen > 1e-4 ? Math.max(0, Math.min(1, (targetDist - accum) / segLen)) : 0;
      const a = waypoints[i];
      const b = waypoints[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      // SVG angle clockwise from -Y (Up): atan2(dx, -dy)
      const tangentSvgAngleDeg = normalizeDegrees((Math.atan2(dx, -dy) * 180) / Math.PI);

      return {
        x: a.x + dx * localT,
        y: a.y + dy * localT,
        tangentSvgAngleDeg,
        segmentIndex: i,
        totalLengthPx,
        traveledPx: targetDist,
      };
    }
    accum += segLen;
  }

  const last = waypoints[waypoints.length - 1];
  return {
    x: last.x,
    y: last.y,
    tangentSvgAngleDeg: 0,
    segmentIndex: segLengths.length - 1,
    totalLengthPx,
    traveledPx: totalLengthPx,
  };
}

/**
 * Split SVG polyline into completed path (already walked) and remaining path ahead of user.
 */
export function splitPolyline2D(
  waypoints: Point2D[],
  progress: number
): { completedPathD: string; remainingPathD: string; pose: SampledRoutePose2D } {
  const pose = samplePolyline2D(waypoints, progress);
  if (waypoints.length < 2) {
    return { completedPathD: '', remainingPathD: '', pose };
  }

  const completedPts: Point2D[] = [
    ...waypoints.slice(0, pose.segmentIndex + 1),
    { x: pose.x, y: pose.y },
  ];
  const remainingPts: Point2D[] = [
    { x: pose.x, y: pose.y },
    ...waypoints.slice(pose.segmentIndex + 1),
  ];

  const toPathD = (pts: Point2D[]) =>
    pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

  return {
    completedPathD: toPathD(completedPts),
    remainingPathD: toPathD(remainingPts),
    pose,
  };
}

/**
 * Compute updated progress [0..1] after 1 real pedestrian step along a 2D corridor route.
 */
export function advanceIndoorProgressByStep(params: {
  waypoints: Point2D[];
  currentProgress: number;
  strideMeters: number;
  totalRouteMeters: number;
  compassHeadingDeg: number | null;
  mapNorthOffsetDeg: number;
}): {
  nextProgress: number;
  isWalkingWrongWay: boolean;
  displaySvgHeadingDeg: number;
} {
  const {
    waypoints,
    currentProgress,
    strideMeters,
    totalRouteMeters,
    compassHeadingDeg,
    mapNorthOffsetDeg,
  } = params;

  const pose = samplePolyline2D(waypoints, currentProgress);
  const safeTotalMeters = Math.max(6, totalRouteMeters);
  const deltaProgress = strideMeters / safeTotalMeters;

  // If device has no compass (e.g., desktop or blocked sensor), advance forward cleanly
  if (compassHeadingDeg === null || !Number.isFinite(compassHeadingDeg)) {
    return {
      nextProgress: Math.min(1, currentProgress + deltaProgress),
      isWalkingWrongWay: false,
      displaySvgHeadingDeg: pose.tangentSvgAngleDeg,
    };
  }

  const userSvgHeadingDeg = normalizeDegrees(compassHeadingDeg - mapNorthOffsetDeg);
  const angleError = Math.abs(shortestAngleDeltaDeg(userSvgHeadingDeg, pose.tangentSvgAngleDeg));

  // Reverse movement if user turns around (> 110 deg off corridor direction)
  if (angleError >= 110) {
    return {
      nextProgress: Math.max(0, currentProgress - deltaProgress * 0.85),
      isWalkingWrongWay: true,
      displaySvgHeadingDeg: userSvgHeadingDeg,
    };
  }

  // Forward corridor-constrained step
  const projectionScale = Math.max(0.45, Math.cos((angleError * Math.PI) / 180));
  return {
    nextProgress: Math.min(1, currentProgress + deltaProgress * projectionScale),
    isWalkingWrongWay: false,
    displaySvgHeadingDeg: userSvgHeadingDeg,
  };
}

/**
 * Zero-Drift Re-Anchor: project a known room/QR door point onto the active 2D route
 * so progress snaps instantaneously to 0m error.
 */
export function projectAnchorOntoRoute2D(waypoints: Point2D[], anchor: Point2D): number {
  if (waypoints.length < 2) return 0;

  let totalLen = 0;
  const segLens: number[] = [];
  for (let i = 0; i < waypoints.length - 1; i++) {
    const len = Math.hypot(waypoints[i + 1].x - waypoints[i].x, waypoints[i + 1].y - waypoints[i].y);
    segLens.push(len);
    totalLen += len;
  }
  if (totalLen < 1e-4) return 0;

  let bestDist = Number.POSITIVE_INFINITY;
  let bestTraveled = 0;
  let accum = 0;

  for (let i = 0; i < segLens.length; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const lenSq = abx * abx + aby * aby;
    const t =
      lenSq > 1e-6
        ? Math.max(0, Math.min(1, ((anchor.x - a.x) * abx + (anchor.y - a.y) * aby) / lenSq))
        : 0;
    const px = a.x + abx * t;
    const py = a.y + aby * t;
    const dist = Math.hypot(anchor.x - px, anchor.y - py);
    if (dist < bestDist) {
      bestDist = dist;
      bestTraveled = accum + segLens[i] * t;
    }
    accum += segLens[i];
  }

  return Math.max(0, Math.min(1, bestTraveled / totalLen));
}
