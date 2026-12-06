// ============================================================================
// CS1 OUTDOOR WALKABLE NAVIGATION GRAPH (IMDF + IndoorGML-Inspired) & A* ROUTER
// Trường ĐH Giao thông Vận tải TP.HCM (UTH) - Cơ sở 1 (Số 2 Võ Oanh)
//
// Logic plan:
// 1. Separate physical 3D geometry (cs1Layout.ts) from logical Node-Relation Graph
//    (IndoorGML) & Venue/Opening hierarchy (IMDF).
// 2. Every node sits on verified obstacle-free paved walkways avoiding all 6 .glb
//    building footprints (Tòa A, B, C, D, E, F).
// 3. Support projecting ANY live 3D user coordinate (X, Z) onto the nearest walkable
//    graph edge (virtual start node) so A* routes cleanly from anywhere on campus.
// 4. Support dynamic edge weights (preferCovered for rainy weather, accessible for
//    step-free routing, blockedEdgeIds from Admin CMS).
// ============================================================================

import type { Vector3Tuple } from '@/types/navigation';
import type { BuildingBGateId } from '@/data/buildingB2dData';
import { DEFAULT_METERS_PER_3D_UNIT } from '@/lib/geo/cs1Calibration';

export type OutdoorNodeKind = 'GATE' | 'QR_ANCHOR' | 'JUNCTION' | 'BUILDING_ENTRANCE';

export interface OutdoorNavNode {
  id: string;
  label: string;
  kind: OutdoorNodeKind;
  x: number;
  z: number;
  buildingCode?: 'toa_a' | 'toa_b' | 'toa_c' | 'toa_d' | 'toa_e' | 'toa_f';
  buildingBGate?: BuildingBGateId;
  qrCode?: string;
}

export interface OutdoorNavEdge {
  id: string;
  from: string;
  to: string;
  isCovered?: boolean;
  isAccessible?: boolean;
}

export interface OutdoorRouteOptions {
  preferCovered?: boolean;
  accessibleOnly?: boolean;
  blockedEdgeIds?: string[];
  metersPerUnit?: number;
}

export interface OutdoorAStarResult {
  points: Vector3Tuple[];
  nodeLabels: string[];
  totalMeters: number;
  estimatedMinutes: number;
  targetNode: OutdoorNavNode;
  snappedStart: { x: number; z: number };
}

