'use client';

import React, { useState, useMemo, useCallback } from 'react';
import {
  BuildingEFloor,
  RoomEInfo,
  TOA_E_ROOMS,
  FLOOR_E_INFO,
  FLOOR_E_ORDER,
  FLOOR_E_IMAGE_MAP,
  getRoomEByCode,
  searchRoomsE,
} from '@/data/buildingE2dData';
import {
  BUILDING_E_GATES,
  BUILDING_E_STAIRS,
  getNearestStairIdBuildingE,
  UTH_2D_TOKENS,
  computeRouteBuildingE,
} from '@/lib/navigation2d/indoor2dRouting';
import { useMapPinchZoom } from '@/hooks/useMapPinchZoom';
import { useIndoorLiveNavigation } from '@/hooks/useIndoorLiveNavigation';
import { useIndoorWalkSimulator } from '@/hooks/useIndoorWalkSimulator';
import { IndoorLiveTrackingLayer } from '@/components/navigation2d/IndoorLiveTrackingLayer';
import { Indoor2DChrome } from '@/components/navigation2d/Indoor2DChrome';

export interface BuildingE2DNavigatorProps {
  onClose?: () => void;
  initialRoomCode?: string;
}

type ViewMode = 'vector' | 'image';

// ============================================================================
// Building E (4 Floors: Ground -> Floor 3)
// Warm Minimalist 2D Wayfinding + 2 Entrance Gates + Live 2D Routing & PDR.
// ============================================================================

