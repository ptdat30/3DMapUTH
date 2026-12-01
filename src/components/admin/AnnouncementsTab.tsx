'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Eye,
  EyeOff,
  Info,
  Megaphone,
  Plus,
  Trash2,
} from 'lucide-react';
import type { AnnouncementSeverity, CampusAnnouncement } from '@/types/admin';

export interface AnnouncementsTabProps {
  items: CampusAnnouncement[];
  onChanged: () => Promise<void>;
}

const SEVERITY_OPTIONS: Array<{
  id: AnnouncementSeverity;
  label: string;
  badge: string;
}> = [
  { id: 'event', label: 'Sự kiện / CLB', badge: 'bg-indigo-100 text-indigo-700' },
  { id: 'info', label: 'Thông báo chung', badge: 'bg-sky-100 text-sky-700' },
  { id: 'warning', label: 'Lưu ý di chuyển', badge: 'bg-amber-100 text-amber-800' },
  { id: 'urgent', label: 'Khẩn cấp', badge: 'bg-rose-100 text-rose-700' },
];

const BUILDING_OPTIONS = [
  { value: '', label: 'Toàn khuôn viên (không ghim tòa)' },
  { value: 'toa_a', label: 'Tòa A (CS1)' },
  { value: 'toa_b', label: 'Tòa B (CS1)' },
  { value: 'toa_c', label: 'Tòa C (CS1)' },
  { value: 'toa_d', label: 'Tòa D (CS1)' },
  { value: 'toa_e', label: 'Tòa E (CS1)' },
  { value: 'toa_f', label: 'Tòa F (CS1)' },
  { value: 'toa_k', label: 'Tòa K (CS3)' },
];

export function AnnouncementsTab({ items, onChanged }: AnnouncementsTabProps) {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [severity, setSeverity] = useState<AnnouncementSeverity>('event');
  const [campus, setCampus] = useState<'all' | 'cs1' | 'cs3'>('cs1');
  const [buildingCode, setBuildingCode] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3 || message.trim().length < 5) {
      setError('Tiêu đề tối thiểu 3 ký tự và nội dung tối thiểu 5 ký tự.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          message: message.trim(),
          severity,
          campus,
          buildingCode: buildingCode || undefined,
          active: true,
        }),
      });
      if (!res.ok) throw new Error('Không thể tạo thông báo.');
      setTitle('');
      setMessage('');
      setBuildingCode('');
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi kết nối.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (item: CampusAnnouncement) => {
    await fetch('/api/admin/announcements', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: item.id, active: !item.active }),
    });
    await onChanged();
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/admin/announcements?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    await onChanged();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
      {/* Create Form */}
      <form
        onSubmit={handleCreate}
        className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3.5 h-fit"
      >
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Megaphone className="w-4 h-4" strokeWidth={1.75} />
          </span>
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">Phát Thông báo / Sự kiện 3D</h3>
            <p className="text-[11px] text-slate-500">Hiển thị tức thời trên bản đồ sinh viên</p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Tiêu đề *</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="VD: Đổi phòng thi khu B / Ngày hội Việc làm"
            className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Nội dung chi tiết *</label>
          <textarea
            rows={3}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Mô tả giờ diễn ra, địa điểm cụ thể hoặc hướng dẫn di chuyển..."
            className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Mức độ / Loại</label>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value as AnnouncementSeverity)}
              className="w-full px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold"
            >
              {SEVERITY_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Cơ sở hiển thị</label>
            <select
              value={campus}
              onChange={(e) => setCampus(e.target.value as 'all' | 'cs1' | 'cs3')}
              className="w-full px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold"
            >
              <option value="all">Tất cả cơ sở</option>
              <option value="cs1">Cơ sở 1 (Võ Oanh)</option>
              <option value="cs3">Cơ sở 3 (Thủ Đức)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Ghim tòa nhà trên 3D</label>
          <select
            value={buildingCode}
            onChange={(e) => setBuildingCode(e.target.value)}
            className="w-full px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold"
          >
            {BUILDING_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}

        <button
          type="submit"
          disabled={saving}
          className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" strokeWidth={2} />
          <span>{saving ? 'Đang phát...' : 'Đăng lên bản đồ 3D ngay'}</span>
        </button>
      </form>

      {/* Active & Archived List */}
      <div className="lg:col-span-3 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-slate-900">
            Danh sách Thông báo ({items.length})
          </h3>
          <span className="text-xs text-slate-500">
            Đang hiển thị: <strong>{items.filter((i) => i.active).length}</strong>
          </span>
        </div>

        {items.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center text-xs text-slate-400">
            Chưa có thông báo nào. Tạo thông báo đầu tiên ở khung bên trái để hiển thị tức thời trên bản đồ sinh viên.
          </div>
        ) : (
          items.map((item) => {
            const sev = SEVERITY_OPTIONS.find((s) => s.id === item.severity) ?? SEVERITY_OPTIONS[1];
            const Icon =
              item.severity === 'urgent'
                ? AlertTriangle
                : item.severity === 'event'
                  ? Calendar
                  : item.severity === 'warning'
                    ? Megaphone
                    : Info;

            return (
              <div
                key={item.id}
                className={`bg-white rounded-2xl border p-4 shadow-xs transition ${
                  item.active ? 'border-slate-200/90' : 'border-slate-200/60 opacity-65'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold ${sev.badge}`}
                      >
                        <Icon className="w-3 h-3" strokeWidth={1.75} />
                        {sev.label}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10.5px] font-bold uppercase">
                        {item.campus}
                      </span>
                      {item.buildingCode && (
                        <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10.5px] font-bold">
                          {item.buildingCode.replace(/^toa_/i, 'Tòa ').toUpperCase()}
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                          item.active
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {item.active ? 'Đang bật' : 'Đang ẩn'}
                      </span>
                    </div>
                    <h4 className="text-sm font-extrabold text-slate-900">{item.title}</h4>
                    <p className="text-xs text-slate-600 leading-relaxed">{item.message}</p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleToggle(item)}
                      className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                      title={item.active ? 'Ẩn thông báo' : 'Bật hiển thị'}
                    >
                      {item.active ? (
                        <EyeOff className="w-4 h-4" strokeWidth={1.75} />
                      ) : (
                        <Eye className="w-4 h-4" strokeWidth={1.75} />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(item.id)}
                      className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition cursor-pointer"
                      title="Xóa thông báo"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
