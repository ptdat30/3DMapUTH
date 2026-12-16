'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  CornerUpRight,
  CornerUpLeft,
  X,
  ChevronDown,
  ChevronUp,
  Camera,
  Navigation,
  Play,
} from 'lucide-react';
import { useNavigationStore } from '@/store/useNavigationStore';
import { useLiveNavStore } from '@/store/useLiveNavStore';
import { getIosGlassClass, useEnvironmentStore } from '@/store/useEnvironmentStore';

// Walking pedestrian icon (matching user-provided reference silhouette)
function WalkingPersonIcon({ className = 'w-7 h-7 text-slate-900' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12.6" cy="3.6" r="2.1" />
      <path d="M11.1 6.2c1.1 0 2.1.6 2.6 1.5l1.6 2.9 2.3 1.2c.5.3.7.9.4 1.4-.3.5-.9.7-1.4.4l-2.7-1.4c-.2-.1-.4-.3-.5-.5l-.7-1.2-.8 3.1 2.9 2.9c.3.3.5.6.6 1l1.4 4.1c.2.6-.1 1.3-.7 1.5-.6.2-1.3-.1-1.5-.7l-1.3-3.7-3.4-3.4c-.5-.5-.7-1.2-.5-1.9l.8-3.4-1.5 1.3-.9 2.6c-.2.6-.8.9-1.4.7-.6-.2-.9-.8-.7-1.4l1-3c.1-.3.3-.5.5-.7l2.5-2.1c.6-.5 1.3-.8 2.1-.8z" />
      <path d="M9.1 14.4l1.7 1.7-1.2 2.4-2.2 3.3c-.4.5-1.1.7-1.6.3-.5-.4-.7-1.1-.3-1.6l2-3 1.6-3.1z" />
    </svg>
  );
}

export interface StepBottomSheetProps {
  onConfirmArrivedBuilding?: () => void;
  onOpenArCompass?: () => void;
  onStartLiveGps?: () => void;
  onStartLiveDemo?: () => void;
}

