'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, TargetAndTransition } from 'framer-motion';

// ============================================================================
// Động cơ Cảm xúc Đa dạng cho Linh vật UTH AI (9 trạng thái biểu cảm)
// Không lặp nhàm chán: Tự động luân phiên nghỉ thở tự nhiên & cử chỉ ngẫu nhiên
// ============================================================================

export type MascotMood =
  | 'idle'
  | 'greeting'
  | 'curious'
  | 'excited'
  | 'celebrate'
  | 'wink'
  | 'sleepy'
  | 'thinking'
  | 'listening'
  | 'alert';

export type MascotVariant = 'head' | 'badge';
export type MascotSize = 'xs' | 'sm' | 'md' | 'lg';

export interface AnimatedUthMascotProps {
  variant?: MascotVariant;
  /** Cảm xúc cưỡng bức từ ngữ cảnh (thinking, listening, celebrate, alert...) */
  mood?: MascotMood;
  /** Tự động thay đổi cảm xúc ngẫu nhiên tự nhiên khi ở trạng thái idle */
  autonomous?: boolean;
  size?: MascotSize;
  showEmote?: boolean;
  showSparkles?: boolean;
  onEmotionChange?: (emotion: MascotMood) => void;
  className?: string;
}

const SIZE_CLASSES: Record<MascotSize, string> = {
  xs: 'w-7 h-7',
  sm: 'w-9 h-9',
  md: 'w-11 h-11',
  lg: 'w-16 h-16',
};

const AUTONOMOUS_EMOTIONS: MascotMood[] = [
  'greeting',
  'curious',
  'excited',
  'wink',
  'sleepy',
];

const EMOTE_BADGE: Partial<Record<MascotMood, { text: string; bg: string }>> = {
  greeting: { text: '👋', bg: 'bg-sky-500/95' },
  curious: { text: '?', bg: 'bg-indigo-500/95' },
  excited: { text: '✦', bg: 'bg-amber-400 text-slate-950' },
  celebrate: { text: '★', bg: 'bg-emerald-500/95' },
  wink: { text: '♥', bg: 'bg-pink-500/95' },
  sleepy: { text: 'zZ', bg: 'bg-slate-700/90' },
  thinking: { text: '...', bg: 'bg-cyan-500/95' },
  listening: { text: '●', bg: 'bg-rose-500/95' },
  alert: { text: '!', bg: 'bg-rose-600/95' },
};

