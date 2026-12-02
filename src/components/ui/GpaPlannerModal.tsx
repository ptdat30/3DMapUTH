'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Calculator,
  Camera,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  Loader2,
  Medal,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  Upload,
  X,
} from 'lucide-react';
import {
  calculateGraduationPlan,
  getMajorShortLabel,
  simulateFutureGpa,
  UTH_COHORTS,
  UTH_GRADE_SCALE,
  UTH_MAJORS,
} from '@/lib/gpa/calculator';

interface GpaPlannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  isNight: boolean;
}

interface ScannedCourseItem {
  code?: string;
  name: string;
  credits: number;
  score10?: number | null;
  score4?: number | null;
  letter?: string;
}

interface TranscriptScanApiResponse {
  isValidUthPortal: boolean;
  studentName?: string | null;
  gpa4: number | null;
  gpa10: number | null;
  earnedCredits: number | null;
  debtCredits: number;
  rankLabel?: string | null;
  courses: ScannedCourseItem[];
  notes?: string;
  error?: string;
}

interface LeaderboardEntry {
  rank: number;
  id: string;
  displayName: string;
  majorCode: string;
  majorLabel: string;
  cohort?: string;
  gpa4: number;
  gpa10?: number;
  earnedCredits: number;
  rankLabel: string;
  verifiedByAi: boolean;
  createdAt: string;
}

interface LeaderboardApiResponse {
  leaderboard: LeaderboardEntry[];
  summary: {
    totalTracked: number;
    totalOptIn: number;
    avgCampusGpa4: number;
  };
}

type ModalTab = 'planner' | 'leaderboard' | 'scale';