export const CS1_OUTDOOR_NODES: OutdoorNavNode[] = [
  // Front Võ Oanh Gate & Southern Perimeter Walkways (Z > 22)
  { id: 'gate_vo_oanh', label: 'Cổng chính đường Võ Oanh', kind: 'GATE', x: 2.0, z: 29.0 },
  { id: 'j_front_west', label: 'Lối rẽ Tây trước Tòa A', kind: 'JUNCTION', x: -17.5, z: 27.5 },
  { id: 'j_front_east', label: 'Lối rẽ Đông trước Tòa A – E', kind: 'JUNCTION', x: 21.2, z: 27.5 },

  // Western Corridor (between Tòa B vertical wing & Tòa A / Courtyard)
  { id: 'qr_1', label: 'QR 1 • Lối vào Tòa A – B', kind: 'QR_ANCHOR', x: -17.5, z: 16.2, qrCode: 'cs1_qr_1' },
  { id: 'ent_toa_b_g1', label: 'Cổng 1 Tòa B (Sảnh mái xanh)', kind: 'BUILDING_ENTRANCE', x: -20.2, z: 13.8, buildingCode: 'toa_b', buildingBGate: 'gate1_parking' },
  { id: 'j_sw_court', label: 'Góc Tây Nam sân trung tâm', kind: 'JUNCTION', x: -17.5, z: 12.2 },
  { id: 'j_west_mid', label: 'Dọc hành lang ngoài Tòa B', kind: 'JUNCTION', x: -18.5, z: 4.5 },
  { id: 'ent_toa_b_g2', label: 'Cổng 2 Tòa B (Nối Khối Bắc – Nam)', kind: 'BUILDING_ENTRANCE', x: -20.6, z: 4.5, buildingCode: 'toa_b', buildingBGate: 'gate2_north_south' },
  { id: 'j_nw_court', label: 'Góc Tây Bắc sân (giáp cánh ngang Tòa B)', kind: 'JUNCTION', x: -17.5, z: -3.2 },
  { id: 'ent_toa_b_g3', label: 'Cổng 3 Tòa B (Góc chữ L hướng Tòa D)', kind: 'BUILDING_ENTRANCE', x: -16.8, z: -3.8, buildingCode: 'toa_b', buildingBGate: 'gate3_north_east' },

  // Central South Courtyard Walkway (in front of Tòa A north facade)
  { id: 'j_south_center_west', label: 'Sân trước Tòa A (hướng Tòa D)', kind: 'JUNCTION', x: -3.8, z: 12.2 },
  { id: 'ent_toa_a', label: 'Sảnh chính Tòa Nhà A', kind: 'BUILDING_ENTRANCE', x: 2.0, z: 13.2, buildingCode: 'toa_a' },
  { id: 'j_south_center_east', label: 'Sân trước Tòa A (hướng Tòa C)', kind: 'JUNCTION', x: 10.2, z: 12.2 },

  // Eastern Corridor (between Tòa A/C and Tòa E)
  { id: 'qr_2', label: 'QR 2 • Sảnh Tòa A – E', kind: 'QR_ANCHOR', x: 17.2, z: 13.5, qrCode: 'cs1_qr_2' },
  { id: 'j_se_court', label: 'Góc Đông Nam (lối vào Tòa E)', kind: 'JUNCTION', x: 21.2, z: 13.5 },
  { id: 'ent_toa_e', label: 'Sảnh bậc tam cấp Tòa Nhà E', kind: 'BUILDING_ENTRANCE', x: 22.0, z: 13.5, buildingCode: 'toa_e' },
  { id: 'j_east_north', label: 'Hành lang phía Đông Tòa C – E', kind: 'JUNCTION', x: 21.2, z: 2.2 },

  // Central Courtyard Spine & Tòa C / Tòa D / Tòa F Approaches
  { id: 'j_center_plaza', label: 'Giữa sân trung tâm CS1', kind: 'JUNCTION', x: -3.8, z: 2.2 },
  { id: 'j_east_c', label: 'Sân trước cánh Đông Tòa C', kind: 'JUNCTION', x: 10.2, z: 2.2 },
  { id: 'ent_toa_c', label: 'Sảnh vào Cánh Đông Tòa Nhà C', kind: 'BUILDING_ENTRANCE', x: 10.8, z: 2.2, buildingCode: 'toa_c' },
  { id: 'j_north_spine', label: 'Cửa ngõ lối đi giữa Tòa B – C', kind: 'JUNCTION', x: -3.8, z: -3.2 },
  { id: 'j_north_east_c', label: 'Góc Đông Bắc sân (trước Tòa C)', kind: 'JUNCTION', x: 10.2, z: -3.2 },
  { id: 'j_breezeway_north', label: 'Cuối hành lang thông gió B – C', kind: 'JUNCTION', x: -3.8, z: -13.0 },
  { id: 'ent_toa_d', label: 'Lối vào sảnh giữa Tòa Nhà D', kind: 'BUILDING_ENTRANCE', x: -3.6, z: -13.6, buildingCode: 'toa_d' },
  { id: 'ent_toa_f', label: 'Lối vào góc Tây Bắc Tòa Nhà F', kind: 'BUILDING_ENTRANCE', x: -15.5, z: -13.0, buildingCode: 'toa_f' },
];

