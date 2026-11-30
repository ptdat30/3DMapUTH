'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useProgress } from '@react-three/drei';

// ============================================================================
// Màn hình chờ tối giản chuẩn Apple cho 3DMapUTH
// Tông sáng đồng bộ với sa bàn 3D, ít chữ, chuyển cảnh mượt không chói mắt.
// ============================================================================

const IOS_EASE: [number, number, number, number] = [0.32, 0.72, 0, 1];

export function CampusSplashLoader() {
  const { active, progress } = useProgress();
  const [minShowcaseDone, setMinShowcaseDone] = useState(false);
  const [forceDismiss, setForceDismiss] = useState(false);
  const [displayProgress, setDisplayProgress] = useState(12);

  useEffect(() => {
    const minTimer = setTimeout(() => setMinShowcaseDone(true), 950);
    const maxTimer = setTimeout(() => setForceDismiss(true), 4500);
    return () => {
      clearTimeout(minTimer);
      clearTimeout(maxTimer);
    };
  }, []);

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
          initial={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          exit={{ opacity: 0, scale: 1.04, filter: 'blur(6px)' }}
          transition={{ duration: 0.55, ease: IOS_EASE }}
          className="fixed inset-0 z-[100] w-full h-[100dvh] bg-[#F4F7FB] text-slate-900 flex flex-col items-center justify-center px-6 select-none"
        >
          <div className="flex flex-col items-center text-center">
            {/* Logo gọn gàng, nhịp thở nhẹ */}
            <motion.div
              animate={{ y: [0, -4, 0] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              className="w-20 h-20 rounded-full overflow-hidden shadow-md ring-2 ring-white bg-white mb-4"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/uth-ai-mascot-badge.jpg"
                alt="3DMapUTH"
                className="w-full h-full object-cover"
              />
            </motion.div>

            {/* Tên ứng dụng tối giản */}
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
              3DMapUTH
            </h1>

            {/* Thanh tiến trình mảnh duy nhất */}
            <div className="w-44 mt-4 space-y-1.5">
              <div className="h-1 w-full rounded-full bg-slate-200 overflow-hidden">
                <motion.div
                  initial={{ width: '12%' }}
                  animate={{ width: `${shownPercent}%` }}
                  transition={{ duration: 0.28, ease: 'easeOut' }}
                  className="h-full rounded-full bg-blue-600"
                />
              </div>
              <div className="text-[11px] font-mono font-semibold text-slate-400">
                {shownPercent}%
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
