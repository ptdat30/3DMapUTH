'use client';

import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Layers, Map, Sparkles, Users, Utensils, Wifi, X } from 'lucide-react';
import { CS1_BUILDINGS_LAYOUT } from '@/data/cs1Layout';
import { useTwinStore } from '@/store/useTwinStore';
import { getIosGlassClass, useEnvironmentStore } from '@/store/useEnvironmentStore';

export interface BuildingProfileSheetProps {
  buildingCode: string | null;
  onClose: () => void;
  onOpen2DMap: (buildingCode: 'toa_a' | 'toa_b' | 'toa_c' | 'toa_d' | 'toa_e' | 'toa_f') => void;
  onAskAiAboutBuilding: (prompt: string) => void;
  onOpenCanteenMenu?: () => void;
}

const BUILDING_HIGHLIGHTS: Record<string, string[]> = {
  toa_a: ['Phòng Đào tạo', 'Phòng CTSV', 'Kế hoạch – Tài chính', 'Hội trường'],
  toa_b: ['Thư viện B.301A', 'Khoa CNTT', 'Phòng Lab Máy tính', 'Giảng đường B'],
  toa_c: ['Giảng đường C1–C5', 'Phòng máy thực hành', 'Sảnh thông gió'],
  toa_d: ['Thư viện Tầng 4', 'Thang máy lên thẳng', 'Khu tự học máy lạnh'],
  toa_e: ['Phòng Gym E.001', 'Tư vấn Tuyển sinh E.002', 'Viện Quốc tế'],
  toa_f: ['Căn tin & Nhà ăn', 'Phòng học chuyên ngành', 'Lối vào Cổng 2'],
};

const VALID_2D_CODES = new Set(['toa_a', 'toa_b', 'toa_c', 'toa_d', 'toa_e', 'toa_f']);

