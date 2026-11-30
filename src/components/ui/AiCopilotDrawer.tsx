'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Send,
  Mic,
  MicOff,
  ScanLine,
  Compass,
  Map,
  Building2,
  Loader2,
  AlertCircle,
  KeyRound,
} from 'lucide-react';
import { useNavigationStore } from '@/store/useNavigationStore';
import { CopilotAction, CopilotResponse } from '@/lib/ai/schemas';
import { AnimatedUthMascot, MascotMood } from '@/components/ui/AnimatedUthMascot';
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
}

const QUICK_PROMPTS: string[] = [
  'Từ cổng QR 1 đi tới chỗ tư vấn tuyển sinh',
  'Đói quá, từ Tòa C đi ăn ở đâu gần nhất?',
  'Mở sơ đồ tầng 2 cánh Đông Tòa B',
  'Phòng Gym và Thư viện nằm ở tòa nào?',
];

const IOS_EASE: [number, number, number, number] = [0.32, 0.72, 0, 1];

export function AiCopilotDrawer({
  isOpen,
  onClose,
  onOpenScheduleScanner,
}: AiCopilotDrawerProps) {
  const currentCampusCode = useNavigationStore((state) => state.currentCampusCode);
  const currentQr = useNavigationStore((state) => state.currentQr);
  const setCampus = useNavigationStore((state) => state.setCampus);
  const setSelectedBuilding = useNavigationStore((state) => state.setSelectedBuilding);
  const requestAiNavigationFlow = useNavigationStore((state) => state.requestAiNavigationFlow);
  const requestOpen2DMap = useNavigationStore((state) => state.requestOpen2DMap);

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

  // Dispatch hành động không gian thuần túy qua Zustand store (không đụng trực tiếp vào Canvas)
  const dispatchSpatialActions = useCallback(
    (actions: CopilotAction[]) => {
      for (const action of actions) {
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
      }
    },
    [setCampus, setSelectedBuilding, requestAiNavigationFlow, requestOpen2DMap]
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

      try {
        const res = await fetch('/api/ai-copilot', {
          method: 'POST',
          headers: buildAiJsonHeaders(),
          body: JSON.stringify({
            message: trimmed,
            currentCampus: currentCampusCode === 'cs3' ? 'cs3' : 'cs1',
            currentQrCode: currentQr?.code ?? null,
            history: historyPayload,
          }),
        });

        const data: unknown = await res.json();

        if (!res.ok) {
          const errObj = data as { error?: string };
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
        }
      } catch (err: unknown) {
        triggerReaction('alert', 2800);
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
    [inputValue, isLoading, messages, currentCampusCode, currentQr, dispatchSpatialActions, triggerReaction]
  );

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
          className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 pointer-events-auto"
        >
          <motion.div
            key="ai-copilot-sheet"
            initial={{ y: '100%', opacity: 0.7 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.7 }}
            transition={{ duration: 0.34, ease: IOS_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full h-[84dvh] sm:h-[620px] sm:max-w-[440px] bg-white/98 backdrop-blur-xl rounded-t-[28px] sm:rounded-[28px] shadow-[0_24px_60px_rgba(15,23,42,0.28)] border border-white/90 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-blue-50/90 via-indigo-50/70 to-white">
              <div className="flex items-center gap-2.5">
                <AnimatedUthMascot
                  variant="badge"
                  mood={
                    isListening
                      ? 'listening'
                      : isLoading
                      ? 'thinking'
                      : reactionMood ?? 'idle'
                  }
                  autonomous={!isListening && !isLoading && !reactionMood}
                  size="md"
                  showEmote
                  showSparkles
                />
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900 leading-tight">
                    UTH Spatial AI Co-Pilot
                  </h2>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {isListening
                      ? 'Đang lắng nghe giọng nói của bạn...'
                      : isLoading
                      ? 'Đang tra cứu sa bàn 3D & 2D...'
                      : 'Hướng dẫn viên AI • Sẵn sàng dẫn đường!'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowKeyPanel((prev) => !prev)}
                  className={`p-1.5 rounded-xl border transition cursor-pointer ${
                    localKeyInput
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-white border-slate-200 text-slate-500 hover:text-blue-600'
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
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white hover:bg-blue-50 border border-slate-200 text-blue-700 text-[11px] font-bold transition cursor-pointer"
                  title="Quét ảnh Thời khóa biểu UTH"
                >
                  <ScanLine className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Quét TKB</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                  aria-label="Đóng trợ lý AI"
                >
                  <X className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            {/* Panel nhập Gemini API Key cá nhân (BYOK - chỉ lưu ở trình duyệt) */}
            {showKeyPanel && (
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200/80 space-y-1.5">
                <div className="text-[11px] font-bold text-slate-700">
                  Gemini API Key cá nhân (chỉ lưu trên trình duyệt của bạn, không đẩy lên Git)
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="password"
                    value={localKeyInput}
                    onChange={(e) => setLocalKeyInput(e.target.value)}
                    placeholder="Dán GEMINI_API_KEY của bạn..."
                    className="flex-1 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/40"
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
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 bg-slate-50/50">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex items-end gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isUser && (
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-sky-100 to-blue-100 border border-sky-200 flex items-center justify-center shrink-0 shadow-xs">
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
                      className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed shadow-xs ${
                        isUser
                          ? 'bg-blue-600 text-white rounded-br-md'
                          : msg.isError
                          ? 'bg-rose-50 text-rose-800 border border-rose-200 rounded-bl-md'
                          : 'bg-white text-slate-800 border border-slate-200/80 rounded-bl-md'
                      }`}
                    >
                      {msg.isError && (
                        <div className="flex items-center gap-1.5 font-bold text-rose-700 mb-1 text-xs">
                          <AlertCircle className="w-3.5 h-3.5" strokeWidth={1.5} />
                          <span>Thông báo hệ thống AI</span>
                        </div>
                      )}
                      <p className="whitespace-pre-wrap">{msg.content}</p>

                      {/* Action badges triggered by Gemini Tool Calling */}
                      {msg.actions && msg.actions.length > 0 && (
                        <div className="mt-2 pt-2 border-t border-slate-100 flex flex-wrap gap-1.5">
                          {msg.actions.map((act, idx) => (
                            <button
                              key={`${msg.id}_act_${idx}`}
                              type="button"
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
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {isLoading && (
                <div className="flex items-end gap-2">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-sky-100 to-blue-100 border border-sky-200 flex items-center justify-center shrink-0 shadow-xs">
                    <AnimatedUthMascot variant="head" mood="thinking" size="xs" />
                  </div>
                  <div className="bg-white border border-slate-200/80 rounded-2xl rounded-bl-md px-3.5 py-2.5 text-xs text-slate-600 flex items-center gap-2 shadow-xs">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" strokeWidth={1.5} />
                    <span>Hướng dẫn viên AI đang tìm đường nhanh nhất...</span>
                  </div>
                </div>
              )}
              <div ref={scrollEndRef} />
            </div>

            {/* Quick Suggestion Chips */}
            <div className="px-3 py-2 border-t border-slate-100 bg-white flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={isLoading}
                  onClick={() => void handleSendMessage(prompt)}
                  className="shrink-0 px-2.5 py-1 rounded-full bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-600 text-[11px] font-semibold border border-slate-200/70 transition cursor-pointer disabled:opacity-50"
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
              className="p-3 border-t border-slate-100 bg-white flex items-center gap-2"
            >
              {speechSupported && (
                <button
                  type="button"
                  onClick={handleToggleVoice}
                  className={`p-2.5 rounded-2xl border transition cursor-pointer shrink-0 ${
                    isListening
                      ? 'bg-rose-500 text-white border-rose-500 animate-pulse'
                      : 'bg-slate-100 text-slate-600 hover:text-blue-600 border-slate-200'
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
                placeholder="Hỏi đường hoặc mở bản đồ 2D..."
                className="flex-1 px-3.5 py-2.5 rounded-2xl bg-slate-100 text-slate-900 placeholder:text-slate-400 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:bg-white border border-transparent focus:border-blue-300 transition"
              />

              <button
                type="submit"
                disabled={isLoading || !inputValue.trim()}
                className="p-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white transition shadow-sm cursor-pointer shrink-0"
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
