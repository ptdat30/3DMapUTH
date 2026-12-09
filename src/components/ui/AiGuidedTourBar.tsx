'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Map,
  Pause,
  Play,
  Sparkles,
  X,
} from 'lucide-react';
import { useNavigationStore } from '@/store/useNavigationStore';
import { getIosGlassClass, useEnvironmentStore } from '@/store/useEnvironmentStore';
import { runTourSwarm, useAiSwarmStore } from '@/store/useAiSwarmStore';

export interface AiGuidedTourBarProps {
  isActive: boolean;
  onClose: () => void;
  onOpen2DMap: (buildingCode: 'toa_a' | 'toa_b' | 'toa_c' | 'toa_d' | 'toa_e' | 'toa_f') => void;
}

interface TourStop {
  buildingCode: 'toa_a' | 'toa_b' | 'toa_c' | 'toa_d' | 'toa_e' | 'toa_f';
  title: string;
  narration: string;
}

const CS1_TOUR_STOPS: TourStop[] = [
  {
    buildingCode: 'toa_a',
    title: 'Tòa A • Khu Hiệu Bộ & Hành Chính',
    narration:
      'Chào mừng bạn đến Cơ sở 1 UTH! Tòa A mái vòm vàng là trung tâm Hiệu bộ, nơi đặt Phòng Đào tạo, Phòng Công tác Sinh viên và Phòng Kế hoạch Tài chính.',
  },
  {
    buildingCode: 'toa_b',
    title: 'Tòa B • Khoa CNTT & Hệ thống Phòng Lab',
    narration:
      'Bên trái sân trường là Tòa B mái xanh hình chữ L — ngôi nhà của Khoa Công nghệ Thông tin với 3 cánh giảng đường và dàn phòng máy thực hành hiện đại.',
  },
  {
    buildingCode: 'toa_c',
    title: 'Tòa C • Khu Giảng Đường Tổng Hợp',
    narration:
      'Đối diện sang phía Đông là Tòa C với kiến trúc cửa vòm cao thoáng mát, tập trung các giảng đường đa ngành từ tầng 1 đến tầng 5.',
  },
  {
    buildingCode: 'toa_d',
    title: 'Tòa D • Thư Viện Trung Tâm Tầng 4',
    narration:
      'Nằm sâu ở trục trung tâm là Tòa D có thang máy đi thẳng lên Thư viện máy lạnh ở tầng 4 — không gian tự học yên tĩnh nhất khuôn viên.',
  },
  {
    buildingCode: 'toa_e',
    title: 'Tòa E • Phòng Gym & Tư Vấn Tuyển Sinh',
    narration:
      'Dọc ranh giới phía Đông là Tòa E. Tầng trệt có Phòng Gym sinh viên E.001 và Trung tâm Tư vấn Tuyển sinh E.002 luôn sẵn sàng đón tiếp.',
  },
  {
    buildingCode: 'toa_f',
    title: 'Tòa F • Căn Tin & Khu Sinh Hoạt',
    narration:
      'Điểm dừng cuối là Tòa F ở góc Tây Bắc — nơi có Căn tin và nhà ăn sinh viên ở tầng trệt, cực tiện ghé nạp năng lượng giữa các ca học!',
  },
];

