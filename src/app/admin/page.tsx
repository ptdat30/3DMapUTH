'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  BarChart3,
  Bot,
  Building2,
  Database,
  Flag,
  GraduationCap,
  Lock,
  LogOut,
  Megaphone,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { UthBrandLogo } from '@/components/brand/UthBrandLogo';
import { AnalyticsDashboardTab } from '@/components/admin/AnalyticsDashboardTab';
import { AnnouncementsTab } from '@/components/admin/AnnouncementsTab';
import { FeedbackQueueTab } from '@/components/admin/FeedbackQueueTab';
import { RoomsCmsTab } from '@/components/admin/RoomsCmsTab';
import { AiKnowledgeTab } from '@/components/admin/AiKnowledgeTab';
import { QrOperationsTab } from '@/components/admin/QrOperationsTab';
import {
  GpaAnalyticsTab,
  type AdminGpaAnalyticsData,
} from '@/components/admin/GpaAnalyticsTab';
import type { UthProcedureEntry } from '@/data/uthProcedures';
import type {
  AdminStorageBackend,
  AnalyticsSummaryResponse,
  CampusAnnouncement,
  CustomAiProcedure,
  RoomOverrideRecord,
  StudentFeedbackRecord,
} from '@/types/admin';

type AdminTabId = 'analytics' | 'gpa' | 'announcements' | 'feedback' | 'rooms' | 'ai' | 'qr';

const TAB_ITEMS: Array<{
  id: AdminTabId;
  label: string;
  Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}> = [
  { id: 'analytics', label: 'Thống kê', Icon: BarChart3 },
  { id: 'gpa', label: 'GPA & Học lực', Icon: GraduationCap },
  { id: 'announcements', label: 'Thông báo 3D', Icon: Megaphone },
  { id: 'feedback', label: 'Báo lỗi SV', Icon: Flag },
  { id: 'rooms', label: 'Phòng CMS', Icon: Building2 },
  { id: 'ai', label: 'Tri thức AI', Icon: Bot },
  { id: 'qr', label: 'QR & Bản vẽ', Icon: QrCode },
];

