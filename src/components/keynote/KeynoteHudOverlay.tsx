'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  Cpu,
  ExternalLink,
  Grid,
  Layers,
  Maximize2,
  Minimize2,
  Minus,
  Radar,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import {
  AI_LASER_PRESETS,
  AiLaserPreset,
  KEYNOTE_SLIDES,
  TECH_STACK_ORBITAL,
} from './keynoteData';

interface KeynoteHudOverlayProps {
  slideIndex: number;
  onGoTo: (idx: number) => void;
  onNext: () => void;
  onPrev: () => void;
  exploded2D: boolean;
  onToggleExploded2D: () => void;
  activeLaser: AiLaserPreset | null;
  onSelectLaser: (preset: AiLaserPreset) => void;
  onTriggerScan: () => void;
  showOverview: boolean;
  onToggleOverview: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

const EASE_CINEMATIC = [0.22, 1, 0.36, 1] as const;

/* Masked Clip-Path Kinetic Reveal */
function KineticReveal({
  children,
  delay = 0,
  className = '',
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <div className={`overflow-hidden ${className}`}>
      <motion.div
        initial={{ y: '108%', clipPath: 'inset(0 0 100% 0)', opacity: 0.2 }}
        animate={{ y: '0%', clipPath: 'inset(0 0 0% 0)', opacity: 1 }}
        exit={{ y: '-40%', opacity: 0 }}
        transition={{ duration: 0.72, delay, ease: EASE_CINEMATIC }}
      >
        {children}
      </motion.div>
    </div>
  );
}

/* Count-Up Metric Hook */
function CountUpValue({ target, suffix = '' }: { target: number; suffix?: string }) {
  const [val, setVal] = useState(0);

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const duration = 950;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  return (
    <span className="tabular-nums">
      {val}
      {suffix}
    </span>
  );
}

/* Cockpit Radial Gauge */
function CockpitGauge({
  percent,
  label,
  valueText,
  sub,
}: {
  percent: number;
  label: string;
  valueText: React.ReactNode;
  sub: string;
}) {
  const circumference = 2 * Math.PI * 38;
  const offset = circumference - (circumference * percent) / 100;

  return (
    <div className="pointer-events-auto rounded-2xl bg-[#071222]/78 backdrop-blur-md border border-[#00E5FF]/25 p-3.5 flex flex-col items-center text-center shadow-[0_0_28px_-12px_rgba(0,229,255,0.3)]">
      <div className="relative w-24 h-24 flex items-center justify-center">
        <svg viewBox="0 0 92 92" className="w-full h-full -rotate-90">
          <circle
            cx="46"
            cy="46"
            r="38"
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="5"
          />
          <motion.circle
            cx="46"
            cy="46"
            r="38"
            fill="none"
            stroke="#00E5FF"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1.15, ease: EASE_CINEMATIC }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center text-lg font-black text-white">
          {valueText}
        </div>
      </div>
      <div className="text-xs font-extrabold text-white mt-2">{label}</div>
      <div className="text-[10px] text-slate-400 mt-0.5">{sub}</div>
    </div>
  );
}

