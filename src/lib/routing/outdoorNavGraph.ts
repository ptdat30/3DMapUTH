// ============================================================================
// CS1 OUTDOOR WALKABLE NAVIGATION GRAPH (IMDF + IndoorGML) & NEAREST ENTRANCE A*
// Trường ĐH Giao thông Vận tải TP.HCM (UTH) - Cơ sở 1 (Số 2 Võ Oanh)
//
// Logic plan:
// 1. All 12 real building entrances are derived from CS1_BUILDINGS_LAYOUT.entrances
//    (verified against actual .glb world bounding boxes & user entrance photos).
// 2. Every junction & edge runs strictly along obstacle-free paved walkways with
//    ZERO intersection against all 6 .glb building footprints (Tòa A..F).
// 3. Nearest Entrance Routing: when routing to a building, run A* from the user's
//    live position to ALL entrances of that building and pick the shortest graph path.
//    (For Building B room search with a known preferred gate, honor that room's gate.)
// ============================================================================

import type { Vector3Tuple } from '@/types/navigation';
import type { BuildingBGateId } from '@/data/buildingB2dData';
import { CS1_BUILDINGS_LAYOUT } from '@/data/cs1Layout';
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
  isParkingCrossing?: boolean;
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
  evaluatedEntrancesCount: number;
}

// Build all 12 verified building entrance nodes directly from CS1_BUILDINGS_LAYOUT (Single Source of Truth)
const ENTRANCE_NODES_FROM_LAYOUT: OutdoorNavNode[] = CS1_BUILDINGS_LAYOUT.flatMap((b) =>
  b.entrances.map((e) => ({
    id: `ent_${e.id}`,
    label: e.name,
    kind: 'BUILDING_ENTRANCE' as const,
    x: e.x,
    z: e.z,
    buildingCode: b.code as OutdoorNavNode['buildingCode'],
    buildingBGate: e.buildingBGate,
  }))
);

