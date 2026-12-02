'use client';

import React from 'react';
import {
  Activity,
  AlertCircle,
  Bot,
  Building2,
  Database,
  Download,
  Eye,
  Map as MapIcon,
  QrCode,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import type { AnalyticsSummaryResponse } from '@/types/admin';

export interface AnalyticsDashboardTabProps {
  data: AnalyticsSummaryResponse | null;
  loading: boolean;
  range: '7d' | '30d' | 'all';
  onRangeChange: (next: '7d' | '30d' | 'all') => void;
  onRefresh: () => void;
  onDemoAction: (action: 'seed_demo' | 'clear_demo') => Promise<void>;
  onJumpToRoomKeyword: (keyword: string) => void;
  busyAction: boolean;
}

const BUILDING_LABELS: Record<string, string> = {
  toa_a: 'Tòa A (Hiệu bộ)',
  toa_b: 'Tòa B (CNTT)',
  toa_c: 'Tòa C (Giảng đường)',
  toa_d: 'Tòa D (Thư viện)',
  toa_e: 'Tòa E (Gym / QT)',
  toa_f: 'Tòa F (Căn tin)',
  toa_h: 'Tòa H (CS3)',
  toa_i_lon: 'Tòa I (CS3)',
  toa_j: 'Tòa J (CS3)',
  toa_k: 'Tòa K (CS3)',
  toa_l: 'Tòa L (CS3)',
};

export function AnalyticsDashboardTab({
  data,
  loading,
  range,
  onRangeChange,
  onRefresh,
  onDemoAction,
  onJumpToRoomKeyword,
  busyAction,
}: AnalyticsDashboardTabProps) {
  if (loading && !data) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200/80 p-10 text-center text-sm text-slate-500">
        Đang tải dữ liệu thống kê...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200/80 p-10 text-center text-sm text-rose-500">
        Không thể tải dữ liệu phân tích.
      </div>
    );
  }

  const maxDaily = Math.max(
    1,
    ...data.dailySeries.map((d) => d.views + d.searches + d.ai + d.qr)
  );
  const maxHour = Math.max(1, ...data.hourlyDistribution.map((h) => h.count));
  const totalCampus = Math.max(1, data.campusSplit.cs1 + data.campusSplit.cs3);
  const totalDevice = Math.max(
    1,
    data.deviceSplit.mobile + data.deviceSplit.desktop + data.deviceSplit.pwa
  );

  const kpis = [
    {
      label: 'Lượt truy cập',
      value: data.totals.pageViews.toLocaleString('vi-VN'),
      sub: `${data.totals.uniqueSessions} phiên duy nhất`,
      Icon: Eye,
      accent: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Tìm kiếm phòng',
      value: data.totals.searches.toLocaleString('vi-VN'),
      sub: `${data.totals.zeroResultSearches} lượt chưa khớp`,
      Icon: Search,
      accent: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Tương tác AI',
      value: data.totals.aiInteractions.toLocaleString('vi-VN'),
      sub: `Fallback cục bộ: ${data.totals.aiFallbackRate}%`,
      Icon: Bot,
      accent: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Quét QR & Mở 2D',
      value: `${data.totals.qrScans} / ${data.totals.open2dMaps}`,
      sub: `${data.totals.openFeedbackCount} báo lỗi chưa đóng`,
      Icon: QrCode,
      accent: 'bg-emerald-50 text-emerald-600',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Action Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-1.5">
          {(['7d', '30d', 'all'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => onRangeChange(r)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                range === r
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {r === '7d' ? '7 ngày' : r === '30d' ? '30 ngày' : 'Toàn bộ'}
            </button>
          ))}
          <button
            type="button"
            onClick={onRefresh}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
            title="Làm mới số liệu"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} strokeWidth={1.75} />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!data.hasDemoData ? (
            <button
              type="button"
              disabled={busyAction}
              onClick={() => void onDemoAction('seed_demo')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold transition cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Nạp dữ liệu mẫu Demo</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={busyAction}
              onClick={() => void onDemoAction('clear_demo')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Xóa dữ liệu Demo</span>
            </button>
          )}

          <a
            href={`/api/admin/analytics?range=${range}&format=csv`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
          >
            <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Xuất CSV (Excel)</span>
          </a>
          <a
            href={`/api/admin/analytics?range=${range}&format=json`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold transition"
          >
            <Database className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Xuất JSON</span>
          </a>
        </div>
      </div>

      {/* Empty State Hint */}
      {data.totals.totalEvents === 0 && (
        <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-blue-900">
            <strong>Chưa có sự kiện thực tế nào được ghi nhận.</strong> Mọi thao tác trên bản đồ 3D (mở trang, tìm phòng, quét QR, hỏi AI) sẽ tự động chảy về đây — hoặc bấm <strong>Nạp dữ liệu mẫu Demo</strong> để xem trước toàn bộ biểu đồ.
          </div>
          <button
            type="button"
            disabled={busyAction}
            onClick={() => void onDemoAction('seed_demo')}
            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition cursor-pointer"
          >
            Nạp dữ liệu mẫu ngay
          </button>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {kpis.map((item) => (
          <div
            key={item.label}
            className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs"
          >
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-bold text-slate-500">{item.label}</span>
              <span className={`w-8 h-8 rounded-xl flex items-center justify-center ${item.accent}`}>
                <item.Icon className="w-4 h-4" strokeWidth={1.75} />
              </span>
            </div>
            <div className="text-2xl font-black text-slate-900 tracking-tight">{item.value}</div>
            <div className="text-[11px] font-semibold text-slate-500 mt-1">{item.sub}</div>
          </div>
        ))}
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Daily Activity Chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">Xu hướng hoạt động theo ngày</h3>
              <p className="text-[11px] text-slate-500">Tổng hợp lượt mở bản đồ, tìm phòng, AI & quét QR</p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-600">
              <span className="inline-flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-xs bg-blue-500" />Truy cập</span>
              <span className="inline-flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-xs bg-amber-400" />Tìm kiếm</span>
              <span className="inline-flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-xs bg-indigo-500" />AI</span>
              <span className="inline-flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-xs bg-emerald-500" />QR</span>
            </div>
          </div>

          <div className="h-48 flex items-end gap-2 pt-4">
            {data.dailySeries.map((day) => {
              const total = day.views + day.searches + day.ai + day.qr;
              const hPct = Math.max(4, Math.round((total / maxDaily) * 100));
              const vPct = total ? (day.views / total) * 100 : 0;
              const sPct = total ? (day.searches / total) * 100 : 0;
              const aPct = total ? (day.ai / total) * 100 : 0;
              const qPct = total ? (day.qr / total) * 100 : 0;

              return (
                <div key={day.date} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group">
                  <span className="text-[10px] font-bold text-slate-400 group-hover:text-slate-800 transition">
                    {total}
                  </span>
                  <div
                    className="w-full max-w-[38px] rounded-t-lg overflow-hidden flex flex-col-reverse bg-slate-100 transition-all"
                    style={{ height: `${hPct}%` }}
                    title={`${day.label}: ${day.views} truy cập · ${day.searches} tìm kiếm · ${day.ai} AI · ${day.qr} QR`}
                  >
                    {vPct > 0 && <div style={{ height: `${vPct}%` }} className="bg-blue-500 w-full" />}
                    {sPct > 0 && <div style={{ height: `${sPct}%` }} className="bg-amber-400 w-full" />}
                    {aPct > 0 && <div style={{ height: `${aPct}%` }} className="bg-indigo-500 w-full" />}
                    {qPct > 0 && <div style={{ height: `${qPct}%` }} className="bg-emerald-500 w-full" />}
                  </div>
                  <span className="text-[10.5px] font-semibold text-slate-500">{day.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Campus & Device Split + AI Breakdown */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 mb-2 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-blue-600" strokeWidth={1.75} />
              <span>Phân bổ Cơ sở & Thiết bị</span>
            </h3>
            <div className="space-y-2.5 text-xs">
              <div>
                <div className="flex justify-between font-bold text-slate-700 mb-1">
                  <span>CS1 (Bình Thạnh)</span>
                  <span>{Math.round((data.campusSplit.cs1 / totalCampus) * 100)}% ({data.campusSplit.cs1})</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full"
                    style={{ width: `${Math.round((data.campusSplit.cs1 / totalCampus) * 100)}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between font-bold text-slate-700 mb-1">
                  <span>CS3 (Thủ Đức)</span>
                  <span>{Math.round((data.campusSplit.cs3 / totalCampus) * 100)}% ({data.campusSplit.cs3})</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-indigo-500 rounded-full"
                    style={{ width: `${Math.round((data.campusSplit.cs3 / totalCampus) * 100)}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 mt-3.5 pt-3 border-t border-slate-100">
              {[
                { label: 'Mobile', val: data.deviceSplit.mobile },
                { label: 'Desktop', val: data.deviceSplit.desktop },
                { label: 'PWA App', val: data.deviceSplit.pwa },
              ].map((d) => (
                <div key={d.label} className="rounded-xl bg-slate-50 p-2 text-center">
                  <div className="text-sm font-black text-slate-900">
                    {Math.round((d.val / totalDevice) * 100)}%
                  </div>
                  <div className="text-[10px] font-semibold text-slate-500">{d.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100">
            <h4 className="text-xs font-extrabold text-slate-700 mb-2 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-indigo-600" strokeWidth={1.75} />
              <span>Tần suất từng tính năng AI</span>
            </h4>
            <div className="space-y-1.5">
              {data.aiBreakdown.map((item) => (
                <div key={item.feature} className="flex items-center justify-between text-xs">
                  <span className="text-slate-600 font-medium">{item.label}</span>
                  <span className="font-extrabold text-slate-900 px-2 py-0.5 rounded-lg bg-slate-100">
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Peak Hours 24h Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">Khung giờ cao điểm trong ngày (0h – 23h · Giờ Việt Nam)</h3>
            <p className="text-[11px] text-slate-500">Giúp nhận diện giờ đổi tiết sinh viên tìm phòng đông nhất</p>
          </div>
        </div>
        <div className="grid grid-cols-12 sm:grid-cols-24 gap-1 items-end h-20">
          {data.hourlyDistribution.map((h) => {
            const pct = Math.max(8, Math.round((h.count / maxHour) * 100));
            return (
              <div key={h.hour} className="flex flex-col items-center gap-1 h-full justify-end">
                <div
                  className={`w-full rounded-t-sm transition ${
                    h.count / maxHour > 0.7
                      ? 'bg-rose-500'
                      : h.count / maxHour > 0.35
                        ? 'bg-blue-500'
                        : 'bg-slate-200'
                  }`}
                  style={{ height: `${pct}%` }}
                  title={`${h.hour}:00 — ${h.count} sự kiện`}
                />
                <span className="text-[9px] font-semibold text-slate-400">
                  {h.hour % 3 === 0 ? `${h.hour}h` : ''}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Deep Insights Row: Top Buildings, Top Rooms, Zero-Result Searches */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Top Buildings */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <h3 className="text-sm font-extrabold text-slate-900 mb-3 flex items-center gap-1.5">
            <Building2 className="w-4 h-4 text-blue-600" strokeWidth={1.75} />
            <span>Tòa nhà được xem nhiều nhất</span>
          </h3>
          {data.topBuildings.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">Chưa có dữ liệu tòa nhà.</p>
          ) : (
            <div className="space-y-2">
              {data.topBuildings.map((b, i) => (
                <div key={b.buildingCode} className="flex items-center justify-between text-xs py-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-5 h-5 rounded-md bg-slate-100 text-slate-700 font-black flex items-center justify-center text-[10px]">
                      {i + 1}
                    </span>
                    <span className="font-bold text-slate-800 truncate">
                      {BUILDING_LABELS[b.buildingCode] ?? b.buildingCode.toUpperCase()}
                    </span>
                  </div>
                  <span className="font-extrabold text-blue-700">{b.count} lượt</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top Rooms */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <h3 className="text-sm font-extrabold text-slate-900 mb-3 flex items-center gap-1.5">
            <MapIcon className="w-4 h-4 text-emerald-600" strokeWidth={1.75} />
            <span>Top Phòng học được dẫn đường</span>
          </h3>
          {data.topRooms.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">Chưa có dữ liệu tìm phòng.</p>
          ) : (
            <div className="space-y-2">
              {data.topRooms.map((r, i) => (
                <div key={`${r.roomCode}-${i}`} className="flex items-center justify-between text-xs py-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 font-black">
                      {r.roomCode}
                    </span>
                    {r.buildingCode && (
                      <span className="text-slate-400 font-semibold">
                        {r.buildingCode.replace(/^toa_/i, 'Tòa ').toUpperCase()}
                      </span>
                    )}
                  </div>
                  <span className="font-extrabold text-slate-800">{r.count} lượt</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Zero-Result Searches (Actionable!) */}
        <div className="bg-white rounded-2xl border border-amber-200/80 p-5 shadow-xs">
          <h3 className="text-sm font-extrabold text-slate-900 mb-1 flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 text-amber-500" strokeWidth={1.75} />
            <span>Từ khóa tìm KHÔNG ra kết quả</span>
          </h3>
          <p className="text-[11px] text-slate-500 mb-3">
            Phát hiện tên phòng/tiện ích sinh viên hay gõ để bổ sung vào bộ từ khóa.
          </p>
          {data.zeroResultQueries.length === 0 ? (
            <p className="text-xs text-slate-400 py-5 text-center">Tuyệt vời — chưa có từ khóa bị hụt.</p>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {data.zeroResultQueries.map((z) => (
                <div
                  key={z.query}
                  className="flex items-center justify-between gap-2 p-2 rounded-xl bg-amber-50/70 border border-amber-200/60"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 truncate">&quot;{z.query}&quot;</div>
                    <div className="text-[10px] text-slate-500">
                      {z.campus.toUpperCase()} · {z.count} lần tìm
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onJumpToRoomKeyword(z.query)}
                    className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[10.5px] font-bold shrink-0 cursor-pointer transition"
                  >
                    + Gắn từ khóa
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent AI Questions */}
      {data.recentAiQueries.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <h3 className="text-sm font-extrabold text-slate-900 mb-3 flex items-center gap-1.5">
            <Bot className="w-4 h-4 text-indigo-600" strokeWidth={1.75} />
            <span>Câu hỏi sinh viên vừa hỏi AI Co-Pilot</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {data.recentAiQueries.map((q, idx) => (
              <div
                key={`${q.createdAt}-${idx}`}
                className="flex items-start justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs"
              >
                <span className="font-medium text-slate-800 line-clamp-2">&quot;{q.query}&quot;</span>
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                    q.aiStatus === 'ok'
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  {q.aiStatus === 'ok' ? 'Gemini' : 'Fallback'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
