'use client';

// ============================================================================
// REAL-TIME GPS + COMPASS + WAKE LOCK HOOK (iOS Safari + Android Chrome)
//
// Logic plan:
// 1. Provide explicit `requestPermissions()` callable inside a user gesture button
//    to satisfy iOS 13+ DeviceOrientationEvent / DeviceMotionEvent restrictions.
// 2. When enabled in REAL mode: subscribe to Geolocation.watchPosition (high accuracy)
//    + DeviceOrientation (absolute/webkit) -> Kalman 2D -> HeadingFusion -> Affine 3D.
// 3. Automatically acquire Screen Wake Lock while live tracking is active and release
//    both Wake Lock and GPS watcher when paused, unmounted, or tab goes background.
// ============================================================================

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  computeCampusGeofenceStatus,
  getActiveCs1Calibration,
  latLngToWorld3D,
  type AffineCalibrationMatrix,
  type CampusGeofenceStatus,
} from '@/lib/geo/cs1Calibration';
import { GeoKalmanFilter2D } from '@/lib/geo/kalmanFilter';
import { extractCompassHeadingDeg, HeadingFusionFilter } from '@/lib/geo/headingFusion';

export type GpsSignalQuality = 'EXCELLENT' | 'FAIR' | 'WEAK' | 'NONE';

export interface LiveLocationSnapshot {
  lat: number;
  lng: number;
  worldX: number;
  worldZ: number;
  accuracyMeters: number;
  headingDeg: number;
  speedMps: number;
  isStationary: boolean;
  signalQuality: GpsSignalQuality;
  geofence: CampusGeofenceStatus;
  source: 'gps' | 'simulator';
  updatedAt: number;
}

export interface UseLiveLocationOptions {
  enabled: boolean;
  mode: 'gps' | 'simulator';
  onUpdate?: (snapshot: LiveLocationSnapshot) => void;
}

export interface UseLiveLocationResult {
  location: LiveLocationSnapshot | null;
  headingDeg: number;
  gpsPermission: 'prompt' | 'granted' | 'denied' | 'unsupported';
  compassPermission: 'prompt' | 'granted' | 'denied' | 'unsupported';
  errorMessage: string | null;
  calibration: AffineCalibrationMatrix;
  requestSensorPermissions: () => Promise<{ gpsOk: boolean; compassOk: boolean }>;
  refreshCalibration: () => void;
}

interface DeviceOrientationWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

interface WakeLockSentinelLike {
  release: () => Promise<void>;
}

