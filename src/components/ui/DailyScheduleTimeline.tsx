'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CalendarDays, MapPin, X, Navigation, RefreshCw } from 'lucide-react';
import { useNavigationStore } from '@/store/useNavigationStore';
import { DailyScheduleItem } from '@/types/navigation';

export interface DailyScheduleTimelineProps {
  onRescan: () => void;
}

export function DailyScheduleTimeline({ onRescan }: DailyScheduleTimelineProps) {
  const dailyScheduleItems = useNavigationStore((state) => state.dailyScheduleItems);
  const clearDailySchedule = useNavigationStore((state) => state.clearDailySchedule);
  const requestAiNavigationFlow = useNavigationStore((state) => state.requestAiNavigationFlow);
  const targetRoom = useNavigationStore((state) => state.targetRoom);

  const handleSelectClass = (item: DailyScheduleItem) => {
    if (!item.matchedCampus || !item.matchedBuilding || !item.matchedRoomCode) return;
    requestAiNavigationFlow({
      campus: item.matchedCampus,
      buildingCode: item.matchedBuilding,
      roomCode: item.matchedRoomCode,
    });
  };

  return (
    <AnimatePresence>
      {dailyScheduleItems.length > 0 && (
        <motion.div
          key="daily-schedule-timeline"
          initial={{ y: -16, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -16, opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="w-full max-w-2xl mx-auto pointer-events-auto"
        >
          <div className="bg-white/95 backdrop-blur-md rounded-2xl px-3 py-2 shadow-lg border border-indigo-100">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-indigo-700">
                <CalendarDays className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Lộ trình TKB hôm nay ({dailyScheduleItems.length} tiết)</span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onRescan}
                  className="p-1 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition cursor-pointer"
                  title="Quét lại ảnh TKB"
                >
                  <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={clearDailySchedule}
                  className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                  title="Ẩn Timeline TKB"
                >
                  <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar">
              {dailyScheduleItems.map((item, idx) => {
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
                    className={`shrink-0 text-left px-3 py-1.5 rounded-xl border transition flex items-center gap-2 ${
                      isActive
                        ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                        : canNavigate
                        ? 'bg-slate-50 hover:bg-blue-50 text-slate-800 border-slate-200/80 cursor-pointer'
                        : 'bg-slate-100/70 text-slate-400 border-slate-200/50 cursor-not-allowed'
                    }`}
                  >
                    <div className="min-w-0 max-w-[160px]">
                      <div className="text-[11px] font-bold truncate">{item.subject}</div>
                      <div
                        className={`text-[10px] truncate ${
                          isActive ? 'text-blue-100' : 'text-slate-500'
                        }`}
                      >
                        {item.timeSlot}
                      </div>
                    </div>

                    <span
                      className={`shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-extrabold ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : canNavigate
                          ? 'bg-blue-100 text-blue-700'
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
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
