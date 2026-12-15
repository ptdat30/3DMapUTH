// ============================================================================
// UTH Indoor Wayfinding 2D System - Tòa D (Building D - Cơ sở 1)
// Data Single Source of Truth - 7 Tầng (Tầng Trệt → Tầng 6)
// ============================================================================

export type BuildingDFloor =
  | 'ground'
  | 'floor1'
  | 'floor2'
  | 'floor3'
  | 'floor4'
  | 'floor5'
  | 'floor6';

export type RoomDCategory =
  | 'classroom'
  | 'office'
  | 'library'
  | 'facility'
  | 'stairs'
  | 'elevator'
  | 'restroom'
  | 'void'
  | 'utility';

export interface RoomDInfo {
  id: string;
  code: string;
  name: string;
  shortBadge: string;
  floor: BuildingDFloor;
  floorLabel: string;
  category: RoomDCategory;
  description: string;
  nearestAccess: string;
  aliases?: string[];
  coords: {
    x: number;
    y: number;
    width: number;
    height: number;
    lines?: string[];
    labelOffsetY?: number;
  };
}

export const FLOOR_D_INFO: Record<
  BuildingDFloor,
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

export const FLOOR_D_ORDER: BuildingDFloor[] = [
  'ground',
  'floor1',
  'floor2',
  'floor3',
  'floor4',
  'floor5',
  'floor6',
];

export const FLOOR_D_IMAGE_MAP: Record<BuildingDFloor, string> = {
  ground: '/toad/2d/Tret.png',
  floor1: '/toad/2d/Tang1.png',
  floor2: '/toad/2d/Tang2.png',
  floor3: '/toad/2d/Tang3.png',
  floor4: '/toad/2d/Tang4.png',
  floor5: '/toad/2d/Tang5.png',
  floor6: '/toad/2d/Tang6.png',
};

