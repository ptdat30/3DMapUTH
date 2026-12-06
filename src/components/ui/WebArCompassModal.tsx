'use client';

import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Compass,
  Camera,
  CheckCircle2,
  SlidersHorizontal,
  Navigation2,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';
import { QrNodeData, RoomData, Vector3Tuple } from '@/types/navigation';
import {
  CS1_BUILDING_ENTRANCES,
  selectBestBuildingEntrance,
} from '@/data/cs1OutdoorRouting';
import {
  getRecommendedGateForPart,
  getRoomByCode,
  type BuildingBGateId,
} from '@/data/buildingB2dData';

// ============================================================================
// WebAR Compass Arrow — La bàn AR chỉ đường ngoài sân Cơ sở 1 UTH
// Fix toàn diện iOS Safari (webkitCompassHeading + requestPermission)
// & Android Chrome (deviceorientationabsolute + bù nghiêng 3D khi cầm đứng máy)
// ============================================================================

interface DeviceOrientationEventIOS extends DeviceOrientationEvent {
  webkitCompassHeading?: number;
  webkitCompassAccuracy?: number;
}

interface DeviceOrientationConstructorIOS {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

export interface WebArCompassModalProps {
  isOpen: boolean;
  originQr: QrNodeData | null;
  targetRoom: RoomData | null;
  onClose: () => void;
  onConfirmArrivedBuilding: () => void;
}

const OFFSET_STORAGE_KEY = 'uth_webar_north_offset_deg';
const IOS_EASE: [number, number, number, number] = [0.32, 0.72, 0, 1];

function normalizeSignedAngle(deg: number): number {
  let angle = (((deg + 180) % 360) + 360) % 360 - 180;
  if (angle === -180) angle = 180;
  return angle;
}

/**
 * Tính hướng la bàn bù nghiêng 3D chuẩn W3C khi người dùng cầm điện thoại đứng (AR Camera)
 * thay vì đặt nằm ngang. Tránh hiện tượng kẹt góc (gimbal lock) trên Android Chrome.
 */
function computeTiltCompensatedHeading(
  alphaDeg: number,
  betaDeg: number,
  gammaDeg: number
): number {
  const degToRad = Math.PI / 180;
  const _x = betaDeg * degToRad;
  const _y = gammaDeg * degToRad;
  const _z = alphaDeg * degToRad;

  const cY = Math.cos(_y);
  const cZ = Math.cos(_z);
  const sX = Math.sin(_x);
  const sY = Math.sin(_y);
  const sZ = Math.sin(_z);

  // Vector hướng mặt lưng camera (trục -Z thiết bị) chiếu lên mặt phẳng ngang
  const Vx = -cZ * sY - sZ * sX * cY;
  const Vy = -sZ * sY + cZ * sX * cY;

  let compassHeading = Math.atan2(Vx, Vy) * (180 / Math.PI);
  if (compassHeading < 0) {
    compassHeading += 360;
  }

  // Bù góc xoay màn hình nếu thiết bị xoay ngang (landscape)
  const screenAngle =
    typeof window !== 'undefined' && typeof window.screen?.orientation?.angle === 'number'
      ? window.screen.orientation.angle
      : 0;

  return (compassHeading + screenAngle + 360) % 360;
}

function getCardinalLabel(heading: number): string {
  const normalized = ((heading % 360) + 360) % 360;
  const dirs = [
    'Bắc (N)',
    'Đông Bắc',
    'Đông (E)',
    'Đông Nam',
    'Nam (S)',
    'Tây Nam',
    'Tây (W)',
    'Tây Bắc',
  ];
  return dirs[Math.round(normalized / 45) % 8] ?? 'Bắc (N)';
}

function getDirectionGuidance(deltaDeg: number): {
  text: string;
  isAligned: boolean;
  isBehind: boolean;
} {
  const abs = Math.abs(Math.round(deltaDeg));
  if (abs <= 18) {
    return { text: 'Đi thẳng phía trước', isAligned: true, isBehind: false };
  }
  if (abs >= 135) {
    return { text: 'Quay ngược lại phía sau', isAligned: false, isBehind: true };
  }
  if (deltaDeg > 0) {
    return {
      text: abs <= 65 ? `Chếch bên phải ${abs}°` : `Rẽ sang phải (${abs}°)`,
      isAligned: false,
      isBehind: false,
    };
  }
  return {
    text: abs <= 65 ? `Chếch bên trái ${abs}°` : `Rẽ sang trái (${abs}°)`,
    isAligned: false,
    isBehind: false,
  };
}

export function WebArCompassModal({
  isOpen,
  originQr,
  targetRoom,
  onClose,
  onConfirmArrivedBuilding,
}: WebArCompassModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const hasAbsoluteSensorRef = useRef<boolean>(false);
  const smoothedHeadingRef = useRef<number | null>(null);

  const [cameraState, setCameraState] = useState<'idle' | 'active' | 'fallback'>('idle');
  const [cameraNotice, setCameraNotice] = useState<string | null>(null);
  const [sensorActive, setSensorActive] = useState(false);
  const [sensorSource, setSensorSource] = useState<'none' | 'ios' | 'android-abs' | 'relative'>(
    'none'
  );
  const [needsIosPermission, setNeedsIosPermission] = useState(false);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [userHeading, setUserHeading] = useState<number>(0);
  const [showCalibrate, setShowCalibrate] = useState(false);
  const [northOffset, setNorthOffset] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    const saved = Number(window.localStorage.getItem(OFFSET_STORAGE_KEY) ?? '0');
    return Number.isFinite(saved) ? saved : 0;
  });

  // Tính khoảng cách (m) và góc phương vị mục tiêu tới đúng cổng vào gần nhất (Nearest Entrance)
  const navVector = useMemo(() => {
    const originCoord: Vector3Tuple = originQr?.coordinates ?? [-16.2, 0.25, 16.2];
    const bldCode = targetRoom?.buildingCode ?? 'toa_b';
    const entranceInfo = CS1_BUILDING_ENTRANCES[bldCode];

    let preferredGateB: BuildingBGateId | undefined;
    if (bldCode === 'toa_b' && targetRoom?.code) {
      const matchedB = getRoomByCode(targetRoom.code);
      if (matchedB) {
        preferredGateB = getRecommendedGateForPart(matchedB.part);
      }
    }

    const bestDoor = selectBestBuildingEntrance(
      originCoord[0],
      originCoord[2],
      bldCode,
      preferredGateB
    );
    const targetCoord: Vector3Tuple =
      bestDoor?.coordinates ??
      entranceInfo?.coordinates ??
      targetRoom?.doorCoordinates ?? [-20.0, 0.35, 18.2];

    const dx = targetCoord[0] - originCoord[0];
    const dz = targetCoord[2] - originCoord[2];

    const distanceMeters = Math.max(8, Math.round(Math.hypot(dx, dz) * 1.35));
    const mapBearingDeg = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;

    return {
      distanceMeters,
      mapBearingDeg,
      buildingName:
        bestDoor?.name ??
        entranceInfo?.buildingName ??
        targetRoom?.buildingName ??
        'Tòa nhà đích',
    };
  }, [originQr, targetRoom]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const applySmoothedHeading = useCallback(
    (rawHeading: number, source: 'ios' | 'android-abs' | 'relative') => {
      const normalized = ((rawHeading % 360) + 360) % 360;
      if (smoothedHeadingRef.current === null) {
        smoothedHeadingRef.current = normalized;
      } else {
        // Lọc mượt vòng tròn (shortest-arc low-pass filter) giúp kim la bàn không bị giật
        const diff = normalizeSignedAngle(normalized - smoothedHeadingRef.current);
        smoothedHeadingRef.current = (smoothedHeadingRef.current + diff * 0.28 + 360) % 360;
      }
      setSensorActive(true);
      setSensorSource(source);
      setUserHeading(Math.round(smoothedHeadingRef.current));
    },
    []
  );

  const handleAbsoluteOrientation = useCallback(
    (event: Event) => {
      const e = event as DeviceOrientationEventIOS;
      if (typeof e.alpha !== 'number' || Number.isNaN(e.alpha)) return;

      hasAbsoluteSensorRef.current = true;
      const heading =
        typeof e.beta === 'number' && typeof e.gamma === 'number'
          ? computeTiltCompensatedHeading(e.alpha, e.beta, e.gamma)
          : (360 - e.alpha) % 360;

      applySmoothedHeading(heading, 'android-abs');
    },
    [applySmoothedHeading]
  );

  const handleStandardOrientation = useCallback(
    (event: Event) => {
      const e = event as DeviceOrientationEventIOS;

      // Ưu tiên 1: iOS Safari webkitCompassHeading (đã bù nghiêng và chuẩn Bắc thực)
      if (typeof e.webkitCompassHeading === 'number' && !Number.isNaN(e.webkitCompassHeading)) {
        applySmoothedHeading(e.webkitCompassHeading, 'ios');
        return;
      }

      // Nếu thiết bị Android đã có deviceorientationabsolute thì bỏ qua event tương đối để không bị giật/ghi đè
      if (hasAbsoluteSensorRef.current) return;

      if (typeof e.alpha === 'number' && !Number.isNaN(e.alpha)) {
        const heading =
          typeof e.beta === 'number' && typeof e.gamma === 'number'
            ? computeTiltCompensatedHeading(e.alpha, e.beta, e.gamma)
            : (360 - e.alpha) % 360;
        applySmoothedHeading(heading, e.absolute ? 'android-abs' : 'relative');
      }
    },
    [applySmoothedHeading]
  );

  const attachOrientationListeners = useCallback(() => {
    window.addEventListener('deviceorientationabsolute', handleAbsoluteOrientation, true);
    window.addEventListener('deviceorientation', handleStandardOrientation, true);
  }, [handleAbsoluteOrientation, handleStandardOrientation]);

  const detachOrientationListeners = useCallback(() => {
    window.removeEventListener('deviceorientationabsolute', handleAbsoluteOrientation, true);
    window.removeEventListener('deviceorientation', handleStandardOrientation, true);
  }, [handleAbsoluteOrientation, handleStandardOrientation]);

  // Xin quyền cảm biến la bàn trực tiếp từ thao tác chạm của người dùng (bắt buộc trên iOS 13+)
  const requestIosCompassPermission = async () => {
    if (typeof window === 'undefined') return;
    setPermissionError(null);
    const ctor = window.DeviceOrientationEvent as unknown as
      | DeviceOrientationConstructorIOS
      | undefined;

    if (ctor?.requestPermission) {
      try {
        const result = await ctor.requestPermission();
        if (result === 'granted') {
          setNeedsIosPermission(false);
          attachOrientationListeners();
        } else {
          setPermissionError(
            'Bạn đã từ chối quyền cảm biến. Vào Cài đặt Safari → Quyền truy cập chuyển động & hướng để bật lại.'
          );
        }
      } catch {
        setPermissionError('Không thể xin quyền cảm biến. Đảm bảo trang đang mở bằng HTTPS.');
      }
    } else {
      setNeedsIosPermission(false);
      attachOrientationListeners();
    }
  };

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      detachOrientationListeners();
      hasAbsoluteSensorRef.current = false;
      smoothedHeadingRef.current = null;
      return;
    }

    let isCancelled = false;

    const initCamera = async () => {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        if (!isCancelled) {
          setCameraState('fallback');
          setCameraNotice('Thiết bị không hỗ trợ Camera trực tiếp — đang bật chế độ mô phỏng AR.');
        }
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (isCancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => {});
        }
        setCameraState('active');
        setCameraNotice(null);
      } catch {
        if (!isCancelled) {
          setCameraState('fallback');
          setCameraNotice(
            'Không truy cập được Camera (hãy cấp quyền Camera trong trình duyệt) — đang bật chế độ mô phỏng.'
          );
        }
      }
    };

    const initCompass = () => {
      if (typeof window === 'undefined') return;
      const ctor = window.DeviceOrientationEvent as unknown as
        | DeviceOrientationConstructorIOS
        | undefined;
      if (ctor?.requestPermission) {
        queueMicrotask(() => setNeedsIosPermission(true));
      } else {
        attachOrientationListeners();
      }
    };

    void initCamera();
    initCompass();

    return () => {
      isCancelled = true;
      stopCamera();
      detachOrientationListeners();
    };
  }, [isOpen, stopCamera, attachOrientationListeners, detachOrientationListeners]);

  const handleSaveNorthOffset = (val: number) => {
    const normalized = ((val % 360) + 360) % 360;
    setNorthOffset(normalized);
    try {
      window.localStorage.setItem(OFFSET_STORAGE_KEY, String(normalized));
    } catch {
      // Bỏ qua nếu trình duyệt chặn storage
    }
  };

  const targetBearingWithOffset = (navVector.mapBearingDeg + northOffset) % 360;
  const relativeDelta = normalizeSignedAngle(targetBearingWithOffset - userHeading);
  const guidance = getDirectionGuidance(relativeDelta);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="webar-compass-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: IOS_EASE }}
          className="fixed inset-0 z-50 w-full h-[100dvh] bg-slate-950 text-white overflow-hidden select-none flex flex-col justify-between"
        >
          {/* LAYER 0: LIVE REAR CAMERA FEED */}
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
              cameraState === 'active' ? 'opacity-100' : 'opacity-0'
            }`}
          />

          {cameraState !== 'active' && (
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,#1e3a8a_0%,#0f172a_55%,#020617_100%)]"
            >
              <div
                className="w-full h-full opacity-25"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(56,189,248,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.28) 1px, transparent 1px)',
                  backgroundSize: '42px 42px',
                  transform: 'perspective(500px) rotateX(55deg) translateY(15%)',
                }}
              />
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/70 via-transparent to-slate-950/85 pointer-events-none" />

          {/* LAYER 1: TOP AR HUD BAR */}
          <div className="relative z-10 px-4 pt-4 flex items-start justify-between gap-2">
            <div className="bg-slate-900/80 backdrop-blur-xl rounded-2xl px-3.5 py-2 border border-white/15 shadow-lg">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-sky-300">
                <span
                  className={`w-2 h-2 rounded-full ${
                    sensorActive ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                  }`}
                />
                <Compass className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>
                  {sensorActive
                    ? sensorSource === 'ios'
                      ? 'La bàn iOS'
                      : sensorSource === 'android-abs'
                      ? 'La bàn chuẩn Bắc'
                      : 'Cảm biến hướng'
                    : 'Chờ cảm biến'}{' '}
                  • {Math.round(userHeading)}° {getCardinalLabel(userHeading)}
                </span>
              </div>
              <div className="text-xs font-extrabold text-white mt-0.5 truncate max-w-[235px]">
                {originQr?.name ?? 'Sân trường Cơ sở 1'}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowCalibrate((prev) => !prev)}
                className={`p-2.5 rounded-2xl backdrop-blur-xl border transition cursor-pointer ${
                  showCalibrate
                    ? 'bg-sky-500 text-slate-950 border-sky-300'
                    : 'bg-slate-900/80 text-white border-white/15 hover:bg-slate-800'
                }`}
                title="Căn chỉnh hướng Bắc thực địa"
              >
                <SlidersHorizontal className="w-4 h-4" strokeWidth={1.5} />
              </button>

              <button
                type="button"
                onClick={onClose}
                className="p-2.5 rounded-2xl bg-slate-900/80 hover:bg-rose-600/90 backdrop-blur-xl text-white border border-white/15 transition cursor-pointer"
                aria-label="Đóng Camera AR"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          {/* Notices / iOS Permission / Calibration Bar */}
          <div className="relative z-10 px-4 mt-2 space-y-2 max-w-md mx-auto w-full">
            {needsIosPermission && (
              <button
                type="button"
                onClick={() => void requestIosCompassPermission()}
                className="w-full py-3 px-4 rounded-2xl bg-sky-400 hover:bg-sky-300 text-slate-950 text-xs sm:text-sm font-black shadow-xl shadow-sky-500/30 flex items-center justify-center gap-2 cursor-pointer animate-pulse"
              >
                <Compass className="w-4 h-4" strokeWidth={2} />
                <span>Chạm để Bật Cảm biến La bàn (iPhone / iPad)</span>
              </button>
            )}

            {permissionError && (
              <div className="px-3 py-2 rounded-xl bg-rose-500/25 border border-rose-400/50 text-rose-100 text-[11px] flex items-center gap-2 backdrop-blur-md">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-300" strokeWidth={1.5} />
                <span>{permissionError}</span>
              </div>
            )}

            {cameraNotice && (
              <div className="px-3 py-2 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-100 text-[11px] flex items-center gap-2 backdrop-blur-md">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 text-amber-300" strokeWidth={1.5} />
                <span>{cameraNotice}</span>
              </div>
            )}

            {showCalibrate && (
              <div className="p-3 rounded-2xl bg-slate-900/90 backdrop-blur-xl border border-sky-400/40 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-sky-300">
                    Căn góc Bắc thực địa CS1 ({northOffset}°)
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSaveNorthOffset(0)}
                    className="inline-flex items-center gap-1 text-slate-300 hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" strokeWidth={1.5} />
                    <span>Mặc định</span>
                  </button>
                </div>
                <input
                  type="range"
                  min={0}
                  max={359}
                  value={northOffset}
                  onChange={(e) => handleSaveNorthOffset(Number(e.target.value))}
                  className="w-full accent-sky-400"
                />
                <p className="text-[10px] text-slate-400">
                  Mẹo: Đứng tại điểm QR, hướng điện thoại thẳng vào {navVector.buildingName} rồi kéo thanh này tới khi mũi tên chuyển xanh lá chỉ thẳng.
                </p>
              </div>
            )}
          </div>

          {/* LAYER 2: FLOATING 3D PERSPECTIVE AR ARROW & DESTINATION BEACON */}
          <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 gap-5">
            <motion.div
              animate={{
                scale: guidance.isAligned ? [1, 1.04, 1] : 1,
              }}
              transition={{ duration: 1.4, repeat: guidance.isAligned ? Infinity : 0 }}
              className={`px-5 py-3 rounded-3xl backdrop-blur-xl border-2 text-center shadow-2xl transition-colors duration-300 ${
                guidance.isAligned
                  ? 'bg-emerald-500/25 border-emerald-400 shadow-emerald-500/30'
                  : guidance.isBehind
                  ? 'bg-amber-500/25 border-amber-400 shadow-amber-500/25'
                  : 'bg-sky-500/25 border-sky-400 shadow-sky-500/30'
              }`}
            >
              <div className="text-lg sm:text-xl font-black tracking-tight text-white">
                {navVector.buildingName}
                {targetRoom?.code ? ` • ${targetRoom.code}` : ''} — {navVector.distanceMeters}m
              </div>
              <div
                className={`text-xs sm:text-sm font-extrabold mt-0.5 ${
                  guidance.isAligned
                    ? 'text-emerald-300'
                    : guidance.isBehind
                    ? 'text-amber-200'
                    : 'text-sky-200'
                }`}
              >
                {guidance.text}
              </div>
            </motion.div>

            {/* 3D Perspective Floating AR Directional Arrow
                QUAN TRỌNG: Tách lớp perspective/rotateX ra div ngoài để không ghi đè transform rotate của mũi tên bên trong */}
            <div className="relative w-56 h-56 flex items-center justify-center">
              <div
                className={`absolute inset-4 rounded-full border-2 ${
                  guidance.isAligned ? 'border-emerald-400/50' : 'border-sky-400/45'
                }`}
                style={{ transform: 'perspective(500px) rotateX(58deg)' }}
              />
              <motion.div
                animate={{ scale: [0.85, 1.2], opacity: [0.7, 0] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'easeOut' }}
                className={`absolute inset-6 rounded-full border-2 ${
                  guidance.isAligned ? 'border-emerald-300' : 'border-sky-300'
                }`}
                style={{ transform: 'perspective(500px) rotateX(58deg)' }}
              />

              {/* Outer 3D Perspective Plane */}
              <div
                style={{
                  transform: 'perspective(520px) rotateX(44deg)',
                  transformStyle: 'preserve-3d',
                }}
                className="w-40 h-40 flex items-center justify-center"
              >
                {/* Inner Smooth Rotating Arrow */}
                <div
                  style={{
                    transform: `rotate(${relativeDelta}deg)`,
                    transition: 'transform 120ms linear',
                  }}
                  className="w-full h-full flex items-center justify-center"
                >
                  <svg
                    viewBox="0 0 120 120"
                    className="w-full h-full drop-shadow-[0_12px_24px_rgba(14,165,233,0.65)]"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="arArrowGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop
                          offset="0%"
                          stopColor={guidance.isAligned ? '#6ee7b7' : '#e0f2fe'}
                        />
                        <stop
                          offset="55%"
                          stopColor={guidance.isAligned ? '#10b981' : '#38bdf8'}
                        />
                        <stop
                          offset="100%"
                          stopColor={guidance.isAligned ? '#047857' : '#1d4ed8'}
                        />
                      </linearGradient>
                    </defs>
                    <path
                      d="M 60 8 L 104 82 L 74 72 L 74 110 L 46 110 L 46 72 L 16 82 Z"
                      fill="url(#arArrowGrad)"
                      stroke="#ffffff"
                      strokeWidth="3.5"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M 60 28 L 78 58 L 60 51 L 42 58 Z"
                      fill="#ffffff"
                      opacity="0.85"
                    />
                  </svg>
                </div>
              </div>
            </div>
          </div>

          {/* LAYER 3: BOTTOM CONTROLS + PC/DEMO COMPASS SIMULATOR */}
          <div className="relative z-10 px-4 pb-6 pt-2 max-w-md mx-auto w-full space-y-3">
            {!sensorActive && (
              <div className="p-3 rounded-2xl bg-slate-900/85 backdrop-blur-xl border border-white/15 space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-slate-200 flex items-center gap-1.5">
                    <Navigation2 className="w-3.5 h-3.5 text-sky-400" strokeWidth={1.5} />
                    <span>Mô phỏng xoay điện thoại (khi chưa có cảm biến)</span>
                  </span>
                  <span className="font-mono font-bold text-sky-300">{userHeading}°</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={359}
                  value={userHeading}
                  onChange={(e) => setUserHeading(Number(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="py-3 px-4 rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur-xl text-white font-bold text-xs flex items-center justify-center gap-1.5 border border-white/20 transition cursor-pointer"
              >
                <Camera className="w-4 h-4" strokeWidth={1.5} />
                <span>Về Bản đồ 3D</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onConfirmArrivedBuilding();
                }}
                className="py-3 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/30 transition cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" strokeWidth={2} />
                <span>Đã tới {navVector.buildingName}</span>
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
