import { describe, expect, it } from 'vitest';
import {
  advanceIndoorProgressByStep,
  projectAnchorOntoRoute2D,
  samplePolyline2D,
  splitPolyline2D,
} from '@/lib/routing/indoorCorridorSnap';
import { SAMPLE_CORRIDOR_2D } from '../fixtures/geoFixtures';
import {
  BUILDING_A_STAIRS,
  BUILDING_C_GATES,
  BUILDING_C_STAIRS,
  BUILDING_D_STAIRS,
  BUILDING_E_STAIRS,
  BUILDING_F_STAIRS,
  computeRouteBuildingA,
  computeRouteBuildingC,
  computeRouteBuildingD,
  computeRouteBuildingE,
  computeRouteBuildingF,
  getNearestStairForGateBuildingA,
  getNearestStairForGateBuildingC,
  getNearestStairForGateBuildingD,
  getNearestStairForGateBuildingE,
  getNearestStairForGateBuildingF,
} from '@/lib/navigation2d/indoor2dRouting';
import { TOA_A_ROOMS } from '@/data/buildingA2dData';
import { BUILDING_B_GATES } from '@/data/buildingB2dData';
import { TOA_C_ROOMS } from '@/data/buildingC2dData';
import { TOA_D_ROOMS } from '@/data/buildingD2dData';
import { TOA_E_ROOMS } from '@/data/buildingE2dData';
import { TOA_F_ROOMS } from '@/data/buildingF2dData';

describe('Indoor 2D Corridor-Constrained PDR Engine', () => {
  it('advances progress when compass heading aligns with corridor tangent', () => {
    // Toa B north offset = 90 deg; walking East (SVG +X => 90 deg) requires compass 180 deg
    const res = advanceIndoorProgressByStep({
      waypoints: SAMPLE_CORRIDOR_2D,
      currentProgress: 0.2,
      strideMeters: 0.68,
      totalRouteMeters: 34,
      compassHeadingDeg: 180,
      mapNorthOffsetDeg: 90,
    });

    expect(res.isWalkingWrongWay).toBe(false);
    expect(res.nextProgress).toBeGreaterThan(0.2);
  });

  it('moves backward & flags wrong-way alert when user reverses direction (>= 110 deg)', () => {
    const res = advanceIndoorProgressByStep({
      waypoints: SAMPLE_CORRIDOR_2D,
      currentProgress: 0.5,
      strideMeters: 0.68,
      totalRouteMeters: 34,
      compassHeadingDeg: 0, // SVG 270 deg = West (opposite to Eastward corridor)
      mapNorthOffsetDeg: 90,
    });

    expect(res.isWalkingWrongWay).toBe(true);
    expect(res.nextProgress).toBeLessThan(0.5);
  });

  it('resets drift cleanly to exact 0m error via room sign / QR re-anchor', () => {
    const progress = projectAnchorOntoRoute2D(SAMPLE_CORRIDOR_2D, { x: 300, y: 260 });
    expect(progress).toBeCloseTo(0.5, 2);

    const pose = samplePolyline2D(SAMPLE_CORRIDOR_2D, progress);
    expect(pose.x).toBeCloseTo(300, 1);

    const split = splitPolyline2D(SAMPLE_CORRIDOR_2D, 0.5);
    expect(split.completedPathD).toContain('300.0');
    expect(split.remainingPathD).toContain('300.0');
  });
});