function getMotionSpec(mood: MascotMood): {
  animate: TargetAndTransition;
  transition: TargetAndTransition['transition'];
} {
  switch (mood) {
    case 'greeting':
      // Nhún chào 2 nhịp thân thiện + nghiêng đầu vẫy
      return {
        animate: {
          y: [0, -7, 0, -4, 0],
          rotate: [0, -11, 10, -6, 0],
          scaleX: [1, 0.94, 1.06, 0.97, 1],
          scaleY: [1, 1.08, 0.94, 1.04, 1],
        },
        transition: { duration: 1.05, ease: 'easeInOut' },
      };

    case 'curious':
      // Nghiêng đầu tò mò sang trái, dừng nhìn, rồi nghiêng nhẹ sang phải
      return {
        animate: {
          rotate: [0, -16, -15, 12, 0],
          y: [0, -2, -2, -1, 0],
          scale: [1, 1.04, 1.04, 1.02, 1],
        },
        transition: { duration: 1.9, times: [0, 0.25, 0.55, 0.82, 1], ease: 'easeInOut' },
      };

    case 'excited':
      // Bật nhảy hào hứng kiểu squash-and-stretch + lắc nhanh
      return {
        animate: {
          y: [0, 2, -10, 0, -6, 0],
          rotate: [0, 0, -8, 8, -4, 0],
          scaleX: [1, 1.12, 0.9, 1.08, 0.96, 1],
          scaleY: [1, 0.88, 1.12, 0.92, 1.05, 1],
        },
        transition: { duration: 1.1, ease: 'easeOut' },
      };

    case 'celebrate':
      // Ăn mừng xoay nhẹ + bật cao vui vẻ khi vừa tìm được phòng
      return {
        animate: {
          y: [0, -11, -2, -8, 0],
          rotate: [0, -14, 14, -8, 0],
          scale: [1, 1.14, 0.96, 1.08, 1],
        },
        transition: { duration: 1.25, ease: 'easeInOut' },
      };

    case 'wink':
      // Chồm nhẹ tới trước tinh nghịch
      return {
        animate: {
          scale: [1, 1.12, 1.1, 1],
          rotate: [0, 8, 6, 0],
          y: [0, -3, -2, 0],
        },
        transition: { duration: 1.15, ease: 'easeInOut' },
      };

    case 'sleepy':
      // Gật gù nhịp thở chậm rãi dễ thương
      return {
        animate: {
          y: [0, 2.5, 0, 2, 0],
          rotate: [0, -6, 2, -5, 0],
          scaleY: [1, 0.95, 1.02, 0.96, 1],
        },
        transition: { duration: 2.4, ease: 'easeInOut' },
      };

    case 'thinking':
      // Đang quét tìm bản đồ: liếc trái phải liên tục
      return {
        animate: {
          x: [-2, 2, -2],
          y: [0, -4, 0],
          rotate: [-9, 9, -9],
          scale: [1, 1.05, 1],
        },
        transition: { duration: 0.95, repeat: Infinity, ease: 'easeInOut' },
      };

    case 'listening':
      // Nghiêng tai lắng nghe giọng nói
      return {
        animate: {
          rotate: [-12, -7, -12],
          scale: [1, 1.09, 1],
          y: [0, -2.5, 0],
        },
        transition: { duration: 0.9, repeat: Infinity, ease: 'easeInOut' },
      };

    case 'alert':
      // Rung nhẹ cảnh báo sự cố
      return {
        animate: {
          x: [0, -3.5, 3.5, -2.5, 2.5, 0],
          rotate: [0, -6, 6, -4, 4, 0],
        },
        transition: { duration: 0.55, ease: 'easeInOut' },
      };

    case 'idle':
    default:
      // Nhịp thở & lơ lửng nhẹ nhàng, tự nhiên khi đang nghỉ giữa các cảm xúc
      return {
        animate: {
          y: [0, -3, 0],
          rotate: [0, -2.5, 0, 2.5, 0],
          scaleY: [1, 1.025, 1],
        },
        transition: { duration: 3.0, repeat: Infinity, ease: 'easeInOut' },
      };
  }
}

