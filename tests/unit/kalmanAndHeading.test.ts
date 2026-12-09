import { describe, expect, it } from 'vitest';
import { GeoKalmanFilter2D } from '@/lib/geo/kalmanFilter';
import {
  HeadingFusionFilter,
  normalizeDegrees,
  shortestAngleDeltaDeg,
} from '@/lib/geo/headingFusion';

describe('GeoKalmanFilter2D Quality Gate & Stationary Deadband', () => {
  it('accepts initial valid reading and rejects extreme accuracy (> 35m)', () => {
    const kf = new GeoKalmanFilter2D(1.35);
    const first = kf.update({ x: 0, z: 10, accuracyMeters: 5, speedMps: 0, timestampMs: 1000 });
    expect(first.wasRejected).toBe(false);

    const weak = kf.update({ x: 1, z: 10, accuracyMeters: 42, speedMps: 0.5, timestampMs: 2500 });
    expect(weak.wasRejected).toBe(true);
  });

  it('rejects physically impossible multipath teleport jumps (> 5.2 m/s & > 8m)', () => {
    const kf = new GeoKalmanFilter2D(1.35);
    kf.update({ x: 0, z: 10, accuracyMeters: 5, speedMps: 0, timestampMs: 1000 });

    const wild = kf.update({ x: 40, z: 10, accuracyMeters: 6, speedMps: 0, timestampMs: 2000 });
    expect(wild.wasRejected).toBe(true);
    expect(wild.x).toBe(0);
  });

  it('suppresses micro-jitter via stationary deadband when speed < 0.35 m/s', () => {
    const kf = new GeoKalmanFilter2D(1.35);
    kf.update({ x: 5, z: 5, accuracyMeters: 4, speedMps: 0, timestampMs: 1000 });
    const jitter = kf.update({ x: 5.2, z: 5.1, accuracyMeters: 4, speedMps: 0.1, timestampMs: 2000 });

    expect(jitter.isStationary).toBe(true);
    expect(jitter.x).toBe(5);
    expect(jitter.z).toBe(5);
  });
});

describe('HeadingFusionFilter Circular Smoothing & Wraparound', () => {
  it('normalizes negative and >360 azimuths cleanly', () => {
    expect(normalizeDegrees(-30)).toBe(330);
    expect(normalizeDegrees(395)).toBe(35);
    expect(shortestAngleDeltaDeg(355, 5)).toBe(10);
    expect(shortestAngleDeltaDeg(5, 355)).toBe(-10);
  });

  it('smooths across the 359 deg <-> 1 deg North boundary without whipping backward', () => {
    const hf = new HeadingFusionFilter(0.5);
    hf.reset(358);
    const next = hf.update(2);
    expect(next).not.toBeNull();
    expect(next! >= 358 || next! <= 2).toBe(true);
  });
});
