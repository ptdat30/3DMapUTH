// ============================================================================
// SHARED INDOOR 2D WAYFINDING ENGINE & WARM MINIMALIST DESIGN TOKENS
// Provides unified polyline routing, entrance gates, turn-by-turn steps,
// and Warm Minimalist color tokens (chuẩn Tòa K) for CS1 Buildings A, C, D, E, F.
// ============================================================================

export interface Point2D {
  x: number;
  y: number;
}

export interface IndoorGateOption {
  id: string;
  shortLabel: string;
  name: string;
  /** Corridor entry anchor on ground floor (SVG coords) */
  groundPoint: Point2D;
  /** Nearest staircase anchor when routing on upper floors (SVG coords) */
  upperPoint: Point2D;
  stairsHint: string;
}

export interface ComputedIndoorRoute {
  waypoints: Point2D[];
  pathD: string;
  distanceMeters: number;
  etaMinutes: number;
  instructions: string[];
  arrowMarkers: Array<{ x: number; y: number; angleDeg: number }>;
}

/**
 * Chuẩn màu Kiến trúc Tối giản Tông ấm (Warm Minimalist Palette - UTH Design System).
 */
export const UTH_2D_TOKENS = {
  bgCanvas: '#FAF7F2',
  bgCorridor: '#F3EFEA',
  borderWall: '#4A4540',
  roomPrimary: '#FAF2E6',
  roomSecondary: '#C8BEB3',
  roomOffice: '#CDB07A',
  roomActive: '#FDE6C4',
  stairBg: '#605B55',
  stairStripe: '#48443F',
  wcBg: '#B5C2C9',
  routeTeal: '#0F4C5C',
  routeSub: '#E8F2F4',
  textDark: '#1A1817',
  textLight: '#FFFFFF',
  doorArc: '#7A736B',
  gateGreen: '#0F766E',
} as const;

/**
 * Collapse consecutive duplicate or collinear points and build SVG path `M x y L ...`.
 */