describe('Gate-to-nearest-staircase mapping & upper-floor routing (All 6 CS1 buildings)', () => {
  it('Building C: Gate 1 -> CT1, Gate 2 -> CT1, Gate 3 -> CT2; routing from Gate 1 to C209 starts at CT1 (not CT2)', () => {
    expect(getNearestStairForGateBuildingC('c_gate_1')).toBe('c_stair_ct1');
    expect(getNearestStairForGateBuildingC('c_gate_2')).toBe('c_stair_ct1');
    expect(getNearestStairForGateBuildingC('c_gate_3')).toBe('c_stair_ct2');

    const ct1 = BUILDING_C_STAIRS.find((s) => s.id === 'c_stair_ct1')!;
    const roomC209 = TOA_C_ROOMS['c_209'];
    const route = computeRouteBuildingC(ct1, roomC209);

    expect(route.waypoints.length).toBeGreaterThanOrEqual(3);
    expect(route.waypoints[0]).toEqual(ct1.upperPoint);
    expect(route.instructions[0]).toContain('CT1');
  });

  it('Building C Gate 2 (no staircase at gate): Stage 1 routes on Ground Floor from Cổng 2 -> CT1 edge, Stage 2 routes CT1 -> C205', () => {
    const gate2 = BUILDING_C_GATES.find((g) => g.id === 'c_gate_2')!;
    const groundCt1 = TOA_C_ROOMS['c_0_ct1'];
    const stage1 = computeRouteBuildingC(gate2, groundCt1);

    expect(stage1.waypoints[0]).toEqual(gate2.groundPoint);
    expect(stage1.waypoints[stage1.waypoints.length - 1]).toEqual({ x: 100, y: 560 });

    const ct1Stair = BUILDING_C_STAIRS.find((s) => s.id === 'c_stair_ct1')!;
    const roomC205 = TOA_C_ROOMS['c_205'];
    const stage2 = computeRouteBuildingC(ct1Stair, roomC205);

    expect(stage2.waypoints[0]).toEqual(ct1Stair.upperPoint);
    expect(stage2.instructions[0]).toContain('CT1');
  });

  it('Building C WC 1 (Ground, Floor 1, Floor 2): straight direct L-route without hook/overshoot to y=146', () => {
    const gate2 = BUILDING_C_GATES.find((g) => g.id === 'c_gate_2')!;
    const groundWc1 = TOA_C_ROOMS['c_0_wc1'];
    const routeFromGate2 = computeRouteBuildingC(gate2, groundWc1);
    expect(routeFromGate2.waypoints).toEqual([
      { x: 194, y: 176 },
      { x: 194, y: 158 },
      { x: 136, y: 158 },
    ]);

    const ct1Stair = BUILDING_C_STAIRS.find((s) => s.id === 'c_stair_ct1')!;
    for (const key of ['c_1_wc1', 'c_2_wc1'] as const) {
      const routeFromCt1 = computeRouteBuildingC(ct1Stair, TOA_C_ROOMS[key]);
      expect(routeFromCt1.waypoints).toEqual([
        { x: 158, y: 560 },
        { x: 158, y: 560 },
        { x: 158, y: 158 },
        { x: 136, y: 158 },
      ]);
      expect(routeFromCt1.pathD).toBe('M 158 560 L 158 158 L 136 158');
    }
  });

  it('Building C Floor 3 WC 2: separated corridor gap between WC 2 (x=194) and C302 (x=252) routes cleanly from CT1 and CT2', () => {
    const wc2F3 = TOA_C_ROOMS['c_3_wc2'];
    const c302 = TOA_C_ROOMS['c_302'];
    const c303 = TOA_C_ROOMS['c_303'];
    expect(c302.coords.x - (wc2F3.coords.x + wc2F3.coords.width)).toBe(58);
    expect(c302.coords.width).toBe(c303.coords.width);
    expect(c302.coords.height).toBe(c303.coords.height);

    const ct1 = BUILDING_C_STAIRS.find((s) => s.id === 'c_stair_ct1')!;
    const ct2 = BUILDING_C_STAIRS.find((s) => s.id === 'c_stair_ct2')!;

    expect(computeRouteBuildingC(ct1, wc2F3).pathD).toBe('M 222 540 L 222 72 L 194 72');
    expect(computeRouteBuildingC(ct2, wc2F3).pathD).toBe(
      'M 1064 146 L 1064 206 L 222 206 L 222 72 L 194 72'
    );
  });

  it('Building A: Gate 1 -> CT3, Gate 2 -> CT5, Gate 3 -> CT4, Gate 4 -> CT6 with accurate Floor 1 start points', () => {
    expect(getNearestStairForGateBuildingA('a_gate_1')).toBe('a_stair_ct3');
    expect(getNearestStairForGateBuildingA('a_gate_2')).toBe('a_stair_ct5');
    expect(getNearestStairForGateBuildingA('a_gate_3')).toBe('a_stair_ct4');
    expect(getNearestStairForGateBuildingA('a_gate_4')).toBe('a_stair_ct6');

    const ct3 = BUILDING_A_STAIRS.find((s) => s.id === 'a_stair_ct3')!;
    const ct5 = BUILDING_A_STAIRS.find((s) => s.id === 'a_stair_ct5')!;
    const roomA101 = TOA_A_ROOMS['a_101'];
    const hall = TOA_A_ROOMS['a_1_hoitruong'];

    const routeFromCt3ToHall = computeRouteBuildingA(ct3, hall);
    expect(routeFromCt3ToHall.waypoints[0]).toEqual({ x: 350, y: 248 });
    expect(routeFromCt3ToHall.instructions[0]).toContain('CT3');

    const routeFromCt5ToA101 = computeRouteBuildingA(ct5, roomA101);
    expect(routeFromCt5ToA101.waypoints[0]).toEqual({ x: 1054, y: 248 });
    expect(routeFromCt5ToA101.instructions[0]).toContain('CT5');
  });

  it('Building B: Gates 1/2/3 map directly to nearest staircases CT1/CT2/CT3', () => {
    expect(BUILDING_B_GATES.gate1_parking.stairsCode).toBe('CT1');
    expect(BUILDING_B_GATES.gate2_north_south.stairsCode).toBe('CT2');
    expect(BUILDING_B_GATES.gate3_north_east.stairsCode).toBe('CT3');
  });

  it('Building D: Gate 1 -> CT1, Gate 2 -> CT2 and routes start at the gate-nearest stair', () => {
    expect(getNearestStairForGateBuildingD('d_gate_1')).toBe('d_stair_ct1');
    expect(getNearestStairForGateBuildingD('d_gate_2')).toBe('d_stair_ct2');

    const ct1 = BUILDING_D_STAIRS.find((s) => s.id === 'd_stair_ct1')!;
    const roomD202 = TOA_D_ROOMS['d_202'];
    const route = computeRouteBuildingD(ct1, roomD202);
    expect(route.waypoints[0].x).toBeLessThan(400);
    expect(route.instructions[0]).toContain('CT1');
  });

  it('Building E: Gate 1 -> CT1, Gate 2 -> CT2 and routes start at the gate-nearest stair', () => {
    expect(getNearestStairForGateBuildingE('e_gate_1')).toBe('e_stair_ct1');
    expect(getNearestStairForGateBuildingE('e_gate_2')).toBe('e_stair_ct2');

    const ct1 = BUILDING_E_STAIRS.find((s) => s.id === 'e_stair_ct1')!;
    const roomE204 = TOA_E_ROOMS['e_204'];
    const route = computeRouteBuildingE(ct1, roomE204);
    expect(route.waypoints[0]).toEqual(ct1.upperPoint);
    expect(route.instructions[0]).toContain('CT1');
  });

  it('Building F: West gate (f_gate_2) -> CT1, East gate (f_gate_1) -> CT2', () => {
    expect(getNearestStairForGateBuildingF('f_gate_2')).toBe('f_stair_ct1');
    expect(getNearestStairForGateBuildingF('f_gate_1')).toBe('f_stair_ct2');

    const ct1 = BUILDING_F_STAIRS.find((s) => s.id === 'f_stair_ct1')!;
    const roomF303 = TOA_F_ROOMS['f_303'];
    const route = computeRouteBuildingF(ct1, roomF303);
    expect(route.waypoints[0]).toEqual(ct1.upperPoint);
    expect(route.instructions[0]).toContain('CT1');
  });
});
