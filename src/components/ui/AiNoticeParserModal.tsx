'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BellRing,
  Loader2,
  MessageSquareText,
  Navigation,
  Sparkles,
  X,
} from 'lucide-react';
import { buildAiJsonHeaders } from '@/lib/ai/clientKey';
import { NoticeParseResponse } from '@/lib/ai/schemas';
import { useNavigationStore } from '@/store/useNavigationStore';
import { getIosGlassClass, useEnvironmentStore } from '@/store/useEnvironmentStore';

export interface AiNoticeParserModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const IOS_EASE: [number, number, number, number] = [0.32, 0.72, 0, 1];

const SAMPLE_NOTICES = [
  {
    label: 'Mẫu: Đổi phòng Zalo',
    text: 'Thông báo lớp Lập trình Web: Chiều nay cô đổi từ phòng B302 sang phòng C204 lúc 13:30 - 16:00 nhé các bạn, nhớ mang laptop!',
  },
  {
    label: 'Mẫu: Lịch thi 2 ca',
    text: 'Lịch thi cuối kỳ hôm nay: Ca 1 Mạng máy tính lúc 07:30 - 09:00 tại phòng B302; Ca 2 Cơ sở dữ liệu lúc 13:30 - 15:00 tại phòng D.501. Nhớ mang Thẻ sinh viên.',
  },
];