export function AnimatedUthMascot({
  variant = 'head',
  mood = 'idle',
  autonomous = false,
  size = 'sm',
  showEmote = true,
  showSparkles = false,
  onEmotionChange,
  className = '',
}: AnimatedUthMascotProps) {
  const [autoMood, setAutoMood] = useState<MascotMood>('idle');
  const [animNonce, setAnimNonce] = useState(0);

  // Động cơ luân phiên cảm xúc tự nhiên (nghỉ thở -> bật 1 cảm xúc khác -> quay về nghỉ)
  useEffect(() => {
    if (!autonomous || mood !== 'idle') return;

    let isCancelled = false;
    let lastPicked: MascotMood = 'idle';
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const scheduleNext = (delayMs: number) => {
      timeoutId = setTimeout(() => {
        if (isCancelled) return;
        const candidates = AUTONOMOUS_EMOTIONS.filter((e) => e !== lastPicked);
        const nextEmotion = candidates[Math.floor(Math.random() * candidates.length)] ?? 'greeting';
        lastPicked = nextEmotion;

        setAutoMood(nextEmotion);
        setAnimNonce((n) => n + 1);
        onEmotionChange?.(nextEmotion);

        // Giữ biểu cảm trong ~1.8s - 2.4s rồi trở về nhịp thở nghỉ tự nhiên
        timeoutId = setTimeout(() => {
          if (isCancelled) return;
          setAutoMood('idle');
          onEmotionChange?.('idle');
          const restDelay = 2600 + Math.floor(Math.random() * 2400);
          scheduleNext(restDelay);
        }, 2100);
      }, delayMs);
    };

    // Kích hoạt cử chỉ chào đầu tiên sau 1.1s
    scheduleNext(1100);

    return () => {
      isCancelled = true;
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [autonomous, mood, onEmotionChange]);

  const effectiveMood: MascotMood = mood !== 'idle' ? mood : autoMood;
  const { animate, transition } = getMotionSpec(effectiveMood);
  const emote = showEmote ? EMOTE_BADGE[effectiveMood] : undefined;

  const src =
    variant === 'badge'
      ? '/images/uth-ai-mascot-clean.png'
      : '/images/uth-ai-mascot-head.png';

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${SIZE_CLASSES[size]} ${className}`}
    >
      {/* Vầng sáng mềm phía sau linh vật toàn thân trong suốt */}
      {variant === 'badge' && (
        <motion.span
          aria-hidden="true"
          animate={{ scale: [0.92, 1.08, 0.92], opacity: [0.35, 0.6, 0.35] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute inset-1 rounded-full bg-gradient-to-tr from-sky-400/35 via-cyan-300/25 to-blue-500/30 blur-md"
        />
      )}

      {/* Sóng radar cho trạng thái thinking / listening / alert */}
      {(effectiveMood === 'listening' ||
        effectiveMood === 'thinking' ||
        effectiveMood === 'alert') && (
        <motion.span
          aria-hidden="true"
          animate={{ scale: [0.92, 1.5], opacity: [0.65, 0] }}
          transition={{ duration: 1.1, repeat: Infinity, ease: 'easeOut' }}
          className={`absolute inset-0 rounded-full pointer-events-none border-2 ${
            effectiveMood === 'listening' || effectiveMood === 'alert'
              ? 'border-rose-400'
              : 'border-cyan-400'
          }`}
        />
      )}

      {/* Thân linh vật với key đổi theo cảm xúc để phát trọn vẹn micro-gesture không lặp cứng */}
      <motion.div
        key={`${effectiveMood}-${animNonce}`}
        animate={animate}
        transition={transition}
        whileHover={{
          scale: 1.16,
          y: -4,
          rotate: [0, -12, 10, 0],
          transition: { duration: 0.42 },
        }}
        whileTap={{ scale: 0.88 }}
        style={{ transformOrigin: 'bottom center' }}
        className="w-full h-full flex items-center justify-center relative z-10"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt="UTH AI Guide Mascot"
          draggable={false}
          className={
            variant === 'badge'
              ? 'w-full h-full object-contain drop-shadow-[0_4px_10px_rgba(37,99,235,0.38)]'
              : 'w-full h-full object-contain drop-shadow-[0_3px_5px_rgba(15,23,42,0.32)]'
          }
        />
      </motion.div>

      {/* Biểu tượng cảm xúc mini bật lên theo từng tâm trạng */}
      <AnimatePresence>
        {emote && (
          <motion.span
            key={`emote-${effectiveMood}-${animNonce}`}
            initial={{ scale: 0, y: 4, opacity: 0 }}
            animate={{ scale: 1, y: -2, opacity: 1 }}
            exit={{ scale: 0, y: -6, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 520, damping: 24 }}
            aria-hidden="true"
            className={`pointer-events-none absolute -top-1.5 -left-1.5 min-w-[16px] h-[16px] px-1 rounded-full text-[9px] font-black text-white flex items-center justify-center shadow-sm ring-1 ring-white/80 ${emote.bg}`}
          >
            {emote.text}
          </motion.span>
        )}
      </AnimatePresence>

      {/* Sao lấp lánh xuất hiện khi phấn khích / ăn mừng / chào đón */}
      {showSparkles &&
        (effectiveMood === 'excited' ||
          effectiveMood === 'celebrate' ||
          effectiveMood === 'greeting') && (
          <>
            <motion.span
              aria-hidden="true"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: [0.4, 1.2, 0.3], opacity: [0, 1, 0], y: [0, -5, -8] }}
              transition={{ duration: 1.1, ease: 'easeOut' }}
              className="pointer-events-none absolute -top-1 -right-1 text-[10px] leading-none text-amber-300 drop-shadow-[0_0_4px_rgba(251,191,36,0.95)]"
            >
              ✦
            </motion.span>
            <motion.span
              aria-hidden="true"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: [0.3, 1, 0.2], opacity: [0, 0.95, 0], y: [0, -3, -6] }}
              transition={{ duration: 1.2, delay: 0.25, ease: 'easeOut' }}
              className="pointer-events-none absolute -bottom-0.5 -right-1 text-[8px] leading-none text-sky-300 drop-shadow-[0_0_4px_rgba(56,189,248,0.95)]"
            >
              ✦
            </motion.span>
          </>
        )}
    </div>
  );
}