export function BuildingProfileSheet({
  buildingCode,
  onClose,
  onOpen2DMap,
  onAskAiAboutBuilding,
  onOpenCanteenMenu,
}: BuildingProfileSheetProps) {
  const simulationData = useTwinStore((state) => state.simulationData);
  const timeOfDay = useEnvironmentStore((state) => state.resolvedTimeOfDay);
  const isNight = timeOfDay === 'night';
  const isSunset = timeOfDay === 'sunset';
  const glassSheet = getIosGlassClass(timeOfDay, 'sheet');

  const building = useMemo(
    () => (buildingCode ? CS1_BUILDINGS_LAYOUT.find((b) => b.code === buildingCode) ?? null : null),
    [buildingCode]
  );

  // Pull live crowd estimate from existing WiFi Digital Twin building telemetry
  const crowdMetrics = useMemo(() => {
    if (!buildingCode) return null;
    const letter = buildingCode.replace(/^toa_/i, '').toUpperCase();
    const twinBld = simulationData.buildings.find(
      (b) => b.code.toUpperCase() === letter || b.id.toUpperCase().endsWith(`-${letter}`)
    );
    if (!twinBld) return null;
    const load = Math.round(twinBld.metrics.apLoadPercent);
    const label = load < 45 ? 'Đang thoáng' : load < 72 ? 'Mức vừa' : 'Đang đông';
    const tone =
      load < 45
        ? 'text-emerald-500 bg-emerald-500/15 border-emerald-500/30'
        : load < 72
          ? 'text-amber-500 bg-amber-500/15 border-amber-500/30'
          : 'text-rose-500 bg-rose-500/15 border-rose-500/30';
    return { load, clients: twinBld.metrics.clientCount, label, tone };
  }, [buildingCode, simulationData.buildings]);

  const canOpen2D = Boolean(building && VALID_2D_CODES.has(building.code));
  const letter = building ? building.code.replace(/^toa_/i, '').toUpperCase() : '';
  const tags = building ? BUILDING_HIGHLIGHTS[building.code] ?? [] : [];

  return (
    <AnimatePresence>
      {building && (
        <motion.div
          key={`building-sheet-${building.code}`}
          initial={{ y: 40, opacity: 0, scale: 0.96 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 32, opacity: 0, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 400, damping: 32 }}
          className="fixed bottom-18 inset-x-3 z-25 flex justify-center pointer-events-none"
        >
          <div
            className={`pointer-events-auto w-full max-w-md rounded-[26px] p-3.5 ${glassSheet}`}
          >
            {/* Header row */}
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center text-base font-black shrink-0 shadow-md ${
                    isNight
                      ? 'bg-sky-400 text-slate-950'
                      : isSunset
                        ? 'bg-gradient-to-br from-amber-500 to-rose-500 text-white'
                        : 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white'
                  }`}
                >
                  {letter}
                </div>
                <div className="min-w-0">
                  <h3
                    className={`text-sm font-extrabold tracking-tight truncate ${
                      isNight ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    {building.name}
                  </h3>
                  <p
                    className={`text-[11px] font-medium truncate mt-0.5 ${
                      isNight ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {building.subTitle}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className={`p-1.5 rounded-full transition cursor-pointer shrink-0 ${
                  isNight
                    ? 'bg-slate-800/80 text-slate-300 hover:text-white'
                    : 'bg-slate-200/70 text-slate-500 hover:text-slate-900'
                }`}
                aria-label="Đóng thông tin tòa nhà"
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
            </div>

            {/* Live Meta Strip: Floors + Real-time WiFi Crowd Status */}
            <div className="mt-2.5 flex items-center flex-wrap gap-1.5">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${
                  isNight
                    ? 'bg-slate-800/80 text-slate-200 border-slate-700'
                    : 'bg-white/70 text-slate-700 border-slate-200/80'
                }`}
              >
                <Layers className="w-3 h-3" strokeWidth={1.5} />
                <span>{building.floors} tầng</span>
              </span>

              {crowdMetrics && (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${crowdMetrics.tone}`}
                  title="Ước tính mật độ trực tiếp từ WiFi Digital Twin"
                >
                  <Wifi className="w-3 h-3" strokeWidth={1.5} />
                  <span>
                    {crowdMetrics.label} ({crowdMetrics.load}%)
                  </span>
                </span>
              )}

              {crowdMetrics && (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold border ${
                    isNight
                      ? 'bg-slate-800/70 text-slate-300 border-slate-700/80'
                      : 'bg-white/60 text-slate-600 border-slate-200/70'
                  }`}
                >
                  <Users className="w-3 h-3" strokeWidth={1.5} />
                  <span>~{crowdMetrics.clients} thiết bị</span>
                </span>
              )}
            </div>

            {/* Facility Highlights */}
            {tags.length > 0 && (
              <div className="mt-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className={`shrink-0 px-2 py-0.5 rounded-lg text-[10.5px] font-semibold ${
                      isNight
                        ? 'bg-slate-800/75 text-slate-300'
                        : isSunset
                          ? 'bg-amber-100/70 text-amber-900'
                          : 'bg-slate-100/90 text-slate-700'
                    }`}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {/* Primary Actions */}
            <div className="mt-3 grid grid-cols-2 gap-2">
              {canOpen2D && (
                <button
                  type="button"
                  onClick={() =>
                    onOpen2DMap(
                      building.code as 'toa_a' | 'toa_b' | 'toa_c' | 'toa_d' | 'toa_e' | 'toa_f'
                    )
                  }
                  className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl text-xs font-extrabold transition active:scale-[0.98] cursor-pointer shadow-sm ${
                    isNight
                      ? 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                      : isSunset
                        ? 'bg-gradient-to-r from-amber-500 to-rose-500 hover:opacity-95 text-white'
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                  }`}
                >
                  <Map className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Mở bản đồ 2D</span>
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  onAskAiAboutBuilding(
                    `Giới thiệu nhanh các phòng chức năng, tiện ích và cách đi vào ${building.name} giúp mình nhé!`
                  )
                }
                className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-2xl text-xs font-bold border transition active:scale-[0.98] cursor-pointer ${
                  isNight
                    ? 'bg-slate-800/80 hover:bg-slate-800 text-sky-300 border-slate-700'
                    : isSunset
                      ? 'bg-white/75 hover:bg-white text-amber-800 border-amber-200'
                      : 'bg-white/80 hover:bg-white text-blue-700 border-slate-200/80'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Hỏi AI tòa này</span>
              </button>
            </div>

            {building.code === 'toa_f' && onOpenCanteenMenu && (
              <button
                type="button"
                onClick={onOpenCanteenMenu}
                className="mt-2 w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-2xl text-xs font-extrabold bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white shadow-sm transition active:scale-[0.98] cursor-pointer"
              >
                <Utensils className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Xem Thực đơn &amp; Giá tiền Căn tin UTH</span>
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
