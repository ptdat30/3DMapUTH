'use client';

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity,
  BookOpen,
  Camera,
  Cloud,
  CloudLightning,
  CloudRain,
  Compass,
  FileCheck2,
  Flag,
  LayoutGrid,
  Map as MapIcon,
  MessageSquareText,
  Moon,
  ScanLine,
  Sun,
  Utensils,
  X,
} from 'lucide-react';
import { useNavigationStore } from '@/store/useNavigationStore';
import { useTwinStore } from '@/store/useTwinStore';
import { getIosGlassClass, useEnvironmentStore } from '@/store/useEnvironmentStore';

export interface ActionLauncherProps {
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onAskAiPrompt: (prompt: string) => void;
  onOpenScheduleScanner: () => void;
  onOpenWhereAmI: () => void;
  onOpenNoticeParser: () => void;
  onStartAiTour: () => void;
  onOpen2DTowerK: () => void;
  onOpenFeedback: () => void;
}

interface LauncherItem {
  id: string;
  label: string;
  badge?: string;
  Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  tint: string;
  run: () => void;
}

const SPRING = { type: 'spring', stiffness: 420, damping: 34, mass: 0.9 } as const;

export function ActionLauncher({
  isOpen,
  onOpenChange,
  onAskAiPrompt,
  onOpenScheduleScanner,
  onOpenWhereAmI,
  onOpenNoticeParser,
  onStartAiTour,
  onOpen2DTowerK,
  onOpenFeedback,
}: ActionLauncherProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = isOpen !== undefined ? isOpen : internalOpen;
  const setOpen = (next: boolean) => {
    setInternalOpen(next);
    onOpenChange?.(next);
  };

  const campus = useNavigationStore((s) => s.currentCampusCode);
  const setCampus = useNavigationStore((s) => s.setCampus);
  const requestAiNavigationFlow = useNavigationStore((s) => s.requestAiNavigationFlow);
  const toggleTwinMode = useTwinStore((s) => s.toggleTwinMode);
  const timeOfDay = useEnvironmentStore((s) => s.resolvedTimeOfDay);
  const toggleLightDark = useEnvironmentStore((s) => s.toggleLightDark);
  const weather = useEnvironmentStore((s) => s.weather);

  const isNight = timeOfDay === 'night';
  const isSunset = timeOfDay === 'sunset';
  const glassSheet = getIosGlassClass(timeOfDay, 'sheet');

  const WeatherIcon =
    weather?.condition === 'storm'
      ? CloudLightning
      : weather?.condition === 'rain'
        ? CloudRain
        : weather?.condition === 'cloudy'
          ? Cloud
          : Sun;

  const go = (fn: () => void) => () => {
    setOpen(false);
    window.setTimeout(fn, 160);
  };

  const nav = (buildingCode: string, roomCode: string, gate?: string) =>
    go(() =>
      requestAiNavigationFlow({ campus: 'cs1', buildingCode, roomCode, suggestedGate: gate })
    );

  // Row 1: 4 Signature AI Superpowers | Row 2: 4 Core Campus Utilities (clean 2x4 iOS grid)
  const items: LauncherItem[] = [
    {
      id: 'where',
      label: 'Định vị ảnh',
      badge: 'AI',
      Icon: Camera,
      tint: 'from-sky-500 to-indigo-600',
      run: go(onOpenWhereAmI),
    },
    {
      id: 'notice',
      label: 'Đọc tin báo',
      badge: 'AI',
      Icon: MessageSquareText,
      tint: 'from-amber-500 to-rose-500',
      run: go(onOpenNoticeParser),
    },
    {
      id: 'tour',
      label: 'Tour 3D',
      badge: 'AI',
      Icon: Compass,
      tint: 'from-violet-500 to-indigo-600',
      run: go(onStartAiTour),
    },
    {
      id: 'tkb',
      label: 'Quét TKB',
      badge: 'AI',
      Icon: ScanLine,
      tint: 'from-pink-500 to-rose-500',
      run: go(onOpenScheduleScanner),
    },
    {
      id: 'proc',
      label: 'Thủ tục SV',
      Icon: FileCheck2,
      tint: 'from-blue-500 to-blue-700',
      run: go(() =>
        onAskAiPrompt(
          'Mình cần làm thủ tục sinh viên (xin giấy xác nhận SV, bảng điểm hoặc làm lại thẻ SV) thì đến phòng nào, mấy giờ mở cửa và cần mang giấy tờ gì?'
        )
      ),
    },
    ...(campus === 'cs1'
      ? ([
          {
            id: 'canteen',
            label: 'Căn tin',
            Icon: Utensils,
            tint: 'from-orange-400 to-red-500',
            run: nav('toa_f', 'F.001', 'Cổng 2'),
          },
          {
            id: 'library',
            label: 'Thư viện',
            Icon: BookOpen,
            tint: 'from-emerald-400 to-teal-600',
            run: nav('toa_d', 'D.401', 'Cổng 1'),
          },
        ] as LauncherItem[])
      : ([
          {
            id: 'k2d',
            label: '2D Tòa K',
            Icon: MapIcon,
            tint: 'from-indigo-500 to-violet-500',
            run: go(onOpen2DTowerK),
          },
        ] as LauncherItem[])),
    {
      id: 'twin',
      label: 'WiFi Twin',
      Icon: Activity,
      tint: 'from-slate-600 to-slate-800',
      run: go(() => {
        setCampus('cs1');
        toggleTwinMode(true);
      }),
    },
  ];

  const textMain = isNight ? 'text-white' : 'text-slate-900';
  const textSub = isNight ? 'text-slate-400' : 'text-slate-500';

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Mở menu tiện ích"
        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition active:scale-90 cursor-pointer ${
          isNight
            ? 'text-sky-300 hover:bg-slate-800'
            : isSunset
              ? 'text-amber-700 hover:bg-amber-100/70'
              : 'text-blue-700 hover:bg-blue-50'
        }`}
      >
        <LayoutGrid className="w-[18px] h-[18px]" strokeWidth={1.75} />
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                key="launcher-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() => setOpen(false)}
                className="fixed inset-0 z-50 bg-slate-950/35 backdrop-blur-[4px] flex items-end justify-center pointer-events-auto"
              >
            <motion.div
              key="launcher-sheet"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={SPRING}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.5 }}
              onDragEnd={(_, info) => {
                if (info.offset.y > 90 || info.velocity.y > 500) setOpen(false);
              }}
              onClick={(e) => e.stopPropagation()}
              className={`${glassSheet} w-full max-w-md rounded-t-[32px] px-5 pt-2.5 pb-7 mb-0`}
            >
              <div className="flex justify-center mb-3">
                <div className={`w-10 h-1 rounded-full ${isNight ? 'bg-slate-600' : 'bg-slate-300'}`} />
              </div>

              {/* Header: Live weather + Campus switcher + Close */}
              <div className="flex items-center justify-between gap-3 mb-4">
                <div className="min-w-0">
                  <div className={`text-[15px] font-extrabold tracking-tight ${textMain}`}>
                    AI & Tiện ích UTH
                  </div>
                  {weather ? (
                    <div className={`flex items-center gap-1 text-[11px] font-semibold ${textSub}`}>
                      <WeatherIcon
                        className={`w-3.5 h-3.5 ${weather.isRaining ? 'text-sky-400' : 'text-amber-400'}`}
                        strokeWidth={1.75}
                      />
                      <span>
                        {weather.tempC}°C · {weather.description}
                      </span>
                    </div>
                  ) : (
                    <div className={`text-[11px] font-semibold ${textSub}`}>Khuôn viên thông minh</div>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.88 }}
                    onClick={toggleLightDark}
                    aria-label={isNight ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
                    title={isNight ? 'Đổi sang giao diện Sáng' : 'Đổi sang giao diện Tối'}
                    className={`p-1.5 rounded-full transition cursor-pointer ${
                      isNight
                        ? 'bg-slate-800 text-amber-300 hover:bg-slate-700'
                        : 'bg-slate-200/80 text-slate-700 hover:bg-slate-300/80'
                    }`}
                  >
                    {isNight ? (
                      <Sun className="w-3.5 h-3.5" strokeWidth={1.75} />
                    ) : (
                      <Moon className="w-3.5 h-3.5" strokeWidth={1.75} />
                    )}
                  </motion.button>

                  <div className={`relative flex p-0.5 rounded-full ${isNight ? 'bg-slate-800/90' : 'bg-slate-200/70'}`}>
                    {(['cs1', 'cs3'] as const).map((c) => {
                      const active = campus === c;
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setCampus(c)}
                          className={`relative px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                            active ? (isNight ? 'text-slate-950' : 'text-slate-900') : textSub
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="launcherCampusPill"
                              transition={SPRING}
                              className={`absolute inset-0 rounded-full shadow-sm ${isNight ? 'bg-sky-400' : 'bg-white'}`}
                            />
                          )}
                          <span className="relative z-10">{c === 'cs1' ? 'CS 1' : 'CS 3'}</span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Đóng"
                    className={`p-1.5 rounded-full cursor-pointer ${
                      isNight ? 'bg-slate-800 text-slate-300' : 'bg-slate-200/70 text-slate-500'
                    }`}
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={2} />
                  </button>
                </div>
              </div>

              {/* Clean 2x4 iOS Liquid Glass App Grid */}
              <div className="grid grid-cols-4 gap-x-2 gap-y-4">
                {items.map((it, i) => (
                  <motion.button
                    key={it.id}
                    type="button"
                    onClick={it.run}
                    initial={{ opacity: 0, y: 14, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ ...SPRING, delay: 0.03 + i * 0.025 }}
                    whileTap={{ scale: 0.88 }}
                    className="flex flex-col items-center gap-1.5 cursor-pointer"
                  >
                    <span
                      className={`relative w-[54px] h-[54px] rounded-[18px] bg-gradient-to-br ${it.tint} text-white flex items-center justify-center shadow-[0_6px_16px_rgba(15,23,42,0.22)]`}
                    >
                      <it.Icon className="w-6 h-6" strokeWidth={1.6} />
                      {it.badge && (
                        <span className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full bg-slate-950/90 text-sky-300 text-[8.5px] font-black border border-white/25 leading-none">
                          {it.badge}
                        </span>
                      )}
                    </span>
                    <span
                      className={`text-[10.5px] font-semibold leading-tight text-center ${
                        isNight ? 'text-slate-200' : 'text-slate-700'
                      }`}
                    >
                      {it.label}
                    </span>
                  </motion.button>
                ))}
              </div>

              {/* Subtle Footer Strip: Student Issue Report */}
              <div
                className={`mt-4 pt-3 border-t ${
                  isNight ? 'border-slate-700/70' : 'border-slate-200/80'
                }`}
              >
                <button
                  type="button"
                  onClick={go(onOpenFeedback)}
                  className={`w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-2xl text-[11px] font-bold transition cursor-pointer ${
                    isNight
                      ? 'bg-slate-800/80 text-rose-300 hover:bg-slate-800'
                      : 'bg-rose-50 text-rose-600 hover:bg-rose-100/80'
                  }`}
                >
                  <Flag className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Báo lỗi bản đồ</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
