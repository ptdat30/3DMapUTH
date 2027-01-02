'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  ChevronLeft,
  ChevronRight,
  Compass,
  Cpu,
  Crosshair,
  Database,
  ExternalLink,
  Grid,
  Images,
  Layers,
  Maximize2,
  Minimize2,
  Radar,
  Send,
  ShieldCheck,
  Sparkles,
  Wifi,
  X,
  Zap,
} from 'lucide-react';
import {
  AI_LASER_PRESETS,
  HKDN_EVIDENCE_ITEMS,
  type HkdnEvidenceGroup,
  KEYNOTE_SLIDES,
  TECH_PILLARS,
} from './keynoteData';
import { useKeynoteStore } from './useKeynoteStore';
import {
  GltfCompressionBarChart,
  LazyWaterfallChart,
  Slide10SegmentedPassBars,
  Slide11HorizonRoadmap,
  Slide2ForensicChart,
  Slide3RoomDonutChart,
  Slide4RadarChart,
  Slide5ArchitectureStage,
  Slide5ComplexityChart,
  Slide7PdrReAnchorChart,
  Slide8AiFunnelChart,
  ZustandIsolationDiagram,
} from './KeynoteCharts';

const EASE_CINEMATIC = [0.22, 1, 0.36, 1] as const;

