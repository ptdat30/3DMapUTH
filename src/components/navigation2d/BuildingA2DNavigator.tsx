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
import {
  BUILDING_A_GATES,
  BUILDING_A_STAIRS,
  getNearestStairIdBuildingA,
  UTH_2D_TOKENS,
  computeRouteBuildingA,
} from '@/lib/navigation2d/indoor2dRouting';
import { useMapPinchZoom } from '@/hooks/useMapPinchZoom';
import { useIndoorLiveNavigation } from '@/hooks/useIndoorLiveNavigation';
import { useIndoorWalkSimulator } from '@/hooks/useIndoorWalkSimulator';
import { IndoorLiveTrackingLayer } from '@/components/navigation2d/IndoorLiveTrackingLayer';
import { Indoor2DChrome } from '@/components/navigation2d/Indoor2DChrome';

export interface BuildingA2DNavigatorProps {
  onClose?: () => void;
  initialRoomCode?: string;
  initialRoomName?: string;
}

type ViewMode = 'vector' | 'image';

// ============================================================================
// Building A (2 Floors: Ground & Floor 1) Warm Minimalist 2D Wayfinding
// Upgraded to UTH 2D Design System (Chuẩn Tòa K) + 4 Gates + Live 2D Routing.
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
  const [activeGateId, setActiveGateId] = useState<string>(BUILDING_A_GATES[0].id);
  const [activeStairId, setActiveStairId] = useState<string>(() =>
    getNearestStairIdBuildingA(initialRoom)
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

  const selectedRoom: RoomAInfo = useMemo(() => {
    return TOA_A_ROOMS[selectedRoomId] ?? initialRoom;
  }, [selectedRoomId, initialRoom]);

  const isGround = currentFloor === 'ground';
  const isSelectedRoomGround = selectedRoom.floor === 'ground';

  const activeGate = useMemo(() => {
    return BUILDING_A_GATES.find((g) => g.id === activeGateId) ?? BUILDING_A_GATES[0];
  }, [activeGateId]);

  const activeStair = useMemo(() => {
    return BUILDING_A_STAIRS.find((s) => s.id === activeStairId) ?? BUILDING_A_STAIRS[0];
  }, [activeStairId]);

  const activeStartOption = isSelectedRoomGround ? activeGate : activeStair;

  const computedRoute = useMemo(() => {
    return computeRouteBuildingA(activeStartOption, selectedRoom);
  }, [activeStartOption, selectedRoom]);

  const indoorLive = useIndoorLiveNavigation({
    buildingCode: 'toa_a',
    waypoints: computedRoute.waypoints,
    totalRouteMeters: computedRoute.distanceMeters,
    targetRoomLabel: selectedRoom.code,
    progress: simProgress,
    onProgressChange: setSimProgress,
  });

  const currentFloorRooms = useMemo(() => {
    return Object.values(TOA_A_ROOMS).filter((r) => r.floor === currentFloor);
  }, [currentFloor]);

  const searchResults = useMemo(() => {
    const trimmed = searchQuery.trim();
    const list = trimmed ? searchRoomsA(trimmed).slice(0, 18) : currentFloorRooms;
    return list.map((r) => ({
      id: r.id,
      code: r.code,
      name: r.name,
      shortBadge: r.code,
      floorLabel: r.floorLabel,
      hintLabel: r.nearestAccess,
    }));
  }, [searchQuery, currentFloorRooms]);

  const quickFloorRooms = useMemo(
    () =>
      currentFloorRooms
        .filter((r) => r.category !== 'stairs')
        .map((r) => ({
          id: r.id,
          code: r.code,
          name: r.name,
          shortBadge: r.code,
          floorLabel: r.floorLabel,
          hintLabel: r.nearestAccess,
        })),
    [currentFloorRooms]
  );

  const handleSelectRoomById = useCallback(
    (roomId: string) => {
      const room = TOA_A_ROOMS[roomId];
      if (!room) return;
      setSelectedRoomId(room.id);
      setCurrentFloor(room.floor);
      if (room.floor !== 'ground') {
        setActiveStairId(getNearestStairIdBuildingA(room));
      }
      setIsFloorMenuOpen(false);
      resetProgress(0.08);
      handleRecenter();
    },
    [handleRecenter, resetProgress]
  );

  const handleSelectFloor = useCallback(
    (floorKey: string) => {
      const typedFloor = floorKey as BuildingAFloor;
      if (typedFloor === currentFloor) return;
      setCurrentFloor(typedFloor);
      if (typedFloor !== selectedRoom.floor && isPlaying) {
        toggleSimulation();
      }
      handleRecenter();
    },
    [currentFloor, selectedRoom.floor, isPlaying, toggleSimulation, handleRecenter]
  );

  const currentOriginalImage = FLOOR_A_IMAGE_MAP[currentFloor];

  return (
    <div className="relative w-full h-[100dvh] sm:h-full overflow-hidden bg-[#FAF7F2] select-none font-sans text-[#1A1817]">
      {/* LAYER 0: FULL-BLEED WARM MINIMALIST 2D CANVAS (Unobstructed Middle Viewport) */}
      <div
        className={`absolute inset-0 w-full h-full touch-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        {...bindHandlers}
        onClick={() => {
          if (isFloorMenuOpen) setIsFloorMenuOpen(false);
        }}
      >
        {/* Subtle Warm Drafting Paper Grid */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 600 1000"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <pattern id="draftGridA" width="32" height="32" patternUnits="userSpaceOnUse">
              <path
                d="M 32 0 L 0 0 0 32"
                fill="none"
                stroke="#EAE3D8"
                strokeWidth="0.9"
              />
            </pattern>
          </defs>
          <rect width="600" height="1000" fill="#FAF7F2" />
          <rect width="600" height="1000" fill="url(#draftGridA)" />
        </svg>

        <div
          className="w-full h-full flex items-center justify-center pl-3 pr-12 sm:px-14 pt-[108px] pb-[118px]"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transition: isDragging ? 'none' : 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {viewMode === 'vector' ? (
            <div className="w-full h-full max-w-[1000px] flex items-center justify-center">
              <svg
                viewBox="0 -16 1140 560"
                className="w-full h-full max-w-full max-h-full overflow-visible"
                style={{
                  filter: 'drop-shadow(0 12px 22px rgba(74, 69, 64, 0.16))',
                }}
              >
                <defs>
                  <pattern
                    id="stairStripesA"
                    width="8"
                    height="8"
                    patternUnits="userSpaceOnUse"
                    patternTransform="rotate(0)"
                  >
                    <rect width="8" height="8" fill={UTH_2D_TOKENS.stairBg} />
                    <line
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="8"
                      stroke={UTH_2D_TOKENS.stairStripe}
                      strokeWidth="3"
                    />
                  </pattern>
                  <filter id="pinShadowA" x="-40%" y="-20%" width="180%" height="180%">
                    <feDropShadow
                      dx="0"
                      dy="3"
                      stdDeviation="2.5"
                      floodColor="#1A1817"
                      floodOpacity="0.28"
                    />
                  </filter>
                </defs>

                {/* Warm Minimalist 3-Section Building A Footprint */}
                <rect
                  x="22"
                  y="122"
                  width="358"
                  height="256"
                  rx="6"
                  fill={UTH_2D_TOKENS.bgCorridor}
                  stroke={UTH_2D_TOKENS.borderWall}
                  strokeWidth="4.5"
                />
                <rect
                  x="380"
                  y="44"
                  width="360"
                  height="412"
                  rx="8"
                  fill={UTH_2D_TOKENS.bgCorridor}
                  stroke={UTH_2D_TOKENS.borderWall}
                  strokeWidth="4.5"
                />
                <rect
                  x="740"
                  y="122"
                  width="378"
                  height="256"
                  rx="6"
                  fill={UTH_2D_TOKENS.bgCorridor}
                  stroke={UTH_2D_TOKENS.borderWall}
                  strokeWidth="4.5"
                />

                {/* Seamless corridor bridge openings between wings & central lobby */}
                <rect x="374" y="218" width="12" height="60" fill={UTH_2D_TOKENS.bgCorridor} />
                <rect x="734" y="218" width="12" height="60" fill={UTH_2D_TOKENS.bgCorridor} />
                {!isGround && (
                  <rect x="1004" y="374" width="36" height="8" fill={UTH_2D_TOKENS.bgCanvas} />
                )}

                {/* Ground Floor Interactive 4 Entrances */}
                {isGround && (
                  <g>
                    {[
                      { id: 'a_gate_1', x: 462, y: 22, label: 'CỔNG 1', top: true },
                      { id: 'a_gate_2', x: 658, y: 22, label: 'CỔNG 2', top: true },
                      { id: 'a_gate_3', x: 468, y: 476, label: 'CỔNG 3', top: false },
                      { id: 'a_gate_4', x: 652, y: 476, label: 'CỔNG 4', top: false },
                    ].map((g) => {
                      const isGateActive = activeGateId === g.id;
                      const wallCutY = g.top ? 39 : 451;
                      return (
                        <g
                          key={g.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveGateId(g.id);
                            resetProgress(0.08);
                          }}
                          className="cursor-pointer"
                        >
                          <rect
                            x={g.x - 24}
                            y={wallCutY}
                            width="48"
                            height="10"
                            fill={UTH_2D_TOKENS.bgCanvas}
                          />
                          <g transform={`translate(${g.x}, ${g.y})`}>
                            <path
                              d={
                                g.top
                                  ? 'M 0 -8 L 0 18 M -6 11 L 0 18 L 6 11'
                                  : 'M 0 10 L 0 -16 M -6 -9 L 0 -16 L 6 -9'
                              }
                              fill="none"
                              stroke={isGateActive ? UTH_2D_TOKENS.routeTeal : '#7A736B'}
                              strokeWidth="3.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            <rect
                              x="-42"
                              y={g.top ? -34 : 16}
                              width="84"
                              height="24"
                              rx="12"
                              fill={isGateActive ? UTH_2D_TOKENS.routeTeal : '#FFFFFF'}
                              stroke={UTH_2D_TOKENS.routeTeal}
                              strokeWidth="2"
                            />
                            <text
                              x="0"
                              y={g.top ? -18 : 32}
                              fill={isGateActive ? '#FFFFFF' : UTH_2D_TOKENS.routeTeal}
                              fontSize="11"
                              fontWeight="800"
                              textAnchor="middle"
                            >
                              {g.label}
                            </text>
                          </g>
                        </g>
                      );
                    })}

                    <text
                      x="560"
                      y="286"
                      fill="#8E867D"
                      fontSize="14"
                      fontWeight="800"
                      letterSpacing="2"
                      textAnchor="middle"
                      pointerEvents="none"
                    >
                      SẢNH CHÍNH TÒA A
                    </text>
                  </g>
                )}

                {!isGround && (
                  <text
                    x="560"
                    y="255"
                    fill="#8E867D"
                    fontSize="13"
                    fontWeight="700"
                    letterSpacing="2"
                    textAnchor="middle"
                    pointerEvents="none"
                  >
                    HÀNH LANG TẦNG 1 TÒA A
                  </text>
                )}

                {/* Render All Rooms & Facilities in Warm Minimalist Palette */}
                {currentFloorRooms.map((room) => {
                  const isSelected = room.id === selectedRoomId;
                  const { x, y, width, height } = room.coords;
                  const isStairs = room.category === 'stairs';
                  const isWc = room.category === 'restroom';
                  const isOffice = room.category === 'office';
                  const isHall = room.category === 'hall';

                  const fillColor = isStairs
                    ? 'url(#stairStripesA)'
                    : isSelected
                    ? UTH_2D_TOKENS.roomActive
                    : isWc
                    ? UTH_2D_TOKENS.wcBg
                    : isOffice
                    ? '#DFC99F'
                    : isHall
                    ? '#EFE5D4'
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
                        rx={isStairs ? 6 : 3}
                        fill={fillColor}
                        stroke={isSelected ? UTH_2D_TOKENS.routeTeal : UTH_2D_TOKENS.borderWall}
                        strokeWidth={isSelected ? 4 : 3}
                        strokeDasharray={isSelected ? '6,3' : undefined}
                        className="transition-colors duration-200"
                      />

                      {/* Staircase Zigzag Icon + Label */}
                      {isStairs && (
                        <g
                          transform={`translate(${x + width / 2}, ${y + height / 2})`}
                          pointerEvents="none"
                        >
                          <path
                            d="M -12 10 L -5 10 L -5 3 L 2 3 L 2 -4 L 9 -4 L 9 -11 L 14 -11"
                            fill="none"
                            stroke="#FFFFFF"
                            strokeWidth="2.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <text
                            x="0"
                            y="22"
                            fill="#FFFFFF"
                            fontSize="9.5"
                            fontWeight="800"
                            textAnchor="middle"
                          >
                            {room.code}
                          </text>
                        </g>
                      )}

                      {/* Room / Office / WC Labels */}
                      {!isStairs &&
                        (room.id === 'a_0_truc' ? (
                          <text
                            x={x + width / 2}
                            y={y + height / 2 - 8}
                            fill={UTH_2D_TOKENS.textDark}
                            fontSize="10"
                            fontWeight="800"
                            textAnchor="middle"
                            pointerEvents="none"
                          >
                            <tspan x={x + width / 2} dy="0">Phòng</tspan>
                            <tspan x={x + width / 2} dy="12">thường</tspan>
                            <tspan x={x + width / 2} dy="12">trực</tspan>
                          </text>
                        ) : room.id === 'a_0_dstdc' ? (
                          <text
                            x={x + width / 2}
                            y={y + height / 2 - 4}
                            fill={UTH_2D_TOKENS.textDark}
                            textAnchor="middle"
                            pointerEvents="none"
                          >
                            <tspan x={x + width / 2} dy="0" fontSize="17" fontWeight="800">
                              Phòng mô phỏng ĐSTĐC
                            </tspan>
                            <tspan
                              x={x + width / 2}
                              dy="23"
                              fontSize="14.5"
                              fontWeight="700"
                              fill="#4A4540"
                            >
                              Trung tâm điều hành
                            </tspan>
                          </text>
                        ) : (
                          <text
                            x={x + width / 2}
                            y={y + height / 2 + 5}
                            fill={isWc ? '#1A1817' : UTH_2D_TOKENS.textDark}
                            fontSize={width >= 260 ? '17' : width >= 110 ? '14' : '11'}
                            fontWeight="800"
                            textAnchor="middle"
                            pointerEvents="none"
                          >
                            {room.mapLabel ?? room.shortBadge}
                          </text>
                        ))}
                    </g>
                  );
                })}

                {/* Deep Teal 2D Route Overlay + Directional Arrows + Live Avatar Pin */}
                {selectedRoom.floor === currentFloor && (
                  <g pointerEvents="none">
                    {computedRoute.waypoints.length >= 2 && (
                      <>
                        <path
                          d={computedRoute.pathD}
                          fill="none"
                          stroke={UTH_2D_TOKENS.routeTeal}
                          strokeWidth="4.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          opacity="0.32"
                        />

                        {computedRoute.arrowMarkers.map((arr, idx) => (
                          <g
                            key={`arr-a-${idx}`}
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
                      </>
                    )}

                    {/* Destination Pin */}
                    <g
                      transform={`translate(${selectedRoom.coords.x + selectedRoom.coords.width / 2}, ${
                        selectedRoom.coords.y + Math.min(34, selectedRoom.coords.height * 0.35)
                      })`}
                      filter="url(#pinShadowA)"
                    >
                      <path
                        d="M 0 0 C -11 -14 -16 -22 -16 -30 C -16 -39 -9 -46 0 -46 C 9 -46 16 -39 16 -30 C 16 -22 11 -14 0 0 Z"
                        fill="#D9381E"
                        stroke="#FFFFFF"
                        strokeWidth="2.5"
                      />
                      <circle cx="0" cy="-30" r="5.5" fill="#FFFFFF" />
                    </g>
                  </g>
                )}
              </svg>
            </div>
          ) : (
            <div className="w-full h-full max-w-[960px] flex items-center justify-center">
              <div className="bg-white rounded-3xl p-2.5 shadow-xl border border-[#E5DDD3] max-h-full overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={currentOriginalImage}
                  alt={`Bản vẽ gốc ${FLOOR_A_INFO[currentFloor].label} Tòa A`}
                  className="max-h-[58dvh] w-auto object-contain rounded-2xl"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* UNIFIED NON-OVERLAPPING 2D HEADER, TOOLS & COLLAPSIBLE BOTTOM CARD */}
      <Indoor2DChrome
        buildingLabel="Tòa A"
        roomCode={selectedRoom.code}
        roomName={selectedRoom.name}
        shortBadge={selectedRoom.shortBadge}
        floorLabel={FLOOR_A_INFO[currentFloor].label}
        floorShortLabel={FLOOR_A_INFO[selectedRoom.floor].shortLabel}
        nearestAccess={selectedRoom.nearestAccess}
        description={selectedRoom.description}
        floors={FLOOR_A_ORDER.map((fk) => ({
          key: fk,
          label: FLOOR_A_INFO[fk].label,
          shortLabel: FLOOR_A_INFO[fk].shortLabel,
        }))}
        activeFloorKey={currentFloor}
        onSelectFloor={handleSelectFloor}
        gates={isGround ? BUILDING_A_GATES : BUILDING_A_STAIRS}
        activeGateId={isGround ? activeGateId : activeStairId}
        gateSectionTitle={isGround ? 'Chọn cổng bạn đi vào' : 'Điểm xuất phát (Cầu thang)'}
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
        originalImageLabel="Bản vẽ gốc Tòa A"
        isFloorMenuOpen={isFloorMenuOpen}
        setIsFloorMenuOpen={setIsFloorMenuOpen}
        isSearchOpen={isSearchOpen}
        setIsSearchOpen={setIsSearchOpen}
        isBottomExpanded={isBottomExpanded}
        setIsBottomExpanded={setIsBottomExpanded}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        searchPlaceholder="Tìm phòng Tòa A (A001A, Hội trường, WC Nam, A101...)"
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
          const r = TOA_A_ROOMS[rId];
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
