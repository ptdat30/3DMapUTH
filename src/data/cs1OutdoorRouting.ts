import { NavigationStep, QrNodeData, RoomData, Vector3Tuple } from '@/types/navigation';
import {
  BUILDING_B_GATES,
  BuildingBGateId,
  getRecommendedGateForPart,
  getRoomByCode,
} from '@/data/buildingB2dData';
import {
  BuildingEntrancePoint,
  CS1_BUILDINGS_LAYOUT,
} from '@/data/cs1Layout';

/**
 * ============================================================================
 * CS1 OUTDOOR QR STATIONS & BUILDING ENTRANCE ROUTING ENGINE
 * ============================================================================
 * 2 physical QR stations marked by user on CS1 campus:
 *   - QR 1 (cs1_qr_1): Trước cửa phòng B.301A (Tầng 3 • Khối Nam Tòa B, cạnh CT1)
 *   - QR 2 (cs1_qr_2): Khu vực sảnh bậc tam cấp phía Đông (Tòa A – Tòa E)
 */

export interface BuildingEntranceInfo {
  buildingCode: string;
  buildingName: string;
  entranceName: string;
  coordinates: Vector3Tuple;
  entrances: BuildingEntrancePoint[];
  cameraPos: Vector3Tuple;
  has2DMap: boolean;
}

function getLayoutEntrances(code: string): BuildingEntrancePoint[] {
  return CS1_BUILDINGS_LAYOUT.find((b) => b.code === code)?.entrances ?? [];
}

export const CS1_QR_STATIONS: QrNodeData[] = [
  {
    id: 'qr_cs1_pos_1',
    code: 'cs1_qr_1',
    name: 'QR 1 • Trước cửa B.301A (T3 • Tòa B)',
    campusId: 'campus_cs1',
    buildingId: 'bld_toa_b',
    buildingCode: 'toa_b',
    floorLevel: 3,
    roomCode: 'B.301A',
    // Đặt biểu tượng 3D dưới mặt đất ngay trước cửa sảnh mái xanh Cổng 1 Tòa B (cạnh CT1 dẫn lên B.301A), thấy trọn vòng tròn
    coordinates: [-20.6, 0.25, 17.0],
    initialCameraPos: [-5, 22, 35],
    initialCameraTarget: [-20.6, 2.0, 17.0],
  },
  {
    id: 'qr_cs1_pos_2',
    code: 'cs1_qr_2',
    name: 'QR 2 • Sảnh Trung Tâm (Tòa A – E)',
    campusId: 'campus_cs1',
    buildingId: null,
    floorLevel: null,
    coordinates: [16.8, 0.25, 14.5],
    initialCameraPos: [28, 24, 32],
    initialCameraTarget: [10, 2, 6],
  },
];

export const CS1_BUILDING_ENTRANCES: Record<string, BuildingEntranceInfo> = {
  toa_a: {
    buildingCode: 'toa_a',
    buildingName: 'Tòa Nhà A',
    entranceName: 'Cổng Nam / Bắc Tòa Nhà A',
    coordinates: getLayoutEntrances('toa_a')[1]?.coordinates ?? [2.0, 0.35, 13.1],
    entrances: getLayoutEntrances('toa_a'),
    cameraPos: [2, 20, 28],
    has2DMap: true,
  },
  toa_b: {
    buildingCode: 'toa_b',
    buildingName: 'Tòa Nhà B',
    entranceName: 'Cổng 1 Tòa B (Sảnh mái xanh Nam • Cầu thang CT1)',
    coordinates: getLayoutEntrances('toa_b')[0]?.coordinates ?? [-20.0, 0.35, 18.2],
    entrances: getLayoutEntrances('toa_b'),
    cameraPos: [-6, 22, 28],
    has2DMap: true,
  },
  toa_c: {
    buildingCode: 'toa_c',
    buildingName: 'Tòa Nhà C',
    entranceName: 'Cổng 3 Tòa C (Sảnh cánh Đông • Đầu Nam)',
    coordinates: getLayoutEntrances('toa_c')[2]?.coordinates ?? [11.8, 0.35, 9.2],
    entrances: getLayoutEntrances('toa_c'),
    cameraPos: [22, 22, 18],
    has2DMap: true,
  },
  toa_d: {
    buildingCode: 'toa_d',
    buildingName: 'Tòa Nhà D',
    entranceName: 'Sảnh chính tầng trệt Tòa Nhà D',
    coordinates: getLayoutEntrances('toa_d')[0]?.coordinates ?? [-3.6, 0.35, -12.9],
    entrances: getLayoutEntrances('toa_d'),
    cameraPos: [10, 26, 8],
    has2DMap: true,
  },
  toa_e: {
    buildingCode: 'toa_e',
    buildingName: 'Tòa Nhà E',
    entranceName: 'Cổng Nam Tòa Nhà E (Mặt Tây gần sảnh A–E)',
    coordinates: getLayoutEntrances('toa_e')[1]?.coordinates ?? [22.7, 0.35, 20.5],
    entrances: getLayoutEntrances('toa_e'),
    cameraPos: [30, 20, 26],
    has2DMap: true,
  },
  toa_f: {
    buildingCode: 'toa_f',
    buildingName: 'Tòa Nhà F',
    entranceName: 'Cổng chân Tháp đồng hồ Tòa F (Phía Đông gần Tòa D)',
    coordinates: getLayoutEntrances('toa_f')[0]?.coordinates ?? [-9.1, 0.35, -14.2],
    entrances: getLayoutEntrances('toa_f'),
    cameraPos: [-4, 26, 8],
    has2DMap: true,
  },
};

