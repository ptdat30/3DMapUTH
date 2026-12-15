'use client';

import React, { useState, useMemo, useCallback } from 'react';
import {
  BuildingDFloor,
  RoomDInfo,
  TOA_D_ROOMS,
  FLOOR_D_INFO,
  FLOOR_D_ORDER,
  FLOOR_D_IMAGE_MAP,
  getRoomDByCode,
  searchRoomsD,
} from '@/data/buildingD2dData';
import {
  BUILDING_D_GATES,
  BUILDING_D_STAIRS,
  getNearestStairIdBuildingD,
  UTH_2D_TOKENS,
  computeRouteBuildingD,
} from '@/lib/navigation2d/indoor2dRouting';
import { useMapPinchZoom } from '@/hooks/useMapPinchZoom';
import { useIndoorLiveNavigation } from '@/hooks/useIndoorLiveNavigation';
import { useIndoorWalkSimulator } from '@/hooks/useIndoorWalkSimulator';
import { IndoorLiveTrackingLayer } from '@/components/navigation2d/IndoorLiveTrackingLayer';
import { Indoor2DChrome } from '@/components/navigation2d/Indoor2DChrome';

export interface BuildingD2DNavigatorProps {
  onClose?: () => void;
  initialRoomCode?: string;
}

type ViewMode = 'vector' | 'image';

// ============================================================================
// Building D (7 Floors: Ground -> Floor 6)
// Warm Minimalist 2D Wayfinding + 2 Entrance Gates + Live 2D Routing & PDR.
// ============================================================================

