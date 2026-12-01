'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Flag, Send, X } from 'lucide-react';
import { useNavigationStore } from '@/store/useNavigationStore';
import { getIosGlassClass, useEnvironmentStore } from '@/store/useEnvironmentStore';
import type { FeedbackCategory } from '@/types/admin';

export interface StudentFeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CATEGORIES: Array<{ id: FeedbackCategory; label: string }> = [
  { id: 'wrong_location', label: 'Sai vị trí / phòng' },
  { id: 'room_facility', label: 'Sự cố cơ sở vật chất' },
  { id: 'map_bug', label: 'Lỗi ứng dụng 3D/2D' },
  { id: 'suggestion', label: 'Góp ý tính năng' },
];

export function StudentFeedbackModal({ isOpen, onClose }: StudentFeedbackModalProps) {
  const campus = useNavigationStore((s) => s.currentCampusCode);
  const selectedBuilding = useNavigationStore((s) => s.selectedBuildingCode);
  const targetRoom = useNavigationStore((s) => s.targetRoom);
  const timeOfDay = useEnvironmentStore((s) => s.resolvedTimeOfDay);
  const isNight = timeOfDay === 'night';
  const glassSheet = getIosGlassClass(timeOfDay, 'sheet');

  const [category, setCategory] = useState<FeedbackCategory>('wrong_location');
  const [roomCode, setRoomCode] = useState('');
  const [message, setMessage] = useState('');
  const [contact, setContact] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const effectiveRoom = roomCode.trim() || targetRoom?.code || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim().length < 5) {
      setError('Vui lòng mô tả ít nhất 5 ký tự để Admin kiểm tra nhé.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          campus,
          buildingCode: selectedBuilding ?? targetRoom?.buildingCode ?? undefined,
          roomCode: effectiveRoom || undefined,
          category,
          message: message.trim(),
          contact: contact.trim() || undefined,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || 'Gửi phản hồi thất bại.');
      }
      setSubmitted(true);
      setMessage('');
      setRoomCode('');
      setContact('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể gửi phản hồi lúc này.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setSubmitted(false);
    setError(null);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
          className="fixed inset-0 z-50 bg-slate-950/50 sm:backdrop-blur-[4px] flex items-end sm:items-center justify-center p-0 sm:p-4 pointer-events-auto"
        >
          <motion.div
            initial={{ y: 40, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 30, opacity: 0, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className={`${glassSheet} w-full max-w-md rounded-t-[30px] sm:rounded-[28px] p-5`}
          >
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-2xl bg-gradient-to-br from-rose-500 to-orange-500 text-white flex items-center justify-center shadow-sm">
                  <Flag className="w-4 h-4" strokeWidth={1.75} />
                </span>
                <div>
                  <h2 className={`text-sm font-extrabold ${isNight ? 'text-white' : 'text-slate-900'}`}>
                    Báo lỗi bản đồ / Sự cố phòng
                  </h2>
                  <p className={`text-[11px] ${isNight ? 'text-slate-400' : 'text-slate-500'}`}>
                    Gửi trực tiếp về Trung tâm Quản trị 3DMapUTH
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className={`p-1.5 rounded-full cursor-pointer ${
                  isNight ? 'bg-slate-800 text-slate-300' : 'bg-slate-200/70 text-slate-500'
                }`}
              >
                <X className="w-4 h-4" strokeWidth={2} />
              </button>
            </div>

            {submitted ? (
              <div className="py-6 text-center space-y-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" strokeWidth={1.5} />
                <div className={`text-sm font-bold ${isNight ? 'text-white' : 'text-slate-900'}`}>
                  Cảm ơn bạn đã đóng góp!
                </div>
                <p className={`text-xs ${isNight ? 'text-slate-300' : 'text-slate-600'}`}>
                  Báo cáo của bạn đã được chuyển về trang Quản trị UTH để kiểm tra và cập nhật.
                </p>
                <button
                  type="button"
                  onClick={handleClose}
                  className="mt-2 px-5 py-2 rounded-full bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                <div className="grid grid-cols-2 gap-1.5">
                  {CATEGORIES.map((c) => {
                    const active = category === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setCategory(c.id)}
                        className={`px-2.5 py-2 rounded-xl text-[11.5px] font-bold border transition cursor-pointer ${
                          active
                            ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                            : isNight
                              ? 'bg-slate-900/70 text-slate-300 border-slate-700 hover:border-slate-500'
                              : 'bg-white/80 text-slate-700 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {c.label}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={`block text-[11px] font-bold mb-1 ${isNight ? 'text-slate-300' : 'text-slate-600'}`}>
                      Cơ sở / Tòa
                    </label>
                    <div
                      className={`px-3 py-2 rounded-xl text-xs font-semibold border ${
                        isNight
                          ? 'bg-slate-900/60 border-slate-700 text-slate-200'
                          : 'bg-slate-100/80 border-slate-200 text-slate-700'
                      }`}
                    >
                      {campus.toUpperCase()}
                      {selectedBuilding ? ` · ${selectedBuilding.replace(/^toa_/i, 'Tòa ').toUpperCase()}` : ''}
                    </div>
                  </div>
                  <div>
                    <label className={`block text-[11px] font-bold mb-1 ${isNight ? 'text-slate-300' : 'text-slate-600'}`}>
                      Mã phòng (nếu có)
                    </label>
                    <input
                      type="text"
                      value={roomCode || targetRoom?.code || ''}
                      onChange={(e) => setRoomCode(e.target.value)}
                      placeholder="VD: B302"
                      className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        isNight
                          ? 'bg-slate-900/80 border-slate-700 text-white placeholder:text-slate-500'
                          : 'bg-white/90 border-slate-200 text-slate-900 placeholder:text-slate-400'
                      }`}
                    />
                  </div>
                </div>

                <div>
                  <label className={`block text-[11px] font-bold mb-1 ${isNight ? 'text-slate-300' : 'text-slate-600'}`}>
                    Mô tả chi tiết *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="VD: Phòng B302 máy chiếu bị mờ / Cổng vào tòa D đang đóng..."
                    className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none ${
                      isNight
                        ? 'bg-slate-900/80 border-slate-700 text-white placeholder:text-slate-500'
                        : 'bg-white/90 border-slate-200 text-slate-900 placeholder:text-slate-400'
                    }`}
                  />
                </div>

                <div>
                  <input
                    type="text"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="MSSV hoặc Email (không bắt buộc)"
                    className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      isNight
                        ? 'bg-slate-900/80 border-slate-700 text-white placeholder:text-slate-500'
                        : 'bg-white/90 border-slate-200 text-slate-900 placeholder:text-slate-400'
                    }`}
                  />
                </div>

                {error && <p className="text-xs font-semibold text-rose-500">{error}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer shadow-sm"
                >
                  <Send className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>{submitting ? 'Đang gửi...' : 'Gửi báo cáo cho Admin'}</span>
                </button>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
