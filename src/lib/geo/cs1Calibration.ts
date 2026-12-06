// ============================================================================
// CS1 REAL-WORLD GPS (WGS-84) <-> 3D WORLD COORDINATE CALIBRATION ENGINE
// Trường ĐH Giao thông Vận tải TP.HCM (UTH) - Cơ sở 1 (Số 2 Võ Oanh, Q. Bình Thạnh)
//
// Logic plan:
// 1. Convert WGS-84 (lat, lng) into local tangent-plane ENU meters around campus center.
// 2. Solve 6-parameter 2D Affine matrix [a, b, tx; c, d, tz] using Ordinary Least Squares
//    from >= 3 Ground Control Points (GCPs) measured outdoors, plus compute RMSE in meters.
// 3. Support custom calibrated GCPs saved from /admin?tab=qr (localStorage) with safe
//    fallback to baseline UTH CS1 coordinates so live GPS & simulator work out of the box.
// 4. Provide campus geofence check and nearest building entrance / Gate detection for
//    automatic 3D Outdoor -> 2D Indoor handoff.
// ============================================================================

import { CS1_BUILDING_ENTRANCES } from '@/data/cs1OutdoorRouting';
import type { BuildingBGateId } from '@/data/buildingB2dData';

const EARTH_RADIUS_METERS = 6_378_137;
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

export const CS1_CALIBRATION_STORAGE_KEY = 'uth_cs1_gcp_calibration_v1';

// Approximate center of UTH Cơ sở 1 (Số 2 Võ Oanh, P.25, Q. Bình Thạnh, TP.HCM)
export const CS1_ORIGIN_LAT_LNG = {
  lat: 10.80462,
  lng: 106.71672,
} as const;

// Baseline scale: 1 unit in Three.js CS1 maquette ≈ 1.35 meters real-world
export const DEFAULT_METERS_PER_3D_UNIT = 1.35;

export interface GroundControlPoint {
  id: string;
  label: string;
  description: string;
  worldX: number;
  worldZ: number;
  lat: number | null;
  lng: number | null;
  accuracyMeters?: number;
  sampleCount?: number;
  measuredAt?: string;
  isHoldout?: boolean;
}

export interface AffineCalibrationMatrix {
  originLat: number;
  originLng: number;
  // X_3d = a * E + b * N + tx
  a: number;
  b: number;
  tx: number;
  // Z_3d = c * E + d * N + tz
  c: number;
  d: number;
  tz: number;
  metersPerUnit: number;
  rmseMeters: number;
  holdoutErrorMeters: number | null;
  isFieldCalibrated: boolean;
  gcpCount: number;
}

export interface EnuMeters {
  east: number;
  north: number;
}

export interface WorldPoint2D {
  x: number;
  z: number;
}

export interface CampusGeofenceStatus {
  zone: 'INSIDE_CAMPUS' | 'NEAR_CAMPUS' | 'OUTSIDE_CAMPUS';
  distanceFromCenterMeters: number;
  googleMapsUrl: string;
}

export interface DoorHandoffCandidate {
  buildingCode: 'toa_a' | 'toa_b' | 'toa_c' | 'toa_d' | 'toa_e' | 'toa_f';
  buildingName: string;
  entranceName: string;
  distanceMeters: number;
  suggestedBuildingBGate?: BuildingBGateId;
}