export const CS1_OUTDOOR_EDGES: OutdoorNavEdge[] = [
  // Front Võ Oanh perimeter
  { id: 'e_gate_fw', from: 'gate_vo_oanh', to: 'j_front_west', isAccessible: true },
  { id: 'e_gate_fe', from: 'gate_vo_oanh', to: 'j_front_east', isAccessible: true },
  { id: 'e_fw_qr1', from: 'j_front_west', to: 'qr_1', isAccessible: true },
  { id: 'e_fe_se', from: 'j_front_east', to: 'j_se_court', isAccessible: true },

  // West spine along Tòa B
  { id: 'e_qr1_sw', from: 'qr_1', to: 'j_sw_court', isAccessible: true, isCovered: true },
  { id: 'e_qr1_bg1', from: 'qr_1', to: 'ent_toa_b_g1', isAccessible: true, isCovered: true },
  { id: 'e_sw_bg1', from: 'j_sw_court', to: 'ent_toa_b_g1', isAccessible: true, isCovered: true },
  { id: 'e_sw_wmid', from: 'j_sw_court', to: 'j_west_mid', isAccessible: true, isCovered: true },
  { id: 'e_wmid_bg2', from: 'j_west_mid', to: 'ent_toa_b_g2', isAccessible: true, isCovered: true },
  { id: 'e_wmid_nw', from: 'j_west_mid', to: 'j_nw_court', isAccessible: true, isCovered: true },
  { id: 'e_nw_bg3', from: 'j_nw_court', to: 'ent_toa_b_g3', isAccessible: true, isCovered: true },

  // South courtyard walkway (along Tòa A facade)
  { id: 'e_sw_scw', from: 'j_sw_court', to: 'j_south_center_west', isAccessible: true, isCovered: true },
  { id: 'e_scw_a', from: 'j_south_center_west', to: 'ent_toa_a', isAccessible: true, isCovered: true },
  { id: 'e_a_sce', from: 'ent_toa_a', to: 'j_south_center_east', isAccessible: true, isCovered: true },
  { id: 'e_sce_qr2', from: 'j_south_center_east', to: 'qr_2', isAccessible: true, isCovered: true },
  { id: 'e_qr2_se', from: 'qr_2', to: 'j_se_court', isAccessible: true },
  { id: 'e_se_e', from: 'j_se_court', to: 'ent_toa_e', isAccessible: false },
  { id: 'e_se_en', from: 'j_se_court', to: 'j_east_north', isAccessible: true },

  // Central plaza & Tòa C connections
  { id: 'e_scw_center', from: 'j_south_center_west', to: 'j_center_plaza', isAccessible: true },
  { id: 'e_wmid_center', from: 'j_west_mid', to: 'j_center_plaza', isAccessible: true },
  { id: 'e_center_ec', from: 'j_center_plaza', to: 'j_east_c', isAccessible: true },
  { id: 'e_sce_ec', from: 'j_south_center_east', to: 'j_east_c', isAccessible: true },
  { id: 'e_ec_c', from: 'j_east_c', to: 'ent_toa_c', isAccessible: true, isCovered: true },
  { id: 'e_ec_nec', from: 'j_east_c', to: 'j_north_east_c', isAccessible: true },
  { id: 'e_en_ec', from: 'j_east_north', to: 'j_east_c', isAccessible: true },

  // North courtyard & Breezeway to Tòa D & Tòa F
  { id: 'e_nw_nspine', from: 'j_nw_court', to: 'j_north_spine', isAccessible: true, isCovered: true },
  { id: 'e_center_nspine', from: 'j_center_plaza', to: 'j_north_spine', isAccessible: true },
  { id: 'e_nspine_nec', from: 'j_north_spine', to: 'j_north_east_c', isAccessible: true, isCovered: true },
  { id: 'e_nspine_breeze', from: 'j_north_spine', to: 'j_breezeway_north', isAccessible: true, isCovered: true },
  { id: 'e_breeze_d', from: 'j_breezeway_north', to: 'ent_toa_d', isAccessible: true },
  { id: 'e_breeze_f', from: 'j_breezeway_north', to: 'ent_toa_f', isAccessible: true },
];

// Simple AABB obstacle footprints (building cores) so off-graph clamping never drops a dot inside a building
export interface ObstacleRect {
  code: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const CS1_BUILDING_OBSTACLES: ObstacleRect[] = [
  { code: 'toa_a', minX: -15.5, maxX: 19.5, minZ: 14.3, maxZ: 22.2 },
  { code: 'toa_b_west', minX: -30.0, maxX: -22.0, minZ: -12.5, maxZ: 29.0 },
  { code: 'toa_b_north', minX: -30.0, maxX: -5.8, minZ: -12.5, maxZ: -4.8 },
  { code: 'toa_c_east', minX: 11.8, maxX: 19.5, minZ: -4.5, maxZ: 9.0 },
  { code: 'toa_c_north', minX: -2.0, maxX: 19.5, minZ: -12.5, maxZ: -4.8 },
  { code: 'toa_d', minX: -8.2, maxX: 1.0, minZ: -29.0, maxZ: -14.2 },
  { code: 'toa_f', minX: -30.0, maxX: -10.0, minZ: -21.2, maxZ: -13.6 },
  { code: 'toa_e', minX: 24.0, maxX: 32.0, minZ: -1.5, maxZ: 27.0 },
];

const NODE_BY_ID = new Map<string, OutdoorNavNode>(
  CS1_OUTDOOR_NODES.map((n) => [n.id, n])
);

/**
 * Closest point on line segment AB to point P.
 */
function closestPointOnSegment2D(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): { x: number; z: number; dist: number } {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  if (lenSq < 1e-8) {
    return { x: ax, z: az, dist: Math.hypot(px - ax, pz - az) };
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (pz - az) * abz) / lenSq));
  const x = ax + t * abx;
  const z = az + t * abz;
  return { x, z, dist: Math.hypot(px - x, pz - z) };
}

