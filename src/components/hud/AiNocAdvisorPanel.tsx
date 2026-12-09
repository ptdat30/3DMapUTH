'use client';

import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  Send,
  Crosshair,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  ChevronDown,
  ChevronUp,
  Activity,
} from 'lucide-react';
import { useTwinStore } from '@/store/useTwinStore';
import { NocAnalystResponse, NocSnapshot } from '@/lib/ai/schemas';
import { AnimatedUthMascot } from '@/components/ui/AnimatedUthMascot';
import { buildAiJsonHeaders } from '@/lib/ai/clientKey';
import { runNocAnalysisSwarm, useAiSwarmStore } from '@/store/useAiSwarmStore';

// ============================================================================
// MODULE 3: AI WiFi NOC Analyst Panel (Digital Twin HUD)
// Giao tiếp với 3D Canvas hoàn toàn thông qua useTwinStore (selectBuilding / flyTo)
// ============================================================================

export function AiNocAdvisorPanel() {
  const simulationData = useTwinStore((state) => state.simulationData);
  const scenario = useTwinStore((state) => state.scenario);
  const currentHour = useTwinStore((state) => state.currentHour);
  const selectedBuildingId = useTwinStore((state) => state.selectedBuildingId);
  const resolvedAlertIds = useTwinStore((state) => state.resolvedAlertIds);
  const selectBuilding = useTwinStore((state) => state.selectBuilding);

  const [isExpanded, setIsExpanded] = useState(false);
  const [question, setQuestion] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<NocAnalystResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const buildSnapshot = useCallback((): NocSnapshot => {
    const activeAlerts = simulationData.alerts
      .filter((a) => !resolvedAlertIds.includes(a.id))
      .slice(0, 12)
      .map((a) => ({
        id: a.id,
        severity: a.severity,
        category: a.category,
        buildingId: a.buildingId,
        floorNumber: a.floorNumber,
        apId: a.apId,
        title: a.title,
        metricTrigger: a.metricTrigger,
      }));

    const onlineAps = simulationData.accessPoints.filter((ap) => ap.isOnline).length;
    const totalClients = simulationData.buildings.reduce(
      (sum, b) => sum + b.metrics.clientCount,
      0
    );
    const avgHealth =
      simulationData.buildings.length > 0
        ? Math.round(
            simulationData.buildings.reduce((sum, b) => sum + b.metrics.healthScore, 0) /
              simulationData.buildings.length
          )
        : 100;

    return {
      scenario,
      currentHour,
      campusHealthScore: avgHealth,
      totalClients,
      onlineAps,
      totalAps: simulationData.accessPoints.length,
      selectedBuildingId,
      buildings: simulationData.buildings.map((b) => ({
        id: b.id,
        code: b.code,
        name: b.name,
        healthScore: b.metrics.healthScore,
        status: b.metrics.status,
        latencyMs: b.metrics.latencyMs,
        packetLossPercent: b.metrics.packetLossPercent,
        clientCount: b.metrics.clientCount,
        apLoadPercent: b.metrics.apLoadPercent,
        channelUtilizationPercent: b.metrics.channelUtilizationPercent,
        interferencePercent: b.metrics.interferencePercent,
        primaryIssue: b.primaryIssue,
      })),
      activeAlerts,
    };
  }, [simulationData, scenario, currentHour, selectedBuildingId, resolvedAlertIds]);

  const focusBuildingFromAi = useCallback(
    (buildingId: string | null, buildingCode: string | null) => {
      if (buildingId) {
        const byId = simulationData.buildings.find((b) => b.id === buildingId);
        if (byId) {
          selectBuilding(byId.id);
          return;
        }
      }
      if (buildingCode) {
        const byCode = simulationData.buildings.find(
          (b) => b.code.toLowerCase() === buildingCode.toLowerCase()
        );
        if (byCode) {
          selectBuilding(byCode.id);
        }
      }
    },
    [simulationData.buildings, selectBuilding]
  );

  const runAnalysis = useCallback(
    async (customQuestion?: string) => {
      if (isAnalyzing) return;
      setIsExpanded(true);
      setIsAnalyzing(true);
      setErrorMsg(null);
      runNocAnalysisSwarm('analyzing');

      try {
        const res = await fetch('/api/ai-noc-analyst', {
          method: 'POST',
          headers: buildAiJsonHeaders(),
          body: JSON.stringify({
            snapshot: buildSnapshot(),
            question: customQuestion?.trim() || undefined,
          }),
        });

        const data: unknown = await res.json();
        if (!res.ok) {
          const errObj = data as { error?: string };
          throw new Error(errObj.error ?? 'Không thể chạy AI chẩn đoán NOC.');
        }

        const result = data as NocAnalystResponse;
        setAnalysis(result);
        setQuestion('');

        // Tự động bay camera 3D tới tòa nhà cần kiểm tra qua useTwinStore
        if (result.focusBuildingId || result.focusBuildingCode) {
          focusBuildingFromAi(result.focusBuildingId, result.focusBuildingCode);
          const rawCode = (result.focusBuildingCode || result.focusBuildingId || 'toa_a').toLowerCase();
          const normalizedCode = rawCode.startsWith('toa_') ? rawCode : `toa_${rawCode}`;
          runNocAnalysisSwarm('complete', `Focus ${normalizedCode.replace('toa_', 'Tòa ').toUpperCase()}`);
        } else {
          useAiSwarmStore.getState().hideAllCursors();
        }
      } catch (err: unknown) {
        useAiSwarmStore.getState().hideAllCursors();
        setErrorMsg(err instanceof Error ? err.message : 'Lỗi kết nối AI NOC Analyst.');
      } finally {
        setIsAnalyzing(false);
      }
    },
    [isAnalyzing, buildSnapshot, focusBuildingFromAi]
  );

  return (
    <div
      className={`fixed left-1/2 -translate-x-1/2 z-30 pointer-events-auto transition-all ${
        isExpanded
          ? 'bottom-[76px] md:bottom-[104px] w-[calc(100vw-20px)] max-w-[400px]'
          : 'bottom-[76px] md:bottom-[104px] w-auto'
      }`}
    >
      <div
        data-swarm-target="noc-advisor-panel"
        className="rounded-2xl bg-slate-950/94 sm:backdrop-blur-xl border border-cyan-500/45 shadow-[0_10px_32px_rgba(6,182,212,0.22)] text-slate-100 overflow-hidden"
      >
        {/* Compact Control Bar */}
        <div className="px-2 sm:px-3 py-1.5 flex items-center justify-between gap-1.5 sm:gap-2 bg-gradient-to-r from-cyan-950/80 via-slate-900/90 to-slate-950">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="hidden sm:block">
              <AnimatedUthMascot
                variant="badge"
                mood={
                  isAnalyzing
                    ? 'thinking'
                    : analysis?.severity === 'CRITICAL'
                    ? 'alert'
                    : analysis
                    ? 'celebrate'
                    : 'idle'
                }
                autonomous={!isAnalyzing && !analysis}
                size="xs"
                showEmote
                showSparkles={Boolean(analysis)}
              />
            </div>
            <button
              type="button"
              data-swarm-target="noc-analyze-btn"
              onClick={() => void runAnalysis()}
              disabled={isAnalyzing}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:bg-cyan-800 text-slate-950 text-[11px] sm:text-xs font-extrabold transition cursor-pointer shadow-sm whitespace-nowrap"
            >
              {isAnalyzing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={2} />
              ) : (
                <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} />
              )}
              <span className="sm:hidden">AI NOC</span>
              <span className="hidden sm:inline">AI Chẩn đoán</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            className="flex items-center gap-1 px-1.5 sm:px-2 py-1 rounded-lg text-[11px] font-semibold text-cyan-300 hover:bg-cyan-500/15 transition cursor-pointer whitespace-nowrap"
            aria-label={isExpanded ? 'Thu gọn AI NOC' : 'Mở rộng AI NOC'}
          >
            <Activity className="w-3.5 h-3.5 hidden sm:inline" strokeWidth={1.5} />
            <span className="hidden sm:inline">NOC AI</span>
            {isExpanded ? (
              <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.75} />
            ) : (
              <ChevronUp className="w-3.5 h-3.5" strokeWidth={1.75} />
            )}
          </button>
        </div>

        {/* Expandable Diagnostic Drawer */}
        <AnimatePresence initial={false}>
          {isExpanded && (
            <motion.div
              key="noc-ai-body"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="border-t border-slate-800"
            >
              <div className="p-3 space-y-2.5 max-h-[42dvh] overflow-y-auto text-xs">
                {errorMsg && (
                  <div className="p-2.5 rounded-xl bg-rose-950/70 border border-rose-500/40 text-rose-200 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" strokeWidth={1.5} />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {analysis && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                          analysis.severity === 'CRITICAL'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                            : analysis.severity === 'WARNING'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        }`}
                      >
                        Mức độ: {analysis.severity}
                      </span>

                      {(analysis.focusBuildingId || analysis.focusBuildingCode) && (
                        <button
                          type="button"
                          onClick={() =>
                            focusBuildingFromAi(
                              analysis.focusBuildingId,
                              analysis.focusBuildingCode
                            )
                          }
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-400/40 text-[10px] font-bold transition cursor-pointer"
                        >
                          <Crosshair className="w-3 h-3" strokeWidth={1.5} />
                          <span>
                            Bay tới {(analysis.focusBuildingCode ?? analysis.focusBuildingId ?? '').toUpperCase()}
                          </span>
                        </button>
                      )}
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1.5">
                      <p className="text-slate-100 font-semibold leading-relaxed">
                        {analysis.summary}
                      </p>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        <span className="text-cyan-400 font-bold">Nguyên nhân: </span>
                        {analysis.rootCause}
                      </p>
                    </div>

                    <div className="space-y-1">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Khuyến nghị khắc phục
                      </div>
                      {analysis.recommendations.map((rec, idx) => (
                        <div
                          key={`rec_${idx}`}
                          className="flex items-start gap-1.5 text-[11px] text-slate-200 leading-snug"
                        >
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5"
                            strokeWidth={1.5}
                          />
                          <span>{rec}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {!analysis && !isAnalyzing && !errorMsg && (
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Bấm <strong className="text-cyan-300">AI Chẩn đoán nhanh</strong> hoặc đặt câu hỏi
                    bên dưới (VD: <em>&quot;Khu vực nào WiFi yếu nhất hiện tại?&quot;</em>).
                  </p>
                )}

                {/* Quick Q&A Input */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (question.trim()) {
                      void runAnalysis(question);
                    }
                  }}
                  className="flex items-center gap-1.5 pt-1"
                >
                  <input
                    type="text"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Hỏi AI NOC (VD: Khu nào WiFi yếu nhất?)..."
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 placeholder:text-slate-500 text-[11px] focus:outline-none focus:border-cyan-400"
                  />
                  <button
                    type="submit"
                    disabled={isAnalyzing || !question.trim()}
                    className="p-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-800 disabled:text-slate-600 text-slate-950 transition cursor-pointer"
                    aria-label="Gửi câu hỏi NOC"
                  >
                    <Send className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                </form>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