// 8 standardized Ground Control Points for field survey at UTH CS1
export const DEFAULT_CS1_GCP_TEMPLATE: GroundControlPoint[] = [
  {
    id: 'GCP_01',
    label: 'Cổng chính Võ Oanh',
    description: 'Giữa vạch cổng chính mặt tiền đường Võ Oanh (trời thoáng)',
    worldX: 2.0,
    worldZ: 29.0,
    lat: null,
    lng: null,
  },
  {
    id: 'GCP_02',
    label: 'QR 1 • Lối vào A – B',
    description: 'Khu vực lối vào giữa Tòa A và sảnh mái xanh Tòa B',
    worldX: -16.2,
    worldZ: 16.2,
    lat: null,
    lng: null,
  },
  {
    id: 'GCP_03',
    label: 'QR 2 • Sảnh A – E',
    description: 'Khu vực sảnh bậc tam cấp phía Đông giữa Tòa A và Tòa E',
    worldX: 16.8,
    worldZ: 14.5,
    lat: null,
    lng: null,
  },
  {
    id: 'GCP_04',
    label: 'Tâm sân trung tâm',
    description: 'Khoảng trống thoáng giữa sân trung tâm (giữa A–B–C–D)',
    worldX: -1.0,
    worldZ: 2.0,
    lat: null,
    lng: null,
  },
  {
    id: 'GCP_05',
    label: 'Sảnh vào Tòa C',
    description: 'Trước cửa sảnh cánh Đông Tòa Nhà C',
    worldX: 11.0,
    worldZ: 2.2,
    lat: null,
    lng: null,
  },
  {
    id: 'GCP_06',
    label: 'Lối vào sảnh giữa Tòa D',
    description: 'Trước bậc thềm lối vào chính giữa Tòa D',
    worldX: -3.6,
    worldZ: -14.2,
    lat: null,
    lng: null,
  },
  {
    id: 'GCP_07',
    label: 'Góc Tây Bắc Tòa F',
    description: 'Khoảng sân thoáng trước lối vào Tòa F',
    worldX: -16.4,
    worldZ: -12.4,
    lat: null,
    lng: null,
  },
  {
    id: 'GCP_08',
    label: 'Điểm kiểm chứng (B–D)',
    description: 'Điểm Hold-out giữa hành lang ngoài trời Tòa B – D để đo RMSE độc lập',
    worldX: -12.0,
    worldZ: -5.0,
    lat: null,
    lng: null,
    isHoldout: true,
  },
];

// Default baseline affine matrix aligned to CS1 maquette axes:
// +East -> +X (1 / 1.35 units/m), +North -> -Z (-1 / 1.35 units/m)
export const DEFAULT_AFFINE_MATRIX: AffineCalibrationMatrix = {
  originLat: CS1_ORIGIN_LAT_LNG.lat,
  originLng: CS1_ORIGIN_LAT_LNG.lng,
  a: 1 / DEFAULT_METERS_PER_3D_UNIT,
  b: 0,
  tx: -1.0,
  c: 0,
  d: -1 / DEFAULT_METERS_PER_3D_UNIT,
  tz: 2.0,
  metersPerUnit: DEFAULT_METERS_PER_3D_UNIT,
  rmseMeters: 0,
  holdoutErrorMeters: null,
  isFieldCalibrated: false,
  gcpCount: 0,
};

/**
 * Haversine distance in meters between two WGS-84 coordinates.
 */
export function haversineDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const dLat = (lat2 - lat1) * DEG_TO_RAD;
  const dLng = (lng2 - lng1) * DEG_TO_RAD;
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(lat1 * DEG_TO_RAD) * Math.cos(lat2 * DEG_TO_RAD) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Convert WGS-84 (lat, lng) into local tangent-plane East/North meters relative to origin.
 */
export function latLngToEnu(
  lat: number,
  lng: number,
  originLat: number,
  originLng: number
): EnuMeters {
  const cosLat = Math.cos(originLat * DEG_TO_RAD);
  const east = (lng - originLng) * DEG_TO_RAD * EARTH_RADIUS_METERS * cosLat;
  const north = (lat - originLat) * DEG_TO_RAD * EARTH_RADIUS_METERS;
  return { east, north };
}

/**
 * Inverse ENU -> WGS-84.
 */
export function enuToLatLng(
  east: number,
  north: number,
  originLat: number,
  originLng: number
): { lat: number; lng: number } {
  const cosLat = Math.max(0.01, Math.cos(originLat * DEG_TO_RAD));
  const lat = originLat + (north / EARTH_RADIUS_METERS) * RAD_TO_DEG;
  const lng = originLng + (east / (EARTH_RADIUS_METERS * cosLat)) * RAD_TO_DEG;
  return { lat, lng };
}

