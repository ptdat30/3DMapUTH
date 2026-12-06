// ============================================================================
// UNIFIED TURN-BY-TURN INSTRUCTION ENGINE (3D Outdoor & 2D Indoor)
//
// Logic plan:
// 1. Given the remaining path points from the user's live position and optional
//    landmark labels, compute the immediate next maneuver using signed 2D cross
//    product on the horizontal plane (X East, Z South for 3D; X Right, Y Down for 2D).
// 2. Generate clear Vietnamese navigation cues + short TTS phrases + ETA at 1.25 m/s.
// ============================================================================

import type { Vector3Tuple } from '@/types/navigation';
import { DEFAULT_METERS_PER_3D_UNIT } from '@/lib/geo/cs1Calibration';

export type ManeuverType = 'STRAIGHT' | 'LEFT' | 'RIGHT' | 'UTURN' | 'ARRIVED';

export interface LiveTurnInstruction {
  maneuver: ManeuverType;
  distanceToTurnMeters: number;
  remainingTotalMeters: number;
  etaSeconds: number;
  headline: string;
  subtext: string;
  voicePrompt: string;
}

const WALKING_SPEED_MPS = 1.25;

/**
 * Signed turn angle in degrees on screen/map plane where X goes right and Y/Z goes down/south.
 * Positive angle => RIGHT turn, Negative angle => LEFT turn.
 */
function computeSignedTurnDeg(
  ux: number,
  uy: number,
  vx: number,
  vy: number
): number {
  const cross = ux * vy - uy * vx;
  const dot = ux * vx + uy * vy;
  return (Math.atan2(cross, dot) * 180) / Math.PI;
}

/**
 * Compute live turn-by-turn cue from remaining 3D outdoor waypoints.
 */
export function computeOutdoorTurnInstruction(
  remainingPoints: Vector3Tuple[],
  targetName: string,
  metersPerUnit = DEFAULT_METERS_PER_3D_UNIT,
  nextLandmarkLabel?: string
): LiveTurnInstruction {
  if (remainingPoints.length < 2) {
    return {
      maneuver: 'ARRIVED',
      distanceToTurnMeters: 0,
      remainingTotalMeters: 0,
      etaSeconds: 0,
      headline: `Đã tới ${targetName}`,
      subtext: 'Chuyển sang bản đồ 2D trong nhà để tìm đúng phòng',
      voicePrompt: `Bạn đã tới ${targetName}. Hãy mở bản đồ 2D trong nhà.`,
    };
  }

  let totalUnits = 0;
  for (let i = 0; i < remainingPoints.length - 1; i++) {
    totalUnits += Math.hypot(
      remainingPoints[i + 1][0] - remainingPoints[i][0],
      remainingPoints[i + 1][2] - remainingPoints[i][2]
    );
  }
  const remainingTotalMeters = Math.max(0, Math.round(totalUnits * metersPerUnit));
  const etaSeconds = Math.max(5, Math.round(remainingTotalMeters / WALKING_SPEED_MPS));

  if (remainingTotalMeters <= 6) {
    return {
      maneuver: 'ARRIVED',
      distanceToTurnMeters: remainingTotalMeters,
      remainingTotalMeters,
      etaSeconds,
      headline: `Sắp tới ${targetName}`,
      subtext: `Còn ${remainingTotalMeters}m • Chuẩn bị vào sảnh tòa nhà`,
      voicePrompt: `Bạn sắp tới ${targetName}. Chuẩn bị chuyển sang bản đồ trong nhà.`,
    };
  }

  // Find first meaningful bend ahead (> 25 degrees)
  const [p0x, , p0z] = remainingPoints[0];
  const [p1x, , p1z] = remainingPoints[1];
  let distToTurnUnits = Math.hypot(p1x - p0x, p1z - p0z);
  let maneuver: ManeuverType = 'STRAIGHT';

  for (let i = 1; i < remainingPoints.length - 1; i++) {
    const [ax, , az] = remainingPoints[i - 1];
    const [bx, , bz] = remainingPoints[i];
    const [cx, , cz] = remainingPoints[i + 1];

    const ux = bx - ax;
    const uz = bz - az;
    const vx = cx - bx;
    const vz = cz - bz;

    if (Math.hypot(ux, uz) < 0.3 || Math.hypot(vx, vz) < 0.3) continue;

    const turnDeg = computeSignedTurnDeg(ux, uz, vx, vz);
    if (Math.abs(turnDeg) >= 26) {
      if (Math.abs(turnDeg) >= 145) {
        maneuver = 'UTURN';
      } else {
        // In Three.js XZ (X East, Z South = screen-down), cross(u, v) > 0 is RIGHT turn!
        maneuver = turnDeg > 0 ? 'RIGHT' : 'LEFT';
      }
      break;
    }

    distToTurnUnits += Math.hypot(vx, vz);
  }

  const distToTurnMeters = Math.max(2, Math.round(distToTurnUnits * metersPerUnit));
  const landmarkSuffix = nextLandmarkLabel ? ` tại ${nextLandmarkLabel}` : '';

  if (maneuver === 'LEFT') {
    const headline =
      distToTurnMeters <= 8 ? 'Rẽ trái ngay phía trước' : `Đi thẳng ${distToTurnMeters}m rồi rẽ trái`;
    return {
      maneuver,
      distanceToTurnMeters: distToTurnMeters,
      remainingTotalMeters,
      etaSeconds,
      headline,
      subtext: `Hướng tới ${targetName}${landmarkSuffix}`,
      voicePrompt:
        distToTurnMeters <= 8
          ? `Rẽ trái ngay phía trước${landmarkSuffix}`
          : `Tiếp tục đi thẳng ${distToTurnMeters} mét rồi rẽ trái`,
    };
  }

  if (maneuver === 'RIGHT') {
    const headline =
      distToTurnMeters <= 8 ? 'Rẽ phải ngay phía trước' : `Đi thẳng ${distToTurnMeters}m rồi rẽ phải`;
    return {
      maneuver,
      distanceToTurnMeters: distToTurnMeters,
      remainingTotalMeters,
      etaSeconds,
      headline,
      subtext: `Hướng tới ${targetName}${landmarkSuffix}`,
      voicePrompt:
        distToTurnMeters <= 8
          ? `Rẽ phải ngay phía trước${landmarkSuffix}`
          : `Tiếp tục đi thẳng ${distToTurnMeters} mét rồi rẽ phải`,
    };
  }

  if (maneuver === 'UTURN') {
    return {
      maneuver,
      distanceToTurnMeters: distToTurnMeters,
      remainingTotalMeters,
      etaSeconds,
      headline: 'Quay đầu lại theo lộ trình',
      subtext: `Còn ${remainingTotalMeters}m tới ${targetName}`,
      voicePrompt: 'Hãy quay đầu lại để đi đúng hướng.',
    };
  }

  return {
    maneuver: 'STRAIGHT',
    distanceToTurnMeters: remainingTotalMeters,
    remainingTotalMeters,
    etaSeconds,
    headline: `Đi thẳng ${remainingTotalMeters}m tới ${targetName}`,
    subtext: `Dự kiến ${Math.max(1, Math.ceil(etaSeconds / 60))} phút đi bộ`,
    voicePrompt: `Đi thẳng ${remainingTotalMeters} mét tới ${targetName}`,
  };
}
