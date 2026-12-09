import {
  DEFAULT_CS1_GCP_TEMPLATE,
  world3DToLatLng,
  type GroundControlPoint,
} from '@/lib/geo/cs1Calibration';

/**
 * Generate a clean synthetic 8-GCP dataset matching UTH CS1 world coordinates.
 */
export function buildSyntheticGcps(accuracyMeters = 4): GroundControlPoint[] {
  return DEFAULT_CS1_GCP_TEMPLATE.map((gcp) => {
    const ll = world3DToLatLng(gcp.worldX, gcp.worldZ);
    return {
      ...gcp,
      lat: ll.lat,
      lng: ll.lng,
      accuracyMeters,
      sampleCount: 10,
    };
  });
}

/**
 * Sample 2D SVG straight corridor polyline for indoor PDR testing.
 */
export const SAMPLE_CORRIDOR_2D = [
  { x: 100, y: 266 },
  { x: 500, y: 266 },
];
