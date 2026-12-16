// ============================================================================
// UTH Indoor Wayfinding 2D System - Tòa C (Building C - Cơ sở 1)
// Data Single Source of Truth - 4 Tầng (Trệt → Tầng 3, Kiến trúc chữ L ngược)
// ============================================================================

export type BuildingCFloor = 'ground' | 'floor1' | 'floor2' | 'floor3';

export type RoomCCategory = 'classroom' | 'stairs' | 'restroom';

export interface RoomCInfo {
  id: string;
  code: string;
  name: string;
  shortBadge: string;
  floor: BuildingCFloor;
  floorLabel: string;
  category: RoomCCategory;
  description: string;
  nearestAccess: string;
  coords: {
    x: number;
    y: number;
    width: number;
    height: number;
    doors?: Array<{ x: number; y: number; side: 'bottom' | 'right' }>;
  };
}

export const FLOOR_C_INFO: Record<
  BuildingCFloor,
  { label: string; shortLabel: string; level: number }
> = {
  ground: { label: 'Tầng Trệt', shortLabel: 'Trệt', level: 0 },
  floor1: { label: 'Tầng 1', shortLabel: 'T1', level: 1 },
  floor2: { label: 'Tầng 2', shortLabel: 'T2', level: 2 },
  floor3: { label: 'Tầng 3', shortLabel: 'T3', level: 3 },
};

export const FLOOR_C_ORDER: BuildingCFloor[] = ['ground', 'floor1', 'floor2', 'floor3'];

export const FLOOR_C_IMAGE_MAP: Record<BuildingCFloor, string> = {
  ground: '/toac/2d/tret.png',
  floor1: '/toac/2d/tang1.png',
  floor2: '/toac/2d/tang1.png',
  floor3: '/toac/2d/tang3.png',
};

