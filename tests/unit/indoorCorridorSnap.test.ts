import { describe, expect, it } from 'vitest';
import {
  advanceIndoorProgressByStep,
  projectAnchorOntoRoute2D,
  samplePolyline2D,
  splitPolyline2D,
} from '@/lib/routing/indoorCorridorSnap';
import { SAMPLE_CORRIDOR_2D } from '../fixtures/geoFixtures';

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