export function BuildingE2DNavigator({
  onClose,
  initialRoomCode = 'E.101',
}: BuildingE2DNavigatorProps) {
  const initialRoom = useMemo<RoomEInfo>(() => {
    return getRoomEByCode(initialRoomCode) ?? TOA_E_ROOMS['e_101'];
  }, [initialRoomCode]);

  const [selectedRoomId, setSelectedRoomId] = useState<string>(initialRoom.id);
  const [currentFloor, setCurrentFloor] = useState<BuildingEFloor>(initialRoom.floor);
  const [activeGateId, setActiveGateId] = useState<string>(BUILDING_E_GATES[0].id);
  const [activeStairId, setActiveStairId] = useState<string>(() =>
    getNearestStairIdBuildingE(initialRoom)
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

  const selectedRoom: RoomEInfo = useMemo(() => {
    return TOA_E_ROOMS[selectedRoomId] ?? initialRoom;
  }, [selectedRoomId, initialRoom]);

  const isGround = currentFloor === 'ground';
  const isSelectedRoomGround = selectedRoom.floor === 'ground';

  const activeGate = useMemo(() => {
    return BUILDING_E_GATES.find((g) => g.id === activeGateId) ?? BUILDING_E_GATES[0];
  }, [activeGateId]);

  const activeStair = useMemo(() => {
    return BUILDING_E_STAIRS.find((s) => s.id === activeStairId) ?? BUILDING_E_STAIRS[0];
  }, [activeStairId]);

  const activeStartOption = isSelectedRoomGround ? activeGate : activeStair;

  const computedRoute = useMemo(() => {
    return computeRouteBuildingE(activeStartOption, selectedRoom);
  }, [activeStartOption, selectedRoom]);

  const indoorLive = useIndoorLiveNavigation({
    buildingCode: 'toa_e',
    waypoints: computedRoute.waypoints,
    totalRouteMeters: computedRoute.distanceMeters,
    targetRoomLabel: selectedRoom.code,
    progress: simProgress,
    onProgressChange: setSimProgress,
  });

  const currentFloorRooms = useMemo(() => {
    return Object.values(TOA_E_ROOMS).filter((r) => r.floor === currentFloor);
  }, [currentFloor]);

  const searchResults = useMemo(() => {
    const trimmed = searchQuery.trim();
    const list = trimmed
      ? searchRoomsE(trimmed).slice(0, 18)
      : currentFloorRooms.filter((r) => r.category !== 'utility');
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
        .filter((r) => r.category !== 'stairs' && r.category !== 'utility')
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
      const room = TOA_E_ROOMS[roomId];
      if (!room || room.category === 'utility') return;
      setSelectedRoomId(room.id);
      setCurrentFloor(room.floor);
      if (room.floor !== 'ground') {
        setActiveStairId(getNearestStairIdBuildingE(room));
      }
      setIsFloorMenuOpen(false);
      resetProgress(0.08);
      handleRecenter();
    },
    [handleRecenter, resetProgress]
  );

  const handleSelectFloor = useCallback(
    (floorKey: string) => {
      const typedFloor = floorKey as BuildingEFloor;
      if (typedFloor === currentFloor) return;
      setCurrentFloor(typedFloor);
      if (typedFloor !== selectedRoom.floor && isPlaying) {
        toggleSimulation();
      }
      handleRecenter();
    },
    [currentFloor, selectedRoom.floor, isPlaying, toggleSimulation, handleRecenter]
  );

  const currentOriginalImage = FLOOR_E_IMAGE_MAP[currentFloor];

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
            <pattern id="draftGridE" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#EAE3D8" strokeWidth="0.9" />
            </pattern>
          </defs>
          <rect width="600" height="1000" fill="#FAF7F2" />
          <rect width="600" height="1000" fill="url(#draftGridE)" />
        </svg>

        <div
          className="w-full h-full flex items-center justify-center pl-3 pr-12 sm:px-14 pt-[108px] pb-[118px]"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transition: isDragging ? 'none' : 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {viewMode === 'vector' ? (
            <div className="w-full h-full max-w-[960px] flex items-center justify-center">
              <svg
                viewBox={currentFloor === 'ground' ? '0 0 1120 360' : '0 0 1120 320'}
                className="w-full h-full max-w-full max-h-full overflow-visible"
                style={{
                  filter: 'drop-shadow(0 12px 22px rgba(74, 69, 64, 0.16))',
                }}
              >
                <defs>
                  <pattern
                    id="toaEUtilityHatch"
                    width="18"
                    height="18"
                    patternTransform="rotate(45 0 0)"
                    patternUnits="userSpaceOnUse"
                  >
                    <rect width="18" height="18" fill="#DED6CB" />
                    <line x1="0" y1="0" x2="0" y2="18" stroke="#605B55" strokeWidth="3.5" />
                  </pattern>
                  <pattern id="stairStripesE" width="8" height="8" patternUnits="userSpaceOnUse">
                    <rect width="8" height="8" fill={UTH_2D_TOKENS.stairBg} />
                    <line x1="0" y1="0" x2="0" y2="8" stroke={UTH_2D_TOKENS.stairStripe} strokeWidth="3" />
                  </pattern>
                  <filter id="pinShadowE" x="-40%" y="-20%" width="180%" height="180%">
                    <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#1A1817" floodOpacity="0.28" />
                  </filter>
                </defs>

                {/* Warm Minimalist Shell & Corridor */}
                <rect x="16" y="16" width="1088" height="286" rx="8" fill={UTH_2D_TOKENS.borderWall} />
                <rect x="22" y="22" width="1076" height="274" rx="4" fill={UTH_2D_TOKENS.bgCorridor} />

                {/* Interactive Ground Floor 2 Entrances */}
                {currentFloor === 'ground' && (
                  <g>
                    <rect x="92" y="294" width="74" height="10" fill={UTH_2D_TOKENS.bgCanvas} />
                    <rect x="906" y="294" width="74" height="10" fill={UTH_2D_TOKENS.bgCanvas} />

                    <g
                      transform="translate(129, 302)"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveGateId('e_gate_1');
                        resetProgress(0.08);
                      }}
                      className="cursor-pointer"
                    >
                      <path
                        d="M 0 18 L 0 0 M -7 7 L 0 0 L 7 7"
                        fill="none"
                        stroke={activeGateId === 'e_gate_1' ? UTH_2D_TOKENS.routeTeal : '#7A736B'}
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <rect
                        x="-54"
                        y="22"
                        width="108"
                        height="26"
                        rx="13"
                        fill={activeGateId === 'e_gate_1' ? UTH_2D_TOKENS.routeTeal : '#FFFFFF'}
                        stroke={UTH_2D_TOKENS.routeTeal}
                        strokeWidth="2"
                      />
                      <text
                        x="0"
                        y="39"
                        fill={activeGateId === 'e_gate_1' ? '#FFFFFF' : UTH_2D_TOKENS.routeTeal}
                        fontSize="12"
                        fontWeight="800"
                        textAnchor="middle"
                      >
                        CỔNG 1
                      </text>
                    </g>

                    <g
                      transform="translate(943, 302)"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveGateId('e_gate_2');
                        resetProgress(0.08);
                      }}
                      className="cursor-pointer"
                    >
                      <path
                        d="M 0 18 L 0 0 M -7 7 L 0 0 L 7 7"
                        fill="none"
                        stroke={activeGateId === 'e_gate_2' ? UTH_2D_TOKENS.routeTeal : '#7A736B'}
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <rect
                        x="-54"
                        y="22"
                        width="108"
                        height="26"
                        rx="13"
                        fill={activeGateId === 'e_gate_2' ? UTH_2D_TOKENS.routeTeal : '#FFFFFF'}
                        stroke={UTH_2D_TOKENS.routeTeal}
                        strokeWidth="2"
                      />
                      <text
                        x="0"
                        y="39"
                        fill={activeGateId === 'e_gate_2' ? '#FFFFFF' : UTH_2D_TOKENS.routeTeal}
                        fontSize="12"
                        fontWeight="800"
                        textAnchor="middle"
                      >
                        CỔNG 2
                      </text>
                    </g>
                  </g>
                )}

                {currentFloor !== 'ground' && (
                  <text
                    x="510"
                    y="273"
                    fill="#8E867D"
                    fontSize="13.5"
                    fontWeight="700"
                    letterSpacing="0.22em"
                    textAnchor="middle"
                    pointerEvents="none"
                  >
                    HÀNH LANG TÒA E • {FLOOR_E_INFO[currentFloor].label.toUpperCase()}
                  </text>
                )}

                {currentFloorRooms.map((room) => {
                  const isSelected = room.id === selectedRoomId;
                  const { x, y, width, height, doors } = room.coords;
                  const isStairs = room.category === 'stairs';
                  const isWc = room.category === 'restroom';
                  const isUtility = room.category === 'utility';
                  const isOffice = room.category === 'office';

                  const fillColor = isUtility
                    ? 'url(#toaEUtilityHatch)'
                    : isStairs
                    ? 'url(#stairStripesE)'
                    : isSelected
                    ? UTH_2D_TOKENS.roomActive
                    : isWc
                    ? UTH_2D_TOKENS.wcBg
                    : isOffice
                    ? '#DFC99F'
                    : UTH_2D_TOKENS.roomPrimary;

                  return (
                    <g
                      key={room.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectRoomById(room.id);
                      }}
                      className={isUtility ? 'cursor-default' : 'cursor-pointer'}
                    >
                      <rect
                        x={x}
                        y={y}
                        width={width}
                        height={height}
                        rx={isStairs ? 6 : 2}
                        fill={fillColor}
                        stroke={isSelected ? UTH_2D_TOKENS.routeTeal : UTH_2D_TOKENS.borderWall}
                        strokeWidth={isSelected ? 4 : 3}
                        strokeDasharray={isSelected ? '6,3' : undefined}
                        className="transition-colors duration-200"
                      />

                      {doors?.map((door, idx) =>
                        door.side === 'bottom' ? (
                          <line
                            key={`door-e-${room.id}-${idx}`}
                            x1={door.x - 18}
                            y1={door.y}
                            x2={door.x + 18}
                            y2={door.y}
                            stroke={UTH_2D_TOKENS.bgCorridor}
                            strokeWidth="6"
                          />
                        ) : (
                          <line
                            key={`door-e-${room.id}-${idx}`}
                            x1={door.x}
                            y1={door.y - 20}
                            x2={door.x}
                            y2={door.y + 20}
                            stroke={UTH_2D_TOKENS.bgCorridor}
                            strokeWidth="6"
                          />
                        )
                      )}

                      {isStairs && (
                        <g transform={`translate(${x + width / 2}, ${y + height / 2})`} pointerEvents="none">
                          <path
                            d="M -16 12 L -8 12 L -8 4 L 0 4 L 0 -4 L 8 -4 L 8 -12 L 16 -12"
                            fill="none"
                            stroke="#FFFFFF"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <text x="0" y="26" fill="#FFFFFF" fontSize="9.5" fontWeight="800" textAnchor="middle">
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

                      {!isStairs && !isWc && !isUtility && (
                        <g pointerEvents="none">
                          <text
                            x={x + width / 2}
                            y={y + height / 2 - (isOffice ? 14 : -4)}
                            fill={UTH_2D_TOKENS.textDark}
                            fontSize={width < 150 ? '15' : '20'}
                            fontWeight="800"
                            textAnchor="middle"
                          >
                            {room.code}
                          </text>
                          {isOffice && (
                            <>
                              <text
                                x={x + width / 2}
                                y={y + height / 2 + 8}
                                fill="#4A4540"
                                fontSize="11"
                                fontWeight="700"
                                textAnchor="middle"
                              >
                                {room.code === 'E.002' ? 'Trung Tâm' : 'TT NN, CNTT'}
                              </text>
                              <text
                                x={x + width / 2}
                                y={y + height / 2 + 24}
                                fill="#4A4540"
                                fontSize="11"
                                fontWeight="700"
                                textAnchor="middle"
                              >
                                {room.code === 'E.002' ? 'Tư Vấn TS' : '& Đào tạo NV'}
                              </text>
                            </>
                          )}
                        </g>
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
                        key={`arr-e-${idx}`}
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
                        selectedRoom.coords.y + Math.min(46, selectedRoom.coords.height / 2)
                      })`}
                      filter="url(#pinShadowE)"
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
            <div className="w-full h-full max-w-[960px] flex items-center justify-center">
              <div className="bg-white rounded-3xl p-2.5 shadow-xl border border-[#E5DDD3] max-h-full overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={currentOriginalImage}
                  alt={`Bản vẽ gốc Tòa E - ${FLOOR_E_INFO[currentFloor].label}`}
                  className="max-h-[58dvh] w-auto object-contain rounded-2xl"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* UNIFIED NON-OVERLAPPING 2D CHROME */}
      <Indoor2DChrome
        buildingLabel="Tòa E"
        roomCode={selectedRoom.code}
        roomName={selectedRoom.name}
        shortBadge={selectedRoom.shortBadge}
        floorLabel={FLOOR_E_INFO[currentFloor].label}
        floorShortLabel={FLOOR_E_INFO[selectedRoom.floor].shortLabel}
        nearestAccess={selectedRoom.nearestAccess}
        description={selectedRoom.description}
        floors={FLOOR_E_ORDER.map((fk) => ({
          key: fk,
          label: FLOOR_E_INFO[fk].label,
          shortLabel: FLOOR_E_INFO[fk].shortLabel,
        }))}
        activeFloorKey={currentFloor}
        onSelectFloor={handleSelectFloor}
        gates={isGround ? BUILDING_E_GATES : BUILDING_E_STAIRS}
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
        originalImageLabel="Bản vẽ gốc Tòa E"
        isFloorMenuOpen={isFloorMenuOpen}
        setIsFloorMenuOpen={setIsFloorMenuOpen}
        isSearchOpen={isSearchOpen}
        setIsSearchOpen={setIsSearchOpen}
        isBottomExpanded={isBottomExpanded}
        setIsBottomExpanded={setIsBottomExpanded}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        searchPlaceholder="Tìm phòng Tòa E (E.001, Gym, E.002, WC, E.105, E.302...)"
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
          const r = TOA_E_ROOMS[rId];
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
