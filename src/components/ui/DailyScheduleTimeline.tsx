'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Footprints,
  MapPin,
  Navigation,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import { useNavigationStore } from '@/store/useNavigationStore';
import { getIosGlassClass, useEnvironmentStore } from '@/store/useEnvironmentStore';
import { DailyScheduleItem } from '@/types/navigation';

export interface DailyScheduleTimelineProps {
  onRescan: () => void;
  onAskAiPlan?: (prompt: string) => void;
}

interface ParsedSlotStatus {
  state: 'upcoming' | 'ongoing' | 'done' | 'unknown';
  minutesUntilStart: number | null;
  minutesRemaining: number | null;
  badgeText: string;
}

function parseMinutesFromTimeSlot(timeSlot: string): { start: number | null; end: number | null } {
  const matches = Array.from(timeSlot.matchAll(/(\d{1,2})\s*[:hH]\s*(\d{2})/g));
  if (matches.length === 0) return { start: null, end: null };
  const toMin = (m: RegExpMatchArray) =>
    Number.parseInt(m[1], 10) * 60 + Number.parseInt(m[2], 10);
  const start = toMin(matches[0]);
  const end = matches.length > 1 ? toMin(matches[1]) : start + 150;
  return { start, end };
}

function evaluateSlotStatus(timeSlot: string, nowMinutes: number): ParsedSlotStatus {
  const { start, end } = parseMinutesFromTimeSlot(timeSlot);
  if (start === null || end === null) {
    return { state: 'unknown', minutesUntilStart: null, minutesRemaining: null, badgeText: timeSlot };
  }
  if (nowMinutes < start) {
    const diff = start - nowMinutes;
    const h = Math.floor(diff / 60);
    const m = diff % 60;
    const label = h > 0 ? `Còn ${h}g${m > 0 ? `${m}p` : ''}` : `Còn ${diff} phút`;
    return { state: 'upcoming', minutesUntilStart: diff, minutesRemaining: null, badgeText: label };
  }
  if (nowMinutes >= start && nowMinutes <= end) {
    const rem = end - nowMinutes;
    return {
      state: 'ongoing',
      minutesUntilStart: 0,
      minutesRemaining: rem,
      badgeText: `Đang học • còn ${rem}p`,
    };
  }
  return { state: 'done', minutesUntilStart: null, minutesRemaining: 0, badgeText: 'Đã kết thúc' };
}

function estimateWalkMinutes(buildingCode?: string | null): number {
  switch (buildingCode) {
    case 'toa_a':
      return 1;
    case 'toa_b':
    case 'toa_e':
      return 2;
    case 'toa_c':
    case 'toa_f':
      return 3;
    case 'toa_d':
      return 4;
    default:
      return 3;
  }
}

