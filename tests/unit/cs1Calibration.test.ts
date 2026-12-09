import { describe, expect, it } from 'vitest';
import {
  DEFAULT_AFFINE_MATRIX,
  computeCampusGeofenceStatus,
  detectNearbyBuildingEntrance,
  haversineDistanceMeters,
  latLngToWorld3D,
  solveAffineFromGcps,
  world3DToLatLng,
} from '@/lib/geo/cs1Calibration';
import { CS1_BUILDINGS_LAYOUT } from '@/data/cs1Layout';
import { buildSyntheticGcps } from '../fixtures/geoFixtures';

describe('CS1 GCP Calibration & Geofence Engine', () => {
  it('solves 6-parameter Affine OLS matrix with near-zero RMSE on clean GCPs', () => {
    const gcps = buildSyntheticGcps(4);
    const solved = solveAffineFromGcps(gcps);

    expect(solved).not.toBeNull();
    expect(solved?.isFieldCalibrated).toBe(true);
    expect(solved?.gcpCount).toBe(8);
    expect(solved?.rmseMeters).toBeLessThan(0.05);
    expect(solved?.holdoutErrorMeters).not.toBeNull();
    expect(solved?.holdoutErrorMeters ?? 99).toBeLessThan(0.05);
  });

  it('returns null when fewer than 3 measured GCPs are provided (Boundary Value)', () => {
    const sparse = buildSyntheticGcps(4).slice(0, 2);
    expect(solveAffineFromGcps(sparse)).toBeNull();
  });

  it('preserves accurate roundtrip WGS-84 <-> CS1 3D world transformation', () => {
    const gcps = buildSyntheticGcps();
    const solved = solveAffineFromGcps(gcps)!;

    const roundtrip = latLngToWorld3D(gcps[0].lat!, gcps[0].lng!, solved);
    expect(Math.hypot(roundtrip.x - 2.0, roundtrip.z - 29.0)).toBeLessThan(0.05);
  });

  it('computes realistic Haversine distance & Campus Geofence boundary zones', () => {
    const origin = DEFAULT_AFFINE_MATRIX;
    const inside = computeCampusGeofenceStatus(origin.originLat, origin.originLng, origin);
    expect(inside.zone).toBe('INSIDE_CAMPUS');

    // Shift ~500m away -> OUTSIDE_CAMPUS
    const outside = computeCampusGeofenceStatus(
      origin.originLat + 0.005,
      origin.originLng,
      origin
    );
    expect(outside.zone).toBe('OUTSIDE_CAMPUS');
    expect(haversineDistanceMeters(origin.originLat, origin.originLng, origin.originLat + 0.005, origin.originLng)).toBeGreaterThan(450);
  });

  it('detects Geofence door handoff across all 12 verified building entrances', () => {
    for (const building of CS1_BUILDINGS_LAYOUT) {
      for (const entrance of building.entrances) {
        const hit = detectNearbyBuildingEntrance(entrance.x, entrance.z, building.code, 7.5);
        expect(hit).not.toBeNull();
        expect(hit?.buildingCode).toBe(building.code);
        if (building.code === 'toa_b') {
          expect(hit?.suggestedBuildingBGate).toBe(entrance.buildingBGate);
        }
      }
    }
  });
});