async function compressImageToDataUrl(file: File, maxDim = 1400): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Tệp ảnh không hợp lệ.'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function GpaPlannerModal({ isOpen, onClose, isNight }: GpaPlannerModalProps) {
  const [activeTab, setActiveTab] = useState<ModalTab>('planner');

  // Transcript / GPA inputs
  const [gpa4Input, setGpa4Input] = useState<string>('3.20');
  const [gpa10Input, setGpa10Input] = useState<string>('');
  const [earnedCreditsInput, setEarnedCreditsInput] = useState<string>('60');
  const [totalCredits, setTotalCredits] = useState<number>(120);
  const [debtCreditsInput, setDebtCreditsInput] = useState<string>('0');
  const [majorCode, setMajorCode] = useState<string>('CNTT');
  const [cohort, setCohort] = useState<string>('K23');

  // AI Scan states
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [scanning, setScanning] = useState<boolean>(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanNotice, setScanNotice] = useState<string | null>(null);
  const [verifiedByAi, setVerifiedByAi] = useState<boolean>(false);
  const [sourceMode, setSourceMode] = useState<'ai_scan' | 'manual'>('manual');
  const [scannedCourses, setScannedCourses] = useState<ScannedCourseItem[]>([]);

  // Simulator state
  const [simCredits, setSimCredits] = useState<number>(15);
  const [simExpectedGpa4, setSimExpectedGpa4] = useState<number>(4.0);

  // Opt-in Leaderboard & Save states
  const [optInLeaderboard, setOptInLeaderboard] = useState<boolean>(false);
  const [displayName, setDisplayName] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);
  const [savedSuccess, setSavedSuccess] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Leaderboard tab state
  const [lbMajorFilter, setLbMajorFilter] = useState<string>('ALL');
  const [lbLoading, setLbLoading] = useState<boolean>(false);
  const [lbData, setLbData] = useState<LeaderboardApiResponse | null>(null);

  const parsedGpa4 = useMemo(() => {
    const num = Number.parseFloat(gpa4Input.replace(',', '.'));
    return Number.isFinite(num) ? Math.max(0, Math.min(4, num)) : 0;
  }, [gpa4Input]);

  const parsedGpa10 = useMemo(() => {
    const num = Number.parseFloat(gpa10Input.replace(',', '.'));
    return Number.isFinite(num) ? Math.max(0, Math.min(10, num)) : undefined;
  }, [gpa10Input]);

  const parsedEarned = useMemo(() => {
    const num = Number.parseInt(earnedCreditsInput, 10);
    return Number.isFinite(num) ? Math.max(0, Math.min(250, num)) : 0;
  }, [earnedCreditsInput]);

  const parsedDebt = useMemo(() => {
    const num = Number.parseInt(debtCreditsInput, 10);
    return Number.isFinite(num) ? Math.max(0, Math.min(100, num)) : 0;
  }, [debtCreditsInput]);

  const plan = useMemo(
    () => calculateGraduationPlan(parsedGpa4, parsedEarned, totalCredits),
    [parsedGpa4, parsedEarned, totalCredits]
  );

  const simulation = useMemo(
    () => simulateFutureGpa(parsedGpa4, parsedEarned, simCredits, simExpectedGpa4),
    [parsedGpa4, parsedEarned, simCredits, simExpectedGpa4]
  );

  const upgradeCandidates = useMemo(() => {
    return scannedCourses
      .filter((c) => typeof c.score4 === 'number' && c.score4 < 3.5 && c.credits > 0)
      .sort((a, b) => (a.score4 ?? 4) - (b.score4 ?? 4))
      .slice(0, 5);
  }, [scannedCourses]);

  const fetchLeaderboard = useCallback(async (major: string) => {
    setLbLoading(true);
    try {
      const res = await fetch(`/api/gpa-records?major=${encodeURIComponent(major)}`, {
        cache: 'no-store',
      });
      if (!res.ok) return;
      const json = (await res.json()) as LeaderboardApiResponse;
      setLbData(json);
    } finally {
      setLbLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen || activeTab !== 'leaderboard') return;
    let cancelled = false;
    void fetch(`/api/gpa-records?major=${encodeURIComponent(lbMajorFilter)}`, {
      cache: 'no-store',
    })
      .then((res) => (res.ok ? (res.json() as Promise<LeaderboardApiResponse>) : null))
      .then((json) => {
        if (!cancelled && json) {
          setLbData(json);
        }
      })
      .catch(() => {
        // ignore transient network errors
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, activeTab, lbMajorFilter]);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    setScanning(true);
    setScanError(null);
    setScanNotice(null);
    setSavedSuccess(null);

    try {
      const dataUrl = await compressImageToDataUrl(file);
      const res = await fetch('/api/ai-transcript-scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageDataUrl: dataUrl }),
      });
      const text = await res.text();
      let payload: TranscriptScanApiResponse;
      try {
        payload = JSON.parse(text) as TranscriptScanApiResponse;
      } catch {
        throw new Error('Máy chủ AI tạm bận, bạn vui lòng thử lại sau ít giây.');
      }

      if (!res.ok) {
        throw new Error(payload.error || 'Không thể phân tích ảnh bảng điểm lúc này.');
      }

      if (payload.gpa4 === null) {
        setScanError(
          payload.notes ||
            'AI chưa đọc được điểm GPA hệ 4 trong ảnh. Hãy chụp rõ khu vực "Điểm trung bình tích lũy" trên portal.ut.edu.vn/transcript nhé!'
        );
        return;
      }

      setGpa4Input(payload.gpa4.toFixed(2));
      if (typeof payload.gpa10 === 'number') {
        setGpa10Input(payload.gpa10.toFixed(2));
      }
      if (typeof payload.earnedCredits === 'number') {
        setEarnedCreditsInput(String(payload.earnedCredits));
      }
      setDebtCreditsInput(String(payload.debtCredits ?? 0));
      setScannedCourses(payload.courses ?? []);
      setSourceMode('ai_scan');
      setVerifiedByAi(Boolean(payload.isValidUthPortal));

      if (payload.studentName && !displayName.trim()) {
        // Gợi ý tên viết gọn an toàn nếu sinh viên muốn tham gia Bảng Vàng sau này
        const parts = payload.studentName.trim().split(/\s+/);
        const suggested =
          parts.length >= 2
            ? `${parts.slice(0, -1).join(' ')} ${parts[parts.length - 1][0]}.`
            : payload.studentName.trim();
        setDisplayName(suggested);
      }

      setScanNotice(
        payload.isValidUthPortal
          ? `Đã quét thành công bảng điểm Portal UTH: GPA ${payload.gpa4.toFixed(2)}/4.00 (${
              payload.earnedCredits ?? 0
            } tín chỉ)!`
          : `Đã trích xuất GPA ${payload.gpa4.toFixed(2)}/4.00 từ ảnh (bạn có thể kiểm tra & chỉnh lại số liệu bên dưới).`
      );

      // Tự động gửi bản ghi thống kê ẩn danh về /admin (không kèm tên cá nhân)
      void fetch('/api/gpa-records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          majorCode,
          cohort,
          gpa4: payload.gpa4,
          gpa10: typeof payload.gpa10 === 'number' ? payload.gpa10 : undefined,
          earnedCredits: payload.earnedCredits ?? parsedEarned,
          totalProgramCredits: totalCredits,
          debtCredits: payload.debtCredits ?? 0,
          source: 'ai_scan',
          verifiedByAi: Boolean(payload.isValidUthPortal),
          optInLeaderboard: false,
          targetRank: payload.gpa4 >= 3.2 ? 'Xuất sắc' : 'Giỏi',
        }),
      });
    } catch (err: unknown) {
      setScanError(err instanceof Error ? err.message : 'Lỗi khi quét ảnh bảng điểm.');
    } finally {
      setScanning(false);
    }
  };

  const handleSaveRecord = async () => {
    setSaving(true);
    setSaveError(null);
    setSavedSuccess(null);
    try {
      const nextTarget =
        parsedGpa4 >= 3.6 ? 'Xuất sắc' : parsedGpa4 >= 3.2 ? 'Xuất sắc' : 'Giỏi';

      const res = await fetch('/api/gpa-records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: optInLeaderboard ? displayName.trim() || 'Sinh viên UTH' : undefined,
          majorCode,
          cohort,
          gpa4: parsedGpa4,
          gpa10: parsedGpa10,
          earnedCredits: parsedEarned,
          totalProgramCredits: totalCredits,
          debtCredits: parsedDebt,
          source: sourceMode,
          verifiedByAi,
          optInLeaderboard,
          targetRank: nextTarget,
        }),
      });

      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || 'Không thể lưu dữ liệu GPA.');
      }

      setSavedSuccess(
        optInLeaderboard
          ? 'Đã ghi danh lên Bảng Vàng Top GPA UTH thành công!'
          : 'Đã lưu dữ liệu thống kê ẩn danh về hệ thống thành công!'
      );
      if (optInLeaderboard) {
        void fetchLeaderboard(lbMajorFilter);
      }
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : 'Lỗi khi lưu dữ liệu GPA.');
    } finally {
      setSaving(false);
    }
  };

  const surfaceClass = isNight
    ? 'bg-slate-900 text-slate-100 border-slate-700/80'
    : 'bg-[#FFFBF2] text-slate-900 border-amber-200/70';

  const cardClass = isNight
    ? 'bg-slate-800/80 border-slate-700/70'
    : 'bg-white border-slate-200/80';

  const inputClass = isNight
    ? 'bg-slate-950/80 border-slate-700 text-white focus:border-blue-400'
    : 'bg-white border-slate-200 text-slate-900 focus:border-blue-500';

  return (
    <div
      className="fixed inset-0 z-[95] flex items-end sm:items-center justify-center bg-slate-950/60 sm:backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className={`relative w-full sm:max-w-2xl max-h-[92dvh] rounded-t-3xl sm:rounded-3xl border shadow-2xl flex flex-col overflow-hidden ${surfaceClass}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b ${
            isNight ? 'border-slate-800' : 'border-amber-200/70'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-md shrink-0">
              <GraduationCap className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold tracking-tight truncate">
                Máy tính GPA & Mục tiêu Tốt nghiệp UTH
              </h2>
              <p className={`text-[11px] truncate ${isNight ? 'text-slate-400' : 'text-slate-500'}`}>
                Quét bảng điểm Portal bằng AI · Tính tín chỉ A cần thêm · Bảng Vàng Opt-in
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className={`w-8 h-8 rounded-full flex items-center justify-center transition cursor-pointer ${
              isNight ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-200/70 text-slate-600'
            }`}
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div
          className={`flex items-center gap-1.5 px-4 sm:px-5 py-2.5 border-b ${
            isNight ? 'border-slate-800 bg-slate-900/70' : 'border-amber-100 bg-amber-50/40'
          }`}
        >
          {[
            { id: 'planner' as ModalTab, label: 'Tính GPA & Mục tiêu', Icon: Calculator },
            { id: 'leaderboard' as ModalTab, label: 'Bảng Vàng Top UTH', Icon: Trophy },
            { id: 'scale' as ModalTab, label: 'Thang điểm UTH', Icon: BookOpen },
          ].map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white shadow-sm'
                    : isNight
                      ? 'text-slate-300 hover:bg-slate-800'
                      : 'text-slate-600 hover:bg-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4">
          {activeTab === 'planner' && (
            <>
              {/* Step 1: AI Transcript Vision Scan Box */}
              <div
                className={`rounded-2xl border p-3.5 sm:p-4 ${
                  isNight
                    ? 'bg-indigo-950/35 border-indigo-500/35'
                    : 'bg-gradient-to-br from-blue-50/90 to-indigo-50/70 border-blue-200/80'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-600 text-white">
                        <Sparkles className="w-3 h-3" strokeWidth={1.75} />
                        AI VISION
                      </span>
                      <span className="text-xs font-extrabold">Quét ảnh Bảng điểm Portal UTH</span>
                    </div>
                    <p className={`text-[11px] leading-relaxed ${isNight ? 'text-slate-300' : 'text-slate-600'}`}>
                      Chụp màn hình tại{' '}
                      <a
                        href="https://portal.ut.edu.vn/transcript"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-blue-600 dark:text-sky-400 underline inline-flex items-center gap-0.5"
                      >
                        portal.ut.edu.vn/transcript
                        <ExternalLink className="w-3 h-3" strokeWidth={1.75} />
                      </a>{' '}
                      rồi tải lên — AI tự đọc GPA hệ 4, tín chỉ tích lũy & môn nên học cải thiện (không lưu ảnh gốc).
                    </p>
                  </div>

                  <div className="shrink-0">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handleFileChange(e)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={scanning}
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-bold shadow-sm transition cursor-pointer"
                    >
                      {scanning ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />
                          Đang đọc bảng điểm...
                        </>
                      ) : (
                        <>
                          <Camera className="w-4 h-4" strokeWidth={1.75} />
                          Tải ảnh bảng điểm
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {scanNotice && (
                  <div className="mt-3 flex items-start gap-2 rounded-xl px-3 py-2 bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />
                    <span>{scanNotice}</span>
                  </div>
                )}

                {scanError && (
                  <div className="mt-3 rounded-xl px-3 py-2 bg-rose-500/15 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-semibold">
                    {scanError}
                  </div>
                )}
              </div>

              {/* Step 2: Editable GPA Parameters */}
              <div className={`rounded-2xl border p-4 space-y-3 ${cardClass}`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    Thông số học tập hiện tại
                  </span>
                  {verifiedByAi && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <ShieldCheck className="w-3 h-3" strokeWidth={1.75} />
                      AI xác thực Portal UTH
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <label className="space-y-1">
                    <span className="text-[11px] font-bold text-slate-500">GPA tích lũy (Hệ 4)</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={gpa4Input}
                      onChange={(e) => {
                        setGpa4Input(e.target.value);
                        setSourceMode('manual');
                        setVerifiedByAi(false);
                      }}
                      placeholder="VD: 3.32"
                      className={`w-full px-3 py-2 rounded-xl border text-sm font-extrabold outline-none transition ${inputClass}`}
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-[11px] font-bold text-slate-500">TC đã tích lũy</span>
                    <input
                      type="number"
                      min={0}
                      max={250}
                      value={earnedCreditsInput}
                      onChange={(e) => setEarnedCreditsInput(e.target.value)}
                      placeholder="VD: 111"
                      className={`w-full px-3 py-2 rounded-xl border text-sm font-extrabold outline-none transition ${inputClass}`}
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-[11px] font-bold text-slate-500">Tổng TC ngành</span>
                    <div className="flex gap-1">
                      {[120, 135, 150].map((tc) => (
                        <button
                          key={tc}
                          type="button"
                          onClick={() => setTotalCredits(tc)}
                          className={`flex-1 py-2 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                            totalCredits === tc
                              ? 'bg-blue-600 text-white border-blue-600'
                              : isNight
                                ? 'bg-slate-900 text-slate-300 border-slate-700'
                                : 'bg-slate-50 text-slate-700 border-slate-200'
                          }`}
                        >
                          {tc}
                        </button>
                      ))}
                    </div>
                  </label>

                  <label className="space-y-1">
                    <span className="text-[11px] font-bold text-slate-500">Tín chỉ nợ</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={debtCreditsInput}
                      onChange={(e) => setDebtCreditsInput(e.target.value)}
                      placeholder="0"
                      className={`w-full px-3 py-2 rounded-xl border text-sm font-extrabold outline-none transition ${inputClass}`}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <label className="space-y-1">
                    <span className="text-[11px] font-bold text-slate-500">Nhóm ngành học (UTH)</span>
                    <select
                      value={majorCode}
                      onChange={(e) => setMajorCode(e.target.value)}
                      className={`w-full px-3 py-2 rounded-xl border text-xs font-bold outline-none transition ${inputClass}`}
                    >
                      {UTH_MAJORS.map((m) => (
                        <option key={m.code} value={m.code}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="text-[11px] font-bold text-slate-500">Khóa</span>
                      <select
                        value={cohort}
                        onChange={(e) => setCohort(e.target.value)}
                        className={`w-full px-3 py-2 rounded-xl border text-xs font-bold outline-none transition ${inputClass}`}
                      >
                        {UTH_COHORTS.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] font-bold text-slate-500">GPA Hệ 10 (tùy chọn)</span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={gpa10Input}
                        onChange={(e) => setGpa10Input(e.target.value)}
                        placeholder="VD: 7.91"
                        className={`w-full px-3 py-2 rounded-xl border text-xs font-bold outline-none transition ${inputClass}`}
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Step 3: Live Graduation Target Plan */}
              <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 text-white p-4 space-y-3.5 shadow-lg">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold text-sky-300 uppercase tracking-wider">
                      Lộ trình Mục tiêu Tốt nghiệp
                    </div>
                    <div className="flex items-baseline gap-2.5 mt-0.5">
                      <span className="text-3xl font-extrabold tracking-tight">
                        {parsedGpa4.toFixed(2)}
                      </span>
                      <span className="text-xs font-bold text-slate-300">/ 4.00</span>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-emerald-400/20 text-emerald-300 border border-emerald-400/40">
                        {plan.currentRank}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-3 text-right">
                    <div className="px-3 py-1.5 rounded-xl bg-white/10">
                      <div className="text-[10px] text-slate-300 font-semibold">Còn lại</div>
                      <div className="text-sm font-extrabold text-sky-300">
                        {plan.remainingCredits} TC
                      </div>
                    </div>
                    <div className="px-3 py-1.5 rounded-xl bg-white/10">
                      <div className="text-[10px] text-slate-300 font-semibold">GPA tối đa</div>
                      <div className="text-sm font-extrabold text-amber-300">
                        {plan.maxPossibleGpa4.toFixed(2)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Progress bar toward totalCredits */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-semibold text-slate-300">
                    <span>
                      Tiến độ tín chỉ: {parsedEarned} / {totalCredits} TC
                    </span>
                    <span>{Math.min(100, Math.round((parsedEarned / Math.max(1, totalCredits)) * 100))}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all"
                      style={{
                        width: `${Math.min(100, Math.round((parsedEarned / Math.max(1, totalCredits)) * 100))}%`,
                      }}
                    />
                  </div>
                </div>

                {/* 3 Milestones: Xuất sắc 3.60 / Giỏi 3.20 / Khá 2.50 */}
                <div className="space-y-2">
                  {plan.milestones.map((m) => (
                    <div
                      key={m.rank}
                      className={`rounded-xl p-3 border ${
                        m.achieved
                          ? 'bg-emerald-500/15 border-emerald-400/35'
                          : m.achievableWithinRemaining
                            ? 'bg-white/10 border-sky-400/30'
                            : 'bg-amber-500/10 border-amber-400/30'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <div className="flex items-center gap-1.5">
                          <Target
                            className={`w-4 h-4 ${
                              m.achieved
                                ? 'text-emerald-300'
                                : m.achievableWithinRemaining
                                  ? 'text-sky-300'
                                  : 'text-amber-300'
                            }`}
                            strokeWidth={1.75}
                          />
                          <span className="text-xs font-extrabold">
                            Mục tiêu {m.rank} (≥ {m.threshold.toFixed(2)})
                          </span>
                        </div>
                        <span
                          className={`text-[11px] font-extrabold px-2 py-0.5 rounded-full ${
                            m.achieved
                              ? 'bg-emerald-400/25 text-emerald-200'
                              : m.achievableWithinRemaining
                                ? 'bg-sky-400/25 text-sky-200'
                                : 'bg-amber-400/25 text-amber-200'
                          }`}
                        >
                          {m.achieved ? 'Đã đạt' : `Cần +${m.creditsOfANeeded} TC điểm A`}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-200 leading-relaxed">{m.advice}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Optional: AI-detected Upgrade Candidate Courses */}
              {upgradeCandidates.length > 0 && (
                <div className={`rounded-2xl border p-4 space-y-2.5 ${cardClass}`}>
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-amber-500" strokeWidth={1.75} />
                    <span className="text-xs font-extrabold">
                      Gợi ý môn học cải thiện điểm (từ ảnh vừa quét)
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {upgradeCandidates.map((c, idx) => (
                      <div
                        key={`${c.name}-${idx}`}
                        className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs ${
                          isNight ? 'bg-slate-900/70' : 'bg-amber-50/70'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-bold truncate">{c.name}</div>
                          <div className="text-[11px] text-slate-500">{c.credits} tín chỉ</div>
                        </div>
                        <div className="shrink-0 text-right">
                          <span className="font-extrabold text-amber-600">
                            {c.score4?.toFixed(2)} ({c.letter || 'Thấp'})
                          </span>
                          <div className="text-[10px] text-emerald-600 font-semibold">
                            Học lên A → +{((4 - (c.score4 ?? 3)) * c.credits / Math.max(1, parsedEarned)).toFixed(3)} GPA
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Step 4: Next Semester Simulator */}
              <div className={`rounded-2xl border p-4 space-y-3 ${cardClass}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Award className="w-4 h-4 text-blue-600" strokeWidth={1.75} />
                    <span className="text-xs font-extrabold">Giả lập Học kỳ tiếp theo</span>
                  </div>
                  <span className="text-xs font-extrabold text-blue-600">
                    GPA mới: {simulation.newGpa4.toFixed(2)} ({simulation.delta >= 0 ? '+' : ''}
                    {simulation.delta.toFixed(2)}) · {simulation.newRank}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-[11px] font-bold text-slate-500 mb-1">
                      <span>Số tín chỉ đăng ký thêm</span>
                      <span className="text-blue-600">{simCredits} TC</span>
                    </div>
                    <input
                      type="range"
                      min={3}
                      max={24}
                      step={1}
                      value={simCredits}
                      onChange={(e) => setSimCredits(Number(e.target.value))}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-slate-500 mb-1">Điểm kỳ vọng trung bình</div>
                    <div className="flex gap-1.5">
                      {[
                        { label: 'A (4.0)', val: 4.0 },
                        { label: 'B+ (3.5)', val: 3.5 },
                        { label: 'B (3.0)', val: 3.0 },
                        { label: 'C+ (2.5)', val: 2.5 },
                      ].map((opt) => (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => setSimExpectedGpa4(opt.val)}
                          className={`flex-1 py-1.5 rounded-lg text-[11px] font-extrabold border transition cursor-pointer ${
                            simExpectedGpa4 === opt.val
                              ? 'bg-blue-600 text-white border-blue-600'
                              : isNight
                                ? 'bg-slate-900 border-slate-700 text-slate-300'
                                : 'bg-slate-50 border-slate-200 text-slate-700'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Step 5: Save to Admin Stats & Optional Opt-in Leaderboard */}
              <div className={`rounded-2xl border p-4 space-y-3 ${cardClass}`}>
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={optInLeaderboard}
                    onChange={(e) => setOptInLeaderboard(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-blue-600 rounded cursor-pointer"
                  />
                  <div className="space-y-0.5">
                    <div className="text-xs font-extrabold">
                      Tự nguyện ghi danh lên Bảng Vàng Top GPA UTH (Công khai)
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Bạn có thể dùng tên viết tắt hoặc biệt danh. Nếu không tích, chỉ lưu số liệu ẩn danh cho thống kê học lực toàn trường.
                    </p>
                  </div>
                </label>

                {optInLeaderboard && (
                  <input
                    type="text"
                    maxLength={60}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Tên hiển thị / Biệt danh (VD: Huỳnh Phong Đ. hoặc K23 CNTT)"
                    className={`w-full px-3 py-2 rounded-xl border text-xs font-bold outline-none transition ${inputClass}`}
                  />
                )}

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSaveRecord()}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-extrabold shadow-sm transition cursor-pointer"
                  >
                    {saving ? (
                      <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />
                    ) : (
                      <Upload className="w-4 h-4" strokeWidth={1.75} />
                    )}
                    {optInLeaderboard ? 'Lưu & Ghi danh Bảng Vàng UTH' : 'Lưu kế hoạch GPA'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('leaderboard')}
                    className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
                      isNight
                        ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Trophy className="w-3.5 h-3.5 text-amber-500" strokeWidth={1.75} />
                    Xem Bảng Vàng Top UTH
                  </button>
                </div>

                {savedSuccess && (
                  <div className="rounded-xl px-3 py-2 bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                    {savedSuccess}
                  </div>
                )}
                {saveError && (
                  <div className="rounded-xl px-3 py-2 bg-rose-500/15 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-bold">
                    {saveError}
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === 'leaderboard' && (
            <div className="space-y-3.5">
              {/* Major Filter Pills */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => setLbMajorFilter('ALL')}
                    className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                      lbMajorFilter === 'ALL'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : isNight
                          ? 'bg-slate-800 text-slate-300 border-slate-700'
                          : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    Toàn trường
                  </button>
                  {UTH_MAJORS.map((m) => (
                    <button
                      key={m.code}
                      type="button"
                      onClick={() => setLbMajorFilter(m.code)}
                      className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                        lbMajorFilter === m.code
                          ? 'bg-blue-600 text-white border-blue-600'
                          : isNight
                            ? 'bg-slate-800 text-slate-300 border-slate-700'
                            : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      {m.shortLabel}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => void fetchLeaderboard(lbMajorFilter)}
                  className={`shrink-0 p-2 rounded-xl border cursor-pointer ${
                    isNight ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                  aria-label="Làm mới bảng xếp hạng"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${lbLoading ? 'animate-spin' : ''}`} strokeWidth={1.75} />
                </button>
              </div>

              {/* Campus Overview Strip */}
              {lbData && (
                <div className="grid grid-cols-3 gap-2">
                  <div className={`rounded-xl border p-3 text-center ${cardClass}`}>
                    <div className="text-[11px] font-semibold text-slate-500">Tổng lượt tính GPA</div>
                    <div className="text-lg font-extrabold text-blue-600">{lbData.summary.totalTracked}</div>
                  </div>
                  <div className={`rounded-xl border p-3 text-center ${cardClass}`}>
                    <div className="text-[11px] font-semibold text-slate-500">GPA TB toàn trường</div>
                    <div className="text-lg font-extrabold text-emerald-600">
                      {lbData.summary.avgCampusGpa4.toFixed(2)}
                    </div>
                  </div>
                  <div className={`rounded-xl border p-3 text-center ${cardClass}`}>
                    <div className="text-[11px] font-semibold text-slate-500">SV trên Bảng Vàng</div>
                    <div className="text-lg font-extrabold text-amber-600">{lbData.summary.totalOptIn}</div>
                  </div>
                </div>
              )}

              {/* Leaderboard List */}
              {lbLoading && !lbData ? (
                <div className="py-12 flex flex-col items-center gap-2 text-slate-400">
                  <Loader2 className="w-6 h-6 animate-spin" strokeWidth={1.75} />
                  <span className="text-xs font-semibold">Đang tải Bảng Vàng GPA UTH...</span>
                </div>
              ) : lbData && lbData.leaderboard.length > 0 ? (
                <div className="space-y-2">
                  {lbData.leaderboard.map((entry) => {
                    const topStyle =
                      entry.rank === 1
                        ? 'bg-amber-50 border-amber-300 text-amber-900'
                        : entry.rank === 2
                          ? 'bg-slate-100 border-slate-300 text-slate-800'
                          : entry.rank === 3
                            ? 'bg-orange-50 border-orange-300 text-orange-900'
                            : cardClass;

                    return (
                      <div
                        key={entry.id}
                        className={`flex items-center justify-between gap-3 px-3.5 py-3 rounded-2xl border ${
                          isNight && entry.rank > 3 ? cardClass : topStyle
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-8 h-8 rounded-xl flex items-center justify-center font-extrabold text-xs shrink-0 ${
                              entry.rank === 1
                                ? 'bg-amber-400 text-amber-950'
                                : entry.rank === 2
                                  ? 'bg-slate-300 text-slate-900'
                                  : entry.rank === 3
                                    ? 'bg-orange-400 text-white'
                                    : isNight
                                      ? 'bg-slate-700 text-slate-200'
                                      : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {entry.rank <= 3 ? <Medal className="w-4 h-4" strokeWidth={1.75} /> : `#${entry.rank}`}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs sm:text-sm font-extrabold truncate">
                                {entry.displayName}
                              </span>
                              {entry.verifiedByAi && (
                                <span
                                  title="Đã quét xác thực ảnh Portal UTH bằng AI"
                                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold bg-emerald-500/15 text-emerald-700"
                                >
                                  <ShieldCheck className="w-2.5 h-2.5" strokeWidth={2} />
                                  AI
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] opacity-75 truncate">
                              {getMajorShortLabel(entry.majorCode)}
                              {entry.cohort ? ` · ${entry.cohort}` : ''} · {entry.earnedCredits} TC ·{' '}
                              {entry.rankLabel}
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="text-base font-extrabold">{entry.gpa4.toFixed(2)}</div>
                          {typeof entry.gpa10 === 'number' && (
                            <div className="text-[10px] font-semibold opacity-70">
                              Hệ 10: {entry.gpa10.toFixed(2)}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className={`rounded-2xl border p-8 text-center space-y-2 ${cardClass}`}>
                  <Trophy className="w-8 h-8 mx-auto text-amber-400" strokeWidth={1.5} />
                  <div className="text-sm font-extrabold">Chưa có sinh viên ghi danh trong nhóm này</div>
                  <p className="text-xs text-slate-500">
                    Hãy là người đầu tiên quét bảng điểm Portal UTH và ghi danh lên Bảng Vàng nhé!
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('planner')}
                    className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Quét bảng điểm ngay
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'scale' && (
            <div className="space-y-3">
              <div className={`rounded-2xl border p-4 ${cardClass}`}>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-3">
                  Bảng quy đổi thang điểm tín chỉ UTH
                </h3>
                <div className="grid grid-cols-4 text-[11px] font-extrabold text-slate-500 pb-2 border-b border-slate-200/70">
                  <span>Điểm chữ</span>
                  <span>Thang 10</span>
                  <span>Hệ 4.00</span>
                  <span>Đánh giá</span>
                </div>
                <div className="divide-y divide-slate-200/50">
                  {UTH_GRADE_SCALE.map((row) => (
                    <div key={row.letter} className="grid grid-cols-4 py-2 text-xs font-bold items-center">
                      <span className="font-extrabold text-blue-600">{row.letter}</span>
                      <span>
                        {row.min10.toFixed(1)} – {row.max10.toFixed(1)}
                      </span>
                      <span className="font-extrabold">{row.gpa4.toFixed(1)}</span>
                      <span className="text-slate-500 font-semibold">{row.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className={`rounded-2xl border p-4 space-y-2 ${cardClass}`}>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Mốc xếp loại tốt nghiệp (Hệ 4.00)
                </h3>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {[
                    { rank: 'Xuất sắc', range: '3.60 – 4.00', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
                    { rank: 'Giỏi', range: '3.20 – 3.59', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
                    { rank: 'Khá', range: '2.50 – 3.19', cls: 'bg-blue-50 text-blue-800 border-blue-200' },
                    { rank: 'Trung bình', range: '2.00 – 2.49', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
                  ].map((r) => (
                    <div key={r.rank} className={`px-3 py-2 rounded-xl border font-bold ${r.cls}`}>
                      <div>{r.rank}</div>
                      <div className="text-[11px] opacity-80">{r.range}</div>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-slate-500 pt-1">
                  Lưu ý quy chế tín chỉ: Hạng tốt nghiệp loại Xuất sắc và Giỏi có thể bị giảm 1 mức nếu khối lượng học phần phải học lại vượt quá 5% tổng số tín chỉ quy định của chương trình hoặc bị kỷ luật từ mức cảnh cáo trở lên.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
