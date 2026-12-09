// ============================================================================
// UTH Indoor Wayfinding 2D System - Tòa F (Building F - Cơ sở 1)
// Data Single Source of Truth - 7 Tầng (Tầng Trệt → Tầng 6)
// ============================================================================

export type BuildingFFloor =
  | 'ground'
  | 'floor1'
  | 'floor2'
  | 'floor3'
  | 'floor4'
  | 'floor5'
  | 'floor6';

export type RoomFCategory =
  | 'classroom'
  | 'canteen'
  | 'stairs'
  | 'elevator'
  | 'restroom';

export interface RoomFInfo {
  id: string;
  code: string;
  name: string;
  shortBadge: string;
  floor: BuildingFFloor;
  floorLabel: string;
  category: RoomFCategory;
  description: string;
  nearestAccess: string;
  coords: {
    x: number;
    y: number;
    width: number;
    height: number;
    doors?: Array<{ x: number; y: number; side: 'top' | 'bottom' | 'left' }>;
  };
}

export const FLOOR_F_INFO: Record<
  BuildingFFloor,
  { label: string; shortLabel: string; level: number }
> = {
  ground: { label: 'Tầng Trệt', shortLabel: 'Trệt', level: 0 },
  floor1: { label: 'Tầng 1', shortLabel: 'T1', level: 1 },
  floor2: { label: 'Tầng 2', shortLabel: 'T2', level: 2 },
  floor3: { label: 'Tầng 3', shortLabel: 'T3', level: 3 },
  floor4: { label: 'Tầng 4', shortLabel: 'T4', level: 4 },
  floor5: { label: 'Tầng 5', shortLabel: 'T5', level: 5 },
  floor6: { label: 'Tầng 6', shortLabel: 'T6', level: 6 },
};

export const FLOOR_F_ORDER: BuildingFFloor[] = [
  'ground',
  'floor1',
  'floor2',
  'floor3',
  'floor4',
  'floor5',
  'floor6',
];

export const FLOOR_F_IMAGE_MAP: Record<BuildingFFloor, string> = {
  ground: '/toaf/2d/tret.png',
  floor1: '/toaf/2d/tang1.png',
  floor2: '/toaf/2d/tang2.png',
  floor3: '/toaf/2d/tang3.png',
  floor4: '/toaf/2d/tang4.png',
  floor5: '/toaf/2d/tang5.png',
  floor6: '/toaf/2d/tang6.png',
};

