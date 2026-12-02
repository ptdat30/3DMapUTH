'use client';

import React from 'react';
import { useTwinStore } from '@/store/useTwinStore';
import { ScenarioId } from '@/types/wifiTwin';
import {
  RotateCcw,
  Split,
  ChevronRight,
  Activity,
  Wifi,
  Users,
  Gauge,
  Zap,
  PowerOff,
} from 'lucide-react';
import { getStatusColorToken } from '@/simulation/healthMath';
import { UthBrandLogo } from '@/components/brand/UthBrandLogo';

const SCENARIOS: { id: ScenarioId; label: string; desc: string }[] = [
  { id: 'NORMAL_DAY', label: 'Bình thường', desc: 'Tải 40-50%, phân bổ đều' },
  { id: 'PEAK_SHIFT_CHANGE', label: 'Cao điểm chuyển ca', desc: 'Nghẽn Tòa B & Tòa C (09:30)' },
  { id: 'ONLINE_EXAM_SURGE', label: 'Thi trực tuyến', desc: 'Quá tải đồng loạt phòng máy C4' },
  { id: 'COURTYARD_FESTIVAL', label: 'Lễ hội sân trường', desc: 'Sân trung tâm F quá tải 600+' },
  { id: 'AP_POWER_OUTAGE', label: 'Mất điện AP tầng 4', desc: 'AP-C4-02 mất PoE, rớt vùng phủ' },
];

