'use client';

// ============================================================================
// UNIFIED NON-OVERLAPPING WARM MINIMALIST 2D WAYFINDING CHROME
// Zero UI Collision design matching `uth-2d-wayfinding-design-system`:
// - Compact single-row Top Bar + slim Floor/Gate pills (max ~96px top footprint)
// - Slim far-right 36px vertical map tools (Zoom + / - & Recenter)
// - Default ~98px compact Bottom Sheet (1-tap expandable for directions, PDR,
//   zero-drift re-anchor, quick room chips, & original blueprint toggle)
// - Guarantees >= 68% unobstructed 2D floorplan area on 375px mobile & laptop!
// ============================================================================

import React from 'react';
import {
  Search,
  X,
  Layers,
  ChevronDown,
  ChevronUp,
  Crosshair,
  MapPin,
  Image as ImageIcon,
  Map as MapIcon,
  Check,
  Plus,
  Minus,
  Play,
  Pause,
  Footprints,
  LocateFixed,
  DoorOpen,
  AlertTriangle,
} from 'lucide-react';
import type { IndoorGateOption } from '@/lib/navigation2d/indoor2dRouting';

export interface IndoorFloorTab {
  key: string;
  label: string;
  shortLabel: string;
}

export interface IndoorRoomSearchItem {
  id: string;
  code: string;
  name: string;
  shortBadge: string;
  floorLabel: string;
  hintLabel: string;
}

export interface Indoor2DChromeProps {
  buildingLabel: string;
  roomCode: string;
  roomName: string;
  shortBadge: string;
  floorLabel: string;
  floorShortLabel: string;
  nearestAccess: string;
  description: string;

  floors: IndoorFloorTab[];
  activeFloorKey: string;
  onSelectFloor: (floorKey: string) => void;

  gates: IndoorGateOption[];
  activeGateId: string;
  onSelectGate: (gateId: string) => void;
  gateSectionTitle?: string;

  viewMode: 'vector' | 'image';
  onToggleViewMode: () => void;
  originalImageLabel?: string;

  isFloorMenuOpen: boolean;
  setIsFloorMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isSearchOpen: boolean;
  setIsSearchOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isBottomExpanded: boolean;
  setIsBottomExpanded: React.Dispatch<React.SetStateAction<boolean>>;

  searchQuery: string;
  setSearchQuery: (q: string) => void;
  searchPlaceholder: string;
  searchResults: IndoorRoomSearchItem[];
  selectedRoomId: string;
  onSelectRoomId: (roomId: string) => void;

  quickFloorRooms: IndoorRoomSearchItem[];

  distanceMeters: number;
  etaMinutes: number;
  instructions: string[];

  isSimulating: boolean;
  onToggleSimulation: () => void;
  isLivePdrActive: boolean;
  stepCount: number;
  isWalkingWrongWay: boolean;
  hasArrived: boolean;
  lastAnchoredLabel: string | null;
  onToggleLivePdr: () => void;
  onTriggerManualStep: () => void;
  onReAnchorRoom: (roomId: string) => void;

  onZoomIn: () => void;
  onZoomOut: () => void;
  onRecenter: () => void;
  onClose?: () => void;

  extraHeaderPill?: React.ReactNode;
  extraMenuSection?: React.ReactNode;
  extraFooterAction?: React.ReactNode;
}