/**
 * Solve 3x3 linear system A * x = b using Gaussian elimination with partial pivoting.
 */
function solve3x3(mat: number[][], rhs: number[]): [number, number, number] | null {
  const m = mat.map((row, idx) => [...row, rhs[idx]]);

  for (let col = 0; col < 3; col++) {
    let pivotRow = col;
    for (let row = col + 1; row < 3; row++) {
      if (Math.abs(m[row][col]) > Math.abs(m[pivotRow][col])) {
        pivotRow = row;
      }
    }
    if (Math.abs(m[pivotRow][col]) < 1e-10) {
      return null;
    }
    if (pivotRow !== col) {
      const tmp = m[col];
      m[col] = m[pivotRow];
      m[pivotRow] = tmp;
    }
    const pivot = m[col][col];
    for (let k = col; k < 4; k++) {
      m[col][k] /= pivot;
    }
    for (let row = 0; row < 3; row++) {
      if (row === col) continue;
      const factor = m[row][col];
      for (let k = col; k < 4; k++) {
        m[row][k] -= factor * m[col][k];
      }
    }
  }

  return [m[0][3], m[1][3], m[2][3]];
}

/**
 * Fit a 6-parameter 2D Affine transform from measured Ground Control Points via OLS.
 * Requires at least 3 non-collinear non-holdout measured GCPs.
 */
export function solveAffineFromGcps(gcps: GroundControlPoint[]): AffineCalibrationMatrix | null {
  const measured = gcps.filter(
    (p): p is GroundControlPoint & { lat: number; lng: number } =>
      typeof p.lat === 'number' &&
      typeof p.lng === 'number' &&
      Number.isFinite(p.lat) &&
      Number.isFinite(p.lng)
  );

  const trainPoints = measured.filter((p) => !p.isHoldout);
  const fitSet = trainPoints.length >= 3 ? trainPoints : measured;
  if (fitSet.length < 3) return null;

  const originLat = fitSet.reduce((sum, p) => sum + p.lat, 0) / fitSet.length;
  const originLng = fitSet.reduce((sum, p) => sum + p.lng, 0) / fitSet.length;

  // Build normal equations (M^T M) * coeff = M^T y, where row = [E, N, 1]
  const ata = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  const atx = [0, 0, 0];
  const atz = [0, 0, 0];

  const enuPoints = fitSet.map((p) => ({
    ...p,
    ...latLngToEnu(p.lat, p.lng, originLat, originLng),
  }));

  for (const pt of enuPoints) {
    // Down-weight low accuracy readings slightly while preventing zero division
    const weight = pt.accuracyMeters ? 1 / Math.max(4, pt.accuracyMeters) : 1;
    const row = [pt.east, pt.north, 1];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        ata[r][c] += weight * row[r] * row[c];
      }
      atx[r] += weight * row[r] * pt.worldX;
      atz[r] += weight * row[r] * pt.worldZ;
    }
  }

  const xCoeff = solve3x3(ata, atx);
  const zCoeff = solve3x3(ata, atz);
  if (!xCoeff || !zCoeff) return null;

  const [a, b, tx] = xCoeff;
  const [c, d, tz] = zCoeff;

  const scaleX = Math.hypot(a, c);
  const scaleZ = Math.hypot(b, d);
  const avgUnitsPerMeter = (scaleX + scaleZ) / 2;
  const metersPerUnit =
    avgUnitsPerMeter > 0.05 ? 1 / avgUnitsPerMeter : DEFAULT_METERS_PER_3D_UNIT;

  // Compute training RMSE in meters
  let sumSqMeters = 0;
  for (const pt of enuPoints) {
    const predX = a * pt.east + b * pt.north + tx;
    const predZ = c * pt.east + d * pt.north + tz;
    const errUnits = Math.hypot(predX - pt.worldX, predZ - pt.worldZ);
    const errMeters = errUnits * metersPerUnit;
    sumSqMeters += errMeters * errMeters;
  }
  const rmseMeters = Math.sqrt(sumSqMeters / enuPoints.length);

  // Evaluate independent holdout error if available
  const holdoutPoints = measured.filter((p) => p.isHoldout);
  let holdoutErrorMeters: number | null = null;
  if (holdoutPoints.length > 0 && trainPoints.length >= 3) {
    const errs = holdoutPoints.map((hp) => {
      const enu = latLngToEnu(hp.lat, hp.lng, originLat, originLng);
      const predX = a * enu.east + b * enu.north + tx;
      const predZ = c * enu.east + d * enu.north + tz;
      return Math.hypot(predX - hp.worldX, predZ - hp.worldZ) * metersPerUnit;
    });
    holdoutErrorMeters = errs.reduce((s, e) => s + e, 0) / errs.length;
  }

  return {
    originLat,
    originLng,
    a,
    b,
    tx,
    c,
    d,
    tz,
    metersPerUnit,
    rmseMeters: Number(rmseMeters.toFixed(2)),
    holdoutErrorMeters:
      holdoutErrorMeters !== null ? Number(holdoutErrorMeters.toFixed(2)) : null,
    isFieldCalibrated: true,
    gcpCount: measured.length,
  };
}