function CleanReveal({
  children,
  delay = 0,
  className = '',
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ y: 16, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: -10, opacity: 0 }}
      transition={{ duration: 0.5, delay, ease: EASE_CINEMATIC }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function CountUpValue({
  target,
  suffix = '',
  durationMs = 900,
}: {
  target: number;
  suffix?: string;
  durationMs?: number;
}) {
  const [val, setVal] = useState(0);

  useEffect(() => {
    let raf = 0;
    let start: number | null = null;
    const tick = (now: number) => {
      if (start === null) start = now;
      const p = Math.max(0, Math.min((now - start) / durationMs, 1));
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs]);

  return (
    <span className="tabular-nums whitespace-nowrap">
      {val}
      {suffix}
    </span>
  );
}

/* Full-screen Evidence Lightbox for Chapter 6 Real Photos */
function EvidenceLightboxModal() {
  const activeEvidenceId = useKeynoteStore((s) => s.activeEvidenceId);
  const setActiveEvidenceId = useKeynoteStore((s) => s.setActiveEvidenceId);

  const activeIndex = activeEvidenceId
    ? HKDN_EVIDENCE_ITEMS.findIndex((item) => item.id === activeEvidenceId)
    : -1;
  const activeItem = activeIndex >= 0 ? HKDN_EVIDENCE_ITEMS[activeIndex] : null;

  useEffect(() => {
    if (!activeItem) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        const nextIdx = (activeIndex + 1) % HKDN_EVIDENCE_ITEMS.length;
        setActiveEvidenceId(HKDN_EVIDENCE_ITEMS[nextIdx].id);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        const prevIdx =
          (activeIndex - 1 + HKDN_EVIDENCE_ITEMS.length) %
          HKDN_EVIDENCE_ITEMS.length;
        setActiveEvidenceId(HKDN_EVIDENCE_ITEMS[prevIdx].id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeItem, activeIndex, setActiveEvidenceId]);

  const goPrev = () => {
    if (activeIndex < 0) return;
    const prevIdx =
      (activeIndex - 1 + HKDN_EVIDENCE_ITEMS.length) %
      HKDN_EVIDENCE_ITEMS.length;
    setActiveEvidenceId(HKDN_EVIDENCE_ITEMS[prevIdx].id);
  };

  const goNext = () => {
    if (activeIndex < 0) return;
    const nextIdx = (activeIndex + 1) % HKDN_EVIDENCE_ITEMS.length;
    setActiveEvidenceId(HKDN_EVIDENCE_ITEMS[nextIdx].id);
  };

  return (
    <AnimatePresence>
      {activeItem && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[90] bg-slate-950/92 backdrop-blur-md flex flex-col p-5 md:p-8"
          onClick={() => setActiveEvidenceId(null)}
        >
          <div
            className="max-w-6xl w-full mx-auto flex flex-col h-full gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header Bar */}
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[11px] font-mono">
                  <span className="px-2 py-0.5 rounded-full bg-[#38BDF8]/15 border border-[#38BDF8]/40 text-[#38BDF8] font-semibold whitespace-nowrap">
                    {activeItem.groupLabel}
                  </span>
                  <span className="text-slate-400 whitespace-nowrap">
                    {activeItem.figureCode} · {activeIndex + 1} / {HKDN_EVIDENCE_ITEMS.length}
                  </span>
                </div>
                <h3 className="text-lg md:text-xl font-bold text-[#F8FAFC] mt-1 truncate">
                  {activeItem.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setActiveEvidenceId(null)}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 px-4 py-2 text-xs font-semibold text-[#F8FAFC] cursor-pointer shrink-0 transition-colors"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
                <span>Đóng (Esc)</span>
              </button>
            </div>

            {/* Active Image Viewer */}
            <div className="relative flex-1 min-h-0 flex items-center justify-center rounded-2xl bg-slate-900/75 border border-white/10 p-3 md:p-4 overflow-hidden">
              <img
                src={activeItem.src}
                alt={activeItem.title}
                className="max-h-full max-w-full object-contain rounded-lg select-none"
              />

              <button
                type="button"
                onClick={goPrev}
                aria-label="Ảnh trước"
                className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-slate-950/80 hover:bg-slate-900 border border-white/20 text-[#F8FAFC] flex items-center justify-center cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-5 h-5" strokeWidth={1.5} />
              </button>

              <button
                type="button"
                onClick={goNext}
                aria-label="Ảnh tiếp theo"
                className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-slate-950/80 hover:bg-slate-900 border border-white/20 text-[#F8FAFC] flex items-center justify-center cursor-pointer transition-colors"
              >
                <ChevronRight className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>

            {/* Exact Verified Caption */}
            <p className="text-xs md:text-sm text-slate-300 leading-relaxed text-center max-w-4xl mx-auto">
              <strong className="text-[#F8FAFC] font-mono mr-1.5">
                {activeItem.figureCode}.
              </strong>
              {activeItem.caption}
            </p>

            {/* Horizontal Thumbnail Strip */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 justify-start md:justify-center">
              {HKDN_EVIDENCE_ITEMS.map((item) => {
                const isActive = item.id === activeItem.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveEvidenceId(item.id)}
                    title={`${item.figureCode}: ${item.title}`}
                    className={`relative shrink-0 w-20 h-12 rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                      isActive
                        ? 'border-[#38BDF8] opacity-100 scale-105'
                        : 'border-white/15 opacity-55 hover:opacity-90'
                    }`}
                  >
                    <img
                      src={item.src}
                      alt={item.figureCode}
                      className="w-full h-full object-cover"
                    />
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

/* Slide 02 — 07 chuyên đề & hoạt động thực tập bổ sung (Chương 6 — Nhóm 5) */
function ExternalInternshipSlide({ onNext }: { onNext: () => void }) {
  const setActiveEvidenceId = useKeynoteStore((s) => s.setActiveEvidenceId);

  const workstreams: Array<{
    code: string;
    title: string;
    owner: string;
    evidenceGroup?: HkdnEvidenceGroup;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    bullets: Array<{ label: string; detail: string }>;
  }> = [
    {
      code: '01 · BẢO MẬT & HẠ TẦNG MẠNG',
      title: 'NETOPS_ASSISTANT & tường lửa pfSense',
      owner: 'Huỳnh Phong Đạt · Nguyễn Nhật Nam',
      evidenceGroup: 'pfsense',
      icon: ShieldCheck,
      bullets: [
        {
          label: 'NETOPS_ASSISTANT (nhom5/security):',
          detail:
            'OpenSSL Test PKI, TLS 1.3 (5/5 PASS), quét secret T13 (0 vi phạm) & HTTPS SSE Proxy (7/7 PASS, +2.463 dòng).',
        },
        {
          label: 'VMware & pfSense 2.9.2:',
          detail:
            '2 vùng WAN/LAN (192.168.10.1/24), Firewall Rules theo Schedule, NAT Outbound, 500 logs & Traffic Graph.',
        },
      ],
    },
    {
      code: '02 · ERP DOANH NGHIỆP',
      title: 'Odoo 20 Enterprise — Quản lý Quán Cà phê',
      owner: 'Nguyễn Hữu Hoàng · Nguyễn Ngọc Tài',
      evidenceGroup: 'odoo',
      icon: Database,
      bullets: [
        {
          label: 'Nghiên cứu & đặc tả v2.0:',
          detail:
            'Đối chiếu Community vs Enterprise (11 nhóm tiêu chí), hoàn thiện báo cáo phân tích nghiệp vụ 38 trang.',
        },
        {
          label: 'Hạ tầng & liên thông 8 phân hệ:',
          detail:
            'PostgreSQL 17 & edu-coffeehouse.odoo.com, 16 sản phẩm/nguyên liệu, BOM 7 đồ uống, lệnh sản xuất MO.',
        },
        {
          label: 'Mua hàng & POS thực tế:',
          detail:
            '5 đơn mua (2.222.000 ₫, đúng hạn 100%) & 9 đơn POS (10 bàn, chốt ca Z Report 380.000 ₫ ngày 18/11/2026).',
        },
      ],
    },
    {
      code: '03 · TỰ ĐỘNG HÓA QA & TRÌNH CHIẾU',
      title: 'Virtual QA Office đa tác tử & Slidev v53',
      owner: 'Minh Hiếu · Minh Quân · Ngọc Tài · Nhật Nam',
      icon: Bot,
      bullets: [
        {
          label: 'Virtual QA Office (.qa-office/):',
          detail:
            '3 tác tử (QA Lead, SDET, Test Runner), khóa Read-Only src/ 100%, đạt 31/31 → 39/39 Vitest PASS.',
        },
        {
          label: 'Slidev v53.2.1 (presentation/):',
          detail:
            '12 slide động kèm 7 Vue components tương tác, biên dịch sạch 546 modules trong 2,02s.',
        },
      ],
    },
    {
      code: '04 · HOẠT ĐỘNG THỰC ĐỊA UTH',
      title: 'Thư viện, Robot OrionStar & Wi-Fi CS1',
      owner: 'Thực địa UTH (02/11 – 09/11/2026)',
      evidenceGroup: 'field',
      icon: Wifi,
      bullets: [
        {
          label: 'Thư viện UTH (02/11):',
          detail:
            'Quan sát quy trình VMICLIB (phân quyền, quét mã vạch mượn/trả & xử lý quá hạn tại quầy).',
        },
        {
          label: 'Robot OrionStar (06/11):',
          detail:
            'Kiểm thử nhận diện khuôn mặt, cảm ứng & giọng nói thủ tục SV → định hướng trợ lý ảo 3DMapUTH.',
        },
        {
          label: 'Đo Wi-Fi CS1 (09/11, Dãy C & F):',
          detail:
            '7/7 SV đo giờ cao điểm; mẫu Wi-Fi 5 đạt 71,0 / 74,6 Mbps, Ping 8 ms, UTH -61 dBm.',
        },
      ],
    },
  ];

  return (
    <motion.div
      key="s2-hkdn"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-4 w-full max-w-6xl mx-auto"
    >
      {/* Clean Header + Group 5 Metadata & Gallery CTA */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <CleanReveal>
            <h2 className="keynote-display text-3xl md:text-[2.6rem] font-black tracking-[-0.03em] leading-tight">
              <span className="text-[#0F172A]">Hoạt động bên ngoài </span>
              <span className="text-[#0284C7]">Học kỳ Doanh nghiệp</span>
            </h2>
          </CleanReveal>
          <p className="text-xs md:text-sm text-slate-600">
            Tổng hợp 07 chuyên đề &amp; hoạt động thực tập bổ sung của Nhóm 5 (Chương 6) — bấm ảnh minh chứng để phóng to
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
          <span className="px-3 py-1 rounded-full bg-white border border-slate-200 text-[#0F172A] shadow-sm whitespace-nowrap">
            Nhóm 5 · 7 SV
          </span>
          <span className="px-3 py-1 rounded-full bg-white border border-slate-200 text-slate-700 shadow-sm whitespace-nowrap">
            Trung tâm TT – Thư viện UTH
          </span>
          <button
            type="button"
            onClick={() => setActiveEvidenceId(HKDN_EVIDENCE_ITEMS[0].id)}
            className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0284C7] hover:bg-[#0369A1] text-white font-semibold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            <Images className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Xem minh chứng ({HKDN_EVIDENCE_ITEMS.length} ảnh)</span>
          </button>
        </div>
      </div>

      {/* 2x2 Architectural Light Mode Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
        {workstreams.map((ws) => {
          const Icon = ws.icon;
          const groupPhotos = ws.evidenceGroup
            ? HKDN_EVIDENCE_ITEMS.filter((item) => item.group === ws.evidenceGroup)
            : [];
          const previewPhotos = groupPhotos.slice(0, 3);
          return (
            <div
              key={ws.code}
              className="pointer-events-auto rounded-xl bg-white border border-slate-200 shadow-sm p-5 flex flex-col justify-between gap-3"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-[10px] font-mono font-bold tracking-wider uppercase text-[#0284C7]">
                      {ws.code}
                    </div>
                    <div className="text-[15.5px] font-bold text-[#0F172A] mt-0.5 leading-snug">
                      {ws.title}
                    </div>
                  </div>
                  <div className="w-9 h-9 rounded-lg bg-sky-50 border border-sky-200 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-[#0284C7]" strokeWidth={1.5} />
                  </div>
                </div>

                <ul className="space-y-2 text-[12px] text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                  {ws.bullets.map((b) => (
                    <li key={b.label} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0284C7] mt-[7px] shrink-0" />
                      <span>
                        <strong className="text-[#0F172A] font-semibold">{b.label}</strong>{' '}
                        {b.detail}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Card Footer: Owner + Clickable Evidence Thumbnails */}
              <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-3">
                <div className="text-[10.5px] font-mono text-slate-500 min-w-0 truncate">
                  <span className="text-slate-400 mr-1">Phụ trách:</span>
                  <span className="text-slate-700 font-medium">{ws.owner}</span>
                </div>

                {groupPhotos.length > 0 ? (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="flex items-center -space-x-1.5">
                      {previewPhotos.map((photo) => (
                        <button
                          key={photo.id}
                          type="button"
                          onClick={() => setActiveEvidenceId(photo.id)}
                          title={`${photo.figureCode}: ${photo.title}`}
                          className="w-8 h-6 rounded border border-white ring-1 ring-slate-200 overflow-hidden hover:z-10 hover:scale-110 transition-transform cursor-pointer bg-slate-100"
                        >
                          <img
                            src={photo.src}
                            alt={photo.figureCode}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveEvidenceId(groupPhotos[0].id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-sky-50 hover:bg-sky-100 border border-sky-200 text-[10.5px] font-semibold text-[#0284C7] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Images className="w-3 h-3" strokeWidth={1.5} />
                      <span>{groupPhotos.length} ảnh</span>
                    </button>
                  </div>
                ) : (
                  <span className="text-[10px] font-mono text-slate-400 whitespace-nowrap shrink-0">
                    Minh chứng qua repo
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Clean Bridge Strip Leading Into Web Project */}
      <div className="pointer-events-auto rounded-xl bg-[#0F172A] text-[#F8FAFC] px-5 py-3 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="text-xs md:text-[13px] leading-snug">
          <span className="text-[#38BDF8] font-mono font-bold mr-2">CHUYỂN TIẾP</span>
          Từ 07 chuyên đề an toàn mạng, ERP, tự động hóa QA và thực địa tại UTH, nhóm tập trung vào sản phẩm trọng tâm:{' '}
          <strong>3DMapUTH</strong>.
        </div>
        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#38BDF8]/15 border border-[#38BDF8]/50 hover:bg-[#38BDF8]/25 px-3.5 py-1.5 text-xs font-semibold text-[#F8FAFC] transition-colors cursor-pointer whitespace-nowrap"
        >
          <span>Vào báo cáo Web</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#38BDF8]" strokeWidth={1.5} />
        </button>
      </div>
    </motion.div>
  );
}

/* Slide 05 — Architectural Light Mode Comparison Column */
function LightComparisonColumn({
  title,
  highlight = false,
  badge,
  rows,
}: {
  title: string;
  highlight?: boolean;
  badge?: string;
  rows: Array<{ label: string; value: string; good?: boolean }>;
}) {
  return (
    <div
      className={`pointer-events-auto relative rounded-xl p-4 border shadow-sm flex flex-col ${
        highlight
          ? 'bg-sky-50/45 border-[#0284C7]/45'
          : 'bg-white border-slate-200'
      }`}
    >
      {highlight && (
        <span className="absolute inset-x-4 top-0 h-[2px] bg-[#0284C7] rounded-full" />
      )}
      <div className="flex items-center justify-between gap-1.5 pb-3 mb-3 border-b border-slate-200">
        <div className="text-sm font-bold tracking-tight text-[#0F172A]">{title}</div>
        {badge && (
          <span className="px-2 py-0.5 rounded bg-sky-100 border border-sky-300 text-[9px] font-mono font-bold text-[#0284C7] whitespace-nowrap">
            {badge}
          </span>
        )}
      </div>

      <div className="space-y-2.5 text-[11.5px] flex-1">
        {rows.map((r) => (
          <div
            key={r.label}
            className={`rounded-lg border px-3 py-2 ${
              highlight
                ? 'bg-white border-sky-200/70'
                : 'bg-slate-50 border-slate-200/70'
            }`}
          >
            <div className="text-[9.5px] text-slate-500 leading-tight">{r.label}</div>
            <div
              className={`font-semibold mt-0.5 leading-snug ${
                r.good ? 'text-[#0284C7]' : 'text-slate-700'
              }`}
            >
              {r.value}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* Slide 06 — Architectural Light Mode 3-Column Optimization Grid */
function LightOptimizationPillarsGrid() {
  return (
    <div className="pointer-events-auto w-full max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
      {TECH_PILLARS.map((item) => (
        <div
          key={item.id}
          className="rounded-xl p-5 bg-white border border-slate-200 shadow-sm flex flex-col justify-between gap-4"
        >
          <div className="space-y-2">
            <span className="text-[10px] font-mono font-bold tracking-wider uppercase text-[#0284C7]">
              {item.category}
            </span>
            <div className="text-base font-bold text-[#0F172A] leading-snug">
              {item.name}
            </div>
            <div className="text-2xl font-black text-[#0F172A] tracking-tight whitespace-nowrap">
              {item.headlineMetric}
            </div>
          </div>

          <div className="py-3 border-y border-slate-200">
            {item.id === 'gltf' && <GltfCompressionBarChart />}
            {item.id === 'zustand' && <ZustandIsolationDiagram />}
            {item.id === 'lazy' && <LazyWaterfallChart />}
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">{item.detail}</p>
        </div>
      ))}
    </div>
  );
}

/* Slide 09 — Clean Minimal Browser Window Frame */
function LiveDemoBrowserFrame() {
  const [step, setStep] = useState(0);
  const [useLiveIframe, setUseLiveIframe] = useState(false);

  const demoSteps = [
    {
      num: '01',
      label: 'Khám phá 3D',
      title: 'Sa bàn WebGL 3D CS1 & CS3 mượt 60 fps',
      image: '/keynote/campus-3d-route.png',
    },
    {
      num: '02',
      label: 'Tìm phòng AI',
      title: 'Trợ lý AI không gian & con trỏ điều khiển tự động',
      image: '/keynote/toa-c-2d.png',
    },
    {
      num: '03',
      label: 'Dẫn đường cổng',
      title: 'Thuật toán A* 12 cổng CS1 chọn lối vào gần nhất',
      image: '/keynote/campus-3d-route.png',
    },
    {
      num: '04',
      label: 'Mặt bằng 2D',
      title: 'Mặt bằng 2D từng tầng · 0 px chồng lấn trên 375px',
      image: '/keynote/toa-b-2d.png',
    },
  ];

  const cur = demoSteps[step];

  return (
    <div className="pointer-events-auto w-[86%] max-w-[1160px] mx-auto space-y-4">
      <div className="rounded-xl bg-[rgba(11,17,27,0.9)] backdrop-blur-md border border-white/[0.12] overflow-hidden shadow-[0_24px_70px_-20px_rgba(0,0,0,0.65)]">
        <div className="px-4 py-2.5 bg-[#0f172a] border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="w-2.5 h-2.5 rounded-full bg-white/20" />
              <span className="w-2.5 h-2.5 rounded-full bg-white/20" />
              <span className="w-2.5 h-2.5 rounded-full bg-white/20" />
            </div>
            <div className="rounded-md bg-white/[0.05] border border-white/[0.08] px-3 py-1 text-[11px] font-mono text-[#94A3B8] truncate">
              https://3-d-map-uth.vercel.app
              <span className="hidden sm:inline text-[#F8FAFC]/80"> — {cur.title}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] shrink-0">
            <button
              type="button"
              onClick={() => setUseLiveIframe(false)}
              className={`px-3 py-1 rounded-md border transition-colors cursor-pointer ${
                !useLiveIframe
                  ? 'bg-[#38BDF8]/15 border-[#38BDF8]/50 text-[#F8FAFC] font-semibold'
                  : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              Ảnh dự phòng
            </button>
            <button
              type="button"
              onClick={() => setUseLiveIframe(true)}
              className={`px-3 py-1 rounded-md border transition-colors cursor-pointer ${
                useLiveIframe
                  ? 'bg-[#38BDF8]/15 border-[#38BDF8]/50 text-[#F8FAFC] font-semibold'
                  : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              Live Web App
            </button>
            <a
              href="https://3-d-map-uth.vercel.app"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-3 py-1 rounded-md border border-white/[0.12] text-[#F8FAFC] hover:bg-white/[0.06] transition-colors"
            >
              <span>Mở Tab Mới</span>
              <ExternalLink className="w-3 h-3" strokeWidth={1.6} />
            </a>
          </div>
        </div>

        <div className="relative h-[400px] md:h-[445px] w-full bg-[#090d14]">
          {useLiveIframe ? (
            <iframe src="/" title="3DMapUTH Live Web App" className="w-full h-full border-0" />
          ) : (
            <img src={cur.image} alt={cur.title} className="w-full h-full object-cover object-center" />
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {demoSteps.map((s, idx) => {
          const active = idx === step;
          return (
            <button
              key={s.num}
              type="button"
              onClick={() => {
                setUseLiveIframe(false);
                setStep(idx);
              }}
              className={`rounded-xl px-4 py-2.5 border text-left transition-colors cursor-pointer flex items-center gap-3 ${
                active
                  ? 'bg-[rgba(15,23,42,0.88)] border-[#38BDF8]/65 text-[#F8FAFC]'
                  : 'bg-[rgba(15,23,42,0.58)] border-white/[0.08] text-[#94A3B8] hover:text-[#F8FAFC] hover:border-white/20'
              }`}
            >
              <span className={`font-mono text-xs font-bold ${active ? 'text-[#38BDF8]' : 'text-[#94A3B8]'}`}>
                {s.num}
              </span>
              <span className="text-xs md:text-[13px] font-semibold whitespace-nowrap">{s.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
   MAIN KEYNOTE HUD OVERLAY (Multi-Rhythm Dark ↔ Light ↔ Dawn + Split-Screen 12)
   ============================================================================ */
export function KeynoteHudOverlay({
  onToggleFullscreen,
}: {
  onToggleFullscreen: () => void;
}) {
  const slideIndex = useKeynoteStore((s) => s.slideIndex);
  const exploded2D = useKeynoteStore((s) => s.exploded2D);
  const reAnchored = useKeynoteStore((s) => s.reAnchored);
  const reAnchorCount = useKeynoteStore((s) => s.reAnchorCount);
  const activeLaser = useKeynoteStore((s) => s.activeLaser);
  const activeNodeId = useKeynoteStore((s) => s.activeNodeId);
  const simulateDbFail = useKeynoteStore((s) => s.simulateDbFail);
  const showOverview = useKeynoteStore((s) => s.showOverview);
  const isFullscreen = useKeynoteStore((s) => s.isFullscreen);

  const goTo = useKeynoteStore((s) => s.goTo);
  const next = useKeynoteStore((s) => s.next);
  const prev = useKeynoteStore((s) => s.prev);
  const toggleExploded2D = useKeynoteStore((s) => s.toggleExploded2D);
  const triggerReAnchor = useKeynoteStore((s) => s.triggerReAnchor);
  const setActiveLaser = useKeynoteStore((s) => s.setActiveLaser);
  const setActiveNodeId = useKeynoteStore((s) => s.setActiveNodeId);
  const triggerScan = useKeynoteStore((s) => s.triggerScan);
  const toggleSimulateDbFail = useKeynoteStore((s) => s.toggleSimulateDbFail);
  const toggleOverview = useKeynoteStore((s) => s.toggleOverview);

  const spec = KEYNOTE_SLIDES[slideIndex] ?? KEYNOTE_SLIDES[0];
  const isLightSlide = spec.theme === 'light';

  return (
    <>
      {/* Subtle Depth-of-Field Backdrop Dimmer for Dark 3D slides */}
      {spec.backdropDim > 0 && (
        <div
          className="pointer-events-none fixed inset-0 z-10 transition-all duration-700"
          style={{
            backgroundColor: `rgba(11, 17, 27, ${spec.backdropDim})`,
            backdropFilter: slideIndex === 9 ? 'blur(6px)' : 'none',
          }}
        />
      )}

      {/* Crisp solid Light Mode surface for Slides 02, 05 & 07 (zero grey bleed!) */}
      {isLightSlide && (
        <div className="pointer-events-none fixed inset-0 z-10 bg-[#F4F6F9]" />
      )}

      {/* Slide 12 Subtle top sky scrim for effortless title legibility at Dawn */}
      {slideIndex === 11 && (
        <div
          className="pointer-events-none fixed inset-x-0 top-0 h-44 z-10"
          style={{
            background:
              'linear-gradient(180deg, rgba(17,26,38,0.82) 0%, rgba(17,26,38,0.32) 60%, transparent 100%)',
          }}
        />
      )}

      {/* Slide 13 Clean 50/50 Split-Screen Left Solid Backdrop (Zero 3D bleeding behind text!) */}
      {slideIndex === 12 && (
        <div className="pointer-events-none fixed inset-y-0 left-0 w-1/2 bg-[#0B111B] border-r border-white/[0.08] z-10" />
      )}

      {/* Persistent Overlay Shell */}
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between px-8 py-5 md:px-12 md:py-6">
        {/* TOP BAR (Adapts seamlessly to Dark vs Light slides) */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {slideIndex === 0 ? (
              <div className="flex items-center gap-2.5 text-[11px] font-mono tracking-[0.12em] uppercase text-[#94A3B8]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8]" />
                <span>ĐH GTVT TP.HCM (UTH) · Trung tâm Thông tin – Thư viện</span>
              </div>
            ) : (
              <div
                className={`inline-flex items-center gap-2 rounded-full backdrop-blur-md px-3.5 py-1 text-[11px] font-medium border transition-colors ${
                  isLightSlide
                    ? 'bg-white/95 border-slate-200 text-[#0F172A] shadow-sm'
                    : 'bg-[rgba(11,17,27,0.72)] border-white/[0.1] text-[#F8FAFC]'
                }`}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: spec.accentHex }}
                />
                <span>{spec.chapter}</span>
              </div>
            )}
          </div>

          <div
            className="flex items-center gap-3 text-[11px] font-mono"
            style={
              slideIndex === 10
                ? { fontFamily: 'var(--font-keynote-mono), monospace' }
                : undefined
            }
          >
            <span
              className={`px-2.5 py-0.5 rounded-full border font-semibold tabular-nums transition-colors ${
                isLightSlide
                  ? 'bg-white border-slate-200 text-[#0F172A] shadow-sm'
                  : 'bg-[rgba(11,17,27,0.72)] border-white/[0.1] text-[#F8FAFC]'
              }`}
            >
              {String(slideIndex + 1).padStart(2, '0')} / {KEYNOTE_SLIDES.length}
            </span>
          </div>
        </header>

        {/* CENTER DYNAMIC SLIDE CONTENT */}
        <main className="flex-1 flex flex-col justify-center my-2 min-h-0">
          <>
            {/* SLIDE 01 — GIỚI THIỆU (Monumental Low-Angle Hero) */}
            {slideIndex === 0 && (
              <motion.div
                key="s1"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.12 } }}
                className="h-full flex flex-col justify-between py-2"
              >
                <div className="pt-2 md:pt-4 max-w-2xl space-y-4">
                  <CleanReveal>
                    <h1
                      className="keynote-display font-black tracking-[-0.035em] leading-[0.95]"
                      style={{ fontSize: 'clamp(4rem, 8.2vw, 7.6rem)' }}
                    >
                      <span className="text-[#F8FAFC]">3DMap</span>
                      <span className="text-[#38BDF8]">UTH</span>
                    </h1>
                  </CleanReveal>

                  <CleanReveal delay={0.1}>
                    <div className="text-base md:text-[1.15rem] text-[#E2E8F0] font-normal leading-relaxed max-w-xl">
                      Bản đồ số <strong className="font-semibold text-[#F8FAFC] whitespace-nowrap">WebGL 3D</strong> · Dẫn đường liên hoàn{' '}
                      <strong className="font-semibold text-[#F8FAFC] whitespace-nowrap">3D → 2D</strong> ·{' '}
                      <span className="whitespace-nowrap">
                        Trợ lý <strong className="font-semibold text-[#38BDF8]">AI không gian</strong>
                      </span>
                    </div>
                  </CleanReveal>

                  <CleanReveal delay={0.18}>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs md:text-sm text-[#94A3B8]">
                      <span>
                        Nhóm <strong className="text-[#F8FAFC] font-semibold">3DMapUTH (7 SV)</strong>
                      </span>
                      <span className="text-white/20">·</span>
                      <span>
                        GVHD: <strong className="text-[#F8FAFC] font-semibold">ThS. Đặng Nhân Cách</strong>
                      </span>
                    </div>
                  </CleanReveal>
                </div>

                <div className="flex items-end justify-between gap-6 pt-3">
                  <div className="flex items-center divide-x divide-white/15">
                    <div className="pr-6">
                      <div className="text-3xl md:text-4xl font-black text-[#F8FAFC] leading-none">
                        <CountUpValue target={300} />
                      </div>
                      <div className="text-[11px] text-[#94A3B8] mt-1.5 whitespace-nowrap">
                        Phòng (CS1 &amp; CS3)
                      </div>
                    </div>

                    <div className="px-6">
                      <div className="text-3xl md:text-4xl font-black text-[#F8FAFC] leading-none">
                        <CountUpValue target={23} />
                      </div>
                      <div className="text-[11px] text-[#94A3B8] mt-1.5 whitespace-nowrap">
                        Model 3D .glb
                      </div>
                    </div>

                    <div className="pl-6">
                      <div className="text-3xl md:text-4xl font-black text-[#38BDF8] leading-none whitespace-nowrap">
                        <CountUpValue target={22} suffix=" API" />
                      </div>
                      <div className="text-[11px] text-[#94A3B8] mt-1.5 whitespace-nowrap">
                        Backend · 6 AI Đa phương thức
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* SLIDE 02 — HOẠT ĐỘNG BÊN NGOÀI HỌC KỲ DOANH NGHIỆP (Từ PDF nhận xét & đánh giá) */}
            {slideIndex === 1 && <ExternalInternshipSlide onNext={next} />}

            {/* SLIDE 03 — BÀI TOÁN THỰC TẾ (Khe hành lang Tòa B & C) */}
            {slideIndex === 2 && (
              <motion.div
                key="s2"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full flex flex-col justify-between py-2"
              >
                <div className="max-w-xl space-y-2 rounded-xl bg-[rgba(11,17,27,0.52)] backdrop-blur-sm p-3 -ml-3 inline-block">
                  <CleanReveal>
                    <h2 className="keynote-display text-4xl md:text-5xl font-black tracking-[-0.03em] leading-[1.08]">
                      <span className="text-[#F8FAFC]">Vì sao GPS không đủ </span>
                      <span className="text-[#EF4444]">trong khuôn viên trường?</span>
                    </h2>
                  </CleanReveal>
                  <p className="text-xs text-slate-300">
                    Góc nhìn thực tế giữa dãy bê tông Tòa B &amp; Tòa C — nơi tín hiệu GPS bị che khuất
                  </p>
                </div>

                <Slide2ForensicChart />
              </motion.div>
            )}

            {/* SLIDE 04 — MỤC TIÊU & PHẠM VI (Top-Down 90° Masterplan) */}
            {slideIndex === 3 && (
              <motion.div
                key="s3"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full flex flex-col justify-between py-2"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="max-w-2xl">
                    <CleanReveal>
                      <h2 className="keynote-display text-4xl md:text-5xl font-black tracking-[-0.03em] leading-[1.08]">
                        <span className="text-[#F8FAFC]">Mục tiêu cốt lõi &amp; </span>
                        <span className="text-[#38BDF8]">Bản đồ quy hoạch CS1 – CS3</span>
                      </h2>
                    </CleanReveal>
                  </div>

                  <button
                    type="button"
                    onClick={triggerScan}
                    className="pointer-events-auto inline-flex items-center gap-2 rounded-xl px-4 py-2 bg-[rgba(11,17,27,0.78)] border border-white/[0.14] hover:border-[#38BDF8]/60 text-[#F8FAFC] text-xs font-semibold backdrop-blur-md transition-colors cursor-pointer shrink-0"
                  >
                    <Radar className="w-4 h-4 text-[#38BDF8]" strokeWidth={1.6} />
                    <span>Quét sóng Radar</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-end justify-between gap-8">
                  <div className="space-y-4 max-w-md">
                    {[
                      { num: '01', text: 'WebGL 3D trực quan — nhận diện ngay 11 tòa nhà' },
                      { num: '02', text: 'Dẫn đường 3D → Cổng → 2D liền mạch tới từng phòng' },
                      { num: '03', text: 'Trợ lý AI tiếng Việt & quét thời khóa biểu tự động' },
                    ].map((obj, idx) => (
                      <motion.div
                        key={obj.num}
                        initial={{ opacity: 0, x: -12 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.4, delay: 0.1 * idx }}
                        className="flex items-baseline gap-3.5 border-l-2 border-[#38BDF8]/70 pl-3.5 py-0.5"
                      >
                        <span className="font-mono text-base font-bold text-[#38BDF8] leading-none">
                          {obj.num}
                        </span>
                        <span className="text-[13px] font-medium text-[#F8FAFC] leading-snug">
                          {obj.text}
                        </span>
                      </motion.div>
                    ))}
                  </div>

                  <Slide3RoomDonutChart />
                </div>
              </motion.div>
            )}

            {/* SLIDE 05 — SO SÁNH GIẢI PHÁP (Architectural Light Mode #F4F6F9) */}
            {slideIndex === 4 && (
              <motion.div
                key="s4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-6 w-full max-w-6xl mx-auto"
              >
                <div className="flex items-end justify-between gap-4">
                  <CleanReveal>
                    <h2 className="keynote-display text-3xl md:text-[2.75rem] font-black tracking-[-0.03em] leading-tight">
                      <span className="text-[#0F172A]">So sánh giải pháp · </span>
                      <span className="text-[#0284C7] whitespace-nowrap">3DMapUTH vượt trội</span>
                    </h2>
                  </CleanReveal>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                  <div className="lg:col-span-7 grid grid-cols-3 gap-4 items-stretch">
                    <LightComparisonColumn
                      title="2D tĩnh / Giấy"
                      rows={[
                        { label: 'Không gian 3D & nhận diện tòa', value: '✗ Không có' },
                        { label: 'Chọn đúng cổng gần phòng', value: '✗ Không có' },
                        { label: 'Dẫn đường trong nhà từng tầng', value: '✗ Không có' },
                        { label: 'Trợ lý AI & cập nhật /admin', value: '✗ Phải vẽ lại' },
                      ]}
                    />
                    <LightComparisonColumn
                      title="Google Maps"
                      rows={[
                        { label: 'Không gian 3D & nhận diện tòa', value: '△ 1 ghim tâm tòa' },
                        { label: 'Chọn đúng cổng gần phòng', value: '✗ Không hỗ trợ' },
                        { label: 'Dẫn đường trong nhà từng tầng', value: '✗ Dừng ở cổng' },
                        { label: 'Trợ lý AI & cập nhật /admin', value: '✗ Không có AI' },
                      ]}
                    />
                    <LightComparisonColumn
                      title="3DMapUTH"
                      badge="ĐỀ XUẤT"
                      highlight
                      rows={[
                        { label: 'Không gian 3D & nhận diện tòa', value: '✓ 3D thật (23 .glb)', good: true },
                        { label: 'Chọn đúng cổng gần phòng', value: '✓ 12 cổng CS1 · A*', good: true },
                        { label: 'Dẫn đường trong nhà từng tầng', value: '✓ 2D từng tầng', good: true },
                        { label: 'Trợ lý AI & cập nhật /admin', value: '✓ AI + /admin', good: true },
                      ]}
                    />
                  </div>

                  <div className="lg:col-span-5">
                    <Slide4RadarChart />
                  </div>
                </div>
              </motion.div>
            )}

            {/* SLIDE 06 — KIẾN TRÚC HỆ THỐNG (Full-Screen Layered Stage, Zero 3D Backdrop!) */}
            {slideIndex === 5 && (
              <motion.div
                key="s5"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full flex flex-col justify-between py-2"
              >
                <div className="max-w-2xl">
                  <CleanReveal>
                    <h2 className="keynote-display text-4xl md:text-5xl font-black tracking-[-0.03em]">
                      <span className="text-[#F8FAFC]">Kiến trúc hệ thống </span>
                      <span className="text-[#38BDF8]">4 tầng</span>
                    </h2>
                  </CleanReveal>
                  <p className="text-xs text-[#94A3B8] mt-1">
                    Rê chuột hoặc bấm từng tầng để xem chi tiết · Nhấn “Thử ngắt DB” để kiểm chứng Auto-Fallback 0 ms
                  </p>
                </div>

                <Slide5ArchitectureStage
                  simulateDbFail={simulateDbFail}
                  activeNodeId={activeNodeId}
                  onSelectNode={setActiveNodeId}
                />

                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="pointer-events-auto inline-flex items-center gap-2 rounded-xl bg-[rgba(15,23,42,0.82)] backdrop-blur-md border border-white/[0.1] px-3.5 py-2 text-xs font-mono">
                      <span className="text-[#94A3B8]">Tối ưu ghép tuyến:</span>
                      <span className="line-through text-[#94A3B8]/80 whitespace-nowrap">
                        O(Q × R)
                      </span>
                      <span className="text-[#94A3B8]">→</span>
                      <span className="px-2 py-0.5 rounded bg-[#38BDF8]/15 border border-[#38BDF8]/40 text-[#38BDF8] font-bold whitespace-nowrap">
                        O(Q + R)
                      </span>
                    </div>

                    <div>
                      <button
                        type="button"
                        onClick={toggleSimulateDbFail}
                        className={`pointer-events-auto inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold border backdrop-blur-md transition-colors cursor-pointer ${
                          simulateDbFail
                            ? 'bg-[#F59E0B]/20 border-[#F59E0B] text-[#FDE68A]'
                            : 'bg-[rgba(15,23,42,0.82)] border-white/[0.14] text-[#F8FAFC] hover:border-[#38BDF8]/60'
                        }`}
                      >
                        <Zap
                          className={`w-3.5 h-3.5 ${simulateDbFail ? 'text-[#F59E0B]' : 'text-[#38BDF8]'}`}
                          strokeWidth={1.7}
                        />
                        <span className="whitespace-nowrap">
                          {simulateDbFail
                            ? 'DB Ngắt → Đang chạy RAM 0 ms (Bấm khôi phục DB)'
                            : 'Thử ngắt DB (Auto-Fallback 0 ms)'}
                        </span>
                      </button>
                    </div>
                  </div>

                  <Slide5ComplexityChart simulateDbFail={simulateDbFail} />
                </div>
              </motion.div>
            )}

            {/* SLIDE 07 — TỐI ƯU HIỆU NĂNG (Architectural Light Mode #F4F6F9) */}
            {slideIndex === 6 && (
              <motion.div
                key="s6"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-7 w-full"
              >
                <div className="text-center space-y-2">
                  <CleanReveal>
                    <h2 className="keynote-display text-4xl md:text-5xl font-black tracking-[-0.03em]">
                      <span className="text-[#0F172A]">Tối ưu hiệu năng </span>
                      <span className="text-[#0284C7] whitespace-nowrap">60 fps</span>
                    </h2>
                  </CleanReveal>
                  <p className="text-sm text-slate-600">
                    3 giải pháp kỹ thuật giúp toàn bộ 6 tòa 3D tải nhanh và mượt trên mạng di động 4G
                  </p>
                </div>

                <LightOptimizationPillarsGrid />
              </motion.div>
            )}

            {/* SLIDE 08 — DẪN ĐƯỜNG 3D → 2D (Axonometric Exploded View) */}
            {slideIndex === 7 && (
              <motion.div
                key="s7"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full flex flex-col justify-between py-2"
              >
                <div className="max-w-lg space-y-2.5">
                  <CleanReveal>
                    <h2 className="keynote-display text-4xl md:text-5xl font-black tracking-[-0.03em] leading-[1.08]">
                      <span className="text-[#F8FAFC]">Dẫn đường liên hoàn </span>
                      <span className="text-[#38BDF8] whitespace-nowrap">3D → 2D</span>
                    </h2>
                  </CleanReveal>

                  <div className="space-y-1.5 text-xs">
                    <div className="rounded-xl bg-[rgba(11,17,27,0.82)] backdrop-blur-md border border-white/[0.1] px-3.5 py-2 text-[#E2E8F0]">
                      <strong className="text-[#38BDF8]">Ngoài trời (3D):</strong> Affine 2D · Thuật toán A* (12 cổng CS1)
                    </div>
                    <div className="rounded-xl bg-[rgba(11,17,27,0.82)] backdrop-blur-md border border-white/[0.1] px-3.5 py-2 text-[#E2E8F0]">
                      <strong className="text-[#F8FAFC]">Trong nhà (2D):</strong> PDR 0,68m/bước · Corridor Snap · Re-Anchor{' '}
                      <strong className="text-[#38BDF8] whitespace-nowrap">0,0 m</strong>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={toggleExploded2D}
                      className={`pointer-events-auto inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold border backdrop-blur-md transition-colors cursor-pointer ${
                        exploded2D
                          ? 'bg-[#38BDF8]/18 border-[#38BDF8]/70 text-[#F8FAFC]'
                          : 'bg-[rgba(11,17,27,0.82)] border-white/[0.14] text-[#F8FAFC] hover:border-[#38BDF8]/60'
                      }`}
                    >
                      <Layers className="w-4 h-4 text-[#38BDF8]" strokeWidth={1.7} />
                      <span>{exploded2D ? 'Thu gọn mô hình 3D' : 'Mở mặt bằng 2D'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={triggerReAnchor}
                      className={`pointer-events-auto inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold border backdrop-blur-md transition-colors cursor-pointer ${
                        reAnchored
                          ? 'bg-[#38BDF8]/18 border-[#38BDF8]/70 text-[#F8FAFC]'
                          : 'bg-[rgba(11,17,27,0.82)] border-white/[0.14] text-[#F8FAFC] hover:border-[#38BDF8]/60'
                      }`}
                    >
                      <Crosshair className="w-4 h-4 text-[#38BDF8]" strokeWidth={1.7} />
                      <span className="whitespace-nowrap">
                        {reAnchored
                          ? '✓ Đã chốt biển phòng (0,0 m)'
                          : 'Chốt biển phòng (Re-Anchor → 0,0 m)'}
                      </span>
                    </button>
                  </div>

                  <Slide7PdrReAnchorChart
                    reAnchored={reAnchored}
                    reAnchorCount={reAnchorCount}
                  />
                </div>
              </motion.div>
            )}

            {/* SLIDE 09 — TRỢ LÝ AI (Accurate 2nd-floor East wing A204 + Clean Beacon) */}
            {slideIndex === 8 && (
              <motion.div
                key="s8"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full flex flex-col justify-between py-2"
              >
                <div className="max-w-md space-y-3">
                  <CleanReveal>
                    <h2 className="keynote-display text-4xl md:text-5xl font-black tracking-[-0.03em] leading-[1.08]">
                      <span className="text-[#F8FAFC]">Trợ lý </span>
                      <span className="text-[#38BDF8] whitespace-nowrap">AI không gian</span>
                    </h2>
                  </CleanReveal>

                  <Slide8AiFunnelChart fastPathActive={Boolean(activeLaser)} />
                </div>

                <div className="pointer-events-auto max-w-2xl w-full mx-auto rounded-xl bg-[rgba(11,17,27,0.82)] backdrop-blur-md border border-white/[0.1] p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-semibold text-[#94A3B8] mr-1">
                      <Sparkles className="w-3.5 h-3.5 text-[#38BDF8]" strokeWidth={1.6} />
                      THỬ ĐỊNH VỊ AI:
                    </span>
                    {AI_LASER_PRESETS.map((preset) => {
                      const isSel = activeLaser?.id === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setActiveLaser(preset)}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                            isSel
                              ? 'bg-[#38BDF8]/18 text-[#F8FAFC] border-[#38BDF8]/70'
                              : 'bg-white/[0.04] text-[#E2E8F0] border-white/[0.1] hover:border-[#38BDF8]/50 hover:text-[#F8FAFC]'
                          }`}
                        >
                          <Send className="w-3 h-3 text-[#38BDF8]" strokeWidth={1.7} />
                          <span>“{preset.prompt}”</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="rounded-lg bg-white/[0.03] border border-white/[0.06] px-4 py-2 text-xs text-[#E2E8F0] flex items-center justify-between gap-3">
                    <span>
                      {activeLaser ? (
                        <>
                          <strong className="text-[#38BDF8]">UTH AI:</strong> {activeLaser.response}
                        </>
                      ) : (
                        'Chọn một câu hỏi mẫu để hệ thống bắn tia định vị tới đúng tầng & cánh phòng bên trong Tòa A.'
                      )}
                    </span>
                    <Cpu className="w-4 h-4 text-[#94A3B8] shrink-0" strokeWidth={1.5} />
                  </div>
                </div>
              </motion.div>
            )}

            {/* SLIDE 10 — DEMO TRỰC TIẾP */}
            {slideIndex === 9 && (
              <motion.div
                key="s9"
                initial={{ opacity: 0, scale: 0.99 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="w-full"
              >
                <LiveDemoBrowserFrame />
              </motion.div>
            )}

            {/* SLIDE 11 — KIỂM THỬ & HIỆU NĂNG */}
            {slideIndex === 10 && (
              <motion.div
                key="s10"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full flex flex-col justify-between py-2"
              >
                <div className="max-w-xl">
                  <CleanReveal>
                    <h2 className="keynote-display text-4xl md:text-5xl font-black tracking-[-0.03em]">
                      <span className="text-[#F8FAFC]">Kiểm thử &amp; </span>
                      <span className="text-[#38BDF8]">Hiệu năng</span>
                    </h2>
                  </CleanReveal>
                  <div
                    className="text-xs text-[#94A3B8] mt-1.5"
                    style={{ fontFamily: 'var(--font-keynote-mono), monospace' }}
                  >
                    Vitest + Playwright QA tự động · Kiểm thử thực địa 08/12 tại CS1
                  </div>
                </div>

                <div className="space-y-5">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-5 max-w-5xl">
                    {[
                      {
                        val: <CountUpValue target={100} suffix="%" />,
                        label: 'Unit Test PASS',
                        sub: '34/34 bài kiểm thử Vitest',
                      },
                      {
                        val: <CountUpValue target={96} />,
                        label: 'Lighthouse Perf',
                        sub: '33/33 routes · 0 lỗi TS',
                      },
                      {
                        val: (
                          <span className="whitespace-nowrap">
                            &lt;<CountUpValue target={15} suffix=" ms" />
                          </span>
                        ),
                        label: 'AI Fast-Path',
                        sub: 'Auto-Fallback RAM: 0 ms',
                      },
                      {
                        val: <CountUpValue target={60} suffix=" fps" />,
                        label: 'WebGL Ổn định',
                        sub: '~4,0 MB / 6 tòa CS1',
                      },
                    ].map((m) => (
                      <div
                        key={m.label}
                        className="pointer-events-auto rounded-xl bg-[rgba(11,17,27,0.82)] backdrop-blur-md border border-white/[0.1] px-5 py-4 relative overflow-hidden"
                      >
                        <span className="absolute inset-x-0 top-0 h-[2px] bg-[#38BDF8]" />
                        <div className="text-4xl md:text-5xl font-black text-[#F8FAFC] tracking-tight leading-none">
                          {m.val}
                        </div>
                        <div className="text-xs font-semibold text-[#38BDF8] mt-3">{m.label}</div>
                        <div className="text-[11px] text-[#94A3B8] mt-0.5">{m.sub}</div>
                      </div>
                    ))}
                  </div>

                  <Slide10SegmentedPassBars />
                </div>
              </motion.div>
            )}

            {/* SLIDE 12 — KẾT LUẬN & HƯỚNG PHÁT TRIỂN (True Warm Dawn, Clear Separation!) */}
            {slideIndex === 11 && (
              <motion.div
                key="s11"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full flex flex-col justify-between py-2"
              >
                <div className="space-y-2.5 max-w-5xl">
                  <CleanReveal>
                    <h2 className="keynote-display text-3xl md:text-[2.8rem] font-black tracking-[-0.03em] leading-[1.08]">
                      <span className="text-[#F8FAFC]">Kết luận &amp; </span>
                      <span className="text-[#FDE68A] whitespace-nowrap">Hướng phát triển</span>
                    </h2>
                  </CleanReveal>

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-100">
                    {[
                      '✓ 300 phòng CS1 & CS3',
                      '✓ Nén >99% · 60 fps',
                      '✓ 0 px overlap 375px',
                      '✓ 6 AI đa phương thức',
                      '✓ Quản trị /admin',
                      '✓ 34/34 Unit Test',
                    ].map((done) => (
                      <span key={done} className="font-medium whitespace-nowrap">
                        {done}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Positioned cleanly along the bottom — 6 buildings stay in the upper half! */}
                <Slide11HorizonRoadmap />
              </motion.div>
            )}

            {/* SLIDE 13 — CẢM ƠN & Q&A (Clean 50/50 Split-Screen, Zero Overlap!) */}
            {slideIndex === 12 && (
              <motion.div
                key="s12"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full grid grid-cols-2 items-center w-full"
              >
                {/* Left 50% — Solid #0B111B backdrop guaranteed behind every letter */}
                <div className="pr-10 md:pr-14 space-y-6">
                  <CleanReveal>
                    <h2 className="keynote-display text-5xl md:text-[3.4rem] font-black tracking-[-0.035em] leading-[1.05]">
                      <span className="text-[#F8FAFC]">Cảm ơn Quý Thầy Cô </span>
                      <span className="text-[#38BDF8]">đã lắng nghe</span>
                    </h2>
                  </CleanReveal>

                  <p className="text-sm md:text-base text-slate-300 max-w-md leading-relaxed">
                    Quý Thầy Cô có thể quét mã QR bên phải để trải nghiệm trực tiếp 3DMapUTH trên điện thoại. Nhóm rất mong nhận được góp ý và câu hỏi từ Hội đồng.
                  </p>

                  <div className="pt-4 border-t border-white/15 space-y-2 text-xs md:text-sm max-w-md">
                    <div className="font-semibold text-[#F8FAFC]">
                      Nhóm 3DMapUTH (7 SV) · Nhóm trưởng: Huỳnh Phong Đạt
                    </div>
                    <div className="text-[#94A3B8]">
                      GVHD: <strong className="text-[#F8FAFC]">ThS. Đặng Nhân Cách</strong>
                    </div>
                    <div className="pointer-events-auto flex flex-col gap-1 pt-1 font-mono text-xs text-[#38BDF8]">
                      <a
                        href="https://3-d-map-uth.vercel.app"
                        target="_blank"
                        rel="noreferrer"
                        className="hover:text-[#F8FAFC] underline underline-offset-4 w-fit"
                      >
                        https://3-d-map-uth.vercel.app
                      </a>
                      <a
                        href="https://github.com/ptdat30/3DMapUTH"
                        target="_blank"
                        rel="noreferrer"
                        className="hover:text-[#F8FAFC] underline underline-offset-4 w-fit"
                      >
                        https://github.com/ptdat30/3DMapUTH
                      </a>
                    </div>
                  </div>
                </div>

                {/* Right 50% — Clean White QR Card floating over Toa A */}
                <div className="flex justify-center items-center">
                  <div className="pointer-events-auto flex flex-col items-center gap-3">
                    <div className="relative p-5 rounded-xl bg-white shadow-[0_24px_60px_-15px_rgba(0,0,0,0.6)] overflow-hidden">
                      <img
                        src="/keynote/qr-3dmaputh.svg"
                        alt="QR Code 3DMapUTH"
                        className="w-48 h-48 block"
                      />
                      <motion.div
                        animate={{ top: ['10%', '90%', '10%'] }}
                        transition={{ duration: 3.0, repeat: Infinity, ease: 'easeInOut' }}
                        className="pointer-events-none absolute inset-x-4 h-px bg-[#38BDF8]"
                      />
                    </div>
                    <div className="text-center rounded-xl bg-[rgba(11,17,27,0.88)] backdrop-blur-md px-4 py-1.5 border border-white/[0.12]">
                      <div className="text-xs font-mono font-semibold text-[#F8FAFC]">
                        3-d-map-uth.vercel.app
                      </div>
                      <div className="text-[11px] text-[#94A3B8] mt-0.5">
                        Quét trải nghiệm trực tiếp · Không cần cài app
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </>
        </main>

        {/* BOTTOM TIMELINE & NAVIGATION (Adapts cleanly to Dark vs Light!) */}
        <footer className="flex items-end justify-between gap-4 pt-2">
          <div className="pointer-events-auto flex-1 max-w-2xl flex items-center gap-3">
            <div className="flex-1 flex items-center gap-1">
              {KEYNOTE_SLIDES.map((s, idx) => {
                const isCur = idx === slideIndex;
                const isPast = idx < slideIndex;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => goTo(idx)}
                    title={`${s.chapter}`}
                    className="group flex-1 py-2 cursor-pointer flex items-center"
                  >
                    <span
                      className="block w-full rounded-full transition-all duration-300"
                      style={{
                        height: isCur ? '4px' : isPast ? '2.5px' : '2px',
                        backgroundColor: isCur
                          ? spec.accentHex
                          : isPast
                            ? isLightSlide
                              ? '#64748B'
                              : 'rgba(148,163,184,0.55)'
                            : isLightSlide
                              ? '#CBD5E1'
                              : 'rgba(255,255,255,0.18)',
                      }}
                    />
                  </button>
                );
              })}
            </div>

            <div className="hidden lg:inline-flex items-center gap-2 text-[11px] font-medium whitespace-nowrap">
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: spec.accentHex }}
              />
              <span className={isLightSlide ? 'text-[#0F172A]' : 'text-[#F8FAFC]'}>
                {spec.chapter}
              </span>
            </div>
          </div>

          <div className="flex flex-col items-end gap-2">
            {slideIndex === 0 && (
              <div className="inline-flex items-center gap-1.5 text-[11px] text-[#94A3B8] whitespace-nowrap">
                <Compass className="w-3.5 h-3.5 text-[#38BDF8]" strokeWidth={1.5} />
                <span>Kéo chuột xoay 360°</span>
              </div>
            )}

            <div
              className={`pointer-events-auto inline-flex items-center gap-1 rounded-full backdrop-blur-md border px-2.5 py-1 transition-colors ${
                isLightSlide
                  ? 'bg-white/95 border-slate-200 text-[#0F172A] shadow-sm'
                  : 'bg-[rgba(11,17,27,0.82)] border-white/[0.12] text-[#F8FAFC]'
              }`}
            >
              <button
                type="button"
                onClick={prev}
                disabled={slideIndex <= 0}
                aria-label="Slide trước"
                title="Slide trước (←)"
                className={`w-7 h-7 rounded-full flex items-center justify-center disabled:opacity-30 cursor-pointer transition-colors ${
                  isLightSlide ? 'hover:bg-slate-100' : 'hover:bg-white/10'
                }`}
              >
                <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.7} />
              </button>
              <button
                type="button"
                onClick={next}
                disabled={slideIndex >= KEYNOTE_SLIDES.length - 1}
                aria-label="Slide tiếp theo"
                title="Slide tiếp theo (→ / Space)"
                className={`w-7 h-7 rounded-full flex items-center justify-center disabled:opacity-30 cursor-pointer transition-colors ${
                  isLightSlide ? 'hover:bg-slate-100' : 'hover:bg-white/10'
                }`}
              >
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.7} />
              </button>
              <span className={`w-px h-3.5 mx-0.5 ${isLightSlide ? 'bg-slate-200' : 'bg-white/15'}`} />
              <button
                type="button"
                onClick={toggleOverview}
                aria-label="Lưới xem nhanh 13 slide"
                title="Xem nhanh 13 slide (Phím G)"
                className={`w-7 h-7 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                  isLightSlide ? 'hover:bg-slate-100' : 'hover:bg-white/10'
                }`}
              >
                <Grid className="w-3.5 h-3.5" strokeWidth={1.6} />
              </button>
              <button
                type="button"
                onClick={onToggleFullscreen}
                aria-label="Toàn màn hình"
                title="Toàn màn hình (Fullscreen)"
                className={`w-7 h-7 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                  isLightSlide ? 'hover:bg-slate-100' : 'hover:bg-white/10'
                }`}
              >
                {isFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5" strokeWidth={1.6} />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" strokeWidth={1.6} />
                )}
              </button>
            </div>
          </div>
        </footer>
      </div>

      {/* SLIDE OVERVIEW GRID MODAL (Phím G) */}
      <AnimatePresence>
        {showOverview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#0b111b]/95 backdrop-blur-xl flex flex-col p-8 md:p-10"
            onClick={toggleOverview}
          >
            <div
              className="max-w-6xl w-full mx-auto flex flex-col h-full gap-5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-mono font-semibold tracking-wider text-[#38BDF8] uppercase">
                    3DMapUTH · Tổng quan 13 slide (Phím G)
                  </div>
                  <h3 className="text-2xl font-bold text-[#F8FAFC] mt-0.5">
                    Chọn nhanh nội dung thuyết trình
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={toggleOverview}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/15 px-4 py-2 text-xs font-semibold text-[#F8FAFC] cursor-pointer"
                >
                  <X className="w-4 h-4" strokeWidth={1.7} />
                  Đóng (Esc)
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5 overflow-y-auto pr-1">
                {KEYNOTE_SLIDES.map((s, idx) => {
                  const active = idx === slideIndex;
                  const isLightThumb = s.theme === 'light';
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        goTo(idx);
                        toggleOverview();
                      }}
                      className={`text-left rounded-xl p-4 border transition-colors cursor-pointer ${
                        isLightThumb
                          ? active
                            ? 'bg-white border-[#0284C7] text-[#0F172A]'
                            : 'bg-[#F4F6F9] border-slate-300 text-[#0F172A] hover:border-[#0284C7]'
                          : active
                            ? 'bg-[rgba(15,23,42,0.95)] border-[#38BDF8]/75 text-[#F8FAFC]'
                            : 'bg-[rgba(15,23,42,0.68)] border-white/[0.1] text-[#F8FAFC] hover:border-white/30'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-[10.5px] font-mono ${
                            isLightThumb ? 'text-slate-500' : 'text-[#94A3B8]'
                          }`}
                        >
                          {String(s.id).padStart(2, '0')}
                        </span>
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: s.accentHex }}
                        />
                      </div>
                      <div className="text-sm font-semibold mt-2">{s.shortTitle}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* EVIDENCE PHOTO LIGHTBOX MODAL (Slide 02 — Chương 6) */}
      <EvidenceLightboxModal />
    </>
  );
}
