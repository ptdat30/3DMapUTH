'use client';

import React, { useMemo } from 'react';
import { useTwinStore } from '@/store/useTwinStore';
import { IssueCategory } from '@/types/wifiTwin';

const CATEGORY_META: Record<IssueCategory, { label: string; color: string; desc: string }> = {
  CLIENT_OVERLOAD: { label: 'Quá tải Client', color: '#ef4444', desc: '> 40 thiết bị / AP' },
  CHANNEL_CONGESTION: { label: 'Nghẽn kênh sóng', color: '#f59e0b', desc: 'Nhiễu đồng kênh' },
  SIGNAL_DEADZONE: { label: 'Vùng lõm sóng', color: '#f97316', desc: 'Suy hao vật cản' },
  POE_POWER_LOSS: { label: 'Mất nguồn PoE', color: '#dc2626', desc: 'AP ngoại tuyến' },
  ROAMING_FAILURE: { label: 'Lỗi chuyển vùng', color: '#8b5cf6', desc: 'Rớt gói di chuyển' },
};

export function IssueTreemapChart() {
  const simulationData = useTwinStore((state) => state.simulationData);
  const selectAp = useTwinStore((state) => state.selectAp);

  const breakdown = useMemo(() => {
    const counts: Record<IssueCategory, { count: number; apIds: string[] }> = {
      CLIENT_OVERLOAD: { count: 0, apIds: [] },
      CHANNEL_CONGESTION: { count: 0, apIds: [] },
      SIGNAL_DEADZONE: { count: 0, apIds: [] },
      POE_POWER_LOSS: { count: 0, apIds: [] },
      ROAMING_FAILURE: { count: 0, apIds: [] },
    };

    simulationData.accessPoints.forEach((ap) => {
      if (!ap.isOnline) {
        counts.POE_POWER_LOSS.count += 1;
        counts.POE_POWER_LOSS.apIds.push(ap.id);
      } else if (ap.metrics.clientCount > 40) {
        counts.CLIENT_OVERLOAD.count += 1;
        counts.CLIENT_OVERLOAD.apIds.push(ap.id);
      } else if (ap.metrics.interferencePercent > 35) {
        counts.CHANNEL_CONGESTION.count += 1;
        counts.CHANNEL_CONGESTION.apIds.push(ap.id);
      } else if (ap.metrics.rssiDbm < -78) {
        counts.SIGNAL_DEADZONE.count += 1;
        counts.SIGNAL_DEADZONE.apIds.push(ap.id);
      } else if (ap.metrics.roamingQualityPercent < 70) {
        counts.ROAMING_FAILURE.count += 1;
        counts.ROAMING_FAILURE.apIds.push(ap.id);
      }
    });

    const total = Object.values(counts).reduce((acc, c) => acc + c.count, 0) || 1;
    return { counts, total };
  }, [simulationData.accessPoints]);

  const categories = Object.keys(CATEGORY_META) as IssueCategory[];

  return (
    <div className="w-full flex flex-col gap-2 p-2.5 rounded-xl bg-slate-900/85 border border-slate-800">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="font-bold text-slate-200 uppercase tracking-wide flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
          Nguyên nhân Sự cố
        </span>
        <span className="text-[10px] text-slate-400 font-mono font-semibold shrink-0">
          {breakdown.total} AP cảnh báo
        </span>
      </div>

      <div className="flex flex-col gap-1.5">
        {categories.map((catKey) => {
          const meta = CATEGORY_META[catKey];
          const data = breakdown.counts[catKey];
          const percent = Math.round((data.count / breakdown.total) * 100);
          const hasHits = data.count > 0;

          return (
            <button
              key={catKey}
              type="button"
              disabled={!hasHits}
              onClick={() => {
                if (data.apIds.length > 0) {
                  selectAp(data.apIds[0]);
                }
              }}
              className={`w-full text-left px-2.5 py-2 rounded-xl bg-slate-950/75 border border-slate-800/90 transition-colors ${
                hasHits
                  ? 'hover:border-slate-600 cursor-pointer'
                  : 'opacity-55 cursor-default'
              }`}
              style={{ borderLeftWidth: '3px', borderLeftColor: meta.color }}
            >
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-slate-200 truncate">{meta.label}</span>
                <div className="flex items-center gap-2 font-mono shrink-0">
                  <span className="text-[10px] text-slate-400">{percent}%</span>
                  <span className="font-black text-slate-100">
                    {data.count} <span className="text-[9px] font-normal text-slate-400">AP</span>
                  </span>
                </div>
              </div>
              <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-900 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${hasHits ? Math.max(4, percent) : 0}%`,
                    backgroundColor: meta.color,
                  }}
                />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