/**
 * Pick the nearest real entrance of a target building from an origin (X, Z) point.
 * For Building B with a known target room gate, honors the room's closest gate first.
 */
export function selectBestBuildingEntrance(
  originX: number,
  originZ: number,
  buildingCode: string,
  preferredBuildingBGate?: BuildingBGateId
): BuildingEntrancePoint | null {
  const info = CS1_BUILDING_ENTRANCES[buildingCode];
  if (!info || info.entrances.length === 0) return null;

  if (buildingCode === 'toa_b' && preferredBuildingBGate) {
    const matchedGate = info.entrances.find((e) => e.buildingBGate === preferredBuildingBGate);
    if (matchedGate) return matchedGate;
  }

  let best = info.entrances[0];
  let bestDist = Math.hypot(best.x - originX, best.z - originZ);
  for (let i = 1; i < info.entrances.length; i++) {
    const candidate = info.entrances[i];
    const d = Math.hypot(candidate.x - originX, candidate.z - originZ);
    if (d < bestDist) {
      bestDist = d;
      best = candidate;
    }
  }
  return best;
}

// Normalize room codes between CS1 search data ("B301", "B003") and BuildingB2DNavigator ("B.301", "B.003")
export function normalizeBuildingBRoomCode(rawCode: string): string {
  const cleaned = rawCode.trim().toUpperCase();
  if (cleaned.includes('.')) return cleaned;
  if (/^B\d/.test(cleaned)) {
    return `B.${cleaned.slice(1)}`;
  }
  return cleaned;
}

function calcPathDistanceMeters(points: Vector3Tuple[]): number {
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const dx = points[i + 1][0] - points[i][0];
    const dz = points[i + 1][2] - points[i][2];
    total += Math.hypot(dx, dz);
  }
  return Math.max(8, Math.round(total * 1.35));
}

/**
 * Compute clean courtyard walkway path from a scanned QR station to target building entrance.
 */
function buildWalkwayPoints(origin: Vector3Tuple, entrance: Vector3Tuple, targetCode: string): Vector3Tuple[] {
  const y = 0.4;
  const start: Vector3Tuple = [origin[0], y, origin[2]];
  const end: Vector3Tuple = [entrance[0], y, entrance[2]];

  const directDist = Math.hypot(end[0] - start[0], end[2] - start[2]);
  if (directDist <= 8.5) {
    return [start, end];
  }

  // Courtyard central walkway corridor (Z = 10.5 runs cleanly in front of Tòa A between B and E)
  const midSouthZ = 10.5;
  const points: Vector3Tuple[] = [start];

  if (targetCode === 'toa_b' || targetCode === 'toa_a' || targetCode === 'toa_e') {
    points.push([start[0], y, midSouthZ]);
    points.push([end[0], y, midSouthZ]);
    points.push(end);
    return points;
  }

  // Going deeper north into campus (Tòa C, Tòa D, Tòa F) via central courtyard spine X = -3.0 or X = 8.0
  const spineX = targetCode === 'toa_c' ? 8.5 : -3.5;
  points.push([start[0], y, midSouthZ]);
  points.push([spineX, y, midSouthZ]);
  points.push([spineX, y, end[2] + 3.0]);
  points.push(end);
  return points;
}