const BACKEND_LABEL: Record<AdminStorageBackend, { label: string; cls: string }> = {
  postgres: { label: 'PostgreSQL Cloud', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  'local-file': { label: 'Local JSON Store', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  memory: { label: 'Memory Fallback', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
};

function AdminPortalContent() {
  const searchParams = useSearchParams();
  const initialTabParam = searchParams.get('tab') as AdminTabId | null;

  const [authLoading, setAuthLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [usingDefaultPassword, setUsingDefaultPassword] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginSubmitting, setLoginSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTabId>(
    initialTabParam && TAB_ITEMS.some((t) => t.id === initialTabParam)
      ? initialTabParam
      : 'analytics'
  );
  const [range, setRange] = useState<'7d' | '30d' | 'all'>('7d');
  const [analytics, setAnalytics] = useState<AnalyticsSummaryResponse | null>(null);
  const [gpaData, setGpaData] = useState<AdminGpaAnalyticsData | null>(null);
  const [announcements, setAnnouncements] = useState<CampusAnnouncement[]>([]);
  const [feedback, setFeedback] = useState<StudentFeedbackRecord[]>([]);
  const [roomOverrides, setRoomOverrides] = useState<RoomOverrideRecord[]>([]);
  const [aiBuiltIn, setAiBuiltIn] = useState<UthProcedureEntry[]>([]);
  const [aiCustom, setAiCustom] = useState<CustomAiProcedure[]>([]);
  const [backend, setBackend] = useState<AdminStorageBackend>('local-file');
  const [dataLoading, setDataLoading] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const [prefillKeyword, setPrefillKeyword] = useState<string | undefined>(undefined);

  const fetchAllAdminData = useCallback(
    async (targetRange: '7d' | '30d' | 'all') => {
      setDataLoading(true);
      try {
        const [aRes, gpaRes, annRes, fbRes, roomRes, aiRes] = await Promise.all([
          fetch(`/api/admin/analytics?range=${targetRange}`, { cache: 'no-store' }),
          fetch('/api/admin/gpa', { cache: 'no-store' }),
          fetch('/api/admin/announcements', { cache: 'no-store' }),
          fetch('/api/admin/feedback', { cache: 'no-store' }),
          fetch('/api/admin/rooms', { cache: 'no-store' }),
          fetch('/api/admin/ai-knowledge', { cache: 'no-store' }),
        ]);

        if (aRes.status === 401) {
          setAuthenticated(false);
          return;
        }

        if (aRes.ok) {
          const aJson = (await aRes.json()) as AnalyticsSummaryResponse;
          setAnalytics(aJson);
          setBackend(aJson.backend);
        }
        if (gpaRes.ok) {
          const gJson = (await gpaRes.json()) as AdminGpaAnalyticsData;
          setGpaData(gJson);
        }
        if (annRes.ok) {
          const annJson = (await annRes.json()) as { announcements: CampusAnnouncement[] };
          setAnnouncements(annJson.announcements ?? []);
        }
        if (fbRes.ok) {
          const fbJson = (await fbRes.json()) as { feedback: StudentFeedbackRecord[] };
          setFeedback(fbJson.feedback ?? []);
        }
        if (roomRes.ok) {
          const roomJson = (await roomRes.json()) as { roomOverrides: RoomOverrideRecord[] };
          setRoomOverrides(roomJson.roomOverrides ?? []);
        }
        if (aiRes.ok) {
          const aiJson = (await aiRes.json()) as {
            builtIn: UthProcedureEntry[];
            custom: CustomAiProcedure[];
          };
          setAiBuiltIn(aiJson.builtIn ?? []);
          setAiCustom(aiJson.custom ?? []);
        }
      } finally {
        setDataLoading(false);
      }
    },
    []
  );

  // Check session cookie on mount
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const res = await fetch('/api/admin/auth', { cache: 'no-store' });
        if (!res.ok) return;
        const json = (await res.json()) as {
          authenticated: boolean;
          usingDefaultPassword: boolean;
        };
        if (!active) return;
        setAuthenticated(json.authenticated);
        setUsingDefaultPassword(json.usingDefaultPassword);
      } finally {
        if (active) setAuthLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    const timer = window.setTimeout(() => {
      void fetchAllAdminData(range);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [authenticated, range, fetchAllAdminData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginSubmitting(true);
    setLoginError(null);
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? 'Đăng nhập thất bại.');
      }
      const data = (await res.json()) as {
        authenticated: boolean;
        usingDefaultPassword: boolean;
      };
      setAuthenticated(data.authenticated);
      setUsingDefaultPassword(data.usingDefaultPassword);
      setPasswordInput('');
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Lỗi kết nối.');
    } finally {
      setLoginSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/auth', { method: 'DELETE' });
    setAuthenticated(false);
  };

  const handleDemoAction = async (action: 'seed_demo' | 'clear_demo') => {
    setBusyAction(true);
    try {
      await fetch('/api/admin/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      await fetchAllAdminData(range);
    } finally {
      setBusyAction(false);
    }
  };

  const qrScanCounts = useMemo(() => {
    const map: Record<string, { count: number; lastScan: string }> = {};
    for (const s of analytics?.qrStations ?? []) {
      map[s.qrCode] = { count: s.count, lastScan: s.lastScan };
    }
    return map;
  }, [analytics]);

  const openFeedbackCount = feedback.filter((f) => f.status !== 'resolved').length;

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm font-semibold text-slate-500">
        Đang kiểm tra phiên quản trị...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="h-[100dvh] overflow-y-auto select-text bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 flex items-center justify-center p-4 font-sans">
        <div className="w-full max-w-sm bg-white/95 backdrop-blur-xl rounded-[28px] p-6 sm:p-7 shadow-2xl border border-white/60 space-y-5">
          <div className="flex flex-col items-center text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-slate-950 flex items-center justify-center shadow-lg">
              <UthBrandLogo size={36} animated />
            </div>
            <h1 className="text-lg font-extrabold text-slate-900">
              3DMapUTH Admin Portal
            </h1>
            <p className="text-xs text-slate-500">
              Trung tâm kiểm soát bản đồ, thông báo & thu thập dữ liệu khuôn viên
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Mật khẩu quản trị
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  strokeWidth={1.75}
                />
                <input
                  type="password"
                  required
                  autoFocus
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Nhập mật khẩu Admin..."
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {loginError && (
              <p className="text-xs font-semibold text-rose-600">{loginError}</p>
            )}

            <button
              type="submit"
              disabled={loginSubmitting}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-bold shadow-sm transition cursor-pointer"
            >
              {loginSubmitting ? 'Đang xác thực...' : 'Đăng nhập Quản trị'}
            </button>
          </form>

          {usingDefaultPassword && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-900 leading-relaxed">
              Chế độ mặc định cục bộ: mật khẩu là <code className="font-mono font-bold">uth-admin-2026</code>. Đặt biến môi trường <code className="font-mono font-bold">ADMIN_PASSWORD</code> trên Vercel khi triển khai chính thức.
            </div>
          )}

          <div className="text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Quay về Bản đồ 3D</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const backendMeta = BACKEND_LABEL[backend];

  return (
    <div className="h-[100dvh] overflow-y-auto select-text bg-slate-50 text-slate-900 font-sans print:h-auto print:overflow-visible">
      {/* Top Navigation Shell */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 transition shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span className="hidden sm:inline">Bản đồ 3D</span>
            </Link>
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-slate-950 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4 text-sky-400" strokeWidth={1.75} />
              </span>
              <div className="min-w-0">
                <h1 className="text-sm font-extrabold text-slate-900 truncate">
                  3DMapUTH Command Center
                </h1>
                <p className="text-[11px] text-slate-500 truncate hidden sm:block">
                  Quản trị vận hành & Thu thập dữ liệu Khuôn viên UTH
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${backendMeta.cls}`}
            >
              <Database className="w-3 h-3" strokeWidth={1.75} />
              <span>{backendMeta.label}</span>
            </span>

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-xs font-bold text-slate-700 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Đăng xuất</span>
            </button>
          </div>
        </div>

        {/* Module Tab Strip */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-2.5 flex items-center gap-1.5 overflow-x-auto">
          {TAB_ITEMS.map((tab) => {
            const active = activeTab === tab.id;
            const badge =
              tab.id === 'feedback' && openFeedbackCount > 0 ? openFeedbackCount : undefined;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100/80 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
                }`}
              >
                <tab.Icon className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>{tab.label}</span>
                {badge !== undefined && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                      active ? 'bg-rose-500 text-white' : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {usingDefaultPassword && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-2.5 text-xs text-amber-900 print:hidden">
            <strong>Lưu ý bảo mật:</strong> Bạn đang dùng mật khẩu mặc định (<code className="font-mono font-bold">uth-admin-2026</code>). Hãy thêm biến <code className="font-mono font-bold">ADMIN_PASSWORD</code> trong Vercel Environment Variables để bảo vệ trang quản trị.
          </div>
        )}

        {backend !== 'postgres' && (
          <div className="bg-blue-50 border border-blue-200 rounded-2xl px-4 py-2.5 text-xs text-blue-900 print:hidden space-y-1">
            <div>
              <strong>Lưu ý lưu trữ dữ liệu ({backendMeta.label}):</strong> Chưa kết nối được PostgreSQL Cloud. Trên Vercel, dữ liệu tạm sẽ reset mỗi khi deploy mới.
            </div>
            {analytics?.pgDiagnostic && (
              <div className="text-[11px] font-mono text-blue-800/90">
                Chẩn đoán: {analytics.pgDiagnostic}
              </div>
            )}
          </div>
        )}

        {activeTab === 'analytics' && (
          <AnalyticsDashboardTab
            data={analytics}
            loading={dataLoading}
            range={range}
            onRangeChange={setRange}
            onRefresh={() => void fetchAllAdminData(range)}
            onDemoAction={handleDemoAction}
            onJumpToRoomKeyword={(kw) => {
              setPrefillKeyword(kw);
              setActiveTab('rooms');
            }}
            busyAction={busyAction}
          />
        )}

        {activeTab === 'gpa' && (
          <GpaAnalyticsTab
            data={gpaData}
            loading={dataLoading}
            onRefresh={() => fetchAllAdminData(range)}
          />
        )}

        {activeTab === 'announcements' && (
          <AnnouncementsTab
            items={announcements}
            onChanged={() => fetchAllAdminData(range)}
          />
        )}

        {activeTab === 'feedback' && (
          <FeedbackQueueTab
            items={feedback}
            onChanged={() => fetchAllAdminData(range)}
          />
        )}

        {activeTab === 'rooms' && (
          <RoomsCmsTab
            overrides={roomOverrides}
            prefillKeyword={prefillKeyword}
            onClearPrefillKeyword={() => setPrefillKeyword(undefined)}
            onChanged={() => fetchAllAdminData(range)}
          />
        )}

        {activeTab === 'ai' && (
          <AiKnowledgeTab
            builtIn={aiBuiltIn}
            custom={aiCustom}
            onChanged={() => fetchAllAdminData(range)}
          />
        )}

        {activeTab === 'qr' && <QrOperationsTab qrScanCounts={qrScanCounts} />}
      </main>
    </div>
  );
}

export default function AdminPortalPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm font-semibold text-slate-500">
          Đang mở Trang Quản trị 3DMapUTH...
        </div>
      }
    >
      <AdminPortalContent />
    </Suspense>
  );
}
