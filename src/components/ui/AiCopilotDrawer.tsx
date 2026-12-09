'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Send,
  Mic,
  MicOff,
  Camera,
  ScanLine,
  Compass,
  Map,
  Building2,
  Loader2,
  AlertCircle,
  KeyRound,
  ExternalLink,
  MousePointer2,
} from 'lucide-react';
import { useNavigationStore } from '@/store/useNavigationStore';
import { useTwinStore } from '@/store/useTwinStore';
import { getIosGlassClass, useEnvironmentStore } from '@/store/useEnvironmentStore';
import {
  useAiSwarmStore,
  startCopilotThinkingSwarm,
  runCopilotActionsSwarm,
} from '@/store/useAiSwarmStore';
import { CopilotAction, CopilotResponse } from '@/lib/ai/schemas';
import { AnimatedUthMascot, MascotMood } from '@/components/ui/AnimatedUthMascot';
import {
  AiRichMessageContent,
  extractPortalLinks,
} from '@/components/ui/AiRichMessageContent';
import {
  buildAiJsonHeaders,
  getStoredGeminiKey,
  setStoredGeminiKey,
} from '@/lib/ai/clientKey';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  actions?: CopilotAction[];
  isError?: boolean;
}

// Khai báo kiểu Web Speech API chuẩn TypeScript (Zero `any`)
interface SpeechRecognitionResultItem {
  transcript: string;
}

interface SpeechRecognitionResultListLike {
  readonly length: number;
  [index: number]: {
    readonly length: number;
    [index: number]: SpeechRecognitionResultItem;
  };
}

interface SpeechRecognitionEventLike {
  results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

interface WindowWithSpeech extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

export interface AiCopilotDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenScheduleScanner: () => void;
  onOpenWhereAmI?: () => void;
  initialPrompt?: string | null;
  onInitialPromptConsumed?: () => void;
}

const QUICK_PROMPTS: string[] = [
  'Xin giấy xác nhận sinh viên ở phòng nào?',
  'Đóng học phí hoặc xin bảng điểm gặp ai?',
  'Đói quá, từ Tòa C đi ăn ở đâu gần nhất?',
  'Mở sơ đồ tầng 2 cánh Đông Tòa B',
  'Làm thẻ thư viện & tìm chỗ tự học mát',
];

const IOS_EASE: [number, number, number, number] = [0.32, 0.72, 0, 1];

