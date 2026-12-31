'use client';

// ============================================================================
// LIVE NAVIGATION HUD (3D Outdoor Turn-by-Turn Banner, Camera/Signal Controls,
// Outside-Campus Fallback, Simulator Demo Bar, & Door Geofence 3D -> 2D Sheet)
// ============================================================================

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowUp,
  CornerUpLeft,
  CornerUpRight,
  RotateCcw,
  CheckCircle2,
  Compass,
  Crosshair,
  X,
  Play,
  Pause,
  GitBranch,
  ExternalLink,
  DoorOpen,
  Umbrella,
  Radio,
  Satellite,
  AlertTriangle,
} from 'lucide-react';
import { useLiveNavStore } from '@/store/useLiveNavStore';
import { useNavigationStore } from '@/store/useNavigationStore';
import { getQrOutdoorStartPoint } from '@/data/cs1OutdoorRouting';
import type { BuildingBGateId } from '@/data/buildingB2dData';

export interface LiveNavigationHUDProps {
  onRequestSensorPermissions: () => Promise<void>;
  onEnterBuilding2D: (
    buildingCode: 'toa_a' | 'toa_b' | 'toa_c' | 'toa_d' | 'toa_e' | 'toa_f',
    buildingBGate?: BuildingBGateId,
    entranceId?: string
  ) => void;
}

