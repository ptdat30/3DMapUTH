// ============================================================================
// CROSS-PLATFORM COMPASS & GPS COURSE HEADING FUSION (iOS Safari + Android)
//
// Logic plan:
// 1. Extract true-north clockwise heading (0..360 deg) cleanly from:
//    - iOS Safari: event.webkitCompassHeading
//    - Android Chrome: deviceorientationabsolute -> (360 - event.alpha + screenAngle) % 360
// 2. Smooth circular angles via (sin, cos) exponential moving average so crossing
//    359 deg <-> 1 deg never whips backwards.
// 3. Fuse magnetometer compass with GPS course-over-ground (70% GPS / 30% Compass)
//    whenever user walks steadily outdoors (speed > 1.0 m/s, accuracy < 10m) to
//    suppress magnetic interference near steel columns & motorbike parking lots.
// ============================================================================

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

export interface WebkitDeviceOrientationEvent extends DeviceOrientationEvent {
  webkitCompassHeading?: number;
  webkitCompassAccuracy?: number;
}

export function normalizeDegrees(deg: number): number {
  const mod = deg % 360;
  return mod < 0 ? mod + 360 : mod;
}

/**
 * Signed shortest angular delta from `fromDeg` to `toDeg` in range [-180, +180].
 */
export function shortestAngleDeltaDeg(fromDeg: number, toDeg: number): number {
  const diff = normalizeDegrees(toDeg - fromDeg);
  return diff > 180 ? diff - 360 : diff;
}

/**
 * Read current screen rotation angle (0, 90, 180, 270) safely on mobile browsers.
 */
function getScreenOrientationAngle(): number {
  if (typeof window === 'undefined') return 0;
  const screenOrientation = window.screen?.orientation?.angle;
  if (typeof screenOrientation === 'number' && Number.isFinite(screenOrientation)) {
    return screenOrientation;
  }
  const legacyOrientation = (window as Window & { orientation?: number }).orientation;
  return typeof legacyOrientation === 'number' ? legacyOrientation : 0;
}

/**
 * Extract clockwise heading from North (0 = North, 90 = East, 180 = South, 270 = West).
 */
export function extractCompassHeadingDeg(event: DeviceOrientationEvent): number | null {
  const webkitEvent = event as WebkitDeviceOrientationEvent;
  if (
    typeof webkitEvent.webkitCompassHeading === 'number' &&
    Number.isFinite(webkitEvent.webkitCompassHeading)
  ) {
    return normalizeDegrees(webkitEvent.webkitCompassHeading + getScreenOrientationAngle());
  }

  if (typeof event.alpha === 'number' && Number.isFinite(event.alpha)) {
    const raw = 360 - event.alpha + getScreenOrientationAngle();
    return normalizeDegrees(raw);
  }

  return null;
}

export class HeadingFusionFilter {
  private smoothSin = 0;
  private smoothCos = 1;
  private initialized = false;
  private readonly alpha: number;

  constructor(alpha = 0.22) {
    this.alpha = alpha;
  }

  public reset(initialHeadingDeg?: number): void {
    if (typeof initialHeadingDeg === 'number' && Number.isFinite(initialHeadingDeg)) {
      const rad = normalizeDegrees(initialHeadingDeg) * DEG_TO_RAD;
      this.smoothSin = Math.sin(rad);
      this.smoothCos = Math.cos(rad);
      this.initialized = true;
      return;
    }
    this.initialized = false;
    this.smoothSin = 0;
    this.smoothCos = 1;
  }

  /**
   * Feed new heading sample (with optional GPS course fusion when walking steadily).
   */
  public update(
    compassHeadingDeg: number | null,
    gpsCourseDeg: number | null = null,
    speedMps = 0,
    accuracyMeters = 99
  ): number | null {
    let targetHeading: number | null = compassHeadingDeg;

    const hasReliableGpsCourse =
      typeof gpsCourseDeg === 'number' &&
      Number.isFinite(gpsCourseDeg) &&
      speedMps >= 1.0 &&
      accuracyMeters <= 10;

    if (hasReliableGpsCourse && compassHeadingDeg !== null) {
      // Blend 70% GPS course + 30% compass along shortest arc
      const delta = shortestAngleDeltaDeg(compassHeadingDeg, gpsCourseDeg);
      targetHeading = normalizeDegrees(compassHeadingDeg + delta * 0.7);
    } else if (hasReliableGpsCourse) {
      targetHeading = normalizeDegrees(gpsCourseDeg);
    }

    if (targetHeading === null || !Number.isFinite(targetHeading)) {
      return this.initialized ? this.getHeadingDeg() : null;
    }

    const rad = normalizeDegrees(targetHeading) * DEG_TO_RAD;
    const s = Math.sin(rad);
    const c = Math.cos(rad);

    if (!this.initialized) {
      this.smoothSin = s;
      this.smoothCos = c;
      this.initialized = true;
    } else {
      this.smoothSin = (1 - this.alpha) * this.smoothSin + this.alpha * s;
      this.smoothCos = (1 - this.alpha) * this.smoothCos + this.alpha * c;
    }

    return this.getHeadingDeg();
  }

  public getHeadingDeg(): number {
    return normalizeDegrees(Math.atan2(this.smoothSin, this.smoothCos) * RAD_TO_DEG);
  }
}