// Standardized inverted-L viewBox: 0 0 1120 620
function buildBuildingCRooms(): Record<string, RoomCInfo> {
  const rooms: Record<string, RoomCInfo> = {};

  // ---- Floors 0, 1, 2 share identical modular layout (C*01..C*10 + WC1, WC2 + CT1, CT2) ----
  const standardFloors: Array<{ key: BuildingCFloor; prefix: string; label: string }> = [
    { key: 'ground', prefix: '0', label: 'Tầng Trệt' },
    { key: 'floor1', prefix: '1', label: 'Tầng 1' },
    { key: 'floor2', prefix: '2', label: 'Tầng 2' },
  ];

  for (const { key, prefix, label } of standardFloors) {
    // Left vertical wing (top -> bottom): WC1, C*03, C*02, C*01, CT1
    rooms[`c_${prefix}_wc1`] = {
      id: `c_${prefix}_wc1`,
      code: 'WC 1',
      name: `WC 1 (${label})`,
      shortBadge: 'WC 1',
      floor: key,
      floorLabel: label,
      category: 'restroom',
      description: `Nhà vệ sinh 1 nhánh trái ${label} Tòa C`,
      nearestAccess: 'Cổng 1 / CT1',
      coords: {
        x: 24,
        y: 124,
        width: 112,
        height: 96,
        doors: [{ x: 136, y: 158, side: 'right' }],
      },
    };

    const leftRooms = [
      { suffix: '03', y: 224 },
      { suffix: '02', y: 324 },
      { suffix: '01', y: 424 },
    ];
    for (const lr of leftRooms) {
      const code = `C${prefix}${lr.suffix}`;
      rooms[`c_${prefix}${lr.suffix}`] = {
        id: `c_${prefix}${lr.suffix}`,
        code,
        name: `Phòng học ${code}`,
        shortBadge: code,
        floor: key,
        floorLabel: label,
        category: 'classroom',
        description: `Phòng học ${code} nhánh dọc ${label} Tòa Nhà C`,
        nearestAccess: 'Cổng 1 / CT1',
        coords: {
          x: 24,
          y: lr.y,
          width: 112,
          height: 96,
          doors: [
            { x: 136, y: lr.y + 28, side: 'right' },
            { x: 136, y: lr.y + 68, side: 'right' },
          ],
        },
      };
    }

    rooms[`c_${prefix}_ct1`] = {
      id: `c_${prefix}_ct1`,
      code: 'CT1',
      name: `Cầu thang bộ 1 (${label})`,
      shortBadge: 'CT1',
      floor: key,
      floorLabel: label,
      category: 'stairs',
      description: `Cầu thang bộ 1 tại góc dưới trái ${label} Tòa C (Cổng 1)`,
      nearestAccess: 'Cổng 1',
      coords: {
        x: 24,
        y: 524,
        width: 76,
        height: 72,
        doors: [{ x: 100, y: 560, side: 'right' }],
      },
    };

    // Top horizontal wing (left -> right): WC2, C*04..C*10, CT2
    rooms[`c_${prefix}_wc2`] = {
      id: `c_${prefix}_wc2`,
      code: 'WC 2',
      name: `WC 2 (${label})`,
      shortBadge: 'WC 2',
      floor: key,
      floorLabel: label,
      category: 'restroom',
      description: `Nhà vệ sinh 2 nhánh trên ${label} Tòa C`,
      nearestAccess: 'Cổng 2 / CT1',
      coords: {
        x: 118,
        y: 24,
        width: 98,
        height: 96,
        doors: [{ x: 168, y: 120, side: 'bottom' }],
      },
    };

    const topRooms = [
      { suffix: '04', x: 220, w: 118, access: 'Cổng 2 / CT1' },
      { suffix: '05', x: 342, w: 118, access: 'Cổng 2 / CT1' },
      { suffix: '06', x: 464, w: 118, access: 'CT1 / CT2' },
      { suffix: '07', x: 586, w: 118, access: 'CT2' },
      { suffix: '08', x: 708, w: 118, access: 'CT2' },
      { suffix: '09', x: 830, w: 118, access: 'Cổng 3 / CT2' },
      { suffix: '10', x: 952, w: 72, access: 'Cổng 3 / CT2' },
    ];

    for (const tr of topRooms) {
      const code = `C${prefix}${tr.suffix}`;
      rooms[`c_${prefix}${tr.suffix}`] = {
        id: `c_${prefix}${tr.suffix}`,
        code,
        name: `Phòng học ${code}`,
        shortBadge: code,
        floor: key,
        floorLabel: label,
        category: 'classroom',
        description: `Phòng học ${code} nhánh ngang ${label} Tòa Nhà C`,
        nearestAccess: tr.access,
        coords: {
          x: tr.x,
          y: 24,
          width: tr.w,
          height: 96,
          doors:
            tr.w > 90
              ? [
                  { x: tr.x + 28, y: 120, side: 'bottom' },
                  { x: tr.x + tr.w - 28, y: 120, side: 'bottom' },
                ]
              : [{ x: tr.x + tr.w / 2, y: 120, side: 'bottom' }],
        },
      };
    }

    rooms[`c_${prefix}_ct2`] = {
      id: `c_${prefix}_ct2`,
      code: 'CT2',
      name: `Cầu thang bộ 2 (${label})`,
      shortBadge: 'CT2',
      floor: key,
      floorLabel: label,
      category: 'stairs',
      description: `Cầu thang bộ 2 tại góc trên phải ${label} Tòa C (Cổng 3)`,
      nearestAccess: 'Cổng 3',
      coords: {
        x: 1028,
        y: 24,
        width: 72,
        height: 96,
        doors: [{ x: 1064, y: 120, side: 'bottom' }],
      },
    };
  }

  // ---- TẦNG 3 (C301 large vertical room, C302 & C303 large horizontal rooms, WC 2, CT1, CT2) ----
  rooms['c_3_wc2'] = {
    id: 'c_3_wc2',
    code: 'WC 2',
    name: 'WC 2 (Tầng 3)',
    shortBadge: 'WC 2',
    floor: 'floor3',
    floorLabel: 'Tầng 3',
    category: 'restroom',
    description: 'Nhà vệ sinh góc trên trái Tầng 3 Tòa C',
    nearestAccess: 'CT1',
    coords: {
      x: 24,
      y: 24,
      width: 170,
      height: 96,
      doors: [{ x: 194, y: 72, side: 'right' }],
    },
  };

  rooms['c_301'] = {
    id: 'c_301',
    code: 'C301',
    name: 'Giảng đường C301',
    shortBadge: 'C301',
    floor: 'floor3',
    floorLabel: 'Tầng 3',
    category: 'classroom',
    description: 'Giảng đường lớn C301 dọc cánh trái Tầng 3 Tòa Nhà C',
    nearestAccess: 'CT1',
    coords: {
      x: 24,
      y: 124,
      width: 170,
      height: 396,
      doors: [
        { x: 194, y: 240, side: 'right' },
        { x: 194, y: 455, side: 'right' },
      ],
    },
  };

  rooms['c_3_ct1'] = {
    id: 'c_3_ct1',
    code: 'CT1',
    name: 'Cầu thang bộ 1 (Tầng 3)',
    shortBadge: 'CT1',
    floor: 'floor3',
    floorLabel: 'Tầng 3',
    category: 'stairs',
    description: 'Cầu thang bộ 1 tại góc dưới trái Tầng 3 Tòa C',
    nearestAccess: 'CT1',
    coords: { x: 24, y: 524, width: 76, height: 72 },
  };

  rooms['c_302'] = {
    id: 'c_302',
    code: 'C302',
    name: 'Giảng đường C302',
    shortBadge: 'C302',
    floor: 'floor3',
    floorLabel: 'Tầng 3',
    category: 'classroom',
    description: 'Giảng đường lớn C302 cánh ngang Tầng 3 Tòa Nhà C',
    nearestAccess: 'CT1 / CT2',
    coords: {
      x: 252,
      y: 24,
      width: 373,
      height: 152,
      doors: [
        { x: 342, y: 176, side: 'bottom' },
        { x: 535, y: 176, side: 'bottom' },
      ],
    },
  };

  rooms['c_303'] = {
    id: 'c_303',
    code: 'C303',
    name: 'Giảng đường C303',
    shortBadge: 'C303',
    floor: 'floor3',
    floorLabel: 'Tầng 3',
    category: 'classroom',
    description: 'Giảng đường lớn C303 cánh ngang Tầng 3 Tòa Nhà C',
    nearestAccess: 'CT2',
    coords: {
      x: 631,
      y: 24,
      width: 373,
      height: 152,
      doors: [
        { x: 721, y: 176, side: 'bottom' },
        { x: 1004, y: 110, side: 'right' },
      ],
    },
  };

  rooms['c_3_ct2'] = {
    id: 'c_3_ct2',
    code: 'CT2',
    name: 'Cầu thang bộ 2 (Tầng 3)',
    shortBadge: 'CT2',
    floor: 'floor3',
    floorLabel: 'Tầng 3',
    category: 'stairs',
    description: 'Cầu thang bộ 2 tại góc trên phải Tầng 3 Tòa C',
    nearestAccess: 'CT2',
    coords: { x: 1018, y: 24, width: 82, height: 82 },
  };

  return rooms;
}