/**
 * Outdoor exit coordinates for QR 1 (B.301A, Tầng 3 Tòa B -> xuống CT1 -> ra Cổng 1 Tòa B).
 */
export const QR1_OUTDOOR_EXIT_COORDS: Vector3Tuple = [-20.0, 0.35, 18.2];

/**
 * Helper to detect if a QR node is QR 1 (placed in front of room B.301A, Floor 3, Building B).
 */
export function isQr1AtB301A(qr: QrNodeData | null | undefined): boolean {
  return qr?.code === 'cs1_qr_1';
}

/**
 * Resolve the outdoor 3D starting point (X, Z) when launching GPS/Demo outdoor navigation from a QR station.
 * For QR 1 (inside Tòa B Tầng 3, trước cửa B.301A), outdoor walking starts at Cổng 1 Tòa B (foot of CT1).
 */
export function getQrOutdoorStartPoint(qr: QrNodeData | null | undefined): { x: number; z: number } {
  if (!qr) return { x: 2.0, z: 29.0 };
  if (isQr1AtB301A(qr)) {
    return { x: QR1_OUTDOOR_EXIT_COORDS[0], z: QR1_OUTDOOR_EXIT_COORDS[2] };
  }
  return { x: qr.coordinates[0], z: qr.coordinates[2] };
}

/**
 * Build navigation steps from the active QR station to the target room in CS1.
 * Handles QR 1 (located inside Building B, Floor 3, in front of room B.301A) with
 * indoor-aware routing for same-floor, other-floor in Building B, and inter-building trips.
 */
