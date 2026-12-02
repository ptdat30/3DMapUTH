'use client';

import React, { useEffect } from 'react';
import { useTwinStore } from '@/store/useTwinStore';
import { Play, Pause, Clock } from 'lucide-react';
import { TelemetryLineChart } from '@/components/charts/TelemetryLineChart';

export function BottomTimelineBar() {
  const currentHour = useTwinStore((state) => state.currentHour);
  const setCurrentHour = useTwinStore((state) => state.setCurrentHour);
  const isPlaying = useTwinStore((state) => state.isPlaying);
  const setIsPlaying = useTwinStore((state) => state.setIsPlaying);
  const playbackSpeed = useTwinStore((state) => state.playbackSpeed);
  const setPlaybackSpeed = useTwinStore((state) => state.setPlaybackSpeed);
  const stepForward = useTwinStore((state) => state.stepForward);
  const simulationData = useTwinStore((state) => state.simulationData);

  useEffect(() => {
    if (!isPlaying) return;
    const intervalMs = Math.max(100, Math.round(1000 / playbackSpeed));
    const timer = setInterval(() => {
      stepForward();
    }, intervalMs);
    return () => clearInterval(timer);
  }, [isPlaying, playbackSpeed, stepForward]);

  const formatTime = (h: number) => {
    const hours = Math.floor(h);
    const minutes = Math.round((h - hours) * 60);
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  };

  const points = simulationData.timeSeries;
  const cursorIndex = Math.min(points.length - 1, Math.round(currentHour * 2));
  const currentPt = points[cursorIndex] || points[0];

  return (
    <footer className="fixed bottom-2 inset-x-2 md:bottom-2.5 md:inset-x-3 z-20 pointer-events-auto select-none">
      {/* Mobile Compact Single-Row Scrubber (< 768px) */}
      <div className="md:hidden w-full px-2.5 py-2 rounded-2xl bg-slate-950/92 border border-slate-800 shadow-2xl flex items-center gap-2">
        <button
          type="button"
          onClick={() => setIsPlaying(!isPlaying)}
          className={`p-2 rounded-xl transition-all cursor-pointer shrink-0 ${
            isPlaying ? 'bg-amber-500 text-slate-950' : 'bg-cyan-500 text-slate-950'
          }`}
          aria-label={isPlaying ? 'Tạm dừng' : 'Phát mô phỏng'}
        >
          {isPlaying ? (
            <Pause className="w-3.5 h-3.5" strokeWidth={2} />
          ) : (
            <Play className="w-3.5 h-3.5 ml-0.5" strokeWidth={2} />
          )}
        </button>

        <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 font-mono text-[11px] font-bold text-cyan-400 shrink-0">
          <Clock className="w-3 h-3 text-slate-400" strokeWidth={1.75} />
          <span>{formatTime(currentHour)}</span>
        </div>

        <input
          type="range"
          min={0}
          max={23.5}
          step={0.5}
          value={currentHour}
          onChange={(e) => setCurrentHour(Number(e.target.value))}
          aria-label="Tua khung giờ 24h"
          className="flex-1 min-w-0 accent-cyan-400 cursor-pointer"
        />

        <div className="flex flex-col items-end font-mono text-[10px] leading-tight shrink-0">
          <span className="text-cyan-400 font-bold">{currentPt?.throughputMbps ?? 0} Mbps</span>
          <span className="text-orange-400 font-semibold">{currentPt?.latencyMs ?? 0} ms</span>
        </div>
      </div>

      {/* Desktop / Tablet Sleek Timeline Telemetry Dock (>= 768px) */}
      <div className="hidden md:flex w-full max-w-5xl mx-auto px-3 py-2 rounded-2xl bg-slate-950/92 backdrop-blur-md border border-slate-800 shadow-2xl items-center gap-3">
        <div className="flex items-center gap-2 pr-3 border-r border-slate-800 shrink-0">
          <button
            type="button"
            onClick={() => setIsPlaying(!isPlaying)}
            className={`p-2 rounded-xl transition-all cursor-pointer shadow-sm ${
              isPlaying
                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
            }`}
            title={isPlaying ? 'Tạm dừng mô phỏng' : 'Phát chuỗi thời gian 24h'}
          >
            {isPlaying ? (
              <Pause className="w-4 h-4" strokeWidth={2} />
            ) : (
              <Play className="w-4 h-4 ml-0.5" strokeWidth={2} />
            )}
          </button>

          <div className="flex items-center rounded-lg bg-slate-900 p-0.5 border border-slate-800 text-[10px] font-bold">
            {([1, 5, 10] as const).map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => setPlaybackSpeed(spd)}
                className={`px-1.5 py-0.5 rounded cursor-pointer transition-all ${
                  playbackSpeed === spd
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 font-mono text-xs font-bold text-cyan-400">
            <Clock className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
            <span>{formatTime(currentHour)}</span>
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <TelemetryLineChart />
        </div>
      </div>
    </footer>
  );
}
