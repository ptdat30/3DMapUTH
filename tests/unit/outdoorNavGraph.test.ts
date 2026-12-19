import { describe, expect, it } from 'vitest';
import {
  CS1_BUILDING_OBSTACLES,
  CS1_OUTDOOR_EDGES,
  CS1_OUTDOOR_NODES,
  computeOutdoorRouteAStar,
  type ObstacleRect,
} from '@/lib/routing/outdoorNavGraph';
import { CS1_BUILDINGS_LAYOUT } from '@/data/cs1Layout';
import {
  OutdoorMapMatcher,
  samplePolylinePoseAtDistance,
} from '@/lib/routing/mapMatcher3D';
import { computeOutdoorTurnInstruction } from '@/lib/routing/turnByTurnEngine';

function segmentIntersectsRect(
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  r: ObstacleRect
): boolean {
  const dx = x1 - x0;
  const dz = z1 - z0;
  let t0 = 0;
  let t1 = 1;
  const checks: Array<[number, number]> = [
    [-dx, x0 - r.minX],
    [dx, r.maxX - x0],
    [-dz, z0 - r.minZ],
    [dz, r.maxZ - z0],
  ];
  for (const [p, q] of checks) {
    if (Math.abs(p) < 1e-9) {
      if (q < 0) return false;
    } else {
      const t = q / p;
      if (p < 0) {
        if (t > t1) return false;
        if (t > t0) t0 = t;
      } else {
        if (t < t0) return false;
        if (t < t1) t1 = t;
      }
    }
  }
  return t0 <= t1;
}

