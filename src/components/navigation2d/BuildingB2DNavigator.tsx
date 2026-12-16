'use client';

import React, { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import {
  BuildingFloor,
  BuildingBGateId,
  BUILDING_B_GATES,
  BUILDING_B_GATE_LIST,
  getRecommendedGateForPart,
  RoomBInfo,
  TOA_B_ROOMS,
  FLOOR_INFO,
  MASTER_FLOOR_IMAGE,
  searchRooms,
  getRoomByCode,
} from '@/data/buildingB2dData';
import { useMapPinchZoom } from '@/hooks/useMapPinchZoom';
import { splitPolyline2D } from '@/lib/routing/indoorCorridorSnap';
import { IndoorLiveTrackingLayer } from '@/components/navigation2d/IndoorLiveTrackingLayer';
import { Indoor2DChrome } from '@/components/navigation2d/Indoor2DChrome';
import {
  BuildingBFloorDescentModal,
  type BuildingBDescentStairId,
} from '@/components/navigation2d/BuildingBFloorDescentModal';
import type { IndoorGateOption } from '@/lib/navigation2d/indoor2dRouting';

export interface BuildingB2DNavigatorProps {
  onClose?: () => void;
  initialRoomCode?: string;
  initialFloor?: BuildingFloor;
  startWithoutSelection?: boolean;
  initialEntryGate?: BuildingBGateId;
  originFromQr1?: boolean;
  autoStartLiveMode?: 'pdr' | 'simulator' | null;
}

type ViewMode = 'vector' | 'image';
type BuildingBStairId = 'CT1' | 'CT2' | 'CT3' | 'CT4';
type BuildingBUpperStartId = 'QR1' | BuildingBStairId;

interface Point {
  x: number;
  y: number;
}

interface BuildingBStairInfo {
  id: BuildingBUpperStartId;
  shortLabel: string;
  name: string;
  primaryPart: 'part1' | 'part2' | 'part3';
  masterPoint: Point;
  onEastSpine: boolean;
  isQrStation?: boolean;
}

// Unified L-Shape viewBox: 0 0 1012 646
// Horizontal corridor centerline: y = 234 (x: 24..844)
// East vertical corridor centerline: x = 844 (y: 162..606)
const SPINE_Y = 234;
const EAST_SPINE_X = 844;
const VESTIBULE_X = 485;

// QR 1 physical position on Floor 3: right in front of B.301A's door (190, 220) on Hành lang Nam
const BUILDING_B_QR1_START: BuildingBStairInfo = {
  id: 'QR1',
  shortLabel: 'QR 1',
  name: 'QR 1 • Trước cửa B.301A (Tầng 3)',
  primaryPart: 'part1',
  masterPoint: { x: 190, y: 234 },
  onEastSpine: false,
  isQrStation: true,
};

const BUILDING_B_STAIRS: Record<BuildingBUpperStartId, BuildingBStairInfo> = {
  QR1: BUILDING_B_QR1_START,
  CT1: {
    id: 'CT1',
    shortLabel: 'CT1',
    name: 'Cầu Thang 1 • Khối Nam',
    primaryPart: 'part1',
    masterPoint: { x: 230, y: 222 },
    onEastSpine: false,
  },
  CT2: {
    id: 'CT2',
    shortLabel: 'CT2',
    name: 'Cầu Thang 2 • Khối Bắc',
    primaryPart: 'part2',
    masterPoint: { x: 508, y: 122 },
    onEastSpine: false,
  },
  CT3: {
    id: 'CT3',
    shortLabel: 'CT3',
    name: 'Cầu Thang 3 • Đầu Cánh Đông',
    primaryPart: 'part3',
    masterPoint: { x: 862, y: 202 },
    onEastSpine: true,
  },
  CT4: {
    id: 'CT4',
    shortLabel: 'CT4',
    name: 'Cầu Thang 4 • Cuối Cánh Đông',
    primaryPart: 'part3',
    masterPoint: { x: 862, y: 604 },
    onEastSpine: true,
  },
};

const BUILDING_B_STAIR_LIST: BuildingBStairInfo[] = [
  BUILDING_B_STAIRS.CT1,
  BUILDING_B_STAIRS.CT2,
  BUILDING_B_STAIRS.CT3,
  BUILDING_B_STAIRS.CT4,
];

const BUILDING_B_FLOOR3_START_LIST: BuildingBStairInfo[] = [
  BUILDING_B_QR1_START,
  ...BUILDING_B_STAIR_LIST,
];

function computePolylineMeters(points: Point[]): number {
  if (points.length < 2) return 0;
  let px = 0;
  for (let i = 0; i < points.length - 1; i++) {
    px += Math.hypot(points[i + 1].x - points[i].x, points[i + 1].y - points[i].y);
  }
  return Math.max(2, Math.round(px * 0.105));
}

const FLOOR3_STAIR_ROOM_ID: Record<BuildingBDescentStairId, string> = {
  CT1: 'b_3_ct1',
  CT2: 'b_3_ct2',
  CT3: 'b_3_ct3',
};

const STAIR_TO_GROUND_GATE: Record<BuildingBDescentStairId, BuildingBGateId> = {
  CT1: 'gate1_parking',
  CT2: 'gate2_north_south',
  CT3: 'gate3_north_east',
};

function buildQr1WalkToStairDirections(
  stairId: BuildingBDescentStairId,
  targetRoom: RoomBInfo
): string[] {
  if (stairId === 'CT1') {
    return [
      'Từ điểm QR 1 trước cửa phòng B.301A (Tầng 3), rẽ phải đi khoảng 5m tới Cầu Thang 1 (CT1) ngay bên cạnh.',
      `Đi xuống Cầu Thang 1 (CT1) tới ${targetRoom.floorLabel}.`,
      `Sau khi xuống ${targetRoom.floorLabel}, bấm "Tiếp tục • Xuống ${targetRoom.floorLabel}" để xem đường đi từ CT1 tới phòng ${targetRoom.code}.`,
    ];
  }
  if (stairId === 'CT2') {
    return [
      'Từ điểm QR 1 trước cửa phòng B.301A (Tầng 3), đi thẳng dọc hành lang qua CT1 và các phòng B.301 – B.303 tới Cầu Thang 2 (CT2).',
      `Đi xuống Cầu Thang 2 (CT2) tới ${targetRoom.floorLabel}.`,
      `Bấm "Tiếp tục • Xuống ${targetRoom.floorLabel}" để xem đường đi từ CT2 tới phòng ${targetRoom.code}.`,
    ];
  }
  return [
    'Từ điểm QR 1 trước cửa phòng B.301A (Tầng 3), đi thẳng dọc hết Hành lang Nam và Hành lang Bắc tới góc chữ L (Cầu Thang 3).',
    `Đi xuống Cầu Thang 3 (CT3) tới ${targetRoom.floorLabel}.`,
    `Bấm "Tiếp tục • Xuống ${targetRoom.floorLabel}" để xem đường đi từ CT3 tới phòng ${targetRoom.code}.`,
  ];
}

function buildQr1Floor3Directions(room: RoomBInfo): string[] {
  if (room.id === 'b_301a') {
    return [
      'Bạn đang đứng tại vị trí QR 1 ngay trước cửa phòng B.301A (Tầng 3 • Tòa B).',
      'Bước thẳng ~2m vào Trung tâm Thông tin – Thư viện B.301A.',
    ];
  }
  if (room.code === 'CT1') {
    return [
      'Từ vị trí QR 1 trước cửa phòng B.301A (Tầng 3), rẽ phải đi dọc Hành lang Nam khoảng 5m.',
      'Cầu Thang 1 (CT1) nằm ngay bên trái, sát cạnh phòng B.301A.',
    ];
  }
  if (room.category === 'restroom') {
    return [
      'Từ vị trí QR 1 trước cửa phòng B.301A (Tầng 3), đi thẳng dọc hành lang qua Cầu Thang 1 (CT1) và các phòng B.301 – B.303.',
      'Rẽ trái vào hốc hành lang cạnh Cầu Thang 2 (CT2) để tới khu vực WC Tầng 3.',
    ];
  }
  if (room.part === 'part3') {
    return [
      'Từ vị trí QR 1 trước cửa phòng B.301A (Tầng 3), đi thẳng dọc hết Hành lang Nam và Hành lang Bắc tới góc chữ L (Cầu Thang 3).',
      `Rẽ phải vào Hành lang Đông và tiếp tục đi tới ${room.code} (${room.name}).`,
    ];
  }
  return [
    'Từ vị trí QR 1 trước cửa phòng B.301A (Tầng 3), đi thẳng dọc hành lang hướng về phía Cầu Thang 1 (CT1).',
    `Tiếp tục đi thẳng dọc hành lang tới cửa ${room.code} (${room.name}) ở phía bên trái.`,
  ];
}

function resolveNearestStair(code: string): BuildingBStairId {
  if (code === 'CT1' || code === 'CT2' || code === 'CT3' || code === 'CT4') {
    return code;
  }
  return 'CT1';
}

function buildFromStairDirections(stair: BuildingBStairInfo, room: RoomBInfo): string[] {
  if (room.category === 'stairs' && room.code === stair.id) {
    return [`Bạn đang ở ngay ${stair.name} (${room.floorLabel} • Tòa B).`];
  }
  const corridorMove =
    room.part === 'part3'
      ? stair.onEastSpine
        ? 'Đi dọc Hành lang Cánh Đông về phía phòng đích.'
        : 'Đi thẳng dọc hành lang chính tới góc chữ L (CT3), rồi rẽ phải vào Hành lang Cánh Đông.'
      : stair.onEastSpine
        ? 'Đi dọc Hành lang Cánh Đông về góc chữ L (CT3), sau đó rẽ trái đi dọc Hành lang Bắc – Nam.'
        : 'Đi thẳng dọc Hành lang Bắc – Nam hướng về phía phòng đích.';
  return [
    `Từ ${stair.name} tại ${room.floorLabel}, bước ra hành lang chính.`,
    corridorMove,
    `Tới trước cửa ${room.code} (${room.name}).`,
  ];
}

/**
 * Resolve room geometry on the unified L-shape Building B floorplan.
 * Positions CT4 cleanly at the bottom end of the East wing (below B.x11) so it never
 * overlaps the East corridor or B.x11's entrance.
 */
function getUnifiedRoomRect(room: RoomBInfo): {
  x: number;
  y: number;
  width: number;
  height: number;
  door: Point;
  doorOrientation: 'bottom' | 'left' | 'right' | 'top';
} {
  if (room.code === 'CT4') {
    return {
      x: 865,
      y: 584,
      width: 115,
      height: 44,
      door: { x: 865, y: 606 },
      doorOrientation: 'left',
    };
  }
  if (room.category === 'restroom') {
    return {
      ...room.masterCoords,
      door: { x: room.masterCoords.x + room.masterCoords.width, y: 74 },
      doorOrientation: 'right',
    };
  }
  if (room.code === 'CT2') {
    return {
      ...room.masterCoords,
      door: { x: room.masterCoords.x + room.masterCoords.width / 2, y: room.masterCoords.y + room.masterCoords.height },
      doorOrientation: 'bottom',
    };
  }
  if (room.part === 'part3') {
    // Corner room (B.007A / B.107A / B.207A / B.GÓC) opens downward into East corridor top
    if (room.masterCoords.y < 100) {
      return {
        ...room.masterCoords,
        door: { x: EAST_SPINE_X, y: room.masterCoords.y + room.masterCoords.height },
        doorOrientation: 'bottom',
      };
    }
    return {
      ...room.masterCoords,
      door: { x: room.masterCoords.x, y: room.masterCoords.y + room.masterCoords.height / 2 },
      doorOrientation: 'left',
    };
  }
  return {
    ...room.masterCoords,
    door: {
      x: room.masterCoords.door.x,
      y: room.masterCoords.y + room.masterCoords.height,
    },
    doorOrientation: 'bottom',
  };
}

export function BuildingB2DNavigator({
  onClose,
  initialRoomCode = 'B.003',
  initialFloor,
  startWithoutSelection = false,
  initialEntryGate,
  originFromQr1 = false,
  autoStartLiveMode = null,
}: BuildingB2DNavigatorProps) {
  const initialRoom = useMemo<RoomBInfo>(() => {
    return getRoomByCode(initialRoomCode) ?? TOA_B_ROOMS['b_003'];
  }, [initialRoomCode]);

  const resolvedInitialFloor: BuildingFloor = initialFloor ?? initialRoom.floor;

  const resolvedInitialGate: BuildingBGateId =
    initialEntryGate ??
    (originFromQr1 ? 'gate1_parking' : getRecommendedGateForPart(initialRoom.part));

  const resolvedInitialUpperStart: BuildingBUpperStartId = originFromQr1
    ? resolvedInitialFloor === 'floor3'
      ? 'QR1'
      : 'CT1'
    : initialEntryGate
      ? resolveNearestStair(BUILDING_B_GATES[initialEntryGate].stairsCode)
      : resolveNearestStair(initialRoom.nearestStairs);

  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(
    startWithoutSelection ? null : initialRoom.id
  );
  const [currentFloor, setCurrentFloor] = useState<BuildingFloor>(resolvedInitialFloor);
  const [entryGate, setEntryGate] = useState<BuildingBGateId>(resolvedInitialGate);
  const [activeStair, setActiveStair] = useState<BuildingBUpperStartId>(
    resolvedInitialUpperStart
  );
  const [hasPinnedStart, setHasPinnedStart] = useState<boolean>(Boolean(initialEntryGate));
  const [viewMode, setViewMode] = useState<ViewMode>('vector');

  const [isFloorMenuOpen, setIsFloorMenuOpen] = useState<boolean>(false);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [isBottomExpanded, setIsBottomExpanded] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Multi-floor descent flow when starting from QR 1 (Tầng 3 • trước B.301A) to a room on Tầng 2 / Tầng 1 / Tầng Trệt
  const [qr1DescentPhase, setQr1DescentPhase] = useState<
    'none' | 'walk_to_stair' | 'arrived_target_floor'
  >('none');
  const [descentStair, setDescentStair] = useState<BuildingBDescentStairId>('CT1');
  const [showDescentModal, setShowDescentModal] = useState<boolean>(false);

  const {
    zoom,
    pan,
    isInteracting: isDragging,
    zoomIn,
    zoomOut,
    resetTransform: handleRecenter,
    bindHandlers,
  } = useMapPinchZoom({ minZoom: 0.65, maxZoom: 3.2, initialZoom: 1 });

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [simProgress, setSimProgress] = useState<number>(0.12);
  const animFrameRef = useRef<number | null>(null);

  const selectedRoom: RoomBInfo | null = useMemo(() => {
    if (!selectedRoomId) return null;
    return TOA_B_ROOMS[selectedRoomId] ?? null;
  }, [selectedRoomId]);

  // All 18 rooms across the entire unified L-shape on the active floor
  const currentFloorRooms = useMemo(() => {
    return Object.values(TOA_B_ROOMS).filter((room) => room.floor === currentFloor);
  }, [currentFloor]);

  const searchResults = useMemo(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      return currentFloorRooms;
    }
    return searchRooms(trimmed).slice(0, 18);
  }, [searchQuery, currentFloorRooms]);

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

  const stairOptions = useMemo<IndoorGateOption[]>(() => {
    const sourceList =
      currentFloor === 'floor3' ? BUILDING_B_FLOOR3_START_LIST : BUILDING_B_STAIR_LIST;
    return sourceList.map((s) => ({
      id: s.id,
      shortLabel: s.shortLabel,
      name: s.name,
      groundPoint: s.masterPoint,
      upperPoint: s.masterPoint,
      stairsHint: s.shortLabel,
    }));
  }, [currentFloor]);

  const isUpperFloor = currentFloor !== 'ground';
  const isFloor3 = currentFloor === 'floor3';
  const isQr1WalkToStairStage =
    qr1DescentPhase === 'walk_to_stair' &&
    selectedRoom !== null &&
    selectedRoom.floor !== 'floor3' &&
    currentFloor === 'floor3';
  const descentStairRoom: RoomBInfo | null = useMemo(() => {
    if (!isQr1WalkToStairStage) return null;
    return TOA_B_ROOMS[FLOOR3_STAIR_ROOM_ID[descentStair]] ?? TOA_B_ROOMS['b_3_ct1'];
  }, [isQr1WalkToStairStage, descentStair]);

  const isSelectedRoomUpperFloor = selectedRoom ? selectedRoom.floor !== 'ground' : isUpperFloor;
  const entryGateInfo = BUILDING_B_GATES[entryGate];
  const effectiveUpperStart: BuildingBUpperStartId =
    !isFloor3 && activeStair === 'QR1' ? 'CT1' : activeStair;
  const activeStairInfo = BUILDING_B_STAIRS[effectiveUpperStart];
  const isStartingFromQr1 = isFloor3 && effectiveUpperStart === 'QR1';
  const activeStartPart = isSelectedRoomUpperFloor
    ? activeStairInfo.primaryPart
    : entryGateInfo.primaryPart;
  const isCrossWing = selectedRoom ? activeStartPart !== selectedRoom.part : false;
  const isRouteVisibleInActiveView =
    isQr1WalkToStairStage || (selectedRoom !== null && selectedRoom.floor === currentFloor);

  const handleSelectRoom = useCallback(
    (room: RoomBInfo) => {
      const shouldStartQr1FloorDescent =
        room.floor !== 'floor3' &&
        (activeStair === 'QR1' ||
          (originFromQr1 &&
            (qr1DescentPhase !== 'arrived_target_floor' || currentFloor === 'floor3')));

      setSelectedRoomId(room.id);
      setIsSearchOpen(false);
      setIsFloorMenuOpen(false);
      setSearchQuery('');
      handleRecenter();
      setSimProgress(0.12);
      setIsPlaying(false);

      if (shouldStartQr1FloorDescent) {
        // Stage 1: Stay on Floor 3 and route from QR 1 to nearest staircase CT1 first
        setCurrentFloor('floor3');
        setActiveStair('QR1');
        setDescentStair('CT1');
        setQr1DescentPhase('walk_to_stair');
        setShowDescentModal(false);
        return;
      }

      if (room.floor === 'floor3') {
        setQr1DescentPhase('none');
        setCurrentFloor('floor3');
        setActiveStair((prev) =>
          originFromQr1 || prev === 'QR1'
            ? 'QR1'
            : hasPinnedStart
              ? prev
              : resolveNearestStair(room.nearestStairs)
        );
        return;
      }

      setCurrentFloor(room.floor);
      if (room.floor !== 'ground') {
        if (originFromQr1) {
          setActiveStair(descentStair);
        } else if (!hasPinnedStart) {
          setActiveStair(resolveNearestStair(room.nearestStairs));
        }
      } else if (originFromQr1) {
        setEntryGate(STAIR_TO_GROUND_GATE[descentStair]);
      }
    },
    [handleRecenter, originFromQr1, activeStair, qr1DescentPhase, currentFloor, descentStair, hasPinnedStart]
  );

  const handleConfirmDescended = useCallback(
    (chosenStair: BuildingBDescentStairId) => {
      if (!selectedRoom) return;
      setDescentStair(chosenStair);
      setShowDescentModal(false);
      setQr1DescentPhase('arrived_target_floor');
      setCurrentFloor(selectedRoom.floor);
      if (selectedRoom.floor === 'ground') {
        setEntryGate(STAIR_TO_GROUND_GATE[chosenStair]);
      } else {
        setActiveStair(chosenStair);
      }
      handleRecenter();
      setSimProgress(0.12);
      setIsPlaying(false);
    },
    [selectedRoom, handleRecenter]
  );

  const handleSelectRoomById = useCallback(
    (roomId: string) => {
      const target = TOA_B_ROOMS[roomId];
      if (target) handleSelectRoom(target);
    },
    [handleSelectRoom]
  );

  const handleSwitchEntryGate = useCallback(
    (nextGate: BuildingBGateId) => {
      setEntryGate(nextGate);
      setActiveStair(resolveNearestStair(BUILDING_B_GATES[nextGate].stairsCode));
      setHasPinnedStart(true);
      setSimProgress(0.1);
      setIsPlaying(false);
    },
    []
  );

  const handleSwitchStartStair = useCallback(
    (nextStair: BuildingBUpperStartId) => {
      setActiveStair(nextStair);
      setHasPinnedStart(true);
      setSimProgress(0.1);
      setIsPlaying(false);
    },
    []
  );

  // Unified L-shape corridor routing across all 3 wings without clipping any room
  const routeTargetRoom: RoomBInfo | null = isQr1WalkToStairStage
    ? descentStairRoom
    : selectedRoom;

  const routeWaypoints: Point[] = useMemo(() => {
    if (!routeTargetRoom || routeTargetRoom.floor !== currentFloor) {
      return [];
    }

    const targetRect = getUnifiedRoomRect(routeTargetRoom);
    const door = targetRect.door;

    // Already at the selected staircase -> no redundant out-and-back detour
    if (
      isUpperFloor &&
      effectiveUpperStart !== 'QR1' &&
      routeTargetRoom.category === 'stairs' &&
      routeTargetRoom.code === effectiveUpperStart
    ) {
      return [];
    }

    const startPt = isUpperFloor
      ? BUILDING_B_STAIRS[effectiveUpperStart].masterPoint
      : BUILDING_B_GATES[entryGate].masterPoint;
    const startsOnEastSpine = isUpperFloor
      ? BUILDING_B_STAIRS[effectiveUpperStart].onEastSpine
      : entryGate === 'gate3_north_east';

    // Short direct vestibule route: CT2 -> WC (no detour down to SPINE_Y)
    if (isUpperFloor && effectiveUpperStart === 'CT2' && routeTargetRoom.category === 'restroom') {
      return [
        startPt,
        { x: startPt.x, y: 136 },
        { x: VESTIBULE_X, y: 136 },
        { x: VESTIBULE_X, y: door.y },
        { x: door.x, y: door.y },
      ];
    }

    const pts: Point[] = [startPt];
    const pushUnique = (pt: Point) => {
      const last = pts[pts.length - 1];
      if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) > 0.5) {
        pts.push(pt);
      }
    };

    // Step 1: Move from start gate/stair/QR1 onto the main corridor spine
    if (startsOnEastSpine) {
      pushUnique({ x: EAST_SPINE_X, y: startPt.y });
    } else {
      if (Math.abs(startPt.y - SPINE_Y) > 2) {
        pushUnique({ x: startPt.x, y: SPINE_Y });
      }
    }

    // Step 2: Travel along L-shape corridor to the target room's entrance
    if (routeTargetRoom.part === 'part3') {
      if (!startsOnEastSpine) {
        pushUnique({ x: EAST_SPINE_X, y: SPINE_Y });
      }
      pushUnique({ x: EAST_SPINE_X, y: door.y });
      if (Math.abs(door.x - EAST_SPINE_X) > 2) {
        pushUnique({ x: door.x, y: door.y });
      }
    } else if (routeTargetRoom.category === 'restroom') {
      // WC sits above B.x03 and left of CT2 -> enter via open vestibule x = 485
      if (startsOnEastSpine) {
        pushUnique({ x: EAST_SPINE_X, y: SPINE_Y });
      }
      pushUnique({ x: VESTIBULE_X, y: SPINE_Y });
      pushUnique({ x: VESTIBULE_X, y: door.y });
      pushUnique({ x: door.x, y: door.y });
    } else if (routeTargetRoom.code === 'CT2') {
      if (startsOnEastSpine) {
        pushUnique({ x: EAST_SPINE_X, y: SPINE_Y });
      }
      pushUnique({ x: door.x, y: SPINE_Y });
      pushUnique({ x: door.x, y: door.y });
    } else {
      if (startsOnEastSpine) {
        pushUnique({ x: EAST_SPINE_X, y: SPINE_Y });
      }
      pushUnique({ x: door.x, y: SPINE_Y });
      pushUnique({ x: door.x, y: door.y });
    }

    return pts;
  }, [currentFloor, routeTargetRoom, entryGate, effectiveUpperStart, isUpperFloor]);

  const isCustomUpperStair =
    isUpperFloor &&
    effectiveUpperStart !== 'QR1' &&
    routeTargetRoom !== null &&
    effectiveUpperStart !== resolveNearestStair(routeTargetRoom.nearestStairs);

  const totalRouteMeters = useMemo(() => {
    if (!routeTargetRoom) return 0;
    if ((isStartingFromQr1 || isQr1WalkToStairStage || isCustomUpperStair) && routeWaypoints.length >= 2) {
      return computePolylineMeters(routeWaypoints);
    }
    const crossWingExtra = isCrossWing ? 36 : 0;
    return Math.max(routeTargetRoom.estimatedDistanceMeters, 10) + crossWingExtra;
  }, [routeTargetRoom, isStartingFromQr1, isQr1WalkToStairStage, isCustomUpperStair, routeWaypoints, isCrossWing]);

  const remainingMeters = useMemo(() => {
    return Math.max(0, Math.round(totalRouteMeters * (1 - simProgress)));
  }, [totalRouteMeters, simProgress]);

  const etaMinutes = useMemo(() => {
    if (!routeTargetRoom) return 0;
    if (isStartingFromQr1 || isQr1WalkToStairStage || isCustomUpperStair) {
      const remainingSeconds = (totalRouteMeters / 1.15) * (1 - simProgress);
      return Math.max(1, Math.ceil(remainingSeconds / 60));
    }
    const crossWingExtraSec = isCrossWing ? 42 : 0;
    const remainingSeconds =
      (routeTargetRoom.walkingSeconds + crossWingExtraSec) * (1 - simProgress);
    return Math.max(1, Math.ceil(remainingSeconds / 60));
  }, [routeTargetRoom, isStartingFromQr1, isQr1WalkToStairStage, isCustomUpperStair, totalRouteMeters, simProgress, isCrossWing]);

  const routeTrack = useMemo(
    () => splitPolyline2D(routeWaypoints, simProgress),
    [routeWaypoints, simProgress]
  );

  const [simProgressInitialized] = useState<boolean>(() => {
    return autoStartLiveMode === 'simulator';
  });

  useEffect(() => {
    if (!simProgressInitialized) return;
    const timer = window.setTimeout(() => {
      setSimProgress(0.04);
      setIsPlaying(true);
    }, 60);
    return () => window.clearTimeout(timer);
  }, [simProgressInitialized]);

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
          if (isQr1WalkToStairStage) {
            window.setTimeout(() => setShowDescentModal(true), 280);
          }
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
  }, [isPlaying, totalRouteMeters, isQr1WalkToStairStage]);

  const handlePrimaryNavigationCta = () => {
    if (!selectedRoom) {
      setIsSearchOpen(true);
      return;
    }
    if (!isRouteVisibleInActiveView) {
      setCurrentFloor(selectedRoom.floor);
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

  const activeSteps = useMemo(() => {
    if (!selectedRoom) return [];
    if (isQr1WalkToStairStage) {
      return buildQr1WalkToStairDirections(descentStair, selectedRoom);
    }
    if (isStartingFromQr1) {
      return buildQr1Floor3Directions(selectedRoom);
    }
    const baseSteps =
      !isUpperFloor && isCrossWing
        ? selectedRoom.directions.fromGroundGate
        : isUpperFloor &&
            effectiveUpperStart !== 'QR1' &&
            effectiveUpperStart !== resolveNearestStair(selectedRoom.nearestStairs)
          ? buildFromStairDirections(activeStairInfo, selectedRoom)
          : selectedRoom.directions.fromNearestStairs;
    if (originFromQr1 && selectedRoom.floor !== 'floor3') {
      return [
        `Đã xuống Cầu Thang ${descentStair} tới ${FLOOR_INFO[selectedRoom.floor].label} (từ QR 1 trước B.301A).`,
        ...baseSteps,
      ];
    }
    return baseSteps;
  }, [
    isQr1WalkToStairStage,
    descentStair,
    isStartingFromQr1,
    isUpperFloor,
    isCrossWing,
    effectiveUpperStart,
    activeStairInfo,
    selectedRoom,
    originFromQr1,
  ]);

  const selectedRect = routeTargetRoom ? getUnifiedRoomRect(routeTargetRoom) : null;

  return (
    <div className="relative w-full h-[100dvh] sm:h-full overflow-hidden bg-[#FAF7F2] text-[#1A1817] select-none font-sans">
      {/* LAYER 0: FULL-BLEED UNIFIED L-SHAPE 2D FLOORPLAN */}
      <div
        className={`absolute inset-0 w-full h-full touch-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        {...bindHandlers}
        onClick={() => {
          if (isFloorMenuOpen) setIsFloorMenuOpen(false);
        }}
      >
        {/* Warm Architectural Drafting Grid */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 600 1000"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <pattern id="draftGridB" width="32" height="32" patternUnits="userSpaceOnUse">
              <path
                d="M 32 0 L 0 0 0 32"
                fill="none"
                stroke="#EAE3D8"
                strokeWidth="0.9"
              />
            </pattern>
          </defs>
          <rect width="600" height="1000" fill="#FAF7F2" />
          <rect width="600" height="1000" fill="url(#draftGridB)" />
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
                viewBox="0 0 1012 650"
                className="w-full h-full max-w-full max-h-full overflow-visible"
                style={{
                  filter: 'drop-shadow(0 12px 22px rgba(74, 69, 64, 0.16))',
                }}
              >
                <defs>
                  <pattern
                    id="stairStripesB"
                    width="8"
                    height="8"
                    patternUnits="userSpaceOnUse"
                  >
                    <rect width="8" height="8" fill="#605B55" />
                    <line
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="8"
                      stroke="#48443F"
                      strokeWidth="3"
                    />
                  </pattern>
                  <filter id="pinShadowB" x="-40%" y="-20%" width="180%" height="180%">
                    <feDropShadow
                      dx="0"
                      dy="3"
                      stdDeviation="2.5"
                      floodColor="#1A1817"
                      floodOpacity="0.28"
                    />
                  </filter>
                </defs>

                {/* UNIFIED L-SHAPE BUILDING B SHELL (Part 1 + Part 2 + Part 3 stitched seamlessly) */}
                <path
                  d="M 14 94 L 404 94 L 404 34 L 986 34 L 986 634 L 826 634 L 826 254 L 14 254 Z"
                  fill="#F3EFEA"
                  stroke="#4A4540"
                  strokeWidth="4.5"
                  strokeLinejoin="round"
                />

                {/* Subtle Wing Orientation Labels in Corridor */}
                <text
                  x="112"
                  y="240"
                  fill="#8E867D"
                  fontSize="10"
                  fontWeight="800"
                  letterSpacing="1.6"
                  textAnchor="middle"
                  pointerEvents="none"
                >
                  HÀNH LANG NAM
                </text>
                <text
                  x="660"
                  y="240"
                  fill="#8E867D"
                  fontSize="10"
                  fontWeight="800"
                  letterSpacing="1.6"
                  textAnchor="middle"
                  pointerEvents="none"
                >
                  HÀNH LANG BẮC
                </text>
                <text
                  x="844"
                  y="400"
                  fill="#8E867D"
                  fontSize="9.5"
                  fontWeight="800"
                  letterSpacing="1.5"
                  textAnchor="middle"
                  transform="rotate(-90 844 400)"
                  pointerEvents="none"
                >
                  HÀNH LANG ĐÔNG
                </text>

                {/* Render All 18 Rooms & Facilities Across All 3 Stitched Wings */}
                {currentFloorRooms.map((room) => {
                  const isSelected = isQr1WalkToStairStage
                    ? descentStairRoom?.id === room.id
                    : room.id === selectedRoomId;
                  const rect = getUnifiedRoomRect(room);
                  const { x, y, width, height, door, doorOrientation } = rect;
                  const isStairs = room.category === 'stairs';
                  const isWc = room.category === 'restroom';
                  const isOffice = room.category === 'office';

                  const fillColor = isStairs
                    ? 'url(#stairStripesB)'
                    : isSelected
                      ? '#FDE6C4'
                      : isWc
                        ? '#B5C2C9'
                        : isOffice
                          ? '#DFC99F'
                          : '#FAF2E6';

                  const isWideLeftBlock = width >= 160;
                  const isNarrowVertical = width <= 75 && height >= 100;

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
                        rx={isStairs ? 5 : 3}
                        fill={fillColor}
                        stroke={isSelected ? '#0F4C5C' : '#4A4540'}
                        strokeWidth={isSelected ? 3.5 : 2.5}
                        strokeDasharray={isSelected ? '6,3' : undefined}
                        className="transition-colors duration-200"
                      />

                      {/* Door opening gap on corridor wall */}
                      {!isStairs &&
                        (doorOrientation === 'bottom' ? (
                          <line
                            x1={door.x - 14}
                            y1={door.y}
                            x2={door.x + 14}
                            y2={door.y}
                            stroke="#F3EFEA"
                            strokeWidth="5"
                          />
                        ) : (
                          <line
                            x1={door.x}
                            y1={door.y - 14}
                            x2={door.x}
                            y2={door.y + 14}
                            stroke="#F3EFEA"
                            strokeWidth="5"
                          />
                        ))}

                      {/* Staircase Zigzag Icon + Code */}
                      {isStairs &&
                        (height < 55 ? (
                          <g
                            transform={`translate(${x + width / 2}, ${y + height / 2})`}
                            pointerEvents="none"
                          >
                            <path
                              d="M -28 7 L -21 7 L -21 2 L -14 2 L -14 -3 L -7 -3 L -7 -8 L -1 -8"
                              fill="none"
                              stroke="#FFFFFF"
                              strokeWidth="2.4"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            <text
                              x="19"
                              y="4.5"
                              fill="#FFFFFF"
                              fontSize="12"
                              fontWeight="800"
                              textAnchor="middle"
                            >
                              {room.code}
                            </text>
                          </g>
                        ) : (
                          <g
                            transform={`translate(${x + width / 2}, ${y + height / 2})`}
                            pointerEvents="none"
                          >
                            <path
                              d={
                                width < 60
                                  ? 'M -10 6 L -4 6 L -4 0 L 2 0 L 2 -6 L 8 -6'
                                  : 'M -14 8 L -7 8 L -7 2 L 0 2 L 0 -4 L 7 -4 L 7 -10 L 14 -10'
                              }
                              fill="none"
                              stroke="#FFFFFF"
                              strokeWidth="2.4"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            <text
                              x="0"
                              y="22"
                              fill="#FFFFFF"
                              fontSize={width < 50 ? '9.5' : '11'}
                              fontWeight="800"
                              textAnchor="middle"
                            >
                              {room.code}
                            </text>
                          </g>
                        ))}

                      {/* Room / Office / WC Typography */}
                      {!isStairs && (
                        <g pointerEvents="none">
                          <text
                            x={x + width / 2}
                            y={
                              isWideLeftBlock
                                ? y + height / 2 - 4
                                : y + height / 2 + 4
                            }
                            fill="#1A1817"
                            fontSize={
                              isWideLeftBlock
                                ? '15'
                                : isNarrowVertical
                                  ? '12.5'
                                  : '13.5'
                            }
                            fontWeight="800"
                            textAnchor="middle"
                          >
                            {room.code}
                          </text>
                          {isWideLeftBlock && (
                            <text
                              x={x + width / 2}
                              y={y + height / 2 + 15}
                              fill="#4A4540"
                              fontSize="10.5"
                              fontWeight="700"
                              textAnchor="middle"
                            >
                              {room.name.length > 22
                                ? `${room.name.slice(0, 22)}…`
                                : room.name}
                            </text>
                          )}
                        </g>
                      )}
                    </g>
                  );
                })}

                {/* Clickable Start Markers: Gates on Ground Floor, Staircases (+ QR 1 on Floor 3) on Upper Floors */}
                {isUpperFloor
                  ? (isFloor3 ? BUILDING_B_FLOOR3_START_LIST : BUILDING_B_STAIR_LIST).map((stair) => {
                      const isCurrentStair = effectiveUpperStart === stair.id;
                      const isQr1 = stair.id === 'QR1';
                      const anchorX = stair.masterPoint.x;
                      const anchorY = stair.id === 'CT2' ? SPINE_Y + 18 : stair.masterPoint.y;
                      const badgeX = isQr1
                        ? 148
                        : stair.onEastSpine
                          ? stair.masterPoint.x - 58
                          : stair.masterPoint.x;
                      const badgeY = isQr1
                        ? SPINE_Y + 42
                        : stair.id === 'CT3'
                          ? stair.masterPoint.y + 8
                          : stair.id === 'CT4'
                            ? stair.masterPoint.y
                            : SPINE_Y + 42;
                      const activeBg = isQr1 ? '#1D4ED8' : '#0F4C5C';
                      const borderStroke = isQr1 ? '#1D4ED8' : '#0F4C5C';
                      const pillWidth = isQr1 ? 68 : 60;
                      return (
                        <g
                          key={`unified-stair-${stair.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSwitchStartStair(stair.id);
                          }}
                          className="cursor-pointer"
                        >
                          <line
                            x1={anchorX}
                            y1={anchorY}
                            x2={badgeX}
                            y2={stair.onEastSpine ? badgeY : badgeY - 12}
                            stroke={isCurrentStair ? borderStroke : '#94A3B8'}
                            strokeWidth="2"
                            strokeDasharray="4 3"
                          />
                          {isQr1 && (
                            <circle
                              cx={anchorX}
                              cy={anchorY}
                              r={isCurrentStair ? 11 : 8.5}
                              fill={isCurrentStair ? 'rgba(29, 78, 216, 0.18)' : 'rgba(29, 78, 216, 0.1)'}
                              stroke={isCurrentStair ? '#2563EB' : '#60A5FA'}
                              strokeWidth="1.5"
                            />
                          )}
                          <circle
                            cx={anchorX}
                            cy={anchorY}
                            r={isQr1 ? 5.5 : 5}
                            fill={isCurrentStair ? activeBg : '#FFFFFF'}
                            stroke={borderStroke}
                            strokeWidth="2"
                          />
                          {isQr1 && (
                            <circle
                              cx={anchorX}
                              cy={anchorY}
                              r="2"
                              fill={isCurrentStair ? '#FFFFFF' : '#1D4ED8'}
                            />
                          )}
                          <rect
                            x={badgeX - pillWidth / 2}
                            y={badgeY - 12}
                            width={pillWidth}
                            height="24"
                            rx="12"
                            fill={isCurrentStair ? activeBg : '#FFFFFF'}
                            stroke={borderStroke}
                            strokeWidth="1.8"
                          />
                          <text
                            x={badgeX}
                            y={badgeY + 4}
                            fill={isCurrentStair ? '#FFFFFF' : borderStroke}
                            fontSize="10.5"
                            fontWeight="800"
                            textAnchor="middle"
                          >
                            {stair.shortLabel}
                          </text>
                        </g>
                      );
                    })
                  : BUILDING_B_GATE_LIST.map((gate) => {
                      const isCurrentGate = entryGate === gate.id;
                      const badgeX =
                        gate.id === 'gate3_north_east'
                          ? gate.masterPoint.x - 58
                          : gate.masterPoint.x;
                      const badgeY =
                        gate.id === 'gate3_north_east'
                          ? gate.masterPoint.y + 62
                          : SPINE_Y + 46;
                      return (
                        <g
                          key={`unified-gate-${gate.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSwitchEntryGate(gate.id);
                          }}
                          className="cursor-pointer"
                        >
                          <line
                            x1={gate.masterPoint.x}
                            y1={gate.masterPoint.y}
                            x2={badgeX}
                            y2={badgeY - 12}
                            stroke={isCurrentGate ? '#0F4C5C' : '#8E867D'}
                            strokeWidth="2.2"
                            strokeDasharray="4 3"
                          />
                          <circle
                            cx={gate.masterPoint.x}
                            cy={gate.masterPoint.y}
                            r="5.5"
                            fill={isCurrentGate ? '#0F4C5C' : '#FFFFFF'}
                            stroke="#0F4C5C"
                            strokeWidth="2"
                          />
                          <rect
                            x={badgeX - 46}
                            y={badgeY - 12}
                            width="92"
                            height="26"
                            rx="13"
                            fill={isCurrentGate ? '#0F4C5C' : '#FFFFFF'}
                            stroke="#0F4C5C"
                            strokeWidth="2"
                          />
                          <text
                            x={badgeX}
                            y={badgeY + 5}
                            fill={isCurrentGate ? '#FFFFFF' : '#0F4C5C'}
                            fontSize="11"
                            fontWeight="800"
                            textAnchor="middle"
                          >
                            {gate.shortLabel.toUpperCase()}
                          </text>
                        </g>
                      );
                    })}

                {/* Route Overlay + Animated Walking Puck + Red Destination Pin */}
                {isRouteVisibleInActiveView && selectedRect && routeWaypoints.length >= 2 && (
                  <g pointerEvents="none">
                    <path
                      d={routeWaypoints
                        .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
                        .join(' ')}
                      fill="none"
                      stroke="#0F4C5C"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity="0.3"
                    />

                    <IndoorLiveTrackingLayer
                      visible
                      completedPathD={routeTrack.completedPathD}
                      remainingPathD={routeTrack.remainingPathD}
                      userPoint={{ x: routeTrack.pose.x, y: routeTrack.pose.y }}
                      headingDeg={routeTrack.pose.tangentSvgAngleDeg}
                      isWalkingWrongWay={false}
                      scale={0.95}
                    />

                    {/* Red Destination Pin on Selected Room */}
                    <g
                      transform={`translate(${selectedRect.x + selectedRect.width / 2}, ${
                        selectedRect.y + Math.min(34, selectedRect.height * 0.4)
                      })`}
                      filter="url(#pinShadowB)"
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
            <div className="relative max-w-full max-h-[60vh] rounded-2xl overflow-hidden shadow-2xl border-2 border-white bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={MASTER_FLOOR_IMAGE}
                alt="Bản vẽ gốc tổng thể Tòa B"
                className="max-h-[58vh] w-auto object-contain block"
              />
            </div>
          )}
        </div>
      </div>

      {/* UNIFIED NON-OVERLAPPING WARM MINIMALIST 2D CHROME */}
      <Indoor2DChrome
        buildingLabel="Tòa B"
        roomCode={selectedRoom ? selectedRoom.code : 'QR 1 • Trước B.301A'}
        roomName={
          !selectedRoom
            ? 'Bạn đang ở QR 1 (Trước B.301A)'
            : isQr1WalkToStairStage
              ? `Chặng 1/2: Đến Cầu Thang ${descentStair} → Xuống ${selectedRoom.floorLabel}`
              : selectedRoom.name
        }
        shortBadge={selectedRoom ? selectedRoom.shortBadge : 'QR 1'}
        hasSelectedRoom={selectedRoom !== null}
        emptyPromptText="Chưa chọn phòng • Chạm phòng trên bản đồ hoặc bấm Tìm phòng"
        floorLabel={FLOOR_INFO[currentFloor].label}
        floorShortLabel={
          !selectedRoom
            ? FLOOR_INFO[currentFloor].code
            : isQr1WalkToStairStage
              ? `T3 → ${FLOOR_INFO[selectedRoom.floor].code}`
              : FLOOR_INFO[selectedRoom.floor].code
        }
        nearestAccess={
          !selectedRoom
            ? 'Điểm xuất phát QR 1 (Tầng 3)'
            : isQr1WalkToStairStage
              ? `Từ QR 1 → ${descentStair} (Xuống ${selectedRoom.floorLabel})`
              : isSelectedRoomUpperFloor
                ? isStartingFromQr1
                  ? 'Từ QR 1 (Trước B.301A)'
                  : `Từ ${activeStairInfo.shortLabel} • Gần ${selectedRoom.nearestStairs}`
                : `${entryGateInfo.shortLabel} • Gần ${selectedRoom.nearestStairs}`
        }
        description={
          !selectedRoom
            ? 'Bạn đang đứng tại điểm QR 1 ngay trước cửa Trung tâm Thông tin – Thư viện B.301A (Tầng 3 • Tòa B). Chạm trực tiếp vào phòng trên sơ đồ hoặc bấm Tìm phòng để xem đường đi.'
            : isQr1WalkToStairStage
              ? `Đích đến ${selectedRoom.code} (${selectedRoom.name}) nằm ở ${selectedRoom.floorLabel}. Trước tiên hãy đi từ QR 1 tới Cầu Thang ${descentStair} ngay cạnh B.301A, sau đó bấm "Tiếp tục • Xuống ${selectedRoom.floorLabel}".`
              : selectedRoom.description
        }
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
          if (fk === 'floor3' && originFromQr1) {
            setActiveStair('QR1');
          } else if (fk !== 'floor3' && activeStair === 'QR1') {
            setActiveStair('CT1');
          }
          if (selectedRoom && fk !== selectedRoom.floor) {
            setIsPlaying(false);
          }
          handleRecenter();
        }}
        gates={isUpperFloor ? stairOptions : gateOptions}
        activeGateId={isUpperFloor ? effectiveUpperStart : entryGate}
        gateSectionTitle={
          isFloor3
            ? 'Điểm xuất phát (QR 1 / Cầu thang)'
            : isUpperFloor
              ? 'Điểm xuất phát (Cầu thang)'
              : 'Chọn cổng bạn đi vào'
        }
        onSelectGate={(id) => {
          if (isUpperFloor) {
            handleSwitchStartStair(id as BuildingBUpperStartId);
          } else {
            handleSwitchEntryGate(id as BuildingBGateId);
          }
        }}
        viewMode={viewMode}
        onToggleViewMode={() => setViewMode((prev) => (prev === 'vector' ? 'image' : 'vector'))}
        originalImageLabel="Bản vẽ gốc Tòa B"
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
        selectedRoomId={selectedRoomId ?? ''}
        onSelectRoomId={handleSelectRoomById}
        quickFloorRooms={currentFloorRooms
          .filter((r) => r.category !== 'stairs')
          .map((r) => ({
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
        hasArrived={
          selectedRoom !== null && !isQr1WalkToStairStage && simProgress >= 0.96
        }
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        onRecenter={handleRecenter}
        onClose={onClose}
        extraFooterAction={
          isQr1WalkToStairStage && selectedRoom ? (
            <button
              type="button"
              onClick={() => setShowDescentModal(true)}
              className="h-9 px-2.5 rounded-xl bg-[#1A63EB] hover:bg-[#1554CC] text-white font-bold text-[11px] flex items-center justify-center gap-1 shadow-sm transition cursor-pointer active:scale-[0.98]"
            >
              <span className="truncate">Tiếp tục • Xuống {selectedRoom.floorLabel} →</span>
            </button>
          ) : undefined
        }
        extraHeaderPill={
          isQr1WalkToStairStage && selectedRoom ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowDescentModal(true);
              }}
              className="h-8 bg-[#1A63EB] hover:bg-[#1554CC] text-white rounded-full px-3 text-[11px] font-bold shadow-sm flex items-center gap-1 active:scale-95 transition cursor-pointer"
              title="Mở hướng dẫn đi xuống tầng"
            >
              <span>Xuống {selectedRoom.floorLabel} ({selectedRoom.code}) →</span>
            </button>
          ) : selectedRoom && !isRouteVisibleInActiveView ? (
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
              <span>
                Về đích {selectedRoom.code} ({selectedRoom.floorLabel})
              </span>
            </button>
          ) : null
        }
      />

      {/* 2-Step Floor Descent Modal (Tầng 3 QR 1 -> Chọn cầu thang -> Animation đi xuống -> Mở tầng đích) */}
      <BuildingBFloorDescentModal
        isOpen={showDescentModal}
        targetRoom={selectedRoom}
        initialStair={descentStair}
        onSelectStairChange={(nextStair) => setDescentStair(nextStair)}
        onConfirmDescended={handleConfirmDescended}
        onCancel={() => setShowDescentModal(false)}
      />
    </div>
  );
}
