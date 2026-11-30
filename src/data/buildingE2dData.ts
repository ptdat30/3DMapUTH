// ============================================================================
// UTH Indoor Wayfinding 2D System - Tòa E (Building E - Cơ sở 1)
// Data Single Source of Truth - 4 Tầng (Tầng Trệt → Tầng 3)
// ============================================================================

export type BuildingEFloor = 'ground' | 'floor1' | 'floor2' | 'floor3';

export type RoomECategory =
  | 'classroom'
  | 'office'
  | 'facility'
  | 'stairs'
  | 'restroom'
  | 'utility';

export interface RoomEInfo {
  id: string;
  code: string;
  name: string;
  shortBadge: string;
  floor: BuildingEFloor;
  floorLabel: string;
  category: RoomECategory;
  description: string;
  nearestAccess: string;
  aliases?: string[];
  coords: {
    x: number;
    y: number;
    width: number;
    height: number;
    doors?: Array<{ x: number; y: number; side: 'bottom' | 'left' | 'right' }>;
  };
}

export const FLOOR_E_INFO: Record<
  BuildingEFloor,
  { label: string; shortLabel: string; level: number }
> = {
  ground: { label: 'Tầng Trệt', shortLabel: 'Trệt', level: 0 },
  floor1: { label: 'Tầng 1', shortLabel: 'T1', level: 1 },
  floor2: { label: 'Tầng 2', shortLabel: 'T2', level: 2 },
  floor3: { label: 'Tầng 3', shortLabel: 'T3', level: 3 },
};

export const FLOOR_E_ORDER: BuildingEFloor[] = ['ground', 'floor1', 'floor2', 'floor3'];

export const FLOOR_E_IMAGE_MAP: Record<BuildingEFloor, string> = {
  ground: '/toae/2d/Tret.png',
  floor1: '/toae/2d/Tang1.png',
  floor2: '/toae/2d/Tang2.png',
  floor3: '/toae/2d/Tang3.png',
};

