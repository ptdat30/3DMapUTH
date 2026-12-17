'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Clock,
  ExternalLink,
  Globe,
  Loader2,
  MapPin,
  Newspaper,
  Pin,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import { getIosGlassClass, useEnvironmentStore } from '@/store/useEnvironmentStore';
import { useNavigationStore } from '@/store/useNavigationStore';
import type { UthLiveNewsResponse, UthNewsCategory } from '@/types/news';

export interface UthLiveNewsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAskAiAboutNews: (prompt: string) => void;
}

const CATEGORY_BADGES: Record<UthNewsCategory, { label: string; cls: string }> = {
  hoc_vu: { label: 'Học vụ', cls: 'bg-blue-500/15 text-blue-600 dark:text-sky-300 border-blue-500/25' },
  tuyen_sinh: { label: 'Tuyển sinh', cls: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/25' },
  su_kien: { label: 'Sự kiện', cls: 'bg-violet-500/15 text-violet-600 dark:text-violet-300 border-violet-500/25' },
  hoc_bong: { label: 'Học bổng', cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/25' },
  tin_truong: { label: 'Tin UTH', cls: 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/25' },
};

const QUICK_PORTALS = [
  { label: 'Thông báo chung', href: 'https://portal.ut.edu.vn/newfeeds/368' },
  { label: 'Portal SV', href: 'https://portal.ut.edu.vn' },
  { label: 'Học phí', href: 'https://payment.ut.edu.vn' },
  { label: 'Đào tạo', href: 'https://daotao.ut.edu.vn' },
];

export function UthLiveNewsModal({
  isOpen,
  onClose,
  onAskAiAboutNews,
}: UthLiveNewsModalProps) {
  const timeOfDay = useEnvironmentStore((s) => s.resolvedTimeOfDay);
  const setSelectedBuilding = useNavigationStore((s) => s.setSelectedBuilding);
  const isNight = timeOfDay === 'night';
  const glassSheet = getIosGlassClass(timeOfDay, 'sheet');

  const [filter, setFilter] = useState<'portal_latest' | 'portal_368' | 'uth_portal' | 'press'>('portal_latest');
  const [data, setData] = useState<UthLiveNewsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadNews = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/uth-live-news${forceRefresh ? '?refresh=1' : ''}`, {
        cache: 'no-store',
      });
      if (!res.ok) throw new Error('Không thể tải bảng tin lúc này.');
      const json = (await res.json()) as UthLiveNewsResponse;
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi kết nối máy chủ tin tức.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const lastFetchAttemptRef = useRef<number>(0);

  useEffect(() => {
    if (!isOpen) return;
    const now = Date.now();
    // Guard against refetch loops when offline (at most 1 automatic check every 30s)
    if (now - lastFetchAttemptRef.current < 30_000) return;
    const isStale =
      !data ||
      data.sourcesStatus.portalAiCount === 0 ||
      now - Date.parse(data.updatedAt) > 5 * 60 * 1000;
    if (!isStale) return;
    lastFetchAttemptRef.current = now;
    const timer = window.setTimeout(() => {
      void loadNews(data?.sourcesStatus.portalAiCount === 0);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [isOpen, data, loadNews]);

  const filteredItems = useMemo(() => {
    const items = data?.items ?? [];
    if (filter === 'portal_latest') {
      return items.filter((i) => i.sourceKind === 'admin' || i.sourceKind === 'uth_portal');
    }
    if (filter === 'portal_368') {
      return items.filter(
        (i) => i.sourceKind === 'admin' || (i.sourceKind === 'uth_portal' && i.portalCategoryId === 368)
      );
    }
    if (filter === 'uth_portal') {
      return items.filter(
        (i) => i.sourceKind === 'uth_portal' && (i.portalCategoryId === 419 || i.portalCategoryId === 418)
      );
    }
    return items.filter((i) => i.sourceKind === 'press');
  }, [data, filter]);

  const updatedLabel = useMemo(() => {
    if (!data?.updatedAt) return '';
    try {
      return new Date(data.updatedAt).toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  }, [data]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-slate-950/50 sm:backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 pointer-events-auto"
        >
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 30, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            style={{ willChange: 'transform' }}
            className={`${glassSheet} w-full sm:max-w-lg max-h-[88dvh] rounded-t-[30px] sm:rounded-[28px] flex flex-col overflow-hidden`}
          >
            {/* Header */}
            <div
              className={`px-5 pt-4 pb-3 border-b shrink-0 ${
                isNight ? 'border-slate-700/70' : 'border-slate-200/80'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-9 h-9 rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 text-white flex items-center justify-center shadow-sm shrink-0">
                    <Newspaper className="w-4.5 h-4.5" strokeWidth={1.75} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h2
                        className={`text-sm font-extrabold truncate ${
                          isNight ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        Tin mới UTH Tự động
                      </h2>
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 text-[9.5px] font-black">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        LIVE
                      </span>
                    </div>
                    <p className={`text-[11px] truncate ${isNight ? 'text-slate-400' : 'text-slate-500'}`}>
                      {updatedLabel
                        ? `Đồng bộ trực tiếp portal.ut.edu.vn lúc ${updatedLabel}`
                        : 'Ưu tiên Thông báo chung từ portal.ut.edu.vn'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={refreshing || loading}
                    onClick={() => void loadNews(true)}
                    title="Cập nhật tin mới nhất ngay"
                    className={`p-2 rounded-full transition active:scale-90 cursor-pointer disabled:opacity-50 ${
                      isNight
                        ? 'bg-slate-800 text-sky-300 hover:bg-slate-700'
                        : 'bg-slate-200/70 text-blue-700 hover:bg-slate-200'
                    }`}
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
                      strokeWidth={1.85}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Đóng bảng tin"
                    className={`p-2 rounded-full transition active:scale-90 cursor-pointer ${
                      isNight ? 'bg-slate-800 text-slate-300' : 'bg-slate-200/70 text-slate-500'
                    }`}
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={2} />
                  </button>
                </div>
              </div>

              {/* Filter Tabs (Prioritize Latest Official Notices across all Portal UTH categories) */}
              <div className="mt-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {(
                  [
                    { id: 'portal_latest', label: 'Mới nhất (Portal)' },
                    { id: 'portal_368', label: 'Thông báo chung' },
                    { id: 'uth_portal', label: 'Đào tạo & CTSV' },
                    { id: 'press', label: 'Báo chí UTH' },
                  ] as const
                ).map((tab) => {
                  const active = filter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setFilter(tab.id)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition cursor-pointer ${
                        active
                          ? isNight
                            ? 'bg-sky-400 text-slate-950'
                            : 'bg-slate-900 text-white'
                          : isNight
                            ? 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
                            : 'bg-slate-200/60 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* News List (keyed by active tab to guarantee fresh reconciliation & scroll reset) */}
            <div key={filter} className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3">
              {loading && !data ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2.5 text-center">
                  <Loader2 className="w-6 h-6 animate-spin text-blue-500" strokeWidth={1.75} />
                  <div className={`text-xs font-bold ${isNight ? 'text-slate-200' : 'text-slate-700'}`}>
                    Đang tự động quét tin mới nhất của UTH...
                  </div>
                  <p className={`text-[11px] ${isNight ? 'text-slate-400' : 'text-slate-500'}`}>
                    Tổng hợp tự động từ Cổng chính thức UTH &amp; Báo chí
                  </p>
                </div>
              ) : error ? (
                <div className="py-10 text-center space-y-2">
                  <p className="text-xs font-semibold text-rose-500">{error}</p>
                  <button
                    type="button"
                    onClick={() => void loadNews(true)}
                    className="px-4 py-1.5 rounded-full bg-blue-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Thử tải lại
                  </button>
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  Chưa có bản tin nào trong mục này. Bấm nút làm mới ở góc trên để cập nhật ngay.
                </div>
              ) : (
                filteredItems.map((item, idx) => {
                  const cat = CATEGORY_BADGES[item.category] ?? CATEGORY_BADGES.tin_truong;
                  return (
                    <article
                      key={`${filter}_${item.id}_${idx}`}
                      className={`rounded-2xl p-3.5 border transition ${
                        isNight
                          ? 'bg-slate-900/75 border-slate-700/80'
                          : 'bg-white/90 border-slate-200/80 shadow-2xs'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {item.isPinned && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold">
                              <Pin className="w-2.5 h-2.5" strokeWidth={2} />
                              Ghim
                            </span>
                          )}
                          {item.isNew && !item.isPinned && (
                            <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[9.5px] font-black uppercase tracking-wide">
                              Mới
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${cat.cls}`}
                          >
                            {cat.label}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 text-[10.5px] font-semibold ${
                              isNight ? 'text-sky-300' : 'text-blue-700'
                            }`}
                          >
                            <Globe className="w-3 h-3" strokeWidth={1.75} />
                            {item.sourceName}
                          </span>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-semibold ${
                            isNight ? 'text-slate-400' : 'text-slate-500'
                          }`}
                        >
                          <Clock className="w-2.5 h-2.5" strokeWidth={1.75} />
                          {item.publishedLabel}
                        </span>
                      </div>

                      <h3
                        className={`text-[13px] font-extrabold leading-snug ${
                          isNight ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        {item.title}
                      </h3>

                      <p
                        className={`text-[11.5px] leading-relaxed mt-1 ${
                          isNight ? 'text-slate-300' : 'text-slate-600'
                        }`}
                      >
                        {item.summary}
                      </p>

                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold transition"
                        >
                          <ExternalLink className="w-3 h-3" strokeWidth={1.75} />
                          <span>Đọc bài gốc</span>
                        </a>

                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onAskAiAboutNews(
                              `Tóm tắt giúp mình thông tin liên quan đến tin UTH này và cho biết nếu cần liên hệ trực tiếp thì đến phòng/tòa nào: "${item.title}"`
                            );
                          }}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                            isNight
                              ? 'bg-slate-800 text-sky-300 hover:bg-slate-700'
                              : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                          }`}
                        >
                          <Sparkles className="w-3 h-3" strokeWidth={1.75} />
                          <span>Hỏi AI</span>
                        </button>

                        {item.buildingCode && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedBuilding(item.buildingCode!);
                              onClose();
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-[11px] font-bold transition cursor-pointer"
                          >
                            <MapPin className="w-3 h-3" strokeWidth={1.75} />
                            <span>
                              Xem {item.buildingCode.replace(/^toa_/i, 'Tòa ').toUpperCase()}
                            </span>
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>

            {/* Quick Official UTH Portals Footer */}
            <div
              className={`px-4 py-2.5 border-t shrink-0 flex items-center gap-1.5 overflow-x-auto no-scrollbar ${
                isNight ? 'border-slate-700/70 bg-slate-900/60' : 'border-slate-200/80 bg-slate-50/80'
              }`}
            >
              <span className={`text-[10.5px] font-bold shrink-0 ${isNight ? 'text-slate-400' : 'text-slate-500'}`}>
                Cổng UTH:
              </span>
              {QUICK_PORTALS.map((p) => (
                <a
                  key={p.href}
                  href={p.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold shrink-0 transition ${
                    isNight
                      ? 'bg-slate-800 text-sky-300 hover:bg-slate-700'
                      : 'bg-white text-blue-700 border border-slate-200 hover:bg-blue-50'
                  }`}
                >
                  <span>{p.label}</span>
                  <ExternalLink className="w-2.5 h-2.5" strokeWidth={1.75} />
                </a>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