describe('CS1 Outdoor NavGraph & Nearest Entrance A* Routing', () => {
  it('ensures 0 walkway nodes or edges clip inside any of the 6 .glb building cores', () => {
    const nodeMap = new Map(CS1_OUTDOOR_NODES.map((n) => [n.id, n]));

    for (const node of CS1_OUTDOOR_NODES) {
      for (const obs of CS1_BUILDING_OBSTACLES) {
        const inside =
          node.x > obs.minX && node.x < obs.maxX && node.z > obs.minZ && node.z < obs.maxZ;
        expect(inside, `Node ${node.id} clipped ${obs.code}`).toBe(false);
      }
    }

    for (const edge of CS1_OUTDOOR_EDGES) {
      const a = nodeMap.get(edge.from);
      const b = nodeMap.get(edge.to);
      expect(a).toBeDefined();
      expect(b).toBeDefined();
      for (const obs of CS1_BUILDING_OBSTACLES) {
        expect(
          segmentIntersectsRect(a!.x, a!.z, b!.x, b!.z, obs),
          `Edge ${edge.id} cut ${obs.code}`
        ).toBe(false);
      }
    }
  });

  it('contains all 12 real building entrances synchronized with CS1_BUILDINGS_LAYOUT', () => {
    const layoutTotal = CS1_BUILDINGS_LAYOUT.reduce((sum, b) => sum + b.entrances.length, 0);
    const graphEntrances = CS1_OUTDOOR_NODES.filter((n) => n.kind === 'BUILDING_ENTRANCE');
    expect(layoutTotal).toBe(12);
    expect(graphEntrances.length).toBe(12);
  });

  it('picks the Nearest Entrance dynamically based on user starting position', () => {
    expect(computeOutdoorRouteAStar(2.0, 29.0, 'toa_a').targetNode.id).toBe('ent_toa_a_south');
    expect(computeOutdoorRouteAStar(-3.6, 2.5, 'toa_a').targetNode.id).toBe('ent_toa_a_north');

    expect(computeOutdoorRouteAStar(2.0, 29.0, 'toa_c').targetNode.id).toBe('ent_toa_c_south');
    expect(computeOutdoorRouteAStar(-3.6, -12.9, 'toa_c').targetNode.id).toBe('ent_toa_c_west');

    expect(computeOutdoorRouteAStar(2.0, 29.0, 'toa_e').targetNode.id).toBe('ent_toa_e_south');
    expect(computeOutdoorRouteAStar(22.65, 5.0, 'toa_e').targetNode.id).toBe('ent_toa_e_north');
    expect(computeOutdoorRouteAStar(2.0, 29.0, 'toa_f').targetNode.id).toBe('ent_toa_f_main');
  });

  it('honors room-specific gate preference for Building B', () => {
    expect(computeOutdoorRouteAStar(2.0, 29.0, 'toa_b', 'gate3_north_east').targetNode.id).toBe(
      'ent_toa_b_gate3'
    );
  });

  it('triggers Auto-Reroute only after 4 seconds of sustained > 10m deviation (Hysteresis)', () => {
    const route = computeOutdoorRouteAStar(2.0, 29.0, 'toa_d');
    const matcher = new OutdoorMapMatcher();

    const firstOff = matcher.match(22, 0, route.points, 2000);
    expect(firstOff.shouldReroute).toBe(false);

    const sustainedOff = matcher.match(22, 0, route.points, 6500);
    expect(sustainedOff.shouldReroute).toBe(true);

    const cue = computeOutdoorTurnInstruction(route.points, route.targetNode.label);
    expect(cue.headline.length).toBeGreaterThan(0);
    expect(cue.remainingTotalMeters).toBeGreaterThan(0);
  });

  it('advances cleanly across every 90-degree corner without stalling in OutdoorMapMatcher and simulator stepper', () => {
    const origins: Array<[number, number]> = [
      [-20.0, 18.2], // QR 1 (Cổng 1 Tòa B)
      [2.0, 29.0],   // Cổng chính Võ Oanh
      [16.8, 14.5],  // QR 2 (Sảnh A - E)
    ];
    const targets = ['toa_a', 'toa_b', 'toa_c', 'toa_d', 'toa_e', 'toa_f'] as const;

    for (const [startX, startZ] of origins) {
      for (const target of targets) {
        const route = computeOutdoorRouteAStar(startX, startZ, target);
        const matcher = new OutdoorMapMatcher();

        // 1. Verify matcher advances past every intermediate corner and never emits duplicate remainingPoints[0..1]
        for (let i = 1; i < route.points.length - 1; i++) {
          const [cx, , cz] = route.points[i];
          const cornerMatch = matcher.match(cx, cz, route.points, i * 100);
          expect(cornerMatch.segmentIndex).toBeGreaterThanOrEqual(i);
          if (cornerMatch.remainingPoints.length >= 2) {
            const [r0x, , r0z] = cornerMatch.remainingPoints[0];
            const [r1x, , r1z] = cornerMatch.remainingPoints[1];
            expect(Math.hypot(r1x - r0x, r1z - r0z)).toBeGreaterThan(0.05);
          }
        }

        // 2. Verify continuous polyline simulation walks from start to destination with zero stalls
        let dist = 0;
        let lastPose = samplePolylinePoseAtDistance(route.points, 0);
        let ticks = 0;
        const stepUnits = 0.08;
        while (!lastPose.reachedEnd && ticks < 2000) {
          dist += stepUnits;
          const pose = samplePolylinePoseAtDistance(route.points, dist, lastPose.headingDeg);
          expect(Number.isFinite(pose.headingDeg)).toBe(true);
          expect(pose.headingDeg).toBeGreaterThanOrEqual(0);
          expect(pose.headingDeg).toBeLessThan(360);
          expect(pose.distanceUnits).toBeGreaterThanOrEqual(lastPose.distanceUnits);
          lastPose = pose;
          ticks++;
        }

        expect(lastPose.reachedEnd).toBe(true);
        expect(
          Math.hypot(lastPose.x - route.targetNode.x, lastPose.z - route.targetNode.z)
        ).toBeLessThan(0.1);
      }
    }
  });

  it('routes QR 1 to Tòa D and Tòa F along Building B perimeter walkway without cutting across central parking', () => {
    const routeToF = computeOutdoorRouteAStar(-20.0, 18.2, 'toa_f');
    const routeToD = computeOutdoorRouteAStar(-20.0, 18.2, 'toa_d');

    const hasCenterPlaza = (pts: Array<[number, number, number]>) =>
      pts.some(([x, , z]) => Math.hypot(x - -3.6, z - 2.5) < 0.5);
    const hasPoint = (pts: Array<[number, number, number]>, tx: number, tz: number) =>
      pts.some(([x, , z]) => Math.hypot(x - tx, z - tz) < 0.2);

    // Neither route may cut diagonally across the central parking lot
    expect(hasCenterPlaza(routeToF.points)).toBe(false);
    expect(hasCenterPlaza(routeToD.points)).toBe(false);

    // Both routes hug Building B west corridor up to inner L-corner (-18.2, -6.5) then east past Building B's open stair tower (-4.6, -6.5)
    expect(hasPoint(routeToF.points, -18.2, -6.5)).toBe(true);
    expect(hasPoint(routeToF.points, -4.6, -6.5)).toBe(true);
    expect(hasPoint(routeToF.points, -4.6, -13.95)).toBe(true);
    expect(routeToF.targetNode.id).toBe('ent_toa_f_main');

    expect(hasPoint(routeToD.points, -18.2, -6.5)).toBe(true);
    expect(hasPoint(routeToD.points, -4.6, -6.5)).toBe(true);
    expect(hasPoint(routeToD.points, -3.6, -6.5)).toBe(true);
    expect(routeToD.targetNode.id).toBe('ent_toa_d_main');
  });
});
