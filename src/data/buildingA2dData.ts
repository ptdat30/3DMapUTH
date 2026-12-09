// ============================================================================
// UTH Indoor Wayfinding 2D System - Tòa A (Building A - Cơ sở 1)
// Data Single Source of Truth - 2 Tầng (Tầng Trệt & Tầng 1, Kiến trúc 3 khối đối xứng)
// ============================================================================

export type BuildingAFloor = 'ground' | 'floor1';

export type RoomACategory = 'classroom' | 'office' | 'hall' | 'lab' | 'stairs' | 'restroom';

export interface RoomAInfo {
  id: string;
  code: string;
  name: string;
  shortBadge: string;
  floor: BuildingAFloor;
  floorLabel: string;
  category: RoomACategory;
  description: string;
  nearestAccess: string;
  coords: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export const FLOOR_A_INFO: Record<
  BuildingAFloor,
  { label: string; shortLabel: string; level: number }
> = {
  ground: { label: 'Tầng Trệt', shortLabel: 'Trệt', level: 0 },
  floor1: { label: 'Tầng 1', shortLabel: 'T1', level: 1 },
};

export const FLOOR_A_ORDER: BuildingAFloor[] = ['ground', 'floor1'];

export const FLOOR_A_IMAGE_MAP: Record<BuildingAFloor, string> = {
  ground: '/toaa/2d/tret.png',
  floor1: '/toaa/2d/tang1.png',
};

// Standardized 3-section symmetrical viewBox: 0 0 1140 500
// Left Wing: x 24..376, y 124..376
// Central Lobby / Hội trường: x 384..736, y 44..456
// Right Wing: x 744..1116, y 124..376
export const TOA_A_ROOMS: Record<string, RoomAInfo> = {
  // ---- TẦNG TRỆT (GROUND) ----
  a_0_ct1: {
    id: 'a_0_ct1',
    code: 'CT1',
    name: 'Cầu thang 1 (Cánh trái trên)',
    shortBadge: 'CT1',
    floor: 'ground',
    floorLabel: 'Tầng Trệt',
    category: 'stairs',
    description: 'Cầu thang bộ góc trên trái Tầng Trệt Tòa A',
    nearestAccess: 'Cổng 1',
    coords: { x: 24, y: 74, width: 48, height: 48 },
  },
  a_0_ct2: {
    id: 'a_0_ct2',
    code: 'CT2',
    name: 'Cầu thang 2 (Cánh trái dưới)',
    shortBadge: 'CT2',
    floor: 'ground',
    floorLabel: 'Tầng Trệt',
    category: 'stairs',
    description: 'Cầu thang bộ góc dưới trái Tầng Trệt Tòa A',
    nearestAccess: 'Cổng 3',
    coords: { x: 24, y: 378, width: 48, height: 48 },
  },
  a_0_htsv: {
    id: 'a_0_htsv',
    code: 'P.HTSV',
    name: 'Phòng hỗ trợ sinh viên',
    shortBadge: 'Phòng hỗ trợ sinh viên',
    floor: 'ground',
    floorLabel: 'Tầng Trệt',
    category: 'office',
    description: 'Phòng Hỗ trợ Sinh viên nằm ở cánh trái Tầng Trệt Tòa A',
    nearestAccess: 'Cổng 1 / Cổng 3',
    coords: { x: 28, y: 128, width: 170, height: 244 },
  },
  a_0_wcnam: {
    id: 'a_0_wcnam',
    code: 'WC Nam',
    name: 'WC Nam (Tầng Trệt)',
    shortBadge: 'WC Nam',
    floor: 'ground',
    floorLabel: 'Tầng Trệt',
    category: 'restroom',
    description: 'Nhà vệ sinh Nam cánh trái Tầng Trệt Tòa A',
    nearestAccess: 'Cổng 1',
    coords: { x: 268, y: 128, width: 52, height: 82 },
  },
  a_0_wcnu: {
    id: 'a_0_wcnu',
    code: 'WC Nữ',
    name: 'WC Nữ (Tầng Trệt)',
    shortBadge: 'WC Nữ',
    floor: 'ground',
    floorLabel: 'Tầng Trệt',
    category: 'restroom',
    description: 'Nhà vệ sinh Nữ cánh trái Tầng Trệt Tòa A',
    nearestAccess: 'Cổng 3',
    coords: { x: 268, y: 290, width: 52, height: 82 },
  },
  a_0_ct3: {
    id: 'a_0_ct3',
    code: 'CT3',
    name: 'Cầu thang 3 (Giữa trái trên)',
    shortBadge: 'CT3',
    floor: 'ground',
    floorLabel: 'Tầng Trệt',
    category: 'stairs',
    description: 'Cầu thang bộ giáp sảnh chính phía trên Tầng Trệt Tòa A',
    nearestAccess: 'Cổng 1',
    coords: { x: 324, y: 128, width: 52, height: 82 },
  },
  a_0_ct4: {
    id: 'a_0_ct4',
    code: 'CT4',
    name: 'Cầu thang 4 (Giữa trái dưới)',
    shortBadge: 'CT4',
    floor: 'ground',
    floorLabel: 'Tầng Trệt',
    category: 'stairs',
    description: 'Cầu thang bộ giáp sảnh chính phía dưới Tầng Trệt Tòa A',
    nearestAccess: 'Cổng 3',
    coords: { x: 324, y: 290, width: 52, height: 82 },
  },
  a_0_truc: {
    id: 'a_0_truc',
    code: 'Thường trực',
    name: 'Phòng thường trực',
    shortBadge: 'Phòng thường trực',
    floor: 'ground',
    floorLabel: 'Tầng Trệt',
    category: 'office',
    description: 'Phòng thường trực nằm ngay góc trên trái Sảnh chính Tòa A',
    nearestAccess: 'Cổng 1',
    coords: { x: 388, y: 82, width: 56, height: 74 },
  },
  a_001a: {
    id: 'a_001a',
    code: 'A001A',
    name: 'Trung tâm Tư vấn Tuyển sinh A001A',
    shortBadge: 'A001A',
    floor: 'ground',
    floorLabel: 'Tầng Trệt',
    category: 'office',
    description: 'Phòng A001A — Trung tâm Tư vấn Tuyển sinh tại Sảnh chính Tầng Trệt Tòa A',
    nearestAccess: 'Cổng 1 / Cổng 2',
    coords: { x: 492, y: 50, width: 136, height: 96 },
  },
  a_0_ttdh: {
    id: 'a_0_ttdh',
    code: 'P.TTĐH',
    name: 'Trung tâm điều hành',
    shortBadge: 'TT Điều hành',
    floor: 'ground',
    floorLabel: 'Tầng Trệt',
    category: 'office',
    description: 'Trung tâm điều hành tại khu vực Sảnh chính Tầng Trệt Tòa A',
    nearestAccess: 'Cổng 1 / Cổng 2',
    coords: { x: 472, y: 164, width: 176, height: 86 },
  },
  a_0_ct5: {
    id: 'a_0_ct5',
    code: 'CT5',
    name: 'Cầu thang 5 (Sảnh phải trên)',
    shortBadge: 'CT5',
    floor: 'ground',
    floorLabel: 'Tầng Trệt',
    category: 'stairs',
    description: 'Cầu thang bộ góc trên phải Sảnh chính Tầng Trệt Tòa A',
    nearestAccess: 'Cổng 2',
    coords: { x: 688, y: 48, width: 44, height: 50 },
  },
  a_0_dstdc: {
    id: 'a_0_dstdc',
    code: 'P.ĐSTĐC',
    name: 'Phòng mô phỏng Điều khiển & khai thác Đường sắt tốc độ cao',
    shortBadge: 'Phòng mô phỏng ĐSTĐC',
    floor: 'ground',
    floorLabel: 'Tầng Trệt',
    category: 'lab',
    description: 'Phòng mô phỏng Điều khiển và khai thác Đường sắt tốc độ cao — cánh phải Tầng Trệt Tòa A',
    nearestAccess: 'Cổng 2 / Cổng 4',
    coords: { x: 748, y: 128, width: 364, height: 244 },
  },
  a_0_ct6: {
    id: 'a_0_ct6',
    code: 'CT6',
    name: 'Cầu thang 6 (Cánh phải dưới)',
    shortBadge: 'CT6',
    floor: 'ground',
    floorLabel: 'Tầng Trệt',
    category: 'stairs',
    description: 'Cầu thang bộ góc dưới phải Tầng Trệt Tòa A',
    nearestAccess: 'Cổng 4',
    coords: { x: 1068, y: 378, width: 48, height: 50 },
  },

  // ---- TẦNG 1 (FLOOR 1) ----
  a_1_ct1: {
    id: 'a_1_ct1',
    code: 'CT1',
    name: 'Cầu thang 1 (Cánh trái trên)',
    shortBadge: 'CT1',
    floor: 'floor1',
    floorLabel: 'Tầng 1',
    category: 'stairs',
    description: 'Cầu thang bộ góc trên trái Tầng 1 Tòa A',
    nearestAccess: 'CT1',
    coords: { x: 24, y: 68, width: 52, height: 52 },
  },
  a_1_ct2: {
    id: 'a_1_ct2',
    code: 'CT2',
    name: 'Cầu thang 2 (Cánh trái dưới)',
    shortBadge: 'CT2',
    floor: 'floor1',
    floorLabel: 'Tầng 1',
    category: 'stairs',
    description: 'Cầu thang bộ góc dưới trái Tầng 1 Tòa A',
    nearestAccess: 'CT2',
    coords: { x: 24, y: 380, width: 52, height: 52 },
  },
  a_1_daotao: {
    id: 'a_1_daotao',
    code: 'P.ĐT',
    name: 'Phòng đào tạo / Trung tâm TT-TV',
    shortBadge: 'Phòng đào tạo • TT-TV',
    floor: 'floor1',
    floorLabel: 'Tầng 1',
    category: 'office',
    description: 'Phòng Đào tạo & Trung tâm Thông tin - Thư viện tại cánh trái Tầng 1 Tòa A',
    nearestAccess: 'CT1 / CT3',
    coords: { x: 28, y: 126, width: 292, height: 248 },
  },
  a_1_ct3: {
    id: 'a_1_ct3',
    code: 'CT3',
    name: 'Cầu thang 3 (Giáp Hội trường trên)',
    shortBadge: 'CT3',
    floor: 'floor1',
    floorLabel: 'Tầng 1',
    category: 'stairs',
    description: 'Cầu thang bộ lên Hội trường phía trên Tầng 1 Tòa A',
    nearestAccess: 'CT3',
    coords: { x: 324, y: 158, width: 52, height: 74 },
  },
  a_1_ct4: {
    id: 'a_1_ct4',
    code: 'CT4',
    name: 'Cầu thang 4 (Giáp Hội trường dưới)',
    shortBadge: 'CT4',
    floor: 'floor1',
    floorLabel: 'Tầng 1',
    category: 'stairs',
    description: 'Cầu thang bộ lên Hội trường phía dưới Tầng 1 Tòa A',
    nearestAccess: 'CT4',
    coords: { x: 324, y: 268, width: 52, height: 74 },
  },
  a_1_hoitruong: {
    id: 'a_1_hoitruong',
    code: 'Hội trường',
    name: 'Hội trường lớn Tòa A',
    shortBadge: 'Hội trường',
    floor: 'floor1',
    floorLabel: 'Tầng 1',
    category: 'hall',
    description: 'Hội trường trung tâm Tầng 1 Tòa Nhà A',
    nearestAccess: 'CT3 / CT4',
    coords: { x: 386, y: 50, width: 348, height: 400 },
  },
  a_104: {
    id: 'a_104',
    code: 'A104',
    name: 'Phòng A104',
    shortBadge: 'A104',
    floor: 'floor1',
    floorLabel: 'Tầng 1',
    category: 'classroom',
    description: 'Phòng A104 dãy trên cánh phải Tầng 1 Tòa Nhà A',
    nearestAccess: 'CT5',
    coords: { x: 748, y: 126, width: 118, height: 96 },
  },
  a_102: {
    id: 'a_102',
    code: 'A102',
    name: 'Phòng A102',
    shortBadge: 'A102',
    floor: 'floor1',
    floorLabel: 'Tầng 1',
    category: 'classroom',
    description: 'Phòng A102 dãy trên cánh phải Tầng 1 Tòa Nhà A',
    nearestAccess: 'CT5',
    coords: { x: 872, y: 126, width: 118, height: 96 },
  },
  a_1_wc: {
    id: 'a_1_wc',
    code: 'WC',
    name: 'WC (Tầng 1)',
    shortBadge: 'WC',
    floor: 'floor1',
    floorLabel: 'Tầng 1',
    category: 'restroom',
    description: 'Nhà vệ sinh góc trên phải Tầng 1 Tòa A',
    nearestAccess: 'CT5',
    coords: { x: 996, y: 126, width: 114, height: 96 },
  },
  a_103: {
    id: 'a_103',
    code: 'A103',
    name: 'Phòng A103',
    shortBadge: 'A103',
    floor: 'floor1',
    floorLabel: 'Tầng 1',
    category: 'classroom',
    description: 'Phòng A103 dãy dưới cánh phải Tầng 1 Tòa Nhà A',
    nearestAccess: 'CT6',
    coords: { x: 748, y: 278, width: 118, height: 96 },
  },
  a_101: {
    id: 'a_101',
    code: 'A101',
    name: 'Phòng A101',
    shortBadge: 'A101',
    floor: 'floor1',
    floorLabel: 'Tầng 1',
    category: 'classroom',
    description: 'Phòng A101 dãy dưới cánh phải Tầng 1 Tòa Nhà A',
    nearestAccess: 'CT6',
    coords: { x: 872, y: 278, width: 118, height: 96 },
  },
  a_1_ct5: {
    id: 'a_1_ct5',
    code: 'CT5',
    name: 'Cầu thang 5 (Cánh phải)',
    shortBadge: 'CT5',
    floor: 'floor1',
    floorLabel: 'Tầng 1',
    category: 'stairs',
    description: 'Cầu thang bộ cuối hành lang phải Tầng 1 Tòa A',
    nearestAccess: 'CT5',
    coords: { x: 1054, y: 232, width: 56, height: 90 },
  },
  a_1_ct6: {
    id: 'a_1_ct6',
    code: 'CT6',
    name: 'Cầu thang 6 (Cánh phải dưới)',
    shortBadge: 'CT6',
    floor: 'floor1',
    floorLabel: 'Tầng 1',
    category: 'stairs',
    description: 'Cầu thang bộ góc dưới phải Tầng 1 Tòa A',
    nearestAccess: 'CT6',
    coords: { x: 1054, y: 326, width: 56, height: 50 },
  },
};

function stripDiacriticsA(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

export function normalizeBuildingARoomCode(rawCode: string): string {
  const cleaned = rawCode.trim().toUpperCase().replace(/\./g, '');
  if (cleaned === 'A001A' || cleaned === 'A001') return 'A001A';
  if (/^A10[1-4]$/.test(cleaned)) return cleaned;
  return rawCode.trim();
}

export function getRoomAByCode(code: string, fallbackName?: string): RoomAInfo | undefined {
  const rawLow = code.trim().toLowerCase();
  const compact = stripDiacriticsA(rawLow).replace(/\./g, '');

  const exact = Object.values(TOA_A_ROOMS).find(
    (r) => stripDiacriticsA(r.code).replace(/\./g, '') === compact
  );
  if (exact) return exact;

  // Check specific room name/keyword patterns BEFORE generic "khu a" fallback
  const combined = stripDiacriticsA(`${code} ${fallbackName ?? ''}`);

  if (combined.includes('hoi truong')) {
    return TOA_A_ROOMS['a_1_hoitruong'];
  }
  if (combined.includes('dao tao') || combined.includes('tt-tv')) {
    return TOA_A_ROOMS['a_1_daotao'];
  }
  if (combined.includes('duong sat') || combined.includes('mo phong') || combined.includes('dstdc')) {
    return TOA_A_ROOMS['a_0_dstdc'];
  }
  if (combined.includes('dieu hanh') || combined.includes('ttdh')) {
    return TOA_A_ROOMS['a_0_ttdh'];
  }
  if (combined.includes('thuong truc')) {
    return TOA_A_ROOMS['a_0_truc'];
  }
  if (combined.includes('ho tro') || combined.includes('htsv')) {
    return TOA_A_ROOMS['a_0_htsv'];
  }
  if (combined.includes('tuyen sinh') || combined.includes('tu van') || combined.includes('a001')) {
    return TOA_A_ROOMS['a_001a'];
  }
  if (combined.includes('wc-a-t0-nam') || (combined.includes('wc') && combined.includes('nam') && !combined.includes('t1'))) {
    return TOA_A_ROOMS['a_0_wcnam'];
  }
  if (combined.includes('wc-a-t0-nu') || (combined.includes('wc') && combined.includes('nu') && !combined.includes('t1'))) {
    return TOA_A_ROOMS['a_0_wcnu'];
  }
  if (combined.includes('wc-t1') || (combined.includes('wc') && combined.includes('t1'))) {
    return TOA_A_ROOMS['a_1_wc'];
  }
  if (combined.includes('khu a')) {
    return TOA_A_ROOMS['a_001a'];
  }
  return undefined;
}

export function searchRoomsA(query: string): RoomAInfo[] {
  const q = query.trim().toLowerCase();
  if (!q) return Object.values(TOA_A_ROOMS);
  const qAscii = stripDiacriticsA(q);
  const compact = qAscii.replace(/\./g, '');
  return Object.values(TOA_A_ROOMS).filter((r) => {
    const codeNorm = stripDiacriticsA(r.code).replace(/\./g, '');
    return (
      codeNorm.includes(compact) ||
      stripDiacriticsA(r.name).includes(qAscii) ||
      stripDiacriticsA(r.description).includes(qAscii) ||
      stripDiacriticsA(r.floorLabel).includes(qAscii)
    );
  });
}