/* Slide 6 Interactive 3D Orbital Tech Carousel with Mouse Parallax */
function TechOrbitalCarousel() {
  const [activeId, setActiveId] = useState(TECH_STACK_ORBITAL[0].id);
  const [mouseX, setMouseX] = useState(0);

  const activeNode =
    TECH_STACK_ORBITAL.find((n) => n.id === activeId) ?? TECH_STACK_ORBITAL[0];

  return (
    <div
      className="pointer-events-auto w-full max-w-5xl mx-auto space-y-6"
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setMouseX(((e.clientX - rect.left) / rect.width - 0.5) * 2);
      }}
    >
      <div
        className="grid grid-cols-3 md:grid-cols-6 gap-3 items-center"
        style={{
          perspective: '1100px',
          transform: `rotateY(${(mouseX * 5).toFixed(2)}deg)`,
          transition: 'transform 0.25s ease-out',
        }}
      >
        {TECH_STACK_ORBITAL.map((node, idx) => {
          const arcOffset = Math.abs(idx - 2.5);
          const isActive = activeId === node.id;
          return (
            <motion.button
              key={node.id}
              type="button"
              onMouseEnter={() => setActiveId(node.id)}
              onClick={() => setActiveId(node.id)}
              whileHover={{ scale: 1.07, y: -6 }}
              style={{
                transform: `translateY(${arcOffset * 12}px) rotateY(${(idx - 2.5) * -5}deg)`,
              }}
              className={`rounded-2xl p-3.5 text-left backdrop-blur-md border transition-all cursor-pointer ${
                isActive
                  ? 'bg-[#00E5FF]/16 border-[#00E5FF] shadow-[0_0_28px_rgba(0,229,255,0.35)]'
                  : 'bg-[#071222]/75 border-white/12 hover:border-[#00E5FF]/45'
              }`}
            >
              <div className="text-[9px] font-mono font-bold tracking-widest text-[#00E5FF]">
                {node.category}
              </div>
              <div className="text-xs font-extrabold text-white mt-1 leading-snug">
                {node.name}
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Active Rationale Strip */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeNode.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25 }}
          className="mx-auto max-w-2xl rounded-2xl bg-[#071324]/86 backdrop-blur-xl border border-[#00E5FF]/35 px-5 py-3.5 text-center shadow-[0_12px_36px_rgba(0,0,0,0.65)]"
        >
          <span className="text-[10px] font-mono uppercase tracking-widest text-[#00E5FF] font-bold">
            {activeNode.category} · {activeNode.name}
          </span>
          <div className="text-sm font-semibold text-white mt-1">{activeNode.reason}</div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* Slide 9 Interactive Demo Stage (Live Iframe Toggle + 4-Step Stepper) */
function LiveDemoStageOverlay() {
  const [step, setStep] = useState(0);
  const [useLiveIframe, setUseLiveIframe] = useState(false);

  const demoSteps = [
    {
      num: '01',
      label: 'Khám phá 3D',
      title: 'Sa bàn 3D WebGL CS1 & CS3 mượt 60fps',
      image: '/keynote/campus-3d-route.png',
    },
    {
      num: '02',
      label: 'Tìm phòng bằng AI',
      title: 'Trợ lý AI không gian + Swarm Cursor tự điều khiển',
      image: '/keynote/toa-c-2d.png',
    },
    {
      num: '03',
      label: 'Dẫn đường tới cổng',
      title: 'A* 12 cổng CS1 tự chọn lối vào ngắn nhất',
      image: '/keynote/campus-3d-route.png',
    },
    {
      num: '04',
      label: 'Xem mặt bằng 2D',
      title: 'Chuyển mượt vào 2D từng tầng (0px Overlap 375px)',
      image: '/keynote/toa-b-2d.png',
    },
  ];

  const cur = demoSteps[step];

  return (
    <div className="pointer-events-auto w-full max-w-5xl mx-auto space-y-3">
      {/* Main Framed Live Showcase */}
      <div className="rounded-3xl overflow-hidden bg-[#060f1c]/88 backdrop-blur-xl border border-[#00E5FF]/35 shadow-[0_0_50px_-14px_rgba(0,229,255,0.35)]">
        <div className="px-4 py-2 bg-[#050b14]/90 border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-mono text-cyan-200">
            <span className="w-2 h-2 rounded-full bg-[#00E5FF] animate-pulse" />
            <span>https://3-d-map-uth.vercel.app</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setUseLiveIframe((v) => !v)}
              className="px-3 py-1 rounded-full text-[11px] font-bold bg-[#00E5FF]/15 border border-[#00E5FF]/55 text-white hover:bg-[#00E5FF]/25 transition-colors cursor-pointer"
            >
              {useLiveIframe ? 'Xem ảnh chụp nhanh' : 'Bật Live Web App nhúng'}
            </button>
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-white/10 hover:bg-white/20 text-white transition-colors"
            >
              <span>Mở Tab Mới</span>
              <ExternalLink className="w-3 h-3" strokeWidth={1.5} />
            </a>
          </div>
        </div>

        <div className="relative h-[46vh] min-h-[300px] bg-[#04080f]">
          {useLiveIframe ? (
            <iframe
              src="/"
              title="3DMapUTH Live Web App"
              className="w-full h-full border-0"
            />
          ) : (
            <img
              src={cur.image}
              alt={cur.title}
              className="w-full h-full object-cover object-center"
            />
          )}
          {!useLiveIframe && (
            <div className="absolute bottom-3 left-4 rounded-xl bg-[#050c17]/88 backdrop-blur-md border border-[#00E5FF]/30 px-3.5 py-2">
              <div className="text-[10px] font-mono font-bold text-[#00E5FF]">
                BƯỚC {cur.num} / 04
              </div>
              <div className="text-xs font-extrabold text-white">{cur.title}</div>
            </div>
          )}
        </div>
      </div>

      {/* 4-Step Stepper */}
      <div className="grid grid-cols-4 gap-2.5">
        {demoSteps.map((s, idx) => (
          <button
            key={s.num}
            type="button"
            onClick={() => {
              setStep(idx);
              setUseLiveIframe(false);
            }}
            className={`rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5 border backdrop-blur-md transition-all cursor-pointer ${
              step === idx && !useLiveIframe
                ? 'bg-[#00E5FF]/18 border-[#00E5FF] shadow-[0_0_20px_rgba(0,229,255,0.28)]'
                : 'bg-[#071222]/78 border-white/12 hover:border-[#00E5FF]/40'
            }`}
          >
            <span
              className={`w-6 h-6 rounded-full text-[10px] font-mono font-black flex items-center justify-center shrink-0 ${
                step === idx && !useLiveIframe
                  ? 'bg-[#00E5FF] text-[#05101A]'
                  : 'bg-white/10 text-slate-300'
              }`}
            >
              {s.num}
            </span>
            <span className="text-xs font-bold text-white truncate">{s.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
   MAIN CINEMATIC HUD OVERLAY (12 SLIDES + TACTICAL TIMELINE + OVERVIEW MODAL)
   ============================================================================ */
export function KeynoteHudOverlay({
  slideIndex,
  onGoTo,
  onNext,
  onPrev,
  exploded2D,
  onToggleExploded2D,
  activeLaser,
  onSelectLaser,
  onTriggerScan,
  showOverview,
  onToggleOverview,
  isFullscreen,
  onToggleFullscreen,
}: KeynoteHudOverlayProps) {
  const spec = KEYNOTE_SLIDES[slideIndex] ?? KEYNOTE_SLIDES[0];

  return (
    <>
      {/* Subtle Adaptive Depth Dimmer (only darkens on comparison / demo slides) */}
      <div
        className="pointer-events-none fixed inset-0 z-10 transition-all duration-700"
        style={{
          backgroundColor: `rgba(5, 11, 20, ${spec.backdropDim})`,
          backdropFilter:
            slideIndex === 3 || slideIndex === 5 || slideIndex === 8
              ? 'blur(4px)'
              : 'none',
        }}
      />

      {/* Persistent Main Overlay Shell — pointer-events-none so 3D Canvas receives mouse drag */}
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between px-8 py-6 md:px-12 md:py-7">
        {/* TOP BAR: Brand Coordinate Tag + Slide Chapter */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#071322]/78 backdrop-blur-md border border-[#00E5FF]/30 px-3.5 py-1.5 text-[10.5px] font-mono font-bold tracking-[0.16em] uppercase text-cyan-100">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00E5FF] shadow-[0_0_8px_#00E5FF] animate-pulse" />
              <span>{spec.chapter}</span>
            </div>
            <span className="hidden sm:block w-14 h-px bg-gradient-to-r from-[#00E5FF]/55 to-transparent" />
          </div>

          <div className="flex items-center gap-3 text-[10.5px] font-mono text-slate-300/80">
            <span className="hidden md:inline">10.8045°N · 106.7168°E · UTH TP.HCM</span>
            <span className="px-2.5 py-1 rounded-full bg-[#071322]/70 border border-white/10 text-cyan-200 font-bold">
              {String(slideIndex + 1).padStart(2, '0')} / 12
            </span>
          </div>
        </header>

        {/* CENTER DYNAMIC SLIDE CONTENT */}
        <main className="flex-1 flex flex-col justify-center my-3 min-h-0">
          <AnimatePresence mode="wait">
            {/* SLIDE 01 — HERO ESTABLISHING SHOT */}
            {slideIndex === 0 && (
              <motion.div
                key="s1"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full flex flex-col justify-between py-2"
              >
                <div className="text-center space-y-2 mt-2">
                  <KineticReveal>
                    <h1 className="keynote-display text-6xl md:text-8xl font-black tracking-[-0.04em] leading-none">
                      <span className="keynote-metallic">3DMap</span>
                      <span className="keynote-cyan-glow">UTH</span>
                    </h1>
                  </KineticReveal>
                  <KineticReveal delay={0.14}>
                    <p className="text-sm md:text-lg text-slate-200 max-w-2xl mx-auto font-medium drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]">
                      Bản đồ số <strong className="text-white whitespace-nowrap">WebGL 3D</strong>, dẫn đường liên hoàn{' '}
                      <strong className="text-white whitespace-nowrap">3D → 2D</strong> &amp; Trợ lý{' '}
                      <strong className="text-[#00E5FF]">AI không gian</strong> — ĐH GTVT TP.HCM
                    </p>
                  </KineticReveal>
                </div>

                {/* Minimal Bottom HUD Bar (leaving full 3D center open for drag-orbit) */}
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div className="pointer-events-auto flex items-center gap-3 rounded-2xl bg-[#071222]/72 backdrop-blur-md border border-[#00E5FF]/25 px-4 py-2.5">
                    <div>
                      <div className="text-xl font-black text-white leading-none">300</div>
                      <div className="text-[10px] text-slate-400 mt-0.5 whitespace-nowrap">Phòng CS1 &amp; CS3</div>
                    </div>
                    <span className="w-px h-7 bg-white/15" />
                    <div>
                      <div className="text-xl font-black text-white leading-none">23</div>
                      <div className="text-[10px] text-slate-400 mt-0.5 whitespace-nowrap">Model .glb</div>
                    </div>
                    <span className="w-px h-7 bg-white/15" />
                    <div>
                      <div className="text-xl font-black text-[#00E5FF] leading-none whitespace-nowrap">22 API / 6 AI</div>
                      <div className="text-[10px] text-slate-400 mt-0.5 whitespace-nowrap">AI Đa phương thức</div>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#071222]/68 backdrop-blur-md border border-white/12 px-4 py-2.5 text-right text-xs">
                    <div className="text-slate-200 font-bold">Nhóm 3DMapUTH (7 SV) · GVHD: ThS. Đặng Nhân Cách</div>
                    <div className="text-[10.5px] text-cyan-300/80 font-mono mt-0.5 flex items-center justify-end gap-1.5">
                      <Compass className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>Kéo chuột trực tiếp trên nền 3D để xoay 360°</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* SLIDE 02 — ĐẶT VẤN ĐỀ (WIREFRAME & 3D FLOATING PINS) */}
            {slideIndex === 1 && (
              <motion.div
                key="s2"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full flex flex-col justify-between py-2"
              >
                <div className="max-w-xl">
                  <KineticReveal>
                    <h2 className="keynote-display text-4xl md:text-5xl font-black tracking-[-0.03em] leading-[1.05]">
                      <span className="keynote-metallic">Google Maps dừng lại ở </span>
                      <span className="text-amber-400 drop-shadow-[0_0_22px_rgba(245,158,11,0.55)]">
                        cổng trường.
                      </span>
                    </h2>
                  </KineticReveal>
                </div>

                <div className="max-w-md rounded-2xl bg-[#120b0f]/78 backdrop-blur-md border border-amber-400/35 px-4 py-3 text-xs text-slate-200">
                  <div className="font-mono text-[10px] text-amber-300 font-bold uppercase tracking-wider">
                    WIREFRAME DIAGNOSTIC · 3 ĐIỂM NÓNG THỰC TẾ
                  </div>
                  <div className="mt-1 leading-relaxed">
                    Khung dây mô phỏng sự chồng chéo của 11 tòa nhà CS1 &amp; CS3 khi tín hiệu GPS trong hành lang lệch <strong className="text-amber-300">±25m</strong> và mất thông tin tầng.
                  </div>
                </div>
              </motion.div>
            )}

            {/* SLIDE 03 — MỤC TIÊU & PHẠM VI (SCAN & SOLIDIFY) */}
            {slideIndex === 2 && (
              <motion.div
                key="s3"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full flex flex-col justify-between py-2"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="max-w-xl">
                    <KineticReveal>
                      <h2 className="keynote-display text-4xl md:text-5xl font-black tracking-[-0.03em] leading-[1.06]">
                        <span className="keynote-metallic">Quét &amp; Số hóa toàn diện </span>
                        <span className="keynote-cyan-glow">CS1 &amp; CS3.</span>
                      </h2>
                    </KineticReveal>
                  </div>
                  <button
                    type="button"
                    onClick={onTriggerScan}
                    className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-[#00E5FF]/16 border border-[#00E5FF]/65 px-4 py-2 text-xs font-bold text-white hover:bg-[#00E5FF]/28 transition-all shadow-[0_0_22px_rgba(0,229,255,0.28)] cursor-pointer"
                  >
                    <Radar className="w-4 h-4 text-[#00E5FF]" strokeWidth={1.5} />
                    <span>Quét sóng Radar</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="pointer-events-auto rounded-2xl bg-[#071222]/78 backdrop-blur-md border border-[#00E5FF]/30 p-4 space-y-1.5">
                    <div className="text-[10px] font-mono font-bold tracking-widest text-[#00E5FF] uppercase">
                      MỤC TIÊU CỐT LÕI
                    </div>
                    <div className="text-xs text-slate-200 leading-relaxed">
                      • Trực quan hóa <strong className="text-white whitespace-nowrap">WebGL 3D</strong> mượt 60fps<br />
                      • Dẫn đường liên hoàn <strong className="text-white whitespace-nowrap">3D → Cổng → 2D</strong> từng tầng<br />
                      • Trợ lý <strong className="text-[#00E5FF]">AI không gian</strong> hỏi đáp &amp; tự thao tác UI
                    </div>
                  </div>
                  <div className="pointer-events-auto rounded-2xl bg-[#071222]/78 backdrop-blur-md border border-white/15 p-4 space-y-1.5">
                    <div className="text-[10px] font-mono font-bold tracking-widest text-sky-300 uppercase">
                      PHẠM VI TRIỂN KHAI
                    </div>
                    <div className="text-xs text-slate-200 leading-relaxed">
                      • <strong className="text-white">300 phòng</strong> (192 CS1 đủ WC + 108 CS3) trên Aiven DB<br />
                      • Chạy trực tiếp trên trình duyệt (<strong className="text-white">Web PWA</strong>, không cài app)<br />
                      • <strong className="text-[#00E5FF]">0đ phần cứng Beacon</strong> nhờ QR + Kalman + PDR 0m
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* SLIDE 04 — SO SÁNH GIẢI PHÁP (3D TILT CARDS) */}
            {slideIndex === 3 && (
              <motion.div
                key="s4"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="w-full max-w-5xl mx-auto space-y-5"
              >
                <div className="text-center">
                  <KineticReveal>
                    <h2 className="keynote-display text-4xl md:text-5xl font-black tracking-[-0.03em]">
                      <span className="keynote-metallic">Lợi thế đột phá của </span>
                      <span className="keynote-cyan-glow">3DMapUTH.</span>
                    </h2>
                  </KineticReveal>
                </div>

                <div className="pointer-events-auto grid grid-cols-3 gap-4 items-stretch">
                  {[
                    {
                      name: 'Bản đồ tĩnh / Giấy',
                      highlight: false,
                      items: [
                        ['Mô hình 3D WebGL', false],
                        ['Dẫn đường Indoor từng tầng', false],
                        ['Chọn cổng tối ưu theo phòng', false],
                        ['Trợ lý AI không gian', false],
                        ['Tải nhanh & dễ cập nhật', false],
                      ] as Array<[string, boolean]>,
                    },
                    {
                      name: '3DMapUTH (Đề xuất)',
                      highlight: true,
                      items: [
                        ['23 Model 3D .glb chi tiết (-99.1%)', true],
                        ['Liên hoàn 3D → 2D & PDR 0m', true],
                        ['Đồ thị A* 12 cổng CS1', true],
                        ['6 AI Đa phương thức & Swarm UI', true],
                        ['Web PWA 60fps · 0đ Beacon', true],
                      ] as Array<[string, boolean]>,
                    },
                    {
                      name: 'Google Maps',
                      highlight: false,
                      items: [
                        ['Chỉ khối 3D xám đơn giản', false],
                        ['Dừng ở cổng, mất thông tin tầng', false],
                        ['Chỉ ghim 1 tâm tòa nhà', false],
                        ['Không có AI chuyên biệt trường', false],
                        ['Tải nhanh trên trình duyệt', true],
                      ] as Array<[string, boolean]>,
                    },
                  ].map((col) => (
                    <motion.div
                      key={col.name}
                      whileHover={{ y: -6, scale: col.highlight ? 1.03 : 1.01 }}
                      className={`rounded-3xl p-5 backdrop-blur-xl border flex flex-col justify-between ${
                        col.highlight
                          ? 'bg-[#071a2f]/90 border-[#00E5FF] shadow-[0_0_45px_-12px_rgba(0,229,255,0.45)]'
                          : 'bg-[#07111f]/80 border-white/12'
                      }`}
                    >
                      <div className="flex items-center justify-between pb-3 border-b border-white/10">
                        <span
                          className={`text-base font-black ${
                            col.highlight ? 'text-[#00E5FF]' : 'text-slate-200'
                          }`}
                        >
                          {col.name}
                        </span>
                        {col.highlight && (
                          <span className="px-2 py-0.5 rounded-full bg-[#00E5FF]/20 text-[#00E5FF] text-[10px] font-mono font-bold">
                            OPTIMAL
                          </span>
                        )}
                      </div>
                      <ul className="space-y-2.5 mt-4 text-xs">
                        {col.items.map(([label, ok]) => (
                          <li key={label} className="flex items-center gap-2.5">
                            {ok ? (
                              <span className="w-4 h-4 rounded-full bg-[#00E5FF]/20 text-[#00E5FF] flex items-center justify-center shrink-0">
                                <Check className="w-3 h-3" strokeWidth={2.5} />
                              </span>
                            ) : (
                              <span className="w-4 h-4 rounded-full bg-white/8 text-slate-500 flex items-center justify-center shrink-0">
                                <Minus className="w-3 h-3" strokeWidth={2} />
                              </span>
                            )}
                            <span className={ok ? 'text-white font-semibold' : 'text-slate-400'}>
                              {label}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* SLIDE 05 — KIẾN TRÚC 3D NODE GRAPH */}
            {slideIndex === 4 && (
              <motion.div
                key="s5"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full flex flex-col justify-between py-2"
              >
                <div>
                  <KineticReveal>
                    <h2 className="keynote-display text-4xl md:text-5xl font-black tracking-[-0.03em]">
                      <span className="keynote-metallic">Kiến trúc 4 Tầng · </span>
                      <span className="keynote-cyan-glow">3D Node Graph.</span>
                    </h2>
                  </KineticReveal>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#071324]/78 backdrop-blur-md border border-[#00E5FF]/25 px-5 py-3 text-xs text-slate-200">
                  <span>
                    Luồng dữ liệu thời gian thực: <strong className="text-[#00E5FF]">WebGL Client</strong> ↔{' '}
                    <strong className="text-white">22 Serverless APIs</strong> ↔{' '}
                    <strong className="text-[#00E5FF]">6 Multimodal AI</strong> ↔{' '}
                    <strong className="text-white">Aiven PostgreSQL (7 bảng O(Q+R))</strong>
                  </span>
                  <span className="font-mono text-[10.5px] text-cyan-300">
                    ● Auto-Fallback In-Memory: 0ms Downtime
                  </span>
                </div>
              </motion.div>
            )}

            {/* SLIDE 06 — TECH STACK 3D ORBITAL */}
            {slideIndex === 5 && (
              <motion.div
                key="s6"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-6"
              >
                <div className="text-center">
                  <KineticReveal>
                    <h2 className="keynote-display text-4xl md:text-5xl font-black tracking-[-0.03em]">
                      <span className="keynote-metallic">Hệ sinh thái công nghệ </span>
                      <span className="keynote-cyan-glow">60FPS &amp; Scalable.</span>
                    </h2>
                  </KineticReveal>
                  <div className="text-xs text-slate-300 mt-2">
                    Rê chuột qua vòng cung công nghệ để xem lý do lựa chọn kỹ thuật
                  </div>
                </div>

                <TechOrbitalCarousel />
              </motion.div>
            )}

            {/* SLIDE 07 — ĐỈNH CAO 1: DẪN ĐƯỜNG 3D → 2D INTERACTIVE MORPH */}
            {slideIndex === 6 && (
              <motion.div
                key="s7"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full flex flex-col justify-between py-2"
              >
                <div className="max-w-xl space-y-2">
                  <KineticReveal>
                    <h2 className="keynote-display text-4xl md:text-5xl font-black tracking-[-0.03em] leading-[1.06]">
                      <span className="keynote-metallic">Dẫn đường liên hoàn </span>
                      <span className="keynote-cyan-glow whitespace-nowrap">3D → 2D.</span>
                    </h2>
                  </KineticReveal>
                  <div className="text-sm text-slate-200 max-w-md drop-shadow">
                    Tuyến A* neon tự động vẽ từ sân tới đúng cổng gần nhất — bấm nút để tách mái 3D và lộ mặt bằng 2D phát sáng bên trong.
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={onToggleExploded2D}
                    className={`pointer-events-auto inline-flex items-center gap-2.5 rounded-full px-6 py-3 text-sm font-extrabold border backdrop-blur-xl transition-all cursor-pointer ${
                      exploded2D
                        ? 'bg-white text-slate-950 border-white shadow-[0_0_28px_rgba(255,255,255,0.45)]'
                        : 'bg-[#00E5FF]/20 text-white border-[#00E5FF] shadow-[0_0_30px_rgba(0,229,255,0.42)] hover:bg-[#00E5FF]/32'
                    }`}
                  >
                    <Layers className="w-4 h-4" strokeWidth={1.8} />
                    <span>
                      {exploded2D ? 'Thu gọn mô hình 3D' : 'Mở mặt bằng 2D (Exploded View)'}
                    </span>
                  </button>

                  <div className="rounded-2xl bg-[#071222]/80 backdrop-blur-md border border-[#00E5FF]/25 px-4 py-2.5 text-xs text-slate-200">
                    <span className="text-[#00E5FF] font-mono font-bold">AFFINE GCP + A* 12 CỔNG + PDR 0.0m</span>
                    <div className="text-[11px] text-slate-400">
                      {exploded2D
                        ? 'Mái Tòa A đã nâng lên — Đích A001A Tầng Trệt đang phát sáng'
                        : 'Đường dẫn neon đang mô phỏng tuyến từ Sân → Cổng 1 Tòa A'}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* SLIDE 08 — ĐỈNH CAO 2: TRỢ LÝ AI KHÔNG GIAN (LIVE LASER MINI-INTERACTION) */}
            {slideIndex === 7 && (
              <motion.div
                key="s8"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full flex flex-col justify-between py-2"
              >
                <div className="max-w-xl">
                  <KineticReveal>
                    <h2 className="keynote-display text-4xl md:text-5xl font-black tracking-[-0.03em] leading-[1.06]">
                      <span className="keynote-metallic">Trợ lý </span>
                      <span className="keynote-cyan-glow">AI Không gian.</span>
                    </h2>
                  </KineticReveal>
                  <div className="text-sm text-slate-200 mt-1.5 max-w-md">
                    Bấm một câu hỏi mẫu bên dưới để lõi AI bắn tia laser định vị thẳng vào mô hình 3D và tự động lia camera.
                  </div>
                </div>

                {/* Live Interactive Frosted AI Chat Bar */}
                <div className="pointer-events-auto max-w-2xl w-full mx-auto rounded-3xl bg-[#061222]/85 backdrop-blur-xl border border-[#00E5FF]/40 p-4 space-y-3 shadow-[0_18px_50px_-14px_rgba(0,0,0,0.85),0_0_32px_-12px_rgba(0,229,255,0.35)]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[10.5px] font-mono font-bold text-[#00E5FF] mr-1">
                      <Sparkles className="w-3.5 h-3.5" strokeWidth={1.6} />
                      CÂU HỎI MẪU:
                    </span>
                    {AI_LASER_PRESETS.map((preset) => {
                      const isSel = activeLaser?.id === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => onSelectLaser(preset)}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                            isSel
                              ? 'bg-[#00E5FF] text-[#05101A] border-[#00E5FF] shadow-[0_0_18px_rgba(0,229,255,0.55)]'
                              : 'bg-white/8 text-white border-white/15 hover:border-[#00E5FF]/60 hover:bg-[#00E5FF]/15'
                          }`}
                        >
                          <Send className="w-3 h-3" strokeWidth={1.8} />
                          <span>“{preset.prompt}”</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="rounded-2xl bg-white/[0.04] border border-white/10 px-4 py-2.5 text-xs text-slate-200 flex items-center justify-between gap-3">
                    <span>
                      {activeLaser ? (
                        <>
                          <strong className="text-[#00E5FF]">UTH AI (&lt;15ms):</strong>{' '}
                          {activeLaser.response}
                        </>
                      ) : (
                        'Hybrid AI 3 lớp: Fast-Path 0-Token (<15ms) → Groq Tool Calling → Gemini 6-Key Vision.'
                      )}
                    </span>
                    <Cpu className="w-4 h-4 text-[#00E5FF] shrink-0" strokeWidth={1.5} />
                  </div>
                </div>
              </motion.div>
            )}

            {/* SLIDE 09 — DEMO SẢN PHẨM TRỰC TIẾP */}
            {slideIndex === 8 && (
              <motion.div
                key="s9"
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-3"
              >
                <div className="text-center">
                  <KineticReveal>
                    <h2 className="keynote-display text-3xl md:text-4xl font-black tracking-[-0.03em]">
                      <span className="keynote-metallic">Demo sản phẩm trực tiếp · </span>
                      <span className="keynote-cyan-glow">3-d-map-uth.vercel.app</span>
                    </h2>
                  </KineticReveal>
                </div>
                <LiveDemoStageOverlay />
              </motion.div>
            )}

            {/* SLIDE 10 — KIỂM THỬ & HIỆU NĂNG (COCKPIT TELEMETRY HUD) */}
            {slideIndex === 9 && (
              <motion.div
                key="s10"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full flex flex-col justify-between py-2"
              >
                <div className="max-w-xl">
                  <KineticReveal>
                    <h2 className="keynote-display text-4xl md:text-5xl font-black tracking-[-0.03em]">
                      <span className="keynote-metallic">Telemetry &amp; </span>
                      <span className="keynote-cyan-glow">Hiệu năng thực tế.</span>
                    </h2>
                  </KineticReveal>
                  <div className="text-xs text-slate-300 mt-1">
                    4 cột biểu đồ 3D phát sáng bên phải phản ánh trực tiếp số liệu đo kiểm tự động (Vitest + Playwright).
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-w-4xl">
                  <CockpitGauge
                    percent={100}
                    label="Pass Test Case"
                    valueText={<CountUpValue target={100} suffix="%" />}
                    sub="31/31 Vitest + Playwright"
                  />
                  <CockpitGauge
                    percent={96}
                    label="Lighthouse Perf"
                    valueText={<CountUpValue target={96} />}
                    sub="First Load <2s trên 4G"
                  />
                  <CockpitGauge
                    percent={94}
                    label="AI Fast-Path"
                    valueText={
                      <span>
                        &lt;<CountUpValue target={15} suffix="ms" />
                      </span>
                    }
                    sub="API TB ~120ms · 0ms Fallback"
                  />
                  <CockpitGauge
                    percent={100}
                    label="WebGL Ổn định"
                    valueText={<CountUpValue target={60} suffix="fps" />}
                    sub="Nén -99.1% · 0px Overlap 375px"
                  />
                </div>
              </motion.div>
            )}

            {/* SLIDE 11 — KẾT LUẬN & HƯỚNG PHÁT TRIỂN (GOLDEN DAWN) */}
            {slideIndex === 10 && (
              <motion.div
                key="s11"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full flex flex-col justify-between py-2"
              >
                <div className="max-w-2xl">
                  <KineticReveal>
                    <h2 className="keynote-display text-4xl md:text-5xl font-black tracking-[-0.03em] leading-[1.06]">
                      <span className="keynote-metallic">Hoàn thành mục tiêu &amp; </span>
                      <span className="text-amber-300 drop-shadow-[0_0_24px_rgba(245,158,11,0.5)]">
                        Bình minh mở rộng.
                      </span>
                    </h2>
                  </KineticReveal>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="pointer-events-auto rounded-2xl bg-[#091322]/78 backdrop-blur-md border border-[#00E5FF]/30 p-4 space-y-1.5">
                    <div className="text-[10px] font-mono font-bold tracking-widest text-[#00E5FF] uppercase">
                      KẾT QUẢ ĐẠT ĐƯỢC
                    </div>
                    <div className="text-xs text-slate-200 leading-relaxed">
                      ✓ Đạt 100% phạm vi: 300 phòng CS1 &amp; CS3 trực tuyến tại <code>3-d-map-uth.vercel.app</code><br />
                      ✓ Nén 3D giảm 99.1%, giữ 60fps &amp; 0px chồng lấn trên di động 375px<br />
                      ✓ Tích hợp 6 AI đa phương thức, cổng NOC <code>/admin</code> &amp; 31/31 Test PASS
                    </div>
                  </div>
                  <div className="pointer-events-auto rounded-2xl bg-[#14111a]/78 backdrop-blur-md border border-amber-400/35 p-4 space-y-1.5">
                    <div className="text-[10px] font-mono font-bold tracking-widest text-amber-300 uppercase">
                      LỘ TRÌNH NÂNG CẤP
                    </div>
                    <div className="text-xs text-slate-200 leading-relaxed">
                      → Định vị thời gian thực nâng cao bằng WebXR AR Core &amp; Wi-Fi RTT<br />
                      → Nhân rộng số hóa Cơ sở 2 &amp; đồng bộ SSO lịch học cá nhân theo MSSV<br />
                      → Tích hợp trợ lý giọng nói tiếng Việt (Speech-to-Text / Text-to-Speech)
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* SLIDE 12 — CẢM ƠN & Q&A (LASER-SCANNING QR FRAME) */}
            {slideIndex === 11 && (
              <motion.div
                key="s12"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full grid grid-cols-12 gap-6 items-center"
              >
                <div className="col-span-7 space-y-4">
                  <KineticReveal>
                    <h2 className="keynote-display text-5xl md:text-6xl font-black tracking-[-0.03em] leading-[1.06]">
                      <span className="keynote-metallic">Cảm ơn Quý Thầy Cô </span>
                      <span className="keynote-cyan-glow">đã lắng nghe!</span>
                    </h2>
                  </KineticReveal>
                  <div className="text-sm md:text-base text-slate-200 max-w-lg leading-relaxed">
                    Nhóm rất mong nhận được ý kiến đóng góp và câu hỏi phản biện từ Quý Thầy Cô Hội đồng.
                  </div>
                  <div className="pointer-events-auto inline-block rounded-2xl bg-[#071222]/82 backdrop-blur-md border border-[#00E5FF]/30 px-4 py-3 text-xs space-y-0.5">
                    <div className="font-extrabold text-white">
                      Nhóm 3DMapUTH · Trung tâm Thông tin – Thư viện (UTH)
                    </div>
                    <div className="text-slate-300">
                      GVHD: <strong className="text-cyan-200">ThS. Đặng Nhân Cách</strong> · Nhóm trưởng:{' '}
                      <strong className="text-white">Huỳnh Phong Đạt</strong>
                    </div>
                    <div className="font-mono text-[11px] text-[#00E5FF]">
                      https://3-d-map-uth.vercel.app · github.com/ptdat30/3DMapUTH
                    </div>
                  </div>
                </div>

                {/* Large Laser-Scanning Glowing QR Frame */}
                <div className="col-span-5 flex justify-center">
                  <div className="pointer-events-auto relative rounded-3xl bg-[#061324]/88 backdrop-blur-xl border border-[#00E5FF]/60 p-5 flex flex-col items-center gap-3 shadow-[0_0_55px_-10px_rgba(0,229,255,0.45)] overflow-hidden">
                    <div className="text-[10px] font-mono font-bold tracking-widest uppercase text-[#00E5FF]">
                      QUÉT MỞ WEB TRỰC TIẾP
                    </div>
                    <div className="relative p-3 rounded-2xl bg-white shadow-[0_0_26px_rgba(0,229,255,0.38)] overflow-hidden">
                      <img
                        src="/keynote/qr-3dmaputh.svg"
                        alt="QR Code 3DMapUTH"
                        className="w-44 h-44 block"
                      />
                      {/* Continuous Laser Scan Line */}
                      <motion.div
                        animate={{ top: ['6%', '92%', '6%'] }}
                        transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                        className="pointer-events-none absolute inset-x-1 h-0.5 bg-[#00E5FF] shadow-[0_0_12px_2px_#00E5FF]"
                      />
                    </div>
                    <div className="text-center">
                      <div className="text-xs font-extrabold text-white">3-d-map-uth.vercel.app</div>
                      <div className="text-[10px] text-slate-400">Trải nghiệm 3D ngay trên điện thoại</div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* BOTTOM TACTICAL COORDINATE TIMELINE & CONTROLS */}
        <footer className="flex items-center justify-between gap-4 pt-2">
          {/* Tactical Ruler Timeline */}
          <div className="pointer-events-auto flex-1 max-w-2xl flex items-center gap-2">
            <div className="flex-1 flex items-center gap-1">
              {KEYNOTE_SLIDES.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onGoTo(idx)}
                  title={`${String(s.id).padStart(2, '0')} · ${s.shortTitle}`}
                  className="group flex-1 py-2 cursor-pointer flex items-center"
                >
                  <span
                    className={`block w-full rounded-full transition-all duration-300 ${
                      idx === slideIndex
                        ? 'h-1.5 bg-[#00E5FF] shadow-[0_0_12px_#00E5FF]'
                        : idx < slideIndex
                          ? 'h-1 bg-[#38BDF8]/55 group-hover:bg-[#00E5FF]'
                          : 'h-0.5 bg-white/20 group-hover:bg-white/45'
                    }`}
                  />
                </button>
              ))}
            </div>
            <span className="hidden lg:inline text-[10px] font-mono text-slate-400 whitespace-nowrap">
              {spec.shortTitle}
            </span>
          </div>

          {/* Interactive Control Pill */}
          <div className="pointer-events-auto inline-flex items-center gap-1 rounded-full bg-[#071222]/82 backdrop-blur-md border border-[#00E5FF]/25 px-2.5 py-1 text-slate-200 shadow-lg">
            <button
              type="button"
              onClick={onPrev}
              disabled={slideIndex <= 0}
              aria-label="Slide trước"
              title="Slide trước (←)"
              className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[#00E5FF]/20 hover:text-[#00E5FF] disabled:opacity-30 cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.8} />
            </button>
            <button
              type="button"
              onClick={onNext}
              disabled={slideIndex >= KEYNOTE_SLIDES.length - 1}
              aria-label="Slide tiếp theo"
              title="Slide tiếp theo (→ / Space)"
              className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[#00E5FF]/20 hover:text-[#00E5FF] disabled:opacity-30 cursor-pointer transition-colors"
            >
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.8} />
            </button>
            <span className="w-px h-3.5 bg-white/15 mx-0.5" />
            <button
              type="button"
              onClick={onToggleOverview}
              aria-label="Lưới xem nhanh 12 slide"
              title="Xem nhanh 12 slide (Phím G)"
              className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[#00E5FF]/20 hover:text-[#00E5FF] cursor-pointer transition-colors"
            >
              <Grid className="w-3.5 h-3.5" strokeWidth={1.6} />
            </button>
            <button
              type="button"
              onClick={onToggleFullscreen}
              aria-label="Toàn màn hình"
              title="Toàn màn hình (Fullscreen)"
              className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[#00E5FF]/20 hover:text-[#00E5FF] cursor-pointer transition-colors"
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5" strokeWidth={1.6} />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" strokeWidth={1.6} />
              )}
            </button>
          </div>
        </footer>
      </div>

      {/* KEY 'G' — 12-SLIDE QUICK OVERVIEW MODAL */}
      <AnimatePresence>
        {showOverview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onToggleOverview}
            className="fixed inset-0 z-50 bg-[#040a12]/90 backdrop-blur-xl flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl rounded-3xl bg-[#071324]/95 border border-[#00E5FF]/35 p-6 space-y-4 shadow-[0_0_60px_-15px_rgba(0,229,255,0.38)]"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-[#00E5FF]">
                  <span className="w-2 h-2 rounded-full bg-[#00E5FF]" />
                  <span>3DMapUTH · Lưới điều phối 12 Cảnh 3D (Phím G)</span>
                </div>
                <button
                  type="button"
                  onClick={onToggleOverview}
                  className="inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/20 px-3 py-1 text-xs font-bold text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" strokeWidth={1.8} />
                  <span>Đóng (Esc)</span>
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {KEYNOTE_SLIDES.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      onGoTo(idx);
                      onToggleOverview();
                    }}
                    className={`rounded-2xl p-3.5 text-left border transition-all cursor-pointer ${
                      idx === slideIndex
                        ? 'bg-[#00E5FF]/18 border-[#00E5FF] shadow-[0_0_20px_rgba(0,229,255,0.3)]'
                        : 'bg-[#09182c]/80 border-white/10 hover:border-[#00E5FF]/50'
                    }`}
                  >
                    <div className="text-[10px] font-mono font-bold text-[#00E5FF]">
                      {s.chapter}
                    </div>
                    <div className="text-xs font-extrabold text-white mt-1.5 leading-snug">
                      {s.shortTitle}
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
