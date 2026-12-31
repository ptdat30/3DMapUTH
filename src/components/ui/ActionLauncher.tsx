'use client';

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity,
  ArrowLeft,
  BookOpen,
  Camera,
  ChevronRight,
  Cloud,
  CloudLightning,
  CloudRain,
  Compass,
  FileCheck2,
  Flag,
  GraduationCap,
  LayoutGrid,
  Map as MapIcon,
  Moon,
  Navigation,
  Newspaper,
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
  onStartAiTour: () => void;
  onOpen2DTowerK: () => void;
  onOpenFeedback: () => void;
  onOpenLiveNews: () => void;
  onOpenCanteenMenu: () => void;
  onOpenGpaPlanner: () => void;
}

interface LauncherItem {
  id: string;
  label: string;
  badge?: string;
  Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  tint: string;
  run: () => void;
}

const SHEET_TRANSITION = { duration: 0.22, ease: [0.22, 1, 0.36, 1] } as const;

export function ActionLauncher({
  isOpen,
  onOpenChange,
  onAskAiPrompt,
  onOpenScheduleScanner,
  onOpenWhereAmI,
  onStartAiTour,
  onOpen2DTowerK,
  onOpenFeedback,
  onOpenLiveNews,
  onOpenCanteenMenu,
  onOpenGpaPlanner,
}: ActionLauncherProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [showLibraryPicker, setShowLibraryPicker] = useState(false);
  const open = isOpen !== undefined ? isOpen : internalOpen;
  const setOpen = (next: boolean) => {
    if (!next) setShowLibraryPicker(false);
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
      id: 'news',
      label: 'Tin mới UTH',
      badge: 'LIVE',
      Icon: Newspaper,
      tint: 'from-amber-500 to-rose-500',
      run: go(onOpenLiveNews),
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
      id: 'gpa',
      label: 'Tính GPA',
      badge: 'AI',
      Icon: GraduationCap,
      tint: 'from-emerald-500 to-teal-600',
      run: go(onOpenGpaPlanner),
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
            run: go(onOpenCanteenMenu),
          },
          {
            id: 'library',
            label: 'Thư viện',
            Icon: BookOpen,
            tint: 'from-emerald-400 to-teal-600',
            run: () => setShowLibraryPicker(true),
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
                transition={{ duration: 0.16, ease: 'easeOut' }}
                onClick={() => setOpen(false)}
                className="fixed inset-0 z-50 bg-slate-950/45 sm:backdrop-blur-[4px] flex items-end justify-center pointer-events-auto"
              >
            <motion.div
              key="launcher-sheet"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={SHEET_TRANSITION}
              onClick={(e) => e.stopPropagation()}
              style={{ willChange: 'transform' }}
              className={`${glassSheet} w-full max-w-md rounded-t-[30px] px-5 pt-2.5 pb-7 mb-0`}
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
                  <button
                    type="button"
                    onClick={toggleLightDark}
                    aria-label={isNight ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
                    title={isNight ? 'Đổi sang giao diện Sáng' : 'Đổi sang giao diện Tối'}
                    className={`p-1.5 rounded-full transition active:scale-90 cursor-pointer ${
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
                  </button>

                  <div className={`flex p-0.5 rounded-full ${isNight ? 'bg-slate-800/90' : 'bg-slate-200/70'}`}>
                    {(['cs1', 'cs3'] as const).map((c) => {
                      const active = campus === c;
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => {
                            setShowLibraryPicker(false);
                            setCampus(c);
                          }}
                          className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                            active
                              ? isNight
                                ? 'bg-sky-400 text-slate-950 shadow-xs'
                                : 'bg-white text-slate-900 shadow-xs'
                              : textSub
                          }`}
                        >
                          {c === 'cs1' ? 'CS 1' : 'CS 3'}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Đóng"
                    className={`p-1.5 rounded-full active:scale-90 transition cursor-pointer ${
                      isNight ? 'bg-slate-800 text-slate-300' : 'bg-slate-200/70 text-slate-500'
                    }`}
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={2} />
                  </button>
                </div>
              </div>

              {showLibraryPicker ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setShowLibraryPicker(false)}
                      className={`inline-flex items-center gap-1.5 text-[12px] font-bold transition cursor-pointer ${
                        isNight
                          ? 'text-sky-300 hover:text-sky-200'
                          : 'text-blue-600 hover:text-blue-700'
                      }`}
                    >
                      <ArrowLeft className="w-3.5 h-3.5" strokeWidth={2} />
                      <span>Quay lại</span>
                    </button>
                    <span className={`text-[11px] font-bold ${textSub}`}>
                      Chọn khu thư viện CS 1
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={nav('toa_b', 'B.301A', 'Cổng 1')}
                    className={`w-full flex items-center gap-3 p-3 rounded-2xl border text-left transition active:scale-[0.98] cursor-pointer ${
                      isNight
                        ? 'bg-slate-800/80 border-slate-700 hover:border-emerald-400/60'
                        : 'bg-white/85 border-slate-200/80 hover:border-emerald-400 hover:bg-white'
                    }`}
                  >
                    <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                      <BookOpen className="w-5 h-5" strokeWidth={1.75} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className={`text-[13px] font-extrabold truncate ${textMain}`}>
                        Thư viện Tòa B • B.301A
                      </div>
                      <div className={`text-[11px] font-medium truncate ${textSub}`}>
                        Tầng 3 • Trung tâm Thông tin – Thư viện
                      </div>
                    </div>
                    <span
                      className={`shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10.5px] font-bold ${
                        isNight
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      <Navigation className="w-3 h-3" strokeWidth={2} />
                      <ChevronRight className="w-3 h-3" strokeWidth={2} />
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={nav('toa_d', 'THƯ VIỆN', 'Cổng 1')}
                    className={`w-full flex items-center gap-3 p-3 rounded-2xl border text-left transition active:scale-[0.98] cursor-pointer ${
                      isNight
                        ? 'bg-slate-800/80 border-slate-700 hover:border-teal-400/60'
                        : 'bg-white/85 border-slate-200/80 hover:border-teal-400 hover:bg-white'
                    }`}
                  >
                    <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-cyan-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                      <BookOpen className="w-5 h-5" strokeWidth={1.75} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className={`text-[13px] font-extrabold truncate ${textMain}`}>
                        Thư viện Tòa D • Tầng 4
                      </div>
                      <div className={`text-[11px] font-medium truncate ${textSub}`}>
                        Trung tâm Thư viện • Có thang máy lên thẳng
                      </div>
                    </div>
                    <span
                      className={`shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10.5px] font-bold ${
                        isNight
                          ? 'bg-teal-500/20 text-teal-300'
                          : 'bg-teal-50 text-teal-700'
                      }`}
                    >
                      <Navigation className="w-3 h-3" strokeWidth={2} />
                      <ChevronRight className="w-3 h-3" strokeWidth={2} />
                    </span>
                  </button>
                </div>
              ) : (
                /* Clean Symmetrical iOS App Grid (3x3 on CS1, 4x2 on CS3 — zero orphan icons) */
                <div className={`grid ${items.length === 9 ? 'grid-cols-3' : 'grid-cols-4'} gap-x-2 gap-y-4`}>
                  {items.map((it) => (
                    <button
                      key={it.id}
                      type="button"
                      onClick={it.run}
                      className="flex flex-col items-center gap-1.5 cursor-pointer transition-transform active:scale-90"
                    >
                      <span
                        className={`relative w-[54px] h-[54px] rounded-[18px] bg-gradient-to-br ${it.tint} text-white flex items-center justify-center shadow-md`}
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
                    </button>
                  ))}
                </div>
              )}

              {/* Subtle Footer Strip: Student Issue Report */}
              <div
                className={`mt-4 pt-3 border-t ${
                  isNight ? 'border-slate-700/70' : 'border-slate-200/80'
                }`}
              >
                <button
                  type="button"
                  onClick={go(onOpenFeedback)}
                  className={`w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-2xl text-[11px] font-bold transition active:scale-95 cursor-pointer ${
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