/**
 * Project an arbitrary (X, Z) coordinate onto the closest walkable edge of the CS1 NavGraph.
 * Guarantees the live beacon never clips inside any of the 6 building footprints.
 */
export function snapPointToWalkableGraph(
  x: number,
  z: number,
  blockedEdgeIds: string[] = []
): { x: number; z: number; edge: OutdoorNavEdge; distanceUnits: number } {
  const blocked = new Set(blockedEdgeIds);
  let bestEdge = CS1_OUTDOOR_EDGES[0];
  let bestProj = { x: 2.0, z: 29.0, dist: Number.POSITIVE_INFINITY };

  for (const edge of CS1_OUTDOOR_EDGES) {
    if (blocked.has(edge.id)) continue;
    const a = NODE_BY_ID.get(edge.from);
    const b = NODE_BY_ID.get(edge.to);
    if (!a || !b) continue;

    const proj = closestPointOnSegment2D(x, z, a.x, a.z, b.x, b.z);
    if (proj.dist < bestProj.dist) {
      bestProj = proj;
      bestEdge = edge;
    }
  }

  return {
    x: bestProj.x,
    z: bestProj.z,
    edge: bestEdge,
    distanceUnits: bestProj.dist,
  };
}

/**
 * Resolve the best entrance node ID for a target building (and optional Building B gate).
 */
export function resolveTargetEntranceNode(
  buildingCode: string,
  preferredBuildingBGate?: BuildingBGateId
): OutdoorNavNode {
  if (buildingCode === 'toa_b') {
    if (preferredBuildingBGate) {
      const exactGate = CS1_OUTDOOR_NODES.find(
        (n) => n.buildingCode === 'toa_b' && n.buildingBGate === preferredBuildingBGate
      );
      if (exactGate) return exactGate;
    }
    return NODE_BY_ID.get('ent_toa_b_g1') ?? CS1_OUTDOOR_NODES[0];
  }

  const found = CS1_OUTDOOR_NODES.find(
    (n) => n.kind === 'BUILDING_ENTRANCE' && n.buildingCode === buildingCode
  );
  return found ?? NODE_BY_ID.get('ent_toa_a') ?? CS1_OUTDOOR_NODES[0];
}

/**
 * Compute optimal obstacle-free 3D outdoor path from arbitrary live coordinate (startX, startZ)
 * to a target building entrance using A* search over CS1_OUTDOOR_NODES / CS1_OUTDOOR_EDGES.
 */
