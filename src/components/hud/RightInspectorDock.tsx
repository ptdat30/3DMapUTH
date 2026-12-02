'use client';

import React, { useState, useEffect } from 'react';
import { useTwinStore } from '@/store/useTwinStore';
import { SlaScoreRing } from '@/components/charts/SlaScoreRing';
import { AlertActionTable } from '@/components/charts/AlertActionTable';
import { QualityRadarChart } from '@/components/charts/QualityRadarChart';
import { ClientScatterChart } from '@/components/charts/ClientScatterChart';
import { RfSpectrumChart } from '@/components/charts/RfSpectrumChart';
import { ChevronLeft, ChevronRight, Cpu, X, Layers, ShieldAlert } from 'lucide-react';
import { getStatusColorToken } from '@/simulation/healthMath';

export function RightInspectorDock() {
  const [isCollapsed, setIsCollapsed] = useState(true);
  const [activeTab, setActiveTab] = useState<'ALERTS' | 'ANALYTICS'>('ALERTS');

  // Auto-expand ONLY on wide desktop screens (>= 1280px)
  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth >= 1280) {
      const raf = requestAnimationFrame(() => setIsCollapsed(false));
      return () => cancelAnimationFrame(raf);
    }
  }, []);

  const simulationData = useTwinStore((state) => state.simulationData);
  const selectedApId = useTwinStore((state) => state.selectedApId);
  const selectAp = useTwinStore((state) => state.selectAp);
  const selectedBuildingId = useTwinStore((state) => state.selectedBuildingId);
  const selectBuilding = useTwinStore((state) => state.selectBuilding);
  const selectedFloorNumber = useTwinStore((state) => state.selectedFloorNumber);
  const selectFloor = useTwinStore((state) => state.selectFloor);

  const selectedAp = selectedApId
    ? simulationData.accessPoints.find((a) => a.id === selectedApId)
    : null;

  const selectedBuilding = selectedBuildingId
    ? simulationData.buildings.find((b) => b.id === selectedBuildingId)
    : null;

  const resolvedAlertIds = useTwinStore((state) => state.resolvedAlertIds);
  const openIncidentsCount = simulationData.alerts.filter(
    (a) => !resolvedAlertIds.includes(a.id)
  ).length;

  return (
    <>
      {/* Mobile / Tablet Floating Pill Button */}
      {isCollapsed && (
        <button
          type="button"
          onClick={() => setIsCollapsed(false)}
          className="xl:hidden fixed bottom-[76px] md:bottom-[104px] right-2.5 z-30 flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-slate-900/95 border border-cyan-500/50 text-cyan-200 shadow-xl font-bold text-[11px] sm:text-xs active:scale-95 cursor-pointer"
        >
          <ShieldAlert className="w-3.5 h-3.5 text-rose-400 shrink-0" strokeWidth={1.75} />
          <span>Cảnh báo</span>
          {openIncidentsCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white font-mono text-[10px] leading-none">
              {openIncidentsCount}
            </span>
          )}
        </button>
      )}

      {/* Mobile / Tablet Backdrop */}
      {!isCollapsed && (
        <div
          onClick={() => setIsCollapsed(true)}
          className="xl:hidden fixed inset-0 z-35 bg-black/60 pointer-events-auto"
        />
      )}

      <aside
        className={`fixed z-40 pointer-events-auto transition-transform duration-300 ease-out select-none flex ${
          isCollapsed ? 'translate-x-[120%] xl:translate-x-[342px]' : 'translate-x-0'
        } inset-x-2.5 top-[62px] bottom-3 max-w-md mx-auto xl:inset-x-auto xl:top-[64px] xl:right-3 xl:bottom-[106px] xl:max-w-none`}
      >
        {/* Desktop Collapse Handle */}
        <button
          type="button"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="hidden xl:flex self-center mr-1 p-1.5 rounded-l-xl bg-slate-900/95 border border-r-0 border-slate-700 text-slate-300 hover:text-cyan-400 shadow-lg cursor-pointer"
          title={isCollapsed ? 'Mở thanh thanh tra' : 'Thu gọn thanh thanh tra'}
        >
          {isCollapsed ? (
            <ChevronLeft className="w-4 h-4" strokeWidth={1.75} />
          ) : (
            <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
          )}
        </button>

        {/* Dock Content */}
        <div className="w-full xl:w-[328px] h-full flex flex-col gap-2.5 p-2.5 rounded-2xl bg-slate-950/95 sm:backdrop-blur-md border border-slate-800 shadow-2xl overflow-y-auto">
          {/* Mobile / Tablet Header */}
          <div className="flex xl:hidden items-center justify-between pb-2 border-b border-slate-800 shrink-0">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-cyan-400" strokeWidth={1.75} />
              <span className="text-xs font-extrabold text-slate-100">Thanh tra SLA & Cảnh báo</span>
            </div>
            <button
              type="button"
              onClick={() => setIsCollapsed(true)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Đóng</span>
            </button>
          </div>

          {/* Floor Selection Pills if a building is selected */}
          {selectedBuilding && (
            <div className="flex flex-col gap-1.5 p-2 rounded-xl bg-slate-900/90 border border-slate-800 text-xs shrink-0">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-200 flex items-center gap-1 truncate">
                  <Layers className="w-3.5 h-3.5 text-cyan-400 shrink-0" strokeWidth={1.75} />
                  <span className="truncate">{selectedBuilding.name}</span>
                </span>
                <button
                  type="button"
                  onClick={() => selectBuilding(null)}
                  className="text-[10px] text-slate-400 hover:text-rose-400 flex items-center gap-0.5 cursor-pointer shrink-0"
                >
                  <X className="w-3 h-3" strokeWidth={1.75} /> Bỏ chọn
                </button>
              </div>
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                <button
                  type="button"
                  onClick={() => selectFloor(null)}
                  className={`shrink-0 px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                    selectedFloorNumber === null
                      ? 'bg-cyan-500 text-slate-950 font-bold'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Tất cả tầng
                </button>
                {selectedBuilding.floors.map((fl) => (
                  <button
                    key={fl.id}
                    type="button"
                    onClick={() => selectFloor(fl.floorNumber)}
                    className={`shrink-0 px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                      selectedFloorNumber === fl.floorNumber
                        ? 'bg-cyan-500 text-slate-950 font-bold'
                        : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    T{fl.floorNumber}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Selected AP Hardware Card */}
          {selectedAp && (
            <div className="p-2.5 rounded-xl bg-slate-900/90 border border-cyan-500/50 flex flex-col gap-1.5 text-xs shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-cyan-400" strokeWidth={1.75} />
                  <span className="font-bold text-white font-mono">{selectedAp.name}</span>
                  <span
                    className="text-[9px] font-bold px-1.5 py-0.5 rounded uppercase leading-none"
                    style={{
                      backgroundColor: `${getStatusColorToken(selectedAp.metrics.status)}25`,
                      color: getStatusColorToken(selectedAp.metrics.status),
                    }}
                  >
                    {selectedAp.metrics.status}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => selectAp(null)}
                  className="text-slate-400 hover:text-white p-0.5 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono">
                <div className="p-1.5 rounded bg-slate-950/80 border border-slate-800 flex flex-col">
                  <span className="text-slate-400 text-[8px]">Băng tần</span>
                  <span className="text-slate-200 font-bold">{selectedAp.band}</span>
                </div>
                <div className="p-1.5 rounded bg-slate-950/80 border border-slate-800 flex flex-col">
                  <span className="text-slate-400 text-[8px]">Kênh 2.4/5</span>
                  <span className="text-cyan-400 font-bold">
                    {selectedAp.channel24}/{selectedAp.channel5}
                  </span>
                </div>
                <div className="p-1.5 rounded bg-slate-950/80 border border-slate-800 flex flex-col">
                  <span className="text-slate-400 text-[8px]">Tx Power</span>
                  <span className="text-slate-200 font-bold">{selectedAp.txPowerDbm} dBm</span>
                </div>
                <div className="p-1.5 rounded bg-slate-950/80 border border-slate-800 flex flex-col">
                  <span className="text-slate-400 text-[8px]">Clients</span>
                  <span className="text-indigo-400 font-bold">{selectedAp.metrics.clientCount}</span>
                </div>
                <div className="p-1.5 rounded bg-slate-950/80 border border-slate-800 flex flex-col">
                  <span className="text-slate-400 text-[8px]">Độ trễ</span>
                  <span className="text-amber-400 font-bold">{selectedAp.metrics.latencyMs} ms</span>
                </div>
                <div className="p-1.5 rounded bg-slate-950/80 border border-slate-800 flex flex-col">
                  <span className="text-slate-400 text-[8px]">RSSI</span>
                  <span className="text-emerald-400 font-bold">{selectedAp.metrics.rssiDbm} dBm</span>
                </div>
              </div>
            </div>
          )}

          {/* Tab Switcher */}
          <div className="flex items-center rounded-xl bg-slate-900 p-1 border border-slate-800 text-[11px] font-bold shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('ALERTS')}
              className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer ${
                activeTab === 'ALERTS'
                  ? 'bg-cyan-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              SLA & Cảnh báo
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ANALYTICS')}
              className={`flex-1 py-1.5 rounded-lg transition-all cursor-pointer ${
                activeTab === 'ANALYTICS'
                  ? 'bg-cyan-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Phân tích RF & Tải
            </button>
          </div>

          {/* Tab 1 */}
          {activeTab === 'ALERTS' && (
            <div className="flex flex-col gap-2.5">
              <SlaScoreRing />
              <AlertActionTable
                onActionSuccess={() => {
                  if (typeof window !== 'undefined' && window.innerWidth < 1280) {
                    setIsCollapsed(true);
                  }
                }}
              />
            </div>
          )}

          {/* Tab 2 */}
          {activeTab === 'ANALYTICS' && (
            <div className="flex flex-col gap-2.5">
              <QualityRadarChart />
              <ClientScatterChart />
              <RfSpectrumChart />
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
