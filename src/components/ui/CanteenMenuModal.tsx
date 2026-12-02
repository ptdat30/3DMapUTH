'use client';

import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Coffee,
  Compass,
  Minus,
  Plus,
  RotateCcw,
  Search,
  ShoppingBag,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';
import {
  CANTEEN_INFO,
  CANTEEN_MENU_SECTIONS,
  type CanteenMainGroup,
  type CanteenMenuItem,
} from '@/data/canteenMenu';
import { getIosGlassClass, useEnvironmentStore } from '@/store/useEnvironmentStore';

export interface CanteenMenuModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateToCanteen: () => void;
}

function formatVnd(amount: number): string {
  return `${amount.toLocaleString('vi-VN')}đ`;
}

export function CanteenMenuModal({
  isOpen,
  onClose,
  onNavigateToCanteen,
}: CanteenMenuModalProps) {
  const timeOfDay = useEnvironmentStore((s) => s.resolvedTimeOfDay);
  const isNight = timeOfDay === 'night';
  const glassSheet = getIosGlassClass(timeOfDay, 'sheet');

  const [mainGroup, setMainGroup] = useState<CanteenMainGroup>('food');
  const [selectedSectionId, setSelectedSectionId] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [takeaway, setTakeaway] = useState(false);

  const allItemsById = useMemo(() => {
    const map = new Map<string, CanteenMenuItem>();
    for (const sec of CANTEEN_MENU_SECTIONS) {
      for (const item of sec.items) {
        map.set(item.id, item);
      }
    }
    return map;
  }, []);

  const groupSections = useMemo(
    () => CANTEEN_MENU_SECTIONS.filter((s) => s.group === mainGroup),
    [mainGroup]
  );

  const visibleSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base =
      selectedSectionId === 'all'
        ? groupSections
        : groupSections.filter((s) => s.id === selectedSectionId);

    if (!q) return base;
    return base
      .map((sec) => ({
        ...sec,
        items: sec.items.filter(
          (it) =>
            it.name.toLowerCase().includes(q) ||
            it.priceLabel.toLowerCase().includes(q)
        ),
      }))
      .filter((sec) => sec.items.length > 0);
  }, [groupSections, selectedSectionId, query]);

  const { totalCount, totalVnd } = useMemo(() => {
    let count = 0;
    let sum = 0;
    for (const [id, qty] of Object.entries(cart)) {
      if (qty <= 0) continue;
      const item = allItemsById.get(id);
      if (!item) continue;
      count += qty;
      sum += item.basePriceVnd * qty;
    }
    if (takeaway && count > 0) {
      sum += CANTEEN_INFO.takeawayFeeVnd;
    }
    return { totalCount: count, totalVnd: sum };
  }, [cart, allItemsById, takeaway]);

  const updateQty = (id: string, delta: number) => {
    setCart((prev) => {
      const next = (prev[id] ?? 0) + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: next };
    });
  };

  const handleGroupSwitch = (nextGroup: CanteenMainGroup) => {
    setMainGroup(nextGroup);
    setSelectedSectionId('all');
  };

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
            className={`${glassSheet} w-full sm:max-w-lg max-h-[89dvh] rounded-t-[30px] sm:rounded-[28px] flex flex-col overflow-hidden`}
          >
            {/* Header */}
            <div
              className={`px-5 pt-4 pb-3 border-b shrink-0 ${
                isNight ? 'border-slate-700/70' : 'border-slate-200/80'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-9 h-9 rounded-2xl bg-gradient-to-br from-orange-400 to-red-500 text-white flex items-center justify-center shadow-sm shrink-0">
                    <Utensils className="w-4.5 h-4.5" strokeWidth={1.75} />
                  </span>
                  <div className="min-w-0">
                    <h2
                      className={`text-sm font-extrabold truncate ${
                        isNight ? 'text-white' : 'text-slate-900'
                      }`}
                    >
                      Thực đơn Căn tin UTH
                    </h2>
                    <p
                      className={`text-[11px] truncate ${
                        isNight ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      Tầng Trệt Tòa F · {CANTEEN_INFO.lunchHoursNote}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Đóng thực đơn căn tin"
                  className={`p-2 rounded-full transition active:scale-90 cursor-pointer shrink-0 ${
                    isNight ? 'bg-slate-800 text-slate-300' : 'bg-slate-200/70 text-slate-500'
                  }`}
                >
                  <X className="w-3.5 h-3.5" strokeWidth={2} />
                </button>
              </div>

              {/* Food vs Drinks Switch + Search */}
              <div className="mt-3 flex items-center gap-2">
                <div
                  className={`flex p-0.5 rounded-xl shrink-0 ${
                    isNight ? 'bg-slate-800/90' : 'bg-slate-200/70'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleGroupSwitch('food')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] text-xs font-bold transition cursor-pointer ${
                      mainGroup === 'food'
                        ? isNight
                          ? 'bg-orange-400 text-slate-950 shadow-xs'
                          : 'bg-white text-slate-900 shadow-xs'
                        : isNight
                          ? 'text-slate-300'
                          : 'text-slate-600'
                    }`}
                  >
                    <Utensils className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span>Đồ ăn</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGroupSwitch('drinks')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] text-xs font-bold transition cursor-pointer ${
                      mainGroup === 'drinks'
                        ? isNight
                          ? 'bg-sky-400 text-slate-950 shadow-xs'
                          : 'bg-white text-slate-900 shadow-xs'
                        : isNight
                          ? 'text-slate-300'
                          : 'text-slate-600'
                    }`}
                  >
                    <Coffee className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span>Đồ uống</span>
                  </button>
                </div>

                <div className="relative flex-1 min-w-0">
                  <Search
                    className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2"
                    strokeWidth={1.75}
                  />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Tìm món... (VD: cơm chay, trà sữa)"
                    className={`w-full pl-8 pr-2.5 py-1.5 rounded-xl text-xs border focus:outline-none focus:ring-2 focus:ring-orange-400 ${
                      isNight
                        ? 'bg-slate-900/80 border-slate-700 text-white placeholder:text-slate-500'
                        : 'bg-white/90 border-slate-200 text-slate-900 placeholder:text-slate-400'
                    }`}
                  />
                </div>
              </div>

              {/* Sub-category Pills */}
              <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                <button
                  type="button"
                  onClick={() => setSelectedSectionId('all')}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition shrink-0 cursor-pointer ${
                    selectedSectionId === 'all'
                      ? isNight
                        ? 'bg-slate-100 text-slate-950'
                        : 'bg-slate-900 text-white'
                      : isNight
                        ? 'bg-slate-800/80 text-slate-300'
                        : 'bg-slate-200/60 text-slate-600'
                  }`}
                >
                  Tất cả
                </button>
                {groupSections.map((sec) => {
                  const active = selectedSectionId === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => setSelectedSectionId(sec.id)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition shrink-0 cursor-pointer ${
                        active
                          ? isNight
                            ? 'bg-slate-100 text-slate-950'
                            : 'bg-slate-900 text-white'
                          : isNight
                            ? 'bg-slate-800/80 text-slate-300'
                            : 'bg-slate-200/60 text-slate-600'
                      }`}
                    >
                      {sec.title}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Menu Items List */}
            <div
              key={`${mainGroup}_${selectedSectionId}`}
              className="flex-1 overflow-y-auto px-4 py-3.5 space-y-4"
            >
              {visibleSections.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  Không tìm thấy món phù hợp với &quot;{query}&quot;.
                </div>
              ) : (
                visibleSections.map((sec) => (
                  <section key={sec.id} className="space-y-2">
                    <div className="flex items-baseline justify-between gap-2 px-1">
                      <h3
                        className={`text-xs font-extrabold uppercase tracking-wide ${
                          isNight ? 'text-amber-300' : 'text-orange-700'
                        }`}
                      >
                        {sec.title}
                      </h3>
                      {sec.subtitle && (
                        <span
                          className={`text-[10.5px] truncate ${
                            isNight ? 'text-slate-400' : 'text-slate-500'
                          }`}
                        >
                          {sec.subtitle}
                        </span>
                      )}
                    </div>

                    <div
                      className={`rounded-2xl border divide-y overflow-hidden ${
                        isNight
                          ? 'bg-slate-900/75 border-slate-700/80 divide-slate-800'
                          : 'bg-white/90 border-slate-200/80 divide-slate-100 shadow-2xs'
                      }`}
                    >
                      {sec.items.map((item) => {
                        const qty = cart[item.id] ?? 0;
                        return (
                          <div
                            key={item.id}
                            className="px-3.5 py-2.5 flex items-center justify-between gap-2.5"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span
                                  className={`text-[13px] font-bold ${
                                    isNight ? 'text-slate-100' : 'text-slate-900'
                                  }`}
                                >
                                  {item.name}
                                </span>
                                {item.isPopular && (
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 text-[9.5px] font-extrabold">
                                    <Sparkles className="w-2.5 h-2.5" strokeWidth={2} />
                                    Hot
                                  </span>
                                )}
                                {item.isAddon && (
                                  <span
                                    className={`px-1.5 py-0.5 rounded-full text-[9.5px] font-bold ${
                                      isNight
                                        ? 'bg-slate-800 text-slate-400'
                                        : 'bg-slate-100 text-slate-500'
                                    }`}
                                  >
                                    Gọi thêm
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <span
                                className={`text-xs font-black tabular-nums ${
                                  isNight ? 'text-emerald-300' : 'text-emerald-700'
                                }`}
                              >
                                {item.priceLabel}
                              </span>

                              {qty > 0 ? (
                                <div className="inline-flex items-center gap-1 bg-orange-500/15 border border-orange-400/30 rounded-full p-0.5">
                                  <button
                                    type="button"
                                    onClick={() => updateQty(item.id, -1)}
                                    aria-label={`Giảm ${item.name}`}
                                    className="w-5 h-5 rounded-full bg-white text-slate-800 flex items-center justify-center shadow-2xs cursor-pointer active:scale-90"
                                  >
                                    <Minus className="w-3 h-3" strokeWidth={2.2} />
                                  </button>
                                  <span
                                    className={`text-[11px] font-black min-w-[16px] text-center ${
                                      isNight ? 'text-white' : 'text-slate-900'
                                    }`}
                                  >
                                    {qty}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => updateQty(item.id, 1)}
                                    aria-label={`Tăng ${item.name}`}
                                    className="w-5 h-5 rounded-full bg-orange-500 text-white flex items-center justify-center shadow-2xs cursor-pointer active:scale-90"
                                  >
                                    <Plus className="w-3 h-3" strokeWidth={2.2} />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => updateQty(item.id, 1)}
                                  aria-label={`Tính nhẩm thêm ${item.name}`}
                                  title="Thêm vào bảng tính nhẩm tiền"
                                  className={`w-6 h-6 rounded-full flex items-center justify-center transition active:scale-90 cursor-pointer ${
                                    isNight
                                      ? 'bg-slate-800 text-slate-300 hover:bg-orange-500 hover:text-white'
                                      : 'bg-slate-100 text-slate-600 hover:bg-orange-500 hover:text-white'
                                  }`}
                                >
                                  <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                ))
              )}

              <div
                className={`rounded-2xl px-3.5 py-2.5 text-[11px] space-y-0.5 ${
                  isNight
                    ? 'bg-slate-900/60 text-slate-400 border border-slate-800'
                    : 'bg-orange-50/70 text-orange-900/80 border border-orange-200/60'
                }`}
              >
                <div>• {CANTEEN_INFO.lunchHoursNote} · {CANTEEN_INFO.takeawayNote}</div>
                <div>• {CANTEEN_INFO.iceCupNote}</div>
                <div>• Bấm dấu <strong>+</strong> bên cạnh món để tính nhẩm tổng tiền nhanh trước khi gọi món.</div>
              </div>
            </div>

            {/* Footer: Combo Estimator + Direct 3D/2D Navigation to Canteen */}
            <div
              className={`px-4 py-3 border-t shrink-0 space-y-2.5 ${
                isNight ? 'border-slate-700/70 bg-slate-900/70' : 'border-slate-200/80 bg-white/80'
              }`}
            >
              {totalCount > 0 && (
                <div
                  className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-2xl border text-xs ${
                    isNight
                      ? 'bg-slate-800/90 border-slate-700 text-slate-100'
                      : 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <ShoppingBag className="w-4 h-4 text-emerald-500 shrink-0" strokeWidth={1.75} />
                    <span>
                      Dự tính ({totalCount} món):{' '}
                      <strong className="text-sm font-black">{formatVnd(totalVnd)}</strong>
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setTakeaway((prev) => !prev)}
                      className={`px-2 py-1 rounded-lg text-[10.5px] font-bold border transition cursor-pointer ${
                        takeaway
                          ? 'bg-orange-500 text-white border-orange-500'
                          : isNight
                            ? 'bg-slate-900 text-slate-300 border-slate-700'
                            : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      Mang về +2K
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCart({});
                        setTakeaway(false);
                      }}
                      title="Xóa nháp"
                      className={`p-1 rounded-lg cursor-pointer ${
                        isNight ? 'bg-slate-900 text-slate-400' : 'bg-white text-slate-500 border border-slate-200'
                      }`}
                    >
                      <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigateToCanteen();
                }}
                className="w-full py-2.5 px-4 rounded-2xl bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-sm transition active:scale-[0.98] cursor-pointer"
              >
                <Compass className="w-4 h-4" strokeWidth={1.85} />
                <span>Dẫn đường tới Căn tin (Tòa F · Cổng 2)</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