export function computeOutdoorRouteAStar(
  startX: number,
  startZ: number,
  targetBuildingCode: string,
  preferredBuildingBGate?: BuildingBGateId,
  options: OutdoorRouteOptions = {}
): OutdoorAStarResult {
  const metersPerUnit = options.metersPerUnit ?? DEFAULT_METERS_PER_3D_UNIT;
  const blockedSet = new Set(options.blockedEdgeIds ?? []);
  const targetNode = resolveTargetEntranceNode(targetBuildingCode, preferredBuildingBGate);

  const snapped = snapPointToWalkableGraph(startX, startZ, options.blockedEdgeIds);
  const VIRTUAL_START_ID = '__live_start__';

  // Build adjacency list including virtual start node spliced onto nearest walkable edge
  const adjacency = new Map<string, Array<{ to: string; cost: number }>>();
  const nodeCoords = new Map<string, { x: number; z: number; label: string }>();

  for (const n of CS1_OUTDOOR_NODES) {
    nodeCoords.set(n.id, { x: n.x, z: n.z, label: n.label });
    adjacency.set(n.id, []);
  }
  nodeCoords.set(VIRTUAL_START_ID, {
    x: snapped.x,
    z: snapped.z,
    label: 'Vị trí hiện tại',
  });
  adjacency.set(VIRTUAL_START_ID, []);

  const addBidirectional = (
    u: string,
    v: string,
    isCovered?: boolean,
    isAccessible?: boolean
  ) => {
    const cu = nodeCoords.get(u);
    const cv = nodeCoords.get(v);
    if (!cu || !cv) return;
    if (options.accessibleOnly && isAccessible === false) return;

    let weight = Math.hypot(cv.x - cu.x, cv.z - cu.z);
    if (options.preferCovered && isCovered) {
      weight *= 0.82; // Prefer shaded/covered corridors
    }
    adjacency.get(u)?.push({ to: v, cost: weight });
    adjacency.get(v)?.push({ to: u, cost: weight });
  };

  for (const edge of CS1_OUTDOOR_EDGES) {
    if (blockedSet.has(edge.id)) continue;
    addBidirectional(edge.from, edge.to, edge.isCovered, edge.isAccessible);
  }

  // Connect virtual start node to both endpoints of its snapped edge
  addBidirectional(VIRTUAL_START_ID, snapped.edge.from, snapped.edge.isCovered, snapped.edge.isAccessible);
  addBidirectional(VIRTUAL_START_ID, snapped.edge.to, snapped.edge.isCovered, snapped.edge.isAccessible);

  // Standard A* with Euclidean heuristic
  const openSet = new Set<string>([VIRTUAL_START_ID]);
  const cameFrom = new Map<string, string>();
  const gScore = new Map<string, number>([[VIRTUAL_START_ID, 0]]);
  const fScore = new Map<string, number>([
    [
      VIRTUAL_START_ID,
      Math.hypot(targetNode.x - snapped.x, targetNode.z - snapped.z),
    ],
  ]);

  while (openSet.size > 0) {
    let current = '';
    let lowestF = Number.POSITIVE_INFINITY;
    for (const candidate of openSet) {
      const f = fScore.get(candidate) ?? Number.POSITIVE_INFINITY;
      if (f < lowestF) {
        lowestF = f;
        current = candidate;
      }
    }

    if (current === targetNode.id) break;
    openSet.delete(current);

    const neighbors = adjacency.get(current) ?? [];
    const currentG = gScore.get(current) ?? Number.POSITIVE_INFINITY;

    for (const { to, cost } of neighbors) {
      const tentativeG = currentG + cost;
      if (tentativeG < (gScore.get(to) ?? Number.POSITIVE_INFINITY)) {
        cameFrom.set(to, current);
        gScore.set(to, tentativeG);
        const destCoord = nodeCoords.get(to);
        const h = destCoord
          ? Math.hypot(targetNode.x - destCoord.x, targetNode.z - destCoord.z)
          : 0;
        fScore.set(to, tentativeG + h);
        openSet.add(to);
      }
    }
  }

  // Reconstruct path
  const pathIds: string[] = [];
  let cursor: string | undefined = targetNode.id;
  while (cursor) {
    pathIds.push(cursor);
    cursor = cameFrom.get(cursor);
  }
  pathIds.reverse();

  // Fallback straight line if graph disconnected (e.g., all edges blocked)
  if (pathIds[0] !== VIRTUAL_START_ID) {
    const fallbackPoints: Vector3Tuple[] = [
      [snapped.x, 0.35, snapped.z],
      [targetNode.x, 0.35, targetNode.z],
    ];
    const distM = Math.max(
      5,
      Math.round(Math.hypot(targetNode.x - snapped.x, targetNode.z - snapped.z) * metersPerUnit)
    );
    return {
      points: fallbackPoints,
      nodeLabels: ['Vị trí hiện tại', targetNode.label],
      totalMeters: distM,
      estimatedMinutes: Math.max(1, Math.ceil(distM / 75)),
      targetNode,
      snappedStart: { x: snapped.x, z: snapped.z },
    };
  }

  // Deduplicate near-identical consecutive points (< 0.4 units)
  const points: Vector3Tuple[] = [];
  const nodeLabels: string[] = [];
  for (const id of pathIds) {
    const c = nodeCoords.get(id);
    if (!c) continue;
    const prev = points[points.length - 1];
    if (prev && Math.hypot(c.x - prev[0], c.z - prev[2]) < 0.4 && id !== targetNode.id) {
      continue;
    }
    points.push([Number(c.x.toFixed(2)), 0.35, Number(c.z.toFixed(2))]);
    nodeLabels.push(c.label);
  }

  let totalUnits = 0;
  for (let i = 0; i < points.length - 1; i++) {
    totalUnits += Math.hypot(
      points[i + 1][0] - points[i][0],
      points[i + 1][2] - points[i][2]
    );
  }
  const totalMeters = Math.max(2, Math.round(totalUnits * metersPerUnit));

  return {
    points,
    nodeLabels,
    totalMeters,
    estimatedMinutes: Math.max(1, Math.ceil(totalMeters / 75)),
    targetNode,
    snappedStart: { x: snapped.x, z: snapped.z },
  };
}