// Build modular floor rooms matching the exact 2D architectural drawings in 2Dmap/ToaF/
function buildFloorRooms(): Record<string, RoomFInfo> {
  const rooms: Record<string, RoomFInfo> = {};

  // ---- TẦNG TRỆT (viewBox: 0 0 1080 540) ----
  // Top canteen zone + middle row (WC, CT1, F.001, F.002, F.003, CT2) + bottom corridor & elevator
  const gY = 148;
  const gH = 228;

  rooms['f_tret_canteen'] = {
    id: 'f_tret_canteen',
    code: 'Căn tin',
    name: 'Khu Căn tin Tòa F',
    shortBadge: 'CTIN',
    floor: 'ground',
    floorLabel: 'Tầng Trệt',
    category: 'canteen',
    description: 'Khu vực căn tin phục vụ sinh viên phía sau Tòa F',
    nearestAccess: 'CT1 / CT2',
    coords: { x: 26, y: 26, width: 924, height: 112 },
  };

  rooms['f_tret_wc'] = {
    id: 'f_tret_wc',
    code: 'WC',
    name: 'Nhà vệ sinh (Tầng Trệt)',
    shortBadge: 'WC',
    floor: 'ground',
    floorLabel: 'Tầng Trệt',
    category: 'restroom',
    description: 'Khu vệ sinh Nam/Nữ phía trái Tòa F',
    nearestAccess: 'CT1',
    coords: { x: 26, y: gY, width: 88, height: gH },
  };

  rooms['f_tret_ct1'] = {
    id: 'f_tret_ct1',
    code: 'CT1',
    name: 'Cầu thang bộ 1 (Trái)',
    shortBadge: 'CT1',
    floor: 'ground',
    floorLabel: 'Tầng Trệt',
    category: 'stairs',
    description: 'Cầu thang bộ phía Tây kết nối Tầng Trệt lên Tầng 6',
    nearestAccess: 'CT1',
    coords: { x: 118, y: gY, width: 82, height: gH },
  };

  rooms['f_001'] = {
    id: 'f_001',
    code: 'F.001',
    name: 'F.001 – Nhà ăn',
    shortBadge: 'F.001',
    floor: 'ground',
    floorLabel: 'Tầng Trệt',
    category: 'canteen',
    description: 'Khu nhà ăn F.001 tầng trệt Tòa F',
    nearestAccess: 'CT1',
    coords: {
      x: 204,
      y: gY,
      width: 214,
      height: gH,
      doors: [
        { x: 356, y: gY, side: 'top' },
        { x: 356, y: gY + gH, side: 'bottom' },
      ],
    },
  };

  rooms['f_002'] = {
    id: 'f_002',
    code: 'F.002',
    name: 'F.002 – Nhà ăn',
    shortBadge: 'F.002',
    floor: 'ground',
    floorLabel: 'Tầng Trệt',
    category: 'canteen',
    description: 'Khu nhà ăn F.002 (gian giữa) tầng trệt Tòa F',
    nearestAccess: 'CT1 / CT2',
    coords: {
      x: 424,
      y: gY,
      width: 214,
      height: gH,
      doors: [
        { x: 576, y: gY, side: 'top' },
        { x: 576, y: gY + gH, side: 'bottom' },
      ],
    },
  };

  rooms['f_003'] = {
    id: 'f_003',
    code: 'F.003',
    name: 'F.003 – Nhà ăn',
    shortBadge: 'F.003',
    floor: 'ground',
    floorLabel: 'Tầng Trệt',
    category: 'canteen',
    description: 'Khu nhà ăn F.003 (gian phải) tầng trệt Tòa F',
    nearestAccess: 'CT2 / Thang máy',
    coords: {
      x: 644,
      y: gY,
      width: 214,
      height: gH,
      doors: [
        { x: 700, y: gY, side: 'top' },
        { x: 794, y: gY + gH, side: 'bottom' },
      ],
    },
  };

  rooms['f_tret_ct2'] = {
    id: 'f_tret_ct2',
    code: 'CT2',
    name: 'Cầu thang bộ 2 (Phải)',
    shortBadge: 'CT2',
    floor: 'ground',
    floorLabel: 'Tầng Trệt',
    category: 'stairs',
    description: 'Cầu thang bộ phía Đông gần thang máy, lên Tầng 1 – 6',
    nearestAccess: 'CT2',
    coords: { x: 864, y: gY, width: 86, height: 176 },
  };

  rooms['f_tret_tm'] = {
    id: 'f_tret_tm',
    code: 'TM',
    name: 'Thang máy Tòa F',
    shortBadge: 'TM',
    floor: 'ground',
    floorLabel: 'Tầng Trệt',
    category: 'elevator',
    description: 'Thang máy Tòa F tại góc phải hành lang (kết nối Trệt → Tầng 6)',
    nearestAccess: 'Thang máy',
    coords: { x: 960, y: 400, width: 92, height: 92 },
  };

  // ---- TẦNG 1 → TẦNG 6 (viewBox: 0 0 1080 430) ----
  const upperFloors: Array<{ key: BuildingFFloor; level: number }> = [
    { key: 'floor1', level: 1 },
    { key: 'floor2', level: 2 },
    { key: 'floor3', level: 3 },
    { key: 'floor4', level: 4 },
    { key: 'floor5', level: 5 },
    { key: 'floor6', level: 6 },
  ];

  const uY = 30;
  const uH = 228;

  for (const { key, level } of upperFloors) {
    const floorLabel = `Tầng ${level}`;

    rooms[`f_${level}_wc`] = {
      id: `f_${level}_wc`,
      code: 'WC',
      name: `Nhà vệ sinh (${floorLabel})`,
      shortBadge: 'WC',
      floor: key,
      floorLabel,
      category: 'restroom',
      description: `Khu vệ sinh Nam/Nữ ${floorLabel} Tòa F`,
      nearestAccess: 'CT1',
      coords: { x: 26, y: uY, width: 88, height: uH },
    };

    rooms[`f_${level}_ct1`] = {
      id: `f_${level}_ct1`,
      code: 'CT1',
      name: `Cầu thang bộ 1 (${floorLabel})`,
      shortBadge: 'CT1',
      floor: key,
      floorLabel,
      category: 'stairs',
      description: `Cầu thang bộ phía trái ${floorLabel} Tòa F`,
      nearestAccess: 'CT1',
      coords: { x: 118, y: uY, width: 82, height: 172 },
    };

    const roomDefs = [
      { suffix: '01', x: 204, nearest: 'CT1' },
      { suffix: '02', x: 424, nearest: 'CT1 / CT2' },
      { suffix: '03', x: 644, nearest: 'CT2 / Thang máy' },
    ];

    for (const def of roomDefs) {
      const code = `F.${level}${def.suffix}`;
      rooms[`f_${level}${def.suffix}`] = {
        id: `f_${level}${def.suffix}`,
        code,
        name: `Phòng ${code}`,
        shortBadge: code,
        floor: key,
        floorLabel,
        category: 'classroom',
        description: `Phòng học ${code} tại ${floorLabel}, Tòa Nhà F (Cơ sở 1)`,
        nearestAccess: def.nearest,
        coords: {
          x: def.x,
          y: uY,
          width: 214,
          height: uH,
          doors: [
            { x: def.x + 64, y: uY + uH, side: 'bottom' },
            { x: def.x + 150, y: uY + uH, side: 'bottom' },
          ],
        },
      };
    }

    rooms[`f_${level}_ct2`] = {
      id: `f_${level}_ct2`,
      code: 'CT2',
      name: `Cầu thang bộ 2 (${floorLabel})`,
      shortBadge: 'CT2',
      floor: key,
      floorLabel,
      category: 'stairs',
      description: `Cầu thang bộ phía phải ${floorLabel} Tòa F (gần thang máy)`,
      nearestAccess: 'CT2',
      coords: { x: 864, y: uY, width: 86, height: 172 },
    };

    rooms[`f_${level}_tm`] = {
      id: `f_${level}_tm`,
      code: 'TM',
      name: `Thang máy (${floorLabel})`,
      shortBadge: 'TM',
      floor: key,
      floorLabel,
      category: 'elevator',
      description: `Thang máy Tòa F tại góc phải hành lang ${floorLabel}`,
      nearestAccess: 'Thang máy',
      coords: { x: 960, y: 294, width: 92, height: 92 },
    };
  }

  return rooms;
}

