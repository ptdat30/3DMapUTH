'use client';

import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock, Flag, MessageSquare, Trash2 } from 'lucide-react';
import type { FeedbackCategory, FeedbackStatus, StudentFeedbackRecord } from '@/types/admin';

export interface FeedbackQueueTabProps {
  items: StudentFeedbackRecord[];
  onChanged: () => Promise<void>;
}

const CATEGORY_LABELS: Record<FeedbackCategory, string> = {
  wrong_location: 'Sai vị trí / phòng',
  room_facility: 'Sự cố CSVC',
  map_bug: 'Lỗi 3D / 2D',
  suggestion: 'Góp ý tính năng',
};

const STATUS_META: Record<FeedbackStatus, { label: string; cls: string }> = {
  new: { label: 'Mới tiếp nhận', cls: 'bg-rose-100 text-rose-700' },
  in_progress: { label: 'Đang kiểm tra', cls: 'bg-amber-100 text-amber-800' },
  resolved: { label: 'Đã khắc phục', cls: 'bg-emerald-100 text-emerald-700' },
};

export function FeedbackQueueTab({ items, onChanged }: FeedbackQueueTabProps) {
  const [filter, setFilter] = useState<'all' | FeedbackStatus>('all');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (filter === 'all') return items;
    return items.filter((i) => i.status === filter);
  }, [items, filter]);

  const updateItem = async (id: string, status: FeedbackStatus, adminNote?: string) => {
    setSavingId(id);
    try {
      await fetch('/api/admin/feedback', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status, adminNote }),
      });
      await onChanged();
    } finally {
      setSavingId(null);
    }
  };

  const deleteItem = async (id: string) => {
    setSavingId(id);
    try {
      await fetch(`/api/admin/feedback?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      await onChanged();
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'new', 'in_progress', 'resolved'] as const).map((st) => {
            const count =
              st === 'all' ? items.length : items.filter((i) => i.status === st).length;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setFilter(st)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  filter === st
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st === 'all' ? 'Tất cả' : STATUS_META[st].label} ({count})
              </button>
            );
          })}
        </div>
        <span className="text-xs text-slate-500">
          Sinh viên gửi báo cáo từ nút <strong>Báo lỗi bản đồ</strong> trong menu ứng dụng.
        </span>
      </div>

      {/* Queue Cards */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center text-xs text-slate-400">
          Không có báo cáo nào trong mục này.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const draftNote = noteDrafts[item.id] ?? item.adminNote ?? '';
            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold ${STATUS_META[item.status].cls}`}
                    >
                      {STATUS_META[item.status].label}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10.5px] font-bold">
                      <Flag className="w-3 h-3 inline mr-1 -mt-0.5" strokeWidth={1.75} />
                      {CATEGORY_LABELS[item.category]}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10.5px] font-bold uppercase">
                      {item.campus}
                      {item.buildingCode ? ` · ${item.buildingCode.replace(/^toa_/i, 'Tòa ')}` : ''}
                      {item.roomCode ? ` · ${item.roomCode}` : ''}
                    </span>
                    {item.isDemo && (
                      <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600 text-[10px] font-bold">
                        Demo
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-[11px] text-slate-400">
                    <Clock className="w-3 h-3" strokeWidth={1.75} />
                    <span>{new Date(item.createdAt).toLocaleString('vi-VN')}</span>
                    <button
                      type="button"
                      disabled={savingId === item.id}
                      onClick={() => void deleteItem(item.id)}
                      className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition cursor-pointer"
                      title="Xóa báo cáo"
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>

                <p className="text-sm font-medium text-slate-800 leading-relaxed">{item.message}</p>
                {item.contact && (
                  <p className="text-[11px] text-slate-500">Liên hệ SV: {item.contact}</p>
                )}

                <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center gap-2">
                  <div className="flex-1 min-w-[200px] relative">
                    <MessageSquare
                      className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2"
                      strokeWidth={1.75}
                    />
                    <input
                      type="text"
                      value={draftNote}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      placeholder="Ghi chú xử lý của Admin..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="flex items-center gap-1.5">
                    {(['new', 'in_progress', 'resolved'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        disabled={savingId === item.id}
                        onClick={() => void updateItem(item.id, st, draftNote)}
                        className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                          item.status === st
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                      >
                        {st === 'resolved' && (
                          <CheckCircle2 className="w-3 h-3 inline mr-1 -mt-0.5" strokeWidth={2} />
                        )}
                        {STATUS_META[st].label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
