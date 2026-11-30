'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useProgress } from '@react-three/drei';
import { Compass, Sparkles, MapPin } from 'lucide-react';

// ============================================================================
// Màn hình chờ khởi động Sa bàn 3DMapUTH (Cinematic 3D Preloader)
// Theo dõi tiến trình tải mô hình .glb thực tế từ Three.js (useProgress)
// kết hợp hiệu ứng chuyển cảnh mượt chuẩn iOS.
// ============================================================================

const IOS_EASE: [number, number, number, number] = [0.32, 0.72, 0, 1];

function getLoadingStageText(percent: number): string {
  if (percent < 30) return 'Đang khởi tạo không gian 3D khuôn viên UTH...';
  if (percent < 65) return 'Đang tải kiến trúc 3D các tòa nhà A – F...';
  if (percent < 95) return 'Đang đồng bộ bản đồ 2D, WebAR & Trợ lý AI...';
  return 'Sẵn sàng khám phá 3DMapUTH!';
}

export function CampusSplashLoader() {
  const { active, progress } = useProgress();
  const [minShowcaseDone, setMinShowcaseDone] = useState(false);
  const [forceDismiss, setForceDismiss] = useState(false);
  const [displayProgress, setDisplayProgress] = useState(12);

  // Đảm bảo hiệu ứng splash hiển thị mượt tối thiểu 1.25s và tự đóng an toàn sau 4.8s
  useEffect(() => {
    const minTimer = setTimeout(() => setMinShowcaseDone(true), 1250);
    const maxTimer = setTimeout(() => setForceDismiss(true), 4800);
    return () => {
      clearTimeout(minTimer);
      clearTimeout(maxTimer);
    };
  }, []);

  // Làm mượt tiến trình hiển thị (không giật lùi khi nhiều mesh cùng load)
  useEffect(() => {
    const target = active ? Math.max(15, Math.min(99, Math.round(progress))) : 100;
    const raf = requestAnimationFrame(() => {
      setDisplayProgress((prev) => (target > prev ? target : prev));
    });
    return () => cancelAnimationFrame(raf);
  }, [active, progress]);

  const isReady = (!active && minShowcaseDone) || forceDismiss;
  const shownPercent = isReady ? 100 : displayProgress;

  return (
    <AnimatePresence>
      {!isReady && (
        <motion.div
          key="campus-splash-loader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.05 }}
          transition={{ duration: 0.52, ease: IOS_EASE }}
          className="fixed inset-0 z-[100] w-full h-[100dvh] bg-[#060E20] text-white overflow-hidden flex flex-col items-center justify-center px-6 select-none"
        >
          {/* Animated 3D Architectural Blueprint Grid Backdrop */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(37,99,235,0.34)_0%,rgba(14,165,233,0.12)_35%,rgba(6,14,32,0.98)_75%)]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-25 pointer-events-none"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(56,189,248,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.28) 1px, transparent 1px)',
              backgroundSize: '44px 44px',
              transform: 'perspective(580px) rotateX(58deg) translateY(22%) scale(1.3)',
            }}
          />

          {/* Ambient Floating Glow Orbs */}
          <motion.div
            aria-hidden="true"
            animate={{ scale: [1, 1.18, 1], opacity: [0.35, 0.65, 0.35] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute w-72 h-72 rounded-full bg-sky-500/20 blur-3xl pointer-events-none"
          />

          {/* Center Hero Content */}
          <div className="relative z-10 flex flex-col items-center text-center max-w-sm w-full">
            {/* University Top Pill */}
            <motion.div
              initial={{ y: -12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.45, ease: IOS_EASE }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/8 border border-sky-400/30 backdrop-blur-md text-[10px] sm:text-[11px] font-bold tracking-wider uppercase text-sky-200 mb-6"
            >
              <MapPin className="w-3.5 h-3.5 text-sky-400" strokeWidth={1.5} />
              <span>Đại học Giao thông Vận tải TP.HCM</span>
            </motion.div>

            {/* Orbital Radar Rings + Floating UTH AI Mascot Badge */}
            <div className="relative w-32 h-32 flex items-center justify-center mb-6">
              {/* Outer Rotating Dashed Orbit */}
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-0 rounded-full border border-dashed border-sky-400/45"
              />
              {/* Pulsing Radar Wave */}
              <motion.div
                animate={{ scale: [0.85, 1.38], opacity: [0.65, 0] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut' }}
                className="absolute inset-3 rounded-full border-2 border-cyan-400/70"
              />
              {/* Floating Mascot Emblem */}
              <motion.div
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                className="relative w-24 h-24 rounded-full overflow-hidden ring-2 ring-sky-300/80 shadow-[0_0_35px_rgba(56,189,248,0.55)] bg-slate-900"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/uth-ai-mascot-badge.jpg"
                  alt="3DMapUTH"
                  className="w-full h-full object-cover"
                />
              </motion.div>
            </div>

            {/* Brand Title */}
            <motion.h1
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.45, delay: 0.08, ease: IOS_EASE }}
              className="text-3xl sm:text-4xl font-black tracking-tight bg-gradient-to-r from-white via-sky-200 to-cyan-300 bg-clip-text text-transparent"
            >
              3DMapUTH
            </motion.h1>

            <motion.p
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.45, delay: 0.14, ease: IOS_EASE }}
              className="text-xs sm:text-sm text-slate-300/90 font-medium mt-1.5"
            >
              Bản đồ 3D • Camera AR La bàn • Định vị phòng 2D & AI
            </motion.p>

            {/* Progress Bar Container */}
            <div className="w-full mt-7 space-y-2.5">
              <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden p-0.5 border border-white/10">
                <motion.div
                  initial={{ width: '10%' }}
                  animate={{ width: `${shownPercent}%` }}
                  transition={{ duration: 0.3, ease: 'easeOut' }}
                  className="h-full rounded-full bg-gradient-to-r from-blue-500 via-sky-400 to-cyan-300 shadow-[0_0_14px_rgba(56,189,248,0.85)]"
                />
              </div>

              <div className="flex items-center justify-between text-[11px] font-semibold">
                <span className="text-sky-200/90 truncate pr-2">
                  {getLoadingStageText(shownPercent)}
                </span>
                <span className="font-mono font-bold text-cyan-300 shrink-0">
                  {shownPercent}%
                </span>
              </div>
            </div>

            {/* Feature Badges Footer */}
            <div className="mt-7 flex items-center justify-center gap-2 text-[10px] font-bold text-slate-300">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/6 border border-white/10">
                <Compass className="w-3 h-3 text-emerald-400" strokeWidth={1.5} />
                <span>WebAR Live</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/6 border border-white/10">
                <Sparkles className="w-3 h-3 text-sky-400" strokeWidth={1.5} />
                <span>Gemini AI</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/6 border border-white/10">
                <span>7 Tòa 2D/3D</span>
              </span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