// Standardized square-ish viewBox: 0 0 800 720
export const TOA_D_ROOMS: Record<string, RoomDInfo> = {
  // ==========================================================================
  // TẦNG TRỆT
  // ==========================================================================
  d_tret_security: {
    id: 'd_tret_security',
    code: 'BV',
    name: 'Phòng Bảo vệ',
    shortBadge: 'BV',
    floor: 'ground',
    floorLabel: 'Tầng Trệt',
    category: 'office',
    description: 'Phòng bảo vệ trực tại góc trái cổng vào Tòa D',
    nearestAccess: 'Cổng vào 1 / CT1',
    coords: { x: 24, y: 24, width: 170, height: 158, lines: ['Phòng', 'bảo vệ'] },
  },
  d_tret_lounge_left: {
    id: 'd_tret_lounge_left',
    code: 'NGHỈ-1',
    name: 'Khu vực bàn nghỉ ngơi (Trái)',
    shortBadge: 'NGHỈ 1',
    floor: 'ground',
    floorLabel: 'Tầng Trệt',
    category: 'facility',
    description: 'Khu vực bàn nghỉ ngơi sinh viên cánh trái Tầng Trệt',
    nearestAccess: 'CT1',
    coords: { x: 24, y: 186, width: 246, height: 510, lines: ['Khu vực bàn', 'nghỉ ngơi'], labelOffsetY: -81 },
  },
  d_tret_lounge_right: {
    id: 'd_tret_lounge_right',
    code: 'NGHỈ-2',
    name: 'Khu vực bàn nghỉ ngơi (Phải)',
    shortBadge: 'NGHỈ 2',
    floor: 'ground',
    floorLabel: 'Tầng Trệt',
    category: 'facility',
    description: 'Khu vực bàn nghỉ ngơi sinh viên cánh phải Tầng Trệt',
    nearestAccess: 'CT2',
    coords: { x: 530, y: 24, width: 246, height: 672, lines: ['Khu vực bàn', 'nghỉ ngơi'] },
  },
  d_tret_ct1: {
    id: 'd_tret_ct1',
    code: 'CT1',
    name: 'Cầu thang bộ 1 (Trái)',
    shortBadge: 'CT1',
    floor: 'ground',
    floorLabel: 'Tầng Trệt',
    category: 'stairs',
    description: 'Cầu thang bộ cánh trái kết nối Trệt → Tầng 6',
    nearestAccess: 'CT1',
    coords: { x: 24, y: 446, width: 92, height: 112 },
  },
  d_tret_ct2: {
    id: 'd_tret_ct2',
    code: 'CT2',
    name: 'Cầu thang bộ 2 (Phải)',
    shortBadge: 'CT2',
    floor: 'ground',
    floorLabel: 'Tầng Trệt',
    category: 'stairs',
    description: 'Cầu thang bộ cánh phải kết nối Trệt → Tầng 6',
    nearestAccess: 'CT2',
    coords: { x: 684, y: 446, width: 92, height: 112 },
  },

  // ==========================================================================
  // TẦNG 1
  // ==========================================================================
  d_1_vp_pht: {
    id: 'd_1_vp_pht',
    code: 'D.103',
    name: 'D.103 – Phòng Phó Hiệu trưởng',
    shortBadge: 'D.103',
    floor: 'floor1',
    floorLabel: 'Tầng 1',
    category: 'office',
    description: 'Phòng Phó Hiệu trưởng D.103 tại góc trên trái Tầng 1 Tòa D',
    nearestAccess: 'CT1',
    aliases: ['PHT', 'D103'],
    coords: { x: 24, y: 24, width: 176, height: 222, lines: ['D.103', 'Phòng Phó', 'Hiệu trưởng'] },
  },
  d_1_ct1: {
    id: 'd_1_ct1',
    code: 'CT1',
    name: 'Cầu thang bộ 1 (Tầng 1)',
    shortBadge: 'CT1',
    floor: 'floor1',
    floorLabel: 'Tầng 1',
    category: 'stairs',
    description: 'Cầu thang bộ cánh trái Tầng 1 Tòa D',
    nearestAccess: 'CT1',
    coords: { x: 24, y: 252, width: 176, height: 120 },
  },
  d_1_storage: {
    id: 'd_1_storage',
    code: 'KHO',
    name: 'Kho lưu trữ',
    shortBadge: 'KHO',
    floor: 'floor1',
    floorLabel: 'Tầng 1',
    category: 'utility',
    description: 'Kho lưu trữ phía dưới trái Tầng 1 Tòa D',
    nearestAccess: 'CT1',
    coords: { x: 24, y: 378, width: 176, height: 318, lines: ['Kho', 'lưu trữ'] },
  },
  d_102: {
    id: 'd_102',
    code: 'D.102',
    name: 'Phòng học D.102',
    shortBadge: 'D.102',
    floor: 'floor1',
    floorLabel: 'Tầng 1',
    category: 'classroom',
    description: 'Phòng học D.102 Tầng 1 Tòa Nhà D',
    nearestAccess: 'CT1',
    coords: { x: 206, y: 580, width: 186, height: 116, lines: ['D.102', 'Phòng học'] },
  },
  d_101: {
    id: 'd_101',
    code: 'D.101',
    name: 'Phòng học D.101',
    shortBadge: 'D.101',
    floor: 'floor1',
    floorLabel: 'Tầng 1',
    category: 'classroom',
    description: 'Phòng học D.101 Tầng 1 Tòa Nhà D',
    nearestAccess: 'Thang máy / CT2',
    coords: { x: 400, y: 580, width: 192, height: 116, lines: ['D.101', 'Phòng học'] },
  },
  d_1_office: {
    id: 'd_1_office',
    code: 'D.104',
    name: 'D.104 – Văn phòng',
    shortBadge: 'D.104',
    floor: 'floor1',
    floorLabel: 'Tầng 1',
    category: 'office',
    description: 'Văn phòng hành chính D.104 tại góc trên phải Tầng 1 Tòa D',
    nearestAccess: 'CT2 / Thang máy',
    aliases: ['VP', 'D104'],
    coords: { x: 600, y: 24, width: 176, height: 222, lines: ['D.104', 'Văn phòng'] },
  },
  d_1_ct2: {
    id: 'd_1_ct2',
    code: 'CT2',
    name: 'Cầu thang bộ 2 (Tầng 1)',
    shortBadge: 'CT2',
    floor: 'floor1',
    floorLabel: 'Tầng 1',
    category: 'stairs',
    description: 'Cầu thang bộ cánh phải Tầng 1 Tòa D',
    nearestAccess: 'CT2',
    coords: { x: 600, y: 252, width: 176, height: 120 },
  },
  d_1_tm: {
    id: 'd_1_tm',
    code: 'TM',
    name: 'Thang máy (Tầng 1)',
    shortBadge: 'TM',
    floor: 'floor1',
    floorLabel: 'Tầng 1',
    category: 'elevator',
    description: 'Thang máy Tòa D cánh phải (kết nối Tầng 1 – Tầng 6)',
    nearestAccess: 'Thang máy',
    coords: { x: 600, y: 378, width: 176, height: 118, lines: ['Thang máy'] },
  },
  d_1_tech: {
    id: 'd_1_tech',
    code: 'KT',
    name: 'Phòng Kỹ thuật (Tầng 1)',
    shortBadge: 'KT',
    floor: 'floor1',
    floorLabel: 'Tầng 1',
    category: 'utility',
    description: 'Phòng kỹ thuật góc dưới phải Tầng 1 Tòa D',
    nearestAccess: 'Thang máy',
    coords: { x: 600, y: 502, width: 176, height: 194, lines: ['Phòng', 'kĩ thuật'] },
  },

  // ==========================================================================
  // TẦNG 2
  // ==========================================================================
  d_203: {
    id: 'd_203',
    code: 'D.203',
    name: 'D.203 – Phòng Kế toán',
    shortBadge: 'D.203',
    floor: 'floor2',
    floorLabel: 'Tầng 2',
    category: 'office',
    description: 'Phòng Kế toán D.203 tại góc trên trái Tầng 2 Tòa D',
    nearestAccess: 'CT1',
    coords: { x: 24, y: 24, width: 176, height: 222, lines: ['D.203', 'Phòng Kế toán'] },
  },
  d_2_void: {
    id: 'd_2_void',
    code: 'TRỐNG',
    name: 'Khoảng thông tầng',
    shortBadge: 'TRỐNG',
    floor: 'floor2',
    floorLabel: 'Tầng 2',
    category: 'void',
    description: 'Khu vực giếng trời thông tầng trung tâm Tầng 2',
    nearestAccess: 'Hành lang bao quanh',
    coords: { x: 214, y: 24, width: 372, height: 500, lines: ['TRỐNG'] },
  },
  d_204: {
    id: 'd_204',
    code: 'D.204',
    name: 'D.204 – Phòng Viện trưởng',
    shortBadge: 'D.204',
    floor: 'floor2',
    floorLabel: 'Tầng 2',
    category: 'office',
    description: 'Phòng Viện trưởng D.204 góc trên phải Tầng 2 Tòa D',
    nearestAccess: 'CT2 / Thang máy',
    coords: { x: 600, y: 24, width: 176, height: 222, lines: ['D.204', 'Phòng Viện trưởng'] },
  },
  d_2_ct1: {
    id: 'd_2_ct1',
    code: 'CT1',
    name: 'Cầu thang bộ 1 (Tầng 2)',
    shortBadge: 'CT1',
    floor: 'floor2',
    floorLabel: 'Tầng 2',
    category: 'stairs',
    description: 'Cầu thang bộ cánh trái Tầng 2 Tòa D',
    nearestAccess: 'CT1',
    coords: { x: 24, y: 252, width: 118, height: 120 },
  },
  d_2_wc_nam: {
    id: 'd_2_wc_nam',
    code: 'WC Nam',
    name: 'WC Nam (Tầng 2)',
    shortBadge: 'WC-M',
    floor: 'floor2',
    floorLabel: 'Tầng 2',
    category: 'restroom',
    description: 'Nhà vệ sinh Nam Tầng 2 Tòa D',
    nearestAccess: 'CT1',
    coords: { x: 24, y: 378, width: 142, height: 136, lines: ['WC Nam'] },
  },
  d_2_wc_nu: {
    id: 'd_2_wc_nu',
    code: 'WC Nữ',
    name: 'WC Nữ (Tầng 2)',
    shortBadge: 'WC-F',
    floor: 'floor2',
    floorLabel: 'Tầng 2',
    category: 'restroom',
    description: 'Nhà vệ sinh Nữ Tầng 2 Tòa D',
    nearestAccess: 'CT1',
    coords: { x: 24, y: 520, width: 142, height: 176, lines: ['WC Nữ'] },
  },
  d_202: {
    id: 'd_202',
    code: 'D.202',
    name: 'Phòng học D.202',
    shortBadge: 'D.202',
    floor: 'floor2',
    floorLabel: 'Tầng 2',
    category: 'classroom',
    description: 'Phòng học D.202 Tầng 2 Tòa Nhà D',
    nearestAccess: 'CT1',
    coords: { x: 174, y: 580, width: 224, height: 116, lines: ['D.202', 'Phòng học'] },
  },
  d_201: {
    id: 'd_201',
    code: 'D.201',
    name: 'Phòng học D.201',
    shortBadge: 'D.201',
    floor: 'floor2',
    floorLabel: 'Tầng 2',
    category: 'classroom',
    description: 'Phòng học D.201 Tầng 2 Tòa Nhà D',
    nearestAccess: 'Thang máy / CT2',
    coords: { x: 422, y: 580, width: 232, height: 116, lines: ['D.201', 'Phòng học'] },
  },
  d_2_ct2: {
    id: 'd_2_ct2',
    code: 'CT2',
    name: 'Cầu thang bộ 2 (Tầng 2)',
    shortBadge: 'CT2',
    floor: 'floor2',
    floorLabel: 'Tầng 2',
    category: 'stairs',
    description: 'Cầu thang bộ cánh phải Tầng 2 Tòa D',
    nearestAccess: 'CT2',
    coords: { x: 662, y: 252, width: 114, height: 120 },
  },
  d_2_tm: {
    id: 'd_2_tm',
    code: 'TM',
    name: 'Thang máy (Tầng 2)',
    shortBadge: 'TM',
    floor: 'floor2',
    floorLabel: 'Tầng 2',
    category: 'elevator',
    description: 'Thang máy Tòa D cánh phải Tầng 2',
    nearestAccess: 'Thang máy',
    coords: { x: 662, y: 378, width: 114, height: 118, lines: ['Thang máy'] },
  },
  d_2_tech: {
    id: 'd_2_tech',
    code: 'KT',
    name: 'Phòng Kỹ thuật (Tầng 2)',
    shortBadge: 'KT',
    floor: 'floor2',
    floorLabel: 'Tầng 2',
    category: 'utility',
    description: 'Phòng kỹ thuật góc dưới phải Tầng 2 Tòa D',
    nearestAccess: 'Thang máy',
    coords: { x: 662, y: 502, width: 114, height: 194, lines: ['Phòng', 'kĩ thuật'] },
  },

  // ==========================================================================
  // TẦNG 3 (D.301, D.302, D.303 Seminar Room, D.304)
  // ==========================================================================
  d_303: {
    id: 'd_303',
    code: 'D.303',
    name: 'D.303 – Seminar Room',
    shortBadge: 'D.303',
    floor: 'floor3',
    floorLabel: 'Tầng 3',
    category: 'classroom',
    description: 'Phòng hội thảo Seminar Room D.303 trung tâm Tầng 3 Tòa D',
    nearestAccess: 'Thang máy / CT2',
    aliases: ['D300', 'SEMINAR', 'SEMIAR'],
    coords: { x: 186, y: 24, width: 400, height: 492, lines: ['D.303', 'Seminar Room'] },
  },
  d_304: {
    id: 'd_304',
    code: 'D.304',
    name: 'Phòng học D.304',
    shortBadge: 'D.304',
    floor: 'floor3',
    floorLabel: 'Tầng 3',
    category: 'classroom',
    description: 'Phòng học D.304 góc trên phải Tầng 3 Tòa D',
    nearestAccess: 'CT2 / Thang máy',
    coords: { x: 594, y: 24, width: 182, height: 158, lines: ['D.304', 'Phòng học'] },
  },
  d_3_ct1: {
    id: 'd_3_ct1',
    code: 'CT1',
    name: 'Cầu thang bộ 1 (Tầng 3)',
    shortBadge: 'CT1',
    floor: 'floor3',
    floorLabel: 'Tầng 3',
    category: 'stairs',
    description: 'Cầu thang bộ cánh trái Tầng 3 Tòa D',
    nearestAccess: 'CT1',
    coords: { x: 24, y: 188, width: 112, height: 120 },
  },
  d_3_wc_nam: {
    id: 'd_3_wc_nam',
    code: 'WC Nam',
    name: 'WC Nam (Tầng 3)',
    shortBadge: 'WC-M',
    floor: 'floor3',
    floorLabel: 'Tầng 3',
    category: 'restroom',
    description: 'Nhà vệ sinh Nam Tầng 3 Tòa D',
    nearestAccess: 'CT1',
    coords: { x: 24, y: 314, width: 112, height: 162, lines: ['WC Nam'] },
  },
  d_3_wc_nu: {
    id: 'd_3_wc_nu',
    code: 'WC Nữ',
    name: 'WC Nữ (Tầng 3)',
    shortBadge: 'WC-F',
    floor: 'floor3',
    floorLabel: 'Tầng 3',
    category: 'restroom',
    description: 'Nhà vệ sinh Nữ Tầng 3 Tòa D',
    nearestAccess: 'CT1',
    coords: { x: 24, y: 482, width: 112, height: 214, lines: ['WC Nữ'] },
  },
  d_302: {
    id: 'd_302',
    code: 'D.302',
    name: 'Phòng học D.302',
    shortBadge: 'D.302',
    floor: 'floor3',
    floorLabel: 'Tầng 3',
    category: 'classroom',
    description: 'Phòng học D.302 Tầng 3 Tòa Nhà D',
    nearestAccess: 'CT1',
    coords: { x: 144, y: 568, width: 236, height: 128, lines: ['D.302', 'Phòng học'] },
  },
  d_301: {
    id: 'd_301',
    code: 'D.301',
    name: 'Phòng học D.301',
    shortBadge: 'D.301',
    floor: 'floor3',
    floorLabel: 'Tầng 3',
    category: 'classroom',
    description: 'Phòng học D.301 Tầng 3 Tòa Nhà D',
    nearestAccess: 'Thang máy / CT2',
    coords: { x: 400, y: 568, width: 256, height: 128, lines: ['D.301', 'Phòng học'] },
  },
  d_3_ct2: {
    id: 'd_3_ct2',
    code: 'CT2',
    name: 'Cầu thang bộ 2 (Tầng 3)',
    shortBadge: 'CT2',
    floor: 'floor3',
    floorLabel: 'Tầng 3',
    category: 'stairs',
    description: 'Cầu thang bộ cánh phải Tầng 3 Tòa D',
    nearestAccess: 'CT2',
    coords: { x: 662, y: 188, width: 114, height: 120 },
  },
  d_3_tm: {
    id: 'd_3_tm',
    code: 'TM',
    name: 'Thang máy (Tầng 3)',
    shortBadge: 'TM',
    floor: 'floor3',
    floorLabel: 'Tầng 3',
    category: 'elevator',
    description: 'Thang máy Tòa D cánh phải Tầng 3',
    nearestAccess: 'Thang máy',
    coords: { x: 662, y: 314, width: 114, height: 126, lines: ['Thang máy'] },
  },
  d_3_tech: {
    id: 'd_3_tech',
    code: 'KT',
    name: 'Phòng Kỹ thuật (Tầng 3)',
    shortBadge: 'KT',
    floor: 'floor3',
    floorLabel: 'Tầng 3',
    category: 'utility',
    description: 'Phòng kỹ thuật góc dưới phải Tầng 3 Tòa D',
    nearestAccess: 'Thang máy',
    coords: { x: 662, y: 446, width: 114, height: 250, lines: ['Kỹ thuật'] },
  },

  // ==========================================================================
  // TẦNG 4 (Trung tâm Thư viện + Phòng học tầng 4)
  // ==========================================================================
  d_4_library: {
    id: 'd_4_library',
    code: 'THƯ VIỆN',
    name: 'Trung tâm Thư viện (Tầng 4)',
    shortBadge: 'TV',
    floor: 'floor4',
    floorLabel: 'Tầng 4',
    category: 'library',
    description: 'Trung tâm Thư viện ĐH GTVT TP.HCM tại khu trung tâm Tầng 4 Tòa D',
    nearestAccess: 'Thang máy / CT1 / CT2',
    aliases: ['THU VIEN', 'THƯ VIỆN'],
    coords: { x: 214, y: 24, width: 372, height: 512, lines: ['Trung tâm', 'Thư viện'] },
  },
  d_4_classroom: {
    id: 'd_4_classroom',
    code: 'D.401',
    name: 'Phòng học Tầng 4 (D.401 / D.402)',
    shortBadge: 'D.401',
    floor: 'floor4',
    floorLabel: 'Tầng 4',
    category: 'classroom',
    description: 'Khu phòng học lớn Tầng 4 Tòa Nhà D (D.401 – D.402)',
    nearestAccess: 'CT1 / Thang máy',
    aliases: ['D401', 'D402'],
    coords: { x: 140, y: 552, width: 526, height: 144, lines: ['Phòng học', '(D.401 – D.402)'] },
  },
  d_4_ct1: {
    id: 'd_4_ct1',
    code: 'CT1',
    name: 'Cầu thang bộ 1 (Tầng 4)',
    shortBadge: 'CT1',
    floor: 'floor4',
    floorLabel: 'Tầng 4',
    category: 'stairs',
    description: 'Cầu thang bộ cánh trái Tầng 4 Tòa D',
    nearestAccess: 'CT1',
    coords: { x: 24, y: 178, width: 110, height: 120 },
  },
  d_4_wc_nam: {
    id: 'd_4_wc_nam',
    code: 'WC Nam',
    name: 'WC Nam (Tầng 4)',
    shortBadge: 'WC-M',
    floor: 'floor4',
    floorLabel: 'Tầng 4',
    category: 'restroom',
    description: 'Nhà vệ sinh Nam Tầng 4 Tòa D',
    nearestAccess: 'CT1',
    coords: { x: 24, y: 304, width: 110, height: 152, lines: ['WC Nam'] },
  },
  d_4_wc_nu: {
    id: 'd_4_wc_nu',
    code: 'WC Nữ',
    name: 'WC Nữ (Tầng 4)',
    shortBadge: 'WC-F',
    floor: 'floor4',
    floorLabel: 'Tầng 4',
    category: 'restroom',
    description: 'Nhà vệ sinh Nữ Tầng 4 Tòa D',
    nearestAccess: 'CT1',
    coords: { x: 24, y: 462, width: 110, height: 234, lines: ['WC Nữ'] },
  },
  d_4_ct2: {
    id: 'd_4_ct2',
    code: 'CT2',
    name: 'Cầu thang bộ 2 (Tầng 4)',
    shortBadge: 'CT2',
    floor: 'floor4',
    floorLabel: 'Tầng 4',
    category: 'stairs',
    description: 'Cầu thang bộ cánh phải Tầng 4 Tòa D',
    nearestAccess: 'CT2',
    coords: { x: 672, y: 178, width: 104, height: 120 },
  },
  d_4_tm: {
    id: 'd_4_tm',
    code: 'TM',
    name: 'Thang máy (Tầng 4)',
    shortBadge: 'TM',
    floor: 'floor4',
    floorLabel: 'Tầng 4',
    category: 'elevator',
    description: 'Thang máy Tòa D cánh phải Tầng 4',
    nearestAccess: 'Thang máy',
    coords: { x: 672, y: 304, width: 104, height: 126, lines: ['Thang máy'] },
  },

  // ==========================================================================
  // TẦNG 5 (D.501 Active Learning Room + D.502, D.503, D.504, D.505)
  // ==========================================================================
  d_502: {
    id: 'd_502',
    code: 'D.502',
    name: 'Phòng học D.502',
    shortBadge: 'D.502',
    floor: 'floor5',
    floorLabel: 'Tầng 5',
    category: 'classroom',
    description: 'Phòng học D.502 cánh trái Tầng 5 Tòa Nhà D',
    nearestAccess: 'CT1',
    coords: { x: 24, y: 24, width: 148, height: 246, lines: ['D.502', 'Phòng học'] },
  },
  d_503: {
    id: 'd_503',
    code: 'D.503',
    name: 'Phòng học D.503',
    shortBadge: 'D.503',
    floor: 'floor5',
    floorLabel: 'Tầng 5',
    category: 'classroom',
    description: 'Phòng học D.503 dãy trên Tầng 5 Tòa Nhà D',
    nearestAccess: 'CT1 / Thang máy',
    aliases: ['D503&504'],
    coords: { x: 274, y: 24, width: 196, height: 106, lines: ['D.503', 'Phòng học'] },
  },
  d_504: {
    id: 'd_504',
    code: 'D.504',
    name: 'Phòng học D.504',
    shortBadge: 'D.504',
    floor: 'floor5',
    floorLabel: 'Tầng 5',
    category: 'classroom',
    description: 'Phòng học D.504 dãy trên Tầng 5 Tòa Nhà D',
    nearestAccess: 'Thang máy / CT2',
    coords: { x: 476, y: 24, width: 168, height: 106, lines: ['D.504', 'Phòng học'] },
  },
  d_505: {
    id: 'd_505',
    code: 'D.505',
    name: 'Phòng học D.505',
    shortBadge: 'D.505',
    floor: 'floor5',
    floorLabel: 'Tầng 5',
    category: 'classroom',
    description: 'Phòng học D.505 cánh phải Tầng 5 Tòa Nhà D',
    nearestAccess: 'CT2 / Thang máy',
    coords: { x: 650, y: 24, width: 126, height: 246, lines: ['D.505', 'Phòng học'] },
  },
  d_501: {
    id: 'd_501',
    code: 'D.501',
    name: 'D.501 – Active Learning Room & Seminar Room',
    shortBadge: 'D.501',
    floor: 'floor5',
    floorLabel: 'Tầng 5',
    category: 'classroom',
    description: 'Phòng Active Learning Room & Seminar Room D.501 (IEC) Tầng 5 Tòa D',
    nearestAccess: 'Thang máy / CT1',
    aliases: ['IEC', 'ACTIVE LEARNING', 'SEMINAR'],
    coords: {
      x: 174,
      y: 570,
      width: 422,
      height: 126,
      lines: ['D.501', 'Active Learning & Seminar Room'],
    },
  },
  d_5_ct1: {
    id: 'd_5_ct1',
    code: 'CT1',
    name: 'Cầu thang bộ 1 (Tầng 5)',
    shortBadge: 'CT1',
    floor: 'floor5',
    floorLabel: 'Tầng 5',
    category: 'stairs',
    description: 'Cầu thang bộ cánh trái Tầng 5 Tòa D',
    nearestAccess: 'CT1',
    coords: { x: 24, y: 276, width: 118, height: 112 },
  },
  d_5_wc_nam: {
    id: 'd_5_wc_nam',
    code: 'WC Nam',
    name: 'WC Nam (Tầng 5)',
    shortBadge: 'WC-M',
    floor: 'floor5',
    floorLabel: 'Tầng 5',
    category: 'restroom',
    description: 'Nhà vệ sinh Nam Tầng 5 Tòa D',
    nearestAccess: 'CT1',
    coords: { x: 24, y: 394, width: 144, height: 108, lines: ['WC Nam'] },
  },
  d_5_wc_nu: {
    id: 'd_5_wc_nu',
    code: 'WC Nữ',
    name: 'WC Nữ (Tầng 5)',
    shortBadge: 'WC-F',
    floor: 'floor5',
    floorLabel: 'Tầng 5',
    category: 'restroom',
    description: 'Nhà vệ sinh Nữ Tầng 5 Tòa D',
    nearestAccess: 'CT1',
    coords: { x: 24, y: 508, width: 144, height: 188, lines: ['WC Nữ'] },
  },
  d_5_ct2: {
    id: 'd_5_ct2',
    code: 'CT2',
    name: 'Cầu thang bộ 2 (Tầng 5)',
    shortBadge: 'CT2',
    floor: 'floor5',
    floorLabel: 'Tầng 5',
    category: 'stairs',
    description: 'Cầu thang bộ cánh phải Tầng 5 Tòa D',
    nearestAccess: 'CT2',
    coords: { x: 650, y: 276, width: 126, height: 112 },
  },
  d_5_tm: {
    id: 'd_5_tm',
    code: 'TM',
    name: 'Thang máy (Tầng 5)',
    shortBadge: 'TM',
    floor: 'floor5',
    floorLabel: 'Tầng 5',
    category: 'elevator',
    description: 'Thang máy Tòa D cánh phải Tầng 5',
    nearestAccess: 'Thang máy',
    coords: { x: 650, y: 394, width: 126, height: 100, lines: ['Thang máy'] },
  },
  d_5_tech: {
    id: 'd_5_tech',
    code: 'KT',
    name: 'Phòng Kỹ thuật (Tầng 5)',
    shortBadge: 'KT',
    floor: 'floor5',
    floorLabel: 'Tầng 5',
    category: 'utility',
    description: 'Phòng kỹ thuật góc dưới phải Tầng 5 Tòa D',
    nearestAccess: 'Thang máy',
    coords: { x: 602, y: 500, width: 174, height: 196, lines: ['Kỹ thuật'] },
  },

  // ==========================================================================
  // TẦNG 6 (D.601 – D.605)
  // ==========================================================================
  d_602: {
    id: 'd_602',
    code: 'D.602',
    name: 'Phòng học D.602',
    shortBadge: 'D.602',
    floor: 'floor6',
    floorLabel: 'Tầng 6',
    category: 'classroom',
    description: 'Phòng học D.602 cánh trái Tầng 6 Tòa Nhà D',
    nearestAccess: 'CT1',
    coords: { x: 24, y: 24, width: 148, height: 246, lines: ['D.602', 'Phòng học'] },
  },
  d_603: {
    id: 'd_603',
    code: 'D.603',
    name: 'Phòng học D.603',
    shortBadge: 'D.603',
    floor: 'floor6',
    floorLabel: 'Tầng 6',
    category: 'classroom',
    description: 'Phòng học D.603 dãy trên Tầng 6 Tòa Nhà D',
    nearestAccess: 'CT1 / Thang máy',
    coords: { x: 274, y: 24, width: 196, height: 106, lines: ['D.603', 'Phòng học'] },
  },
  d_604: {
    id: 'd_604',
    code: 'D.604',
    name: 'Phòng học D.604',
    shortBadge: 'D.604',
    floor: 'floor6',
    floorLabel: 'Tầng 6',
    category: 'classroom',
    description: 'Phòng học D.604 dãy trên Tầng 6 Tòa Nhà D',
    nearestAccess: 'Thang máy / CT2',
    coords: { x: 476, y: 24, width: 168, height: 106, lines: ['D.604', 'Phòng học'] },
  },
  d_605: {
    id: 'd_605',
    code: 'D.605',
    name: 'Phòng học D.605',
    shortBadge: 'D.605',
    floor: 'floor6',
    floorLabel: 'Tầng 6',
    category: 'classroom',
    description: 'Phòng học D.605 cánh phải Tầng 6 Tòa Nhà D',
    nearestAccess: 'CT2 / Thang máy',
    coords: { x: 650, y: 24, width: 126, height: 246, lines: ['D.605', 'Phòng học'] },
  },
  d_601: {
    id: 'd_601',
    code: 'D.601',
    name: 'Phòng học D.601',
    shortBadge: 'D.601',
    floor: 'floor6',
    floorLabel: 'Tầng 6',
    category: 'classroom',
    description: 'Phòng học lớn D.601 Tầng 6 Tòa Nhà D',
    nearestAccess: 'Thang máy / CT1',
    coords: { x: 174, y: 570, width: 422, height: 126, lines: ['D.601', 'Phòng học'] },
  },
  d_6_ct1: {
    id: 'd_6_ct1',
    code: 'CT1',
    name: 'Cầu thang bộ 1 (Tầng 6)',
    shortBadge: 'CT1',
    floor: 'floor6',
    floorLabel: 'Tầng 6',
    category: 'stairs',
    description: 'Cầu thang bộ cánh trái Tầng 6 Tòa D',
    nearestAccess: 'CT1',
    coords: { x: 24, y: 276, width: 118, height: 112 },
  },
  d_6_wc_nam: {
    id: 'd_6_wc_nam',
    code: 'WC Nam',
    name: 'WC Nam (Tầng 6)',
    shortBadge: 'WC-M',
    floor: 'floor6',
    floorLabel: 'Tầng 6',
    category: 'restroom',
    description: 'Nhà vệ sinh Nam Tầng 6 Tòa D',
    nearestAccess: 'CT1',
    coords: { x: 24, y: 394, width: 144, height: 108, lines: ['WC Nam'] },
  },
  d_6_wc_nu: {
    id: 'd_6_wc_nu',
    code: 'WC Nữ',
    name: 'WC Nữ (Tầng 6)',
    shortBadge: 'WC-F',
    floor: 'floor6',
    floorLabel: 'Tầng 6',
    category: 'restroom',
    description: 'Nhà vệ sinh Nữ Tầng 6 Tòa D',
    nearestAccess: 'CT1',
    coords: { x: 24, y: 508, width: 144, height: 188, lines: ['WC Nữ'] },
  },
  d_6_ct2: {
    id: 'd_6_ct2',
    code: 'CT2',
    name: 'Cầu thang bộ 2 (Tầng 6)',
    shortBadge: 'CT2',
    floor: 'floor6',
    floorLabel: 'Tầng 6',
    category: 'stairs',
    description: 'Cầu thang bộ cánh phải Tầng 6 Tòa D',
    nearestAccess: 'CT2',
    coords: { x: 650, y: 276, width: 126, height: 112 },
  },
  d_6_tm: {
    id: 'd_6_tm',
    code: 'TM',
    name: 'Thang máy (Tầng 6)',
    shortBadge: 'TM',
    floor: 'floor6',
    floorLabel: 'Tầng 6',
    category: 'elevator',
    description: 'Thang máy Tòa D cánh phải Tầng 6',
    nearestAccess: 'Thang máy',
    coords: { x: 650, y: 394, width: 126, height: 100, lines: ['Thang máy'] },
  },
  d_6_tech: {
    id: 'd_6_tech',
    code: 'KT',
    name: 'Phòng Kỹ thuật (Tầng 6)',
    shortBadge: 'KT',
    floor: 'floor6',
    floorLabel: 'Tầng 6',
    category: 'utility',
    description: 'Phòng kỹ thuật góc dưới phải Tầng 6 Tòa D',
    nearestAccess: 'Thang máy',
    coords: { x: 602, y: 500, width: 174, height: 196, lines: ['Kỹ thuật'] },
  },
};

