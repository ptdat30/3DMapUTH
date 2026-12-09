'use client';

import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Camera,
  Compass,
  ImagePlus,
  Loader2,
  Map,
  MapPin,
  Sparkles,
  X,
} from 'lucide-react';
import { buildAiJsonHeaders } from '@/lib/ai/clientKey';
import { WhereAmIResponse } from '@/lib/ai/schemas';
import { useNavigationStore } from '@/store/useNavigationStore';
import { getIosGlassClass, useEnvironmentStore } from '@/store/useEnvironmentStore';
import { runVisionSwarm, useAiSwarmStore } from '@/store/useAiSwarmStore';

export interface AiWhereAmIModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const IOS_EASE: [number, number, number, number] = [0.32, 0.72, 0, 1];

export function AiWhereAmIModal({ isOpen, onClose }: AiWhereAmIModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const setCampus = useNavigationStore((s) => s.setCampus);
  const setSelectedBuilding = useNavigationStore((s) => s.setSelectedBuilding);
  const requestOpen2DMap = useNavigationStore((s) => s.requestOpen2DMap);

  const timeOfDay = useEnvironmentStore((s) => s.resolvedTimeOfDay);
  const isNight = timeOfDay === 'night';
  const glassSheet = getIosGlassClass(timeOfDay, 'sheet');

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [hintText, setHintText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<WhereAmIResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setResult(null);
    setErrorMsg(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async () => {
    if (!previewUrl || isLoading) return;
    setIsLoading(true);
    setErrorMsg(null);
    setResult(null);
    runVisionSwarm('scanning', 'Quét kiến trúc & biển phòng...');

    try {
      const res = await fetch('/api/ai-where-am-i', {
        method: 'POST',
        headers: buildAiJsonHeaders(),
        body: JSON.stringify({
          imageDataUrl: previewUrl,
          hintText: hintText.trim() || undefined,
        }),
      });
      const data: unknown = await res.json();
      if (!res.ok) {
        const err = data as { error?: string };
        throw new Error(err.error ?? 'Không thể định vị bức ảnh này.');
      }
      const parsed = data as WhereAmIResponse;
      setResult(parsed);
      runVisionSwarm(
        'complete',
        parsed.buildingName ? `Đã xác định: ${parsed.buildingName}` : 'Đã phân tích vị trí xong'
      );
    } catch (err: unknown) {
      useAiSwarmStore.getState().hideAllCursors();
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi kết nối AI định vị.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFocus3D = () => {
    if (!result?.buildingCode) return;
    setCampus(result.detectedCampus);
    setSelectedBuilding(result.buildingCode);
    onClose();
  };

  const handleOpen2DHere = () => {
    if (!result?.buildingCode) return;
    setCampus(result.detectedCampus);
    requestOpen2DMap({
      buildingCode: result.buildingCode,
      floorLevel: result.floorLevel ?? 0,
      highlightRoomCode: result.nearbyRoomCode ?? undefined,
    });
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="where-am-i-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-slate-950/50 sm:backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 pointer-events-auto"
        >
          <motion.div
            key="where-am-i-sheet"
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
                <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-sm">
                  <Camera className="w-4.5 h-4.5" strokeWidth={1.6} />
                </div>
                <div>
                  <h2 className={`text-sm font-extrabold ${isNight ? 'text-white' : 'text-slate-900'}`}>
                    AI Định vị Ảnh — Tôi đang ở đâu?
                  </h2>
                  <p className={`text-[11px] font-medium ${isNight ? 'text-slate-300' : 'text-slate-500'}`}>
                    Chụp biển phòng, hành lang hoặc góc tòa nhà UTH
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
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
              />

              {/* Photo Picker / Preview */}
              {previewUrl ? (
                <div
                  data-swarm-target="vision-preview-box"
                  className="relative rounded-2xl overflow-hidden border border-white/20 bg-slate-950/30"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt="Ảnh vị trí hiện tại"
                    className="w-full max-h-52 object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute bottom-2.5 right-2.5 px-3 py-1.5 rounded-full bg-slate-900/80 text-white text-[11px] font-bold backdrop-blur-md cursor-pointer"
                  >
                    Đổi ảnh khác
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={`w-full py-9 px-4 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-2 transition cursor-pointer ${
                    isNight
                      ? 'border-slate-700 bg-slate-800/40 hover:border-sky-400/60 text-slate-200'
                      : 'border-slate-300/80 bg-white/50 hover:border-blue-500 text-slate-700'
                  }`}
                >
                  <ImagePlus className="w-8 h-8 text-sky-500" strokeWidth={1.5} />
                  <span className="text-xs font-bold">Chụp camera hoặc chọn ảnh từ máy</span>
                  <span className="text-[11px] text-slate-400">
                    Không cần mã QR • Gemini Vision tự nhận diện tòa & tầng
                  </span>
                </button>
              )}

              {/* Optional Hint */}
              <input
                type="text"
                value={hintText}
                onChange={(e) => setHintText(e.target.value)}
                placeholder="Ghi chú thêm nếu muốn (VD: thấy cầu thang CT1, phòng B3...)"
                className={`w-full px-3.5 py-2.5 rounded-2xl text-xs font-medium border focus:outline-none focus:ring-2 ${
                  isNight
                    ? 'bg-slate-800/80 border-slate-700 text-white placeholder:text-slate-400 focus:border-sky-400 focus:ring-sky-400/20'
                    : 'bg-white/75 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-blue-400 focus:ring-blue-500/20'
                }`}
              />

              {errorMsg && (
                <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-400/40 text-rose-500 text-xs font-semibold">
                  {errorMsg}
                </div>
              )}

              {/* Analyze CTA */}
              <button
                type="button"
                data-swarm-target="vision-analyze-btn"
                disabled={!previewUrl || isLoading}
                onClick={() => void handleAnalyze()}
                className={`w-full py-3 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-45 ${
                  isNight
                    ? 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                }`}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} />
                    <span>Gemini Vision đang nhận diện vị trí...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" strokeWidth={1.75} />
                    <span>Phân tích & Định vị ngay</span>
                  </>
                )}
              </button>

              {/* Result Card */}
              {result && (
                <div
                  className={`p-3.5 rounded-2xl border space-y-2.5 ${
                    isNight
                      ? 'bg-slate-800/75 border-slate-700 text-slate-100'
                      : 'bg-white/80 border-white text-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-sky-500 shrink-0" strokeWidth={1.75} />
                      <div>
                        <div className="text-xs font-extrabold">{result.buildingName}</div>
                        <div className="text-[11px] text-slate-400">
                          {result.detectedCampus.toUpperCase()}
                          {result.floorLevel !== null
                            ? ` • ${result.floorLevel === 0 ? 'Tầng Trệt' : `Tầng ${result.floorLevel}`}`
                            : ''}
                          {result.nearbyRoomCode ? ` • Gần ${result.nearbyRoomCode}` : ''}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                        result.confidence === 'HIGH'
                          ? 'bg-emerald-500/20 text-emerald-500'
                          : result.confidence === 'MEDIUM'
                            ? 'bg-amber-500/20 text-amber-500'
                            : 'bg-slate-500/20 text-slate-400'
                      }`}
                    >
                      {result.confidence === 'HIGH'
                        ? 'Rất chính xác'
                        : result.confidence === 'MEDIUM'
                          ? 'Khá chính xác'
                          : 'Ước lượng'}
                    </span>
                  </div>

                  <p className="text-xs leading-relaxed opacity-90">{result.explanation}</p>
                  <p className="text-[11px] font-semibold text-sky-500">{result.nextTip}</p>

                  {result.buildingCode && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        data-swarm-target="vision-result-focus-btn"
                        onClick={handleFocus3D}
                        className={`py-2 px-3 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                          isNight
                            ? 'bg-slate-700 hover:bg-slate-600 text-white'
                            : 'bg-slate-900 hover:bg-slate-800 text-white'
                        }`}
                      >
                        <Compass className="w-3.5 h-3.5" strokeWidth={1.6} />
                        <span>Xem trên 3D</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleOpen2DHere}
                        className="py-2 px-3 rounded-xl text-[11px] font-bold bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Map className="w-3.5 h-3.5" strokeWidth={1.6} />
                        <span>Mở 2D tại đây</span>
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