export function buildCs1OutdoorRoute(
  originQr: QrNodeData | null,
  targetRoom: RoomData
): NavigationStep[] {
  const buildingCode = targetRoom.buildingCode ?? 'toa_b';
  const entrance = CS1_BUILDING_ENTRANCES[buildingCode] ?? CS1_BUILDING_ENTRANCES.toa_b;
  const targetFloor = targetRoom.floorLevel ?? 0;
  const floorLabel = targetFloor === 0 ? 'Tầng Trệt' : `Tầng ${targetFloor}`;

  let gateHint = '';
  let preferredGateB: BuildingBGateId | undefined;
  let matchedRoomB: ReturnType<typeof getRoomByCode> | undefined;
  if (buildingCode === 'toa_b') {
    matchedRoomB = getRoomByCode(targetRoom.code);
    if (matchedRoomB) {
      preferredGateB = getRecommendedGateForPart(matchedRoomB.part);
      const recGate = BUILDING_B_GATES[preferredGateB];
      gateHint = ` • Thuộc ${matchedRoomB.partLabel}, gần ${recGate.name}`;
    }
  }

  // ==========================================================================
  // SPECIAL ROUTING FOR QR 1 (Trước cửa phòng B.301A • Tầng 3 • Tòa B)
  // ==========================================================================
  if (isQr1AtB301A(originQr)) {
    const normalizedTargetB = normalizeBuildingBRoomCode(targetRoom.code);

    // Case 1: Target is room B.301A itself
    if (buildingCode === 'toa_b' && normalizedTargetB === 'B.301A') {
      return [
        {
          id: `qr1_arrived_b301a`,
          stepOrder: 1,
          stage: 'INDOOR',
          instruction: 'Bạn đang đứng ngay trước cửa phòng B.301A (Tầng 3 • Tòa B)',
          subText:
            'Mã QR 1 đặt ngay trước cửa Trung tâm Thông tin – Thư viện B.301A. Bước thẳng vào cửa phòng hoặc mở bản đồ 2D để xem vị trí.',
          directionType: 'ARRIVED',
          viewMode: 'OVERALL_CAMPUS',
          buildingCode: 'toa_b',
          floorLevel: 3,
          pathPoints: [],
          cameraPos: [-5, 22, 38],
          cameraTarget: [-20.8, 5.0, 20.0],
          distanceMeters: 2,
        },
      ];
    }

    // Case 2: Target is another room on Tầng 3 of Tòa B (same floor as QR 1)
    if (buildingCode === 'toa_b' && targetFloor === 3) {
      const partSuffix = matchedRoomB ? ` (${matchedRoomB.partLabel})` : '';
      return [
        {
          id: `qr1_same_floor_${targetRoom.code}`,
          stepOrder: 1,
          stage: 'INDOOR',
          instruction: `Từ QR 1 (trước B.301A • Tầng 3), đi dọc hành lang tới ${targetRoom.code}`,
          subText: `Cùng Tầng 3 Tòa B${partSuffix} • Không cần đổi tầng. Mở bản đồ 2D để xem đường đi trực tiếp từ QR 1.`,
          directionType: 'STRAIGHT',
          viewMode: 'OVERALL_CAMPUS',
          buildingCode: 'toa_b',
          floorLevel: 3,
          pathPoints: [],
          cameraPos: [-6, 24, 38],
          cameraTarget: [-18.9, 5.0, 10.0],
        },
      ];
    }

    // Case 3: Target is on another floor (Trệt / Tầng 1 / Tầng 2) of Tòa B
    if (buildingCode === 'toa_b') {
      const partSuffix = matchedRoomB ? ` • ${matchedRoomB.partLabel}` : '';
      return [
        {
          id: `qr1_stairs_down_${targetRoom.code}`,
          stepOrder: 1,
          stage: 'INDOOR',
          instruction: `Từ QR 1 (trước B.301A • Tầng 3), xuống Cầu Thang 1 (CT1) tới ${floorLabel}`,
          subText: `Phòng ${targetRoom.code} ở ${floorLabel} Tòa B${partSuffix}. Cầu Thang 1 nằm ngay bên phải cửa B.301A.`,
          directionType: 'STAIRS_DOWN',
          viewMode: 'OVERALL_CAMPUS',
          buildingCode: 'toa_b',
          floorLevel: targetFloor,
          pathPoints: [],
          cameraPos: [-6, 22, 36],
          cameraTarget: [-20.0, 3.5, 18.2],
        },
      ];
    }

    // Case 4: Target is in ANOTHER building of CS1 (Tòa A, C, D, E, F)
    // Keep 1 clean step so Dẫn đường 3D Live / Đi thử 3D → 2D / AR / Mở 2D appear immediately
    const bestDoorFromB = selectBestBuildingEntrance(
      QR1_OUTDOOR_EXIT_COORDS[0],
      QR1_OUTDOOR_EXIT_COORDS[2],
      buildingCode
    );
    const doorCoordFromB: Vector3Tuple = bestDoorFromB?.coordinates ?? entrance.coordinates;

    return [
      {
        id: `highlight_building_${buildingCode}_${targetRoom.code}`,
        stepOrder: 1,
        stage: 'OUTDOOR',
        instruction: `Từ QR 1 (B.301A • T3 Tòa B), xuống CT1 ra Cổng 1 → tới ${bestDoorFromB ? bestDoorFromB.name : entrance.buildingName}`,
        subText: `Xuống Cầu Thang 1 cạnh B.301A ra Cổng 1 Tòa B rồi đi qua sân. Phòng ${targetRoom.code} ở ${floorLabel}.`,
        directionType: 'ARRIVED',
        viewMode: 'OVERALL_CAMPUS',
        buildingCode,
        floorLevel: targetRoom.floorLevel,
        pathPoints: [],
        cameraPos: entrance.cameraPos,
        cameraTarget: doorCoordFromB,
      },
    ];
  }

  const originX = originQr?.coordinates[0] ?? 2.0;
  const originZ = originQr?.coordinates[2] ?? 29.0;
  const bestDoor = selectBestBuildingEntrance(originX, originZ, buildingCode, preferredGateB);
  const doorCoord: Vector3Tuple = bestDoor?.coordinates ?? entrance.coordinates;
  const isQr2 = originQr?.code === 'cs1_qr_2';
  const targetLabel = bestDoor ? bestDoor.name : entrance.buildingName;

  return [
    {
      id: `highlight_building_${buildingCode}_${targetRoom.code}`,
      stepOrder: 1,
      stage: 'OUTDOOR',
      instruction: isQr2
        ? `Từ QR 2 (Sảnh Tòa A – E) → tới ${targetLabel}`
        : `Hãy di chuyển tới ${targetLabel}`,
      subText: `Phòng ${targetRoom.code} nằm ở ${floorLabel}${gateHint}.`,
      directionType: 'ARRIVED',
      viewMode: 'OVERALL_CAMPUS',
      buildingCode,
      floorLevel: targetRoom.floorLevel,
      pathPoints: [],
      cameraPos: entrance.cameraPos,
      cameraTarget: doorCoord,
    },
  ];
}