const WALKWAY_JUNCTION_NODES: OutdoorNavNode[] = [
  // Southern front perimeter along Võ Oanh (Z = 25.0 clears Tòa A Z max = 22.34 & fence Z = 29.0)
  { id: 'gate_vo_oanh', label: 'Cổng chính đường Võ Oanh', kind: 'GATE', x: 2.0, z: 29.0 },
  { id: 'j_front_center', label: 'Sân trước mặt tiền Tòa A', kind: 'JUNCTION', x: 2.0, z: 25.0 },
  { id: 'j_front_west', label: 'Lối rẽ Tây trước Tòa A', kind: 'JUNCTION', x: -18.2, z: 25.0 },
  { id: 'j_front_east', label: 'Lối rẽ Đông trước Tòa A – E', kind: 'JUNCTION', x: 22.65, z: 25.0 },

  // Western Corridor between Tòa B (X max vertical = -21.2) and Tòa A (X min = -15.78)
  { id: 'j_west_b1', label: 'Trước Cổng 1 Tòa B', kind: 'JUNCTION', x: -18.2, z: 18.2 },
  { id: 'qr_1', label: 'Lối ra Cổng 1 Tòa B (từ QR 1 • B.301A T3)', kind: 'QR_ANCHOR', x: -20.0, z: 18.2, qrCode: 'cs1_qr_1' },
  { id: 'j_sw_court', label: 'Góc Tây Nam sân trung tâm', kind: 'JUNCTION', x: -18.2, z: 13.1 },
  { id: 'j_west_mid', label: 'Dọc hành lang ngoài Tòa B', kind: 'JUNCTION', x: -18.2, z: 7.0 },
  { id: 'j_nw_court', label: 'Góc Tây Bắc sân (trước Cổng 3 Tòa B)', kind: 'JUNCTION', x: -18.2, z: -6.5 },

  // South Courtyard Spine along Z = 13.1 (clears Tòa A Z min = 13.99 & Tòa C Z max = 12.26)
  { id: 'j_south_spine', label: 'Sân trước Tòa A (hướng Tòa D)', kind: 'JUNCTION', x: -3.6, z: 13.1 },
  { id: 'j_south_c', label: 'Góc sân trước Tòa A – C', kind: 'JUNCTION', x: 11.8, z: 13.1 },
  { id: 'qr_2', label: 'QR 2 • Sảnh Tòa A – E', kind: 'QR_ANCHOR', x: 17.2, z: 13.1, qrCode: 'cs1_qr_2' },
  { id: 'j_se_court', label: 'Ngã ba hành lang Đông (Tòa A – C – E)', kind: 'JUNCTION', x: 22.65, z: 13.1 },

  // Central Courtyard & Inner Tòa C Courtyard Walkways
  { id: 'j_center_plaza', label: 'Giữa sân trung tâm CS1', kind: 'JUNCTION', x: -3.6, z: 2.5 },
  { id: 'j_east_c_mid', label: 'Sân trước cánh Đông Tòa C', kind: 'JUNCTION', x: 11.6, z: 2.5 },
  { id: 'j_b_ne_corner', label: 'Góc Đông tháp cầu thang Tòa B', kind: 'JUNCTION', x: -4.6, z: -6.5 },
  { id: 'j_north_entry', label: 'Đầu lối rẽ hành lang Tòa B – C', kind: 'JUNCTION', x: -3.6, z: -4.5 },
  { id: 'j_north_spine', label: 'Cửa ngõ lối đi giữa Tòa B – C', kind: 'JUNCTION', x: -3.6, z: -6.5 },
  { id: 'j_b_north_pass', label: 'Lối đi khe Tòa B – Tòa D (hướng Tòa F)', kind: 'JUNCTION', x: -4.6, z: -13.95 },
  { id: 'j_d_west_pass', label: 'Lối rẽ Tây trước Tòa D', kind: 'JUNCTION', x: -8.0, z: -13.95 },
  { id: 'j_f_east_pass', label: 'Hành lang nối Tòa D – Tháp đồng hồ Tòa F', kind: 'JUNCTION', x: -8.55, z: -13.95 },
];

export const CS1_OUTDOOR_NODES: OutdoorNavNode[] = [
  ...WALKWAY_JUNCTION_NODES,
  ...ENTRANCE_NODES_FROM_LAYOUT,
];