export function buildSvgPathD(points: Point2D[]): string {
  if (points.length === 0) return '';
  const deduped: Point2D[] = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const prev = deduped[deduped.length - 1];
    const curr = points[i];
    if (Math.hypot(curr.x - prev.x, curr.y - prev.y) > 2) {
      deduped.push(curr);
    }
  }
  return deduped
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${Math.round(p.x)} ${Math.round(p.y)}`)
    .join(' ');
}

/**
 * Compute physical length in meters from SVG polyline coordinates.
 */
export function computeRouteMeters(points: Point2D[], pxPerMeter = 18): number {
  let totalPx = 0;
  for (let i = 0; i < points.length - 1; i++) {
    totalPx += Math.hypot(points[i + 1].x - points[i].x, points[i + 1].y - points[i].y);
  }
  return Math.max(4, Math.round(totalPx / pxPerMeter));
}

/**
 * Generate directional arrowheads along longer segments of an SVG route.
 */
export function buildRouteArrows(
  points: Point2D[]
): Array<{ x: number; y: number; angleDeg: number }> {
  const arrows: Array<{ x: number; y: number; angleDeg: number }> = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len < 48) continue;
    const angleDeg = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
    arrows.push({
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      angleDeg,
    });
  }
  return arrows;
}

/**
 * Interpolate a point along a polyline for `progress` in [0, 1].
 */
export function interpolatePolylinePoint(
  points: Point2D[],
  progress: number
): { x: number; y: number; angleDeg: number } {
  if (points.length === 0) return { x: 0, y: 0, angleDeg: 0 };
  if (points.length === 1) return { x: points[0].x, y: points[0].y, angleDeg: 0 };

  const clamped = Math.max(0, Math.min(1, progress));
  const segLens: number[] = [];
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const d = Math.hypot(points[i + 1].x - points[i].x, points[i + 1].y - points[i].y);
    segLens.push(d);
    total += d;
  }
  if (total === 0) return { x: points[0].x, y: points[0].y, angleDeg: 0 };

  let targetDist = clamped * total;
  for (let i = 0; i < segLens.length; i++) {
    const segLen = segLens[i];
    if (targetDist <= segLen || i === segLens.length - 1) {
      const t = segLen > 0 ? Math.min(1, Math.max(0, targetDist / segLen)) : 0;
      const a = points[i];
      const b = points[i + 1];
      const angleDeg = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        angleDeg,
      };
    }
    targetDist -= segLen;
  }
  const last = points[points.length - 1];
  return { x: last.x, y: last.y, angleDeg: 0 };
}

// ============================================================================
// PER-BUILDING GATE DEFINITIONS & INDOOR CORRIDOR ROUTING
// ============================================================================

export const BUILDING_A_GATES: IndoorGateOption[] = [
  {
    id: 'a_gate_1',
    shortLabel: 'Cổng 1',
    name: 'Cổng 1 • Bắc Trái (Sảnh chính)',
    groundPoint: { x: 462, y: 58 },
    upperPoint: { x: 350, y: 248 },
    stairsHint: 'CT3',
  },
  {
    id: 'a_gate_2',
    shortLabel: 'Cổng 2',
    name: 'Cổng 2 • Bắc Phải (Sảnh chính)',
    groundPoint: { x: 658, y: 58 },
    upperPoint: { x: 742, y: 248 },
    stairsHint: 'CT5',
  },
  {
    id: 'a_gate_3',
    shortLabel: 'Cổng 3',
    name: 'Cổng 3 • Nam Trái (Gần đường Võ Oanh)',
    groundPoint: { x: 468, y: 444 },
    upperPoint: { x: 350, y: 248 },
    stairsHint: 'CT4',
  },
  {
    id: 'a_gate_4',
    shortLabel: 'Cổng 4',
    name: 'Cổng 4 • Nam Phải (Gần đường Võ Oanh)',
    groundPoint: { x: 652, y: 444 },
    upperPoint: { x: 742, y: 248 },
    stairsHint: 'CT6',
  },
];

export const BUILDING_A_STAIRS: IndoorGateOption[] = [
  {
    id: 'a_stair_ct6',
    shortLabel: 'CT6',
    name: 'Cầu thang 6 • Cánh phải & Hội trường',
    groundPoint: { x: 1068, y: 403 },
    upperPoint: { x: 1068, y: 403 },
    stairsHint: 'CT6',
  },
  {
    id: 'a_stair_ct5',
    shortLabel: 'CT5',
    name: 'Cầu thang 5 • Cánh phải (A101 – A104)',
    groundPoint: { x: 1054, y: 248 },
    upperPoint: { x: 1054, y: 248 },
    stairsHint: 'CT5',
  },
  {
    id: 'a_stair_ct3',
    shortLabel: 'CT3',
    name: 'Cầu thang 3 • Cánh trái (P.Đào tạo)',
    groundPoint: { x: 350, y: 248 },
    upperPoint: { x: 350, y: 248 },
    stairsHint: 'CT3',
  },
  {
    id: 'a_stair_ct4',
    shortLabel: 'CT4',
    name: 'Cầu thang 4 • Cánh trái (P.Đào tạo)',
    groundPoint: { x: 350, y: 248 },
    upperPoint: { x: 350, y: 248 },
    stairsHint: 'CT4',
  },
];

export function getNearestStairForGateBuildingA(gateId: string): string {
  switch (gateId) {
    case 'a_gate_1':
      return 'a_stair_ct3';
    case 'a_gate_2':
      return 'a_stair_ct5';
    case 'a_gate_3':
      return 'a_stair_ct4';
    case 'a_gate_4':
      return 'a_stair_ct6';
    default:
      return 'a_stair_ct3';
  }
}

export function getNearestStairIdBuildingA(room: {
  code: string;
  nearestAccess: string;
  coords: { x: number; width: number };
}): string {
  if (room.coords.x >= 386 || room.code === 'CT6') return 'a_stair_ct6';
  if (room.code === 'CT4' || room.code === 'CT2' || room.nearestAccess.includes('CT4')) {
    return 'a_stair_ct4';
  }
  return 'a_stair_ct3';
}

export const BUILDING_C_GATES: IndoorGateOption[] = [
  {
    id: 'c_gate_1',
    shortLabel: 'Cổng 1',
    name: 'Cổng 1 • Đầu Nam (Gần CT1)',
    groundPoint: { x: 158, y: 562 },
    upperPoint: { x: 158, y: 562 },
    stairsHint: 'CT1',
  },
  {
    id: 'c_gate_2',
    shortLabel: 'Cổng 2',
    name: 'Cổng 2 • Góc L Chính',
    groundPoint: { x: 194, y: 176 },
    upperPoint: { x: 158, y: 146 },
    stairsHint: 'CT1 / Góc L',
  },
  {
    id: 'c_gate_3',
    shortLabel: 'Cổng 3',
    name: 'Cổng 3 • Cánh Đông (Gần CT2)',
    groundPoint: { x: 1064, y: 146 },
    upperPoint: { x: 1064, y: 146 },
    stairsHint: 'CT2',
  },
];

export const BUILDING_C_STAIRS: IndoorGateOption[] = [
  {
    id: 'c_stair_ct1',
    shortLabel: 'CT1',
    name: 'Cầu thang 1 • Đầu Nam (C*01 – C*04)',
    groundPoint: { x: 158, y: 560 },
    upperPoint: { x: 158, y: 560 },
    stairsHint: 'CT1',
  },
  {
    id: 'c_stair_ct2',
    shortLabel: 'CT2',
    name: 'Cầu thang 2 • Cánh Đông (C*05 – C*10)',
    groundPoint: { x: 1064, y: 146 },
    upperPoint: { x: 1064, y: 146 },
    stairsHint: 'CT2',
  },
];

export function getNearestStairForGateBuildingC(gateId: string): string {
  // Cổng 1 (đầu Nam, sát CT1) & Cổng 2 (góc chữ L, gần CT1 hơn CT2) -> CT1; Cổng 3 (cánh Đông, sát CT2) -> CT2
  return gateId === 'c_gate_3' ? 'c_stair_ct2' : 'c_stair_ct1';
}

export function getNearestStairIdBuildingC(room: {
  code: string;
  nearestAccess: string;
  coords: { x: number; y: number; width: number };
}): string {
  if (room.code === 'CT2' || room.nearestAccess.includes('CT2')) return 'c_stair_ct2';
  if (room.code === 'CT1' || room.nearestAccess.includes('CT1')) return 'c_stair_ct1';
  const cx = room.coords.x + room.coords.width / 2;
  return cx >= 620 ? 'c_stair_ct2' : 'c_stair_ct1';
}

export const BUILDING_D_GATES: IndoorGateOption[] = [
  {
    id: 'd_gate_1',
    shortLabel: 'Cổng 1',
    name: 'Cổng 1 • Lối Bắc (Gần CT1)',
    groundPoint: { x: 400, y: 38 },
    upperPoint: { x: 198, y: 120 },
    stairsHint: 'CT1',
  },
  {
    id: 'd_gate_2',
    shortLabel: 'Cổng 2',
    name: 'Cổng 2 • Sảnh Chính Nam (Gần Thang máy)',
    groundPoint: { x: 400, y: 682 },
    upperPoint: { x: 616, y: 340 },
    stairsHint: 'CT2 / Thang máy',
  },
];

export const BUILDING_D_STAIRS: IndoorGateOption[] = [
  {
    id: 'd_stair_ct1',
    shortLabel: 'CT1',
    name: 'Cầu thang 1 • Cánh Tây',
    groundPoint: { x: 212, y: 312 },
    upperPoint: { x: 212, y: 312 },
    stairsHint: 'CT1',
  },
  {
    id: 'd_stair_ct2',
    shortLabel: 'CT2',
    name: 'Cầu thang 2 • Cánh Đông',
    groundPoint: { x: 588, y: 312 },
    upperPoint: { x: 588, y: 312 },
    stairsHint: 'CT2',
  },
  {
    id: 'd_stair_tm',
    shortLabel: 'Thang máy',
    name: 'Thang máy • Cánh Đông',
    groundPoint: { x: 588, y: 430 },
    upperPoint: { x: 588, y: 430 },
    stairsHint: 'Thang máy',
  },
];

export function getNearestStairForGateBuildingD(gateId: string): string {
  // Cổng 1 (Lối Bắc, gần Bảo vệ / CT1) -> CT1; Cổng 2 (Sảnh Nam, gần CT2 / Thang máy) -> CT2
  return gateId === 'd_gate_2' ? 'd_stair_ct2' : 'd_stair_ct1';
}

export function getNearestStairIdBuildingD(room: {
  code: string;
  nearestAccess: string;
  coords: { x: number; y: number; width: number; height: number };
}): string {
  if (room.code === 'TM' || room.nearestAccess.startsWith('Thang máy')) return 'd_stair_tm';
  if (room.code === 'CT2' || room.nearestAccess.startsWith('CT2')) return 'd_stair_ct2';
  if (room.code === 'CT1' || room.nearestAccess.includes('CT1')) return 'd_stair_ct1';
  if (room.nearestAccess.includes('Thang máy')) return 'd_stair_tm';
  if (room.nearestAccess.includes('CT2')) return 'd_stair_ct2';
  const cx = room.coords.x + room.coords.width / 2;
  const cy = room.coords.y + room.coords.height / 2;
  return cx < 400 ? 'd_stair_ct1' : cy > 370 ? 'd_stair_tm' : 'd_stair_ct2';
}

export const BUILDING_E_GATES: IndoorGateOption[] = [
  {
    id: 'e_gate_1',
    shortLabel: 'Cổng 1',
    name: 'Cổng 1 • Cánh Tây (Gần sảnh A–E / CT1)',
    groundPoint: { x: 129, y: 274 },
    upperPoint: { x: 129, y: 266 },
    stairsHint: 'CT1',
  },
  {
    id: 'e_gate_2',
    shortLabel: 'Cổng 2',
    name: 'Cổng 2 • Cánh Đông (Gần CT2)',
    groundPoint: { x: 943, y: 274 },
    upperPoint: { x: 943, y: 266 },
    stairsHint: 'CT2',
  },
];

export const BUILDING_E_STAIRS: IndoorGateOption[] = [
  {
    id: 'e_stair_ct1',
    shortLabel: 'CT1',
    name: 'Cầu thang 1 • Cánh Tây (E*01 – E*02)',
    groundPoint: { x: 129, y: 264 },
    upperPoint: { x: 129, y: 264 },
    stairsHint: 'CT1',
  },
  {
    id: 'e_stair_ct2',
    shortLabel: 'CT2',
    name: 'Cầu thang 2 • Cánh Đông (E*03 – E*04)',
    groundPoint: { x: 914, y: 264 },
    upperPoint: { x: 914, y: 264 },
    stairsHint: 'CT2',
  },
];

export function getNearestStairForGateBuildingE(gateId: string): string {
  // Cổng 1 (Cánh Tây, sát CT1) -> CT1; Cổng 2 (Cánh Đông, sát CT2) -> CT2
  return gateId === 'e_gate_2' ? 'e_stair_ct2' : 'e_stair_ct1';
}

export function getNearestStairIdBuildingE(room: {
  code: string;
  nearestAccess: string;
  coords: { x: number; width: number };
}): string {
  if (room.code === 'CT2' || room.nearestAccess.includes('CT2')) return 'e_stair_ct2';
  if (room.code === 'CT1' || room.nearestAccess.includes('CT1')) return 'e_stair_ct1';
  const cx = room.coords.x + room.coords.width / 2;
  return cx >= 520 ? 'e_stair_ct2' : 'e_stair_ct1';
}

export const BUILDING_F_GATES: IndoorGateOption[] = [
  {
    id: 'f_gate_1',
    shortLabel: 'Cổng Đông',
    name: 'Cổng Chân Tháp • Cánh Đông (Gần Tòa D)',
    groundPoint: { x: 944, y: 82 },
    upperPoint: { x: 907, y: 340 },
    stairsHint: 'CT2 / Thang máy',
  },
  {
    id: 'f_gate_2',
    shortLabel: 'Cổng Tây',
    name: 'Cổng 1 • Hành lang Tây (Gần CT1)',
    groundPoint: { x: 34, y: 441 },
    upperPoint: { x: 159, y: 340 },
    stairsHint: 'CT1',
  },
];

export const BUILDING_F_STAIRS: IndoorGateOption[] = [
  {
    id: 'f_stair_ct1',
    shortLabel: 'CT1',
    name: 'Cầu thang 1 • Cánh Tây (WC, F*01)',
    groundPoint: { x: 159, y: 340 },
    upperPoint: { x: 159, y: 340 },
    stairsHint: 'CT1',
  },
  {
    id: 'f_stair_ct2',
    shortLabel: 'CT2',
    name: 'Cầu thang 2 • Cánh Đông (F*02 – F*03)',
    groundPoint: { x: 907, y: 340 },
    upperPoint: { x: 907, y: 340 },
    stairsHint: 'CT2',
  },
  {
    id: 'f_stair_tm',
    shortLabel: 'Thang máy',
    name: 'Thang máy • Cánh Đông',
    groundPoint: { x: 960, y: 340 },
    upperPoint: { x: 960, y: 340 },
    stairsHint: 'Thang máy',
  },
];

export function getNearestStairForGateBuildingF(gateId: string): string {
  // f_gate_2 = Cổng Tây (Hành lang trái, sát CT1) -> CT1; f_gate_1 = Cổng Đông (Cánh Đông / Căn tin, sát CT2) -> CT2
  return gateId === 'f_gate_2' ? 'f_stair_ct1' : 'f_stair_ct2';
}

export function getNearestStairIdBuildingF(room: {
  code: string;
  nearestAccess: string;
  coords: { x: number; width: number };
}): string {
  if (room.code === 'TM' || room.nearestAccess.startsWith('Thang máy')) return 'f_stair_tm';
  if (room.code === 'CT2') return 'f_stair_ct2';
  if (room.code === 'CT1') return 'f_stair_ct1';
  const cx = room.coords.x + room.coords.width / 2;
  return cx >= 533 ? 'f_stair_ct2' : 'f_stair_ct1';
}

function finalizeRoute(
  waypoints: Point2D[],
  instructions: string[],
  floorLevel: number,
  pxPerMeter = 18
): ComputedIndoorRoute {
  const pathD = buildSvgPathD(waypoints);
  const horizontalMeters = computeRouteMeters(waypoints, pxPerMeter);
  const floorPenalty = floorLevel > 0 ? floorLevel * 12 : 0;
  const distanceMeters = horizontalMeters + floorPenalty;
  const etaMinutes = Math.max(1, Math.ceil(distanceMeters / 55));
  return {
    waypoints,
    pathD,
    distanceMeters,
    etaMinutes,
    instructions,
    arrowMarkers: buildRouteArrows(waypoints),
  };
}

/**
 * Building A corridor route (viewBox 1140x520, symmetrical 3 wings, main corridor y=248).
 */
export function computeRouteBuildingA(
  gate: IndoorGateOption,
  room: { code: string; name: string; floor: 'ground' | 'floor1'; coords: { x: number; y: number; width: number; height: number } }
): ComputedIndoorRoute {
  const isGround = room.floor === 'ground';
  const start = isGround ? gate.groundPoint : gate.upperPoint;
  const corridorY = 248;
  const cx = room.coords.x + room.coords.width / 2;
  const cy = room.coords.y + room.coords.height / 2;
  const topY = room.coords.y;
  const bottomY = room.coords.y + room.coords.height;
  const leftX = room.coords.x;
  const rightX = room.coords.x + room.coords.width;

  // Exterior staircases on Ground Floor (CT1, CT2, CT6) sit OUTSIDE the building walls:
  // route around the exterior walkways instead of cutting through rooms/walls.
  if (isGround && (room.code === 'CT1' || room.code === 'CT2' || room.code === 'CT6')) {
    const northWalkY = 32;
    const southWalkY = 472;
    const leftCornerX = 362;
    const rightCornerX = 758;
    const waypoints: Point2D[] = [start];
    let instructions: string[] = [];

    if (room.code === 'CT1') {
      // Top-left exterior staircase: target right edge (72, 98)
      const targetPt = { x: rightX, y: cy };
      if (gate.id === 'a_gate_1' || gate.id === 'a_gate_2') {
        waypoints.push(
          { x: start.x, y: northWalkY },
          { x: leftCornerX, y: northWalkY },
          { x: leftCornerX, y: targetPt.y },
          targetPt
        );
        instructions = [
          `Từ ${gate.shortLabel}, đi ra lối hành lang ngoài trời phía Bắc Sảnh Chính.`,
          'Rẽ trái men theo góc ngoài tòa nhà về phía Cánh Trái.',
          'Đi thẳng dọc mặt ngoài Cánh Trái tới Cầu thang 1 (CT1).',
        ];
      } else {
        // From South gates (Cổng 3 / Cổng 4): walk straight through Sảnh Chính, exit Cổng 1, go around outside
        const northExitX = gate.id === 'a_gate_3' ? start.x : 462;
        if (Math.abs(start.x - northExitX) > 12) {
          waypoints.push({ x: start.x, y: corridorY }, { x: northExitX, y: corridorY });
        }
        waypoints.push(
          { x: northExitX, y: northWalkY },
          { x: leftCornerX, y: northWalkY },
          { x: leftCornerX, y: targetPt.y },
          targetPt
        );
        instructions = [
          `Đi vào từ ${gate.shortLabel}, đi xuyên qua Sảnh Chính ra ngoài hướng Cổng 1.`,
          'Rẽ trái men theo lối đi ngoài trời dọc mặt ngoài Cánh Trái.',
          'Đi thẳng tới Cầu thang 1 (CT1) ở đầu Cánh Trái.',
        ];
      }
      return finalizeRoute(waypoints, instructions, 0, 20);
    }

    if (room.code === 'CT2') {
      // Bottom-left exterior staircase: target right edge (72, 402)
      const targetPt = { x: rightX, y: cy };
      if (gate.id === 'a_gate_3' || gate.id === 'a_gate_4') {
        waypoints.push(
          { x: start.x, y: southWalkY },
          { x: leftCornerX, y: southWalkY },
          { x: leftCornerX, y: targetPt.y },
          targetPt
        );
        instructions = [
          `Từ ${gate.shortLabel}, đi ra lối hành lang ngoài trời phía Nam Sảnh Chính.`,
          'Rẽ trái men theo góc ngoài tòa nhà về phía Cánh Trái.',
          'Đi thẳng dọc mặt ngoài Cánh Trái tới Cầu thang 2 (CT2).',
        ];
      } else {
        // From North gates (Cổng 1 / Cổng 2): walk straight through Sảnh Chính, exit Cổng 3, go around outside
        const southExitX = gate.id === 'a_gate_1' ? start.x : 468;
        if (Math.abs(start.x - southExitX) > 12) {
          waypoints.push({ x: start.x, y: corridorY }, { x: southExitX, y: corridorY });
        }
        waypoints.push(
          { x: southExitX, y: southWalkY },
          { x: leftCornerX, y: southWalkY },
          { x: leftCornerX, y: targetPt.y },
          targetPt
        );
        instructions = [
          `Đi vào từ ${gate.shortLabel}, đi xuyên qua Sảnh Chính ra ngoài hướng Cổng 3.`,
          'Rẽ phải men theo lối đi ngoài trời dọc mặt ngoài Cánh Trái.',
          'Đi thẳng tới Cầu thang 2 (CT2) ở đầu Cánh Trái.',
        ];
      }
      return finalizeRoute(waypoints, instructions, 0, 20);
    }

    // CT6: Bottom-right exterior staircase, target left edge (1068, 403)
    const targetPt = { x: leftX, y: cy };
    if (gate.id === 'a_gate_3' || gate.id === 'a_gate_4') {
      waypoints.push(
        { x: start.x, y: southWalkY },
        { x: rightCornerX, y: southWalkY },
        { x: rightCornerX, y: targetPt.y },
        targetPt
      );
      instructions = [
        `Từ ${gate.shortLabel}, đi ra lối hành lang ngoài trời phía Nam Sảnh Chính.`,
        'Rẽ phải men theo góc ngoài tòa nhà về phía Cánh Phải.',
        'Đi thẳng dọc mặt ngoài Cánh Phải tới Cầu thang 6 (CT6).',
      ];
    } else {
      // From North gates (Cổng 1 / Cổng 2): walk straight through Sảnh Chính out Cổng 4, then outside to CT6
      const southExitX = gate.id === 'a_gate_2' ? start.x : 652;
      if (Math.abs(start.x - southExitX) > 12) {
        waypoints.push({ x: start.x, y: corridorY }, { x: southExitX, y: corridorY });
      }
      waypoints.push(
        { x: southExitX, y: southWalkY },
        { x: rightCornerX, y: southWalkY },
        { x: rightCornerX, y: targetPt.y },
        targetPt
      );
      instructions = [
        `Đi vào từ ${gate.shortLabel}, đi xuyên qua Sảnh Chính ra ngoài hướng Cổng 4.`,
        'Rẽ trái men theo lối đi ngoài trời dọc mặt ngoài Cánh Phải.',
        'Đi thẳng tới Cầu thang 6 (CT6) ở cuối Cánh Phải.',
      ];
    }
    return finalizeRoute(waypoints, instructions, 0, 20);
  }

  // Floor 1 routing:
  // - Left wing of Hội trường (Phòng đào tạo, CT1..CT4): no route line drawn (only highlight + destination pin)
  // - Right wing (A101..A104, WC, CT5, CT6) & Hội trường: route from the selected staircase (CT6, CT5, CT3, or CT4)
  if (!isGround) {
    if (rightX <= 380) {
      const instructions = [
        `Từ Cầu thang ${gate.shortLabel} tại Tầng 1 Tòa A, bước sang khu vực cánh trái.`,
        `Di chuyển tới ${room.name} (${room.code}).`,
      ];
      return finalizeRoute([], instructions, 1, 20);
    }

    if (room.code === gate.shortLabel) {
      return finalizeRoute(
        [],
        [`Bạn đang ở ${gate.name} tại Tầng 1 Tòa A.`],
        1,
        20
      );
    }

    const entryX = 1022;

    if (gate.id === 'a_stair_ct3' || gate.id === 'a_stair_ct4') {
      const leftStart: Point2D = { x: 350, y: corridorY };
      const waypoints: Point2D[] = [leftStart];

      if (room.code === 'Hội trường') {
        waypoints.push({ x: leftX, y: corridorY });
      } else if (room.code === 'CT5') {
        waypoints.push({ x: leftX, y: corridorY });
      } else if (room.code === 'CT6') {
        waypoints.push({ x: entryX, y: corridorY }, { x: entryX, y: cy }, { x: leftX, y: cy });
      } else if (room.code === 'WC') {
        waypoints.push({ x: entryX, y: corridorY }, { x: entryX, y: bottomY });
      } else if (bottomY <= corridorY) {
        waypoints.push({ x: cx, y: corridorY }, { x: cx, y: bottomY });
      } else {
        waypoints.push({ x: cx, y: corridorY }, { x: cx, y: topY });
      }

      const instructions =
        room.code === 'Hội trường'
          ? [
              `Lên Cầu thang ${gate.shortLabel} tới Tầng 1 Tòa A.`,
              'Đi thẳng vào cửa trái Hội trường lớn ngay bên cạnh.',
            ]
          : [
              `Lên Cầu thang ${gate.shortLabel} tới Tầng 1 và đi qua hành lang trung tâm sang cánh phải Tòa A.`,
              `Đi theo chỉ dẫn dọc hành lang tới cửa ${room.name} (${room.code}).`,
            ];
      return finalizeRoute(waypoints, instructions, 1, 20);
    }

    if (gate.id === 'a_stair_ct5') {
      const ct5Start: Point2D = { x: 1054, y: corridorY };
      const waypoints: Point2D[] = [ct5Start];

      if (room.code === 'Hội trường') {
        waypoints.push({ x: rightX, y: corridorY });
      } else if (room.code === 'CT6') {
        waypoints.push({ x: entryX, y: corridorY }, { x: entryX, y: cy }, { x: leftX, y: cy });
      } else if (room.code === 'WC') {
        waypoints.push({ x: entryX, y: corridorY }, { x: entryX, y: bottomY });
      } else if (bottomY <= corridorY) {
        waypoints.push({ x: cx, y: corridorY }, { x: cx, y: bottomY });
      } else {
        waypoints.push({ x: cx, y: corridorY }, { x: cx, y: topY });
      }

      const instructions = [
        'Lên Cầu thang 5 (CT5) tới Tầng 1 và bước ra hành lang cánh phải Tòa A.',
        `Đi theo chỉ dẫn dọc hành lang tới cửa ${room.name} (${room.code}).`,
      ];
      return finalizeRoute(waypoints, instructions, 1, 20);
    }

    const ct6Start: Point2D = { x: 1068, y: 403 };
    const waypoints: Point2D[] = [ct6Start, { x: entryX, y: ct6Start.y }];

    if (room.code === 'Hội trường') {
      // From CT6 -> enter right-wing corridor -> straight left to Hội trường right entrance (x=734, y=248)
      waypoints.push({ x: entryX, y: corridorY }, { x: rightX, y: corridorY });
    } else if (room.code === 'CT5') {
      waypoints.push({ x: entryX, y: cy }, { x: leftX, y: cy });
    } else if (room.code === 'WC') {
      // Straight up the vertical corridor (x=1022) directly to WC bottom edge without grazing CT5
      waypoints.push({ x: entryX, y: bottomY });
    } else if (bottomY <= corridorY) {
      // Upper row classrooms (A104, A102): up corridor x=1022 -> left along y=248 -> up into door
      waypoints.push(
        { x: entryX, y: corridorY },
        { x: cx, y: corridorY },
        { x: cx, y: bottomY }
      );
    } else {
      // Lower row classrooms (A103, A101): up corridor x=1022 -> left along y=248 -> down into door
      waypoints.push(
        { x: entryX, y: corridorY },
        { x: cx, y: corridorY },
        { x: cx, y: topY }
      );
    }

    const instructions = [
      'Lên Cầu thang 6 (CT6) tới Tầng 1 và bước vào hành lang cánh phải Tòa A.',
      `Đi theo chỉ dẫn dọc hành lang tới cửa ${room.name} (${room.code}).`,
    ];
    return finalizeRoute(waypoints, instructions, 1, 20);
  }

  // Target door point stops cleanly at the room edge facing the main corridor/lobby (never pierces inside)
  const spansCorridor = topY < corridorY && bottomY > corridorY;
  let doorX = cx;
  let doorY = cy;

  if (spansCorridor) {
    doorY = corridorY;
    if (rightX <= 380) {
      doorX = rightX;
    } else if (leftX >= 740) {
      doorX = leftX;
    } else {
      doorX = start.x <= cx ? leftX : rightX;
    }
  } else if (bottomY <= corridorY) {
    doorY = bottomY;
  } else {
    doorY = topY;
  }

  const waypoints: Point2D[] = [start];

  if (isGround && gate.id === 'a_gate_1' && leftX >= 380 && rightX <= 460 && bottomY < corridorY) {
    // Phòng thường trực right beside Cổng 1: turn straight into its right edge
    waypoints.push({ x: start.x, y: cy }, { x: rightX, y: cy });
  } else if (isGround && gate.id === 'a_gate_2' && leftX >= 680 && rightX <= 740 && bottomY < corridorY) {
    // CT5 right beside Cổng 2: turn straight into its left edge
    waypoints.push({ x: start.x, y: cy }, { x: leftX, y: cy });
  } else {
    waypoints.push({ x: start.x, y: corridorY });
    waypoints.push({ x: doorX, y: corridorY });
    if (Math.abs(doorY - corridorY) > 2) {
      waypoints.push({ x: doorX, y: doorY });
    }
  }

  const wingText =
    cx < 380 ? 'rẽ sang hành lang Cánh Trái' : cx > 740 ? 'rẽ sang hành lang Cánh Phải' : 'đi qua Sảnh Chính Tòa A';

  const instructions = isGround
    ? [
        `Đi vào từ ${gate.shortLabel} tại Sảnh Chính Tầng Trệt Tòa A.`,
        `Di chuyển dọc trục hành lang và ${wingText}.`,
        `Tới cửa ${room.name} (${room.code}).`,
      ]
    : [
        `Từ ${gate.shortLabel}, lên cầu thang bộ ${gate.stairsHint} tới Tầng 1.`,
        `Bước ra hành lang Tầng 1 và ${wingText}.`,
        `Đi tới trước cửa ${room.name} (${room.code}).`,
      ];

  return finalizeRoute(waypoints, instructions, isGround ? 0 : 1, 20);
}

/**
 * Building C corridor route (viewBox 1140x640, Inverted-L backbone: x=158 & y=148).
 */
export function computeRouteBuildingC(
  gate: IndoorGateOption,
  room: {
    code: string;
    name: string;
    floor: 'ground' | 'floor1' | 'floor2' | 'floor3';
    floorLabel: string;
    coords: { x: number; y: number; width: number; height: number; doors?: Array<{ x: number; y: number; side: 'bottom' | 'right' }> };
  }
): ComputedIndoorRoute {
  const isGround = room.floor === 'ground';
  const isFloor3 = room.floor === 'floor3';
  const spineX = isFloor3 ? 222 : 158;
  const spineY = isFloor3 ? 206 : 146;

  const rawStart = isGround ? gate.groundPoint : gate.upperPoint;
  const start: Point2D =
    isFloor3 && rawStart.x < 222 ? { x: spineX, y: Math.min(540, rawStart.y) } : rawStart;

  const door = room.coords.doors?.[0] ?? {
    x: room.coords.x + room.coords.width / 2,
    y: room.coords.y + room.coords.height / 2,
    side: room.coords.x < 210 ? ('right' as const) : ('bottom' as const),
  };

  const waypoints: Point2D[] = [start];
  const targetOnVerticalWing = door.side === 'right';

  // Direct clean L-path from Cổng 2 (inner L-corner) to vertical-wing rooms (WC 1, C003..C001, CT1)
  // without bouncing up to spineY=146 and hooking back down
  if (isGround && gate.id === 'c_gate_2' && targetOnVerticalWing) {
    if (door.y < start.y) {
      // WC 1 (y=158): straight up to door height, then straight left into door
      waypoints.push({ x: start.x, y: door.y }, { x: door.x, y: door.y });
    } else {
      // C003..C001 / CT1 (y>=252): straight left onto vertical corridor spine, straight down to door
      waypoints.push({ x: spineX, y: start.y }, { x: spineX, y: door.y }, { x: door.x, y: door.y });
    }
  } else {
    // Snap start onto L-spine first
    if (Math.abs(start.x - spineX) <= Math.abs(start.y - spineY)) {
      waypoints.push({ x: spineX, y: start.y });
    } else {
      waypoints.push({ x: start.x, y: spineY });
    }

    const last = waypoints[waypoints.length - 1];

    if (targetOnVerticalWing) {
      if (Math.abs(last.y - spineY) < 6 && Math.abs(last.x - spineX) > 6) {
        waypoints.push({ x: spineX, y: spineY });
      }
      waypoints.push({ x: spineX, y: door.y }, { x: door.x, y: door.y });
    } else {
      if (Math.abs(last.x - spineX) < 6 && Math.abs(last.y - spineY) > 6) {
        waypoints.push({ x: spineX, y: spineY });
      }
      waypoints.push({ x: door.x, y: spineY }, { x: door.x, y: door.y });
    }
  }

  const level =
    room.floor === 'ground' ? 0 : room.floor === 'floor1' ? 1 : room.floor === 'floor2' ? 2 : 3;

  const wingHint = targetOnVerticalWing ? 'theo nhánh hành lang dọc (C*01 – C*03)' : 'theo nhánh hành lang ngang (C*04 – C*10)';
  const instructions =
    level === 0
      ? [
          `Bước vào từ ${gate.shortLabel} Tòa C (Tầng Trệt).`,
          `Đi dọc ${wingHint}.`,
          `Dừng tại cửa ${room.name}.`,
        ]
      : [
          `Từ cầu thang ${gate.stairsHint} tại ${room.floorLabel}, bước ra hành lang.`,
          `Di chuyển ${wingHint}.`,
          `Tới trước cửa ${room.name}.`,
        ];

  return finalizeRoute(waypoints, instructions, level, 19);
}

/**
 * Building D corridor route (viewBox 800x720).
 * - Ground: central spine (x = 400) directly to room door height.
 * - Floors 1, 5, 6: open central lobby (Sảnh tầng) with direct L-shaped paths.
 * - Floors 2, 3, 4: U-shaped perimeter corridor (left / bottom / right) wrapping around
 *   unwalkable central blocks (TRỐNG on F2, D.303 Seminar Room on F3, Trung tâm Thư viện on F4).
 */
export function computeRouteBuildingD(
  gate: IndoorGateOption,
  room: {
    code: string;
    name: string;
    floor: string;
    floorLabel: string;
    coords: { x: number; y: number; width: number; height: number };
  }
): ComputedIndoorRoute {
  const isGround = room.floor === 'ground';
  const cx = room.coords.x + room.coords.width / 2;
  const cy = room.coords.y + room.coords.height / 2;

  // Per-floor exact corridor geometry & stair/elevator exit points (matched to buildingD2dData.ts)
  const floorCorridors: Record<
    string,
    {
      type: 'open' | 'u-loop';
      laneLeft: number;
      laneRight: number;
      laneBottom: number;
      starts: Record<string, Point2D>;
      safeMaxSideDoorY: number;
    }
  > = {
    floor1: {
      type: 'open',
      laneLeft: 212,
      laneRight: 588,
      laneBottom: 555,
      starts: {
        d_stair_ct1: { x: 212, y: 312 },
        d_stair_ct2: { x: 588, y: 312 },
        d_stair_tm: { x: 588, y: 437 },
      },
      safeMaxSideDoorY: 555,
    },
    floor2: {
      type: 'u-loop',
      laneLeft: 188,
      laneRight: 624,
      laneBottom: 552,
      starts: {
        d_stair_ct1: { x: 150, y: 312 },
        d_stair_ct2: { x: 654, y: 312 },
        d_stair_tm: { x: 654, y: 437 },
      },
      safeMaxSideDoorY: 552,
    },
    floor3: {
      type: 'u-loop',
      laneLeft: 161,
      laneRight: 624,
      laneBottom: 542,
      starts: {
        d_stair_ct1: { x: 144, y: 248 },
        d_stair_ct2: { x: 654, y: 248 },
        d_stair_tm: { x: 654, y: 377 },
      },
      safeMaxSideDoorY: 542,
    },
    floor4: {
      type: 'u-loop',
      laneLeft: 174,
      laneRight: 629,
      laneBottom: 544,
      starts: {
        d_stair_ct1: { x: 142, y: 238 },
        d_stair_ct2: { x: 664, y: 238 },
        d_stair_tm: { x: 664, y: 367 },
      },
      safeMaxSideDoorY: 544,
    },
    floor5: {
      type: 'open',
      laneLeft: 188,
      laneRight: 626,
      laneBottom: 545,
      starts: {
        d_stair_ct1: { x: 150, y: 332 },
        d_stair_ct2: { x: 642, y: 332 },
        d_stair_tm: { x: 642, y: 444 },
      },
      safeMaxSideDoorY: 545,
    },
    floor6: {
      type: 'open',
      laneLeft: 188,
      laneRight: 626,
      laneBottom: 545,
      starts: {
        d_stair_ct1: { x: 150, y: 332 },
        d_stair_ct2: { x: 642, y: 332 },
        d_stair_tm: { x: 642, y: 444 },
      },
      safeMaxSideDoorY: 545,
    },
  };

  const cfg = floorCorridors[room.floor];
  const start = isGround
    ? gate.groundPoint
    : (cfg?.starts[gate.id] ?? gate.upperPoint);

  const waypoints: Point2D[] = [start];

  if (isGround) {
    // Tầng Trệt Tòa D: đi thẳng theo Lối đi chính (x = 400) tới đúng cao độ cửa phòng rồi rẽ ngang
    const doorX =
      cx < 260 ? room.coords.x + room.coords.width : cx > 540 ? room.coords.x : cx;
    const doorY = cy;
    waypoints.push({ x: 400, y: start.y }, { x: 400, y: doorY }, { x: doorX, y: doorY });
  } else if (cfg && cfg.type === 'open') {
    // Tầng 1, 5, 6: Sảnh trung tâm mở hoàn toàn — đi thẳng L-shape tới cửa phòng
    const isBottomRoom = cy > 500 && cx >= 170 && cx <= 610;
    const isTopRoom = cy < 180 && cx >= 200 && cx <= 645;
    if (isBottomRoom) {
      waypoints.push({ x: cx, y: start.y }, { x: cx, y: room.coords.y });
    } else if (isTopRoom) {
      waypoints.push({ x: cx, y: start.y }, { x: cx, y: room.coords.y + room.coords.height });
    } else {
      const isLeft = cx < 400;
      const doorX = isLeft ? room.coords.x + room.coords.width : room.coords.x;
      const laneX = isLeft ? cfg.laneLeft : Math.min(cfg.laneRight, doorX - 18);
      const safeDoorY = Math.min(cy, cfg.safeMaxSideDoorY);
      if ((start.x < 400) !== isLeft) {
        waypoints.push({ x: laneX, y: start.y });
      } else if (Math.abs(start.x - laneX) > 4) {
        waypoints.push({ x: laneX, y: start.y });
      }
      waypoints.push({ x: laneX, y: safeDoorY }, { x: doorX, y: safeDoorY });
    }
  } else if (cfg && cfg.type === 'u-loop') {
    // Tầng 2 (TRỐNG), Tầng 3 (D.303 Seminar Room), Tầng 4 (Trung tâm Thư viện):
    // Khối giữa KHÔNG thể đi xuyên qua -> đi theo hành lang chữ U (laneLeft / laneBottom / laneRight)
    const startIsLeft = start.x < 400;
    const startLaneX = startIsLeft ? cfg.laneLeft : cfg.laneRight;
    const isCentralBlock = room.coords.height > 400 && cx > 250 && cx < 550;

    if (isCentralBlock && room.floor === 'floor4') {
      // Trung tâm Thư viện (Tầng 4): cửa vào trực tiếp từ hành lang cánh trái hoặc cánh phải
      const libDoorX = startIsLeft ? room.coords.x : room.coords.x + room.coords.width;
      waypoints.push({ x: libDoorX, y: start.y });
    } else if (isCentralBlock && room.floor === 'floor3') {
      // D.303 Seminar Room (Tầng 3): vào từ hành lang phía dưới (không cắt xuyên phòng)
      const doorX = cx;
      const doorY = room.coords.y + room.coords.height;
      waypoints.push(
        { x: startLaneX, y: start.y },
        { x: startLaneX, y: cfg.laneBottom },
        { x: doorX, y: cfg.laneBottom },
        { x: doorX, y: doorY }
      );
    } else if (cy > 520 && cx >= 140 && cx <= 665) {
      // Phòng dãy dưới (D.201/D.202, D.301/D.302, D.401–D.402)
      const doorX = cx;
      const doorY = room.coords.y;
      waypoints.push(
        { x: startLaneX, y: start.y },
        { x: startLaneX, y: cfg.laneBottom },
        { x: doorX, y: cfg.laneBottom },
        { x: doorX, y: doorY }
      );
    } else if (room.coords.y <= 30 && room.coords.y + room.coords.height < 260) {
      // Phòng góc trên trái/phải (D.203, D.204, D.304): cửa ở cạnh đáy mở ra hành lang dọc
      const targetIsLeft = cx < 400;
      const targetLaneX = targetIsLeft ? cfg.laneLeft : cfg.laneRight;
      const doorX = Math.max(
        room.coords.x + 16,
        Math.min(room.coords.x + room.coords.width - 16, targetLaneX)
      );
      const doorY = room.coords.y + room.coords.height;

      if (startIsLeft === targetIsLeft) {
        waypoints.push({ x: doorX, y: start.y }, { x: doorX, y: doorY });
      } else {
        waypoints.push(
          { x: startLaneX, y: start.y },
          { x: startLaneX, y: cfg.laneBottom },
          { x: doorX, y: cfg.laneBottom },
          { x: doorX, y: doorY }
        );
      }
    } else {
      // Phòng/WC/Kỹ thuật dọc cánh trái hoặc cánh phải
      const targetIsLeft = cx < 400;
      const targetLaneX = targetIsLeft ? cfg.laneLeft : cfg.laneRight;
      const doorX = targetIsLeft ? room.coords.x + room.coords.width : room.coords.x;
      const doorY = Math.min(cy, cfg.safeMaxSideDoorY);

      waypoints.push({ x: startLaneX, y: start.y });
      if (startIsLeft !== targetIsLeft) {
        waypoints.push(
          { x: startLaneX, y: cfg.laneBottom },
          { x: targetLaneX, y: cfg.laneBottom }
        );
      }
      waypoints.push({ x: targetLaneX, y: doorY }, { x: doorX, y: doorY });
    }
  } else {
    waypoints.push({ x: cx, y: cy });
  }

  const levelMatch = /\d+/.exec(room.floor);
  const level = levelMatch ? Number(levelMatch[0]) : 0;

  const instructions =
    level === 0
      ? [
          `Đi vào Tòa D qua ${gate.shortLabel} (Tầng Trệt).`,
          `Tiến dọc lối đi sảnh trung tâm về phía cánh chứa ${room.code}.`,
          `Tới đúng vị trí ${room.name}.`,
        ]
      : [
          `Từ ${gate.stairsHint} tại ${room.floorLabel}, bước ra hành lang tầng.`,
          `Đi dọc hành lang hướng tới ${room.code}.`,
          `Bạn đã tới cửa ${room.name}.`,
        ];

  return finalizeRoute(waypoints, instructions, level, 16);
}

/**
 * Building E corridor route (viewBox 1120x320, bottom linear corridor y=264).
 */
export function computeRouteBuildingE(
  gate: IndoorGateOption,
  room: {
    code: string;
    name: string;
    floor: 'ground' | 'floor1' | 'floor2' | 'floor3';
    floorLabel: string;
    coords: { x: number; y: number; width: number; height: number; doors?: Array<{ x: number; y: number; side: 'bottom' | 'left' | 'right' }> };
  }
): ComputedIndoorRoute {
  const isGround = room.floor === 'ground';
  const rawStart = isGround ? gate.groundPoint : gate.upperPoint;
  // On Floor 3 Building E, CT2 sits further east at x=1056
  const start =
    !isGround && room.floor === 'floor3' && gate.id === 'e_stair_ct2'
      ? { x: 1056, y: 264 }
      : rawStart;
  const corridorY = 264;
  const doors = room.coords.doors;
  const door =
    doors && doors.length > 0
      ? doors.reduce((best, curr) =>
          Math.abs(curr.x - start.x) < Math.abs(best.x - start.x) ? curr : best
        )
      : {
          x: room.coords.x + room.coords.width / 2,
          y: room.coords.y + room.coords.height,
          side: 'bottom' as const,
        };

  const targetX = door.side === 'left' ? door.x - 16 : door.side === 'right' ? door.x + 16 : door.x;
  const waypoints: Point2D[] =
    door.side === 'left' || door.side === 'right'
      ? [
          start,
          { x: start.x, y: door.y },
          { x: targetX, y: door.y },
          { x: door.x, y: door.y },
        ]
      : [
          start,
          { x: start.x, y: corridorY },
          { x: targetX, y: corridorY },
          { x: door.x, y: door.y },
        ];

  const level =
    room.floor === 'ground' ? 0 : room.floor === 'floor1' ? 1 : room.floor === 'floor2' ? 2 : 3;

  const dirWord = door.x >= start.x ? 'rẽ phải dọc hành lang về phía Đông' : 'rẽ trái dọc hành lang về phía Tây';
  const instructions =
    level === 0
      ? [
          `Vào Tòa E qua ${gate.shortLabel} (Tầng Trệt).`,
          `Đi ngang dọc mặt tiền sân trước đến cửa ${room.name}.`,
        ]
      : [
          `Từ cầu thang ${gate.stairsHint} tại ${room.floorLabel}, bước ra hành lang.`,
          `Đi dọc hành lang, ${dirWord}.`,
          `Tới cửa ${room.name} (${room.code}).`,
        ];

  return finalizeRoute(waypoints, instructions, level, 20);
}

/**
 * Building F corridor route (Ground viewBox -110 0 1280 540, Upper 0 0 1080 430).
 */
export function computeRouteBuildingF(
  gate: IndoorGateOption,
  room: {
    code: string;
    name: string;
    floor: string;
    floorLabel: string;
    coords: { x: number; y: number; width: number; height: number; doors?: Array<{ x: number; y: number; side: 'top' | 'bottom' | 'left' }> };
  }
): ComputedIndoorRoute {
  const isGround = room.floor === 'ground';
  const start = isGround ? gate.groundPoint : gate.upperPoint;
  const corridorY = isGround ? 436 : 340;
  const topZoneY = 82;

  const bottomDoors = (room.coords.doors ?? []).filter((d) => d.side === 'bottom');
  const topDoors = (room.coords.doors ?? []).filter((d) => d.side === 'top');

  const pickClosestDoor = (
    list: Array<{ x: number; y: number; side: 'top' | 'bottom' | 'left' }>,
    refX: number
  ) =>
    list.reduce((best, curr) =>
      Math.abs(curr.x - refX) < Math.abs(best.x - refX) ? curr : best
    );

  const isCanteenTopZone = isGround && room.coords.y < 100 && room.coords.width > 500;
  const isElevator = room.code === 'TM' || room.coords.x >= 950;
  const startsFromEastTopGate = isGround && gate.id === 'f_gate_1';

  let waypoints: Point2D[];

  if (isGround && startsFromEastTopGate) {
    // Cổng Đông (x=944, y=82) mở trực tiếp vào Khu Căn tin phía trên
    if (isCanteenTopZone) {
      waypoints = [start, { x: 700, y: topZoneY }];
    } else if (topDoors.length > 0) {
      // F.001, F.002, F.003: đi dọc khu trên tới đúng cửa trên của phòng
      const topDoor = pickClosestDoor(topDoors, start.x);
      waypoints = [start, { x: topDoor.x, y: topZoneY }, { x: topDoor.x, y: topDoor.y }];
    } else {
      // WC, CT1, CT2, Thang máy (nằm ở hành lang dưới): xuyên qua đúng 2 cửa của F.003 (trên x=700 -> dưới x=794)
      const targetX = isElevator ? room.coords.x : room.coords.x + room.coords.width / 2;
      const targetY = isElevator ? corridorY : Math.min(corridorY, room.coords.y + room.coords.height);
      waypoints = [
        start,
        { x: 700, y: topZoneY },
        { x: 700, y: 195 },
        { x: 794, y: 195 },
        { x: 794, y: corridorY },
        { x: targetX, y: corridorY },
        { x: targetX, y: targetY },
      ];
    }
  } else if (isGround) {
    // Cổng Tây (x=34, y=441) đi dọc hành lang dưới (y=436)
    if (isCanteenTopZone) {
      // Lên Khu Căn tin qua đúng 2 cửa thẳng trục của F.002 (x=576) — không cắt tường
      waypoints = [
        start,
        { x: start.x, y: corridorY },
        { x: 576, y: corridorY },
        { x: 576, y: 376 },
        { x: 576, y: 138 },
      ];
    } else if (bottomDoors.length > 0) {
      // F.001 (x=356), F.002 (x=576), F.003 (x=794): dừng đúng cửa dưới mở ra hành lang
      const bottomDoor = pickClosestDoor(bottomDoors, start.x);
      waypoints = [
        start,
        { x: start.x, y: corridorY },
        { x: bottomDoor.x, y: corridorY },
        { x: bottomDoor.x, y: bottomDoor.y },
      ];
    } else {
      const targetX = isElevator ? room.coords.x : room.coords.x + room.coords.width / 2;
      const targetY = isElevator ? corridorY : Math.min(corridorY, room.coords.y + room.coords.height);
      waypoints = [
        start,
        { x: start.x, y: corridorY },
        { x: targetX, y: corridorY },
        { x: targetX, y: targetY },
      ];
    }
  } else {
    // Tầng 1 → Tầng 6: đi dọc hành lang (y=340, thẳng tâm cửa Thang máy) tới cửa gần nhất của phòng
    const isSameStartTarget =
      (gate.id === 'f_stair_tm' && isElevator) ||
      (gate.id === 'f_stair_ct1' && room.code === 'CT1') ||
      (gate.id === 'f_stair_ct2' && room.code === 'CT2');

    if (isSameStartTarget) {
      waypoints = [start];
    } else {
      const door =
        bottomDoors.length > 0
          ? pickClosestDoor(bottomDoors, start.x)
          : {
              x: isElevator ? room.coords.x : room.coords.x + room.coords.width / 2,
              y: isElevator ? corridorY : Math.min(corridorY, room.coords.y + room.coords.height),
              side: 'bottom' as const,
            };
      waypoints = [
        start,
        { x: start.x, y: corridorY },
        { x: door.x, y: corridorY },
        { x: door.x, y: Math.min(corridorY, door.y) },
      ];
    }
  }

  const lastPt = waypoints[waypoints.length - 1] ?? start;
  const levelMatch = /\d+/.exec(room.floor);
  const level = levelMatch ? Number(levelMatch[0]) : 0;

  const dirWord = lastPt.x >= start.x ? 'đi về hướng Đông (Thang máy)' : 'đi về hướng Tây (CT1)';
  const instructions =
    level === 0
      ? [
          `Vào Tòa F từ ${gate.shortLabel} tại Tầng Trệt.`,
          `Đi dọc hành lang chính, ${dirWord}.`,
          `Đến khu vực ${room.name}.`,
        ]
      : [
          `Từ ${gate.stairsHint} tại ${room.floorLabel}, bước ra hành lang chính.`,
          `Di chuyển dọc hành lang, ${dirWord}.`,
          `Dừng tại cửa ${room.name}.`,
        ];

  return finalizeRoute(waypoints, instructions, level, 18);
}
