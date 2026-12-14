'use client';

import React, { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import {
  BuildingFloor,
  BuildingPart,
  BuildingBGateId,
  BUILDING_B_GATES,
  BUILDING_B_GATE_LIST,
  getRecommendedGateForPart,
  RoomBInfo,
  TOA_B_ROOMS,
  FLOOR_INFO,
  PART_IMAGE_MAP,
  MASTER_FLOOR_IMAGE,
  searchRooms,
  getRoomByCode,
} from '@/data/buildingB2dData';
import { useMapPinchZoom } from '@/hooks/useMapPinchZoom';
import { useIndoorLiveNavigation } from '@/hooks/useIndoorLiveNavigation';
import { IndoorLiveTrackingLayer } from '@/components/navigation2d/IndoorLiveTrackingLayer';
import { Indoor2DChrome } from '@/components/navigation2d/Indoor2DChrome';
import type { IndoorGateOption } from '@/lib/navigation2d/indoor2dRouting';
import { Check, Map as MapIcon } from 'lucide-react';

export interface BuildingB2DNavigatorProps {
  onClose?: () => void;
  initialRoomCode?: string;
  initialEntryGate?: BuildingBGateId;
  autoStartLiveMode?: 'pdr' | 'simulator' | null;
}

type ViewMode = 'vector' | 'image';
type ActivePartSelection = BuildingPart | 'master';
type BuildingBStairId = 'CT1' | 'CT2' | 'CT3' | 'CT4';

interface Point {
  x: number;
  y: number;
}

interface BuildingBStairInfo {
  id: BuildingBStairId;
  shortLabel: BuildingBStairId;
  name: string;
  primaryPart: BuildingPart;
  masterPoint: Point;
  onEastSpine: boolean;
}

const BUILDING_B_STAIRS: Record<BuildingBStairId, BuildingBStairInfo> = {
  CT1: {
    id: 'CT1',
    shortLabel: 'CT1',
    name: 'Cầu Thang 1 • Phần 1 (Khối Nam)',
    primaryPart: 'part1',
    masterPoint: { x: 220, y: 234 },
    onEastSpine: false,
  },
  CT2: {
    id: 'CT2',
    shortLabel: 'CT2',
    name: 'Cầu Thang 2 • Phần 2 (Khối Bắc)',
    primaryPart: 'part2',
    masterPoint: { x: 495, y: 234 },
    onEastSpine: false,
  },
  CT3: {
    id: 'CT3',
    shortLabel: 'CT3',
    name: 'Cầu Thang 3 • Đầu Cánh Đông (Phần 3)',
    primaryPart: 'part3',
    masterPoint: { x: 840, y: 200 },
    onEastSpine: true,
  },
  CT4: {
    id: 'CT4',
    shortLabel: 'CT4',
    name: 'Cầu Thang 4 • Cuối Cánh Đông (Phần 3)',
    primaryPart: 'part3',
    masterPoint: { x: 840, y: 555 },
    onEastSpine: true,
  },
};

const BUILDING_B_STAIR_LIST: BuildingBStairInfo[] = [
  BUILDING_B_STAIRS.CT1,
  BUILDING_B_STAIRS.CT2,
  BUILDING_B_STAIRS.CT3,
  BUILDING_B_STAIRS.CT4,
];

function resolveNearestStair(code: string): BuildingBStairId {
  if (code === 'CT1' || code === 'CT2' || code === 'CT3' || code === 'CT4') {
    return code;
  }
  return 'CT1';
}

// ============================================================================
// Step-by-step logic plan:
// 1. Mobile-first full-bleed 100dvh indoor map canvas styled like Apple/Google Maps
//    with soft icy-blue campus grid, subtle 2.5D tilted floorplan (-7deg toggleable),
//    vibrant blue GPS route line, animated heading puck, and red teardrop destination pin.
// 2. Floating top turn-by-turn pill card (distance + target room + close button),
//    tapping opens instant room search across all 4 floors & 3 parts.
// 3. Floating top-left Floor & Part pill selector + right-side floating circular buttons
//    (Compass tilt toggle, GPS recenter, Search).
// 4. Floating bottom sheet card with turn arrow, distance/ETA metrics, full-width
//    "Tiếp tục dẫn đường" primary CTA button, and expandable step-by-step drawer.
// ============================================================================

export function BuildingB2DNavigator({
  onClose,
  initialRoomCode = 'B.003',
  initialEntryGate,
  autoStartLiveMode = null,
}: BuildingB2DNavigatorProps) {
  // Resolve initial destination room (defaults to B.003 to match mobile mockup)
  const initialRoom = useMemo<RoomBInfo>(() => {
    return getRoomByCode(initialRoomCode) ?? TOA_B_ROOMS['b_003'];
  }, [initialRoomCode]);

  const resolvedInitialGate: BuildingBGateId =
    initialEntryGate ?? getRecommendedGateForPart(initialRoom.part);
  const startsInDifferentWing =
    initialRoom.floor === 'ground' &&
    BUILDING_B_GATES[resolvedInitialGate].primaryPart !== initialRoom.part;

  // Core navigation state
  const [selectedRoomId, setSelectedRoomId] = useState<string>(initialRoom.id);
  const [currentFloor, setCurrentFloor] = useState<BuildingFloor>(initialRoom.floor);
  const [entryGate, setEntryGate] = useState<BuildingBGateId>(resolvedInitialGate);
  const [activeStair, setActiveStair] = useState<BuildingBStairId>(
    resolveNearestStair(initialRoom.nearestStairs)
  );
  const [activePart, setActivePart] = useState<ActivePartSelection>(
    startsInDifferentWing ? 'master' : initialRoom.part
  );
  const [viewMode, setViewMode] = useState<ViewMode>('vector');

  // UI overlays & sheet states
  const [isFloorMenuOpen, setIsFloorMenuOpen] = useState<boolean>(false);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [isBottomExpanded, setIsBottomExpanded] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Map camera state (multi-touch pinch-to-zoom, pan, double-tap & wheel)
  const {
    zoom,
    pan,
    isInteracting: isDragging,
    zoomIn,
    zoomOut,
    resetTransform: handleRecenter,
    bindHandlers,
  } = useMapPinchZoom({ minZoom: 0.65, maxZoom: 3.2, initialZoom: 1 });

  // Walking navigation simulation (0 = start puck in corridor, 1 = arrived at door)
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [simProgress, setSimProgress] = useState<number>(0.18);
  const animFrameRef = useRef<number | null>(null);

  const selectedRoom: RoomBInfo = useMemo(() => {
    return TOA_B_ROOMS[selectedRoomId] || initialRoom;
  }, [selectedRoomId, initialRoom]);

  // Rooms visible on the active floor & part
  const currentPartRooms = useMemo(() => {
    return Object.values(TOA_B_ROOMS).filter((room) => {
      const matchFloor = room.floor === currentFloor;
      const matchPart = activePart === 'master' ? true : room.part === activePart;
      return matchFloor && matchPart;
    });
  }, [currentFloor, activePart]);

  // Search results (instant across all floors/parts)
  const searchResults = useMemo(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      return Object.values(TOA_B_ROOMS).filter((r) => r.floor === currentFloor);
    }
    return searchRooms(trimmed).slice(0, 16);
  }, [searchQuery, currentFloor]);

  const gateOptions = useMemo<IndoorGateOption[]>(
    () =>
      BUILDING_B_GATE_LIST.map((g) => ({
        id: g.id,
        shortLabel: g.shortLabel,
        name: g.name,
        groundPoint: g.masterPoint,
        upperPoint: g.masterPoint,
        stairsHint: g.stairsCode,
      })),
    []
  );

  const stairOptions = useMemo<IndoorGateOption[]>(
    () =>
      BUILDING_B_STAIR_LIST.map((s) => ({
        id: s.id,
        shortLabel: s.shortLabel,
        name: s.name,
        groundPoint: s.masterPoint,
        upperPoint: s.masterPoint,
        stairsHint: s.shortLabel,
      })),
    []
  );

  const isUpperFloor = currentFloor !== 'ground';
  const isSelectedRoomUpperFloor = selectedRoom.floor !== 'ground';
  const entryGateInfo = BUILDING_B_GATES[entryGate];
  const activeStairInfo = BUILDING_B_STAIRS[activeStair];
  const activeStartPart = isSelectedRoomUpperFloor
    ? activeStairInfo.primaryPart
    : entryGateInfo.primaryPart;
  const isCrossWing = activeStartPart !== selectedRoom.part;
  const isSelectedRoomInActivePart =
    activePart !== 'master' &&
    selectedRoom.part === activePart &&
    selectedRoom.floor === currentFloor;
  const isRouteVisibleInActiveView =
    selectedRoom.floor === currentFloor &&
    (activePart === 'master' || isSelectedRoomInActivePart);

  // Select any room -> on upper floors start from nearest staircase; on ground floor check gate cross-wing
  const handleSelectRoom = useCallback(
    (room: RoomBInfo) => {
      setSelectedRoomId(room.id);
      setCurrentFloor(room.floor);
      if (room.floor !== 'ground') {
        const nearest = resolveNearestStair(room.nearestStairs);
        setActiveStair(nearest);
        setActivePart(room.part);
      } else {
        const differentWing = BUILDING_B_GATES[entryGate].primaryPart !== room.part;
        setActivePart(differentWing ? 'master' : room.part);
      }
      setIsSearchOpen(false);
      setIsFloorMenuOpen(false);
      setSearchQuery('');
      handleRecenter();
      setSimProgress(0.12);
      setIsPlaying(false);
    },
    [entryGate, handleRecenter]
  );

  // Switch active wing/zone without overwriting the user's chosen destination room
  const handleSwitchActivePart = useCallback(
    (nextPart: ActivePartSelection) => {
      setActivePart(nextPart);
      setIsFloorMenuOpen(false);
      handleRecenter();
      if (nextPart !== 'master' && (nextPart !== selectedRoom.part || currentFloor !== selectedRoom.floor)) {
        setIsPlaying(false);
      }
    },
    [selectedRoom.part, selectedRoom.floor, currentFloor, handleRecenter]
  );

  const handleFocusSelectedRoom = useCallback(() => {
    setCurrentFloor(selectedRoom.floor);
    setActivePart(isCrossWing ? 'master' : selectedRoom.part);
    setIsFloorMenuOpen(false);
    handleRecenter();
  }, [selectedRoom.floor, selectedRoom.part, isCrossWing, handleRecenter]);

  const handleSelectRoomById = useCallback(
    (roomId: string) => {
      const target = TOA_B_ROOMS[roomId];
      if (target) handleSelectRoom(target);
    },
    [handleSelectRoom]
  );

  // Switch entry gate on ground floor (Cổng 1 / Cổng 2 / Cổng 3)
  const handleSwitchEntryGate = useCallback(
    (nextGate: BuildingBGateId) => {
      setEntryGate(nextGate);
      const differentWing = BUILDING_B_GATES[nextGate].primaryPart !== selectedRoom.part;
      setActivePart(differentWing ? 'master' : selectedRoom.part);
      handleRecenter();
      setSimProgress(0.1);
      setIsPlaying(false);
    },
    [selectedRoom.part, handleRecenter]
  );

  // Switch start staircase on upper floors (CT1 / CT2 / CT3 / CT4)
  const handleSwitchStartStair = useCallback(
    (nextStair: BuildingBStairId) => {
      setActiveStair(nextStair);
      const differentWing = BUILDING_B_STAIRS[nextStair].primaryPart !== selectedRoom.part;
      setActivePart(differentWing ? 'master' : selectedRoom.part);
      handleRecenter();
      setSimProgress(0.1);
      setIsPlaying(false);
    },
    [selectedRoom.part, handleRecenter]
  );

  // Compute navigation waypoints in the active viewBox
  const routeWaypoints: Point[] = useMemo(() => {
    if (selectedRoom.floor !== currentFloor) {
      return [];
    }

    if (activePart === 'master') {
      const door = selectedRoom.masterCoords.door;
      const startPt = isUpperFloor
        ? BUILDING_B_STAIRS[activeStair].masterPoint
        : BUILDING_B_GATES[entryGate].masterPoint;
      const startsOnEastSpine = isUpperFloor
        ? BUILDING_B_STAIRS[activeStair].onEastSpine
        : entryGate === 'gate3_north_east';
      const spineY = 234;
      const eastSpineX = 840;

      // Cross-wing & same-wing L-shape corridor routing on Master Overview
      if (selectedRoom.part === 'part3') {
        if (startsOnEastSpine) {
          return [
            { x: startPt.x, y: startPt.y },
            { x: eastSpineX, y: door.y },
            { x: door.x, y: door.y },
          ];
        }
        return [
          { x: startPt.x, y: spineY },
          { x: eastSpineX, y: spineY },
          { x: eastSpineX, y: door.y },
          { x: door.x, y: door.y },
        ];
      }

      if (startsOnEastSpine) {
        return [
          { x: startPt.x, y: startPt.y },
          { x: eastSpineX, y: spineY },
          { x: door.x, y: spineY },
          { x: door.x, y: door.y },
        ];
      }

      return [
        { x: startPt.x, y: spineY },
        { x: door.x, y: spineY },
        { x: door.x, y: door.y },
      ];
    }

    // Guard: never project a room's local partCoords onto a different wing or floor SVG
    if (selectedRoom.part !== activePart || selectedRoom.floor !== currentFloor) {
      return [];
    }

    const door = selectedRoom.partCoords.door;
    const corridorY = 266;

    if (activePart === 'part1') {
      const startX = 435; // CT1
      return [
        { x: startX, y: 222 },
        { x: startX, y: corridorY },
        { x: door.x, y: corridorY },
        { x: door.x, y: door.y - 10 },
      ];
    }

    if (activePart === 'part2') {
      const startX = 140; // CT2
      if (selectedRoom.category === 'restroom') {
        return [
          { x: startX, y: 230 },
          { x: startX, y: 155 },
          { x: door.x, y: door.y },
        ];
      }
      return [
        { x: startX, y: 230 },
        { x: startX, y: corridorY },
        { x: door.x, y: corridorY },
        { x: door.x, y: door.y - 10 },
      ];
    }

    // part3
    const part3Stair = isUpperFloor ? activeStair : selectedRoom.nearestStairs;
    const startX = part3Stair === 'CT4' ? 990 : 110;
    if (door.y < 150) {
      // Corner room above CT3 (e.g., B.007A / B.GÓC): route around CT3 into upper door
      return [
        { x: startX, y: 230 },
        { x: 140, y: 230 },
        { x: 140, y: 120 },
        { x: door.x, y: 120 },
        { x: door.x, y: door.y - 5 },
      ];
    }
    return [
      { x: startX, y: 230 },
      { x: startX, y: corridorY },
      { x: door.x, y: corridorY },
      { x: door.x, y: door.y - 10 },
    ];
  }, [activePart, currentFloor, selectedRoom, entryGate, activeStair, isUpperFloor]);

  // Dynamic remaining distance & ETA based on live movement progress (adds cross-wing corridor length)
  const totalRouteMeters = useMemo(() => {
    const crossWingExtra = isCrossWing ? 36 : 0;
    return Math.max(selectedRoom.estimatedDistanceMeters, 10) + crossWingExtra;
  }, [selectedRoom.estimatedDistanceMeters, isCrossWing]);

  const remainingMeters = useMemo(() => {
    return Math.max(0, Math.round(totalRouteMeters * (1 - simProgress)));
  }, [totalRouteMeters, simProgress]);

  const etaMinutes = useMemo(() => {
    const crossWingExtraSec = isCrossWing ? 42 : 0;
    const remainingSeconds =
      (selectedRoom.walkingSeconds + crossWingExtraSec) * (1 - simProgress);
    return Math.max(1, Math.ceil(remainingSeconds / 60));
  }, [selectedRoom.walkingSeconds, simProgress, isCrossWing]);

  // Real-time Indoor 2D PDR (Step Pedometer + Compass + Zero-Drift Room Re-Anchor)
  const indoorLive = useIndoorLiveNavigation({
    buildingCode: 'toa_b',
    waypoints: routeWaypoints,
    totalRouteMeters,
    targetRoomLabel: `${selectedRoom.code} (${selectedRoom.name})`,
    autoStartPdr: autoStartLiveMode === 'pdr',
    progress: simProgress,
    onProgressChange: (next) => setSimProgress(next),
  });

  // Auto-start state cleanly initialized from autoStartLiveMode without setState in effect
  const [simProgressInitialized] = useState<boolean>(() => {
    if (autoStartLiveMode === 'simulator') {
      return true;
    }
    return false;
  });

  useEffect(() => {
    if (!simProgressInitialized) return;
    const timer = window.setTimeout(() => {
      setSimProgress(0.04);
      setIsPlaying(true);
    }, 60);
    return () => window.clearTimeout(timer);
  }, [simProgressInitialized]);

  // Animation loop for "Đi thử trực tiếp 2D" (1.25 m/s realistic indoor walking speed)
  useEffect(() => {
    if (!isPlaying) {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      return;
    }

    let lastTime = performance.now();
    const durationMs = Math.max(5000, (totalRouteMeters / 1.8) * 1000);

    const tick = (now: number) => {
      const dt = now - lastTime;
      lastTime = now;
      setSimProgress((prev) => {
        const next = prev + dt / durationMs;
        if (next >= 1) {
          setIsPlaying(false);
          return 1;
        }
        return next;
      });
      animFrameRef.current = requestAnimationFrame(tick);
    };

    animFrameRef.current = requestAnimationFrame(tick);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isPlaying, totalRouteMeters]);

  const handlePrimaryNavigationCta = () => {
    if (!isRouteVisibleInActiveView) {
      setCurrentFloor(selectedRoom.floor);
      setActivePart(isCrossWing ? 'master' : selectedRoom.part);
      handleRecenter();
      setSimProgress(0.05);
      setIsPlaying(true);
      return;
    }
    if (simProgress >= 0.99) {
      setSimProgress(0.05);
      setIsPlaying(true);
      return;
    }
    setIsPlaying((prev) => !prev);
  };

  const currentViewBox = useMemo(() => {
    if (activePart === 'master') return '0 0 1024 586';
    if (activePart === 'part1') return '0 0 1020 320';
    if (activePart === 'part2') return '0 0 1060 330';
    return '0 0 1110 330';
  }, [activePart]);

  const currentOriginalImage = useMemo(() => {
    if (activePart === 'master') return MASTER_FLOOR_IMAGE;
    return PART_IMAGE_MAP[currentFloor][activePart];
  }, [activePart, currentFloor]);

  const activeSteps =
    !isUpperFloor && isCrossWing
      ? selectedRoom.directions.fromGroundGate
      : selectedRoom.directions.fromNearestStairs;

  return (
    <div className="relative w-full h-[100dvh] sm:h-full overflow-hidden bg-[#E9EFF6] text-slate-900 select-none font-sans">
      {/* =====================================================================
          LAYER 0: INTERACTIVE CAMPUS & INDOOR 2.5D MAP CANVAS (FULL BLEED)
          ===================================================================== */}
      <div
        className="absolute inset-0 touch-none cursor-grab active:cursor-grabbing overflow-hidden"
        {...bindHandlers}
        onClick={() => {
          if (isFloorMenuOpen) setIsFloorMenuOpen(false);
        }}
        style={{
          background:
            'linear-gradient(160deg, #EBF3FB 0%, #D5E9FA 26%, #EAF0F7 52%, #E2E9F2 100%)',
        }}
      >
        {/* Subtle Surrounding Campus Architectural Grid & Roads (Matches Mobile Reference) */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none opacity-85"
          viewBox="0 0 430 932"
          preserveAspectRatio="xMidYMid slice"
        >
          {/* Upper soft sky-blue campus court zone (straight horizontal alignment) */}
          <rect x="0" y="0" width="430" height="270" fill="#CDE5FA" opacity="0.55" />

          {/* Surrounding building blocks & campus walkways aligned straight (0deg) */}
          <g>
            {/* Campus roads/paths (white strips) */}
            <rect x="-80" y="345" width="600" height="36" fill="#F8FAFC" opacity="0.9" />
            <rect x="-80" y="515" width="600" height="44" fill="#F8FAFC" opacity="0.92" />
            <rect x="330" y="200" width="26" height="650" fill="#F8FAFC" opacity="0.85" />
            <rect x="65" y="515" width="22" height="360" fill="#F8FAFC" opacity="0.85" />

            {/* Subtle 3D surrounding campus buildings */}
            <rect
              x="-20"
              y="565"
              width="80"
              height="160"
              rx="4"
              fill="#DCE5F0"
              stroke="#CBD6E4"
              strokeWidth="2"
            />
            <rect
              x="95"
              y="565"
              width="225"
              height="155"
              rx="4"
              fill="#DFE7F2"
              stroke="#CBD6E4"
              strokeWidth="2"
            />
            <rect
              x="365"
              y="565"
              width="120"
              height="155"
              rx="4"
              fill="#DCE5F0"
              stroke="#CBD6E4"
              strokeWidth="2"
            />
            <rect
              x="345"
              y="320"
              width="135"
              height="190"
              rx="4"
              fill="#E5ECF5"
              stroke="#CBD6E4"
              strokeWidth="2"
            />
            <rect
              x="95"
              y="735"
              width="225"
              height="130"
              rx="4"
              fill="#D9E3EE"
              stroke="#CBD6E4"
              strokeWidth="2"
            />
          </g>
        </svg>

        {/* Centered Interactive Floorplan Plane with Safe Framing Padding */}
        <div
          className="w-full h-full flex items-center justify-center pl-3 pr-12 sm:px-14 pt-[108px] pb-[118px]"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transition: isDragging ? 'none' : 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {viewMode === 'vector' ? (
            <div className="w-full h-full max-w-[920px] flex items-center justify-center transition-transform duration-300">
              <svg
                viewBox={currentViewBox}
                className="w-full h-full max-w-full max-h-full overflow-visible"
                style={{
                  filter: 'drop-shadow(0 14px 22px rgba(30, 41, 59, 0.22))',
                }}
              >
                <defs>
                  {/* Dark charcoal stair treads matching screenshot */}
                  <pattern
                    id="mobileStairTreads"
                    width="100%"
                    height="12"
                    patternUnits="userSpaceOnUse"
                  >
                    <rect width="120" height="12" fill="#1C222A" />
                    <line
                      x1="14"
                      y1="6"
                      x2="96"
                      y2="6"
                      stroke="#E2E8F0"
                      strokeWidth="1.6"
                      opacity="0.82"
                    />
                  </pattern>

                  {/* Soft blue route glow */}
                  <filter id="routeGlow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow
                      dx="0"
                      dy="3"
                      stdDeviation="3"
                      floodColor="#1A63EB"
                      floodOpacity="0.35"
                    />
                  </filter>

                  {/* Destination red pin drop shadow */}
                  <filter id="pinShadow" x="-40%" y="-20%" width="180%" height="180%">
                    <feDropShadow
                      dx="0"
                      dy="4"
                      stdDeviation="3"
                      floodColor="#0F172A"
                      floodOpacity="0.32"
                    />
                  </filter>
                </defs>

                {activePart !== 'master' ? (
                  <g id="indoorPartBlueprint">
                    {/* 2.5D Outer Building Wall Base / Extrusion */}
                    <rect
                      x="22"
                      y="24"
                      width={
                        activePart === 'part1'
                          ? 988
                          : activePart === 'part2'
                          ? 1028
                          : 1078
                      }
                      height="278"
                      rx="4"
                      fill="#475569"
                    />

                    {/* Crisp White Corridor Floor */}
                    <rect
                      x="26"
                      y="22"
                      width={
                        activePart === 'part1'
                          ? 980
                          : activePart === 'part2'
                          ? 1020
                          : 1070
                      }
                      height="274"
                      rx="3"
                      fill="#FFFFFF"
                      stroke="#334155"
                      strokeWidth="3.5"
                    />

                    {/* Render All Rooms on Current Part */}
                    {currentPartRooms.map((room) => {
                      const isSelected = room.id === selectedRoomId;
                      const { x, y, width, height, door } = room.partCoords;
                      const isStairs = room.category === 'stairs';
                      const isWc = room.category === 'restroom';

                      const fillColor = isStairs
                        ? '#1C222A'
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
                          {/* Room Footprint */}
                          <rect
                            x={x}
                            y={y}
                            width={width}
                            height={height}
                            fill={fillColor}
                            stroke={isSelected ? '#2563EB' : '#475569'}
                            strokeWidth={isSelected ? 3.5 : 2.5}
                            className="transition-colors duration-200"
                          />

                          {/* Crisp ISO Staircase Icon + Label (CT1..CT4) */}
                          {isStairs && (
                            <g
                              transform={`translate(${x + width / 2}, ${y + height / 2 - 4})`}
                              pointerEvents="none"
                            >
                              {/* Soft rounded dark badge frame */}
                              <rect
                                x="-34"
                                y="-34"
                                width="68"
                                height="68"
                                rx="14"
                                fill="#2B3441"
                                stroke="#475569"
                                strokeWidth="1.5"
                              />
                              {/* Ascending 4-step staircase silhouette */}
                              <path
                                d="M -22 20 L -11 20 L -11 9 L 0 9 L 0 -2 L 11 -2 L 11 -13 L 22 -13"
                                fill="none"
                                stroke="#FFFFFF"
                                strokeWidth="4.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                              {/* Diagonal handrail / up-down direction arrow */}
                              <line
                                x1="-18"
                                y1="2"
                                x2="-2"
                                y2="-14"
                                stroke="#93C5FD"
                                strokeWidth="2.8"
                                strokeLinecap="round"
                              />
                              <polyline
                                points="-10,-14 -2,-14 -2,-6"
                                fill="none"
                                stroke="#93C5FD"
                                strokeWidth="2.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                              {/* Clear staircase code label below icon */}
                              <text
                                x="0"
                                y="52"
                                fill="#E2E8F0"
                                fontSize="13"
                                fontWeight="800"
                                textAnchor="middle"
                              >
                                {room.code}
                              </text>
                            </g>
                          )}

                          {/* Door Opening Cutout on Corridor Wall */}
                          <line
                            x1={door.x - 18}
                            y1={door.y}
                            x2={door.x + 18}
                            y2={door.y}
                            stroke="#FFFFFF"
                            strokeWidth="6"
                          />

                          {/* Room Typography */}
                          {!isStairs && (
                            <g pointerEvents="none">
                              <text
                                x={x + width / 2}
                                y={
                                  width > 240
                                    ? y + height / 2 - 14
                                    : y + height / 2 + 6
                                }
                                fill="#1E293B"
                                fontSize={width > 240 ? '20' : '21'}
                                fontWeight="800"
                                textAnchor="middle"
                                style={{ letterSpacing: '-0.01em' }}
                              >
                                {room.code}
                              </text>
                              {width > 240 && (
                                <>
                                  <text
                                    x={x + width / 2}
                                    y={y + height / 2 + 12}
                                    fill="#334155"
                                    fontSize="13.5"
                                    fontWeight="700"
                                    textAnchor="middle"
                                  >
                                    {room.name.toUpperCase().slice(0, 26)}
                                  </text>
                                  {room.name.length > 26 && (
                                    <text
                                      x={x + width / 2}
                                      y={y + height / 2 + 30}
                                      fill="#334155"
                                      fontSize="13.5"
                                      fontWeight="700"
                                      textAnchor="middle"
                                    >
                                      {room.name.toUpperCase().slice(26).trim()}
                                    </text>
                                  )}
                                </>
                              )}
                            </g>
                          )}
                        </g>
                      );
                    })}

                    {selectedRoom.part === activePart && selectedRoom.floor === currentFloor && (
                      <>
                        {/* Vibrant Highlight Halo on Selected Room */}
                        <rect
                          x={selectedRoom.partCoords.x - 3}
                          y={selectedRoom.partCoords.y - 3}
                          width={selectedRoom.partCoords.width + 6}
                          height={selectedRoom.partCoords.height + 6}
                          rx="4"
                          fill="none"
                          stroke="#1A63EB"
                          strokeWidth="4.5"
                          filter="url(#routeGlow)"
                          pointerEvents="none"
                        />

                        {/* Classic Red Teardrop Destination Map Pin floating above Target Room */}
                        <g
                          transform={`translate(${
                            selectedRoom.partCoords.x + selectedRoom.partCoords.width / 2
                          }, ${selectedRoom.partCoords.y + 42})`}
                          filter="url(#pinShadow)"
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
                  </g>
                ) : (
                  /* Master 3-Part Overview (Full L-Shape Cross-Wing Wayfinding) */
                  <g id="masterOverview">
                    <rect
                      x="0"
                      y="0"
                      width="1024"
                      height="586"
                      rx="18"
                      fill="#F8FAFC"
                      stroke="#CBD5E1"
                      strokeWidth="3"
                    />

                    {/* Continuous L-Shape White Connecting Corridor Strip */}
                    <path
                      d="M 40 220 L 855 220 L 855 560 L 826 560 L 826 248 L 40 248 Z"
                      fill="#FFFFFF"
                      stroke="#94A3B8"
                      strokeWidth="2"
                    />

                    <g onClick={() => handleSwitchActivePart('part1')} className="cursor-pointer">
                      <rect
                        x="20"
                        y="100"
                        width="445"
                        height="120"
                        rx="10"
                        fill={selectedRoom.part === 'part1' ? '#DBEAFE' : '#CFDCEB'}
                        stroke={selectedRoom.part === 'part1' ? '#1A63EB' : '#475569'}
                        strokeWidth="3.5"
                      />
                      <text x="242" y="154" fill="#1E293B" fontSize="22" fontWeight="800" textAnchor="middle">
                        PHẦN 1 (KHỐI NAM)
                      </text>
                      <text x="242" y="184" fill="#475569" fontSize="14" fontWeight="600" textAnchor="middle">
                        CT1 • Phòng .001 – .003
                      </text>
                    </g>

                    <g onClick={() => handleSwitchActivePart('part2')} className="cursor-pointer">
                      <rect
                        x="475"
                        y="30"
                        width="355"
                        height="190"
                        rx="10"
                        fill={selectedRoom.part === 'part2' ? '#DBEAFE' : '#CFDCEB'}
                        stroke={selectedRoom.part === 'part2' ? '#1A63EB' : '#475569'}
                        strokeWidth="3.5"
                      />
                      <text x="652" y="116" fill="#1E293B" fontSize="22" fontWeight="800" textAnchor="middle">
                        PHẦN 2 (KHỐI BẮC)
                      </text>
                      <text x="652" y="146" fill="#475569" fontSize="14" fontWeight="600" textAnchor="middle">
                        WC • CT2 • Phòng .004 – .007
                      </text>
                    </g>

                    <g onClick={() => handleSwitchActivePart('part3')} className="cursor-pointer">
                      <rect
                        x="855"
                        y="30"
                        width="150"
                        height="535"
                        rx="10"
                        fill={selectedRoom.part === 'part3' ? '#DBEAFE' : '#CFDCEB'}
                        stroke={selectedRoom.part === 'part3' ? '#1A63EB' : '#475569'}
                        strokeWidth="3.5"
                      />
                      <text x="930" y="280" fill="#1E293B" fontSize="20" fontWeight="800" textAnchor="middle">
                        PHẦN 3
                      </text>
                      <text x="930" y="308" fill="#475569" fontSize="13" fontWeight="600" textAnchor="middle">
                        Cánh Đông
                      </text>
                      <text x="930" y="330" fill="#475569" fontSize="13" fontWeight="600" textAnchor="middle">
                        CT3–CT4 • .008–.011
                      </text>
                    </g>

                    {/* Clickable Start Markers on Master Overview: Gates on Ground Floor, Staircases (CT1–CT4) on Upper Floors */}
                    {isUpperFloor
                      ? BUILDING_B_STAIR_LIST.map((stair) => {
                          const isCurrentStair = activeStair === stair.id;
                          const badgeX = stair.onEastSpine ? stair.masterPoint.x - 68 : stair.masterPoint.x;
                          const badgeY =
                            stair.id === 'CT3'
                              ? stair.masterPoint.y + 42
                              : stair.id === 'CT4'
                              ? stair.masterPoint.y - 24
                              : stair.masterPoint.y + 38;
                          return (
                            <g
                              key={`master-stair-${stair.id}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSwitchStartStair(stair.id);
                              }}
                              className="cursor-pointer"
                            >
                              <line
                                x1={stair.masterPoint.x}
                                y1={stair.masterPoint.y}
                                x2={badgeX}
                                y2={badgeY}
                                stroke={isCurrentStair ? '#1A63EB' : '#94A3B8'}
                                strokeWidth="2.5"
                                strokeDasharray="4 3"
                              />
                              <circle
                                cx={stair.masterPoint.x}
                                cy={stair.masterPoint.y}
                                r="7"
                                fill={isCurrentStair ? '#1A63EB' : '#FFFFFF'}
                                stroke={isCurrentStair ? '#FFFFFF' : '#64748B'}
                                strokeWidth="2.5"
                              />
                              <rect
                                x={badgeX - 46}
                                y={badgeY - 14}
                                width="92"
                                height="28"
                                rx="14"
                                fill={isCurrentStair ? '#1A63EB' : '#FFFFFF'}
                                stroke={isCurrentStair ? '#1D4ED8' : '#CBD5E1'}
                                strokeWidth="2"
                              />
                              <text
                                x={badgeX}
                                y={badgeY + 4}
                                fill={isCurrentStair ? '#FFFFFF' : '#334155'}
                                fontSize="12"
                                fontWeight="800"
                                textAnchor="middle"
                              >
                                {isCurrentStair ? `● ${stair.shortLabel}` : stair.shortLabel}
                              </text>
                            </g>
                          );
                        })
                      : BUILDING_B_GATE_LIST.map((gate) => {
                          const isCurrentGate = entryGate === gate.id;
                          const badgeY =
                            gate.id === 'gate3_north_east'
                              ? gate.masterPoint.y + 42
                              : gate.masterPoint.y + 38;
                          return (
                            <g
                              key={`master-gate-${gate.id}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSwitchEntryGate(gate.id);
                              }}
                              className="cursor-pointer"
                            >
                              <line
                                x1={gate.masterPoint.x}
                                y1={gate.masterPoint.y}
                                x2={gate.masterPoint.x}
                                y2={badgeY - 12}
                                stroke={isCurrentGate ? '#1A63EB' : '#94A3B8'}
                                strokeWidth="2.5"
                                strokeDasharray="4 3"
                              />
                              <circle
                                cx={gate.masterPoint.x}
                                cy={gate.masterPoint.y}
                                r="7"
                                fill={isCurrentGate ? '#1A63EB' : '#FFFFFF'}
                                stroke={isCurrentGate ? '#FFFFFF' : '#64748B'}
                                strokeWidth="2.5"
                              />
                              <rect
                                x={gate.masterPoint.x - 66}
                                y={badgeY - 12}
                                width="132"
                                height="30"
                                rx="15"
                                fill={isCurrentGate ? '#1A63EB' : '#FFFFFF'}
                                stroke={isCurrentGate ? '#1D4ED8' : '#CBD5E1'}
                                strokeWidth="2"
                              />
                              <text
                                x={gate.masterPoint.x}
                                y={badgeY + 7}
                                fill={isCurrentGate ? '#FFFFFF' : '#334155'}
                                fontSize="12"
                                fontWeight="800"
                                textAnchor="middle"
                              >
                                {isCurrentGate ? `● ${gate.shortLabel} (${gate.stairsCode})` : `${gate.shortLabel} (${gate.stairsCode})`}
                              </text>
                            </g>
                          );
                        })}

                    {/* Highlighted Target Room Box & Red Pin on Master Overview (only when viewing destination's floor) */}
                    {selectedRoom.floor === currentFloor && (
                      <>
                        <rect
                          x={selectedRoom.masterCoords.x}
                          y={selectedRoom.masterCoords.y}
                          width={selectedRoom.masterCoords.width}
                          height={selectedRoom.masterCoords.height}
                          rx="6"
                          fill="#93C5FD"
                          stroke="#1A63EB"
                          strokeWidth="3.5"
                          filter="url(#routeGlow)"
                          pointerEvents="none"
                        />

                        {/* Red Pin at Selected Room on Master Plan */}
                        <g
                          transform={`translate(${selectedRoom.masterCoords.door.x}, ${selectedRoom.masterCoords.door.y})`}
                          filter="url(#pinShadow)"
                          pointerEvents="none"
                        >
                          <path
                            d="M 0,0 C -14,-16 -20,-28 -20,-38 C -20,-49 -11,-58 0,-58 C 11,-58 20,-49 20,-38 C 20,-28 14,-16 0,0 Z"
                            fill="#EA4335"
                            stroke="#FFFFFF"
                            strokeWidth="2.5"
                          />
                          <circle cx="0" cy="-38" r="7" fill="#FFFFFF" />
                          <rect
                            x="-36"
                            y="-82"
                            width="72"
                            height="20"
                            rx="10"
                            fill="#0F172A"
                          />
                          <text
                            x="0"
                            y="-68"
                            fill="#FFFFFF"
                            fontSize="11"
                            fontWeight="800"
                            textAnchor="middle"
                          >
                            {selectedRoom.code}
                          </text>
                        </g>
                      </>
                    )}
                  </g>
                )}

                {/* Real-time 2D Live Moving Puck + Split Completed/Remaining Corridor Path */}
                <IndoorLiveTrackingLayer
                  visible={
                    isRouteVisibleInActiveView &&
                    routeWaypoints.length >= 2 &&
                    (indoorLive.isLivePdrActive || isPlaying || simProgress > 0.01)
                  }
                  completedPathD={indoorLive.completedPathD}
                  remainingPathD={indoorLive.remainingPathD}
                  userPoint={indoorLive.userPoint}
                  headingDeg={indoorLive.displaySvgHeadingDeg}
                  isWalkingWrongWay={indoorLive.isWalkingWrongWay}
                  scale={activePart === 'master' ? 1.05 : 0.92}
                />
              </svg>
            </div>
          ) : (
            /* Original Drawing View from TOAB_2D */
            <div className="relative max-w-full max-h-[60vh] rounded-2xl overflow-hidden shadow-2xl border-2 border-white bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={currentOriginalImage}
                alt={`Bản vẽ gốc ${activePart}`}
                className="max-h-[58vh] w-auto object-contain block"
              />
              <div className="absolute bottom-2.5 left-2.5 bg-slate-900/80 backdrop-blur-md text-white text-[11px] font-semibold px-2.5 py-1 rounded-full">
                Bản vẽ gốc: {currentOriginalImage.split('/').pop()}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* UNIFIED NON-OVERLAPPING WARM MINIMALIST 2D CHROME */}
      <Indoor2DChrome
        buildingLabel="Tòa B"
        roomCode={selectedRoom.code}
        roomName={selectedRoom.name}
        shortBadge={selectedRoom.shortBadge}
        floorLabel={FLOOR_INFO[currentFloor].label}
        floorShortLabel={FLOOR_INFO[selectedRoom.floor].code}
        nearestAccess={
          isSelectedRoomUpperFloor
            ? `Từ ${activeStairInfo.shortLabel} • Gần ${selectedRoom.nearestStairs}`
            : `${entryGateInfo.shortLabel} • Gần ${selectedRoom.nearestStairs}`
        }
        description={selectedRoom.description}
        floors={(['ground', 'floor1', 'floor2', 'floor3'] as BuildingFloor[]).map((floorKey) => ({
          key: floorKey,
          label: FLOOR_INFO[floorKey].label,
          shortLabel: FLOOR_INFO[floorKey].code,
        }))}
        activeFloorKey={currentFloor}
        onSelectFloor={(floorKey) => {
          const fk = floorKey as BuildingFloor;
          if (fk === currentFloor) return;
          setCurrentFloor(fk);
          if (fk !== selectedRoom.floor) {
            setIsPlaying(false);
          }
          handleRecenter();
        }}
        gates={isUpperFloor ? stairOptions : gateOptions}
        activeGateId={isUpperFloor ? activeStair : entryGate}
        gateSectionTitle={isUpperFloor ? 'Điểm xuất phát (Cầu thang)' : 'Chọn cổng bạn đi vào'}
        onSelectGate={(id) => {
          if (isUpperFloor) {
            handleSwitchStartStair(id as BuildingBStairId);
          } else {
            handleSwitchEntryGate(id as BuildingBGateId);
          }
        }}
        viewMode={viewMode}
        onToggleViewMode={() => setViewMode((prev) => (prev === 'vector' ? 'image' : 'vector'))}
        originalImageLabel={`Bản vẽ gốc (${currentOriginalImage.split('/').pop()})`}
        isFloorMenuOpen={isFloorMenuOpen}
        setIsFloorMenuOpen={setIsFloorMenuOpen}
        isSearchOpen={isSearchOpen}
        setIsSearchOpen={setIsSearchOpen}
        isBottomExpanded={isBottomExpanded}
        setIsBottomExpanded={setIsBottomExpanded}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        searchPlaceholder="Tìm số phòng Tòa B (B.003, B.301, Thư viện, WC...)"
        searchResults={searchResults.map((r) => ({
          id: r.id,
          code: r.code,
          name: r.name,
          shortBadge: r.shortBadge,
          floorLabel: r.floorLabel,
          hintLabel: r.partLabel,
        }))}
        selectedRoomId={selectedRoomId}
        onSelectRoomId={handleSelectRoomById}
        quickFloorRooms={currentPartRooms.map((r) => ({
          id: r.id,
          code: r.code,
          name: r.name,
          shortBadge: r.shortBadge,
          floorLabel: r.floorLabel,
          hintLabel: r.partLabel,
        }))}
        distanceMeters={remainingMeters}
        etaMinutes={etaMinutes}
        instructions={activeSteps}
        isSimulating={isPlaying}
        onToggleSimulation={handlePrimaryNavigationCta}
        isLivePdrActive={indoorLive.isLivePdrActive}
        stepCount={indoorLive.stepCount}
        isWalkingWrongWay={indoorLive.isWalkingWrongWay}
        hasArrived={indoorLive.hasArrived}
        lastAnchoredLabel={indoorLive.lastAnchoredLabel}
        onToggleLivePdr={() => {
          setIsPlaying(false);
          if (!isRouteVisibleInActiveView && !indoorLive.isLivePdrActive) {
            setCurrentFloor(selectedRoom.floor);
            setActivePart(isCrossWing ? 'master' : selectedRoom.part);
            handleRecenter();
          }
          void indoorLive.toggleLivePdr();
        }}
        onTriggerManualStep={indoorLive.triggerManualStep}
        onReAnchorRoom={(rId) => {
          if (!isRouteVisibleInActiveView || routeWaypoints.length < 2) return;
          const r = TOA_B_ROOMS[rId];
          if (!r) return;
          if (activePart !== 'master' && (r.part !== selectedRoom.part || r.floor !== selectedRoom.floor)) {
            return;
          }
          indoorLive.reAnchorToPoint(
            activePart === 'master' ? r.masterCoords.door : r.partCoords.door,
            r.code
          );
        }}
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        onRecenter={handleRecenter}
        onClose={onClose}
        extraHeaderPill={
          !isRouteVisibleInActiveView ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleFocusSelectedRoom();
              }}
              className="h-8 bg-amber-50/95 hover:bg-amber-100 backdrop-blur-md text-amber-900 border border-amber-300/80 rounded-full px-2.5 text-[11px] font-bold shadow-sm flex items-center gap-1 active:scale-95 transition cursor-pointer"
              title="Quay lại tầng / khu vực chứa phòng đích đang chọn"
            >
              <span>
                Về đích {selectedRoom.code} (
                {selectedRoom.floor !== currentFloor
                  ? `${selectedRoom.floorLabel} • ${selectedRoom.partLabel.replace(/\s*\(.*\)/, '')}`
                  : selectedRoom.partLabel.replace(/\s*\(.*\)/, '')}
                )
              </span>
            </button>
          ) : isCrossWing && activePart === 'master' ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActivePart(selectedRoom.part);
                handleRecenter();
              }}
              className="h-8 bg-amber-50/95 hover:bg-amber-100 backdrop-blur-md text-amber-900 border border-amber-300/80 rounded-full px-2.5 text-[11px] font-bold shadow-sm flex items-center gap-1 active:scale-95 transition cursor-pointer"
            >
              <span>Zoom {selectedRoom.partLabel.replace(/^Phần \d+\s*/, '')}</span>
            </button>
          ) : null
        }
        extraMenuSection={
          <div className="border-t border-[#E5DDD3] pt-2.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#7A736B] mb-1.5 px-1">
              Khu vực tòa B
            </div>
            <div className="space-y-1">
              {(
                [
                  { key: 'part1', label: 'Phần 1 (Khối Nam)' },
                  { key: 'part2', label: 'Phần 2 (Khối Bắc)' },
                  { key: 'part3', label: 'Phần 3 (Cánh Đông)' },
                  { key: 'master', label: 'Toàn Cảnh 3 Phần' },
                ] as { key: ActivePartSelection; label: string }[]
              ).map((item) => {
                const isActive = activePart === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleSwitchActivePart(item.key)}
                    className={`w-full px-2.5 py-1.5 rounded-xl text-xs font-semibold text-left transition flex items-center justify-between cursor-pointer ${
                      isActive
                        ? 'bg-[#0F4C5C] text-white font-bold'
                        : 'bg-[#F3EFEA] text-[#4A4540] hover:bg-[#E8E0D5]'
                    }`}
                  >
                    <span>{item.label}</span>
                    {isActive && <Check className="w-3.5 h-3.5" strokeWidth={1.5} />}
                  </button>
                );
              })}
            </div>
          </div>
        }
        extraFooterAction={
          <button
            type="button"
            onClick={() => {
              setActivePart((prev) => (prev === 'master' ? selectedRoom.part : 'master'));
              handleRecenter();
            }}
            className="h-9 px-2.5 rounded-xl bg-[#F3EFEA] hover:bg-[#E8E0D5] text-[#4A4540] font-bold text-[11px] flex items-center gap-1 transition cursor-pointer shrink-0"
            title="Chuyển giữa Toàn cảnh 3 phần và Zoom khu vực"
          >
            <MapIcon className="w-3.5 h-3.5 text-[#0F4C5C] shrink-0" strokeWidth={1.5} />
            <span className="truncate">
              {activePart === 'master'
                ? `Zoom ${selectedRoom.partLabel.replace(/^Phần \d+\s*/, '')}`
                : 'Toàn cảnh'}
            </span>
          </button>
        }
      />
    </div>
  );
}