export const CS1_OUTDOOR_EDGES: OutdoorNavEdge[] = [
  // Front Võ Oanh perimeter & Tòa A South entrance
  { id: 'e_gate_fc', from: 'gate_vo_oanh', to: 'j_front_center', isAccessible: true },
  { id: 'e_fc_a_south', from: 'j_front_center', to: 'ent_toa_a_south', isAccessible: true, isCovered: true },
  { id: 'e_fc_fw', from: 'j_front_center', to: 'j_front_west', isAccessible: true },
  { id: 'e_fc_fe', from: 'j_front_center', to: 'j_front_east', isAccessible: true },

  // West Corridor & 3 Building B entrances
  { id: 'e_fw_wb1', from: 'j_front_west', to: 'j_west_b1', isAccessible: true },
  { id: 'e_wb1_bg1', from: 'j_west_b1', to: 'ent_toa_b_gate1', isAccessible: true, isCovered: true },
  { id: 'e_wb1_qr1', from: 'j_west_b1', to: 'qr_1', isAccessible: true, isCovered: true },
  { id: 'e_wb1_sw', from: 'j_west_b1', to: 'j_sw_court', isAccessible: true, isCovered: true },
  { id: 'e_sw_wmid', from: 'j_sw_court', to: 'j_west_mid', isAccessible: true, isCovered: true },
  { id: 'e_wmid_bg2', from: 'j_west_mid', to: 'ent_toa_b_gate2', isAccessible: true, isCovered: true },
  { id: 'e_wmid_nw', from: 'j_west_mid', to: 'j_nw_court', isAccessible: true, isCovered: true },
  { id: 'e_nw_bg3', from: 'j_nw_court', to: 'ent_toa_b_gate3', isAccessible: true, isCovered: true },

  // East Corridor (X = 22.65 between Tòa C and Tòa E) & 2 Building E entrances
  { id: 'e_fe_esouth', from: 'j_front_east', to: 'ent_toa_e_south', isAccessible: true },
  { id: 'e_esouth_se', from: 'ent_toa_e_south', to: 'j_se_court', isAccessible: true },
  { id: 'e_se_enorth', from: 'j_se_court', to: 'ent_toa_e_north', isAccessible: true },

  // South Courtyard Spine (Z = 13.1) & Tòa A North entrance
  { id: 'e_sw_ss', from: 'j_sw_court', to: 'j_south_spine', isAccessible: true, isCovered: true },
  { id: 'e_ss_anorth', from: 'j_south_spine', to: 'ent_toa_a_north', isAccessible: true, isCovered: true },
  { id: 'e_anorth_sc', from: 'ent_toa_a_north', to: 'j_south_c', isAccessible: true, isCovered: true },
  { id: 'e_sc_qr2', from: 'j_south_c', to: 'qr_2', isAccessible: true, isCovered: true },
  { id: 'e_qr2_se', from: 'qr_2', to: 'j_se_court', isAccessible: true },

  // Central Plaza & 3 Building C courtyard entrances (parking crossings penalized so normal routes hug perimeter walkways)
  { id: 'e_ss_center', from: 'j_south_spine', to: 'j_center_plaza', isAccessible: true, isParkingCrossing: true },
  { id: 'e_wmid_center', from: 'j_west_mid', to: 'j_center_plaza', isAccessible: true, isParkingCrossing: true },
  { id: 'e_center_ecmid', from: 'j_center_plaza', to: 'j_east_c_mid', isAccessible: true, isParkingCrossing: true },
  { id: 'e_sc_csouth', from: 'j_south_c', to: 'ent_toa_c_south', isAccessible: true, isCovered: true },
  { id: 'e_csouth_ecmid', from: 'ent_toa_c_south', to: 'j_east_c_mid', isAccessible: true, isCovered: true },
  { id: 'e_ecmid_ccorner', from: 'j_east_c_mid', to: 'ent_toa_c_corner', isAccessible: true, isCovered: true },
  { id: 'e_ccorner_cwest', from: 'ent_toa_c_corner', to: 'ent_toa_c_west', isAccessible: true, isCovered: true },
  { id: 'e_cwest_nspine', from: 'ent_toa_c_west', to: 'j_north_spine', isAccessible: true, isCovered: true },

  // North Courtyard & Breezeway hugging Tòa B north wing, clearing Right_End_Open_Stair_Tower (X max = -6.10), to Tòa D & Tòa F
  { id: 'e_nw_bne', from: 'j_nw_court', to: 'j_b_ne_corner', isAccessible: true, isCovered: true },
  { id: 'e_bne_nspine', from: 'j_b_ne_corner', to: 'j_north_spine', isAccessible: true, isCovered: true },
  { id: 'e_bne_bnpass', from: 'j_b_ne_corner', to: 'j_b_north_pass', isAccessible: true, isCovered: true },
  { id: 'e_bnpass_dpass', from: 'j_b_north_pass', to: 'j_d_west_pass', isAccessible: true, isCovered: true },
  { id: 'e_center_nentry', from: 'j_center_plaza', to: 'j_north_entry', isAccessible: true, isParkingCrossing: true },
  { id: 'e_nentry_nspine', from: 'j_north_entry', to: 'j_north_spine', isAccessible: true, isCovered: true },
  { id: 'e_nspine_dmain', from: 'j_north_spine', to: 'ent_toa_d_main', isAccessible: true, isCovered: true },
  { id: 'e_dmain_dpass', from: 'ent_toa_d_main', to: 'j_d_west_pass', isAccessible: true },
  { id: 'e_dpass_fpass', from: 'j_d_west_pass', to: 'j_f_east_pass', isAccessible: true },
  { id: 'e_fpass_fmain', from: 'j_f_east_pass', to: 'ent_toa_f_main', isAccessible: true },
];