export function AiNoticeParserModal({ isOpen, onClose }: AiNoticeParserModalProps) {
  const setDailySchedule = useNavigationStore((s) => s.setDailySchedule);
  const requestAiNavigationFlow = useNavigationStore((s) => s.requestAiNavigationFlow);

  const timeOfDay = useEnvironmentStore((s) => s.resolvedTimeOfDay);
  const isNight = timeOfDay === 'night';
  const glassSheet = getIosGlassClass(timeOfDay, 'sheet');

  const [noticeText, setNoticeText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<NoticeParseResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleParse = async (textOverride?: string) => {
    const raw = (textOverride ?? noticeText).trim();
    if (raw.length < 5 || isLoading) return;
    if (textOverride) setNoticeText(textOverride);

    setIsLoading(true);
    setErrorMsg(null);
    setResult(null);

    try {
      const res = await fetch('/api/ai-notice-parse', {
        method: 'POST',
        headers: buildAiJsonHeaders(),
        body: JSON.stringify({ noticeText: raw }),
      });
      const data: unknown = await res.json();
      if (!res.ok) {
        const err = data as { error?: string };
        throw new Error(err.error ?? 'Không thể đọc thông báo này.');
      }
      setResult(data as NoticeParseResponse);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi kết nối AI đọc thông báo.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleApplyToMap = () => {
    if (!result || result.items.length === 0) return;
    setDailySchedule(result.items);
    const firstMatched = result.items.find(
      (it) => it.matchedCampus && it.matchedBuilding && it.matchedRoomCode
    );
    if (firstMatched?.matchedCampus && firstMatched.matchedBuilding && firstMatched.matchedRoomCode) {
      requestAiNavigationFlow({
        campus: firstMatched.matchedCampus,
        buildingCode: firstMatched.matchedBuilding,
        roomCode: firstMatched.matchedRoomCode,
      });
    }
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="notice-parser-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-slate-950/50 sm:backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 pointer-events-auto"
        >
          <motion.div
            key="notice-parser-sheet"
            initial={{ y: '100%', opacity: 0.7 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.7 }}
            transition={{ duration: 0.32, ease: IOS_EASE }}
            onClick={(e) => e.stopPropagation()}
            className={`${glassSheet} w-full sm:max-w-md max-h-[88dvh] rounded-t-[30px] sm:rounded-[30px] flex flex-col overflow-hidden`}
          >
            {/* Header */}
            <div
              className={`px-5 py-4 border-b flex items-center justify-between ${
                isNight ? 'border-slate-700/70' : 'border-white/70'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-amber-500 to-rose-500 text-white flex items-center justify-center shadow-sm">
                  <MessageSquareText className="w-4.5 h-4.5" strokeWidth={1.6} />
                </div>
                <div>
                  <h2 className={`text-sm font-extrabold ${isNight ? 'text-white' : 'text-slate-900'}`}>
                    AI Đọc Thông báo Đổi phòng
                  </h2>
                  <p className={`text-[11px] font-medium ${isNight ? 'text-slate-300' : 'text-slate-500'}`}>
                    Dán tin nhắn Zalo / Email → Tự ghim bản đồ & Đếm ngược
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className={`p-1.5 rounded-full cursor-pointer ${
                  isNight ? 'bg-slate-800 text-slate-300' : 'bg-slate-200/70 text-slate-600'
                }`}
                aria-label="Đóng"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>

            {/* Body */}
            <div className="p-4 space-y-3 overflow-y-auto">
              {/* Quick 1-Tap Demo Samples */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {SAMPLE_NOTICES.map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => void handleParse(s.text)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                      isNight
                        ? 'bg-slate-800/80 border-slate-700 text-sky-300 hover:bg-slate-700'
                        : 'bg-white/75 border-slate-200 text-blue-700 hover:bg-white'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <textarea
                rows={4}
                value={noticeText}
                onChange={(e) => setNoticeText(e.target.value)}
                placeholder="Dán tin nhắn Zalo group lớp hoặc thông báo giảng viên (VD: Chiều nay đổi từ B302 sang C204 lúc 13:30)..."
                className={`w-full px-3.5 py-2.5 rounded-2xl text-xs font-medium border focus:outline-none focus:ring-2 resize-none ${
                  isNight
                    ? 'bg-slate-800/80 border-slate-700 text-white placeholder:text-slate-400 focus:border-sky-400 focus:ring-sky-400/20'
                    : 'bg-white/80 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-blue-400 focus:ring-blue-500/20'
                }`}
              />

              {errorMsg && (
                <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-400/40 text-rose-500 text-xs font-semibold">
                  {errorMsg}
                </div>
              )}

              <button
                type="button"
                disabled={noticeText.trim().length < 5 || isLoading}
                onClick={() => void handleParse()}
                className={`w-full py-3 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-45 ${
                  isNight
                    ? 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                }`}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />
                    <span>AI đang đọc hiểu thông báo...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" strokeWidth={1.75} />
                    <span>Trích xuất phòng & giờ học</span>
                  </>
                )}
              </button>

              {result && (
                <div
                  className={`p-3.5 rounded-2xl border space-y-2.5 ${
                    isNight
                      ? 'bg-slate-800/75 border-slate-700 text-slate-100'
                      : 'bg-white/80 border-white text-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500/20 text-amber-500">
                      {result.alertTag === 'ROOM_CHANGE'
                        ? 'ĐỔI PHÒNG'
                        : result.alertTag === 'EXAM'
                          ? 'LỊCH THI'
                          : result.alertTag === 'EVENT'
                            ? 'SỰ KIỆN'
                            : 'LỊCH HỌC'}
                    </span>
                    <span className="text-xs font-bold truncate">{result.summary}</span>
                  </div>

                  {result.reminder && (
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-500">
                      <BellRing className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />
                      <span>{result.reminder}</span>
                    </div>
                  )}

                  {result.items.length > 0 && (
                    <div className="space-y-1.5">
                      {result.items.map((item, idx) => (
                        <div
                          key={`${item.rawRoomCode}_${idx}`}
                          className={`px-3 py-2 rounded-xl flex items-center justify-between gap-2 ${
                            isNight ? 'bg-slate-900/70' : 'bg-slate-100/80'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">{item.subject}</div>
                            <div className="text-[10.5px] text-slate-400">{item.timeSlot}</div>
                          </div>
                          <span className="px-2 py-0.5 rounded-lg bg-blue-600 text-white text-[11px] font-extrabold shrink-0">
                            {item.matchedRoomCode ?? item.rawRoomCode}
                          </span>
                        </div>
                      ))}

                      <button
                        type="button"
                        onClick={handleApplyToMap}
                        className="w-full mt-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-95 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                      >
                        <Navigation className="w-3.5 h-3.5" strokeWidth={1.75} />
                        <span>Nạp lên Dynamic Island & Dẫn đường ngay</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
