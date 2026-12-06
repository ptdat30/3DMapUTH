// ============================================================================
// 2D ACCURACY-WEIGHTED KALMAN FILTER & QUALITY GATE FOR CAMPUS PEDESTRIAN GPS
//
// Logic plan:
// 1. Quality Gate rejects extreme multipath readings (accuracy > 35m or impossible
//    pedestrian teleport velocity > 5.0 m/s once locked).
// 2. Accuracy-weighted 1D Kalman update independently on X and Z with process noise
//    scaled by dt * walkingSpeed^2 and measurement noise R = accuracyUnits^2.
// 3. Stationary Deadband freezes micro-jitter (< 1.1m displacement when speed < 0.35 m/s)
//    so the blue beacon stays rock-solid while a student stands and reads the map.
// ============================================================================

export interface RawWorldFix {
  x: number;
  z: number;
  accuracyMeters: number;
  speedMps: number | null;
  timestampMs: number;
}

export interface FilteredWorldFix {
  x: number;
  z: number;
  accuracyMeters: number;
  estimatedSpeedMps: number;
  isStationary: boolean;
  wasRejected: boolean;
}

const MAX_ACCEPTED_ACCURACY_METERS = 35;
const MAX_PEDESTRIAN_SPEED_MPS = 5.2;
const STATIONARY_DEADBAND_METERS = 1.15;
const PROCESS_NOISE_MPS = 1.45; // Typical brisk walking acceleration uncertainty

export class GeoKalmanFilter2D {
  private x = 0;
  private z = 0;
  private variance = -1; // < 0 means uninitialized
  private lastTimestampMs = 0;
  private lockedX = 0;
  private lockedZ = 0;
  private metersPerUnit: number;

  constructor(metersPerUnit = 1.35) {
    this.metersPerUnit = metersPerUnit;
  }

  public reset(): void {
    this.variance = -1;
    this.lastTimestampMs = 0;
  }

  public setMetersPerUnit(metersPerUnit: number): void {
    if (metersPerUnit > 0.1) {
      this.metersPerUnit = metersPerUnit;
    }
  }

  public update(fix: RawWorldFix): FilteredWorldFix {
    const safeAccuracy = Math.max(2.5, fix.accuracyMeters);
    const accuracyUnits = safeAccuracy / this.metersPerUnit;

    // First valid reading initializes filter immediately (even if accuracy is moderate)
    if (this.variance < 0) {
      this.x = fix.x;
      this.z = fix.z;
      this.lockedX = fix.x;
      this.lockedZ = fix.z;
      this.variance = accuracyUnits * accuracyUnits;
      this.lastTimestampMs = fix.timestampMs;

      return {
        x: this.x,
        z: this.z,
        accuracyMeters: safeAccuracy,
        estimatedSpeedMps: Math.max(0, fix.speedMps ?? 0),
        isStationary: true,
        wasRejected: false,
      };
    }

    const dtSec = Math.max(0.05, (fix.timestampMs - this.lastTimestampMs) / 1000);
    const jumpUnits = Math.hypot(fix.x - this.x, fix.z - this.z);
    const jumpMeters = jumpUnits * this.metersPerUnit;
    const impliedSpeed = jumpMeters / dtSec;

    // Quality Gate: discard severe multipath bounce or high-error noise
    const isWildJump = dtSec < 8 && impliedSpeed > MAX_PEDESTRIAN_SPEED_MPS && jumpMeters > 8;
    if (safeAccuracy > MAX_ACCEPTED_ACCURACY_METERS || isWildJump) {
      return {
        x: this.lockedX,
        z: this.lockedZ,
        accuracyMeters: safeAccuracy,
        estimatedSpeedMps: 0,
        isStationary: true,
        wasRejected: true,
      };
    }

    // Prediction step: uncertainty grows over elapsed time
    const qUnits = PROCESS_NOISE_MPS / this.metersPerUnit;
    this.variance += dtSec * qUnits * qUnits;

    // Kalman gain weighted by reported GPS accuracy squared
    const r = accuracyUnits * accuracyUnits;
    const gain = this.variance / (this.variance + r);

    const prevX = this.x;
    const prevZ = this.z;
    this.x += gain * (fix.x - this.x);
    this.z += gain * (fix.z - this.z);
    this.variance = (1 - gain) * this.variance;
    this.lastTimestampMs = fix.timestampMs;

    const movedMeters = Math.hypot(this.x - prevX, this.z - prevZ) * this.metersPerUnit;
    const estSpeed =
      fix.speedMps !== null && Number.isFinite(fix.speedMps) && fix.speedMps >= 0
        ? fix.speedMps
        : movedMeters / dtSec;

    // Stationary Deadband: suppress micro-oscillation while standing still
    const distFromLockedMeters =
      Math.hypot(this.x - this.lockedX, this.z - this.lockedZ) * this.metersPerUnit;
    const isStationary =
      estSpeed < 0.35 && distFromLockedMeters < STATIONARY_DEADBAND_METERS;

    if (!isStationary) {
      this.lockedX = this.x;
      this.lockedZ = this.z;
    }

    return {
      x: this.lockedX,
      z: this.lockedZ,
      accuracyMeters: safeAccuracy,
      estimatedSpeedMps: Number(estSpeed.toFixed(2)),
      isStationary,
      wasRejected: false,
    };
  }
}
