'use client';

import React, { useState, useMemo, useCallback } from 'react';
import {
  BuildingCFloor,
  RoomCInfo,
  TOA_C_ROOMS,
  FLOOR_C_INFO,
  FLOOR_C_ORDER,
  FLOOR_C_IMAGE_MAP,
  getRoomCByCode,
  searchRoomsC,
} from '@/data/buildingC2dData';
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

export interface BuildingC2DNavigatorProps {
  onClose?: () => void;
  initialRoomCode?: string;
}

type ViewMode = 'vector' | 'image';

// ============================================================================
// Building C (4 Floors: Ground -> Floor 3, Inverted-L) Clean 2D Room Highlight
// Matching Building B, D, E & F's mobile-first Apple/Google Maps style.
// ============================================================================

export function BuildingC2DNavigator({
  onClose,
  initialRoomCode = 'C101',
}: BuildingC2DNavigatorProps) {
  const initialRoom = useMemo<RoomCInfo>(() => {
    return getRoomCByCode(initialRoomCode) ?? TOA_C_ROOMS['c_101'];
  }, [initialRoomCode]);

  const [selectedRoomId, setSelectedRoomId] = useState<string>(initialRoom.id);
  const [currentFloor, setCurrentFloor] = useState<BuildingCFloor>(initialRoom.floor);
  const [viewMode, setViewMode] = useState<ViewMode>('vector');

  // UI overlays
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

  const selectedRoom: RoomCInfo = useMemo(() => {
    return TOA_C_ROOMS[selectedRoomId] ?? initialRoom;
  }, [selectedRoomId, initialRoom]);

  const currentFloorRooms = useMemo(() => {
    return Object.values(TOA_C_ROOMS).filter((r) => r.floor === currentFloor);
  }, [currentFloor]);

  const searchResults = useMemo(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return currentFloorRooms;
    return searchRoomsC(trimmed).slice(0, 18);
  }, [searchQuery, currentFloorRooms]);

  const handleSelectRoom = useCallback(
    (room: RoomCInfo) => {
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
    (floorKey: BuildingCFloor) => {
      setCurrentFloor(floorKey);
      const roomsOnFloor = Object.values(TOA_C_ROOMS).filter((r) => r.floor === floorKey);
      const preferred =
        roomsOnFloor.find((r) => r.category === 'classroom') ?? roomsOnFloor[0];
      if (preferred) {
        setSelectedRoomId(preferred.id);
      }
      handleRecenter();
    },
    [handleRecenter]
  );

  const isGround = currentFloor === 'ground';
  const isFloor3 = currentFloor === 'floor3';
  const currentOriginalImage = FLOOR_C_IMAGE_MAP[currentFloor];

  // Inverted-L outer shell path matching exact floor geometry
  const shellPath = isFloor3
    ? 'M 18 18 L 1106 18 L 1106 238 L 252 238 L 252 602 L 18 602 Z'
    : 'M 112 18 L 1106 18 L 1106 168 L 182 168 L 182 602 L 18 602 L 18 118 L 112 118 Z';

  return (
    <div className="relative w-full h-[100dvh] sm:h-full overflow-hidden bg-[#EEF5FB] select-none font-sans text-slate-900">
      {/* =====================================================================
          LAYER 0: FULL-BLEED INTERACTIVE 2D MAP CANVAS
          ===================================================================== */}
      <div
        className={`absolute inset-0 w-full h-full touch-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        {...bindHandlers}
        onClick={() => {
          if (isFloorMenuOpen) setIsFloorMenuOpen(false);
        }}
      >
        {/* Soft Campus Grid Backdrop */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 600 1000"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="toaCBgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#E6F1FC" />
              <stop offset="45%" stopColor="#F2F7FC" />
              <stop offset="100%" stopColor="#F8FAFC" />
            </linearGradient>
          </defs>
          <rect width="600" height="1000" fill="url(#toaCBgGrad)" />
          <g opacity="0.5">
            <rect x="-40" y="-20" width="380" height="240" rx="6" fill="#DCE9F8" stroke="#CBD5E1" strokeWidth="1.5" />
            <rect x="370" y="40" width="240" height="190" rx="6" fill="#E2ECF7" stroke="#CBD5E1" strokeWidth="1.5" />
            <rect x="60" y="640" width="260" height="180" rx="6" fill="#DFE7F2" stroke="#CBD6E4" strokeWidth="1.5" />
            <rect x="350" y="660" width="190" height="160" rx="6" fill="#DCE5F0" stroke="#CBD6E4" strokeWidth="1.5" />
          </g>
        </svg>

        {/* Centered Interactive Floorplan Plane */}
        <div
          className="w-full h-full flex items-center justify-center px-3 pb-24 pt-20"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transition: isDragging ? 'none' : 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {viewMode === 'vector' ? (
            <div className="w-full max-w-[960px] flex items-center justify-center">
              <svg
                viewBox="0 0 1140 640"
                className="w-full h-auto max-h-[58vh] overflow-visible"
                style={{
                  filter: 'drop-shadow(0 14px 22px rgba(30, 41, 59, 0.2))',
                }}
              >
                <defs>
                  <filter id="roomHighlightGlowC" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow
                      dx="0"
                      dy="3"
                      stdDeviation="4"
                      floodColor="#1A63EB"
                      floodOpacity="0.4"
                    />
                  </filter>
                  <filter id="pinShadowC" x="-40%" y="-20%" width="180%" height="180%">
                    <feDropShadow
                      dx="0"
                      dy="4"
                      stdDeviation="3"
                      floodColor="#0F172A"
                      floodOpacity="0.32"
                    />
                  </filter>
                </defs>

                {/* Inverted-L Building C Footprint & Corridor */}
                <path
                  d={shellPath}
                  fill="#FFFFFF"
                  stroke="#1E293B"
                  strokeWidth="6"
                  strokeLinejoin="round"
                />

                {/* Ground Floor 3 Entrances (marked red in user screenshot) */}
                {isGround && (
                  <g pointerEvents="none">
                    {/* Entrance 1: Right side of bottom-left CT1 landing */}
                    <rect x="176" y="528" width="12" height="68" fill="#EEF5FB" />
                    <g transform="translate(198, 562)">
                      <path
                        d="M 28 0 L -8 0 M 1 -8 L -8 0 L 1 8"
                        fill="none"
                        stroke="#10B981"
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <rect x="30" y="-15" width="96" height="30" rx="15" fill="#10B981" />
                      <text
                        x="78"
                        y="5"
                        fill="#FFFFFF"
                        fontSize="13"
                        fontWeight="800"
                        textAnchor="middle"
                      >
                        CỔNG VÀO 1
                      </text>
                    </g>

                    {/* Entrance 2: Inner L-corner between WC 1 / WC 2 / C003 / C004 */}
                    <rect x="176" y="162" width="52" height="12" fill="#EEF5FB" />
                    <rect x="176" y="162" width="12" height="52" fill="#EEF5FB" />
                    <g transform="translate(194, 180)">
                      <path
                        d="M 26 26 L 0 0 M 12 0 L 0 0 L 0 12"
                        fill="none"
                        stroke="#10B981"
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <rect x="28" y="16" width="108" height="30" rx="15" fill="#10B981" />
                      <text
                        x="82"
                        y="36"
                        fill="#FFFFFF"
                        fontSize="13"
                        fontWeight="800"
                        textAnchor="middle"
                      >
                        CỔNG VÀO 2
                      </text>
                    </g>

                    {/* Entrance 3: Bottom of top-right CT2 landing */}
                    <rect x="1028" y="162" width="72" height="12" fill="#EEF5FB" />
                    <g transform="translate(1064, 184)">
                      <path
                        d="M 0 22 L 0 -6 M -8 3 L 0 -6 L 8 3"
                        fill="none"
                        stroke="#10B981"
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <rect x="-54" y="26" width="108" height="30" rx="15" fill="#10B981" />
                      <text
                        x="0"
                        y="46"
                        fill="#FFFFFF"
                        fontSize="13"
                        fontWeight="800"
                        textAnchor="middle"
                      >
                        CỔNG VÀO 3
                      </text>
                    </g>
                  </g>
                )}

                {/* Render All Rooms & Facilities on Active Floor */}
                {currentFloorRooms.map((room) => {
                  const isSelected = room.id === selectedRoomId;
                  const { x, y, width, height, doors } = room.coords;
                  const isStairs = room.category === 'stairs';
                  const isWc = room.category === 'restroom';

                  const fillColor = isStairs
                    ? '#0F172A'
                    : isSelected
                    ? '#B8DFFF'
                    : isWc
                    ? '#D1E4EE'
                    : '#CFDCEB';

                  return (
                    <g
                      key={room.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectRoom(room);
                      }}
                      className="cursor-pointer"
                    >
                      <rect
                        x={x}
                        y={y}
                        width={width}
                        height={height}
                        rx={isStairs ? 8 : 2}
                        fill={fillColor}
                        stroke={isSelected ? '#1A63EB' : '#1E293B'}
                        strokeWidth={isSelected ? 4 : 3}
                        className="transition-colors duration-200"
                      />

                      {/* Door Cutouts */}
                      {doors?.map((door, idx) =>
                        door.side === 'bottom' ? (
                          <line
                            key={`door-c-${room.id}-${idx}`}
                            x1={door.x - 14}
                            y1={door.y}
                            x2={door.x + 14}
                            y2={door.y}
                            stroke="#FFFFFF"
                            strokeWidth="6"
                          />
                        ) : (
                          <line
                            key={`door-c-${room.id}-${idx}`}
                            x1={door.x}
                            y1={door.y - 14}
                            x2={door.x}
                            y2={door.y + 14}
                            stroke="#FFFFFF"
                            strokeWidth="6"
                          />
                        )
                      )}

                      {/* ISO Staircase Icon */}
                      {isStairs && (
                        <g
                          transform={`translate(${x + width / 2}, ${y + height / 2})`}
                          pointerEvents="none"
                        >
                          <path
                            d="M -18 14 L -9 14 L -9 5 L 0 5 L 0 -4 L 9 -4 L 9 -13 L 18 -13"
                            fill="none"
                            stroke="#FFFFFF"
                            strokeWidth="3.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <text
                            x="0"
                            y="28"
                            fill="#93C5FD"
                            fontSize="9.5"
                            fontWeight="800"
                            textAnchor="middle"
                          >
                            {room.code}
                          </text>
                        </g>
                      )}

                      {/* Room / WC Labels */}
                      {!isStairs && (
                        <text
                          x={x + width / 2}
                          y={y + height / 2 + 6}
                          fill={isSelected ? '#1E3A8A' : '#0F172A'}
                          fontSize={width > 200 ? '26' : width < 85 ? '15' : '18'}
                          fontWeight="800"
                          textAnchor="middle"
                          pointerEvents="none"
                        >
                          {room.code}
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* Vibrant Highlight Halo & Red Map Pin on Selected Room */}
                {selectedRoom.floor === currentFloor && (
                  <>
                    <rect
                      x={selectedRoom.coords.x - 3}
                      y={selectedRoom.coords.y - 3}
                      width={selectedRoom.coords.width + 6}
                      height={selectedRoom.coords.height + 6}
                      rx="5"
                      fill="none"
                      stroke="#1A63EB"
                      strokeWidth="4.5"
                      filter="url(#roomHighlightGlowC)"
                      pointerEvents="none"
                    />

                    <g
                      transform={`translate(${
                        selectedRoom.coords.x + selectedRoom.coords.width / 2
                      }, ${selectedRoom.coords.y + Math.min(36, selectedRoom.coords.height / 2)})`}
                      filter="url(#pinShadowC)"
                      pointerEvents="none"
                    >
                      <ellipse cx="0" cy="4" rx="10" ry="3.5" fill="#0F172A" opacity="0.22" />
                      <path
                        d="M 0,2 C -14,-14 -20,-26 -20,-36 C -20,-47 -11,-56 0,-56 C 11,-56 20,-47 20,-36 C 20,-26 14,-14 0,2 Z"
                        fill="#EA4335"
                        stroke="#FFFFFF"
                        strokeWidth="2.5"
                      />
                      <circle cx="0" cy="-36" r="7" fill="#FFFFFF" />
                    </g>
                  </>
                )}
              </svg>
            </div>
          ) : (
            /* Original Drawing View */
            <div className="relative max-w-full max-h-[60vh] rounded-2xl overflow-hidden shadow-2xl border-2 border-white bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={currentOriginalImage}
                alt={`Bản vẽ gốc Tòa C - ${FLOOR_C_INFO[currentFloor].label}`}
                className="max-h-[58vh] w-auto object-contain block"
              />
              <div className="absolute bottom-2.5 left-2.5 bg-slate-900/80 backdrop-blur-md text-white text-[11px] font-semibold px-2.5 py-1 rounded-full">
                Bản vẽ gốc Tòa C • {FLOOR_C_INFO[currentFloor].label}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* =====================================================================
          LAYER 1: TOP FLOATING ROOM HEADER & FLOOR CONTROLS
          ===================================================================== */}
      <div className="absolute top-3 inset-x-3 sm:max-w-[430px] sm:mx-auto z-30 pointer-events-none flex flex-col gap-2.5">
        <div className="pointer-events-auto bg-white/95 backdrop-blur-md rounded-[28px] shadow-[0_8px_28px_rgba(15,23,42,0.12)] border border-white/90 px-3.5 py-2.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0 text-[#1A63EB]">
            <MapPin className="w-5 h-5" strokeWidth={1.8} />
          </div>

          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            className="flex-1 min-w-0 text-left group cursor-pointer"
            title="Chạm để tìm phòng khác ở Tòa C"
          >
            <div className="text-[18px] font-extrabold text-slate-900 leading-tight tracking-tight truncate">
              {selectedRoom.name}
            </div>
            <div className="text-[12.5px] text-slate-600 truncate leading-snug">
              <span className="font-bold text-[#1A63EB]">Tòa Nhà C</span>
              {' • '}
              <span className="font-semibold">{FLOOR_C_INFO[selectedRoom.floor].label}</span>
              {' • '}
              <span>Gần {selectedRoom.nearestAccess}</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => (onClose ? onClose() : setIsSearchOpen(true))}
            className="w-9 h-9 rounded-full bg-slate-100/90 hover:bg-slate-200 active:scale-95 text-slate-600 flex items-center justify-center shrink-0 transition cursor-pointer"
            aria-label="Đóng bản đồ 2D Tòa C"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        {/* Sub-row: Floor Selector Pill (Left) & Map Tools (Right) */}
        <div className="flex items-start justify-between">
          <div className="relative pointer-events-auto">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsFloorMenuOpen((prev) => !prev);
              }}
              className="bg-white/95 backdrop-blur-md hover:bg-white rounded-full shadow-[0_4px_16px_rgba(15,23,42,0.10)] border border-white/90 px-3.5 py-2 flex items-center gap-1.5 text-[#1A63EB] text-[13px] font-bold active:scale-95 transition cursor-pointer"
            >
              <Layers className="w-4 h-4 text-[#1A63EB]" strokeWidth={1.5} />
              <span>{FLOOR_C_INFO[currentFloor].label}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[#1A63EB] transition-transform ${
                  isFloorMenuOpen ? 'rotate-180' : ''
                }`}
                strokeWidth={2}
              />
            </button>

            {isFloorMenuOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute top-full left-0 mt-2 w-60 bg-white/98 backdrop-blur-xl rounded-2xl shadow-[0_12px_36px_rgba(15,23,42,0.18)] border border-slate-200/80 p-3 z-40 space-y-3"
              >
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 px-1">
                    Chọn tầng Tòa C (4 tầng)
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {FLOOR_C_ORDER.map((floorKey) => {
                      const isActive = currentFloor === floorKey;
                      return (
                        <button
                          key={floorKey}
                          type="button"
                          onClick={() => {
                            handleSelectFloor(floorKey);
                            setIsFloorMenuOpen(false);
                          }}
                          className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center justify-between cursor-pointer ${
                            isActive
                              ? 'bg-[#1A63EB] text-white shadow-sm'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          <span>{FLOOR_C_INFO[floorKey].label}</span>
                          {isActive && <Check className="w-3.5 h-3.5" strokeWidth={2} />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode((prev) => (prev === 'vector' ? 'image' : 'vector'));
                      setIsFloorMenuOpen(false);
                    }}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    {viewMode === 'vector' ? (
                      <>
                        <ImageIcon className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>Xem bản vẽ gốc Tòa C</span>
                      </>
                    ) : (
                      <>
                        <MapIcon className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>Về bản đồ Vector 2D</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="pointer-events-auto flex flex-col gap-2">
            <div className="flex flex-col rounded-full bg-white/95 backdrop-blur-md shadow-[0_4px_16px_rgba(15,23,42,0.12)] border border-white/90 overflow-hidden">
              <button
                type="button"
                onClick={zoomIn}
                className="w-10 h-9 hover:bg-slate-50 flex items-center justify-center text-slate-700 active:scale-95 transition cursor-pointer"
                title="Phóng to"
                aria-label="Phóng to bản đồ"
              >
                <Plus className="w-4 h-4" strokeWidth={1.5} />
              </button>
              <div className="h-px w-6 mx-auto bg-slate-200/80" />
              <button
                type="button"
                onClick={zoomOut}
                className="w-10 h-9 hover:bg-slate-50 flex items-center justify-center text-slate-700 active:scale-95 transition cursor-pointer"
                title="Thu nhỏ"
                aria-label="Thu nhỏ bản đồ"
              >
                <Minus className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <button
              type="button"
              onClick={handleRecenter}
              className="w-10 h-10 rounded-full bg-white/95 backdrop-blur-md hover:bg-white shadow-[0_4px_16px_rgba(15,23,42,0.12)] border border-white/90 flex items-center justify-center text-slate-700 active:scale-95 transition cursor-pointer"
              title="Căn giữa bản đồ"
              aria-label="Căn giữa bản đồ"
            >
              <Crosshair className="w-4 h-4" strokeWidth={1.5} />
            </button>

            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              className="w-10 h-10 rounded-full bg-white/95 backdrop-blur-md hover:bg-white shadow-[0_4px_16px_rgba(15,23,42,0.12)] border border-white/90 flex items-center justify-center text-[#1A63EB] active:scale-95 transition cursor-pointer"
              title="Tìm phòng Tòa C"
              aria-label="Tìm phòng Tòa C"
            >
              <Search className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </div>

      {/* =====================================================================
          LAYER 2: COMPACT BOTTOM ROOM HIGHLIGHT CARD
          ===================================================================== */}
      <div className="absolute bottom-3 inset-x-3 sm:max-w-[430px] sm:mx-auto z-30">
        <div className="bg-white/98 backdrop-blur-xl rounded-[28px] shadow-[0_12px_38px_rgba(15,23,42,0.16)] border border-white/90 px-4 pt-2.5 pb-4 transition-all duration-300">
          <div
            onClick={() => setIsBottomExpanded((prev) => !prev)}
            className="w-10 h-1 rounded-full bg-slate-300 mx-auto mb-3 cursor-pointer"
          />

          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#1A63EB] text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(26,99,235,0.32)] font-extrabold text-xs">
              {selectedRoom.shortBadge}
            </div>

            <div className="flex-1 min-w-0">
              <div className="text-[17px] font-extrabold text-slate-900 leading-tight tracking-tight truncate">
                {selectedRoom.name}
              </div>
              <div className="text-[12.5px] text-slate-600 truncate mt-0.5">
                {FLOOR_C_INFO[selectedRoom.floor].label} • Gần{' '}
                <span className="font-bold text-[#1A63EB]">{selectedRoom.nearestAccess}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsBottomExpanded((prev) => !prev)}
              className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center shrink-0 transition cursor-pointer"
              aria-label="Mở rộng danh sách phòng cùng tầng"
            >
              {isBottomExpanded ? (
                <ChevronDown className="w-4 h-4" strokeWidth={1.8} />
              ) : (
                <ChevronUp className="w-4 h-4" strokeWidth={1.8} />
              )}
            </button>
          </div>

          {isBottomExpanded && (
            <div className="mt-3 pt-3 border-t border-slate-100 space-y-2.5 max-h-[28vh] overflow-y-auto">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Phòng & Tiện ích tại {FLOOR_C_INFO[currentFloor].label}:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {currentFloorRooms.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => handleSelectRoom(r)}
                    className={`px-2.5 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
                      r.id === selectedRoomId
                        ? 'bg-[#1A63EB] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {r.code}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quick 4-floor strip */}
          <div className="grid grid-cols-4 gap-1.5 mt-3">
            {FLOOR_C_ORDER.map((floorKey) => {
              const isActive = currentFloor === floorKey;
              return (
                <button
                  key={`strip-c-${floorKey}`}
                  type="button"
                  onClick={() => handleSelectFloor(floorKey)}
                  className={`py-1.5 rounded-full text-[11px] font-bold transition cursor-pointer ${
                    isActive
                      ? 'bg-[#1A63EB] text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {FLOOR_C_INFO[floorKey].label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* =====================================================================
          LAYER 3: MOBILE ROOM SEARCH OVERLAY (TÒA C)
          ===================================================================== */}
      {isSearchOpen && (
        <div className="absolute inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-3">
          <div className="w-full sm:max-w-[420px] max-h-[82dvh] bg-white rounded-[28px] shadow-2xl flex flex-col overflow-hidden">
            <div className="p-3.5 border-b border-slate-100 flex items-center gap-2.5">
              <div className="flex-1 relative flex items-center">
                <Search
                  className="absolute left-3.5 w-4 h-4 text-slate-400 pointer-events-none"
                  strokeWidth={1.5}
                />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm phòng Tòa C (C001, C105, C302, WC...)"
                  className="w-full pl-10 pr-8 py-2.5 rounded-full bg-slate-100 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1A63EB]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsSearchOpen(false)}
                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="px-3.5 py-2 border-b border-slate-100 flex items-center gap-1.5 overflow-x-auto">
              {FLOOR_C_ORDER.map((floorKey) => (
                <button
                  key={`search-fl-c-${floorKey}`}
                  type="button"
                  onClick={() => handleSelectFloor(floorKey)}
                  className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    currentFloor === floorKey
                      ? 'bg-[#1A63EB] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {FLOOR_C_INFO[floorKey].label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
              {searchResults.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-400">
                  Không tìm thấy phòng phù hợp trong Tòa C.
                </div>
              ) : (
                searchResults.map((room) => (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => handleSelectRoom(room)}
                    className="w-full text-left px-3.5 py-2.5 rounded-2xl hover:bg-blue-50/70 transition flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 truncate">{room.name}</div>
                      <div className="text-xs text-slate-500 truncate">
                        {room.floorLabel} • Gần {room.nearestAccess}
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold shrink-0">
                      {room.shortBadge}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
