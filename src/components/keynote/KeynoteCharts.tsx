'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

const EASE_SMOOTH = [0.22, 1, 0.36, 1] as const;

/* ============================================================================
   SLIDE 02 — Horizontal Range Bar Chart (GPS Error & Hardware Cost)
   ============================================================================ */
export function Slide2ForensicChart() {
  return (
    <div className="pointer-events-auto w-full max-w-lg rounded-xl bg-[rgba(11,17,27,0.82)] backdrop-blur-md border border-white/[0.1] px-5 py-4 space-y-3.5">
      <div className="flex items-center justify-between text-[10px] font-mono tracking-wider uppercase">
        <span className="text-[#F8FAFC] font-semibold">Vùng sai số định vị (mét)</span>
        <span className="text-[#94A3B8]">0m — 25m</span>
      </div>

      <div className="space-y-3 text-xs">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[#F8FAFC]">Ngoài đường (GPS chuẩn)</span>
            <span className="font-mono font-semibold text-[#94A3B8] whitespace-nowrap">~3 m</span>
          </div>
          <div className="relative h-2 w-full rounded-full bg-white/[0.08] overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: '12%' }}
              transition={{ duration: 0.65, ease: EASE_SMOOTH }}
              className="h-full rounded-full bg-[#94A3B8]"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#F8FAFC] font-medium">Trong 11 tòa nhà CS1 &amp; CS3</span>
            <span className="font-mono font-semibold text-[#EF4444] whitespace-nowrap">
              20–25 m · Mất tầng
            </span>
          </div>
          <div className="relative h-2.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: '80%' }}
              transition={{ duration: 0.8, delay: 0.12, ease: EASE_SMOOTH }}
              className="absolute inset-y-0 left-0 bg-[#EF4444]/85"
            />
            <motion.div
              initial={{ opacity: 0.4 }}
              animate={{ opacity: [0.45, 0.9, 0.45] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute inset-y-0 left-[80%] right-0 bg-[#EF4444] border-l border-white/60"
            />
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-white/[0.08] grid grid-cols-2 gap-4 text-[11px]">
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[#F8FAFC] font-medium">Beacon (300 phòng)</span>
            <span className="text-[#94A3B8] font-mono text-[10px]">Chi phí cao</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: '88%' }}
              transition={{ duration: 0.75, delay: 0.25 }}
              className="h-full rounded-full bg-[#94A3B8]"
            />
          </div>
          <div className="text-[10px] text-[#94A3B8]">Lắp đặt + pin + bảo trì</div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[#F8FAFC] font-medium">3DMapUTH</span>
            <span className="text-[#38BDF8] font-mono font-semibold text-[10px] whitespace-nowrap">
              0đ Phần cứng
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: '6%' }}
              transition={{ duration: 0.55, delay: 0.35 }}
              className="h-full rounded-full bg-[#38BDF8]"
            />
          </div>
          <div className="text-[10px] text-[#94A3B8]">100% Phần mềm Web PWA</div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   SLIDE 03 — Interactive 300-Room Donut Chart (Top-Down Masterplan Companion)
   ============================================================================ */
export function Slide3RoomDonutChart() {
  const [hovered, setHovered] = useState<'cs1' | 'cs3' | null>(null);

  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const cs1Len = circumference * (192 / 300); // 64%
  const cs3Len = circumference * (108 / 300); // 36%

  const centerMain = hovered === 'cs1' ? '192' : hovered === 'cs3' ? '108' : '300';
  const centerSub = hovered === 'cs1' ? 'CS1 · 64%' : hovered === 'cs3' ? 'CS3 · 36%' : 'PHÒNG';

  return (
    <div className="pointer-events-auto flex items-center gap-5 rounded-xl bg-[rgba(11,17,27,0.82)] backdrop-blur-md border border-white/[0.1] px-5 py-4">
      <div className="relative w-[124px] h-[124px] shrink-0">
        <svg viewBox="0 0 132 132" className="w-full h-full -rotate-90">
          <circle
            cx="66"
            cy="66"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="12"
          />
          <motion.circle
            cx="66"
            cy="66"
            r={radius}
            fill="none"
            stroke="#F8FAFC"
            strokeWidth={hovered === 'cs1' ? 15 : 12}
            strokeDasharray={`${cs1Len - 4} ${circumference}`}
            strokeDashoffset={0}
            initial={{ strokeDasharray: `0 ${circumference}` }}
            animate={{ strokeDasharray: `${cs1Len - 4} ${circumference}` }}
            transition={{ duration: 0.85, ease: EASE_SMOOTH }}
            className="cursor-pointer transition-all"
            onMouseEnter={() => setHovered('cs1')}
            onMouseLeave={() => setHovered(null)}
          />
          <motion.circle
            cx="66"
            cy="66"
            r={radius}
            fill="none"
            stroke="#38BDF8"
            strokeWidth={hovered === 'cs3' ? 15 : 12}
            strokeDasharray={`${cs3Len - 4} ${circumference}`}
            strokeDashoffset={-cs1Len}
            initial={{ strokeDasharray: `0 ${circumference}` }}
            animate={{ strokeDasharray: `${cs3Len - 4} ${circumference}` }}
            transition={{ duration: 0.85, delay: 0.16, ease: EASE_SMOOTH }}
            className="cursor-pointer transition-all"
            onMouseEnter={() => setHovered('cs3')}
            onMouseLeave={() => setHovered(null)}
          />
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-black text-[#F8FAFC] leading-none tabular-nums">
            {centerMain}
          </span>
          <span className="text-[9.5px] font-mono tracking-wider text-[#94A3B8] mt-1">
            {centerSub}
          </span>
        </div>
      </div>

      <div className="space-y-2 text-xs min-w-[230px]">
        <div className="text-[10px] font-mono font-semibold tracking-wider uppercase text-[#94A3B8]">
          Cơ cấu phạm vi triển khai
        </div>

        <button
          type="button"
          onMouseEnter={() => setHovered('cs1')}
          onMouseLeave={() => setHovered(null)}
          className={`w-full text-left flex items-center justify-between gap-3 px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer ${
            hovered === 'cs1'
              ? 'border-white/40 bg-white/[0.08]'
              : 'border-white/[0.06] bg-white/[0.02]'
          }`}
        >
          <span className="flex items-center gap-2 text-[#F8FAFC]">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#F8FAFC] shrink-0" />
            <span>
              <strong>CS1:</strong> 192 phòng · 6 tòa A–F (đủ WC)
            </span>
          </span>
          <span className="font-mono font-semibold text-[#F8FAFC]">64%</span>
        </button>

        <button
          type="button"
          onMouseEnter={() => setHovered('cs3')}
          onMouseLeave={() => setHovered(null)}
          className={`w-full text-left flex items-center justify-between gap-3 px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer ${
            hovered === 'cs3'
              ? 'border-[#38BDF8]/60 bg-[#38BDF8]/10'
              : 'border-white/[0.06] bg-white/[0.02]'
          }`}
        >
          <span className="flex items-center gap-2 text-[#F8FAFC]">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#38BDF8] shrink-0" />
            <span>
              <strong>CS3:</strong> 108 phòng · 5 tòa H–L
            </span>
          </span>
          <span className="font-mono font-semibold text-[#38BDF8]">36%</span>
        </button>

        <div className="pt-1.5 border-t border-white/[0.08] flex items-center gap-2 text-[10.5px] text-[#94A3B8]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8]" />
          <span>Trang quản trị /admin cập nhật tức thời</span>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   SLIDE 04 — Architectural Light Mode 4-Axis Radar Chart (#F4F6F9 / #0284C7)
   ============================================================================ */
export function Slide4RadarChart() {
  const cx = 150;
  const cy = 128;
  const maxR = 80;

  const toPt = (angleDeg: number, ratio: number): [number, number] => {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return [cx + Math.cos(rad) * maxR * ratio, cy + Math.sin(rad) * maxR * ratio];
  };

  const polyStr = (ratios: [number, number, number, number]) =>
    [0, 90, 180, 270].map((deg, idx) => toPt(deg, ratios[idx]).join(',')).join(' ');

  const staticMapPts = polyStr([0.14, 0.14, 0.22, 0.12]);
  const gmapsPts = polyStr([0.48, 0.28, 0.18, 0.24]);
  const uthPts = polyStr([0.96, 0.98, 0.96, 0.98]);
  const rings = [0.25, 0.5, 0.75, 1.0];

  return (
    <div className="pointer-events-auto h-full flex flex-col justify-between rounded-xl bg-white border border-slate-200 shadow-sm p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10.5px] font-mono font-semibold tracking-wider uppercase text-slate-500">
          Biểu đồ đối chiếu 4 trục
        </span>
        <span className="text-[10.5px] font-mono text-slate-400">4 tiêu chí</span>
      </div>

      <svg
        viewBox="0 0 300 258"
        className="w-full max-h-[256px] mx-auto overflow-visible"
        style={{ fontFamily: 'Inter, system-ui, -apple-system, sans-serif' }}
      >
        {rings.map((r) => (
          <polygon
            key={r}
            points={polyStr([r, r, r, r])}
            fill="none"
            stroke="rgba(15,23,42,0.12)"
            strokeWidth="1"
          />
        ))}
        {[0, 90, 180, 270].map((deg) => {
          const [x, y] = toPt(deg, 1);
          return (
            <line
              key={deg}
              x1={cx}
              y1={cy}
              x2={x}
              y2={y}
              stroke="rgba(15,23,42,0.14)"
              strokeWidth="1"
            />
          );
        })}

        {/* Bản đồ giấy / 2D tĩnh */}
        <polygon
          points={staticMapPts}
          fill="rgba(148,163,184,0.22)"
          stroke="#94A3B8"
          strokeWidth="1.6"
        />

        {/* Google Maps */}
        <polygon
          points={gmapsPts}
          fill="rgba(71,85,105,0.1)"
          stroke="#475569"
          strokeWidth="1.8"
          strokeDasharray="4 3"
        />

        {/* 3DMapUTH */}
        <motion.polygon
          initial={{ opacity: 0, scale: 0.55 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.75, ease: EASE_SMOOTH }}
          style={{ transformOrigin: `${cx}px ${cy}px` }}
          points={uthPts}
          fill="rgba(2,132,199,0.16)"
          stroke="#0284C7"
          strokeWidth="2.4"
        />

        {([0.96, 0.98, 0.96, 0.98] as const).map((ratio, idx) => {
          const [x, y] = toPt(idx * 90, ratio);
          return (
            <circle
              key={idx}
              cx={x}
              cy={y}
              r="3.8"
              fill="#0284C7"
              stroke="#FFFFFF"
              strokeWidth="1.4"
            />
          );
        })}

        <text x={cx} y="24" textAnchor="middle" fill="#0F172A" fontSize="11" fontWeight="700">
          3D &amp; Nhận diện tòa
        </text>
        <text
          x={cx + maxR + 10}
          y={cy + 4}
          textAnchor="start"
          fill="#0F172A"
          fontSize="11"
          fontWeight="700"
        >
          12 cổng A*
        </text>
        <text
          x={cx}
          y={cy + maxR + 22}
          textAnchor="middle"
          fill="#0F172A"
          fontSize="11"
          fontWeight="700"
        >
          Dẫn đường 2D từng tầng
        </text>
        <text
          x={cx - maxR - 10}
          y={cy + 4}
          textAnchor="end"
          fill="#0F172A"
          fontSize="11"
          fontWeight="700"
        >
          AI &amp; /admin
        </text>
      </svg>

      <div className="space-y-1.5 pt-2.5 border-t border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1.5 text-slate-500">
            <span className="w-2.5 h-2.5 bg-slate-300/60 border border-slate-400" />
            2D tĩnh
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <span className="w-2.5 h-2.5 bg-slate-200/40 border border-slate-600 border-dashed" />
            Google Maps
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#0284C7] font-bold">
            <span className="w-2.5 h-2.5 bg-sky-100 border border-[#0284C7]" />
            3DMapUTH
          </span>
        </div>
        <div className="text-[10px] italic text-slate-500 text-right">
          * Đánh giá mức độ đáp ứng tính năng
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   SLIDE 05 — Full-Screen 4-Tier Stepped Architecture Stage (Zero 3D Clutter!)
   ============================================================================ */
export function Slide5ArchitectureStage({
  simulateDbFail,
  activeNodeId,
  onSelectNode,
}: {
  simulateDbFail: boolean;
  activeNodeId: string | null;
  onSelectNode: (id: string | null) => void;
}) {
  const tiers = [
    {
      id: 'frontend',
      step: '01',
      title: 'Giao diện WebGL',
      tech: 'Next.js 16 · React 19 · Three.js',
      detail: '6 store Zustand tách biệt UI & Canvas 3D · giữ 60 fps ổn định.',
      yClass: 'md:mt-0',
    },
    {
      id: 'backend',
      step: '02',
      title: 'Backend Serverless',
      tech: '22 API Vercel · Zod · 8 API /admin',
      detail: 'Xác thực HTTP-Only Cookie, validate schema và ghép tuyến 2 chặng.',
      yClass: 'md:mt-6',
    },
    {
      id: 'ai',
      step: '03',
      title: 'Lớp AI đa phương thức',
      tech: '6 API · Fast-Path <15 ms · Groq · Gemini',
      detail: 'Xoay vòng 6 API key tránh lỗi 429; quét TKB, GPA & hành lang.',
      yClass: 'md:mt-12',
    },
    {
      id: 'db',
      step: '04',
      title: simulateDbFail ? 'DB Ngắt kết nối' : 'Cơ sở dữ liệu',
      tech: simulateDbFail
        ? 'Aiven PostgreSQL tạm gián đoạn'
        : 'Aiven PostgreSQL · Prisma · 7 bảng',
      detail: simulateDbFail
        ? 'Đã tự chuyển sang RAM Graph Snapshot phía dưới trong 0 ms.'
        : 'Lưu trữ sơ đồ phòng, cổng, đồ thị dẫn đường & lịch sử quản trị.',
      yClass: 'md:mt-18',
    },
  ];

  return (
    <div className="pointer-events-auto relative w-full max-w-6xl mx-auto py-2">
      {/* Subtle SVG Connector Line with Animated Data Pulses */}
      <svg
        viewBox="0 0 1120 260"
        className="pointer-events-none hidden md:block absolute inset-x-0 top-0 w-full h-[260px] overflow-visible"
      >
        {/* Main horizontal-stepped data backbone */}
        <path
          d="M 140 72 L 420 96 L 700 120"
          fill="none"
          stroke={simulateDbFail ? '#38BDF8' : 'rgba(56,189,248,0.55)'}
          strokeWidth="2"
        />
        {/* Link 03 -> 04 (DB) */}
        <path
          d="M 700 120 L 980 144"
          fill="none"
          stroke={simulateDbFail ? '#EF4444' : 'rgba(56,189,248,0.55)'}
          strokeWidth="2"
          strokeDasharray={simulateDbFail ? '6 5' : undefined}
        />

        {/* Animated Data Pulse along main path */}
        <motion.circle
          r="4.5"
          fill="#38BDF8"
          animate={{ cx: [140, 420, 700], cy: [72, 96, 120] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }}
        />

        {/* Amber RAM Fallback Link (02 Backend -> RAM Graph Snapshot) */}
        <path
          d="M 420 156 L 420 226 L 840 226"
          fill="none"
          stroke={simulateDbFail ? '#F59E0B' : 'rgba(148,163,184,0.22)'}
          strokeWidth={simulateDbFail ? 2.6 : 1.5}
          strokeDasharray={simulateDbFail ? undefined : '5 5'}
        />
        {simulateDbFail && (
          <motion.circle
            r="5"
            fill="#F59E0B"
            animate={{ cx: [420, 420, 840], cy: [156, 226, 226] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }}
          />
        )}
      </svg>

      {/* 4 Stepped Diagonal Cards */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-4 gap-4 items-start">
        {tiers.map((t) => {
          const isSelected = activeNodeId === t.id;
          const isDbFail = simulateDbFail && t.id === 'db';
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onSelectNode(isSelected ? null : t.id)}
              onMouseEnter={() => onSelectNode(t.id)}
              onMouseLeave={() => onSelectNode(null)}
              className={`text-left rounded-xl p-4 backdrop-blur-md border transition-all cursor-pointer relative ${t.yClass} ${
                isDbFail
                  ? 'bg-[#1a1014]/92 border-[#EF4444]/75'
                  : isSelected
                    ? 'bg-[#121c2d]/95 border-[#38BDF8]/75'
                    : 'bg-[#0f172a]/90 border-white/[0.1] hover:border-white/25'
              }`}
            >
              <span
                className={`absolute inset-x-4 top-0 h-[2px] rounded-full ${
                  isDbFail ? 'bg-[#EF4444]' : 'bg-[#38BDF8]/80'
                }`}
              />
              <div className="flex items-center justify-between text-[10px] font-mono mb-2">
                <span className={isDbFail ? 'text-[#EF4444] font-bold' : 'text-[#38BDF8] font-bold'}>
                  TẦNG {t.step}
                </span>
                <span
                  className={`w-2 h-2 rounded-full ${
                    isDbFail ? 'bg-[#EF4444]' : 'bg-[#38BDF8]'
                  }`}
                />
              </div>
              <div className="text-sm font-bold text-[#F8FAFC] leading-snug">{t.title}</div>
              <div className="text-[10.5px] font-mono text-[#94A3B8] mt-1 leading-snug">
                {t.tech}
              </div>
              <p className="text-[11px] text-[#cbd5e1] mt-2 leading-relaxed">{t.detail}</p>
            </button>
          );
        })}
      </div>

      {/* Dedicated RAM Graph Snapshot Auto-Fallback Strip */}
      <div className="relative z-10 mt-6 flex justify-center md:justify-end">
        <div
          className={`w-full md:w-[46%] rounded-xl px-5 py-3 border transition-all flex items-center justify-between gap-4 ${
            simulateDbFail
              ? 'bg-[#1f180b]/95 border-[#F59E0B] text-[#FEF3C7]'
              : 'bg-[#0f172a]/72 border-white/[0.08] text-[#94A3B8]'
          }`}
        >
          <div>
            <div className="flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${
                  simulateDbFail ? 'bg-[#F59E0B] animate-pulse' : 'bg-[#64748B]'
                }`}
              />
              <span
                className={`text-xs font-bold ${
                  simulateDbFail ? 'text-[#FDE68A]' : 'text-[#F8FAFC]'
                }`}
              >
                RAM Graph Snapshot · Auto-Fallback
              </span>
            </div>
            <div className="text-[10.5px] mt-0.5">
              {simulateDbFail
                ? 'Đang phục vụ 100% truy vấn dẫn đường trực tiếp từ bộ nhớ đệm'
                : 'Chế độ chờ dự phòng — tự kích hoạt khi DB mất kết nối'}
            </div>
          </div>
          <span
            className={`font-mono text-sm font-black whitespace-nowrap px-2.5 py-1 rounded-lg border ${
              simulateDbFail
                ? 'bg-[#F59E0B]/20 border-[#F59E0B] text-[#FDE68A]'
                : 'bg-white/[0.04] border-white/10 text-[#38BDF8]'
            }`}
          >
            0 ms
          </span>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   SLIDE 05 — Theoretical Complexity Line Chart O(Q×R) vs O(Q+R)
   ============================================================================ */
export function Slide5ComplexityChart({
  simulateDbFail,
}: {
  simulateDbFail: boolean;
}) {
  return (
    <div className="pointer-events-auto w-[345px] rounded-xl bg-[rgba(15,23,42,0.82)] backdrop-blur-md border border-white/[0.1] px-4 py-3">
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className="text-[9.5px] font-mono font-semibold tracking-wider uppercase text-[#94A3B8]">
          Ghép tuyến 2 chặng: QR → Sảnh → Phòng
        </span>
        {simulateDbFail && (
          <span className="px-1.5 py-0.5 rounded bg-[#F59E0B]/20 border border-[#F59E0B]/70 text-[9px] font-mono font-bold text-[#FDE68A] whitespace-nowrap">
            RAM 0 ms
          </span>
        )}
      </div>

      <svg viewBox="0 0 280 112" className="w-full h-[98px] overflow-visible">
        {[24, 48, 72, 96].map((y) => (
          <line
            key={y}
            x1="28"
            y1={y}
            x2="266"
            y2={y}
            stroke="rgba(148,163,184,0.14)"
            strokeWidth="1"
          />
        ))}
        <line x1="28" y1="14" x2="28" y2="96" stroke="rgba(148,163,184,0.38)" strokeWidth="1" />
        <line x1="28" y1="96" x2="266" y2="96" stroke="rgba(148,163,184,0.38)" strokeWidth="1" />

        <motion.path
          d="M 28 94 Q 120 68, 260 16"
          fill="none"
          stroke="#94A3B8"
          strokeWidth="1.8"
          strokeDasharray="5 4"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.9, ease: EASE_SMOOTH }}
        />

        <motion.path
          d="M 28 94 L 260 86"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="2.4"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.9, delay: 0.16, ease: EASE_SMOOTH }}
        />

        <circle cx="260" cy="16" r="3" fill="#94A3B8" />
        <text x="198" y="21" fill="#F8FAFC" fontSize="9.5" fontWeight="600" fontFamily="monospace">
          O(Q × R)
        </text>

        <circle cx="260" cy="86" r="3.4" fill="#38BDF8" />
        <text x="198" y="80" fill="#38BDF8" fontSize="9.5" fontWeight="700" fontFamily="monospace">
          O(Q + R)
        </text>

        <text x="148" y="108" textAnchor="middle" fill="#94A3B8" fontSize="8.5" fontFamily="monospace">
          Số phòng R (với Q điểm QR cố định) →
        </text>
      </svg>

      <div className="text-[9.5px] italic text-[#94A3B8]">
        * Đường cong lý thuyết — tối ưu lưu trữ tuyến đường
      </div>
    </div>
  );
}

/* ============================================================================
   SLIDE 06 — Architectural Light Mode Charts (#F4F6F9 / #0F172A / #0284C7)
   ============================================================================ */
export function GltfCompressionBarChart() {
  const [logScale, setLogScale] = useState(false);
  const afterWidth = logScale ? '26%' : '2.2%';

  return (
    <div className="space-y-2.5 pt-1">
      <div className="flex items-center justify-between gap-2">
        <span className="px-2 py-0.5 rounded bg-sky-50 border border-sky-200 text-[10px] font-mono font-bold text-[#0284C7] whitespace-nowrap">
          −99,1%
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setLogScale((v) => !v);
          }}
          className="px-2.5 py-0.5 rounded text-[9.5px] font-mono border border-slate-300 bg-slate-50 hover:border-slate-400 text-[#0F172A] transition-colors cursor-pointer"
        >
          {logScale ? 'Thang Log ✓' : 'Thang tuyến tính'}
        </button>
      </div>

      <div className="space-y-1 text-[10.5px] font-mono">
        <div className="flex justify-between text-slate-600">
          <span>Gốc (6 tòa CS1)</span>
          <span className="text-[#0F172A] font-bold whitespace-nowrap">449,6 MB</span>
        </div>
        <div className="h-2.5 w-full rounded-sm bg-slate-100 overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: '100%' }}
            transition={{ duration: 0.8, ease: EASE_SMOOTH }}
            className="h-full bg-[#CBD5E1]"
          />
        </div>
      </div>

      <div className="space-y-1 text-[10.5px] font-mono">
        <div className="flex justify-between text-slate-600">
          <span>Sau Draco / Meshopt</span>
          <span className="text-[#0284C7] font-bold whitespace-nowrap">~4,0 MB</span>
        </div>
        <div className="h-2.5 w-full rounded-sm bg-slate-100 overflow-hidden">
          <motion.div
            animate={{ width: afterWidth }}
            transition={{ duration: 0.6, ease: EASE_SMOOTH }}
            className="h-full bg-[#0284C7]"
          />
        </div>
      </div>
    </div>
  );
}

export function ZustandIsolationDiagram() {
  const [pulseIdx, setPulseIdx] = useState(0);
  const stores = ['Search', 'HUD', 'AI Chat', 'Route', 'Modal', 'Filter'];

  useEffect(() => {
    const id = setInterval(() => setPulseIdx((v) => (v + 1) % stores.length), 900);
    return () => clearInterval(id);
  }, [stores.length]);

  return (
    <div className="space-y-2.5 pt-1">
      <div className="grid grid-cols-3 gap-1.5">
        {stores.map((name, idx) => {
          const active = idx === pulseIdx;
          return (
            <div
              key={name}
              className={`px-1.5 py-1 rounded text-center text-[10px] font-mono border transition-colors duration-300 ${
                active
                  ? 'border-[#0284C7] bg-sky-50 text-[#0284C7] font-semibold'
                  : 'border-slate-200 bg-white text-slate-500'
              }`}
            >
              {name}
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-2 text-[9px] font-mono text-slate-400">
        <span className="flex-1 border-t border-dashed border-slate-300" />
        <span className="uppercase tracking-wider">Tách rời</span>
        <span className="flex-1 border-t border-dashed border-slate-300" />
      </div>

      <div className="flex items-center justify-between px-3 py-1.5 rounded bg-[#0F172A] text-[10.5px] font-mono">
        <span className="text-white font-semibold">Canvas 3D (WebGL)</span>
        <span className="text-[#38BDF8] font-bold whitespace-nowrap">0 Re-render</span>
      </div>
    </div>
  );
}

export function LazyWaterfallChart() {
  const rows = [
    { label: 'Core 3D + Map', left: '0%', width: '42%', color: 'bg-[#0284C7]', tag: '< 2 giây' },
    { label: 'AI Co-Pilot', left: '54%', width: '22%', color: 'bg-[#94A3B8]', tag: 'Khi mở' },
    { label: 'AR Compass', left: '66%', width: '20%', color: 'bg-[#94A3B8]/80', tag: 'Khi mở' },
    { label: '24 Module phụ', left: '78%', width: '22%', color: 'bg-[#CBD5E1]', tag: 'ssr: false' },
  ];

  return (
    <div className="space-y-2 pt-1 font-mono text-[10px]">
      {rows.map((r, i) => (
        <div key={r.label} className="grid grid-cols-[92px_1fr_58px] items-center gap-2">
          <span className="text-[#0F172A] font-medium truncate">{r.label}</span>
          <div className="relative h-2 rounded-sm bg-slate-100 overflow-hidden">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.6, delay: i * 0.1, ease: EASE_SMOOTH }}
              style={{ left: r.left, width: r.width, transformOrigin: 'left' }}
              className={`absolute inset-y-0 ${r.color}`}
            />
          </div>
          <span className={`text-right whitespace-nowrap ${i === 0 ? 'text-[#0284C7] font-bold' : 'text-slate-500'}`}>
            {r.tag}
          </span>
        </div>
      ))}
    </div>
  );
}

/* ============================================================================
   SLIDE 07 — PDR Drift & Re-Anchor 0,0 m Area Chart
   ============================================================================ */
export function Slide7PdrReAnchorChart({
  reAnchored,
  reAnchorCount,
}: {
  reAnchored: boolean;
  reAnchorCount: number;
}) {
  const driftPath = 'M 24 88 C 66 80, 102 64, 152 24 L 254 16';
  const snapPath = 'M 24 88 C 66 80, 102 64, 152 24 L 152 88 L 254 88';
  const driftArea = 'M 24 88 C 66 80, 102 64, 152 24 L 254 16 L 254 88 Z';
  const snapArea = 'M 24 88 C 66 80, 102 64, 152 24 L 152 88 L 254 88 Z';

  return (
    <div className="pointer-events-auto w-[340px] rounded-xl bg-[rgba(11,17,27,0.82)] backdrop-blur-md border border-white/[0.1] px-4 py-3">
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className="text-[9.5px] font-mono font-semibold tracking-wider uppercase text-[#94A3B8]">
          Khử sai số PDR bằng Re-Anchor
        </span>
        <span
          className={`text-[9.5px] font-mono font-bold whitespace-nowrap ${
            reAnchored ? 'text-[#38BDF8]' : 'text-[#F8FAFC]'
          }`}
        >
          {reAnchored ? '✓ 0,0 m' : 'Drift tích lũy'}
        </span>
      </div>

      <svg key={reAnchorCount} viewBox="0 0 270 104" className="w-full h-[94px] overflow-visible">
        {[24, 56, 88].map((y) => (
          <line
            key={y}
            x1="24"
            y1={y}
            x2="256"
            y2={y}
            stroke="rgba(148,163,184,0.16)"
            strokeDasharray="3 3"
          />
        ))}
        <text x="18" y="27" textAnchor="end" fill="#94A3B8" fontSize="8" fontFamily="monospace">
          4m
        </text>
        <text x="18" y="59" textAnchor="end" fill="#94A3B8" fontSize="8" fontFamily="monospace">
          2m
        </text>
        <text x="18" y="91" textAnchor="end" fill="#38BDF8" fontSize="8" fontFamily="monospace">
          0m
        </text>

        <path
          d={reAnchored ? snapArea : driftArea}
          fill={reAnchored ? 'rgba(56,189,248,0.14)' : 'rgba(148,163,184,0.14)'}
        />

        <motion.path
          d={reAnchored ? snapPath : driftPath}
          fill="none"
          stroke={reAnchored ? '#38BDF8' : '#94A3B8'}
          strokeWidth="2.2"
          initial={{ pathLength: 0.15 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.6, ease: EASE_SMOOTH }}
        />

        {reAnchored && (
          <>
            <line
              x1="152"
              y1="24"
              x2="152"
              y2="88"
              stroke="#38BDF8"
              strokeWidth="1.4"
              strokeDasharray="2 2"
            />
            <circle cx="152" cy="88" r="3.8" fill="#38BDF8" stroke="#F8FAFC" strokeWidth="1.2" />
            <text
              x="160"
              y="76"
              fill="#38BDF8"
              fontSize="9"
              fontWeight="700"
              fontFamily="monospace"
            >
              ✓ ĐÃ CHỐT · 0,0 m
            </text>
          </>
        )}

        <text x="140" y="102" textAnchor="middle" fill="#94A3B8" fontSize="8" fontFamily="monospace">
          Số bước chân (0,68m/bước · Corridor Snap) →
        </text>
      </svg>

      <div className="text-[9.5px] italic text-[#94A3B8]">
        * Đồ thị minh họa cơ chế — bấm “Chốt biển phòng” để kiểm chứng
      </div>
    </div>
  );
}

/* ============================================================================
   SLIDE 08 — 3-Tier AI Routing Funnel + 6 Rotating Key Chips
   ============================================================================ */
export function Slide8AiFunnelChart({
  fastPathActive,
}: {
  fastPathActive: boolean;
}) {
  const [activeKeyIdx, setActiveKeyIdx] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setActiveKeyIdx((v) => (v + 1) % 6), 700);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="pointer-events-auto space-y-2.5 text-xs">
      <div
        className={`rounded-xl px-4 py-3 backdrop-blur-md border transition-colors duration-300 ${
          fastPathActive
            ? 'bg-[rgba(11,17,27,0.88)] border-[#38BDF8]/70'
            : 'bg-[rgba(11,17,27,0.78)] border-white/[0.1]'
        }`}
      >
        <div className="flex items-center justify-between font-mono text-[10px] font-semibold">
          <span className="text-[#38BDF8]">TẦNG 1 · FAST-PATH (0 TOKEN)</span>
          <span className="text-[#F8FAFC] whitespace-nowrap">&lt;15 ms</span>
        </div>
        <div className="mt-2 mb-1.5 h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: fastPathActive ? '100%' : '82%' }}
            transition={{ duration: 0.55 }}
            className="h-full rounded-full bg-[#38BDF8]"
          />
        </div>
        <div className="text-[11.5px] text-[#94A3B8]">
          <code className="text-[#F8FAFC]">roomMatcher.ts</code> bắt trực tiếp câu tìm phòng / WC phổ biến.
        </div>
      </div>

      <div className="rounded-xl bg-[rgba(11,17,27,0.78)] backdrop-blur-md border border-white/[0.08] px-4 py-3">
        <div className="flex items-center justify-between font-mono text-[10px] font-semibold">
          <span className="text-[#F8FAFC]">TẦNG 2 · GROQ LLM</span>
          <span className="text-[#94A3B8]">Tool Calling JSON</span>
        </div>
        <div className="text-[11.5px] text-[#94A3B8] mt-1">
          Hội thoại tiếng Việt tự nhiên · Trả JSON điều khiển UI &amp; Camera.
        </div>
      </div>

      <div className="rounded-xl bg-[rgba(11,17,27,0.78)] backdrop-blur-md border border-white/[0.08] px-4 py-3 space-y-2">
        <div className="flex items-center justify-between font-mono text-[10px] font-semibold">
          <span className="text-[#F8FAFC]">TẦNG 3 · GEMINI VISION</span>
          <span className="text-[#94A3B8]">Xoay vòng 6 Key</span>
        </div>
        <div className="text-[11.5px] text-[#94A3B8]">
          Quét ảnh thời khóa biểu, bảng điểm GPA &amp; định vị hành lang (tránh 429).
        </div>
        <div className="flex items-center gap-1.5">
          {[1, 2, 3, 4, 5, 6].map((num, idx) => {
            const lit = idx === activeKeyIdx;
            return (
              <span
                key={num}
                className={`flex-1 py-0.5 text-center font-mono text-[9.5px] font-semibold rounded border transition-colors duration-300 ${
                  lit
                    ? 'bg-[#38BDF8]/18 border-[#38BDF8]/75 text-[#F8FAFC]'
                    : 'bg-white/[0.03] border-white/[0.08] text-[#94A3B8]'
                }`}
              >
                K{num}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   SLIDE 10 — Full 100% Filled Segmented Pass Bars
   ============================================================================ */
export function Slide10SegmentedPassBars() {
  const bars = [
    { label: 'VITEST UNIT SUITE', metric: '34 / 34 PASS', segments: 12, color: '#38BDF8' },
    { label: 'NEXT.JS PROD BUILD', metric: '33 / 33 ROUTES', segments: 12, color: '#38BDF8' },
    { label: 'MOBILE 375PX QA', metric: '0 px OVERLAP', segments: 12, color: '#F8FAFC' },
  ];

  return (
    <div className="pointer-events-auto grid grid-cols-1 md:grid-cols-3 gap-4 max-w-5xl">
      {bars.map((b) => (
        <div
          key={b.label}
          className="rounded-xl bg-[rgba(11,17,27,0.82)] backdrop-blur-md border border-white/[0.1] px-4 py-3 space-y-2"
          style={{ fontFamily: 'var(--font-keynote-mono), monospace' }}
        >
          <div className="flex items-center justify-between text-[10px]">
            <span className="text-[#94A3B8]">{b.label}</span>
            <span className="font-bold text-[#F8FAFC] whitespace-nowrap">{b.metric}</span>
          </div>
          <div className="grid grid-cols-12 gap-1">
            {Array.from({ length: b.segments }).map((_, segIdx) => (
              <span
                key={segIdx}
                className="h-2 rounded-[1px] block"
                style={{ backgroundColor: b.color }}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ============================================================================
   SLIDE 11 — Warm Dawn Horizontal Milestone Roadmap
   ============================================================================ */
export function Slide11HorizonRoadmap() {
  const milestones = [
    {
      tag: 'Hiện tại',
      title: '3DMapUTH v1',
      desc: '300 phòng CS1 & CS3 · 6 AI · /admin live',
      current: true,
    },
    {
      tag: 'Mốc 1',
      title: 'WebXR AR bám sàn',
      desc: 'Giảm thêm sai số PDR ở hành lang dài',
      current: false,
    },
    {
      tag: 'Mốc 2',
      title: 'CS2 & SSO lịch học',
      desc: 'Số hóa CS2 · nối tài khoản SV tự hiện phòng',
      current: false,
    },
    {
      tag: 'Mốc 3',
      title: 'Giọng nói STT / TTS',
      desc: 'Tìm đường rảnh tay bằng tiếng Việt tự nhiên',
      current: false,
    },
  ];

  return (
    <div className="pointer-events-auto relative pt-2 pb-1">
      <div className="hidden md:block absolute top-[20px] left-[4%] right-[4%] h-px bg-gradient-to-r from-[#FDE68A] via-white/45 to-white/25" />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 relative">
        {milestones.map((m, idx) => (
          <motion.div
            key={m.tag}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08 * idx, ease: EASE_SMOOTH }}
            className="flex flex-col items-start gap-2"
          >
            <div className="flex items-center gap-2">
              <span
                className={`w-4 h-4 rounded-full flex items-center justify-center border ${
                  m.current
                    ? 'bg-[#FDE68A] border-[#FDE68A]'
                    : 'bg-[#1B2838] border-white/55'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    m.current ? 'bg-[#1B2838]' : 'bg-[#F8FAFC]'
                  }`}
                />
              </span>
              <span className="text-[10.5px] font-mono font-bold tracking-wider uppercase text-[#FDE68A]">
                {m.tag}
              </span>
            </div>

            <div className="rounded-xl bg-[rgba(15,23,36,0.82)] backdrop-blur-md border border-white/[0.14] p-3 w-full">
              <div className="text-[13px] font-bold text-[#F8FAFC] leading-snug">{m.title}</div>
              <div className="text-[11px] text-slate-200/85 mt-0.5 leading-relaxed">{m.desc}</div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