export function AiGuidedTourBar({ isActive, onClose, onOpen2DMap }: AiGuidedTourBarProps) {
  const setCampus = useNavigationStore((s) => s.setCampus);
  const setSelectedBuilding = useNavigationStore((s) => s.setSelectedBuilding);
  const resetNavigation = useNavigationStore((s) => s.resetNavigation);

  const timeOfDay = useEnvironmentStore((s) => s.resolvedTimeOfDay);
  const isNight = timeOfDay === 'night';
  const glassSheet = getIosGlassClass(timeOfDay, 'sheet');

  const [stepIdx, setStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  const currentStop = CS1_TOUR_STOPS[stepIdx] ?? CS1_TOUR_STOPS[0];

  // Focus 3D camera smoothly whenever tour stop changes while active
  useEffect(() => {
    if (!isActive) return;
    setCampus('cs1');
    setSelectedBuilding(currentStop.buildingCode);
    runTourSwarm(currentStop.buildingCode, currentStop.title);
  }, [isActive, currentStop, setCampus, setSelectedBuilding]);

  // Auto-advance flycam every 7.5 seconds when playing
  useEffect(() => {
    if (!isActive || !isPlaying) return;
    const timer = window.setInterval(() => {
      setStepIdx((prev) => (prev + 1) % CS1_TOUR_STOPS.length);
    }, 7500);
    return () => window.clearInterval(timer);
  }, [isActive, isPlaying]);

  const handleClose = () => {
    useAiSwarmStore.getState().hideAllCursors();
    setStepIdx(0);
    setIsPlaying(true);
    resetNavigation();
    onClose();
  };

  return (
    <AnimatePresence>
      {isActive && (
        <motion.div
          key="ai-guided-tour-bar"
          initial={{ y: 40, opacity: 0, scale: 0.96 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 32, opacity: 0, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 400, damping: 32 }}
          className="fixed bottom-4 inset-x-3 z-35 flex justify-center pointer-events-none"
        >
          <div className={`${glassSheet} pointer-events-auto w-full max-w-md rounded-[28px] p-4 space-y-2.5`}>
            {/* Top Header */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-[10px] font-black shrink-0">
                  <Sparkles className="w-3 h-3" strokeWidth={1.75} />
                  <span>
                    AI TOUR {stepIdx + 1}/{CS1_TOUR_STOPS.length}
                  </span>
                </span>
                <span
                  className={`text-xs font-extrabold truncate ${
                    isNight ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {currentStop.title}
                </span>
              </div>

              <button
                type="button"
                onClick={handleClose}
                className={`p-1.5 rounded-full cursor-pointer shrink-0 ${
                  isNight ? 'bg-slate-800 text-slate-300' : 'bg-slate-200/70 text-slate-600'
                }`}
                aria-label="Kết thúc AI Tour"
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
            </div>

            {/* Narration Copy */}
            <p
              className={`text-xs leading-relaxed font-medium ${
                isNight ? 'text-slate-200' : 'text-slate-700'
              }`}
            >
              {currentStop.narration}
            </p>

            {/* Controls + Progress Dots */}
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <div className="flex items-center gap-1">
                {CS1_TOUR_STOPS.map((s, idx) => (
                  <button
                    key={s.buildingCode}
                    type="button"
                    onClick={() => setStepIdx(idx)}
                    aria-label={`Đi tới trạm ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === stepIdx
                        ? isNight
                          ? 'w-6 bg-sky-400'
                          : 'w-6 bg-blue-600'
                        : isNight
                          ? 'w-1.5 bg-slate-700'
                          : 'w-1.5 bg-slate-300'
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setStepIdx((prev) => (prev - 1 + CS1_TOUR_STOPS.length) % CS1_TOUR_STOPS.length)
                  }
                  className={`p-1.5 rounded-xl cursor-pointer ${
                    isNight ? 'bg-slate-800 text-slate-200' : 'bg-white/75 text-slate-700'
                  }`}
                  aria-label="Trạm trước"
                >
                  <ChevronLeft className="w-4 h-4" strokeWidth={1.75} />
                </button>

                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  className={`p-1.5 rounded-xl cursor-pointer ${
                    isNight ? 'bg-sky-400 text-slate-950' : 'bg-blue-600 text-white'
                  }`}
                  aria-label={isPlaying ? 'Tạm dừng' : 'Tiếp tục'}
                >
                  {isPlaying ? (
                    <Pause className="w-4 h-4" strokeWidth={1.75} />
                  ) : (
                    <Play className="w-4 h-4" strokeWidth={1.75} />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setStepIdx((prev) => (prev + 1) % CS1_TOUR_STOPS.length)}
                  className={`p-1.5 rounded-xl cursor-pointer ${
                    isNight ? 'bg-slate-800 text-slate-200' : 'bg-white/75 text-slate-700'
                  }`}
                  aria-label="Trạm tiếp theo"
                >
                  <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    onOpen2DMap(currentStop.buildingCode);
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer ${
                    isNight
                      ? 'bg-slate-800 text-sky-300 hover:bg-slate-700'
                      : 'bg-white/80 text-blue-700 hover:bg-white'
                  }`}
                >
                  <Map className="w-3.5 h-3.5" strokeWidth={1.6} />
                  <span>2D</span>
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