// Measured exact .glb building core footprints (AABB obstacles for validation & clamping)
export interface ObstacleRect {
  code: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const CS1_BUILDING_OBSTACLES: ObstacleRect[] = [
  { code: 'toa_a', minX: -15.78, maxX: 19.77, minZ: 13.99, maxZ: 22.34 },
  { code: 'toa_b_west', minX: -29.9, maxX: -23.45, minZ: -13.47, maxZ: 29.27 },
  { code: 'toa_b_north', minX: -29.9, maxX: -7.69, minZ: -13.47, maxZ: -8.74 },
  { code: 'toa_b_stair_tower', minX: -7.98, maxX: -6.1, minZ: -11.36, maxZ: -8.03 },
  { code: 'toa_c_east', minX: 13.2, maxX: 21.61, minZ: -16.28, maxZ: 12.26 },
  { code: 'toa_c_north', minX: 2.19, maxX: 21.61, minZ: -16.28, maxZ: -8.0 },
  { code: 'toa_d', minX: -8.43, maxX: 1.23, minZ: -23.87, maxZ: -14.53 },
  { code: 'toa_f', minX: -29.87, maxX: -9.93, minZ: -22.31, maxZ: -14.09 },
  { code: 'toa_e', minX: 23.73, maxX: 32.06, minZ: -1.75, maxZ: 27.14 },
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
 * Resolve all candidate entrance nodes for a target building.
 * For Building B with a known room gate (`preferredBuildingBGate`), returns that exact gate.
 * For all other cases, returns ALL entrances of that building so A* picks the Nearest Entrance.
 */
export function resolveCandidateEntranceNodes(
  buildingCode: string,
  preferredBuildingBGate?: BuildingBGateId
): OutdoorNavNode[] {
  if (buildingCode === 'toa_b' && preferredBuildingBGate) {
    const exactGate = CS1_OUTDOOR_NODES.find(
      (n) =>
        n.kind === 'BUILDING_ENTRANCE' &&
        n.buildingCode === 'toa_b' &&
        n.buildingBGate === preferredBuildingBGate
    );
    if (exactGate) return [exactGate];
  }

  const allDoors = CS1_OUTDOOR_NODES.filter(
    (n) => n.kind === 'BUILDING_ENTRANCE' && n.buildingCode === buildingCode
  );
  if (allDoors.length > 0) return allDoors;

  return [NODE_BY_ID.get('ent_toa_a_south') ?? CS1_OUTDOOR_NODES[0]];
}

interface SingleTargetAStarRun {
  points: Vector3Tuple[];
  nodeLabels: string[];
  totalUnits: number;
  weightedCost: number;
  targetNode: OutdoorNavNode;
}

function runAStarSingleTarget(
  virtualStartId: string,
  snapped: { x: number; z: number },
  targetNode: OutdoorNavNode,
  adjacency: Map<string, Array<{ to: string; cost: number }>>,
  nodeCoords: Map<string, { x: number; z: number; label: string }>
): SingleTargetAStarRun {
  const openSet = new Set<string>([virtualStartId]);
  const cameFrom = new Map<string, string>();
  const gScore = new Map<string, number>([[virtualStartId, 0]]);
  const fScore = new Map<string, number>([
    [
      virtualStartId,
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

  const pathIds: string[] = [];
  let cursor: string | undefined = targetNode.id;
  while (cursor) {
    pathIds.push(cursor);
    cursor = cameFrom.get(cursor);
  }
  pathIds.reverse();

  if (pathIds[0] !== virtualStartId) {
    const directUnits = Math.hypot(targetNode.x - snapped.x, targetNode.z - snapped.z);
    return {
      points: [
        [Number(snapped.x.toFixed(2)), 0.35, Number(snapped.z.toFixed(2))],
        [Number(targetNode.x.toFixed(2)), 0.35, Number(targetNode.z.toFixed(2))],
      ],
      nodeLabels: ['Vị trí hiện tại', targetNode.label],
      totalUnits: directUnits,
      weightedCost: Number.POSITIVE_INFINITY,
      targetNode,
    };
  }

  const points: Vector3Tuple[] = [];
  const nodeLabels: string[] = [];
  for (const id of pathIds) {
    const c = nodeCoords.get(id);
    if (!c) continue;
    const prev = points[points.length - 1];
    if (prev && Math.hypot(c.x - prev[0], c.z - prev[2]) < 0.35 && id !== targetNode.id) {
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

  return {
    points,
    nodeLabels,
    totalUnits,
    weightedCost: gScore.get(targetNode.id) ?? totalUnits,
    targetNode,
  };
}

/**
 * Nearest Entrance A* Routing:
 * Evaluates shortest graph paths from (startX, startZ) to ALL candidate entrances
 * of `targetBuildingCode` and automatically selects the closest reachable entrance.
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
  const candidateTargets = resolveCandidateEntranceNodes(
    targetBuildingCode,
    preferredBuildingBGate
  );

  const snapped = snapPointToWalkableGraph(startX, startZ, options.blockedEdgeIds);
  const VIRTUAL_START_ID = '__live_start__';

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
    isAccessible?: boolean,
    isParkingCrossing?: boolean
  ) => {
    const cu = nodeCoords.get(u);
    const cv = nodeCoords.get(v);
    if (!cu || !cv) return;
    if (options.accessibleOnly && isAccessible === false) return;

    let weight = Math.hypot(cv.x - cu.x, cv.z - cu.z);
    if (isParkingCrossing) {
      weight *= 1.65;
    }
    if (options.preferCovered && isCovered) {
      weight *= 0.82;
    }
    adjacency.get(u)?.push({ to: v, cost: weight });
    adjacency.get(v)?.push({ to: u, cost: weight });
  };

  for (const edge of CS1_OUTDOOR_EDGES) {
    if (blockedSet.has(edge.id)) continue;
    addBidirectional(
      edge.from,
      edge.to,
      edge.isCovered,
      edge.isAccessible,
      edge.isParkingCrossing
    );
  }

  addBidirectional(
    VIRTUAL_START_ID,
    snapped.edge.from,
    snapped.edge.isCovered,
    snapped.edge.isAccessible,
    snapped.edge.isParkingCrossing
  );
  addBidirectional(
    VIRTUAL_START_ID,
    snapped.edge.to,
    snapped.edge.isCovered,
    snapped.edge.isAccessible,
    snapped.edge.isParkingCrossing
  );

  // Run A* to EVERY candidate entrance of target building & pick shortest actual graph path
  let bestRun: SingleTargetAStarRun | null = null;
  for (const candidate of candidateTargets) {
    const run = runAStarSingleTarget(
      VIRTUAL_START_ID,
      snapped,
      candidate,
      adjacency,
      nodeCoords
    );
    if (!bestRun || run.weightedCost < bestRun.weightedCost) {
      bestRun = run;
    }
  }

  const chosen = bestRun!;
  const totalMeters = Math.max(2, Math.round(chosen.totalUnits * metersPerUnit));

  return {
    points: chosen.points,
    nodeLabels: chosen.nodeLabels,
    totalMeters,
    estimatedMinutes: Math.max(1, Math.ceil(totalMeters / 75)),
    targetNode: chosen.targetNode,
    snappedStart: { x: snapped.x, z: snapped.z },
    evaluatedEntrancesCount: candidateTargets.length,
  };
}