export function AiCopilotDrawer({
  isOpen,
  onClose,
  onOpenScheduleScanner,
  onOpenWhereAmI,
  initialPrompt,
  onInitialPromptConsumed,
}: AiCopilotDrawerProps) {
  const currentCampusCode = useNavigationStore((state) => state.currentCampusCode);
  const currentQr = useNavigationStore((state) => state.currentQr);
  const dailyScheduleItems = useNavigationStore((state) => state.dailyScheduleItems);
  const setCampus = useNavigationStore((state) => state.setCampus);
  const setSelectedBuilding = useNavigationStore((state) => state.setSelectedBuilding);
  const requestAiNavigationFlow = useNavigationStore((state) => state.requestAiNavigationFlow);
  const requestOpen2DMap = useNavigationStore((state) => state.requestOpen2DMap);

  const swarmEnabled = useAiSwarmStore((state) => state.enabled);
  const setSwarmEnabled = useAiSwarmStore((state) => state.setEnabled);

  const timeOfDay = useEnvironmentStore((state) => state.resolvedTimeOfDay);
  const weather = useEnvironmentStore((state) => state.weather);
  const simulationData = useTwinStore((state) => state.simulationData);
  const isNight = timeOfDay === 'night';
  const isSunset = timeOfDay === 'sunset';
  const glassSheet = getIosGlassClass(timeOfDay, 'sheet');

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Chào bạn! Tôi là Trợ lý Không gian AI của UTH. Hãy hỏi đường tới bất kỳ phòng học, căn tin, phòng Gym, thư viện hoặc yêu cầu mở thẳng bản đồ 2D nhé.',
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [reactionMood, setReactionMood] = useState<MascotMood | null>(null);
  const [showKeyPanel, setShowKeyPanel] = useState(false);
  const [localKeyInput, setLocalKeyInput] = useState(() => getStoredGeminiKey());

  const triggerReaction = useCallback((mood: MascotMood, durationMs = 2600) => {
    setReactionMood(mood);
    setTimeout(() => {
      setReactionMood((curr) => (curr === mood ? null : curr));
    }, durationMs);
  }, []);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const w = window as WindowWithSpeech;
      const supported = Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
      queueMicrotask(() => setSpeechSupported(supported));
    }
  }, []);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Thực thi 1 hành động không gian đơn lẻ qua Zustand store
  const executeSingleSpatialAction = useCallback(
    (action: CopilotAction) => {
      if (action.type === 'highlightBuilding') {
        setCampus(action.payload.campus);
        setSelectedBuilding(action.payload.buildingCode);
      } else if (action.type === 'openNavigationFlow') {
        requestAiNavigationFlow({
          campus: action.payload.campus,
          buildingCode: action.payload.buildingCode,
          roomCode: action.payload.roomCode,
          suggestedGate: action.payload.suggestedGate,
        });
      } else if (action.type === 'openBuilding2DMap') {
        requestOpen2DMap({
          buildingCode: action.payload.buildingCode,
          floorLevel: action.payload.floorLevel,
          highlightRoomCode: action.payload.highlightRoomCode,
          wing: action.payload.wing,
        });
      }
    },
    [setCampus, setSelectedBuilding, requestAiNavigationFlow, requestOpen2DMap]
  );

  // Dispatch danh sách hành động qua AI Swarm Cursors để người dùng quan sát AI tương tác UI
  const dispatchSpatialActions = useCallback(
    (actions: CopilotAction[]) => {
      runCopilotActionsSwarm(actions, executeSingleSpatialAction);
    },
    [executeSingleSpatialAction]
  );

  const handleSendMessage = useCallback(
    async (textOverride?: string) => {
      const trimmed = (textOverride ?? inputValue).trim();
      if (!trimmed || isLoading) return;

      const userMsg: ChatMessage = {
        id: `user_${Date.now()}`,
        role: 'user',
        content: trimmed,
      };

      const historyPayload = messages
        .filter((m) => m.id !== 'welcome' && !m.isError)
        .slice(-6)
        .map((m) => ({ role: m.role, content: m.content }));

      setMessages((prev) => [...prev, userMsg]);
      setInputValue('');
      setIsLoading(true);
      startCopilotThinkingSwarm(trimmed);

      try {
        const weatherText = weather
          ? `${weather.tempC}°C, ${weather.description}, độ ẩm ${weather.humidity}%`
          : undefined;
        const scheduleSummary =
          dailyScheduleItems.length > 0
            ? dailyScheduleItems
                .slice(0, 5)
                .map((it) => `${it.subject} (${it.timeSlot}, ${it.matchedRoomCode ?? it.rawRoomCode})`)
                .join(' | ')
            : undefined;
        const crowdSummary = simulationData.buildings
          .slice(0, 6)
          .map((b) => `Tòa ${b.code}: ${Math.round(b.metrics.apLoadPercent)}% tải`)
          .join(', ');

        const res = await fetch('/api/ai-copilot', {
          method: 'POST',
          headers: buildAiJsonHeaders(),
          body: JSON.stringify({
            message: trimmed,
            currentCampus: currentCampusCode === 'cs3' ? 'cs3' : 'cs1',
            currentQrCode: currentQr?.code ?? null,
            history: historyPayload,
            liveContext: {
              weatherText,
              timeOfDay,
              scheduleSummary,
              crowdSummary,
            },
          }),
        });

        const rawText = await res.text();
        let data: unknown = null;
        try {
          data = rawText ? JSON.parse(rawText) : null;
        } catch {
          throw new Error(
            'Máy chủ AI đang phản hồi chậm hoặc quá tải tạm thời. Bạn bấm gửi lại sau vài giây nhé!'
          );
        }

        if (!res.ok) {
          const errObj = (data ?? {}) as { error?: string };
          throw new Error(errObj.error ?? 'Không thể xử lý yêu cầu AI lúc này.');
        }

        const copilotRes = data as CopilotResponse;
        setMessages((prev) => [
          ...prev,
          {
            id: `ai_${Date.now()}`,
            role: 'assistant',
            content: copilotRes.reply,
            actions: copilotRes.actions,
          },
        ]);

        if (copilotRes.actions && copilotRes.actions.length > 0) {
          triggerReaction('celebrate', 3000);
          dispatchSpatialActions(copilotRes.actions);
        } else {
          triggerReaction('wink', 2200);
          useAiSwarmStore.getState().hideAllCursors();
        }
      } catch (err: unknown) {
        triggerReaction('alert', 2800);
        useAiSwarmStore.getState().hideAllCursors();
        const message =
          err instanceof Error ? err.message : 'Đã có lỗi xảy ra khi kết nối trợ lý AI.';
        setMessages((prev) => [
          ...prev,
          {
            id: `err_${Date.now()}`,
            role: 'assistant',
            content: message,
            isError: true,
          },
        ]);
      } finally {
        setIsLoading(false);
      }
    },
    [
      inputValue,
      isLoading,
      messages,
      currentCampusCode,
      currentQr,
      weather,
      timeOfDay,
      dailyScheduleItems,
      simulationData.buildings,
      dispatchSpatialActions,
      triggerReaction,
    ]
  );

  useEffect(() => {
    if (!isOpen || !initialPrompt || isLoading) return;
    const promptToRun = initialPrompt;
    const timer = window.setTimeout(() => {
      onInitialPromptConsumed?.();
      void handleSendMessage(promptToRun);
    }, 60);
    return () => window.clearTimeout(timer);
  }, [isOpen, initialPrompt, isLoading, onInitialPromptConsumed, handleSendMessage]);

  const handleToggleVoice = () => {
    if (typeof window === 'undefined') return;
    const w = window as WindowWithSpeech;
    const SpeechRecognitionApi = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRecognitionApi) return;

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRecognitionApi();
    recognition.lang = 'vi-VN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      const transcript = event.results[0]?.[0]?.transcript ?? '';
      if (transcript.trim()) {
        setInputValue(transcript.trim());
      }
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="ai-copilot-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: IOS_EASE }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-slate-900/45 sm:backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 pointer-events-auto"
        >
          <motion.div
            key="ai-copilot-sheet"
            initial={{ y: '100%', opacity: 0.7 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.7 }}
            transition={{ duration: 0.34, ease: IOS_EASE }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full h-[84dvh] sm:h-[620px] sm:max-w-[440px] ${glassSheet} rounded-t-[30px] sm:rounded-[30px] flex flex-col overflow-hidden`}
          >
            {/* Header */}
            <div
              className={`px-4 py-3.5 border-b flex items-center justify-between ${
                isNight
                  ? 'border-slate-700/70 bg-slate-900/40'
                  : isSunset
                    ? 'border-amber-200/70 bg-amber-50/40'
                    : 'border-white/70 bg-white/40'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="relative shrink-0">
                  <AnimatedUthMascot
                    variant="badge"
                    size="lg"
                    mood={
                      isListening
                        ? 'listening'
                        : isLoading
                        ? 'thinking'
                        : reactionMood ?? 'idle'
                    }
                    autonomous={!isListening && !isLoading && !reactionMood}
                    showEmote
                    showSparkles
                    className="w-14 h-14"
                  />
                  <span
                    className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white shadow-sm z-20 ${
                      isListening
                        ? 'bg-rose-500 animate-ping'
                        : isLoading
                        ? 'bg-cyan-400 animate-pulse'
                        : 'bg-emerald-400'
                    }`}
                  />
                </div>
                <div>
                  <h2 className={`text-sm font-extrabold leading-tight ${isNight ? 'text-white' : 'text-slate-900'}`}>
                    UTH Spatial AI Co-Pilot
                  </h2>
                  <p className={`text-[11px] font-medium ${isNight ? 'text-slate-300' : 'text-slate-500'}`}>
                    {isListening
                      ? 'Đang lắng nghe giọng nói của bạn...'
                      : isLoading
                      ? 'Đang tra cứu bản đồ & thủ tục UTH...'
                      : 'Dẫn đường 3D/2D • Thủ tục SV • Thời tiết'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSwarmEnabled(!swarmEnabled)}
                  className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-xl border text-[11px] font-bold transition cursor-pointer ${
                    swarmEnabled
                      ? isNight
                        ? 'bg-sky-500/20 border-sky-400/50 text-sky-300'
                        : 'bg-blue-50 border-blue-200 text-blue-700'
                      : isNight
                        ? 'bg-slate-800/80 border-slate-700 text-slate-400'
                        : 'bg-white/75 border-slate-200/80 text-slate-400'
                  }`}
                  title={
                    swarmEnabled
                      ? 'Đang bật Con trỏ AI đa tác tử (Swarm Cursors) — bấm để tắt'
                      : 'Đang tắt Con trỏ AI đa tác tử — bấm để bật'
                  }
                >
                  <MousePointer2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span className="hidden sm:inline">Swarm</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowKeyPanel((prev) => !prev)}
                  className={`p-1.5 rounded-xl border transition cursor-pointer ${
                    localKeyInput
                      ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-500'
                      : isNight
                        ? 'bg-slate-800/80 border-slate-700 text-slate-300 hover:text-sky-300'
                        : 'bg-white/75 border-slate-200/80 text-slate-500 hover:text-blue-600'
                  }`}
                  title="Cấu hình Gemini API Key cá nhân trên trình duyệt (dành cho thành viên test local)"
                >
                  <KeyRound className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenScheduleScanner();
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition cursor-pointer ${
                    isNight
                      ? 'bg-slate-800/80 hover:bg-slate-800 border-slate-700 text-sky-300'
                      : 'bg-white/80 hover:bg-blue-50 border-slate-200/80 text-blue-700'
                  }`}
                  title="Quét ảnh Thời khóa biểu UTH"
                >
                  <ScanLine className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Quét TKB</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className={`p-1.5 rounded-full transition cursor-pointer ${
                    isNight
                      ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                      : 'text-slate-400 hover:text-slate-700 hover:bg-slate-200/60'
                  }`}
                  aria-label="Đóng trợ lý AI"
                >
                  <X className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            {/* Panel nhập Gemini API Key cá nhân (BYOK - chỉ lưu ở trình duyệt) */}
            {showKeyPanel && (
              <div
                className={`px-4 py-2.5 border-b space-y-1.5 ${
                  isNight ? 'bg-slate-900/60 border-slate-700/70' : 'bg-white/50 border-slate-200/70'
                }`}
              >
                <div className={`text-[11px] font-bold ${isNight ? 'text-slate-200' : 'text-slate-700'}`}>
                  Gemini API Key cá nhân (chỉ lưu trên trình duyệt của bạn, không đẩy lên Git)
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="password"
                    value={localKeyInput}
                    onChange={(e) => setLocalKeyInput(e.target.value)}
                    placeholder="Dán GEMINI_API_KEY của bạn..."
                    className={`flex-1 px-2.5 py-1.5 rounded-xl border text-xs font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/40 ${
                      isNight
                        ? 'bg-slate-800/90 border-slate-700 text-white placeholder:text-slate-500'
                        : 'bg-white/90 border-slate-200 text-slate-900'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setStoredGeminiKey(localKeyInput);
                      setShowKeyPanel(false);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition cursor-pointer"
                  >
                    Lưu
                  </button>
                </div>
              </div>
            )}

            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 bg-transparent">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex items-end gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isUser && (
                      <div
                        className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 shadow-xs ${
                          isNight
                            ? 'bg-slate-800/90 border-slate-700'
                            : 'bg-gradient-to-br from-sky-100 to-blue-100 border-sky-200'
                        }`}
                      >
                        <AnimatedUthMascot
                          variant="head"
                          mood={
                            msg.isError
                              ? 'alert'
                              : msg.id === messages[messages.length - 1]?.id
                              ? reactionMood ?? 'idle'
                              : 'idle'
                          }
                          autonomous={!msg.isError && msg.id === messages[messages.length - 1]?.id}
                          showEmote={msg.id === messages[messages.length - 1]?.id}
                          size="xs"
                        />
                      </div>
                    )}
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed shadow-xs ${
                        isUser
                          ? isNight
                            ? 'bg-sky-400 text-slate-950 font-medium rounded-br-md'
                            : 'bg-blue-600 text-white rounded-br-md'
                          : msg.isError
                          ? 'bg-rose-500/15 text-rose-500 border border-rose-400/40 rounded-bl-md'
                          : isNight
                            ? 'bg-slate-800/80 text-slate-100 border border-slate-700/80 rounded-bl-md'
                            : 'bg-white/85 text-slate-800 border border-white/90 rounded-bl-md'
                      }`}
                    >
                      {msg.isError && (
                        <div className="flex items-center gap-1.5 font-bold text-rose-700 mb-1 text-xs">
                          <AlertCircle className="w-3.5 h-3.5" strokeWidth={1.5} />
                          <span>Thông báo hệ thống AI</span>
                        </div>
                      )}
                      {isUser ? (
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      ) : (
                        <AiRichMessageContent content={msg.content} isNight={isNight} />
                      )}

                      {/* Action badges (Map navigation + Direct clickable UTH portal links) */}
                      {(() => {
                        const portalLinks = !isUser ? extractPortalLinks(msg.content) : [];
                        const hasActions = Boolean(msg.actions && msg.actions.length > 0);
                        if (!hasActions && portalLinks.length === 0) return null;

                        return (
                          <div
                            className={`mt-2.5 pt-2 border-t flex flex-wrap gap-1.5 ${
                              isNight ? 'border-slate-700/80' : 'border-slate-200/70'
                            }`}
                          >
                            {msg.actions?.map((act, idx) => (
                              <button
                                key={`${msg.id}_act_${idx}`}
                                type="button"
                                data-swarm-target={
                                  msg.id === messages[messages.length - 1]?.id
                                    ? `copilot-latest-action-${idx}`
                                    : undefined
                                }
                                onClick={() => {
                                  dispatchSpatialActions([act]);
                                  onClose();
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-bold border border-blue-200/80 transition cursor-pointer"
                              >
                                {act.type === 'openNavigationFlow' ? (
                                  <>
                                    <Compass className="w-3 h-3" strokeWidth={1.5} />
                                    <span>Dẫn tới {act.payload.roomCode}</span>
                                  </>
                                ) : act.type === 'openBuilding2DMap' ? (
                                  <>
                                    <Map className="w-3 h-3" strokeWidth={1.5} />
                                    <span>
                                      Mở 2D {act.payload.buildingCode.toUpperCase()} (T{act.payload.floorLevel})
                                    </span>
                                  </>
                                ) : (
                                  <>
                                    <Building2 className="w-3 h-3" strokeWidth={1.5} />
                                    <span>Xem 3D {act.payload.buildingCode.toUpperCase()}</span>
                                  </>
                                )}
                              </button>
                            ))}

                            {portalLinks.map((lnk) => (
                              <a
                                key={`${msg.id}_lnk_${lnk.href}`}
                                href={lnk.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-bold border border-emerald-200/80 transition"
                              >
                                <ExternalLink className="w-3 h-3" strokeWidth={1.75} />
                                <span>{lnk.label}</span>
                              </a>
                            ))}
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                );
              })}

              {isLoading && (
                <div className="flex items-end gap-2">
                  <div
                    className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 shadow-xs ${
                      isNight ? 'bg-slate-800 border-slate-700' : 'bg-gradient-to-br from-sky-100 to-blue-100 border-sky-200'
                    }`}
                  >
                    <AnimatedUthMascot variant="head" mood="thinking" size="xs" />
                  </div>
                  <div
                    data-swarm-target="copilot-thinking-card"
                    className={`border rounded-2xl rounded-bl-md px-3.5 py-2.5 text-xs flex items-center gap-2 shadow-xs ${
                      isNight
                        ? 'bg-slate-800/80 border-slate-700 text-slate-200'
                        : 'bg-white/85 border-white/90 text-slate-600'
                    }`}
                  >
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-500" strokeWidth={1.5} />
                    <span>Hướng dẫn viên AI đang tìm đường nhanh nhất...</span>
                  </div>
                </div>
              )}
              <div ref={scrollEndRef} />
            </div>

            {/* Quick Suggestion Chips */}
            <div
              className={`px-3 py-2 border-t flex items-center gap-1.5 overflow-x-auto no-scrollbar ${
                isNight ? 'border-slate-700/70 bg-slate-900/35' : 'border-white/70 bg-white/35'
              }`}
            >
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={isLoading}
                  onClick={() => void handleSendMessage(prompt)}
                  className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer disabled:opacity-50 ${
                    isNight
                      ? 'bg-slate-800/80 hover:bg-slate-700 text-slate-200 border-slate-700'
                      : 'bg-white/80 hover:bg-blue-50 hover:text-blue-700 text-slate-600 border-white/90'
                  }`}
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Input Footer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSendMessage();
              }}
              className={`p-3 border-t flex items-center gap-2 ${
                isNight ? 'border-slate-700/70 bg-slate-900/50' : 'border-white/70 bg-white/50'
              }`}
            >
              {onOpenWhereAmI && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenWhereAmI();
                  }}
                  className={`p-2.5 rounded-2xl border transition cursor-pointer shrink-0 ${
                    isNight
                      ? 'bg-slate-800/90 text-sky-300 hover:text-white border-slate-700'
                      : 'bg-white/80 text-blue-600 hover:bg-blue-50 border-slate-200/80'
                  }`}
                  title="Chụp ảnh để AI định vị vị trí hiện tại"
                >
                  <Camera className="w-4 h-4" strokeWidth={1.5} />
                </button>
              )}

              {speechSupported && (
                <button
                  type="button"
                  onClick={handleToggleVoice}
                  className={`p-2.5 rounded-2xl border transition cursor-pointer shrink-0 ${
                    isListening
                      ? 'bg-rose-500 text-white border-rose-500 animate-pulse'
                      : isNight
                        ? 'bg-slate-800/90 text-slate-300 hover:text-sky-300 border-slate-700'
                        : 'bg-white/80 text-slate-600 hover:text-blue-600 border-slate-200/80'
                  }`}
                  title={isListening ? 'Dừng ghi âm' : 'Nói bằng giọng tiếng Việt'}
                >
                  {isListening ? (
                    <MicOff className="w-4 h-4" strokeWidth={1.5} />
                  ) : (
                    <Mic className="w-4 h-4" strokeWidth={1.5} />
                  )}
                </button>
              )}

              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Hỏi đường, thủ tục SV hoặc mở bản đồ 2D..."
                className={`flex-1 px-3.5 py-2.5 rounded-2xl text-xs font-medium focus:outline-none focus:ring-2 border transition ${
                  isNight
                    ? 'bg-slate-800/85 text-white placeholder:text-slate-400 border-slate-700 focus:border-sky-400 focus:ring-sky-400/25'
                    : 'bg-white/80 text-slate-900 placeholder:text-slate-400 border-slate-200/70 focus:bg-white focus:border-blue-400 focus:ring-blue-500/25'
                }`}
              />

              <button
                type="submit"
                data-swarm-target="copilot-send-btn"
                disabled={isLoading || !inputValue.trim()}
                className={`p-2.5 rounded-2xl transition shadow-sm cursor-pointer shrink-0 disabled:opacity-40 ${
                  isNight
                    ? 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                }`}
                aria-label="Gửi câu hỏi"
              >
                <Send className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