export function Indoor2DChrome({
  buildingLabel,
  roomCode,
  roomName,
  shortBadge,
  floorLabel,
  floorShortLabel,
  nearestAccess,
  description,
  floors,
  activeFloorKey,
  onSelectFloor,
  gates,
  activeGateId,
  onSelectGate,
  gateSectionTitle = 'Chọn cổng bạn đi vào',
  viewMode,
  onToggleViewMode,
  originalImageLabel = 'Bản vẽ gốc',
  isFloorMenuOpen,
  setIsFloorMenuOpen,
  isSearchOpen,
  setIsSearchOpen,
  isBottomExpanded,
  setIsBottomExpanded,
  searchQuery,
  setSearchQuery,
  searchPlaceholder,
  searchResults,
  selectedRoomId,
  onSelectRoomId,
  quickFloorRooms,
  distanceMeters,
  etaMinutes,
  instructions,
  isSimulating,
  onToggleSimulation,
  isLivePdrActive,
  stepCount,
  isWalkingWrongWay,
  hasArrived,
  lastAnchoredLabel,
  onToggleLivePdr,
  onTriggerManualStep,
  onReAnchorRoom,
  onZoomIn,
  onZoomOut,
  onRecenter,
  onClose,
  extraHeaderPill,
  extraMenuSection,
  extraFooterAction,
}: Indoor2DChromeProps) {
  const [showReAnchor, setShowReAnchor] = React.useState(false);
  const activeGate = gates.find((g) => g.id === activeGateId) ?? gates[0];

  return (
    <>
      {/* LAYER 1: COMPACT NON-OVERLAPPING TOP HEADER (~92px total height) */}
      <div className="absolute top-2.5 inset-x-2.5 sm:max-w-[540px] sm:mx-auto z-30 pointer-events-none flex flex-col gap-1.5">
        {/* Main Floating Search & Destination Strip */}
        <div className="pointer-events-auto bg-[#FFFDF9]/95 backdrop-blur-md rounded-2xl shadow-[0_6px_22px_rgba(26,24,23,0.10)] border border-[#E5DDD3] px-3 py-2 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#E8F2F4] text-[#0F4C5C] flex items-center justify-center shrink-0">
            <MapPin className="w-4 h-4" strokeWidth={1.5} />
          </div>

          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            className="flex-1 min-w-0 text-left cursor-pointer group"
            title="Chạm để tìm phòng khác"
          >
            <div className="text-[14px] sm:text-[15px] font-extrabold text-[#1A1817] leading-tight truncate flex items-center gap-1.5">
              <span className="truncate">{buildingLabel} • {roomCode}</span>
              <span className="text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-[#F3EFEA] text-[#4A4540] shrink-0">
                {floorShortLabel}
              </span>
            </div>
            <div className="text-[11.5px] text-[#605B55] truncate leading-snug">
              {roomName} • Bấm để đổi phòng
            </div>
          </button>

          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            className="w-8 h-8 rounded-xl bg-[#F3EFEA] hover:bg-[#E8E0D5] text-[#4A4540] flex items-center justify-center shrink-0 transition cursor-pointer"
            aria-label="Tìm phòng"
          >
            <Search className="w-4 h-4" strokeWidth={1.5} />
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-[#F3EFEA] hover:bg-rose-100 text-[#4A4540] hover:text-rose-700 flex items-center justify-center shrink-0 transition cursor-pointer"
              aria-label="Đóng bản đồ 2D"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          )}
        </div>

        {/* Sub-row: Compact Floor + Gate Dropdown Pill + Optional Extra Pill (Single slim row h-8) */}
        <div className="flex items-center justify-between gap-2">
          <div className="relative pointer-events-auto flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsFloorMenuOpen((prev) => !prev);
              }}
              className="h-8 bg-[#FFFDF9]/95 backdrop-blur-md hover:bg-white rounded-full shadow-sm border border-[#E5DDD3] px-3 flex items-center gap-1.5 text-[#0F4C5C] text-[12px] font-bold active:scale-95 transition cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>{floorLabel}</span>
              {activeGate && (
                <>
                  <span className="text-[#C8BEB3]">•</span>
                  <span className="text-[#0F766E] font-extrabold">{activeGate.shortLabel}</span>
                </>
              )}
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${isFloorMenuOpen ? 'rotate-180' : ''}`}
                strokeWidth={1.5}
              />
            </button>

            <button
              type="button"
              onClick={onToggleViewMode}
              className="h-8 bg-[#FFFDF9]/95 backdrop-blur-md hover:bg-white rounded-full shadow-sm border border-[#E5DDD3] px-2.5 flex items-center gap-1 text-[#4A4540] text-[11.5px] font-bold active:scale-95 transition cursor-pointer"
              title="Chuyển đổi giữa Bản đồ Vector và Bản vẽ gốc"
            >
              {viewMode === 'vector' ? (
                <>
                  <ImageIcon className="w-3.5 h-3.5 text-[#0F4C5C]" strokeWidth={1.5} />
                  <span className="hidden xs:inline sm:inline">Ảnh gốc</span>
                </>
              ) : (
                <>
                  <MapIcon className="w-3.5 h-3.5 text-[#0F4C5C]" strokeWidth={1.5} />
                  <span>Bản 2D</span>
                </>
              )}
            </button>

            {extraHeaderPill}

            {/* Scroll-bounded Popover for Floors, Gates, & Building Wing */}
            {isFloorMenuOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute top-full left-0 mt-1.5 w-64 max-h-[54dvh] overflow-y-auto bg-[#FFFDF9]/98 backdrop-blur-xl rounded-2xl shadow-[0_14px_40px_rgba(26,24,23,0.18)] border border-[#E5DDD3] p-3 z-40 space-y-3"
              >
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#7A736B] mb-1.5 px-1">
                    Chọn tầng ({floors.length} tầng)
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {floors.map((fl) => {
                      const active = fl.key === activeFloorKey;
                      return (
                        <button
                          key={fl.key}
                          type="button"
                          onClick={() => {
                            onSelectFloor(fl.key);
                            setIsFloorMenuOpen(false);
                          }}
                          className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center justify-between transition cursor-pointer ${
                            active
                              ? 'bg-[#0F4C5C] text-white'
                              : 'bg-[#F3EFEA] text-[#4A4540] hover:bg-[#E8E0D5]'
                          }`}
                        >
                          <span>{fl.label}</span>
                          {active && <Check className="w-3.5 h-3.5" strokeWidth={1.5} />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {gates.length > 0 && (
                  <div className="border-t border-[#EFEAE2] pt-2.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#7A736B] mb-1.5 px-1">
                      {gateSectionTitle}
                    </div>
                    <div className="space-y-1">
                      {gates.map((gate) => {
                        const active = gate.id === activeGateId;
                        return (
                          <button
                            key={gate.id}
                            type="button"
                            onClick={() => {
                              onSelectGate(gate.id);
                              setIsFloorMenuOpen(false);
                            }}
                            className={`w-full px-2.5 py-1.5 rounded-xl text-xs text-left flex items-center justify-between gap-2 transition cursor-pointer ${
                              active
                                ? 'bg-[#E8F2F4] text-[#0F4C5C] font-bold'
                                : 'text-[#4A4540] hover:bg-[#F3EFEA] font-medium'
                            }`}
                          >
                            <span className="truncate flex items-center gap-1.5">
                              <DoorOpen className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                              <span className="truncate">{gate.name}</span>
                            </span>
                            {active && <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {extraMenuSection}

                <div className="border-t border-[#EFEAE2] pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      onToggleViewMode();
                      setIsFloorMenuOpen(false);
                    }}
                    className="w-full px-2.5 py-2 rounded-xl bg-[#F3EFEA] hover:bg-[#E8E0D5] text-[#4A4540] text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    {viewMode === 'vector' ? (
                      <>
                        <ImageIcon className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>Xem {originalImageLabel}</span>
                      </>
                    ) : (
                      <>
                        <MapIcon className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>Về Bản đồ 2D Vector</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SLIM RIGHT-EDGE MICRO MAP TOOLS (36px wide, never overlaps Top Header or Bottom Sheet) */}
      <div className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 pointer-events-auto flex flex-col gap-1.5">
        <div className="flex flex-col rounded-2xl bg-[#FFFDF9]/95 backdrop-blur-md shadow-[0_4px_14px_rgba(26,24,23,0.10)] border border-[#E5DDD3] overflow-hidden">
          <button
            type="button"
            onClick={onZoomIn}
            className="w-9 h-9 hover:bg-[#F3EFEA] flex items-center justify-center text-[#4A4540] active:scale-95 transition cursor-pointer"
            title="Phóng to"
            aria-label="Phóng to bản đồ"
          >
            <Plus className="w-4 h-4" strokeWidth={1.5} />
          </button>
          <div className="h-px w-5 mx-auto bg-[#E5DDD3]" />
          <button
            type="button"
            onClick={onZoomOut}
            className="w-9 h-9 hover:bg-[#F3EFEA] flex items-center justify-center text-[#4A4540] active:scale-95 transition cursor-pointer"
            title="Thu nhỏ"
            aria-label="Thu nhỏ bản đồ"
          >
            <Minus className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <button
          type="button"
          onClick={onRecenter}
          className="w-9 h-9 rounded-2xl bg-[#FFFDF9]/95 backdrop-blur-md hover:bg-[#F3EFEA] shadow-[0_4px_14px_rgba(26,24,23,0.10)] border border-[#E5DDD3] flex items-center justify-center text-[#0F4C5C] active:scale-95 transition cursor-pointer"
          title="Căn giữa bản đồ"
          aria-label="Căn giữa bản đồ"
        >
          <Crosshair className="w-4 h-4" strokeWidth={1.5} />
        </button>
      </div>

      {/* LAYER 2: COMPACT COLLAPSIBLE BOTTOM CARD (~96px collapsed so 2D map stays wide open) */}
      <div className="absolute bottom-2.5 inset-x-2.5 sm:max-w-[520px] sm:mx-auto z-30 pointer-events-auto">
        <div className="bg-[#FFFDF9]/98 backdrop-blur-xl rounded-[24px] shadow-[0_10px_32px_rgba(26,24,23,0.15)] border border-[#E5DDD3] px-3.5 pt-2 pb-3 transition-all duration-200">
          {/* Compact Drag Handle + Room Summary Row */}
          <div className="flex items-center gap-2.5">
            {(() => {
              const badgeText = shortBadge.trim();
              const isMultiWord = /\s/.test(badgeText);
              const badgeSizeClass =
                badgeText.length <= 4
                  ? 'text-[11px]'
                  : badgeText.length <= 6
                    ? 'text-[10px]'
                    : 'text-[9px]';
              return (
                <div
                  title={roomCode}
                  className={`min-w-10 max-w-[64px] h-10 px-1.5 rounded-xl bg-[#0F4C5C] text-white flex items-center justify-center shrink-0 font-extrabold shadow-xs overflow-hidden text-center leading-[1.1] tracking-tight ${badgeSizeClass}`}
                >
                  <span
                    className={
                      isMultiWord
                        ? 'line-clamp-2 break-words'
                        : 'truncate'
                    }
                  >
                    {badgeText}
                  </span>
                </div>
              );
            })()}

            <button
              type="button"
              onClick={() => setIsBottomExpanded((prev) => !prev)}
              className="flex-1 min-w-0 text-left cursor-pointer"
            >
              <div className="text-[14.5px] font-extrabold text-[#1A1817] leading-tight truncate">
                {roomName}
              </div>
              <div className="text-[11.5px] text-[#605B55] truncate mt-0.5 flex items-center gap-1.5">
                <span className="font-bold text-[#0F4C5C]">
                  {distanceMeters}m (~{etaMinutes}p)
                </span>
                <span>•</span>
                <span className="truncate">
                  {activeGate ? `Từ ${activeGate.shortLabel}` : nearestAccess}
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setIsBottomExpanded((prev) => !prev)}
              className="w-8 h-8 rounded-full bg-[#F3EFEA] hover:bg-[#E8E0D5] text-[#4A4540] flex items-center justify-center shrink-0 transition cursor-pointer"
              aria-label={isBottomExpanded ? 'Thu gọn chỉ dẫn' : 'Mở rộng chỉ dẫn'}
            >
              {isBottomExpanded ? (
                <ChevronDown className="w-4 h-4" strokeWidth={1.5} />
              ) : (
                <ChevronUp className="w-4 h-4" strokeWidth={1.5} />
              )}
            </button>
          </div>

          {/* Alerts when Live Walking */}
          {isWalkingWrongWay && (
            <div className="mt-2 rounded-xl bg-amber-50 border border-amber-300 px-2.5 py-1 text-[11px] font-bold text-amber-800 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600" strokeWidth={1.5} />
              <span>Đang đi ngược hướng — Quay đầu lại nhé!</span>
            </div>
          )}
          {hasArrived && (
            <div className="mt-2 rounded-xl bg-emerald-50 border border-emerald-300 px-2.5 py-1 text-[11px] font-bold text-emerald-800 flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 shrink-0 text-emerald-600" strokeWidth={1.5} />
              <span>Đã tới trước cửa {roomCode}!</span>
            </div>
          )}

          {/* Primary Slim 1-Row Quick Controls (Always reachable without bloating screen) */}
          <div className="mt-2.5 grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={onToggleSimulation}
              className={`h-9 px-2 rounded-xl font-bold text-[11px] flex items-center justify-center gap-1 transition cursor-pointer ${
                isSimulating
                  ? 'bg-[#0F4C5C] text-white shadow-xs'
                  : 'bg-[#E8F2F4] hover:bg-[#D5E8EC] text-[#0F4C5C]'
              }`}
            >
              {isSimulating ? (
                <>
                  <Pause className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                  <span>Tạm dừng</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                  <span>Đi thử 2D</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleLivePdr}
              className={`h-9 px-2 rounded-xl font-bold text-[11px] flex items-center justify-center gap-1 transition cursor-pointer ${
                isLivePdrActive
                  ? 'bg-[#0F766E] text-white shadow-xs'
                  : 'bg-[#F3EFEA] hover:bg-[#E8E0D5] text-[#4A4540]'
              }`}
              title="Đếm bước chân + la bàn thực tế"
            >
              <Footprints className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
              <span className="truncate">
                {isLivePdrActive ? `${stepCount} bước` : 'Bước thật'}
              </span>
            </button>

            {extraFooterAction ?? (
              <button
                type="button"
                onClick={() => setIsSearchOpen(true)}
                className="h-9 px-2 rounded-xl bg-[#1A1817] hover:bg-[#332E2B] text-white font-bold text-[11px] flex items-center justify-center gap-1 transition cursor-pointer"
              >
                <Search className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                <span className="truncate">Tìm phòng</span>
              </button>
            )}
          </div>

          {/* EXPANDABLE DRAWER: Step-by-Step Instructions + Re-Anchor + Quick Floor Switcher */}
          {isBottomExpanded && (
            <div className="mt-2.5 pt-2.5 border-t border-[#EFEAE2] space-y-2.5 max-h-[42dvh] overflow-y-auto pr-0.5">
              <p className="text-[11.5px] text-[#605B55] leading-relaxed">{description}</p>

              {/* Step-by-step Instructions */}
              {instructions.length > 0 && (
                <div className="rounded-xl bg-[#F3EFEA] p-2.5 space-y-1.5">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#0F4C5C]">
                    Chỉ dẫn lộ trình 2D ({activeGate?.shortLabel ?? nearestAccess} → {roomCode})
                  </div>
                  <ol className="space-y-1">
                    {instructions.map((stepText, idx) => (
                      <li key={idx} className="text-[11.5px] text-[#1A1817] flex items-start gap-2">
                        <span className="w-4 h-4 rounded-full bg-[#0F4C5C] text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <span>{stepText}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {/* Live PDR Extra Controls (+1 step & Re-anchor) */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowReAnchor((prev) => !prev)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer transition ${
                      showReAnchor
                        ? 'bg-[#1A1817] text-white'
                        : 'bg-[#F3EFEA] hover:bg-[#E8E0D5] text-[#4A4540]'
                    }`}
                  >
                    <LocateFixed className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>Chốt biển phòng</span>
                  </button>
                  {lastAnchoredLabel && (
                    <span className="text-[10.5px] font-semibold text-[#605B55]">
                      Neo: {lastAnchoredLabel}
                    </span>
                  )}
                </div>

                {isLivePdrActive && (
                  <button
                    type="button"
                    onClick={onTriggerManualStep}
                    className="px-2.5 py-1.5 rounded-xl bg-[#E8F2F4] text-[#0F4C5C] text-[11px] font-bold cursor-pointer"
                  >
                    +1 bước thử
                  </button>
                )}
              </div>

              {showReAnchor && (
                <div className="rounded-xl bg-[#FAF7F2] border border-[#E5DDD3] p-2 space-y-1.5">
                  <div className="text-[10.5px] font-bold text-[#605B55]">
                    Chạm phòng bạn đang đứng trước mặt để chốt sai số 0m:
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {quickFloorRooms.map((r) => (
                      <button
                        key={`anchor-${r.id}`}
                        type="button"
                        onClick={() => {
                          onReAnchorRoom(r.id);
                          setShowReAnchor(false);
                        }}
                        className="px-2 py-1 rounded-lg bg-white hover:bg-[#0F4C5C] hover:text-white border border-[#E5DDD3] text-[11px] font-bold text-[#1A1817] cursor-pointer transition"
                      >
                        {r.code}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Quick Switch Rooms on Floor */}
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#7A736B] mb-1.5">
                  Chạm nhanh phòng trên {floorLabel}:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {quickFloorRooms.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => onSelectRoomId(r.id)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer transition ${
                        r.id === selectedRoomId
                          ? 'bg-[#0F4C5C] text-white'
                          : 'bg-[#F3EFEA] text-[#4A4540] hover:bg-[#E8E0D5]'
                      }`}
                    >
                      {r.code}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* LAYER 3: SEARCH MODAL OVERLAY */}
      {isSearchOpen && (
        <div
          onClick={() => setIsSearchOpen(false)}
          className="absolute inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-3"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-[440px] max-h-[82dvh] bg-[#FFFDF9] rounded-[26px] shadow-2xl border border-[#E5DDD3] flex flex-col overflow-hidden"
          >
            <div className="p-3.5 border-b border-[#EFEAE2] flex items-center gap-2">
              <div className="flex-1 relative flex items-center">
                <Search
                  className="absolute left-3.5 w-4 h-4 text-[#7A736B] pointer-events-none"
                  strokeWidth={1.5}
                />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full pl-9 pr-8 py-2.5 rounded-full bg-[#F3EFEA] text-xs sm:text-sm text-[#1A1817] placeholder-[#7A736B] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 text-[#7A736B] hover:text-[#1A1817] cursor-pointer"
                  >
                    <X className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsSearchOpen(false)}
                className="w-9 h-9 rounded-full bg-[#F3EFEA] hover:bg-[#E8E0D5] text-[#4A4540] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="px-3.5 py-2 border-b border-[#EFEAE2] flex items-center gap-1.5 overflow-x-auto">
              {floors.map((fl) => (
                <button
                  key={fl.key}
                  type="button"
                  onClick={() => onSelectFloor(fl.key)}
                  className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer transition ${
                    fl.key === activeFloorKey
                      ? 'bg-[#0F4C5C] text-white'
                      : 'bg-[#F3EFEA] text-[#605B55] hover:bg-[#E8E0D5]'
                  }`}
                >
                  {fl.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
              {searchResults.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#7A736B]">
                  Không tìm thấy phòng phù hợp với &ldquo;{searchQuery}&rdquo;
                </div>
              ) : (
                searchResults.map((item) => {
                  const active = item.id === selectedRoomId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectRoomId(item.id);
                        setIsSearchOpen(false);
                        setSearchQuery('');
                      }}
                      className={`w-full px-3 py-2.5 rounded-2xl flex items-center justify-between gap-2.5 text-left cursor-pointer transition ${
                        active
                          ? 'bg-[#E8F2F4] border border-[#0F4C5C]/30'
                          : 'hover:bg-[#F3EFEA] border border-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                            active ? 'bg-[#0F4C5C] text-white' : 'bg-[#F3EFEA] text-[#4A4540]'
                          }`}
                        >
                          <MapPin className="w-4 h-4" strokeWidth={1.5} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-[#1A1817] truncate">
                            {item.name}
                          </div>
                          <div className="text-[11px] text-[#7A736B] truncate">
                            {item.floorLabel} • {item.hintLabel}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[10.5px] font-extrabold font-mono shrink-0 ${
                          active ? 'bg-[#0F4C5C] text-white' : 'bg-[#F3EFEA] text-[#4A4540]'
                        }`}
                      >
                        {item.shortBadge}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
