'use client';

import React, { useState, useEffect } from 'react';
import { useTwinStore } from '@/store/useTwinStore';
import { BuildingRankChart } from '@/components/charts/BuildingRankChart';
import { IssueTreemapChart } from '@/components/charts/IssueTreemapChart';
import { Search, ChevronLeft, ChevronRight, BarChart3, X } from 'lucide-react';

const STATUS_FILTER_OPTIONS = [
  { id: 'ALL', label: 'Tất cả' },
  { id: 'CRITICAL', label: 'Cấp bách' },
  { id: 'POOR', label: 'Kém' },
  { id: 'FAIR', label: 'TB' },
  { id: 'GOOD', label: 'Tốt' },
  { id: 'EXCELLENT', label: 'Xuất sắc' },
] as const;

export function LeftAnalyticsDock() {
  const [isCollapsed, setIsCollapsed] = useState(true);

  // Auto-expand ONLY on wide desktop screens (>= 1280px) so 3D viewport stays wide open on laptops/phones
  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth >= 1280) {
      const raf = requestAnimationFrame(() => setIsCollapsed(false));
      return () => cancelAnimationFrame(raf);
    }
  }, []);

  const searchQuery = useTwinStore((state) => state.searchQuery);
  const setSearchQuery = useTwinStore((state) => state.setSearchQuery);
  const statusFilter = useTwinStore((state) => state.statusFilter);
  const setStatusFilter = useTwinStore((state) => state.setStatusFilter);

  return (
    <>
      {/* Mobile / Tablet Floating Pill Button */}
      {isCollapsed && (
        <button
          type="button"
          onClick={() => setIsCollapsed(false)}
          className="xl:hidden fixed bottom-[76px] md:bottom-[104px] left-2.5 z-30 flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-slate-900/95 border border-slate-700 text-slate-100 shadow-xl font-bold text-[11px] sm:text-xs active:scale-95 cursor-pointer"
        >
          <BarChart3 className="w-3.5 h-3.5 text-cyan-400 shrink-0" strokeWidth={1.75} />
          <span>Xếp hạng</span>
        </button>
      )}

      {/* Mobile / Tablet Backdrop */}
      {!isCollapsed && (
        <div
          onClick={() => setIsCollapsed(true)}
          className="xl:hidden fixed inset-0 z-35 bg-black/60 pointer-events-auto"
        />
      )}

      <aside
        className={`fixed z-40 pointer-events-auto transition-transform duration-300 ease-out select-none flex ${
          isCollapsed ? '-translate-x-[120%] xl:-translate-x-[312px]' : 'translate-x-0'
        } inset-x-2.5 top-[62px] bottom-3 max-w-md mx-auto xl:inset-x-auto xl:top-[64px] xl:left-3 xl:bottom-[106px] xl:max-w-none`}
      >
        {/* Dock Content */}
        <div className="w-full xl:w-[300px] h-full flex flex-col gap-2.5 p-2.5 rounded-2xl bg-slate-950/95 sm:backdrop-blur-md border border-slate-800 shadow-2xl overflow-y-auto">
          {/* Mobile / Tablet Header */}
          <div className="flex xl:hidden items-center justify-between pb-2 border-b border-slate-800 shrink-0">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-cyan-400" strokeWidth={1.75} />
              <span className="text-xs font-extrabold text-slate-100">Xếp hạng & Sự cố Tòa nhà</span>
            </div>
            <button
              type="button"
              onClick={() => setIsCollapsed(true)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Đóng</span>
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative w-full shrink-0">
            <Search
              className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tòa nhà, mã AP..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700/90 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>

          {/* Filter Pills — Clean Flex-Wrap (Zero horizontal cutoff) */}
          <div className="flex flex-wrap items-center gap-1 text-[10px] shrink-0">
            {STATUS_FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={`px-2 py-0.5 rounded-full cursor-pointer transition-colors whitespace-nowrap font-semibold ${
                  statusFilter === opt.id
                    ? 'bg-cyan-500 text-slate-950 font-extrabold'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Building Health Ranking */}
          <BuildingRankChart />

          {/* Issue Root-Cause Breakdown */}
          <IssueTreemapChart />
        </div>

        {/* Desktop Collapse Handle */}
        <button
          type="button"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="hidden xl:flex self-center ml-1 p-1.5 rounded-r-xl bg-slate-900/95 border border-l-0 border-slate-700 text-slate-300 hover:text-cyan-400 shadow-lg cursor-pointer"
          title={isCollapsed ? 'Mở thanh phân tích' : 'Thu gọn thanh phân tích'}
        >
          {isCollapsed ? (
            <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
          ) : (
            <ChevronLeft className="w-4 h-4" strokeWidth={1.75} />
          )}
        </button>
      </aside>
    </>
  );
}
