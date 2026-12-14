'use client';

import React, { useState, useMemo, useCallback } from 'react';
import {
  BuildingFFloor,
  RoomFInfo,
  TOA_F_ROOMS,
  FLOOR_F_INFO,
  FLOOR_F_ORDER,
  FLOOR_F_IMAGE_MAP,
  getRoomFByCode,
  searchRoomsF,
} from '@/data/buildingF2dData';
import {
  BUILDING_F_GATES,
  BUILDING_F_STAIRS,
  getNearestStairIdBuildingF,
  UTH_2D_TOKENS,
  computeRouteBuildingF,
} from '@/lib/navigation2d/indoor2dRouting';
import { useMapPinchZoom } from '@/hooks/useMapPinchZoom';
import { useIndoorLiveNavigation } from '@/hooks/useIndoorLiveNavigation';
import { useIndoorWalkSimulator } from '@/hooks/useIndoorWalkSimulator';
import { IndoorLiveTrackingLayer } from '@/components/navigation2d/IndoorLiveTrackingLayer';
import { Indoor2DChrome } from '@/components/navigation2d/Indoor2DChrome';

export interface BuildingF2DNavigatorProps {
  onClose?: () => void;
  initialRoomCode?: string;
}

type ViewMode = 'vector' | 'image';

// ============================================================================
// Building F (7 Floors: Ground -> Floor 6)
// Warm Minimalist 2D Wayfinding + 2 Entrance Gates + Live 2D Routing & PDR.
// ============================================================================