function getWakeLockApi(): { request: (type: 'screen') => Promise<WakeLockSentinelLike> } | null {
  if (typeof navigator === 'undefined') return null;
  const candidate = (navigator as unknown as { wakeLock?: { request?: (type: 'screen') => Promise<WakeLockSentinelLike> } }).wakeLock;
  if (candidate && typeof candidate.request === 'function') {
    return candidate as { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
  }
  return null;
}

function classifySignalQuality(accuracyMeters: number): GpsSignalQuality {
  if (!Number.isFinite(accuracyMeters) || accuracyMeters <= 0) return 'NONE';
  if (accuracyMeters <= 9) return 'EXCELLENT';
  if (accuracyMeters <= 20) return 'FAIR';
  return 'WEAK';
}

export function useLiveLocation({
  enabled,
  mode,
  onUpdate,
}: UseLiveLocationOptions): UseLiveLocationResult {
  const [location, setLocation] = useState<LiveLocationSnapshot | null>(null);
  const [headingDeg, setHeadingDeg] = useState<number>(0);
  const [gpsPermission, setGpsPermission] = useState<
    'prompt' | 'granted' | 'denied' | 'unsupported'
  >(() =>
    typeof navigator !== 'undefined' && 'geolocation' in navigator ? 'prompt' : 'unsupported'
  );
  const [compassPermission, setCompassPermission] = useState<
    'prompt' | 'granted' | 'denied' | 'unsupported'
  >('prompt');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [calibration, setCalibration] = useState<AffineCalibrationMatrix>(() =>
    getActiveCs1Calibration()
  );

  const kalmanRef = useRef<GeoKalmanFilter2D>(
    new GeoKalmanFilter2D(calibration.metersPerUnit)
  );
  const headingFilterRef = useRef<HeadingFusionFilter>(new HeadingFusionFilter(0.24));
  const latestCompassRef = useRef<number | null>(null);
  const latestSnapshotRef = useRef<LiveLocationSnapshot | null>(null);
  const onUpdateRef = useRef(onUpdate);
  const calibrationRef = useRef(calibration);

  useEffect(() => {
    onUpdateRef.current = onUpdate;
  }, [onUpdate]);

  useEffect(() => {
    calibrationRef.current = calibration;
    kalmanRef.current.setMetersPerUnit(calibration.metersPerUnit);
  }, [calibration]);

  const refreshCalibration = useCallback(() => {
    const fresh = getActiveCs1Calibration();
    setCalibration(fresh);
    kalmanRef.current.reset();
  }, []);

  // Must be triggered inside a button click on iOS Safari 13+
  const requestSensorPermissions = useCallback(async () => {
    let compassOk = false;
    let gpsOk = false;

    if (typeof window !== 'undefined' && typeof window.DeviceOrientationEvent !== 'undefined') {
      const doe = window.DeviceOrientationEvent as unknown as DeviceOrientationWithPermission;
      if (typeof doe.requestPermission === 'function') {
        try {
          const result = await doe.requestPermission();
          compassOk = result === 'granted';
          setCompassPermission(compassOk ? 'granted' : 'denied');
        } catch {
          setCompassPermission('denied');
        }
      } else {
        compassOk = true;
        setCompassPermission('granted');
      }
    } else {
      setCompassPermission('unsupported');
    }

    if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      gpsOk = await new Promise<boolean>((resolve) => {
        navigator.geolocation.getCurrentPosition(
          () => {
            setGpsPermission('granted');
            setErrorMessage(null);
            resolve(true);
          },
          (err) => {
            if (err.code === err.PERMISSION_DENIED) {
              setGpsPermission('denied');
              setErrorMessage(
                'Trình duyệt chưa được cấp quyền Vị trí (GPS). Hãy bật Vị trí hoặc dùng Chế độ Mô phỏng / Quét QR.'
              );
            } else {
              setErrorMessage('Đang dò tín hiệu GPS ngoài trời, vui lòng đợi vài giây...');
            }
            resolve(false);
          },
          { enableHighAccuracy: true, timeout: 8000, maximumAge: 3000 }
        );
      });
    } else {
      setGpsPermission('unsupported');
      setErrorMessage('Thiết bị không hỗ trợ định vị GPS trên trình duyệt.');
    }

    return { gpsOk, compassOk };
  }, []);

  // Screen Wake Lock management while live navigation is active
  useEffect(() => {
    if (!enabled) return;

    let wakeLock: WakeLockSentinelLike | null = null;
    const wakeLockApi = getWakeLockApi();

    const acquire = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        if (wakeLockApi) {
          wakeLock = await wakeLockApi.request('screen');
        }
      } catch {
        // Ignore if Wake Lock is unsupported or battery saver blocks it
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void acquire();
      } else if (wakeLock) {
        void wakeLock.release();
        wakeLock = null;
      }
    };

    void acquire();
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      if (wakeLock) {
        void wakeLock.release();
      }
    };
  }, [enabled]);

  // Real-time Compass listener (always active when enabled in GPS mode, also useful for indoor 2D PDR)
  useEffect(() => {
    if (!enabled || mode !== 'gps') return;
    if (typeof window === 'undefined') return;

    let hasAbsoluteEvent = false;

    const handleOrientation = (event: DeviceOrientationEvent, isAbsolute: boolean) => {
      if (!isAbsolute && hasAbsoluteEvent) return;
      if (isAbsolute) hasAbsoluteEvent = true;

      const rawDeg = extractCompassHeadingDeg(event);
      if (rawDeg === null) return;

      latestCompassRef.current = rawDeg;
      const lastLoc = latestSnapshotRef.current;
      const fused = headingFilterRef.current.update(
        rawDeg,
        null,
        lastLoc?.speedMps ?? 0,
        lastLoc?.accuracyMeters ?? 99
      );

      if (fused !== null) {
        setHeadingDeg(fused);
        if (lastLoc) {
          const updated: LiveLocationSnapshot = {
            ...lastLoc,
            headingDeg: fused,
          };
          latestSnapshotRef.current = updated;
          setLocation(updated);
          onUpdateRef.current?.(updated);
        }
      }
    };

    const onAbsolute = (e: Event) => handleOrientation(e as DeviceOrientationEvent, true);
    const onStandard = (e: DeviceOrientationEvent) => handleOrientation(e, false);

    window.addEventListener('deviceorientationabsolute', onAbsolute, { passive: true });
    window.addEventListener('deviceorientation', onStandard, { passive: true });

    return () => {
      window.removeEventListener('deviceorientationabsolute', onAbsolute);
      window.removeEventListener('deviceorientation', onStandard);
    };
  }, [enabled, mode]);

  // Real-time Geolocation watchPosition (pauses cleanly when tab hidden to save battery)
  useEffect(() => {
    if (!enabled || mode !== 'gps') return;
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      return;
    }

    kalmanRef.current.reset();
    let watchId: number | null = null;

    const startWatch = () => {
      if (watchId !== null) return;
      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          setGpsPermission('granted');
          setErrorMessage(null);

          const { latitude, longitude, accuracy, speed, heading } = pos.coords;
          const matrix = calibrationRef.current;
          const rawWorld = latLngToWorld3D(latitude, longitude, matrix);
          const filtered = kalmanRef.current.update({
            x: rawWorld.x,
            z: rawWorld.z,
            accuracyMeters: accuracy,
            speedMps: speed,
            timestampMs: pos.timestamp || Date.now(),
          });

          const fusedHeading =
            headingFilterRef.current.update(
              latestCompassRef.current,
              heading,
              filtered.estimatedSpeedMps,
              filtered.accuracyMeters
            ) ?? headingFilterRef.current.getHeadingDeg();

          setHeadingDeg(fusedHeading);

          const snapshot: LiveLocationSnapshot = {
            lat: latitude,
            lng: longitude,
            worldX: filtered.x,
            worldZ: filtered.z,
            accuracyMeters: Math.round(filtered.accuracyMeters),
            headingDeg: fusedHeading,
            speedMps: filtered.estimatedSpeedMps,
            isStationary: filtered.isStationary,
            signalQuality: classifySignalQuality(filtered.accuracyMeters),
            geofence: computeCampusGeofenceStatus(latitude, longitude, matrix),
            source: 'gps',
            updatedAt: Date.now(),
          };

          latestSnapshotRef.current = snapshot;
          setLocation(snapshot);
          onUpdateRef.current?.(snapshot);
        },
        (err) => {
          if (err.code === err.PERMISSION_DENIED) {
            setGpsPermission('denied');
            setErrorMessage('Quyền Vị trí bị từ chối. Hãy bật GPS hoặc dùng chế độ Mô phỏng.');
          } else if (err.code === err.POSITION_UNAVAILABLE) {
            setErrorMessage('Không bắt được tín hiệu vệ tinh (có thể bạn đang ở trong nhà).');
          } else if (err.code === err.TIMEOUT) {
            setErrorMessage('Tín hiệu GPS phản hồi chậm, đang thử lại...');
          }
        },
        {
          enableHighAccuracy: true,
          maximumAge: 1500,
          timeout: 10000,
        }
      );
    };

    const stopWatch = () => {
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
        watchId = null;
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        startWatch();
      } else {
        stopWatch();
      }
    };

    startWatch();
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      stopWatch();
    };
  }, [enabled, mode]);

  return {
    location,
    headingDeg,
    gpsPermission,
    compassPermission,
    errorMessage,
    calibration,
    requestSensorPermissions,
    refreshCalibration,
  };
}
