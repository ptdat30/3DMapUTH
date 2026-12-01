'use client';

import React, { useState } from 'react';
import { BookOpenCheck, Plus, Sparkles, Trash2 } from 'lucide-react';
import type { UthProcedureEntry } from '@/data/uthProcedures';
import type { CustomAiProcedure } from '@/types/admin';

export interface AiKnowledgeTabProps {
  builtIn: UthProcedureEntry[];
  custom: CustomAiProcedure[];
  onChanged: () => Promise<void>;
}

export function AiKnowledgeTab({ builtIn, custom, onChanged }: AiKnowledgeTabProps) {
  const [title, setTitle] = useState('');
  const [keywordsText, setKeywordsText] = useState('');
  const [department, setDepartment] = useState('');
  const [campus, setCampus] = useState<'cs1' | 'cs3'>('cs1');
  const [buildingCode, setBuildingCode] = useState('toa_a');
  const [roomCode, setRoomCode] = useState('A001A');
  const [officeHours, setOfficeHours] = useState('Thứ 2 – Thứ 6 (07:30 – 16:30)');
  const [requiredDocs, setRequiredDocs] = useState('Thẻ sinh viên / CCCD');
  const [stepsSummary, setStepsSummary] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const keywords = keywordsText
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);

    if (title.trim().length < 3 || keywords.length === 0 || stepsSummary.trim().length < 5) {
      setError('Vui lòng nhập đầy đủ tiêu đề, từ khóa (cách nhau dấu phẩy) và hướng dẫn.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/ai-knowledge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          keywords,
          department: department.trim() || 'Văn phòng UTH',
          campus,
          buildingCode,
          roomCode: roomCode.trim(),
          officeHours: officeHours.trim(),
          requiredDocs: requiredDocs.trim(),
          stepsSummary: stepsSummary.trim(),
        }),
      });
      if (!res.ok) throw new Error('Không thể lưu mục tri thức AI.');
      setTitle('');
      setKeywordsText('');
      setDepartment('');
      setStepsSummary('');
      await onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi kết nối.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/admin/ai-knowledge?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    await onChanged();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
      {/* Add New AI Procedure */}
      <form
        onSubmit={handleAdd}
        className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3 h-fit"
      >
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Sparkles className="w-4 h-4" strokeWidth={1.75} />
          </span>
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">Bổ sung Tri thức cho AI Co-Pilot</h3>
            <p className="text-[11px] text-slate-500">Nạp tức thời vào Gemini mà không cần sửa code</p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Chủ đề / Thủ tục *</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="VD: Xin xác nhận thực tập doanh nghiệp"
            className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Từ khóa nhận diện (cách nhau dấu phẩy) *
          </label>
          <input
            type="text"
            required
            value={keywordsText}
            onChange={(e) => setKeywordsText(e.target.value)}
            placeholder="VD: thực tập, giấy giới thiệu, doanh nghiệp"
            className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Đơn vị phụ trách</label>
          <input
            type="text"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            placeholder="VD: Văn phòng Khoa CNTT — Tòa B"
            className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
          />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Cơ sở</label>
            <select
              value={campus}
              onChange={(e) => setCampus(e.target.value as 'cs1' | 'cs3')}
              className="w-full px-2 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold"
            >
              <option value="cs1">CS1</option>
              <option value="cs3">CS3</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Tòa</label>
            <input
              type="text"
              value={buildingCode}
              onChange={(e) => setBuildingCode(e.target.value)}
              placeholder="toa_b"
              className="w-full px-2 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Mã phòng</label>
            <input
              type="text"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value)}
              placeholder="B201"
              className="w-full px-2 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Giờ làm việc</label>
            <input
              type="text"
              value={officeHours}
              onChange={(e) => setOfficeHours(e.target.value)}
              className="w-full px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Hồ sơ cần mang</label>
            <input
              type="text"
              value={requiredDocs}
              onChange={(e) => setRequiredDocs(e.target.value)}
              className="w-full px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Hướng dẫn ngắn gọn cho AI *</label>
          <textarea
            rows={3}
            required
            value={stepsSummary}
            onChange={(e) => setStepsSummary(e.target.value)}
            placeholder="AI sẽ đọc đoạn này để trả lời sinh viên và tự động dẫn đường tới đúng phòng..."
            className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs resize-none"
          />
        </div>

        {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}

        <button
          type="submit"
          disabled={saving}
          className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" strokeWidth={2} />
          <span>{saving ? 'Đang lưu...' : 'Thêm vào Kho Tri thức AI'}</span>
        </button>
      </form>

      {/* Knowledge List */}
      <div className="lg:col-span-3 space-y-4">
        {/* Custom Admin Entries */}
        <div className="space-y-2.5">
          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-indigo-600" strokeWidth={1.75} />
            <span>Tri thức Admin tự bổ sung ({custom.length})</span>
          </h3>
          {custom.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-400">
              Chưa có mục tri thức tùy chỉnh nào. Thêm mới ở khung bên trái để AI Co-Pilot học ngay lập tức!
            </div>
          ) : (
            custom.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-indigo-200/80 p-4 shadow-xs flex items-start justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-bold">
                      Admin Custom
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">
                      {item.campus.toUpperCase()} · {item.roomCode}
                    </span>
                  </div>
                  <h4 className="text-sm font-extrabold text-slate-900">{item.title}</h4>
                  <p className="text-xs text-slate-600">{item.stepsSummary}</p>
                  <p className="text-[11px] text-slate-400">
                    Từ khóa: {item.keywords.join(', ')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDelete(item.id)}
                  className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer shrink-0"
                  title="Xóa mục này"
                >
                  <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Built-in UTH Procedures */}
        <div className="space-y-2.5">
          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
            <BookOpenCheck className="w-4 h-4 text-emerald-600" strokeWidth={1.75} />
            <span>Kho Thủ tục UTH Mặc định ({builtIn.length})</span>
          </h3>
          <div className="space-y-2">
            {builtIn.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-xs space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-extrabold text-slate-900">{item.title}</h4>
                  <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 text-[10.5px] font-bold">
                    {item.roomCode} ({item.buildingCode.toUpperCase()})
                  </span>
                </div>
                <p className="text-[11.5px] text-slate-600">{item.department} · {item.officeHours}</p>
                <p className="text-[11px] text-slate-500">{item.stepsSummary}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
