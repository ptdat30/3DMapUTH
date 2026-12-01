'use client';

import React, { useMemo, useState } from 'react';
import { Check, DoorClosed, RotateCcw, Search, Wrench } from 'lucide-react';
import { MOCK_ROOMS } from '@/data/mockNavigationData';
import type { RoomOperationalStatus, RoomOverrideRecord } from '@/types/admin';

export interface RoomsCmsTabProps {
  overrides: RoomOverrideRecord[];
  prefillKeyword?: string;
  onClearPrefillKeyword?: () => void;
  onChanged: () => Promise<void>;
}

const STATUS_BADGE: Record<RoomOperationalStatus, { label: string; cls: string }> = {
  active: { label: 'Hoạt động', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  maintenance: { label: 'Bảo trì', cls: 'bg-amber-50 text-amber-800 border-amber-300' },
  closed: { label: 'Tạm đóng', cls: 'bg-rose-50 text-rose-700 border-rose-300' },
};

export function RoomsCmsTab({
  overrides,
  prefillKeyword,
  onClearPrefillKeyword,
  onChanged,
}: RoomsCmsTabProps) {
  const [campusFilter, setCampusFilter] = useState<'all' | 'cs1' | 'cs3'>('cs1');
  const [statusFilter, setStatusFilter] = useState<'all' | 'overridden'>('all');
  const [query, setQuery] = useState('');
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editStatus, setEditStatus] = useState<RoomOperationalStatus>('active');
  const [editKeywords, setEditKeywords] = useState('');
  const [editNote, setEditNote] = useState('');
  const [saving, setSaving] = useState(false);

  const overrideMap = useMemo(
    () => new Map(overrides.map((o) => [o.roomKey, o])),
    [overrides]
  );

  const rooms = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MOCK_ROOMS.filter((room) => {
      const c = (room.campus ?? 'cs1') as 'cs1' | 'cs3';
      if (campusFilter !== 'all' && c !== campusFilter) return false;
      const key = `${c}:${room.code.toUpperCase()}`;
      const ov = overrideMap.get(key);
      if (statusFilter === 'overridden' && !ov) return false;
      if (!q) return true;
      const hay = `${room.code} ${room.name} ${room.buildingName ?? ''} ${room.searchKeywords} ${ov?.extraKeywords ?? ''}`.toLowerCase();
      return hay.includes(q);
    }).slice(0, 80);
  }, [campusFilter, statusFilter, query, overrideMap]);

  const startEdit = (room: (typeof MOCK_ROOMS)[number]) => {
    const c = (room.campus ?? 'cs1') as 'cs1' | 'cs3';
    const key = `${c}:${room.code.toUpperCase()}`;
    const existing = overrideMap.get(key);
    setEditingKey(key);
    setEditStatus(existing?.status ?? 'active');
    const mergedKw = [existing?.extraKeywords, prefillKeyword]
      .filter(Boolean)
      .join(', ');
    setEditKeywords(mergedKw);
    setEditNote(existing?.note ?? '');
  };

  const saveEdit = async (room: (typeof MOCK_ROOMS)[number]) => {
    const c = (room.campus ?? 'cs1') as 'cs1' | 'cs3';
    setSaving(true);
    try {
      await fetch('/api/admin/rooms', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          campus: c,
          buildingCode: room.buildingCode ?? 'toa_a',
          roomCode: room.code,
          status: editStatus,
          extraKeywords: editKeywords.trim() || undefined,
          note: editNote.trim() || undefined,
        }),
      });
      setEditingKey(null);
      onClearPrefillKeyword?.();
      await onChanged();
    } finally {
      setSaving(false);
    }
  };

  const resetRoom = async (roomKey: string) => {
    setSaving(true);
    try {
      await fetch(`/api/admin/rooms?roomKey=${encodeURIComponent(roomKey)}`, {
        method: 'DELETE',
      });
      await onChanged();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {prefillKeyword && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
          <span>
            Đang chọn gắn từ khóa tìm không ra: <strong>&quot;{prefillKeyword}&quot;</strong>. Hãy tìm phòng tương ứng bên dưới rồi bấm <strong>Chỉnh sửa</strong>.
          </span>
          <button
            type="button"
            onClick={onClearPrefillKeyword}
            className="px-2.5 py-1 rounded-lg bg-amber-200/70 hover:bg-amber-200 text-amber-900 font-bold cursor-pointer"
          >
            Hủy chọn
          </button>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['cs1', 'cs3', 'all'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCampusFilter(c)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                campusFilter === c
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {c === 'all' ? 'Tất cả' : c.toUpperCase()}
            </button>
          ))}

          <button
            type="button"
            onClick={() =>
              setStatusFilter((prev) => (prev === 'all' ? 'overridden' : 'all'))
            }
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              statusFilter === 'overridden'
                ? 'bg-amber-500 text-white'
                : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
            }`}
          >
            Đã tùy chỉnh / Bảo trì ({overrides.length})
          </button>
        </div>

        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search
            className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
            strokeWidth={1.75}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm mã phòng, tên phòng, tòa..."
            className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Rooms Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200/70 flex items-center justify-between text-xs text-slate-500">
          <span>
            Hiển thị <strong>{rooms.length}</strong> phòng (tối đa 80 dòng — gõ để lọc nhanh từ {MOCK_ROOMS.length} phòng)
          </span>
          <span>Thay đổi đồng bộ trực tiếp lên thanh tìm kiếm sinh viên</span>
        </div>

        <div className="divide-y divide-slate-100">
          {rooms.map((room) => {
            const c = (room.campus ?? 'cs1') as 'cs1' | 'cs3';
            const key = `${c}:${room.code.toUpperCase()}`;
            const ov = overrideMap.get(key);
            const status = ov?.status ?? 'active';
            const isEditing = editingKey === key;

            return (
              <div key={room.id} className="p-3.5 hover:bg-slate-50/70 transition">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-lg bg-slate-900 text-white text-xs font-black">
                        {room.code}
                      </span>
                      <span className="text-xs font-bold text-slate-900">{room.name}</span>
                      <span className="text-[11px] text-slate-400">
                        {room.buildingName ?? room.buildingCode} · Tầng {room.floorLevel ?? 0}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${STATUS_BADGE[status].cls}`}
                      >
                        {status === 'maintenance' && (
                          <Wrench className="w-2.5 h-2.5 inline mr-1 -mt-0.5" strokeWidth={2} />
                        )}
                        {status === 'closed' && (
                          <DoorClosed className="w-2.5 h-2.5 inline mr-1 -mt-0.5" strokeWidth={2} />
                        )}
                        {STATUS_BADGE[status].label}
                      </span>
                    </div>

                    {(ov?.extraKeywords || ov?.note) && (
                      <div className="mt-1 text-[11px] text-slate-500 flex flex-wrap gap-3">
                        {ov.extraKeywords && (
                          <span>
                            Từ khóa thêm: <strong className="text-blue-700">{ov.extraKeywords}</strong>
                          </span>
                        )}
                        {ov.note && (
                          <span>
                            Ghi chú: <strong className="text-amber-700">{ov.note}</strong>
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {ov && !isEditing && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void resetRoom(key)}
                        className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition cursor-pointer"
                        title="Khôi phục mặc định"
                      >
                        <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => (isEditing ? setEditingKey(null) : startEdit(room))}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                        isEditing
                          ? 'bg-slate-200 text-slate-700'
                          : 'bg-blue-50 hover:bg-blue-100 text-blue-700'
                      }`}
                    >
                      {isEditing ? 'Đóng' : 'Chỉnh sửa'}
                    </button>
                  </div>
                </div>

                {isEditing && (
                  <div className="mt-3 pt-3 border-t border-slate-200/80 grid grid-cols-1 md:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Trạng thái vận hành
                      </label>
                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value as RoomOperationalStatus)}
                        className="w-full px-2.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold"
                      >
                        <option value="active">Hoạt động bình thường</option>
                        <option value="maintenance">Đang bảo trì (hiện cảnh báo vàng)</option>
                        <option value="closed">Tạm đóng cửa (hiện cảnh báo đỏ)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Từ khóa tìm kiếm bổ sung
                      </label>
                      <input
                        type="text"
                        value={editKeywords}
                        onChange={(e) => setEditKeywords(e.target.value)}
                        placeholder="VD: phòng tự học, máy lạnh, lab iot"
                        className="w-full px-2.5 py-2 rounded-xl bg-white border border-slate-200 text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Ghi chú hiển thị cho SV
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={editNote}
                          onChange={(e) => setEditNote(e.target.value)}
                          placeholder="VD: Bảo trì máy lạnh đến 15h"
                          className="flex-1 min-w-0 px-2.5 py-2 rounded-xl bg-white border border-slate-200 text-xs"
                        />
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void saveEdit(room)}
                          className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <Check className="w-3.5 h-3.5" strokeWidth={2} />
                          <span>Lưu</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