export const TOA_C_ROOMS: Record<string, RoomCInfo> = buildBuildingCRooms();

export function normalizeBuildingCRoomCode(rawCode: string): string {
  const cleaned = rawCode.trim().toUpperCase().replace(/^C\./, 'C');
  return cleaned;
}

export function getRoomCByCode(rawCode: string): RoomCInfo | undefined {
  const normalized = normalizeBuildingCRoomCode(rawCode);
  const wcMatch = /^WC([12])-C-T([0-3])$/.exec(normalized);
  if (wcMatch) {
    const id = `c_${wcMatch[2]}_wc${wcMatch[1]}`;
    if (TOA_C_ROOMS[id]) return TOA_C_ROOMS[id];
  }
  return Object.values(TOA_C_ROOMS).find((r) => r.code.toUpperCase() === normalized);
}

export function searchRoomsC(query: string): RoomCInfo[] {
  const q = query.trim().toLowerCase();
  if (!q) return Object.values(TOA_C_ROOMS);
  const normalizedQ = q.replace(/^c\./, 'c');
  return Object.values(TOA_C_ROOMS).filter(
    (room) =>
      room.code.toLowerCase().includes(q) ||
      room.code.toLowerCase().includes(normalizedQ) ||
      room.name.toLowerCase().includes(q) ||
      room.floorLabel.toLowerCase().includes(q)
  );
}
