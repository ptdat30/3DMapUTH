'use client';

import React from 'react';
import { useTwinStore } from '@/store/useTwinStore';
import { getStatusColorToken } from '@/simulation/healthMath';

export function BuildingRankChart() {
  const simulationData = useTwinStore((state) => state.simulationData);
  const selectedBuildingId = useTwinStore((state) => state.selectedBuildingId);
  const selectBuilding = useTwinStore((state) => state.selectBuilding);
  const searchQuery = useTwinStore((state) => state.searchQuery);
  const statusFilter = useTwinStore((state) => state.statusFilter);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const sortedBuildings = [...simulationData.buildings]
    .filter((b) => {
      if (statusFilter !== 'ALL' && b.metrics.status !== statusFilter) return false;
      if (normalizedQuery) {
        return (
          b.name.toLowerCase().includes(normalizedQuery) ||
          b.code.toLowerCase().includes(normalizedQuery)
        );
      }
      return true;
    })
    .sort((a, b) => b.metrics.healthScore - a.metrics.healthScore);

  return (
    <div className="w-full flex flex-col gap-2 p-2.5 rounded-xl bg-slate-900/85 border border-slate-800">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="font-bold text-slate-200 uppercase tracking-wide flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-cyan-400 shrink-0" />
          Xếp hạng 6 Phân khu
        </span>
        <span className="text-[10px] text-slate-400 font-mono font-semibold shrink-0">
          SLA ≥ 80
        </span>
      </div>

      {sortedBuildings.length === 0 ? (
        <div className="py-5 text-center text-[11px] text-slate-400">
          Không có tòa nhà khớp bộ lọc hiện tại.
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          {sortedBuildings.map((bldg, idx) => {
            const isSelected = selectedBuildingId === bldg.id;
            const score = Math.round(bldg.metrics.healthScore);
            const color = getStatusColorToken(bldg.metrics.status);

            return (
              <button
                key={bldg.id}
                type="button"
                onClick={() => selectBuilding(isSelected ? null : bldg.id)}
                className={`w-full text-left flex flex-col gap-1.5 p-2 rounded-xl cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-slate-800/95 ring-1.5 ring-cyan-400 shadow-md'
                    : 'bg-slate-950/60 hover:bg-slate-800/70 border border-slate-800/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-mono text-[10px] text-slate-500 font-bold shrink-0">
                      #{idx + 1}
                    </span>
                    <span className="font-bold text-slate-100 truncate">{bldg.name}</span>
                  </div>
                  <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold shrink-0">
                    <span className="text-[10px] text-slate-400 font-normal">
                      {bldg.metrics.clientCount}c
                    </span>
                    <span style={{ color }}>{score}</span>
                    <span
                      className="text-[9px] px-1.5 py-0.5 rounded font-extrabold uppercase leading-none"
                      style={{ backgroundColor: `${color}22`, color }}
                    >
                      {bldg.metrics.status}
                    </span>
                  </div>
                </div>

                <div className="relative w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800/90">
                  <div
                    className="absolute top-0 bottom-0 w-[1.5px] bg-slate-400/70 z-10"
                    style={{ left: '80%' }}
                  />
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.max(5, score)}%`,
                      backgroundColor: color,
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