export function BuildingF2DNavigator({
  onClose,
  initialRoomCode = 'F.101',
}: BuildingF2DNavigatorProps) {
  const initialRoom = useMemo<RoomFInfo>(() => {
    return getRoomFByCode(initialRoomCode) ?? TOA_F_ROOMS['f_101'];
  }, [initialRoomCode]);

  const [selectedRoomId, setSelectedRoomId] = useState<string>(initialRoom.id);
  const [currentFloor, setCurrentFloor] = useState<BuildingFFloor>(initialRoom.floor);
  const [activeGateId, setActiveGateId] = useState<string>(BUILDING_F_GATES[0].id);
  const [activeStairId, setActiveStairId] = useState<string>(() =>
    getNearestStairIdBuildingF(initialRoom)
  );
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

  const { isPlaying, simProgress, setSimProgress, toggleSimulation, resetProgress } =
    useIndoorWalkSimulator(0.08, 7000);

  const selectedRoom: RoomFInfo = useMemo(() => {
    return TOA_F_ROOMS[selectedRoomId] ?? initialRoom;
  }, [selectedRoomId, initialRoom]);

  const isGround = currentFloor === 'ground';
  const isSelectedRoomGround = selectedRoom.floor === 'ground';

  const activeGate = useMemo(() => {
    return BUILDING_F_GATES.find((g) => g.id === activeGateId) ?? BUILDING_F_GATES[0];
  }, [activeGateId]);

  const activeStair = useMemo(() => {
    return BUILDING_F_STAIRS.find((s) => s.id === activeStairId) ?? BUILDING_F_STAIRS[0];
  }, [activeStairId]);

  const activeStartOption = isSelectedRoomGround ? activeGate : activeStair;

  const computedRoute = useMemo(() => {
    return computeRouteBuildingF(activeStartOption, selectedRoom);
  }, [activeStartOption, selectedRoom]);

  const indoorLive = useIndoorLiveNavigation({
    buildingCode: 'toa_f',
    waypoints: computedRoute.waypoints,
    totalRouteMeters: computedRoute.distanceMeters,
    targetRoomLabel: selectedRoom.code,
    progress: simProgress,
    onProgressChange: setSimProgress,
  });

  const currentFloorRooms = useMemo(() => {
    return Object.values(TOA_F_ROOMS).filter((r) => r.floor === currentFloor);
  }, [currentFloor]);

  const searchResults = useMemo(() => {
    const trimmed = searchQuery.trim();
    const list = trimmed ? searchRoomsF(trimmed).slice(0, 18) : currentFloorRooms;
    return list.map((r) => ({
      id: r.id,
      code: r.code,
      name: r.name,
      shortBadge: r.shortBadge,
      floorLabel: r.floorLabel,
      hintLabel: r.nearestAccess,
    }));
  }, [searchQuery, currentFloorRooms]);

  const quickFloorRooms = useMemo(
    () =>
      currentFloorRooms
        .filter((r) => r.category !== 'stairs' && r.category !== 'elevator')
        .map((r) => ({
          id: r.id,
          code: r.code,
          name: r.name,
          shortBadge: r.shortBadge,
          floorLabel: r.floorLabel,
          hintLabel: r.nearestAccess,
        })),
    [currentFloorRooms]
  );

  const handleSelectRoomById = useCallback(
    (roomId: string) => {
      const room = TOA_F_ROOMS[roomId];
      if (!room) return;
      setSelectedRoomId(room.id);
      setCurrentFloor(room.floor);
      if (room.floor !== 'ground') {
        setActiveStairId(getNearestStairIdBuildingF(room));
      }
      setIsFloorMenuOpen(false);
      resetProgress(0.08);
      handleRecenter();
    },
    [handleRecenter, resetProgress]
  );

  const handleSelectFloor = useCallback(
    (floorKey: string) => {
      const typedFloor = floorKey as BuildingFFloor;
      if (typedFloor === currentFloor) return;
      setCurrentFloor(typedFloor);
      if (typedFloor !== selectedRoom.floor && isPlaying) {
        toggleSimulation();
      }
      handleRecenter();
    },
    [currentFloor, selectedRoom.floor, isPlaying, toggleSimulation, handleRecenter]
  );

  const currentViewBox = isGround ? '-110 0 1280 540' : '0 0 1080 430';
  const currentOriginalImage = FLOOR_F_IMAGE_MAP[currentFloor];

  return (
    <div className="relative w-full h-[100dvh] sm:h-full overflow-hidden bg-[#FAF7F2] select-none font-sans text-[#1A1817]">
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
            <pattern id="draftGridF" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#EAE3D8" strokeWidth="0.9" />
            </pattern>
          </defs>
          <rect width="600" height="1000" fill="#FAF7F2" />
          <rect width="600" height="1000" fill="url(#draftGridF)" />
        </svg>

        <div
          className="w-full h-full flex items-center justify-center pl-3 pr-12 sm:px-14 pt-[108px] pb-[118px]"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transition: isDragging ? 'none' : 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {viewMode === 'vector' ? (
            <div className="w-full h-full max-w-[940px] flex items-center justify-center">
              <svg
                viewBox={currentViewBox}
                className="w-full h-full max-w-full max-h-full overflow-visible"
                style={{
                  filter: 'drop-shadow(0 12px 22px rgba(74, 69, 64, 0.16))',
                }}
              >
                <defs>
                  <pattern id="stairStripesF" width="8" height="8" patternUnits="userSpaceOnUse">
                    <rect width="8" height="8" fill={UTH_2D_TOKENS.stairBg} />
                    <line x1="0" y1="0" x2="0" y2="8" stroke={UTH_2D_TOKENS.stairStripe} strokeWidth="3" />
                  </pattern>
                  <filter id="pinShadowF" x="-40%" y="-20%" width="180%" height="180%">
                    <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#1A1817" floodOpacity="0.28" />
                  </filter>
                </defs>

                {/* Warm Minimalist Shell & Corridor */}
                <rect
                  x="16"
                  y="16"
                  width="944"
                  height={isGround ? 496 : 388}
                  rx="8"
                  fill={UTH_2D_TOKENS.borderWall}
                />
                <rect
                  x="24"
                  y="24"
                  width="928"
                  height={isGround ? 480 : 372}
                  rx="4"
                  fill={UTH_2D_TOKENS.bgCorridor}
                />

                {/* Ground Floor Interactive 2 Entrances */}
                {isGround && (
                  <g>
                    <g
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveGateId('f_gate_2');
                        resetProgress(0.08);
                      }}
                      className="cursor-pointer"
                    >
                      <rect x="13" y="382" width="13" height="118" fill={UTH_2D_TOKENS.bgCanvas} />
                      <g transform="translate(-8, 441)">
                        <path
                          d="M -22 0 L 14 0 M 5 -8 L 14 0 L 5 8"
                          fill="none"
                          stroke={activeGateId === 'f_gate_2' ? UTH_2D_TOKENS.routeTeal : '#7A736B'}
                          strokeWidth="3.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <rect
                          x="-94"
                          y="-15"
                          width="76"
                          height="30"
                          rx="15"
                          fill={activeGateId === 'f_gate_2' ? UTH_2D_TOKENS.routeTeal : '#FFFFFF'}
                          stroke={UTH_2D_TOKENS.routeTeal}
                          strokeWidth="2"
                        />
                        <text
                          x="-56"
                          y="5"
                          fill={activeGateId === 'f_gate_2' ? '#FFFFFF' : UTH_2D_TOKENS.routeTeal}
                          fontSize="12"
                          fontWeight="800"
                          textAnchor="middle"
                        >
                          CỔNG TÂY
                        </text>
                      </g>
                    </g>

                    <g
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveGateId('f_gate_1');
                        resetProgress(0.08);
                      }}
                      className="cursor-pointer"
                    >
                      <rect x="948" y="28" width="14" height="108" fill={UTH_2D_TOKENS.bgCanvas} />
                      <g transform="translate(972, 82)">
                        <path
                          d="M 28 0 L -8 0 M 1 -8 L -8 0 L 1 8"
                          fill="none"
                          stroke={activeGateId === 'f_gate_1' ? UTH_2D_TOKENS.routeTeal : '#7A736B'}
                          strokeWidth="3.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <rect
                          x="30"
                          y="-15"
                          width="92"
                          height="30"
                          rx="15"
                          fill={activeGateId === 'f_gate_1' ? UTH_2D_TOKENS.routeTeal : '#FFFFFF'}
                          stroke={UTH_2D_TOKENS.routeTeal}
                          strokeWidth="2"
                        />
                        <text
                          x="76"
                          y="5"
                          fill={activeGateId === 'f_gate_1' ? '#FFFFFF' : UTH_2D_TOKENS.routeTeal}
                          fontSize="12"
                          fontWeight="800"
                          textAnchor="middle"
                        >
                          CỔNG ĐÔNG
                        </text>
                      </g>
                    </g>
                  </g>
                )}

                <text
                  x="488"
                  y={isGround ? 462 : 346}
                  fill="#8E867D"
                  fontSize="14.5"
                  fontWeight="700"
                  letterSpacing="0.2em"
                  textAnchor="middle"
                  pointerEvents="none"
                >
                  HÀNH LANG TÒA F • {FLOOR_F_INFO[currentFloor].label.toUpperCase()}
                </text>

                {currentFloorRooms.map((room) => {
                  const isSelected = room.id === selectedRoomId;
                  const { x, y, width, height, doors } = room.coords;
                  const isStairs = room.category === 'stairs';
                  const isWc = room.category === 'restroom';
                  const isElevator = room.category === 'elevator';
                  const isTopCanteen = room.id === 'f_tret_canteen';

                  const fillColor = isStairs
                    ? 'url(#stairStripesF)'
                    : isSelected
                    ? UTH_2D_TOKENS.roomActive
                    : isTopCanteen
                    ? '#DFC99F'
                    : isWc
                    ? UTH_2D_TOKENS.wcBg
                    : isElevator
                    ? '#D1E0E8'
                    : UTH_2D_TOKENS.roomPrimary;

                  return (
                    <g
                      key={room.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectRoomById(room.id);
                      }}
                      className="cursor-pointer"
                    >
                      <rect
                        x={x}
                        y={y}
                        width={width}
                        height={height}
                        rx={isStairs ? 6 : 2}
                        fill={fillColor}
                        stroke={isSelected ? UTH_2D_TOKENS.routeTeal : UTH_2D_TOKENS.borderWall}
                        strokeWidth={isSelected ? 4 : isElevator ? 4.5 : 3}
                        strokeDasharray={isSelected ? '6,3' : undefined}
                        className="transition-colors duration-200"
                      />

                      {doors?.map((door, idx) => (
                        <line
                          key={`door-${room.id}-${idx}`}
                          x1={door.x - 22}
                          y1={door.y}
                          x2={door.x + 22}
                          y2={door.y}
                          stroke={UTH_2D_TOKENS.bgCorridor}
                          strokeWidth="6"
                        />
                      ))}

                      {isElevator && (
                        <g pointerEvents="none">
                          <line x1={x + 4} y1={y + 4} x2={x + width - 4} y2={y + height - 4} stroke={UTH_2D_TOKENS.borderWall} strokeWidth="2.5" />
                          <line x1={x + width - 4} y1={y + 4} x2={x + 4} y2={y + height - 4} stroke={UTH_2D_TOKENS.borderWall} strokeWidth="2.5" />
                          <line x1={x - 3} y1={y + 22} x2={x - 3} y2={y + height - 22} stroke={UTH_2D_TOKENS.bgCorridor} strokeWidth="8" />
                          <rect x={x + width / 2 - 26} y={y + height / 2 - 11} width="52" height="22" rx="6" fill={UTH_2D_TOKENS.stairBg} />
                          <text x={x + width / 2} y={y + height / 2 + 4} fill="#FFFFFF" fontSize="10.5" fontWeight="800" textAnchor="middle">
                            THANG
                          </text>
                        </g>
                      )}

                      {isStairs && (
                        <g transform={`translate(${x + width / 2}, ${y + height / 2})`} pointerEvents="none">
                          <path
                            d="M -16 14 L -8 14 L -8 5 L 0 5 L 0 -4 L 8 -4 L 8 -13 L 16 -13"
                            fill="none"
                            stroke="#FFFFFF"
                            strokeWidth="3.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <text x="0" y="28" fill="#FFFFFF" fontSize="10" fontWeight="800" textAnchor="middle">
                            {room.code}
                          </text>
                        </g>
                      )}

                      {isWc && (
                        <g transform={`translate(${x + width / 2}, ${y + height / 2})`} pointerEvents="none">
                          <text x="0" y="2" fill={UTH_2D_TOKENS.textDark} fontSize="16" fontWeight="800" textAnchor="middle">
                            WC
                          </text>
                          <text x="0" y="18" fill="#4A4540" fontSize="10" fontWeight="700" textAnchor="middle">
                            Nam / Nữ
                          </text>
                        </g>
                      )}

                      {!isStairs && !isWc && !isElevator && (
                        <text
                          x={x + width / 2}
                          y={y + height / 2 + 6}
                          fill={UTH_2D_TOKENS.textDark}
                          fontSize={isTopCanteen ? '22' : '21'}
                          fontWeight="800"
                          textAnchor="middle"
                          pointerEvents="none"
                        >
                          {isTopCanteen ? 'KHU CĂN TIN TÒA F' : room.code}
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* Deep Teal 2D Route Overlay + Live Avatar Tracking */}
                {selectedRoom.floor === currentFloor && (
                  <g pointerEvents="none">
                    <path
                      d={computedRoute.pathD}
                      fill="none"
                      stroke={UTH_2D_TOKENS.routeTeal}
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity="0.3"
                    />

                    {computedRoute.arrowMarkers.map((arr, idx) => (
                      <g
                        key={`arr-f-${idx}`}
                        transform={`translate(${arr.x}, ${arr.y}) rotate(${arr.angleDeg})`}
                      >
                        <polygon points="7,0 -4,-5 -4,5" fill={UTH_2D_TOKENS.routeTeal} />
                      </g>
                    ))}

                    <IndoorLiveTrackingLayer
                      visible
                      completedPathD={indoorLive.completedPathD}
                      remainingPathD={indoorLive.remainingPathD}
                      userPoint={indoorLive.userPoint}
                      headingDeg={indoorLive.displaySvgHeadingDeg}
                      isWalkingWrongWay={indoorLive.isWalkingWrongWay}
                      scale={0.95}
                    />

                    <g
                      transform={`translate(${selectedRoom.coords.x + selectedRoom.coords.width / 2}, ${
                        selectedRoom.coords.y + Math.min(44, selectedRoom.coords.height / 2)
                      })`}
                      filter="url(#pinShadowF)"
                    >
                      <path
                        d="M 0,2 C -12,-14 -18,-25 -18,-34 C -18,-44 -10,-52 0,-52 C 10,-52 18,-44 18,-34 C 18,-25 12,-14 0,2 Z"
                        fill="#D9381E"
                        stroke="#FFFFFF"
                        strokeWidth="2.5"
                      />
                      <circle cx="0" cy="-34" r="6.5" fill="#FFFFFF" />
                    </g>
                  </g>
                )}
              </svg>
            </div>
          ) : (
            <div className="w-full h-full max-w-[940px] flex items-center justify-center">
              <div className="bg-white rounded-3xl p-2.5 shadow-xl border border-[#E5DDD3] max-h-full overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={currentOriginalImage}
                  alt={`Bản vẽ gốc Tòa F - ${FLOOR_F_INFO[currentFloor].label}`}
                  className="max-h-[58dvh] w-auto object-contain rounded-2xl"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* UNIFIED NON-OVERLAPPING 2D CHROME */}
      <Indoor2DChrome
        buildingLabel="Tòa F"
        roomCode={selectedRoom.code}
        roomName={selectedRoom.name}
        shortBadge={selectedRoom.shortBadge}
        floorLabel={FLOOR_F_INFO[currentFloor].label}
        floorShortLabel={FLOOR_F_INFO[selectedRoom.floor].shortLabel}
        nearestAccess={selectedRoom.nearestAccess}
        description={selectedRoom.description}
        floors={FLOOR_F_ORDER.map((fk) => ({
          key: fk,
          label: FLOOR_F_INFO[fk].label,
          shortLabel: FLOOR_F_INFO[fk].shortLabel,
        }))}
        activeFloorKey={currentFloor}
        onSelectFloor={handleSelectFloor}
        gates={isGround ? BUILDING_F_GATES : BUILDING_F_STAIRS}
        activeGateId={isGround ? activeGateId : activeStairId}
        gateSectionTitle={
          isGround ? 'Chọn cổng bạn đi vào' : 'Điểm xuất phát (Cầu thang / Thang máy)'
        }
        onSelectGate={(id) => {
          if (isGround) {
            setActiveGateId(id);
          } else {
            setActiveStairId(id);
          }
          resetProgress(0.08);
        }}
        viewMode={viewMode}
        onToggleViewMode={() => setViewMode((v) => (v === 'vector' ? 'image' : 'vector'))}
        originalImageLabel="Bản vẽ gốc Tòa F"
        isFloorMenuOpen={isFloorMenuOpen}
        setIsFloorMenuOpen={setIsFloorMenuOpen}
        isSearchOpen={isSearchOpen}
        setIsSearchOpen={setIsSearchOpen}
        isBottomExpanded={isBottomExpanded}
        setIsBottomExpanded={setIsBottomExpanded}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        searchPlaceholder="Tìm phòng Tòa F (F.001, Căn tin, WC, F.101..F.603...)"
        searchResults={searchResults}
        selectedRoomId={selectedRoomId}
        onSelectRoomId={handleSelectRoomById}
        quickFloorRooms={quickFloorRooms}
        distanceMeters={computedRoute.distanceMeters}
        etaMinutes={computedRoute.etaMinutes}
        instructions={computedRoute.instructions}
        isSimulating={isPlaying}
        onToggleSimulation={() => {
          if (selectedRoom.floor !== currentFloor) {
            setCurrentFloor(selectedRoom.floor);
            handleRecenter();
          }
          toggleSimulation();
        }}
        isLivePdrActive={indoorLive.isLivePdrActive}
        stepCount={indoorLive.stepCount}
        isWalkingWrongWay={indoorLive.isWalkingWrongWay}
        hasArrived={indoorLive.hasArrived}
        lastAnchoredLabel={indoorLive.lastAnchoredLabel}
        onToggleLivePdr={() => {
          if (isPlaying) toggleSimulation();
          if (selectedRoom.floor !== currentFloor && !indoorLive.isLivePdrActive) {
            setCurrentFloor(selectedRoom.floor);
            handleRecenter();
          }
          void indoorLive.toggleLivePdr();
        }}
        onTriggerManualStep={indoorLive.triggerManualStep}
        onReAnchorRoom={(rId) => {
          const r = TOA_F_ROOMS[rId];
          if (!r) return;
          indoorLive.reAnchorToPoint(
            { x: r.coords.x + r.coords.width / 2, y: r.coords.y + r.coords.height / 2 },
            r.code
          );
        }}
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        onRecenter={handleRecenter}
        onClose={onClose}
        extraHeaderPill={
          selectedRoom.floor !== currentFloor ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setCurrentFloor(selectedRoom.floor);
                handleRecenter();
              }}
              className="h-8 bg-amber-50/95 hover:bg-amber-100 backdrop-blur-md text-amber-900 border border-amber-300/80 rounded-full px-2.5 text-[11px] font-bold shadow-sm flex items-center gap-1 active:scale-95 transition cursor-pointer"
              title="Quay lại tầng chứa phòng đích đang chọn"
            >
              <span>Về đích {selectedRoom.code} ({selectedRoom.floorLabel})</span>
            </button>
          ) : null
        }
      />
    </div>
  );
}