export function StepBottomSheet({
  onConfirmArrivedBuilding,
  onOpenArCompass,
  onStartLiveGps,
  onStartLiveDemo,
}: StepBottomSheetProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const timeOfDay = useEnvironmentStore((state) => state.resolvedTimeOfDay);
  const isNight = timeOfDay === 'night';
  const glassSheet = getIosGlassClass(timeOfDay, 'sheet');

  const isLiveActive = useLiveNavStore((state) => state.isLiveActive);
  const currentCampusCode = useNavigationStore((state) => state.currentCampusCode);
  const currentQr = useNavigationStore((state) => state.currentQr);

  const activeSteps = useNavigationStore((state) => state.activeSteps);
  const activeRoute = useNavigationStore((state) => state.activeRoute);
  const targetRoom = useNavigationStore((state) => state.targetRoom);
  const currentStepIndex = useNavigationStore((state) => state.currentStepIndex);
  const nextStep = useNavigationStore((state) => state.nextStep);
  const prevStep = useNavigationStore((state) => state.prevStep);
  const resetNavigation = useNavigationStore((state) => state.resetNavigation);

  if (isLiveActive || !activeSteps || activeSteps.length === 0) {
    return null;
  }

  const step = activeSteps[currentStepIndex];
  const totalSteps = activeSteps.length;
  const isFirstStep = currentStepIndex === 0;
  const isLastStep = currentStepIndex === totalSteps - 1;
  const isQr1IndoorBuildingB =
    currentCampusCode === 'cs1' &&
    currentQr?.code === 'cs1_qr_1' &&
    step.stage === 'INDOOR' &&
    targetRoom?.buildingCode === 'toa_b';

  const renderStepIcon = (small = false) => {
    const iconClass = small ? 'w-5 h-5 text-slate-800' : 'w-7 h-7 text-slate-900';
    if (step.directionType === 'STAIRS_DOWN') {
      return <TrendingDown className={iconClass} strokeWidth={2} />;
    }
    if (step.directionType === 'STAIRS_UP') {
      return <TrendingUp className={iconClass} strokeWidth={2} />;
    }
    if (step.directionType === 'ARRIVED') {
      return <CheckCircle2 className={`${iconClass} text-emerald-600`} strokeWidth={2} />;
    }
    if (step.directionType === 'STRAIGHT' || step.stepOrder === 1) {
      return <WalkingPersonIcon className={small ? 'w-5 h-5 text-slate-900' : 'w-7 h-7 text-slate-900'} />;
    }
    if (step.directionType === 'LEFT') {
      return <CornerUpLeft className={iconClass} strokeWidth={2} />;
    }
    if (step.directionType === 'RIGHT' || step.stepOrder === 2) {
      return <CornerUpRight className={iconClass} strokeWidth={2} />;
    }
    if (step.stepOrder === 3) {
      return <TrendingUp className={iconClass} strokeWidth={2} />;
    }
    return <CheckCircle2 className={`${iconClass} text-emerald-600`} strokeWidth={2} />;
  };

  return (
    <AnimatePresence>
      <motion.div
        key="step-bottom-sheet-shell"
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 80, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 360, damping: 32, mass: 0.9 }}
        className="absolute bottom-0 inset-x-0 max-w-md mx-auto z-30 pointer-events-auto landscape:max-w-sm landscape:bottom-3 landscape:right-4 landscape:left-auto"
      >
      {/* Collapsed Mini Bottom Bar Mode */}
      {isCollapsed ? (
        <motion.div
          key="collapsed-bar"
          initial={{ y: 16, opacity: 0, scale: 0.97 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 16, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
          className={`${glassSheet} rounded-2xl mx-3 mb-3 px-3.5 py-2.5 flex items-center justify-between gap-2.5`}
        >
          <div
            onClick={() => setIsCollapsed(false)}
            className="flex-1 min-w-0 flex items-center gap-2.5 cursor-pointer"
            title="Nhấn để mở rộng chỉ dẫn chi tiết"
          >
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border ${
                isNight ? 'bg-slate-800/80 border-slate-700' : 'bg-blue-50 border-blue-100'
              }`}
            >
              {renderStepIcon(true)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full shrink-0 ${
                    isNight ? 'text-sky-300 bg-sky-400/15' : 'text-blue-600 bg-blue-50'
                  }`}
                >
                  {step.stepOrder}/{totalSteps}
                </span>
                <p className={`text-xs font-bold truncate ${isNight ? 'text-white' : 'text-slate-900'}`}>
                  {step.instruction}
                </p>
              </div>
              {step.subText && (
                <p className={`text-[10px] truncate mt-0.5 ${isNight ? 'text-slate-400' : 'text-slate-500'}`}>
                  {step.subText}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setIsCollapsed(false)}
              className={`p-1.5 rounded-xl transition cursor-pointer ${
                isNight
                  ? 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
              title="Mở rộng"
            >
              <ChevronUp className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={resetNavigation}
              className={`p-1.5 rounded-xl transition cursor-pointer ${
                isNight
                  ? 'bg-slate-800 hover:bg-rose-500/20 text-slate-300 hover:text-rose-400'
                  : 'bg-slate-100 hover:bg-rose-100 text-slate-500 hover:text-rose-600'
              }`}
              title="Đóng dẫn đường"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      ) : (
        /* Expanded Full Bottom Sheet Card (iPhone Liquid Glass) */
        <motion.div
          key={`expanded-card-${step.id}`}
          data-swarm-target="step-bottom-sheet"
          initial={{ y: 24, opacity: 0.7, scale: 0.98 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 380, damping: 32 }}
          className={`${glassSheet} rounded-t-[28px] landscape:rounded-[26px] px-5 sm:px-6 pt-2.5 pb-6`}
        >
          {/* Grey Drag Handle Pill with Collapse Click */}
          <button
            type="button"
            onClick={() => setIsCollapsed(true)}
            className="w-full flex flex-col items-center group cursor-pointer mb-2.5 focus:outline-none"
            title="Nhấn để thu gọn thẻ dẫn đường"
          >
            <div
              className={`w-10 h-1 rounded-full transition-colors mb-0.5 ${
                isNight ? 'bg-slate-600 group-hover:bg-slate-400' : 'bg-slate-300 group-hover:bg-slate-400'
              }`}
            />
            <span className="text-[9px] text-slate-400 font-medium">Chạm để thu gọn</span>
          </button>

          {/* Step Progress Line: "Bước 1 / 4" + Route info + Controls */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                  isNight ? 'text-sky-300 bg-slate-800/90' : 'text-slate-700 bg-slate-100/90'
                }`}
              >
                Bước {step.stepOrder} / {totalSteps}
              </span>
              {activeRoute && (
                <span className="text-xs text-sky-500 font-medium">
                  {activeRoute.totalDistance}m (~{activeRoute.estimatedMinutes}p)
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {/* Subtle Progress Bar */}
              <div className="flex items-center gap-1 mr-1">
                {Array.from({ length: totalSteps }).map((_, idx) => (
                  <div
                    key={`prog-bar-${idx}`}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      idx === currentStepIndex
                        ? isNight
                          ? 'w-5 bg-sky-400'
                          : 'w-5 bg-slate-800'
                        : idx < currentStepIndex
                        ? 'w-2.5 bg-blue-500'
                        : isNight
                          ? 'w-1.5 bg-slate-700'
                          : 'w-1.5 bg-slate-200'
                    }`}
                  />
                ))}
              </div>

              {/* Minimize Chevron Button */}
              <button
                type="button"
                onClick={() => setIsCollapsed(true)}
                className={`p-1 rounded-full transition-colors cursor-pointer ${
                  isNight
                    ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                    : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                }`}
                title="Thu gọn"
              >
                <ChevronDown className="w-4 h-4" />
              </button>

              {/* Close Button */}
              <button
                type="button"
                onClick={resetNavigation}
                className={`p-1 rounded-full transition-colors cursor-pointer ${
                  isNight
                    ? 'text-slate-400 hover:text-rose-400 hover:bg-slate-800'
                    : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
                }`}
                title="Đóng dẫn đường"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Instruction Row: Circular Icon Avatar + Bold Text */}
          <div className="flex items-center gap-3.5 mb-3.5">
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 shadow-inner ${
                isNight ? 'bg-slate-800/90 text-sky-300' : 'bg-white/80 text-slate-900'
              }`}
            >
              {renderStepIcon()}
            </div>

            <div className="flex-1 min-w-0">
              <h2 className={`text-sm sm:text-[15px] font-bold leading-snug ${isNight ? 'text-white' : 'text-slate-900'}`}>
                {step.instruction}
              </h2>
              {step.subText && (
                <p className={`text-[11px] sm:text-xs font-medium mt-0.5 ${isNight ? 'text-slate-300' : 'text-slate-500'}`}>
                  {step.subText}
                </p>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          {totalSteps === 1 && onConfirmArrivedBuilding ? (
            <div className="space-y-2">
              {currentCampusCode === 'cs1' && !isQr1IndoorBuildingB && (onStartLiveGps || onStartLiveDemo) && (
                <div className="grid grid-cols-2 gap-2">
                  {onStartLiveGps && (
                    <button
                      type="button"
                      onClick={onStartLiveGps}
                      className="py-2.5 px-3 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-1.5 shadow-md cursor-pointer bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/30 active:scale-[0.98]"
                      title="Bật định vị GPS & La bàn dẫn đường trực tiếp 3D ngoài trời rồi tự chuyển sang 2D khi vào tòa nhà"
                    >
                      <Navigation className="w-3.5 h-3.5" strokeWidth={1.8} />
                      <span>Dẫn đường 3D Live</span>
                    </button>
                  )}
                  {onStartLiveDemo && (
                    <button
                      type="button"
                      data-swarm-target="step-live-demo-btn"
                      onClick={onStartLiveDemo}
                      className="py-2.5 px-3 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-1.5 shadow-sm cursor-pointer bg-indigo-600 hover:bg-indigo-700 text-white active:scale-[0.98]"
                      title="Mô phỏng đi bộ liên hoàn 3D ngoài trời → 2D trong nhà (dùng khi kiểm thử hoặc demo trong phòng)"
                    >
                      <Play className="w-3.5 h-3.5" strokeWidth={1.8} />
                      <span>Đi thử 3D → 2D</span>
                    </button>
                  )}
                </div>
              )}

              <div className="flex items-center gap-2">
                {currentCampusCode === 'cs1' && !isQr1IndoorBuildingB && onOpenArCompass && (
                  <button
                    type="button"
                    onClick={onOpenArCompass}
                    className="shrink-0 py-2.5 px-3 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-1.5 shadow-sm cursor-pointer bg-slate-900 hover:bg-slate-800 text-sky-300 border border-sky-400/40 active:scale-[0.98]"
                    title="Bật Camera AR La bàn chỉ đường ngoài sân Cơ sở 1"
                  >
                    <Camera className="w-4 h-4" strokeWidth={1.5} />
                    <span>AR</span>
                  </button>
                )}
                {isQr1IndoorBuildingB && onStartLiveDemo && (
                  <button
                    type="button"
                    onClick={onStartLiveDemo}
                    className="shrink-0 py-2.5 px-3 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-1.5 shadow-sm cursor-pointer bg-indigo-600 hover:bg-indigo-700 text-white active:scale-[0.98]"
                    title="Mở bản đồ 2D Tòa B và mô phỏng đi bộ từ điểm QR 1"
                  >
                    <Play className="w-3.5 h-3.5" strokeWidth={1.8} />
                    <span>Đi thử 2D</span>
                  </button>
                )}
                <button
                  type="button"
                  data-swarm-target="step-open-2d-btn"
                  onClick={onConfirmArrivedBuilding}
                  className="flex-1 py-2.5 px-3.5 rounded-xl font-bold text-xs sm:text-sm transition-all text-center shadow-sm cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white active:scale-[0.98]"
                >
                  {isQr1IndoorBuildingB
                    ? `✓ Mở bản đồ 2D ${targetRoom?.floorLevel === 0 ? 'Tầng Trệt' : `Tầng ${targetRoom?.floorLevel ?? 3}`} Tòa B`
                    : `✓ Tôi đã tới ${targetRoom?.buildingName ?? 'tòa nhà'} (Mở 2D)`}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {currentCampusCode === 'cs1' && step.stage === 'OUTDOOR' && (onStartLiveGps || onStartLiveDemo) && (
                <div className="grid grid-cols-2 gap-2">
                  {onStartLiveGps && (
                    <button
                      type="button"
                      onClick={onStartLiveGps}
                      className="py-2.5 px-3 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-1.5 shadow-md cursor-pointer bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/30 active:scale-[0.98]"
                    >
                      <Navigation className="w-3.5 h-3.5" strokeWidth={1.8} />
                      <span>Dẫn đường 3D Live</span>
                    </button>
                  )}
                  {onStartLiveDemo && (
                    <button
                      type="button"
                      data-swarm-target="step-live-demo-btn"
                      onClick={onStartLiveDemo}
                      className="py-2.5 px-3 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-1.5 shadow-sm cursor-pointer bg-indigo-600 hover:bg-indigo-700 text-white active:scale-[0.98]"
                    >
                      <Play className="w-3.5 h-3.5" strokeWidth={1.8} />
                      <span>Đi thử 3D → 2D</span>
                    </button>
                  )}
                </div>
              )}
              {currentCampusCode === 'cs1' && step.stage === 'OUTDOOR' && onOpenArCompass && (
                <button
                  type="button"
                  onClick={onOpenArCompass}
                  className="w-full py-2.5 px-3.5 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-1.5 shadow-sm cursor-pointer bg-slate-900 hover:bg-slate-800 text-sky-300 border border-sky-400/40 active:scale-[0.98]"
                >
                  <Camera className="w-4 h-4" strokeWidth={1.5} />
                  <span>Bật Camera AR chỉ đường ngoài sân</span>
                </button>
              )}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={prevStep}
                  disabled={isFirstStep}
                  className={`py-2.5 sm:py-3 rounded-xl font-semibold text-xs transition-all text-center cursor-pointer ${
                    isFirstStep
                      ? 'bg-[#e9edf2]/50 text-slate-400 cursor-not-allowed'
                      : 'bg-[#e9edf2] text-slate-800 hover:bg-[#dfe4eb] active:scale-[0.98]'
                  }`}
                >
                  Quay lại
                </button>

                {isLastStep && onConfirmArrivedBuilding ? (
                  <button
                    type="button"
                    onClick={onConfirmArrivedBuilding}
                    className="py-2.5 sm:py-3 px-2 rounded-xl font-bold text-xs transition-all text-center shadow-md cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/30 active:scale-[0.98]"
                  >
                    ✓ Tôi đã tới {targetRoom?.buildingName ?? 'tòa nhà'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={nextStep}
                    disabled={isLastStep}
                    className={`py-2.5 sm:py-3 rounded-xl font-semibold text-xs transition-all text-center shadow-md cursor-pointer ${
                      isLastStep
                        ? 'bg-emerald-600 text-white shadow-emerald-600/25'
                        : 'bg-[#1d74f5] text-white hover:bg-[#1565d8] shadow-blue-500/25 active:scale-[0.98]'
                    }`}
                  >
                    {isLastStep ? 'Đã đến nơi' : 'Bước tiếp theo'}
                  </button>
                )}
              </div>
            </div>
          )}
        </motion.div>
      )}
      </motion.div>
    </AnimatePresence>
  );
}