export function BuildingD2DNavigator({
  onClose,
  initialRoomCode = 'D.101',
}: BuildingD2DNavigatorProps) {
  const initialRoom = useMemo<RoomDInfo>(() => {
    return getRoomDByCode(initialRoomCode) ?? TOA_D_ROOMS['d_101'];
  }, [initialRoomCode]);

  const [selectedRoomId, setSelectedRoomId] = useState<string>(initialRoom.id);
  const [currentFloor, setCurrentFloor] = useState<BuildingDFloor>(initialRoom.floor);
  const [activeGateId, setActiveGateId] = useState<string>(BUILDING_D_GATES[1].id);
  const [activeStairId, setActiveStairId] = useState<string>(() =>
    getNearestStairIdBuildingD(initialRoom)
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

  const selectedRoom: RoomDInfo = useMemo(() => {
    return TOA_D_ROOMS[selectedRoomId] ?? initialRoom;
  }, [selectedRoomId, initialRoom]);

  const isGround = currentFloor === 'ground';
  const isSelectedRoomGround = selectedRoom.floor === 'ground';

  const activeGate = useMemo(() => {
    return BUILDING_D_GATES.find((g) => g.id === activeGateId) ?? BUILDING_D_GATES[0];
  }, [activeGateId]);

  const activeStair = useMemo(() => {
    return BUILDING_D_STAIRS.find((s) => s.id === activeStairId) ?? BUILDING_D_STAIRS[0];
  }, [activeStairId]);

  const activeStartOption = isSelectedRoomGround ? activeGate : activeStair;

  const computedRoute = useMemo(() => {
    return computeRouteBuildingD(activeStartOption, selectedRoom);
  }, [activeStartOption, selectedRoom]);

  const indoorLive = useIndoorLiveNavigation({
    buildingCode: 'toa_d',
    waypoints: computedRoute.waypoints,
    totalRouteMeters: computedRoute.distanceMeters,
    targetRoomLabel: selectedRoom.code,
    progress: simProgress,
    onProgressChange: setSimProgress,
  });

  const currentFloorRooms = useMemo(() => {
    return Object.values(TOA_D_ROOMS).filter((r) => r.floor === currentFloor);
  }, [currentFloor]);

  const searchResults = useMemo(() => {
    const trimmed = searchQuery.trim();
    const list = trimmed
      ? searchRoomsD(trimmed).slice(0, 18)
      : currentFloorRooms.filter((r) => r.category !== 'void');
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
        .filter((r) => r.category !== 'stairs' && r.category !== 'void')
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
      const room = TOA_D_ROOMS[roomId];
      if (!room || room.category === 'void') return;
      setSelectedRoomId(room.id);
      setCurrentFloor(room.floor);
      if (room.floor !== 'ground') {
        setActiveStairId(getNearestStairIdBuildingD(room));
      }
      setIsFloorMenuOpen(false);
      resetProgress(0.08);
      handleRecenter();
    },
    [handleRecenter, resetProgress]
  );

  const handleSelectFloor = useCallback(
    (floorKey: string) => {
      const typedFloor = floorKey as BuildingDFloor;
      if (typedFloor === currentFloor) return;
      setCurrentFloor(typedFloor);
      if (typedFloor !== selectedRoom.floor && isPlaying) {
        toggleSimulation();
      }
      handleRecenter();
    },
    [currentFloor, selectedRoom.floor, isPlaying, toggleSimulation, handleRecenter]
  );

  const currentOriginalImage = FLOOR_D_IMAGE_MAP[currentFloor];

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
            <pattern id="draftGridD" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#EAE3D8" strokeWidth="0.9" />
            </pattern>
          </defs>
          <rect width="600" height="1000" fill="#FAF7F2" />
          <rect width="600" height="1000" fill="url(#draftGridD)" />
        </svg>

        <div
          className="w-full h-full flex items-center justify-center pl-3 pr-12 sm:px-14 pt-[108px] pb-[118px]"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transition: isDragging ? 'none' : 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {viewMode === 'vector' ? (
            <div className="w-full h-full max-w-[660px] flex items-center justify-center">
              <svg
                viewBox={currentFloor === 'ground' ? '0 -56 800 832' : '0 0 800 720'}
                className="w-full h-full max-w-full max-h-full overflow-visible"
                style={{
                  filter: 'drop-shadow(0 12px 22px rgba(74, 69, 64, 0.16))',
                }}
              >
                <defs>
                  <pattern id="stairStripesD" width="8" height="8" patternUnits="userSpaceOnUse">
                    <rect width="8" height="8" fill={UTH_2D_TOKENS.stairBg} />
                    <line x1="0" y1="0" x2="0" y2="8" stroke={UTH_2D_TOKENS.stairStripe} strokeWidth="3" />
                  </pattern>
                  <filter id="pinShadowD" x="-40%" y="-20%" width="180%" height="180%">
                    <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#1A1817" floodOpacity="0.28" />
                  </filter>
                </defs>

                {/* Warm Minimalist Square Footprint & Atrium Corridor */}
                <rect x="16" y="16" width="768" height="688" rx="10" fill={UTH_2D_TOKENS.borderWall} />
                <rect x="22" y="22" width="756" height="676" rx="6" fill={UTH_2D_TOKENS.bgCorridor} />

                {/* Interactive Ground Floor 2 Entrances */}
                {currentFloor === 'ground' && (
                  <g>
                    <rect x="274" y="14" width="252" height="12" fill={UTH_2D_TOKENS.bgCanvas} />
                    <rect x="274" y="694" width="252" height="12" fill={UTH_2D_TOKENS.bgCanvas} />

                    <g
                      transform="translate(400, -48)"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveGateId('d_gate_1');
                        resetProgress(0.08);
                      }}
                      className="cursor-pointer"
                    >
                      <rect
                        x="-66"
                        y="0"
                        width="132"
                        height="30"
                        rx="15"
                        fill={activeGateId === 'd_gate_1' ? UTH_2D_TOKENS.routeTeal : '#FFFFFF'}
                        stroke={UTH_2D_TOKENS.routeTeal}
                        strokeWidth="2"
                      />
                      <text
                        x="0"
                        y="20"
                        fill={activeGateId === 'd_gate_1' ? '#FFFFFF' : UTH_2D_TOKENS.routeTeal}
                        fontSize="13.5"
                        fontWeight="800"
                        textAnchor="middle"
                      >
                        CỔNG VÀO 1
                      </text>
                      <path
                        d="M 0 36 L 0 56 M -8 48 L 0 56 L 8 48"
                        fill="none"
                        stroke={activeGateId === 'd_gate_1' ? UTH_2D_TOKENS.routeTeal : '#7A736B'}
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </g>

                    <g
                      transform="translate(400, 708)"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveGateId('d_gate_2');
                        resetProgress(0.08);
                      }}
                      className="cursor-pointer"
                    >
                      <path
                        d="M 0 22 L 0 2 M -8 10 L 0 2 L 8 10"
                        fill="none"
                        stroke={activeGateId === 'd_gate_2' ? UTH_2D_TOKENS.routeTeal : '#7A736B'}
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <rect
                        x="-66"
                        y="28"
                        width="132"
                        height="30"
                        rx="15"
                        fill={activeGateId === 'd_gate_2' ? UTH_2D_TOKENS.routeTeal : '#FFFFFF'}
                        stroke={UTH_2D_TOKENS.routeTeal}
                        strokeWidth="2"
                      />
                      <text
                        x="0"
                        y="48"
                        fill={activeGateId === 'd_gate_2' ? '#FFFFFF' : UTH_2D_TOKENS.routeTeal}
                        fontSize="13.5"
                        fontWeight="800"
                        textAnchor="middle"
                      >
                        CỔNG VÀO 2
                      </text>
                    </g>

                    <text
                      x="400"
                      y="380"
                      fill="#8E867D"
                      fontSize="22"
                      fontWeight="800"
                      textAnchor="middle"
                      pointerEvents="none"
                    >
                      LỐI ĐI CHÍNH
                    </text>
                  </g>
                )}

                {(currentFloor === 'floor1' ||
                  currentFloor === 'floor5' ||
                  currentFloor === 'floor6') && (
                  <text
                    x="400"
                    y="360"
                    fill="#8E867D"
                    fontSize="18"
                    fontWeight="700"
                    letterSpacing="0.16em"
                    textAnchor="middle"
                    pointerEvents="none"
                  >
                    SẢNH {FLOOR_D_INFO[currentFloor].label.toUpperCase()}
                  </text>
                )}

                {/* Render All Rooms & Facilities */}
                {currentFloorRooms.map((room) => {
                  const isSelected = room.id === selectedRoomId;
                  const { x, y, width, height, lines, labelOffsetY } = room.coords;
                  const isStairs = room.category === 'stairs';
                  const isElevator = room.category === 'elevator';
                  const isVoid = room.category === 'void';
                  const isWc = room.category === 'restroom';
                  const isLibrary = room.category === 'library';
                  const isOffice = room.category === 'office' || room.category === 'facility';

                  const fillColor = isStairs
                    ? 'url(#stairStripesD)'
                    : isVoid
                    ? '#F6E7BE'
                    : isElevator
                    ? '#D1E0E8'
                    : isSelected
                    ? UTH_2D_TOKENS.roomActive
                    : isLibrary || isOffice
                    ? '#DFC99F'
                    : isWc
                    ? UTH_2D_TOKENS.wcBg
                    : UTH_2D_TOKENS.roomPrimary;

                  return (
                    <g
                      key={room.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectRoomById(room.id);
                      }}
                      className={isVoid ? 'cursor-default' : 'cursor-pointer'}
                    >
                      <rect
                        x={x}
                        y={y}
                        width={width}
                        height={height}
                        rx={isStairs ? 6 : 3}
                        fill={fillColor}
                        stroke={isSelected ? UTH_2D_TOKENS.routeTeal : UTH_2D_TOKENS.borderWall}
                        strokeWidth={isSelected ? 4.5 : 3.5}
                        strokeDasharray={isSelected ? '6,3' : undefined}
                        className="transition-colors duration-200"
                      />

                      {isStairs && (
                        <g
                          transform={`translate(${x + width / 2}, ${y + height / 2})`}
                          pointerEvents="none"
                        >
                          <path
                            d="M -22 16 L -11 16 L -11 6 L 0 6 L 0 -4 L 11 -4 L 11 -14 L 22 -14"
                            fill="none"
                            stroke="#FFFFFF"
                            strokeWidth="3.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <text
                            x="0"
                            y="34"
                            fill="#FFFFFF"
                            fontSize="12"
                            fontWeight="800"
                            textAnchor="middle"
                          >
                            {room.code}
                          </text>
                        </g>
                      )}

                      {!isStairs && (
                        <g pointerEvents="none">
                          {(lines && lines.length > 0 ? lines : [room.code]).map((line, idx, arr) => {
                            const lineHeight = 26;
                            const startY =
                              y + height / 2 - ((arr.length - 1) * lineHeight) / 2 + 6 + (labelOffsetY ?? 0);
                            return (
                              <text
                                key={`lbl-${room.id}-${idx}`}
                                x={x + width / 2}
                                y={startY + idx * lineHeight}
                                fill={UTH_2D_TOKENS.textDark}
                                fontSize={idx === 0 ? '20' : '17'}
                                fontWeight={idx === 0 ? '800' : '700'}
                                textAnchor="middle"
                              >
                                {line}
                              </text>
                            );
                          })}
                        </g>
                      )}
                    </g>
                  );
                })}

                {/* Deep Teal 2D Route Overlay + Live Tracking */}
                {selectedRoom.floor === currentFloor && selectedRoom.category !== 'void' && (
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
                        key={`arr-d-${idx}`}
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
                      transform={`translate(${
                        selectedRoom.coords.x + selectedRoom.coords.width / 2
                      }, ${selectedRoom.coords.y + Math.min(46, selectedRoom.coords.height / 2)})`}
                      filter="url(#pinShadowD)"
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
            <div className="w-full h-full max-w-[660px] flex items-center justify-center">
              <div className="bg-white rounded-3xl p-2.5 shadow-xl border border-[#E5DDD3] max-h-full overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={currentOriginalImage}
                  alt={`Bản vẽ gốc Tòa D - ${FLOOR_D_INFO[currentFloor].label}`}
                  className="max-h-[58dvh] w-auto object-contain rounded-2xl"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* UNIFIED NON-OVERLAPPING 2D CHROME */}
      <Indoor2DChrome
        buildingLabel="Tòa D"
        roomCode={selectedRoom.code}
        roomName={selectedRoom.name}
        shortBadge={selectedRoom.shortBadge}
        floorLabel={FLOOR_D_INFO[currentFloor].label}
        floorShortLabel={FLOOR_D_INFO[selectedRoom.floor].shortLabel}
        nearestAccess={selectedRoom.nearestAccess}
        description={selectedRoom.description}
        floors={FLOOR_D_ORDER.map((fk) => ({
          key: fk,
          label: FLOOR_D_INFO[fk].label,
          shortLabel: FLOOR_D_INFO[fk].shortLabel,
        }))}
        activeFloorKey={currentFloor}
        onSelectFloor={handleSelectFloor}
        gates={isGround ? BUILDING_D_GATES : BUILDING_D_STAIRS}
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
        originalImageLabel="Bản vẽ gốc Tòa D"
        isFloorMenuOpen={isFloorMenuOpen}
        setIsFloorMenuOpen={setIsFloorMenuOpen}
        isSearchOpen={isSearchOpen}
        setIsSearchOpen={setIsSearchOpen}
        isBottomExpanded={isBottomExpanded}
        setIsBottomExpanded={setIsBottomExpanded}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        searchPlaceholder="Tìm phòng Tòa D (D.101, D.201, Thư viện, WC Nam, D.604...)"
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
          const r = TOA_D_ROOMS[rId];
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
