'use client';

import React from 'react';
import { useTwinStore } from '@/store/useTwinStore';
import { Flame, Radio, Tag, Layers, AlertOctagon } from 'lucide-react';
import { TwinLayers } from '@/types/wifiTwin';

interface LayerMeta {
  key: keyof TwinLayers;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

const LAYERS: LayerMeta[] = [
  { key: 'heatmap', label: 'Bản đồ nhiệt', shortLabel: 'Nhiệt', icon: Flame },
  { key: 'apBeacons', label: 'Chùm sóng AP', shortLabel: 'Sóng AP', icon: Radio },
  { key: 'buildingLabels', label: 'Nhãn tòa', shortLabel: 'Nhãn', icon: Tag },
  { key: 'xraySlices', label: 'X-Ray tầng', shortLabel: 'X-Ray', icon: Layers },
  { key: 'alertPillars', label: 'Cột cảnh báo', shortLabel: 'Cảnh báo', icon: AlertOctagon },
];

export function LayerFloatingPills() {
  const activeLayers = useTwinStore((state) => state.activeLayers);
  const toggleLayer = useTwinStore((state) => state.toggleLayer);

  return (
    <div className="fixed top-[62px] left-1/2 -translate-x-1/2 z-20 pointer-events-auto flex items-center gap-1 p-1 rounded-2xl bg-slate-950/88 sm:backdrop-blur-md border border-slate-800/90 shadow-xl select-none max-w-[calc(100vw-16px)] xl:max-w-[calc(100vw-680px)] overflow-x-auto scrollbar-none">
      {LAYERS.map((layer) => {
        const Icon = layer.icon;
        const isActive = activeLayers[layer.key];

        return (
          <button
            key={layer.key}
            type="button"
            onClick={() => toggleLayer(layer.key)}
            className={`shrink-0 flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl text-[10px] sm:text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
              isActive
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50 shadow-xs'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-transparent'
            }`}
          >
            <Icon
              className={`w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`}
              strokeWidth={1.75}
            />
            <span className="2xl:hidden">{layer.shortLabel}</span>
            <span className="hidden 2xl:inline">{layer.label}</span>
          </button>
        );
      })}
    </div>
  );
}