/**
 * Load saved GCPs from browser localStorage (populated by /admin?tab=qr Calibration Tool).
 */
export function loadStoredGcps(): GroundControlPoint[] {
  if (typeof window === 'undefined') return DEFAULT_CS1_GCP_TEMPLATE;
  try {
    const raw = window.localStorage.getItem(CS1_CALIBRATION_STORAGE_KEY);
    if (!raw) return DEFAULT_CS1_GCP_TEMPLATE;
    const parsed = JSON.parse(raw) as GroundControlPoint[];
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_CS1_GCP_TEMPLATE;
    return parsed;
  } catch {
    return DEFAULT_CS1_GCP_TEMPLATE;
  }
}

export function saveStoredGcps(gcps: GroundControlPoint[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CS1_CALIBRATION_STORAGE_KEY, JSON.stringify(gcps));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Return active Affine calibration matrix (prefers field-calibrated matrix when >= 3 GCPs exist).
 */
export function getActiveCs1Calibration(): AffineCalibrationMatrix {
  const gcps = loadStoredGcps();
  const solved = solveAffineFromGcps(gcps);
  return solved ?? DEFAULT_AFFINE_MATRIX;
}

/**
 * Transform WGS-84 (lat, lng) -> CS1 3D World (X, Z).
 */
export function latLngToWorld3D(
  lat: number,
  lng: number,
  matrix: AffineCalibrationMatrix = getActiveCs1Calibration()
): WorldPoint2D {
  const { east, north } = latLngToEnu(lat, lng, matrix.originLat, matrix.originLng);
  return {
    x: matrix.a * east + matrix.b * north + matrix.tx,
    z: matrix.c * east + matrix.d * north + matrix.tz,
  };
}

/**
 * Inverse transform CS1 3D World (X, Z) -> WGS-84 (lat, lng).
 * Used by Mock Live Simulator to emit realistic WGS-84 coordinates along 3D walkways.
 */
export function world3DToLatLng(
  x: number,
  z: number,
  matrix: AffineCalibrationMatrix = getActiveCs1Calibration()
): { lat: number; lng: number } {
  const det = matrix.a * matrix.d - matrix.b * matrix.c;
  if (Math.abs(det) < 1e-10) {
    return { lat: matrix.originLat, lng: matrix.originLng };
  }
  const dx = x - matrix.tx;
  const dz = z - matrix.tz;
  const east = (matrix.d * dx - matrix.b * dz) / det;
  const north = (-matrix.c * dx + matrix.a * dz) / det;
  return enuToLatLng(east, north, matrix.originLat, matrix.originLng);
}

/**
 * Check whether user is inside UTH CS1 campus geofence (~140m radius).
 */
export function computeCampusGeofenceStatus(
  lat: number,
  lng: number,
  matrix: AffineCalibrationMatrix = getActiveCs1Calibration()
): CampusGeofenceStatus {
  const dist = Math.round(
    haversineDistanceMeters(lat, lng, matrix.originLat, matrix.originLng)
  );
  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${matrix.originLat},${matrix.originLng}&travelmode=walking`;

  if (dist <= 135) {
    return { zone: 'INSIDE_CAMPUS', distanceFromCenterMeters: dist, googleMapsUrl };
  }
  if (dist <= 300) {
    return { zone: 'NEAR_CAMPUS', distanceFromCenterMeters: dist, googleMapsUrl };
  }
  return { zone: 'OUTSIDE_CAMPUS', distanceFromCenterMeters: dist, googleMapsUrl };
}

// Building B has 3 physical gates around its L-shaped footprint in CS1
const BUILDING_B_DOOR_POINTS: Array<{
  gateId: BuildingBGateId;
  name: string;
  x: number;
  z: number;
}> = [
  { gateId: 'gate1_parking', name: 'Cổng 1 Tòa B (Gần Nhà xe • Sảnh mái xanh)', x: -20.4, z: 13.8 },
  { gateId: 'gate2_north_south', name: 'Cổng 2 Tòa B (Nối Khối Bắc – Nam)', x: -20.8, z: 4.5 },
  { gateId: 'gate3_north_east', name: 'Cổng 3 Tòa B (Nối Khối Bắc – Cánh Đông)', x: -16.8, z: -4.2 },
];

/**
 * Detect if user 3D position is within Geofence handoff radius (default 7.5m) of a building entrance.
 */
export function detectNearbyBuildingEntrance(
  worldX: number,
  worldZ: number,
  targetBuildingCode?: string | null,
  radiusMeters = 7.5,
  matrix: AffineCalibrationMatrix = getActiveCs1Calibration()
): DoorHandoffCandidate | null {
  const candidates: DoorHandoffCandidate[] = [];

  const buildingKeys = ['toa_a', 'toa_b', 'toa_c', 'toa_d', 'toa_e', 'toa_f'] as const;

  for (const code of buildingKeys) {
    if (code === 'toa_b') {
      for (const gate of BUILDING_B_DOOR_POINTS) {
        const distM = Math.hypot(worldX - gate.x, worldZ - gate.z) * matrix.metersPerUnit;
        if (distM <= radiusMeters) {
          candidates.push({
            buildingCode: 'toa_b',
            buildingName: 'Tòa Nhà B',
            entranceName: gate.name,
            distanceMeters: Number(distM.toFixed(1)),
            suggestedBuildingBGate: gate.gateId,
          });
        }
      }
      continue;
    }

    const info = CS1_BUILDING_ENTRANCES[code];
    if (!info) continue;
    const distM =
      Math.hypot(worldX - info.coordinates[0], worldZ - info.coordinates[2]) *
      matrix.metersPerUnit;
    if (distM <= radiusMeters) {
      candidates.push({
        buildingCode: code,
        buildingName: info.buildingName,
        entranceName: info.entranceName,
        distanceMeters: Number(distM.toFixed(1)),
      });
    }
  }

  if (candidates.length === 0) return null;

  // Prioritize the active target building if user is within its door geofence
  if (targetBuildingCode) {
    const targetMatches = candidates
      .filter((c) => c.buildingCode === targetBuildingCode)
      .sort((a, b) => a.distanceMeters - b.distanceMeters);
    if (targetMatches.length > 0) {
      return targetMatches[0];
    }
  }

  candidates.sort((a, b) => a.distanceMeters - b.distanceMeters);
  return candidates[0];
}