function stripDiacriticsD(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

export function normalizeBuildingDRoomCode(rawCode: string): string {
  const cleaned = rawCode.trim().toUpperCase();
  if (cleaned.includes('.') || cleaned.includes('&')) return cleaned;
  if (/^D\d/.test(cleaned)) {
    return `D.${cleaned.slice(1)}`;
  }
  return cleaned;
}

export function getRoomDByCode(rawCode: string): RoomDInfo | undefined {
  const cleaned = rawCode.trim().toUpperCase();
  const wcMatch = /^WC-D-T([1-6])-(NAM|NU)$/.exec(cleaned);
  if (wcMatch) {
    const id = `d_${wcMatch[1]}_wc_${wcMatch[2].toLowerCase()}`;
    if (TOA_D_ROOMS[id]) return TOA_D_ROOMS[id];
  }
  const normalized = normalizeBuildingDRoomCode(cleaned);
  return Object.values(TOA_D_ROOMS).find(
    (room) =>
      room.code.toUpperCase() === normalized ||
      room.code.toUpperCase() === cleaned ||
      room.aliases?.some((a) => a.toUpperCase() === cleaned || a.toUpperCase() === normalized)
  );
}

export function searchRoomsD(query: string): RoomDInfo[] {
  const q = query.trim().toLowerCase();
  if (!q) return Object.values(TOA_D_ROOMS).filter((r) => r.category !== 'void');
  const qAscii = stripDiacriticsD(q);
  const qCompact = qAscii.replace(/\./g, '');
  const normalizedQ = qAscii.replace(/^d(\d)/, 'd.$1');
  return Object.values(TOA_D_ROOMS).filter(
    (room) =>
      room.category !== 'void' &&
      (stripDiacriticsD(room.code).includes(qAscii) ||
        stripDiacriticsD(room.code).replace(/\./g, '').includes(qCompact) ||
        stripDiacriticsD(room.code).includes(normalizedQ) ||
        stripDiacriticsD(room.name).includes(qAscii) ||
        stripDiacriticsD(room.description).includes(qAscii) ||
        stripDiacriticsD(room.floorLabel).includes(qAscii) ||
        room.aliases?.some((a) => stripDiacriticsD(a).includes(qAscii)))
  );
}
