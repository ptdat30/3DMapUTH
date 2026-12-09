'use client';

import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Upload,
  ScanLine,
  Loader2,
  CheckCircle2,
  AlertCircle,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { useNavigationStore } from '@/store/useNavigationStore';
import { MatchedScheduleItem, ScheduleScanResponse } from '@/lib/ai/schemas';
import { buildAiJsonHeaders } from '@/lib/ai/clientKey';
import { runVisionSwarm, useAiSwarmStore } from '@/store/useAiSwarmStore';

export interface ScheduleScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const IOS_EASE: [number, number, number, number] = [0.32, 0.72, 0, 1];

export function ScheduleScannerModal({ isOpen, onClose }: ScheduleScannerModalProps) {
  const setDailySchedule = useNavigationStore((state) => state.setDailySchedule);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [scannedItems, setScannedItems] = useState<MatchedScheduleItem[]>([]);
  const [notes, setNotes] = useState<string | undefined>(undefined);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Vui lòng chọn tệp hình ảnh (PNG, JPG, WEBP).');
      return;
    }

    setErrorMsg(null);
    setScannedItems([]);
    setNotes(undefined);

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleScanSchedule = async () => {
    if (!previewUrl || isScanning) return;
    setIsScanning(true);
    setErrorMsg(null);
    runVisionSwarm('scanning', 'Đọc ảnh Thời khóa biểu UTH...', 'schedule-preview-box');

    try {
      const res = await fetch('/api/ai-schedule-scan', {
        method: 'POST',
        headers: buildAiJsonHeaders(),
        body: JSON.stringify({ imageDataUrl: previewUrl }),
      });

      const data: unknown = await res.json();
      if (!res.ok) {
        const errObj = data as { error?: string };
        throw new Error(errObj.error ?? 'Không thể phân tích ảnh thời khóa biểu.');
      }

      const parsed = data as ScheduleScanResponse;
      setScannedItems(parsed.items);
      setNotes(parsed.notes);

      if (parsed.items.length === 0) {
        useAiSwarmStore.getState().hideAllCursors();
        setErrorMsg(
          parsed.notes || 'Không tìm thấy phòng học nào trong ảnh. Hãy thử ảnh chụp rõ hơn.'
        );
      } else {
        runVisionSwarm(
          'complete',
          `Đã trích xuất ${parsed.items.length} tiết học`,
          'schedule-preview-box',
          'schedule-attach-btn'
        );
      }
    } catch (err: unknown) {
      useAiSwarmStore.getState().hideAllCursors();
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi kết nối Vision AI.');
    } finally {
      setIsScanning(false);
    }
  };

  const handleAttachToMap = () => {
    if (scannedItems.length === 0) return;
    setDailySchedule(scannedItems);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="schedule-scanner-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: IOS_EASE }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-slate-900/55 sm:backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 pointer-events-auto"
        >
          <motion.div
            key="schedule-scanner-card"
            initial={{ y: '100%', opacity: 0.7 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.7 }}
            transition={{ duration: 0.34, ease: IOS_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full h-[90dvh] sm:h-auto sm:max-h-[86dvh] sm:max-w-lg bg-white rounded-t-[28px] sm:rounded-[28px] shadow-2xl border border-white/90 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <ScanLine className="w-5 h-5" strokeWidth={1.5} />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">
                    Quét Thời khóa biểu UTH bằng Vision AI
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Tải ảnh chụp TKB để tự động tạo lộ trình di chuyển trong ngày
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Đóng cửa sổ quét thời khóa biểu"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {/* Upload Zone */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />

              <button
                type="button"
                data-swarm-target={previewUrl ? 'schedule-preview-box' : undefined}
                onClick={() => fileInputRef.current?.click()}
                className="w-full rounded-2xl border-2 border-dashed border-slate-200 hover:border-indigo-400 bg-slate-50/70 hover:bg-indigo-50/30 p-4 transition flex flex-col items-center justify-center gap-2 cursor-pointer"
              >
                {previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewUrl}
                    alt="Xem trước ảnh thời khóa biểu"
                    className="max-h-44 rounded-xl object-contain shadow-xs border border-slate-200"
                  />
                ) : (
                  <>
                    <Upload className="w-7 h-7 text-indigo-500" strokeWidth={1.5} />
                    <div className="text-xs font-bold text-slate-700">
                      Bấm để chọn ảnh chụp màn hình Thời khóa biểu UTH
                    </div>
                    <div className="text-[11px] text-slate-400">Hỗ trợ PNG, JPG, WEBP</div>
                  </>
                )}
              </button>

              {previewUrl && (
                <button
                  type="button"
                  data-swarm-target="schedule-scan-btn"
                  disabled={isScanning}
                  onClick={() => void handleScanSchedule()}
                  className="w-full py-3 px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-indigo-500/20 transition cursor-pointer"
                >
                  {isScanning ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                      <span>Gemini Vision đang trích xuất phòng học...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" strokeWidth={1.5} />
                      <span>Phân tích Thời khóa biểu ngay</span>
                    </>
                  )}
                </button>
              )}

              {errorMsg && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                  <span>{errorMsg}</span>
                </div>
              )}

              {notes && scannedItems.length > 0 && (
                <div className="text-[11px] text-slate-500 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200/70">
                  {notes}
                </div>
              )}

              {/* Matched Results */}
              {scannedItems.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-extrabold text-slate-700 flex items-center justify-between">
                    <span>Đã nhận diện {scannedItems.length} tiết học</span>
                    <span className="text-[11px] text-emerald-600 font-semibold">
                      Khớp sẵn dữ liệu CS1 & CS3
                    </span>
                  </div>

                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {scannedItems.map((item, idx) => (
                      <div
                        key={`${item.rawRoomCode}_${idx}`}
                        className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-start justify-between gap-2.5"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 truncate">
                            {item.subject}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">{item.timeSlot}</div>
                        </div>
                        <div className="shrink-0 text-right">
                          {item.matchedRoomCode ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                              <MapPin className="w-3 h-3" strokeWidth={1.5} />
                              {item.matchedRoomCode} ({item.matchedCampus?.toUpperCase()})
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-semibold">
                              {item.rawRoomCode} (chưa khớp)
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            {scannedItems.length > 0 && (
              <div className="p-4 border-t border-slate-100 bg-slate-50/70">
                <button
                  type="button"
                  data-swarm-target="schedule-attach-btn"
                  onClick={handleAttachToMap}
                  className="w-full py-3 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25 transition cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" strokeWidth={1.5} />
                  <span>Gắn Timeline {scannedItems.length} tiết lên Bản đồ 3D</span>
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