export const TOA_F_ROOMS: Record<string, RoomFInfo> = buildFloorRooms();

export function normalizeBuildingFRoomCode(rawCode: string): string {
  const cleaned = rawCode.trim().toUpperCase();
  if (cleaned.includes('.')) return cleaned;
  if (/^F\d/.test(cleaned)) {
    return `F.${cleaned.slice(1)}`;
  }
  return cleaned;
}

export function getRoomFByCode(rawCode: string): RoomFInfo | undefined {
  const cleaned = rawCode.trim().toUpperCase();
  const wcMatch = /^WC-F-T([0-6])$/.exec(cleaned);
  if (wcMatch) {
    const id = wcMatch[1] === '0' ? 'f_tret_wc' : `f_${wcMatch[1]}_wc`;
    if (TOA_F_ROOMS[id]) return TOA_F_ROOMS[id];
  }
  const normalized = normalizeBuildingFRoomCode(cleaned);
  return Object.values(TOA_F_ROOMS).find(
    (room) => room.code.toUpperCase() === normalized || room.code.toUpperCase() === cleaned
  );
}

export function searchRoomsF(query: string): RoomFInfo[] {
  const q = query.trim().toLowerCase();
  if (!q) return Object.values(TOA_F_ROOMS);
  const normalizedQ = q.replace(/^f(\d)/, 'f.$1');
  return Object.values(TOA_F_ROOMS).filter(
    (room) =>
      room.code.toLowerCase().includes(q) ||
      room.code.toLowerCase().includes(normalizedQ) ||
      room.name.toLowerCase().includes(q) ||
      room.floorLabel.toLowerCase().includes(q)
  );
}
