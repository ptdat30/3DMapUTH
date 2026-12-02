'use client';

import React, { useMemo, useState } from 'react';
import {
  Award,
  Download,
  Eye,
  EyeOff,
  GraduationCap,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Trophy,
} from 'lucide-react';
import type { GpaSubmissionRecord } from '@/types/admin';
import { getMajorShortLabel, UTH_MAJORS } from '@/lib/gpa/calculator';

export interface AdminGpaAnalyticsData {
  summary: {
    totalCount: number;
    aiScanCount: number;
    verifiedCount: number;
    optInCount: number;
    avgGpa4: number;
    highHonorCount: number;
    highHonorRate: number;
  };
  rankDistribution: Array<{
    rank: string;
    count: number;
    percent: number;
  }>;
  majorStats: Array<{
    majorCode: string;
    majorLabel: string;
    count: number;
    avgGpa4: number;
    maxGpa4: number;
  }>;
  submissions: GpaSubmissionRecord[];
}

interface GpaAnalyticsTabProps {
  data: AdminGpaAnalyticsData | null;
  loading: boolean;
  onRefresh: () => Promise<void> | void;
}

function escapeCsvCell(val: string | number | boolean | undefined): string {
  const s = val === undefined ? '' : String(val);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function GpaAnalyticsTab({ data, loading, onRefresh }: GpaAnalyticsTabProps) {
  const [majorFilter, setMajorFilter] = useState<string>('ALL');
  const [modeFilter, setModeFilter] = useState<'all' | 'optin' | 'ai'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filteredSubmissions = useMemo(() => {
    const list = data?.submissions ?? [];
    return list.filter((item) => {
      if (majorFilter !== 'ALL' && item.majorCode !== majorFilter) return false;
      if (modeFilter === 'optin' && !item.optInLeaderboard) return false;
      if (modeFilter === 'ai' && item.source !== 'ai_scan') return false;
      return true;
    });
  }, [data, majorFilter, modeFilter]);

  const handleToggleLeaderboard = async (record: GpaSubmissionRecord) => {
    setBusyId(record.id);
    try {
      const res = await fetch('/api/admin/gpa', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: record.id,
          optInLeaderboard: !record.optInLeaderboard,
        }),
      });
      if (res.ok) {
        await onRefresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/gpa?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        await onRefresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = () => {
    const rows = filteredSubmissions;
    const headers = [
      'ID',
      'Thời gian',
      'Tên hiển thị',
      'Ngành',
      'Khóa',
      'GPA Hệ 4',
      'GPA Hệ 10',
      'TC tích lũy',
      'Tổng TC ngành',
      'TC nợ',
      'Xếp loại',
      'Nguồn',
      'Xác thực AI',
      'Hiện Bảng Vàng',
    ];
    const lines = [
      headers.map(escapeCsvCell).join(','),
      ...rows.map((r) =>
        [
          r.id,
          new Date(r.createdAt).toLocaleString('vi-VN'),
          r.displayName ?? '(Ẩn danh)',
          r.majorLabel,
          r.cohort ?? '',
          r.gpa4.toFixed(2),
          typeof r.gpa10 === 'number' ? r.gpa10.toFixed(2) : '',
          r.earnedCredits,
          r.totalProgramCredits,
          r.debtCredits,
          r.rankLabel,
          r.source === 'ai_scan' ? 'Quét AI' : 'Nhập tay',
          r.verifiedByAi ? 'Có' : 'Không',
          r.optInLeaderboard ? 'Công khai' : 'Ẩn danh',
        ]
          .map(escapeCsvCell)
          .join(',')
      ),
    ];
    // UTF-8 BOM for clean Vietnamese characters in Microsoft Excel
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `3DMapUTH-GPA-Analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const summary = data?.summary;

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Thống kê GPA & Mục tiêu Tốt nghiệp Sinh viên UTH
          </h2>
          <p className="text-xs text-slate-500">
            Tổng hợp tự động từ lượt quét ảnh bảng điểm AI & sinh viên tự nguyện ghi danh Bảng Vàng (lưu trên PostgreSQL Cloud).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void onRefresh()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} strokeWidth={1.75} />
            Làm mới
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredSubmissions.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold shadow-xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
            Xuất CSV (Excel)
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2">
            <span>Tổng lượt quét & tính GPA</span>
            <GraduationCap className="w-4 h-4 text-blue-600" strokeWidth={1.75} />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{summary?.totalCount ?? 0}</div>
          <div className="text-[11px] text-slate-500 mt-1">
            {summary?.aiScanCount ?? 0} lượt quét ảnh AI Vision
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2">
            <span>GPA Trung bình (Hệ 4)</span>
            <Award className="w-4 h-4 text-emerald-600" strokeWidth={1.75} />
          </div>
          <div className="text-2xl font-extrabold text-emerald-600">
            {(summary?.avgGpa4 ?? 0).toFixed(2)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Trên thang điểm chuẩn 4.00</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2">
            <span>Tỷ lệ Giỏi & Xuất sắc</span>
            <Sparkles className="w-4 h-4 text-violet-600" strokeWidth={1.75} />
          </div>
          <div className="text-2xl font-extrabold text-violet-600">
            {summary?.highHonorRate ?? 0}%
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {summary?.highHonorCount ?? 0} bản ghi đạt ≥ 3.20
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2">
            <span>Bảng Vàng & Xác thực AI</span>
            <Trophy className="w-4 h-4 text-amber-500" strokeWidth={1.75} />
          </div>
          <div className="text-2xl font-extrabold text-amber-600">
            {summary?.optInCount ?? 0} / {summary?.verifiedCount ?? 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Công khai Opt-in / AI xác thực</div>
        </div>
      </div>

      {/* Middle Analytics Row: Rank Distribution + Major Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Rank Distribution */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-extrabold text-slate-900">Phân bố Xếp loại Học lực</h3>
          <div className="space-y-2.5">
            {(data?.rankDistribution ?? []).map((item) => {
              const barColor =
                item.rank === 'Xuất sắc'
                  ? 'bg-amber-500'
                  : item.rank === 'Giỏi'
                    ? 'bg-emerald-500'
                    : item.rank === 'Khá'
                      ? 'bg-blue-500'
                      : item.rank === 'Trung bình'
                        ? 'bg-slate-400'
                        : 'bg-rose-400';
              return (
                <div key={item.rank} className="space-y-1">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-slate-700">{item.rank}</span>
                    <span className="text-slate-500">
                      {item.count} ({item.percent}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${barColor} transition-all`}
                      style={{ width: `${item.percent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Major Stats */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-extrabold text-slate-900">
            Thống kê GPA theo từng Nhóm ngành UTH
          </h3>
          {data && data.majorStats.length > 0 ? (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {data.majorStats.map((m) => (
                <div
                  key={m.majorCode}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-slate-800 truncate">{m.majorLabel}</div>
                    <div className="text-[11px] text-slate-500">{m.count} lượt tham gia</div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 text-right">
                    <div>
                      <div className="text-[10px] text-slate-400 font-semibold">TB ngành</div>
                      <div className="font-extrabold text-blue-600">{m.avgGpa4.toFixed(2)}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 font-semibold">Cao nhất</div>
                      <div className="font-extrabold text-emerald-600">{m.maxGpa4.toFixed(2)}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-10 text-center text-xs text-slate-400">
              Chưa có dữ liệu GPA theo ngành. Khi sinh viên quét bảng điểm hoặc tính GPA, số liệu sẽ tự chảy về đây.
            </div>
          )}
        </div>
      </div>

      {/* Detailed Submissions Table + Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <h3 className="text-sm font-extrabold text-slate-900">
            Danh sách bản ghi GPA ({filteredSubmissions.length})
          </h3>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={majorFilter}
              onChange={(e) => setMajorFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 bg-white outline-none"
            >
              <option value="ALL">Tất cả ngành</option>
              {UTH_MAJORS.map((m) => (
                <option key={m.code} value={m.code}>
                  {m.shortLabel}
                </option>
              ))}
            </select>

            <div className="inline-flex rounded-xl border border-slate-200 p-0.5 bg-slate-50">
              {[
                { id: 'all' as const, label: 'Tất cả' },
                { id: 'optin' as const, label: 'Bảng Vàng' },
                { id: 'ai' as const, label: 'Quét AI' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setModeFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition ${
                    modeFilter === tab.id
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredSubmissions.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-400">
            Chưa có bản ghi nào khớp bộ lọc hiện tại.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-2">Sinh viên</th>
                  <th className="py-2.5 px-2">Ngành / Khóa</th>
                  <th className="py-2.5 px-2">GPA (Hệ 4 / 10)</th>
                  <th className="py-2.5 px-2">Tín chỉ</th>
                  <th className="py-2.5 px-2">Xếp loại</th>
                  <th className="py-2.5 px-2">Nguồn</th>
                  <th className="py-2.5 px-2">Thời gian</th>
                  <th className="py-2.5 px-2 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSubmissions.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-2 font-bold text-slate-900">
                      <div className="flex items-center gap-1.5">
                        <span>{item.displayName ?? 'Ẩn danh (Thống kê)'}</span>
                        {item.verifiedByAi && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <ShieldCheck className="w-2.5 h-2.5" strokeWidth={2} />
                            AI
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-slate-600 font-semibold">
                      {getMajorShortLabel(item.majorCode)}
                      {item.cohort ? ` · ${item.cohort}` : ''}
                    </td>
                    <td className="py-2.5 px-2">
                      <span className="font-extrabold text-blue-600">{item.gpa4.toFixed(2)}</span>
                      {typeof item.gpa10 === 'number' && (
                        <span className="text-slate-400 ml-1">({item.gpa10.toFixed(2)})</span>
                      )}
                    </td>
                    <td className="py-2.5 px-2 text-slate-600 font-semibold">
                      {item.earnedCredits}/{item.totalProgramCredits} TC
                      {item.debtCredits > 0 && (
                        <span className="text-rose-500 ml-1">(Nợ {item.debtCredits})</span>
                      )}
                    </td>
                    <td className="py-2.5 px-2">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700">
                        {item.rankLabel}
                      </span>
                    </td>
                    <td className="py-2.5 px-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          item.optInLeaderboard
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {item.optInLeaderboard ? 'Bảng Vàng' : 'Ẩn danh'}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 text-slate-400 whitespace-nowrap">
                      {new Date(item.createdAt).toLocaleString('vi-VN', {
                        hour: '2-digit',
                        minute: '2-digit',
                        day: '2-digit',
                        month: '2-digit',
                      })}
                    </td>
                    <td className="py-2.5 px-2 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => void handleToggleLeaderboard(item)}
                          title={
                            item.optInLeaderboard
                              ? 'Ẩn khỏi Bảng Vàng công khai'
                              : 'Hiện lên Bảng Vàng công khai'
                          }
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
                        >
                          {item.optInLeaderboard ? (
                            <EyeOff className="w-3.5 h-3.5" strokeWidth={1.75} />
                          ) : (
                            <Eye className="w-3.5 h-3.5" strokeWidth={1.75} />
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => void handleDelete(item.id)}
                          title="Xóa bản ghi"
                          className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
