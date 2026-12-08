'use client';

import React, { useState, useMemo, useCallback } from 'react';
import {
  BuildingAFloor,
  RoomAInfo,
  TOA_A_ROOMS,
  FLOOR_A_INFO,
  FLOOR_A_ORDER,
  FLOOR_A_IMAGE_MAP,
  getRoomAByCode,
  searchRoomsA,
} from '@/data/buildingA2dData';
import { useMapPinchZoom } from '@/hooks/useMapPinchZoom';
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
} from 'lucide-react';

export interface BuildingA2DNavigatorProps {
  onClose?: () => void;
  initialRoomCode?: string;
  initialRoomName?: string;
}

type ViewMode = 'vector' | 'image';

// ============================================================================
// Building A (2 Floors: Ground & Floor 1) Clean 2D Room Highlight
// Matching Building B, C, D, E & F's mobile-first Apple/Google Maps style.
// ============================================================================

export function BuildingA2DNavigator({
  onClose,
  initialRoomCode = 'A001A',
  initialRoomName,
}: BuildingA2DNavigatorProps) {
  const initialRoom = useMemo<RoomAInfo>(() => {
    return getRoomAByCode(initialRoomCode, initialRoomName) ?? TOA_A_ROOMS['a_001a'];
  }, [initialRoomCode, initialRoomName]);

  const [selectedRoomId, setSelectedRoomId] = useState<string>(initialRoom.id);
  const [currentFloor, setCurrentFloor] = useState<BuildingAFloor>(initialRoom.floor);
  const [viewMode, setViewMode] = useState<ViewMode>('vector');

  const [isFloorMenuOpen, setIsFloorMenuOpen] = useState<boolean>(false);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [isBottomExpanded, setIsBottomExpanded] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const {
    zoom,
    pan,
    isInteracting: isDragging,
    zoomIn,
    zoomOut,
    resetTransform: handleRecenter,
    bindHandlers,
  } = useMapPinchZoom({ minZoom: 0.65, maxZoom: 3.2, initialZoom: 1 });

  const selectedRoom: RoomAInfo = useMemo(() => {
    return TOA_A_ROOMS[selectedRoomId] ?? initialRoom;
  }, [selectedRoomId, initialRoom]);

  const currentFloorRooms = useMemo(() => {
    return Object.values(TOA_A_ROOMS).filter((r) => r.floor === currentFloor);
  }, [currentFloor]);

  const searchResults = useMemo(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return currentFloorRooms;
    return searchRoomsA(trimmed).slice(0, 18);
  }, [searchQuery, currentFloorRooms]);

  const handleSelectRoom = useCallback(
    (room: RoomAInfo) => {
      setSelectedRoomId(room.id);
      setCurrentFloor(room.floor);
      setIsSearchOpen(false);
      setIsFloorMenuOpen(false);
      setSearchQuery('');
      handleRecenter();
    },
    [handleRecenter]
  );

  const handleSelectFloor = useCallback(
    (floorKey: BuildingAFloor) => {
      setCurrentFloor(floorKey);
      const roomsOnFloor = Object.values(TOA_A_ROOMS).filter((r) => r.floor === floorKey);
      const preferred =
        roomsOnFloor.find((r) => r.category !== 'stairs' && r.category !== 'restroom') ??
        roomsOnFloor[0];
      if (preferred) {
        setSelectedRoomId(preferred.id);
      }
      handleRecenter();
    },
    [handleRecenter]
  );

  const isGround = currentFloor === 'ground';
  const currentOriginalImage = FLOOR_A_IMAGE_MAP[currentFloor];

  return (
    <div className="relative w-full h-[100dvh] sm:h-full overflow-hidden bg-[#EEF5FB] select-none font-sans text-slate-900">
      {/* LAYER 0: FULL-BLEED INTERACTIVE 2D MAP CANVAS */}
      <div
        className={`absolute inset-0 w-full h-full touch-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        {...bindHandlers}
        onClick={() => {
          if (isFloorMenuOpen) setIsFloorMenuOpen(false);
        }}
      >
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 600 1000"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="toaABgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#E6F1FC" />
              <stop offset="45%" stopColor="#F2F7FC" />
              <stop offset="100%" stopColor="#F8FAFC" />
            </linearGradient>
          </defs>
          <rect width="600" height="1000" fill="url(#toaABgGrad)" />
        </svg>

        <div
          className="w-full h-full flex items-center justify-center px-3 pb-24 pt-20"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transition: isDragging ? 'none' : 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {viewMode === 'vector' ? (
            <div className="w-full max-w-[1000px] flex items-center justify-center">
              <svg
                viewBox="0 0 1140 520"
                className="w-full h-auto max-h-[58vh] overflow-visible"
                style={{
                  filter: 'drop-shadow(0 14px 22px rgba(30, 41, 59, 0.2))',
                }}
              >
                <defs>
                  <filter id="roomHighlightGlowA" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow
                      dx="0"
                      dy="3"
                      stdDeviation="4"
                      floodColor="#1A63EB"
                      floodOpacity="0.4"
                    />
                  </filter>
                  <filter id="pinShadowA" x="-40%" y="-20%" width="180%" height="180%">
                    <feDropShadow
                      dx="0"
                      dy="4"
                      stdDeviation="3"
                      floodColor="#0F172A"
                      floodOpacity="0.32"
                    />
                  </filter>
                </defs>

                {/* 3-Section Symmetrical Footprint of Building A */}
                {/* Left Wing */}
                <rect
                  x="22"
                  y="122"
                  width="358"
                  height="256"
                  rx="6"
                  fill="#FFFFFF"
                  stroke="#1E293B"
                  strokeWidth="6"
                />
                {/* Central Lobby / Auditorium */}
                <rect
                  x="380"
                  y="44"
                  width="360"
                  height="412"
                  rx="8"
                  fill="#FFFFFF"
                  stroke="#1E293B"
                  strokeWidth="6"
                />
                {/* Right Wing */}
                <rect
                  x="740"
                  y="122"
                  width="378"
                  height="256"
                  rx="6"
                  fill="#FFFFFF"
                  stroke="#1E293B"
                  strokeWidth="6"
                />

                {/* Ground Floor 4 Entrances (marked red in user screenshot) */}
                {isGround && (
                  <g pointerEvents="none">
                    {/* CỔNG 1: Top-Left of Central Lobby */}
                    <rect x="438" y="38" width="48" height="12" fill="#EEF5FB" />
                    <g transform="translate(462, 22)">
                      <path
                        d="M 0 -10 L 0 18 M -7 10 L 0 18 L 7 10"
                        fill="none"
                        stroke="#10B981"
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <rect x="-42" y="-36" width="84" height="24" rx="12" fill="#10B981" />
                      <text x="0" y="-20" fill="#FFFFFF" fontSize="11.5" fontWeight="800" textAnchor="middle">
                        CỔNG 1
                      </text>
                    </g>

                    {/* CỔNG 2: Top-Right of Central Lobby */}
                    <rect x="634" y="38" width="48" height="12" fill="#EEF5FB" />
                    <g transform="translate(658, 22)">
                      <path
                        d="M 0 -10 L 0 18 M -7 10 L 0 18 L 7 10"
                        fill="none"
                        stroke="#10B981"
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <rect x="-42" y="-36" width="84" height="24" rx="12" fill="#10B981" />
                      <text x="0" y="-20" fill="#FFFFFF" fontSize="11.5" fontWeight="800" textAnchor="middle">
                        CỔNG 2
                      </text>
                    </g>

                    {/* CỔNG 3: Bottom-Left of Central Lobby */}
                    <rect x="438" y="450" width="60" height="12" fill="#EEF5FB" />
                    <g transform="translate(468, 476)">
                      <path
                        d="M 0 12 L 0 -16 M -7 -8 L 0 -16 L 7 -8"
                        fill="none"
                        stroke="#10B981"
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <rect x="-42" y="16" width="84" height="24" rx="12" fill="#10B981" />
                      <text x="0" y="32" fill="#FFFFFF" fontSize="11.5" fontWeight="800" textAnchor="middle">
                        CỔNG 3
                      </text>
                    </g>

                    {/* CỔNG 4: Bottom-Right of Central Lobby */}
                    <rect x="622" y="450" width="60" height="12" fill="#EEF5FB" />
                    <g transform="translate(652, 476)">
                      <path
                        d="M 0 12 L 0 -16 M -7 -8 L 0 -16 L 7 -8"
                        fill="none"
                        stroke="#10B981"
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <rect x="-42" y="16" width="84" height="24" rx="12" fill="#10B981" />
                      <text x="0" y="32" fill="#FFFFFF" fontSize="11.5" fontWeight="800" textAnchor="middle">
                        CỔNG 4
                      </text>
                    </g>

                    {/* Lobby subtle label */}
                    <text
                      x="560"
                      y="285"
                      fill="#94A3B8"
                      fontSize="16"
                      fontWeight="800"
                      letterSpacing="2"
                      textAnchor="middle"
                    >
                      SẢNH CHÍNH TÒA A
                    </text>
                  </g>
                )}

                {/* Render All Rooms & Facilities */}
                {currentFloorRooms.map((room) => {
                  const isSelected = room.id === selectedRoomId;
                  const { x, y, width, height } = room.coords;
                  const isStairs = room.category === 'stairs';
                  const isWc = room.category === 'restroom';
                  const isHall = room.category === 'hall';

                  const fillColor = isStairs
                    ? '#0F172A'
                    : isSelected
                    ? '#B8DFFF'
                    : isWc
                    ? '#D1E4EE'
                    : isHall
                    ? '#DBEAFE'
                    : '#CFDCEB';

                  return (
                    <g
                      key={room.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectRoom(room);
                      }}
                      className="cursor-pointer transition-all"
                    >
                      <rect
                        x={x}
                        y={y}
                        width={width}
                        height={height}
                        rx={isStairs ? 6 : 4}
                        fill={fillColor}
                        stroke={isSelected ? '#1A63EB' : '#334155'}
                        strokeWidth={isSelected ? 4.5 : 2.5}
                        filter={isSelected ? 'url(#roomHighlightGlowA)' : undefined}
                      />

                      {isStairs ? (
                        <g transform={`translate(${x + width / 2 - 14}, ${y + height / 2 - 13})`}>
                          <path
                            d="M 2 22 L 9 22 L 9 16 L 16 16 L 16 10 L 23 10 L 23 4 L 28 4"
                            fill="none"
                            stroke="#FFFFFF"
                            strokeWidth="2.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </g>
                      ) : room.id === 'a_0_truc' ? (
                        <text
                          x={x + width / 2}
                          y={y + height / 2 - 2}
                          fill={isSelected ? '#1E3A8A' : '#0F172A'}
                          fontSize="10"
                          fontWeight="800"
                          textAnchor="middle"
                        >
                          <tspan x={x + width / 2} dy="0">Phòng</tspan>
                          <tspan x={x + width / 2} dy="12">thường</tspan>
                          <tspan x={x + width / 2} dy="12">trực</tspan>
                        </text>
                      ) : (
                        <text
                          x={x + width / 2}
                          y={y + height / 2 + 5}
                          fill={isSelected ? '#1E3A8A' : '#0F172A'}
                          fontSize={width >= 260 ? '18' : width >= 110 ? '15' : '11.5'}
                          fontWeight="800"
                          textAnchor="middle"
                        >
                          {room.shortBadge}
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* Red Map Pin on Selected Room */}
                {selectedRoom && selectedRoom.floor === currentFloor && (
                  <g
                    transform={`translate(${selectedRoom.coords.x + selectedRoom.coords.width / 2}, ${
                      selectedRoom.coords.y + Math.min(34, selectedRoom.coords.height * 0.35)
                    })`}
                    filter="url(#pinShadowA)"
                    pointerEvents="none"
                  >
                    <path
                      d="M 0 0 C -11 -14 -16 -22 -16 -30 C -16 -39 -9 -46 0 -46 C 9 -46 16 -39 16 -30 C 16 -22 11 -14 0 0 Z"
                      fill="#EF4444"
                      stroke="#FFFFFF"
                      strokeWidth="3"
                    />
                    <circle cx="0" cy="-30" r="6" fill="#FFFFFF" />
                  </g>
                )}
              </svg>
            </div>
          ) : (
            <div className="w-full max-w-[960px] flex items-center justify-center p-2">
              <div className="bg-white rounded-3xl p-3 shadow-2xl border border-slate-200 max-h-[68vh] overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={currentOriginalImage}
                  alt={`Bản vẽ gốc ${FLOOR_A_INFO[currentFloor].label} Tòa A`}
                  className="max-h-[62vh] w-auto object-contain rounded-2xl"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* LAYER 1: TOP FLOATING SEARCH & FLOOR HEADER */}
      <div className="absolute top-3 inset-x-3 z-20 flex items-center justify-between gap-2 pointer-events-none max-w-4xl mx-auto">
        <button
          type="button"
          onClick={() => setIsSearchOpen(true)}
          className="pointer-events-auto flex-1 max-w-md bg-white/95 backdrop-blur-md rounded-2xl px-3.5 py-2.5 shadow-md border border-slate-200/80 flex items-center gap-2.5 text-left cursor-pointer hover:bg-white transition"
        >
          <Search className="w-4 h-4 text-slate-500 shrink-0" strokeWidth={1.5} />
          <div className="flex-1 min-w-0">
            <div className="text-xs font-extrabold text-slate-900 truncate">
              Tòa A • {selectedRoom.code} ({FLOOR_A_INFO[currentFloor].shortLabel})
            </div>
            <div className="text-[11px] text-slate-500 truncate">{selectedRoom.name}</div>
          </div>
        </button>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewMode((v) => (v === 'vector' ? 'image' : 'vector'))}
            className="px-3 py-2.5 rounded-2xl bg-white/95 backdrop-blur-md shadow-md border border-slate-200/80 text-xs font-bold text-slate-700 hover:text-blue-600 flex items-center gap-1.5 cursor-pointer transition"
          >
            {viewMode === 'vector' ? (
              <>
                <ImageIcon className="w-4 h-4" strokeWidth={1.5} />
                <span className="hidden sm:inline">Bản vẽ gốc</span>
              </>
            ) : (
              <>
                <MapIcon className="w-4 h-4" strokeWidth={1.5} />
                <span className="hidden sm:inline">Bản đồ 2D</span>
              </>
            )}
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2.5 rounded-2xl bg-white/95 backdrop-blur-md shadow-md border border-slate-200/80 text-slate-600 hover:text-rose-600 cursor-pointer transition"
              aria-label="Đóng bản đồ 2D Tòa A"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          )}
        </div>
      </div>

      {/* RIGHT FLOATING FLOOR & RECENTER CONTROLS */}
      <div className="absolute right-3 top-20 z-20 flex flex-col items-end gap-2 pointer-events-auto">
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsFloorMenuOpen((o) => !o)}
            className="px-3 py-2 rounded-2xl bg-white/95 backdrop-blur-md shadow-md border border-slate-200/80 flex items-center gap-1.5 text-xs font-extrabold text-slate-800 cursor-pointer"
          >
            <Layers className="w-4 h-4 text-blue-600" strokeWidth={1.5} />
            <span>{FLOOR_A_INFO[currentFloor].shortLabel}</span>
          </button>

          {isFloorMenuOpen && (
            <div className="absolute right-0 mt-1.5 w-36 bg-white/98 backdrop-blur-xl rounded-2xl shadow-xl border border-slate-200 p-1.5 space-y-1">
              {FLOOR_A_ORDER.map((fk) => {
                const active = fk === currentFloor;
                return (
                  <button
                    key={fk}
                    type="button"
                    onClick={() => {
                      handleSelectFloor(fk);
                      setIsFloorMenuOpen(false);
                    }}
                    className={`w-full px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between cursor-pointer transition ${
                      active ? 'bg-blue-600 text-white' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span>{FLOOR_A_INFO[fk].label}</span>
                    {active && <Check className="w-3.5 h-3.5" strokeWidth={2} />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex flex-col rounded-2xl bg-white/95 backdrop-blur-md shadow-md border border-slate-200/80 overflow-hidden">
          <button
            type="button"
            onClick={zoomIn}
            className="p-2.5 text-slate-700 hover:text-blue-600 hover:bg-blue-50/70 active:scale-95 cursor-pointer transition border-b border-slate-100"
            title="Phóng to"
            aria-label="Phóng to bản đồ"
          >
            <Plus className="w-4 h-4" strokeWidth={1.8} />
          </button>
          <button
            type="button"
            onClick={zoomOut}
            className="p-2.5 text-slate-700 hover:text-blue-600 hover:bg-blue-50/70 active:scale-95 cursor-pointer transition"
            title="Thu nhỏ"
            aria-label="Thu nhỏ bản đồ"
          >
            <Minus className="w-4 h-4" strokeWidth={1.8} />
          </button>
        </div>

        <button
          type="button"
          onClick={handleRecenter}
          className="p-2.5 rounded-2xl bg-white/95 backdrop-blur-md shadow-md border border-slate-200/80 text-slate-700 hover:text-blue-600 cursor-pointer transition"
          title="Căn giữa bản đồ"
        >
          <Crosshair className="w-4 h-4" strokeWidth={1.5} />
        </button>
      </div>

      {/* BOTTOM ROOM INFO CARD */}
      <div className="absolute bottom-3 inset-x-3 z-20 max-w-md mx-auto pointer-events-auto">
        <div className="bg-white/96 backdrop-blur-xl rounded-3xl shadow-xl border border-slate-200/80 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" strokeWidth={1.5} />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-extrabold text-slate-900 truncate">
                  {selectedRoom.code} • {selectedRoom.floorLabel}
                </div>
                <div className="text-xs text-slate-500 truncate">{selectedRoom.name}</div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsBottomExpanded((prev) => !prev)}
              className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer shrink-0"
            >
              {isBottomExpanded ? (
                <ChevronDown className="w-4 h-4" strokeWidth={1.5} />
              ) : (
                <ChevronUp className="w-4 h-4" strokeWidth={1.5} />
              )}
            </button>
          </div>

          {isBottomExpanded && (
            <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
              <p>{selectedRoom.description}</p>
              <p className="font-semibold text-blue-700">
                Lối tiếp cận gần nhất: {selectedRoom.nearestAccess}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* SEARCH OVERLAY */}
      {isSearchOpen && (
        <div
          onClick={() => setIsSearchOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/45 backdrop-blur-sm flex items-start justify-center p-4 pt-16"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 p-4 space-y-3"
          >
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
              <Search className="w-4 h-4 text-slate-400" strokeWidth={1.5} />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm phòng Tòa A (A001A, Hội trường, A101...)..."
                className="flex-1 text-sm focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setIsSearchOpen(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="max-h-72 overflow-y-auto space-y-1">
              {searchResults.map((room) => (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => handleSelectRoom(room)}
                  className="w-full px-3 py-2 rounded-xl hover:bg-blue-50 text-left flex items-center justify-between gap-2 cursor-pointer transition"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-slate-900 truncate">
                      {room.code} — {room.name}
                    </div>
                    <div className="text-[11px] text-slate-500">{room.floorLabel}</div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 shrink-0">
                    {room.nearestAccess}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