// All 4 floors share a crisp wide viewBox: 0 0 1120 320
export const TOA_E_ROOMS: Record<string, RoomEInfo> = {
  // ==========================================================================
  // TẦNG TRỆT (E.001 Gym + E.002 Trung tâm tư vấn tuyển sinh + CT1, CT2)
  // ==========================================================================
  e_tret_util: {
    id: 'e_tret_util',
    code: 'KT',
    name: 'Khu kỹ thuật',
    shortBadge: 'KT',
    floor: 'ground',
    floorLabel: 'Tầng Trệt',
    category: 'utility',
    description: 'Khu vực kỹ thuật đóng phía trái Tầng Trệt Tòa E',
    nearestAccess: 'CT1',
    coords: { x: 24, y: 24, width: 64, height: 196 },
  },
  e_tret_ct1: {
    id: 'e_tret_ct1',
    code: 'CT1',
    name: 'Cầu thang bộ 1 (Trái)',
    shortBadge: 'CT1',
    floor: 'ground',
    floorLabel: 'Tầng Trệt',
    category: 'stairs',
    description: 'Cầu thang bộ phía trái kết nối Trệt → Tầng 3',
    nearestAccess: 'CT1',
    coords: { x: 92, y: 24, width: 72, height: 82 },
  },
  e_001: {
    id: 'e_001',
    code: 'E.001',
    name: 'E.001 – Phòng Gym',
    shortBadge: 'E.001',
    floor: 'ground',
    floorLabel: 'Tầng Trệt',
    category: 'facility',
    description: 'Khu phòng tập Gym E.001 chiếm trọn khu trung tâm Tầng Trệt Tòa E',
    nearestAccess: 'CT1 / CT2',
    aliases: ['E001', 'GYM'],
    coords: {
      x: 168,
      y: 24,
      width: 734,
      height: 270,
      doors: [
        { x: 168, y: 254, side: 'left' },
        { x: 902, y: 254, side: 'right' },
      ],
    },
  },
  e_tret_ct2: {
    id: 'e_tret_ct2',
    code: 'CT2',
    name: 'Cầu thang bộ 2 (Phải)',
    shortBadge: 'CT2',
    floor: 'ground',
    floorLabel: 'Tầng Trệt',
    category: 'stairs',
    description: 'Cầu thang bộ phía phải kết nối Trệt → Tầng 3',
    nearestAccess: 'CT2',
    coords: { x: 906, y: 24, width: 72, height: 82 },
  },
  e_002: {
    id: 'e_002',
    code: 'E.002',
    name: 'E.002 – Trung Tâm Tư Vấn Tuyển Sinh',
    shortBadge: 'E.002',
    floor: 'ground',
    floorLabel: 'Tầng Trệt',
    category: 'office',
    description: 'Trung tâm Tư vấn Tuyển sinh UTH tại Tầng Trệt Tòa E',
    nearestAccess: 'CT2',
    aliases: ['E002', 'TUYEN SINH'],
    coords: {
      x: 982,
      y: 24,
      width: 114,
      height: 270,
      doors: [{ x: 982, y: 254, side: 'left' }],
    },
  },

  // ==========================================================================
  // TẦNG 1 (WC, CT1, E.101–E.104, CT2, E.105)
  // ==========================================================================
  e_1_wc: {
    id: 'e_1_wc',
    code: 'WC',
    name: 'Nhà vệ sinh (Tầng 1)',
    shortBadge: 'WC',
    floor: 'floor1',
    floorLabel: 'Tầng 1',
    category: 'restroom',
    description: 'Nhà vệ sinh Nam/Nữ Tầng 1 Tòa E',
    nearestAccess: 'CT1',
    aliases: ['WC-E-T1-NAM', 'WC-E-T1-NU'],
    coords: { x: 24, y: 24, width: 64, height: 214 },
  },
  e_1_ct1: {
    id: 'e_1_ct1',
    code: 'CT1',
    name: 'Cầu thang bộ 1 (Tầng 1)',
    shortBadge: 'CT1',
    floor: 'floor1',
    floorLabel: 'Tầng 1',
    category: 'stairs',
    description: 'Cầu thang bộ phía trái Tầng 1 Tòa E',
    nearestAccess: 'CT1',
    coords: { x: 92, y: 24, width: 70, height: 80 },
  },
  e_101: {
    id: 'e_101',
    code: 'E.101',
    name: 'Phòng E.101',
    shortBadge: 'E.101',
    floor: 'floor1',
    floorLabel: 'Tầng 1',
    category: 'classroom',
    description: 'Phòng học E.101 Tầng 1 Tòa Nhà E',
    nearestAccess: 'CT1',
    coords: {
      x: 166,
      y: 24,
      width: 174,
      height: 214,
      doors: [
        { x: 204, y: 238, side: 'bottom' },
        { x: 304, y: 238, side: 'bottom' },
      ],
    },
  },
  e_102: {
    id: 'e_102',
    code: 'E.102',
    name: 'Phòng E.102',
    shortBadge: 'E.102',
    floor: 'floor1',
    floorLabel: 'Tầng 1',
    category: 'classroom',
    description: 'Phòng học E.102 Tầng 1 Tòa Nhà E',
    nearestAccess: 'CT1',
    coords: {
      x: 344,
      y: 24,
      width: 174,
      height: 214,
      doors: [
        { x: 382, y: 238, side: 'bottom' },
        { x: 482, y: 238, side: 'bottom' },
      ],
    },
  },
  e_103: {
    id: 'e_103',
    code: 'E.103',
    name: 'Phòng E.103',
    shortBadge: 'E.103',
    floor: 'floor1',
    floorLabel: 'Tầng 1',
    category: 'classroom',
    description: 'Phòng học E.103 Tầng 1 Tòa Nhà E',
    nearestAccess: 'CT2',
    coords: {
      x: 522,
      y: 24,
      width: 174,
      height: 214,
      doors: [
        { x: 560, y: 238, side: 'bottom' },
        { x: 660, y: 238, side: 'bottom' },
      ],
    },
  },
  e_104: {
    id: 'e_104',
    code: 'E.104',
    name: 'Phòng E.104',
    shortBadge: 'E.104',
    floor: 'floor1',
    floorLabel: 'Tầng 1',
    category: 'classroom',
    description: 'Phòng học E.104 Tầng 1 Tòa Nhà E',
    nearestAccess: 'CT2',
    coords: {
      x: 700,
      y: 24,
      width: 174,
      height: 214,
      doors: [
        { x: 738, y: 238, side: 'bottom' },
        { x: 838, y: 238, side: 'bottom' },
      ],
    },
  },
  e_1_ct2: {
    id: 'e_1_ct2',
    code: 'CT2',
    name: 'Cầu thang bộ 2 (Tầng 1)',
    shortBadge: 'CT2',
    floor: 'floor1',
    floorLabel: 'Tầng 1',
    category: 'stairs',
    description: 'Cầu thang bộ phía phải Tầng 1 Tòa E',
    nearestAccess: 'CT2',
    coords: { x: 878, y: 24, width: 72, height: 80 },
  },
  e_105: {
    id: 'e_105',
    code: 'E.105',
    name: 'E.105 – Trung Tâm NN, CNTT & Đào tạo nghiệp vụ',
    shortBadge: 'E.105',
    floor: 'floor1',
    floorLabel: 'Tầng 1',
    category: 'office',
    description: 'Trung tâm Ngoại ngữ, Công nghệ thông tin và Đào tạo nghiệp vụ (Tầng 1)',
    nearestAccess: 'CT2',
    coords: {
      x: 954,
      y: 24,
      width: 142,
      height: 270,
      doors: [{ x: 954, y: 256, side: 'left' }],
    },
  },

  // ==========================================================================
  // TẦNG 2 (WC, CT1, E.201–E.204, CT2, E.205)
  // ==========================================================================
  e_2_wc: {
    id: 'e_2_wc',
    code: 'WC',
    name: 'Nhà vệ sinh (Tầng 2)',
    shortBadge: 'WC',
    floor: 'floor2',
    floorLabel: 'Tầng 2',
    category: 'restroom',
    description: 'Nhà vệ sinh Nam/Nữ Tầng 2 Tòa E',
    nearestAccess: 'CT1',
    aliases: ['WC-E-T2-NAM', 'WC-E-T2-NU'],
    coords: { x: 24, y: 24, width: 64, height: 214 },
  },
  e_2_ct1: {
    id: 'e_2_ct1',
    code: 'CT1',
    name: 'Cầu thang bộ 1 (Tầng 2)',
    shortBadge: 'CT1',
    floor: 'floor2',
    floorLabel: 'Tầng 2',
    category: 'stairs',
    description: 'Cầu thang bộ phía trái Tầng 2 Tòa E',
    nearestAccess: 'CT1',
    coords: { x: 92, y: 24, width: 70, height: 80 },
  },
  e_201: {
    id: 'e_201',
    code: 'E.201',
    name: 'Phòng E.201',
    shortBadge: 'E.201',
    floor: 'floor2',
    floorLabel: 'Tầng 2',
    category: 'classroom',
    description: 'Phòng học E.201 Tầng 2 Tòa Nhà E',
    nearestAccess: 'CT1',
    coords: {
      x: 166,
      y: 24,
      width: 174,
      height: 214,
      doors: [
        { x: 204, y: 238, side: 'bottom' },
        { x: 304, y: 238, side: 'bottom' },
      ],
    },
  },
  e_202: {
    id: 'e_202',
    code: 'E.202',
    name: 'Phòng E.202',
    shortBadge: 'E.202',
    floor: 'floor2',
    floorLabel: 'Tầng 2',
    category: 'classroom',
    description: 'Phòng học E.202 Tầng 2 Tòa Nhà E',
    nearestAccess: 'CT1',
    coords: {
      x: 344,
      y: 24,
      width: 174,
      height: 214,
      doors: [
        { x: 382, y: 238, side: 'bottom' },
        { x: 482, y: 238, side: 'bottom' },
      ],
    },
  },
  e_203: {
    id: 'e_203',
    code: 'E.203',
    name: 'Phòng E.203',
    shortBadge: 'E.203',
    floor: 'floor2',
    floorLabel: 'Tầng 2',
    category: 'classroom',
    description: 'Phòng học E.203 Tầng 2 Tòa Nhà E',
    nearestAccess: 'CT2',
    coords: {
      x: 522,
      y: 24,
      width: 174,
      height: 214,
      doors: [
        { x: 560, y: 238, side: 'bottom' },
        { x: 660, y: 238, side: 'bottom' },
      ],
    },
  },
  e_204: {
    id: 'e_204',
    code: 'E.204',
    name: 'Phòng E.204',
    shortBadge: 'E.204',
    floor: 'floor2',
    floorLabel: 'Tầng 2',
    category: 'classroom',
    description: 'Phòng học E.204 Tầng 2 Tòa Nhà E',
    nearestAccess: 'CT2',
    coords: {
      x: 700,
      y: 24,
      width: 174,
      height: 214,
      doors: [
        { x: 738, y: 238, side: 'bottom' },
        { x: 838, y: 238, side: 'bottom' },
      ],
    },
  },
  e_2_ct2: {
    id: 'e_2_ct2',
    code: 'CT2',
    name: 'Cầu thang bộ 2 (Tầng 2)',
    shortBadge: 'CT2',
    floor: 'floor2',
    floorLabel: 'Tầng 2',
    category: 'stairs',
    description: 'Cầu thang bộ phía phải Tầng 2 Tòa E',
    nearestAccess: 'CT2',
    coords: { x: 878, y: 24, width: 72, height: 80 },
  },
  e_205: {
    id: 'e_205',
    code: 'E.205',
    name: 'E.205 – Trung Tâm NN, CNTT & Đào tạo nghiệp vụ',
    shortBadge: 'E.205',
    floor: 'floor2',
    floorLabel: 'Tầng 2',
    category: 'office',
    description: 'Trung tâm NN, CNTT & Văn phòng đào tạo (Tầng 2 Tòa E)',
    nearestAccess: 'CT2',
    coords: {
      x: 954,
      y: 24,
      width: 142,
      height: 270,
      doors: [{ x: 954, y: 256, side: 'left' }],
    },
  },

  // ==========================================================================
  // TẦNG 3 (WC, CT1, E.301, E.302, CT2)
  // ==========================================================================
  e_3_wc: {
    id: 'e_3_wc',
    code: 'WC',
    name: 'Nhà vệ sinh (Tầng 3)',
    shortBadge: 'WC',
    floor: 'floor3',
    floorLabel: 'Tầng 3',
    category: 'restroom',
    description: 'Nhà vệ sinh Nam/Nữ Tầng 3 Tòa E',
    nearestAccess: 'CT1',
    aliases: ['WC-E-T3-NAM', 'WC-E-T3-NU'],
    coords: { x: 24, y: 24, width: 74, height: 214 },
  },
  e_3_ct1: {
    id: 'e_3_ct1',
    code: 'CT1',
    name: 'Cầu thang bộ 1 (Tầng 3)',
    shortBadge: 'CT1',
    floor: 'floor3',
    floorLabel: 'Tầng 3',
    category: 'stairs',
    description: 'Cầu thang bộ phía trái Tầng 3 Tòa E',
    nearestAccess: 'CT1',
    coords: { x: 102, y: 24, width: 78, height: 82 },
  },
  e_301: {
    id: 'e_301',
    code: 'E.301',
    name: 'Phòng E.301',
    shortBadge: 'E.301',
    floor: 'floor3',
    floorLabel: 'Tầng 3',
    category: 'classroom',
    description: 'Giảng đường lớn E.301 Tầng 3 Tòa Nhà E',
    nearestAccess: 'CT1',
    coords: {
      x: 184,
      y: 24,
      width: 412,
      height: 214,
      doors: [
        { x: 184, y: 152, side: 'left' },
        { x: 390, y: 238, side: 'bottom' },
      ],
    },
  },
  e_302: {
    id: 'e_302',
    code: 'E.302',
    name: 'Phòng E.302',
    shortBadge: 'E.302',
    floor: 'floor3',
    floorLabel: 'Tầng 3',
    category: 'classroom',
    description: 'Giảng đường lớn E.302 Tầng 3 Tòa Nhà E',
    nearestAccess: 'CT2',
    coords: {
      x: 600,
      y: 24,
      width: 412,
      height: 214,
      doors: [
        { x: 806, y: 238, side: 'bottom' },
        { x: 1012, y: 152, side: 'right' },
      ],
    },
  },
  e_3_ct2: {
    id: 'e_3_ct2',
    code: 'CT2',
    name: 'Cầu thang bộ 2 (Tầng 3)',
    shortBadge: 'CT2',
    floor: 'floor3',
    floorLabel: 'Tầng 3',
    category: 'stairs',
    description: 'Cầu thang bộ phía phải Tầng 3 Tòa E',
    nearestAccess: 'CT2',
    coords: { x: 1016, y: 24, width: 80, height: 82 },
  },
};