export function TopCommandBar() {
  const simulationData = useTwinStore((state) => state.simulationData);
  const scenario = useTwinStore((state) => state.scenario);
  const setScenario = useTwinStore((state) => state.setScenario);
  const selectedBuildingId = useTwinStore((state) => state.selectedBuildingId);
  const selectedFloorNumber = useTwinStore((state) => state.selectedFloorNumber);
  const selectedApId = useTwinStore((state) => state.selectedApId);
  const isCompareMode = useTwinStore((state) => state.isCompareMode);
  const toggleCompareMode = useTwinStore((state) => state.toggleCompareMode);
  const resetView = useTwinStore((state) => state.resetView);
  const toggleTwinMode = useTwinStore((state) => state.toggleTwinMode);
  const selectFloor = useTwinStore((state) => state.selectFloor);

  const { kpis } = simulationData;
  const selectedBuilding = simulationData.buildings.find((b) => b.id === selectedBuildingId);
  const selectedAp = simulationData.accessPoints.find((a) => a.id === selectedApId);
  const healthColor = getStatusColorToken(kpis.campusHealthScore >= 75 ? 'GOOD' : 'FAIR');

  return (
    <header className="fixed top-0 left-0 right-0 h-14 px-2.5 sm:px-4 bg-slate-950/92 sm:backdrop-blur-md border-b border-slate-800/90 flex items-center justify-between gap-2 pointer-events-auto select-none z-30 shadow-lg text-slate-100">
      {/* Left: Brand + Compact Mobile SLA Badge + Desktop Breadcrumb */}
      <div className="flex items-center gap-2 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <div className="shrink-0">
            <UthBrandLogo size={28} variant="badge" animated={false} />
          </div>
          <div className="hidden sm:flex flex-col leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-black tracking-wider uppercase bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent whitespace-nowrap">
                UTH WiFi Twin
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
            </div>
            <span className="text-[9px] font-mono text-slate-400 hidden lg:inline">
              DIGITAL TWIN NOC
            </span>
          </div>
        </div>

        {/* Mobile/Tablet compact SLA pill */}
        <div className="flex md:hidden items-center gap-1 px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[10px] font-mono shrink-0 whitespace-nowrap">
          <span className="font-black" style={{ color: healthColor }}>
            SLA {Math.round(kpis.campusHealthScore)}
          </span>
          <span className="text-slate-600 hidden min-[410px]:inline">·</span>
          <span className="text-emerald-400 font-bold hidden min-[410px]:inline">
            {kpis.onlineAps}/{kpis.totalAps}
          </span>
        </div>

        {/* Breadcrumb Hierarchy (Wide Desktop) */}
        <nav
          aria-label="Breadcrumb"
          className="hidden 2xl:flex items-center gap-1 text-xs pl-2.5 ml-1 border-l border-slate-800 truncate"
        >
          <button
            type="button"
            onClick={resetView}
            className={`hover:text-cyan-400 transition-colors cursor-pointer whitespace-nowrap ${
              !selectedBuildingId ? 'text-cyan-400 font-bold' : 'text-slate-400'
            }`}
          >
            Toàn trường
          </button>

          {selectedBuilding && (
            <>
              <ChevronRight className="w-3 h-3 text-slate-600 shrink-0" strokeWidth={1.75} />
              <button
                type="button"
                onClick={() => selectFloor(null)}
                className={`hover:text-cyan-400 transition-colors cursor-pointer truncate max-w-[140px] ${
                  selectedFloorNumber === null ? 'text-cyan-400 font-bold' : 'text-slate-400'
                }`}
              >
                {selectedBuilding.name}
              </button>
            </>
          )}

          {selectedFloorNumber !== null && (
            <>
              <ChevronRight className="w-3 h-3 text-slate-600 shrink-0" strokeWidth={1.75} />
              <span className={`whitespace-nowrap ${selectedApId ? 'text-slate-400' : 'text-cyan-400 font-bold'}`}>
                Tầng {selectedFloorNumber}
              </span>
            </>
          )}

          {selectedAp && (
            <>
              <ChevronRight className="w-3 h-3 text-slate-600 shrink-0" strokeWidth={1.75} />
              <span className="text-cyan-400 font-mono font-bold whitespace-nowrap">{selectedAp.name}</span>
            </>
          )}
        </nav>
      </div>

      {/* Center: Compact KPI Strip (Responsive Progressive Disclosure) */}
      <div className="hidden md:flex items-center gap-1.5 xl:gap-2 shrink-0">
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/90 border border-slate-800">
          <Activity className="w-3.5 h-3.5 text-cyan-400 shrink-0" strokeWidth={1.75} />
          <div className="flex flex-col leading-none">
            <span className="text-[8px] text-slate-400 uppercase font-semibold">SLA</span>
            <span className="text-[11px] font-mono font-black mt-0.5" style={{ color: healthColor }}>
              {Math.round(kpis.campusHealthScore)}/100
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/90 border border-slate-800">
          <Wifi className="w-3.5 h-3.5 text-emerald-400 shrink-0" strokeWidth={1.75} />
          <div className="flex flex-col leading-none">
            <span className="text-[8px] text-slate-400 uppercase font-semibold">AP Online</span>
            <span className="text-[11px] font-mono font-bold text-slate-200 mt-0.5">
              {kpis.onlineAps}/{kpis.totalAps}
            </span>
          </div>
        </div>

        <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/90 border border-slate-800">
          <Users className="w-3.5 h-3.5 text-indigo-400 shrink-0" strokeWidth={1.75} />
          <div className="flex flex-col leading-none">
            <span className="text-[8px] text-slate-400 uppercase font-semibold">Clients</span>
            <span className="text-[11px] font-mono font-bold text-slate-200 mt-0.5">
              {kpis.activeClients.toLocaleString()}
            </span>
          </div>
        </div>

        <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/90 border border-slate-800">
          <Gauge className="w-3.5 h-3.5 text-amber-400 shrink-0" strokeWidth={1.75} />
          <div className="flex flex-col leading-none">
            <span className="text-[8px] text-slate-400 uppercase font-semibold">Độ trễ</span>
            <span className="text-[11px] font-mono font-bold text-slate-200 mt-0.5">
              {kpis.avgLatencyMs} ms
            </span>
          </div>
        </div>

        <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/90 border border-slate-800">
          <Zap className="w-3.5 h-3.5 text-teal-400 shrink-0" strokeWidth={1.75} />
          <div className="flex flex-col leading-none">
            <span className="text-[8px] text-slate-400 uppercase font-semibold">Lưu lượng</span>
            <span className="text-[11px] font-mono font-bold text-slate-200 mt-0.5">
              {kpis.totalThroughputGbps.toFixed(2)} Gbps
            </span>
          </div>
        </div>
      </div>

      {/* Right: Scenario + Compare + Reset + Single Clean Exit Button */}
      <div className="flex items-center gap-1.5 shrink-0">
        <select
          value={scenario}
          onChange={(e) => setScenario(e.target.value as ScenarioId)}
          aria-label="Chọn kịch bản mô phỏng WiFi"
          className="max-w-[116px] sm:max-w-[168px] px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] font-semibold text-slate-200 focus:outline-none focus:ring-1 focus:ring-cyan-400 cursor-pointer truncate"
        >
          {SCENARIOS.map((sc) => (
            <option key={sc.id} value={sc.id}>
              {sc.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={toggleCompareMode}
          className={`hidden md:flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
            isCompareMode
              ? 'bg-cyan-500 text-slate-950 shadow-sm'
              : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700'
          }`}
          title="So sánh đối chiếu 2 tòa nhà"
        >
          <Split className="w-3.5 h-3.5" strokeWidth={1.75} />
          <span>So sánh</span>
        </button>

        <button
          type="button"
          onClick={resetView}
          className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 transition-colors cursor-pointer"
          title="Đặt lại góc nhìn toàn cảnh"
        >
          <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
        </button>

        <button
          type="button"
          onClick={() => toggleTwinMode(false)}
          className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-extrabold transition-all cursor-pointer shadow-sm active:scale-95 whitespace-nowrap"
          title="Thoát WiFi Digital Twin và quay lại bản đồ 3D"
        >
          <PowerOff className="w-3.5 h-3.5" strokeWidth={2} />
          <span className="hidden sm:inline">Thoát Twin</span>
          <span className="sm:hidden">Thoát</span>
        </button>
      </div>
    </header>
  );
}