export function DailyScheduleTimeline({ onRescan, onAskAiPlan }: DailyScheduleTimelineProps) {
  const dailyScheduleItems = useNavigationStore((state) => state.dailyScheduleItems);
  const clearDailySchedule = useNavigationStore((state) => state.clearDailySchedule);
  const requestAiNavigationFlow = useNavigationStore((state) => state.requestAiNavigationFlow);
  const targetRoom = useNavigationStore((state) => state.targetRoom);
  const timeOfDay = useEnvironmentStore((state) => state.resolvedTimeOfDay);

  const [isExpanded, setIsExpanded] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const suppressClickRef = useRef(false);
  const [nowMinutes, setNowMinutes] = useState<number>(() => {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  });

  const updateScrollState = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(maxScroll - el.scrollLeft > 2);
  }, []);

  useEffect(() => {
    if (!isExpanded) return;
    const el = scrollContainerRef.current;
    if (!el) return;

    const rafId = window.requestAnimationFrame(updateScrollState);
    const onWheel = (e: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth) return;
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (delta === 0) return;
      e.preventDefault();
      e.stopPropagation();
      el.scrollLeft += delta;
      updateScrollState();
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', updateScrollState);

    return () => {
      window.cancelAnimationFrame(rafId);
      el.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', updateScrollState);
    };
  }, [isExpanded, dailyScheduleItems.length, updateScrollState]);

  const handleMouseDownScroll = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;
      const el = scrollContainerRef.current;
      if (!el || el.scrollWidth <= el.clientWidth) return;

      const startX = e.clientX;
      const startScrollLeft = el.scrollLeft;
      let dragged = false;
      suppressClickRef.current = false;

      const onMouseMove = (moveEvent: MouseEvent) => {
        const dx = moveEvent.clientX - startX;
        if (!dragged && Math.abs(dx) > 5) {
          dragged = true;
          suppressClickRef.current = true;
          setIsDragging(true);
        }
        if (dragged) {
          moveEvent.preventDefault();
          el.scrollLeft = startScrollLeft - dx;
          updateScrollState();
        }
      };

      const onMouseUp = () => {
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('mouseup', onMouseUp);
        if (dragged) {
          setIsDragging(false);
          window.setTimeout(() => {
            suppressClickRef.current = false;
          }, 0);
        }
      };

      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
    },
    [updateScrollState]
  );

  const handleStepScroll = useCallback((direction: 'left' | 'right') => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction === 'left' ? -220 : 220,
      behavior: 'smooth',
    });
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const d = new Date();
      setNowMinutes(d.getHours() * 60 + d.getMinutes());
    }, 30000);
    return () => window.clearInterval(timer);
  }, []);

  const isNight = timeOfDay === 'night';
  const isSunset = timeOfDay === 'sunset';
  const glassPill = getIosGlassClass(timeOfDay, 'pill');
  const glassSheet = getIosGlassClass(timeOfDay, 'sheet');

  const annotatedItems = useMemo(
    () =>
      dailyScheduleItems.map((item) => ({
        item,
        status: evaluateSlotStatus(item.timeSlot, nowMinutes),
        walkMin: estimateWalkMinutes(item.matchedBuilding),
      })),
    [dailyScheduleItems, nowMinutes]
  );

  // Pick the most urgent / active item for the Dynamic Island pill
  const focusEntry = useMemo(() => {
    const ongoing = annotatedItems.find((e) => e.status.state === 'ongoing');
    if (ongoing) return ongoing;
    const upcoming = annotatedItems
      .filter((e) => e.status.state === 'upcoming')
      .sort((a, b) => (a.status.minutesUntilStart ?? 999) - (b.status.minutesUntilStart ?? 999))[0];
    return upcoming ?? annotatedItems[0] ?? null;
  }, [annotatedItems]);

  const handleSelectClass = (item: DailyScheduleItem) => {
    if (!item.matchedCampus || !item.matchedBuilding || !item.matchedRoomCode) return;
    requestAiNavigationFlow({
      campus: item.matchedCampus,
      buildingCode: item.matchedBuilding,
      roomCode: item.matchedRoomCode,
    });
    setIsExpanded(false);
  };

  if (dailyScheduleItems.length === 0 || !focusEntry) return null;

  const isUrgent =
    focusEntry.status.state === 'upcoming' &&
    focusEntry.status.minutesUntilStart !== null &&
    focusEntry.status.minutesUntilStart <= 20;

  return (
    <AnimatePresence>
      <motion.div
        key="dynamic-island-schedule"
        initial={{ y: -14, opacity: 0, scale: 0.96 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: -14, opacity: 0, scale: 0.96 }}
        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
        className="w-full max-w-md sm:max-w-lg mx-auto pointer-events-auto"
      >
        {/* Compact iPhone Dynamic Island Countdown Pill */}
        <div
          className={`${glassPill} rounded-[22px] px-2.5 py-1.5 transition-all duration-200`}
        >
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setIsExpanded((prev) => !prev)}
              className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
            >
              <span
                className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                  isUrgent
                    ? 'bg-rose-500 text-white animate-pulse'
                    : focusEntry.status.state === 'ongoing'
                      ? 'bg-emerald-500 text-white'
                      : isNight
                        ? 'bg-sky-400 text-slate-950'
                        : isSunset
                          ? 'bg-amber-500 text-white'
                          : 'bg-blue-600 text-white'
                }`}
              >
                <Clock className="w-3.5 h-3.5" strokeWidth={1.75} />
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`text-[11px] font-extrabold truncate ${
                      isNight ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    {focusEntry.item.matchedRoomCode ?? focusEntry.item.rawRoomCode} •{' '}
                    {focusEntry.item.subject}
                  </span>
                </div>
                <div
                  className={`flex items-center gap-2 text-[10px] font-semibold ${
                    isUrgent
                      ? 'text-rose-500 font-bold'
                      : isNight
                        ? 'text-sky-300'
                        : isSunset
                          ? 'text-amber-700'
                          : 'text-blue-600'
                  }`}
                >
                  <span>{focusEntry.status.badgeText}</span>
                  <span className="opacity-50">•</span>
                  <span className="inline-flex items-center gap-0.5">
                    <Footprints className="w-2.5 h-2.5" strokeWidth={1.5} />~{focusEntry.walkMin}p đi bộ
                  </span>
                </div>
              </div>

              <ChevronDown
                className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                  isExpanded ? 'rotate-180' : ''
                } ${isNight ? 'text-slate-400' : 'text-slate-500'}`}
                strokeWidth={1.5}
              />
            </button>

            {focusEntry.item.matchedRoomCode && (
              <button
                type="button"
                onClick={() => handleSelectClass(focusEntry.item)}
                className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-extrabold transition cursor-pointer active:scale-95 ${
                  isNight
                    ? 'bg-sky-400 text-slate-950 hover:bg-sky-300'
                    : isSunset
                      ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-white'
                      : 'bg-blue-600 hover:bg-blue-700 text-white'
                }`}
              >
                <Navigation className="w-3 h-3" strokeWidth={1.75} />
                <span>Đi ngay</span>
              </button>
            )}
          </div>

          {/* Expanded Daily Schedule Drawer inside Dynamic Island */}
          <AnimatePresence>
            {isExpanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.22 }}
                className="overflow-hidden"
              >
                <div
                  className={`mt-2 pt-2 border-t ${
                    isNight ? 'border-slate-700/70' : 'border-slate-200/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2 px-0.5">
                    <div
                      className={`flex items-center gap-1.5 text-[11px] font-bold ${
                        isNight ? 'text-slate-300' : 'text-slate-600'
                      }`}
                    >
                      <CalendarDays className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>Lịch hôm nay ({dailyScheduleItems.length} tiết)</span>
                    </div>

                    <div className="flex items-center gap-1">
                      {onAskAiPlan && (
                        <button
                          type="button"
                          onClick={() => {
                            const summary = dailyScheduleItems
                              .map((it) => `${it.subject} (${it.timeSlot}, phòng ${it.matchedRoomCode ?? it.rawRoomCode})`)
                              .join('; ');
                            onAskAiPlan(
                              `Dựa trên lịch học hôm nay (${summary}), thời tiết và độ đông hiện tại, gợi ý giúp mình chỗ tự học/ăn trưa vào giờ trống và thời điểm nên đi bộ sang lớp tiếp theo nhé!`
                            );
                            setIsExpanded(false);
                          }}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10.5px] font-bold transition cursor-pointer ${
                            isNight
                              ? 'bg-sky-400/20 text-sky-300 hover:bg-sky-400/30'
                              : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                          }`}
                        >
                          <Sparkles className="w-3 h-3" strokeWidth={1.5} />
                          <span>AI Gợi ý lịch</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={onRescan}
                        className={`p-1 rounded-lg transition cursor-pointer ${
                          isNight
                            ? 'text-slate-400 hover:text-sky-300 hover:bg-slate-800'
                            : 'text-slate-400 hover:text-blue-600 hover:bg-blue-50'
                        }`}
                        title="Quét lại ảnh TKB"
                      >
                        <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </button>
                      <button
                        type="button"
                        onClick={clearDailySchedule}
                        className={`p-1 rounded-lg transition cursor-pointer ${
                          isNight
                            ? 'text-slate-400 hover:text-rose-400 hover:bg-slate-800'
                            : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
                        }`}
                        title="Ẩn Timeline TKB"
                      >
                        <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>

                  <div className="relative">
                    {canScrollLeft && (
                      <button
                        type="button"
                        onClick={() => handleStepScroll('left')}
                        aria-label="Cuộn lịch sang trái"
                        className={`absolute left-0 top-1/2 -translate-y-1/2 z-10 w-6 h-6 rounded-full flex items-center justify-center shadow-md border transition cursor-pointer ${
                          isNight
                            ? 'bg-slate-900/90 text-slate-100 border-slate-700 hover:bg-slate-800'
                            : 'bg-white/95 text-slate-700 border-slate-200 hover:bg-white'
                        }`}
                      >
                        <ChevronLeft className="w-3.5 h-3.5" strokeWidth={2} />
                      </button>
                    )}

                    <div
                      ref={scrollContainerRef}
                      onScroll={updateScrollState}
                      onMouseDown={handleMouseDownScroll}
                      onClickCapture={(e) => {
                        if (suppressClickRef.current) {
                          e.preventDefault();
                          e.stopPropagation();
                          suppressClickRef.current = false;
                        }
                      }}
                      className={`flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar touch-pan-x overscroll-x-contain select-none ${
                        canScrollLeft || canScrollRight
                          ? isDragging
                            ? 'cursor-grabbing'
                            : 'cursor-grab'
                          : ''
                      }`}
                    >
                      {annotatedItems.map(({ item, status, walkMin }, idx) => {
                        const canNavigate = Boolean(
                          item.matchedCampus && item.matchedBuilding && item.matchedRoomCode
                        );
                        const isActive =
                          Boolean(item.matchedRoomCode) &&
                          targetRoom?.code.replace(/\./g, '').toUpperCase() ===
                            item.matchedRoomCode?.replace(/\./g, '').toUpperCase();

                        return (
                          <button
                            key={`${item.rawRoomCode}_${idx}`}
                            type="button"
                            disabled={!canNavigate}
                            onClick={() => handleSelectClass(item)}
                            className={`shrink-0 text-left px-3 py-2 rounded-2xl border transition flex items-center gap-2 ${
                              isActive
                                ? 'bg-blue-600 text-white border-blue-500 shadow-sm'
                                : canNavigate
                                  ? isNight
                                    ? `${glassSheet} text-slate-100 hover:border-sky-400/60 cursor-pointer`
                                    : 'bg-white/75 hover:bg-white text-slate-800 border-white/80 cursor-pointer'
                                  : 'bg-slate-200/50 text-slate-400 border-transparent cursor-not-allowed'
                            }`}
                          >
                            <div className="min-w-0 max-w-[155px]">
                              <div className="text-[11px] font-bold truncate">{item.subject}</div>
                              <div
                                className={`text-[10px] truncate ${
                                  isActive
                                    ? 'text-blue-100'
                                    : isNight
                                      ? 'text-slate-400'
                                      : 'text-slate-500'
                                }`}
                              >
                                {status.badgeText} • ~{walkMin}p
                              </div>
                            </div>

                            <span
                              className={`shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-lg text-[10px] font-extrabold ${
                                isActive
                                  ? 'bg-white/20 text-white'
                                  : canNavigate
                                    ? isNight
                                      ? 'bg-sky-400/20 text-sky-300'
                                      : 'bg-blue-100 text-blue-700'
                                    : 'bg-slate-200 text-slate-500'
                              }`}
                            >
                              {canNavigate ? (
                                <Navigation className="w-2.5 h-2.5" strokeWidth={1.5} />
                              ) : (
                                <MapPin className="w-2.5 h-2.5" strokeWidth={1.5} />
                              )}
                              <span>{item.matchedRoomCode ?? item.rawRoomCode}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {canScrollRight && (
                      <button
                        type="button"
                        onClick={() => handleStepScroll('right')}
                        aria-label="Cuộn lịch sang phải"
                        className={`absolute right-0 top-1/2 -translate-y-1/2 z-10 w-6 h-6 rounded-full flex items-center justify-center shadow-md border transition cursor-pointer ${
                          isNight
                            ? 'bg-slate-900/90 text-slate-100 border-slate-700 hover:bg-slate-800'
                            : 'bg-white/95 text-slate-700 border-slate-200 hover:bg-white'
                        }`}
                      >
                        <ChevronRight className="w-3.5 h-3.5" strokeWidth={2} />
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