export function normalizeBuildingERoomCode(rawCode: string): string {
  const cleaned = rawCode.trim().toUpperCase();
  if (cleaned.includes('.')) return cleaned;
  if (/^E\d/.test(cleaned)) {
    return `E.${cleaned.slice(1)}`;
  }
  return cleaned;
}

export function getRoomEByCode(rawCode: string): RoomEInfo | undefined {
  const cleaned = rawCode.trim().toUpperCase();
  const normalized = normalizeBuildingERoomCode(cleaned);
  return Object.values(TOA_E_ROOMS).find(
    (room) =>
      room.code.toUpperCase() === normalized ||
      room.code.toUpperCase() === cleaned ||
      room.aliases?.some((a) => a.toUpperCase() === cleaned)
  );
}

export function searchRoomsE(query: string): RoomEInfo[] {
  const q = query.trim().toLowerCase();
  if (!q) return Object.values(TOA_E_ROOMS);
  const normalizedQ = q.replace(/^e(\d)/, 'e.$1');
  return Object.values(TOA_E_ROOMS).filter(
    (room) =>
      room.category !== 'utility' &&
      (room.code.toLowerCase().includes(q) ||
        room.code.toLowerCase().includes(normalizedQ) ||
        room.name.toLowerCase().includes(q) ||
        room.floorLabel.toLowerCase().includes(q))
  );
}