export function LiveNavigationHUD({
  onRequestSensorPermissions,
  onEnterBuilding2D,
}: LiveNavigationHUDProps) {
  const targetRoom = useNavigationStore((s) => s.targetRoom);
  const currentQr = useNavigationStore((s) => s.currentQr);

  const isLiveActive = useLiveNavStore((s) => s.isLiveActive);
  const phase = useLiveNavStore((s) => s.phase);
  const mode = useLiveNavStore((s) => s.mode);
  const cameraFollowMode = useLiveNavStore((s) => s.cameraFollowMode);
  const accuracyMeters = useLiveNavStore((s) => s.accuracyMeters);
  const signalQuality = useLiveNavStore((s) => s.signalQuality);
  const geofenceStatus = useLiveNavStore((s) => s.geofenceStatus);
  const sensorError = useLiveNavStore((s) => s.sensorError);
  const turnInstruction = useLiveNavStore((s) => s.turnInstruction);
  const handoffCandidate = useLiveNavStore((s) => s.handoffCandidate);
  const rerouteCount = useLiveNavStore((s) => s.rerouteCount);
  const lastRerouteBannerAt = useLiveNavStore((s) => s.lastRerouteBannerAt);
  const preferCovered = useLiveNavStore((s) => s.preferCovered);
  const simSpeedMultiplier = useLiveNavStore((s) => s.simSpeedMultiplier);
  const simPaused = useLiveNavStore((s) => s.simPaused);

  const startLiveNavigation = useLiveNavStore((s) => s.startLiveNavigation);
  const stopLiveNavigation = useLiveNavStore((s) => s.stopLiveNavigation);
  const setMode = useLiveNavStore((s) => s.setMode);
  const setCameraFollowMode = useLiveNavStore((s) => s.setCameraFollowMode);
  const setPreferCovered = useLiveNavStore((s) => s.setPreferCovered);
  const setSimSpeedMultiplier = useLiveNavStore((s) => s.setSimSpeedMultiplier);
  const toggleSimPaused = useLiveNavStore((s) => s.toggleSimPaused);
  const triggerSimDeviation = useLiveNavStore((s) => s.triggerSimDeviation);

  const [showRerouteToast, setShowRerouteToast] = useState(false);

  useEffect(() => {
    if (lastRerouteBannerAt === null) return;
    const showTimer = window.setTimeout(() => setShowRerouteToast(true), 0);
    const hideTimer = window.setTimeout(() => setShowRerouteToast(false), 4500);
    return () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(hideTimer);
    };
  }, [lastRerouteBannerAt]);

  if (!isLiveActive || (phase !== 'OUTDOOR_3D' && phase !== 'HANDOFF_DOOR')) {
    return null;
  }

  const isOutsideCampus =
    mode === 'gps' && geofenceStatus?.zone === 'OUTSIDE_CAMPUS';

  const renderManeuverIcon = () => {
    const maneuver = turnInstruction?.maneuver ?? 'STRAIGHT';
    if (maneuver === 'LEFT') return <CornerUpLeft className="w-7 h-7 text-white" strokeWidth={1.8} />;
    if (maneuver === 'RIGHT') return <CornerUpRight className="w-7 h-7 text-white" strokeWidth={1.8} />;
    if (maneuver === 'UTURN') return <RotateCcw className="w-6 h-6 text-white" strokeWidth={1.8} />;
    if (maneuver === 'ARRIVED') return <CheckCircle2 className="w-7 h-7 text-emerald-300" strokeWidth={1.8} />;
    return <ArrowUp className="w-7 h-7 text-white" strokeWidth={1.8} />;
  };

  const signalBadge =
    mode === 'simulator'
      ? { label: 'Mô phỏng 3D Live', cls: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/40' }
      : signalQuality === 'EXCELLENT'
        ? { label: `GPS ±${accuracyMeters}m`, cls: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40' }
        : signalQuality === 'FAIR'
          ? { label: `GPS ±${accuracyMeters}m`, cls: 'bg-sky-500/20 text-sky-200 border-sky-400/40' }
          : { label: 'GPS yếu', cls: 'bg-amber-500/20 text-amber-200 border-amber-400/40' };

  const cycleCameraFollow = () => {
    if (cameraFollowMode === 'FOLLOW_HEADING_UP') {
      setCameraFollowMode('FOLLOW_NORTH_UP');
    } else if (cameraFollowMode === 'FOLLOW_NORTH_UP') {
      setCameraFollowMode('FREE_ORBIT');
    } else {
      setCameraFollowMode('FOLLOW_HEADING_UP');
    }
  };

  return (
    <>
      {/* 1. Floating Top Turn-by-Turn Banner */}
      <motion.div
        initial={{ y: -40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -40, opacity: 0 }}
        className="fixed top-3 inset-x-3 max-w-md mx-auto z-40 pointer-events-auto space-y-2"
      >
        <div className="rounded-3xl bg-slate-950/92 backdrop-blur-xl text-white shadow-2xl border border-white/15 overflow-hidden">
          <div className="px-4 py-3 flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center shrink-0 shadow-lg shadow-blue-600/35">
              {renderManeuverIcon()}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${signalBadge.cls}`}
                >
                  <Satellite className="w-3 h-3" strokeWidth={1.5} />
                  {signalBadge.label}
                </span>
                {turnInstruction && (
                  <span className="text-[11px] font-bold text-sky-300">
                    Còn {turnInstruction.remainingTotalMeters}m • ~
                    {Math.max(1, Math.ceil(turnInstruction.etaSeconds / 60))} phút
                  </span>
                )}
              </div>
              <p className="text-sm font-extrabold leading-snug truncate">
                {turnInstruction?.headline ?? 'Đang khởi tạo lộ trình 3D...'}
              </p>
              <p className="text-[11px] text-slate-300 truncate">
                {targetRoom
                  ? `Đích: ${targetRoom.code} (${targetRoom.buildingName ?? 'Cơ sở 1'})`
                  : turnInstruction?.subtext}
              </p>
            </div>

            <button
              type="button"
              onClick={stopLiveNavigation}
              className="p-2 rounded-full bg-white/10 hover:bg-rose-500/30 text-slate-200 hover:text-white transition-colors shrink-0 cursor-pointer"
              title="Dừng dẫn đường trực tiếp"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>

          {/* Quick Control Strip */}
          <div className="px-3 py-2 bg-white/5 border-t border-white/10 flex items-center justify-between gap-1.5 text-[11px]">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={cycleCameraFollow}
                className={`px-2.5 py-1 rounded-full font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                  cameraFollowMode !== 'FREE_ORBIT'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
                title="Đổi chế độ bám Camera 3D"
              >
                {cameraFollowMode === 'FOLLOW_HEADING_UP' ? (
                  <>
                    <Compass className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>Xoay theo hướng</span>
                  </>
                ) : cameraFollowMode === 'FOLLOW_NORTH_UP' ? (
                  <>
                    <Crosshair className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>Bám hướng Bắc</span>
                  </>
                ) : (
                  <>
                    <Crosshair className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>Về vị trí tôi</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setPreferCovered(!preferCovered)}
                className={`px-2.5 py-1 rounded-full font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                  preferCovered
                    ? 'bg-sky-500/30 text-sky-200 border border-sky-400/50'
                    : 'bg-white/10 text-slate-300 hover:bg-white/20'
                }`}
                title="Ưu tiên lối có mái che tránh nắng/mưa"
              >
                <Umbrella className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Mái che</span>
              </button>
            </div>
          </div>
        </div>

        {/* Auto-Reroute Toast */}
        <AnimatePresence>
          {showRerouteToast && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="rounded-2xl bg-amber-500 text-slate-950 px-3.5 py-2 text-xs font-bold shadow-lg flex items-center gap-2"
            >
              <GitBranch className="w-4 h-4 shrink-0" strokeWidth={1.8} />
              <span>Đã phát hiện đi lệch tuyến — Tự động tính lại lộ trình A* (#{rerouteCount})</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Outside Campus Smart Fallback Banner */}
        {isOutsideCampus && geofenceStatus && (
          <div className="rounded-2xl bg-slate-900/95 border border-amber-400/40 p-3 text-white shadow-xl space-y-2">
            <div className="flex items-start gap-2 text-xs">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" strokeWidth={1.5} />
              <div>
                <p className="font-bold text-amber-200">
                  Bạn đang cách UTH Cơ sở 1 khoảng{' '}
                  {geofenceStatus.distanceFromCenterMeters >= 1000
                    ? `${(geofenceStatus.distanceFromCenterMeters / 1000).toFixed(1)} km`
                    : `${geofenceStatus.distanceFromCenterMeters} m`}
                </p>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  Hãy bật Mô phỏng đi bộ để xem thử dẫn đường 3D → 2D ngay, hoặc mở Google Maps tới cổng trường.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => startLiveNavigation('simulator', getQrOutdoorStartPoint(currentQr))}
                className="flex-1 py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white cursor-pointer"
              >
                Bật Mô phỏng đi bộ (Demo)
              </button>
              <a
                href={geofenceStatus.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white inline-flex items-center gap-1"
              >
                <span>Google Maps</span>
                <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
              </a>
            </div>
          </div>
        )}

        {/* Sensor Error Banner */}
        {mode === 'gps' && sensorError && !isOutsideCampus && (
          <div className="rounded-2xl bg-rose-950/92 border border-rose-400/40 px-3.5 py-2.5 text-xs text-rose-100 flex items-center justify-between gap-2 shadow-lg">
            <span className="leading-snug">{sensorError}</span>
            <button
              type="button"
              onClick={() => startLiveNavigation('simulator', getQrOutdoorStartPoint(currentQr))}
              className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 font-bold shrink-0 cursor-pointer"
            >
              Chạy Demo
            </button>
          </div>
        )}
      </motion.div>

      {/* 2. Geofence Door Handoff Card (3D Outdoor -> 2D Indoor) */}
      <AnimatePresence>
        {(phase === 'HANDOFF_DOOR' || handoffCandidate) && handoffCandidate && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            className="fixed bottom-20 inset-x-3 max-w-md mx-auto z-40 pointer-events-auto"
          >
            <div className="rounded-3xl bg-white/96 backdrop-blur-xl border-2 border-emerald-400 shadow-2xl p-4 space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-emerald-500/30">
                  <DoorOpen className="w-6 h-6" strokeWidth={1.5} />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                    Geofence Cửa Tòa Nhà • Cách {handoffCandidate.distanceMeters}m
                  </span>
                  <h3 className="text-sm font-extrabold text-slate-900 mt-1">
                    Bạn đã tới {handoffCandidate.entranceName}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Chọn cổng vào và cầu thang gần cổng đó để lên đúng tầng, rồi mở bản đồ 2D dẫn tới cửa phòng.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onEnterBuilding2D(
                    handoffCandidate.buildingCode,
                    handoffCandidate.suggestedBuildingBGate,
                    handoffCandidate.entranceId
                  )
                }
                className="w-full py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99]"
              >
                <DoorOpen className="w-4 h-4" strokeWidth={1.8} />
                <span>
                  {targetRoom &&
                  targetRoom.buildingCode === handoffCandidate.buildingCode &&
                  (targetRoom.floorLevel ?? 0) > 0
                    ? `Vào ${handoffCandidate.buildingName} • Chọn cổng & Lên Tầng ${targetRoom.floorLevel}`
                    : `Vào ${handoffCandidate.buildingName} • Chọn cổng & Mở 2D`}
                </span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3. Simulator Controls Dock (Bottom Floating Pill when in Simulator Mode) */}
      {mode === 'simulator' && (
        <motion.div
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="fixed bottom-4 inset-x-3 max-w-md mx-auto z-40 pointer-events-auto"
        >
          <div className="rounded-2xl bg-slate-950/92 backdrop-blur-xl border border-indigo-400/35 px-3 py-2 text-white shadow-2xl flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleSimPaused}
                className="px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                {simPaused ? (
                  <>
                    <Play className="w-3.5 h-3.5" strokeWidth={1.8} />
                    <span>Đi tiếp</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5" strokeWidth={1.8} />
                    <span>Tạm dừng</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  setSimSpeedMultiplier(
                    simSpeedMultiplier === 1 ? 2 : simSpeedMultiplier === 2 ? 3 : 1
                  )
                }
                className="px-2 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
                title="Đổi tốc độ mô phỏng"
              >
                {simSpeedMultiplier}x
              </button>

              <button
                type="button"
                onClick={triggerSimDeviation}
                className="px-2.5 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                title="Giả lập đi lệch hướng để kiểm tra tự động tính lại đường A*"
              >
                <GitBranch className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Thử đi lệch</span>
              </button>
            </div>

            <button
              type="button"
              onClick={async () => {
                await onRequestSensorPermissions();
                setMode('gps');
              }}
              className="px-2.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              title="Chuyển sang dùng GPS & La bàn thật ngoài trời"
            >
              <Radio className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>GPS thật</span>
            </button>
          </div>
        </motion.div>
      )}
    </>
  );
}
