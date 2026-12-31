'use client';

import React, { useEffect, useState, Suspense } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { CampusMaquetteScene } from '@/components/canvas/CampusMaquetteScene';
import { TopSearchBar } from '@/components/ui/TopSearchBar';
import { StepBottomSheet } from '@/components/ui/StepBottomSheet';
import { DailyScheduleTimeline } from '@/components/ui/DailyScheduleTimeline';
import { ActionLauncher } from '@/components/ui/ActionLauncher';
import { BuildingProfileSheet } from '@/components/ui/BuildingProfileSheet';
import { CampusAnnouncementBanner } from '@/components/ui/CampusAnnouncementBanner';
import { PwaInstallPrompt } from '@/components/ui/PwaInstallPrompt';
import { CampusSplashLoader } from '@/components/ui/CampusSplashLoader';
import { useCampusOpsStore } from '@/store/useCampusOpsStore';
import { trackTelemetry } from '@/lib/telemetry/client';
import { normalizeBuildingARoomCode } from '@/data/buildingA2dData';
import { BuildingBGateId } from '@/data/buildingB2dData';
import { normalizeBuildingCRoomCode } from '@/data/buildingC2dData';
import { normalizeBuildingDRoomCode } from '@/data/buildingD2dData';
import { normalizeBuildingERoomCode } from '@/data/buildingE2dData';
import { normalizeBuildingFRoomCode } from '@/data/buildingF2dData';
import { useNavigationStore } from '@/store/useNavigationStore';
import { useLiveNavStore } from '@/store/useLiveNavStore';
import { useTwinStore } from '@/store/useTwinStore';
import { getIosGlassClass, useEnvironmentStore } from '@/store/useEnvironmentStore';
import { MOCK_QR_NODES } from '@/data/mockNavigationData';
import {
  buildCs1OutdoorRoute,
  CS1_BUILDING_ENTRANCES,
  getQrOutdoorStartPoint,
  isQr1AtB301A,
  normalizeBuildingBRoomCode,
} from '@/data/cs1OutdoorRouting';
import { matchRoomFromCatalog } from '@/lib/ai/roomMatcher';

// Lazy-loaded heavy on-demand 3D/2D/AI/AR & Digital Twin NOC chunks (keeps initial bundle fast)
const CampusCS3Scene = dynamic(
  () => import('@/components/canvas/CampusCS3Scene').then((m) => m.CampusCS3Scene),
  { ssr: false }
);
const FloorClimbTransitionModal = dynamic(
  () => import('@/components/ui/FloorClimbTransitionModal').then((m) => m.FloorClimbTransitionModal),
  { ssr: false }
);
const AiCopilotDrawer = dynamic(
  () => import('@/components/ui/AiCopilotDrawer').then((m) => m.AiCopilotDrawer),
  { ssr: false }
);
const ScheduleScannerModal = dynamic(
  () => import('@/components/ui/ScheduleScannerModal').then((m) => m.ScheduleScannerModal),
  { ssr: false }
);
const AiWhereAmIModal = dynamic(
  () => import('@/components/ui/AiWhereAmIModal').then((m) => m.AiWhereAmIModal),
  { ssr: false }
);
const AiGuidedTourBar = dynamic(
  () => import('@/components/ui/AiGuidedTourBar').then((m) => m.AiGuidedTourBar),
  { ssr: false }
);
const AiSwarmCursorsOverlay = dynamic(
  () => import('@/components/ui/AiSwarmCursorsOverlay').then((m) => m.AiSwarmCursorsOverlay),
  { ssr: false }
);
const WebArCompassModal = dynamic(
  () => import('@/components/ui/WebArCompassModal').then((m) => m.WebArCompassModal),
  { ssr: false }
);
const LiveNavigationController = dynamic(
  () =>
    import('@/components/navigation/LiveNavigationController').then(
      (m) => m.LiveNavigationController
    ),
  { ssr: false }
);
const LiveNavigationHUD = dynamic(
  () => import('@/components/navigation/LiveNavigationHUD').then((m) => m.LiveNavigationHUD),
  { ssr: false }
);
const StudentFeedbackModal = dynamic(
  () => import('@/components/ui/StudentFeedbackModal').then((m) => m.StudentFeedbackModal),
  { ssr: false }
);
const UthLiveNewsModal = dynamic(
  () => import('@/components/ui/UthLiveNewsModal').then((m) => m.UthLiveNewsModal),
  { ssr: false }
);
const CanteenMenuModal = dynamic(
  () => import('@/components/ui/CanteenMenuModal').then((m) => m.CanteenMenuModal),
  { ssr: false }
);
const GpaPlannerModal = dynamic(
  () => import('@/components/ui/GpaPlannerModal').then((m) => m.GpaPlannerModal),
  { ssr: false }
);

// 2D Indoor Building Navigators (downloaded only when user opens that building's 2D map)
const Building2DNavigator = dynamic(
  () => import('@/components/navigation2d/Building2DNavigator').then((m) => m.Building2DNavigator),
  { ssr: false }
);
const BuildingA2DNavigator = dynamic(
  () => import('@/components/navigation2d/BuildingA2DNavigator').then((m) => m.BuildingA2DNavigator),
  { ssr: false }
);
const BuildingB2DNavigator = dynamic(
  () => import('@/components/navigation2d/BuildingB2DNavigator').then((m) => m.BuildingB2DNavigator),
  { ssr: false }
);
const BuildingC2DNavigator = dynamic(
  () => import('@/components/navigation2d/BuildingC2DNavigator').then((m) => m.BuildingC2DNavigator),
  { ssr: false }
);
const BuildingD2DNavigator = dynamic(
  () => import('@/components/navigation2d/BuildingD2DNavigator').then((m) => m.BuildingD2DNavigator),
  { ssr: false }
);
const BuildingE2DNavigator = dynamic(
  () => import('@/components/navigation2d/BuildingE2DNavigator').then((m) => m.BuildingE2DNavigator),
  { ssr: false }
);
const BuildingF2DNavigator = dynamic(
  () => import('@/components/navigation2d/BuildingF2DNavigator').then((m) => m.BuildingF2DNavigator),
  { ssr: false }
);

// Digital Twin NOC Overlays (downloaded only when user activates WiFi Twin)
const TopCommandBar = dynamic(
  () => import('@/components/hud/TopCommandBar').then((m) => m.TopCommandBar),
  { ssr: false }
);
const LayerFloatingPills = dynamic(
  () => import('@/components/hud/LayerFloatingPills').then((m) => m.LayerFloatingPills),
  { ssr: false }
);
const LeftAnalyticsDock = dynamic(
  () => import('@/components/hud/LeftAnalyticsDock').then((m) => m.LeftAnalyticsDock),
  { ssr: false }
);
const RightInspectorDock = dynamic(
  () => import('@/components/hud/RightInspectorDock').then((m) => m.RightInspectorDock),
  { ssr: false }
);
const BottomTimelineBar = dynamic(
  () => import('@/components/hud/BottomTimelineBar').then((m) => m.BottomTimelineBar),
  { ssr: false }
);
const CompareModalDrawer = dynamic(
  () => import('@/components/hud/CompareModalDrawer').then((m) => m.CompareModalDrawer),
  { ssr: false }
);
const AiNocAdvisorPanel = dynamic(
  () => import('@/components/hud/AiNocAdvisorPanel').then((m) => m.AiNocAdvisorPanel),
  { ssr: false }
);

function NavigationAppContent() {
  const searchParams = useSearchParams();
  const campusParam = searchParams.get('campus');
  const qrParam = searchParams.get('qr');

  const currentCampusCode = useNavigationStore((state) => state.currentCampusCode);
  const currentQr = useNavigationStore((state) => state.currentQr);
  const targetRoom = useNavigationStore((state) => state.targetRoom);
  const selectedBuildingCode = useNavigationStore((state) => state.selectedBuildingCode);
  const activeSteps = useNavigationStore((state) => state.activeSteps);
  const setCampus = useNavigationStore((state) => state.setCampus);
  const setCurrentQr = useNavigationStore((state) => state.setCurrentQr);
  const setTargetRoom = useNavigationStore((state) => state.setTargetRoom);
  const setSelectedBuilding = useNavigationStore((state) => state.setSelectedBuilding);
  const setRouteSteps = useNavigationStore((state) => state.setRouteSteps);
  const resetNavigation = useNavigationStore((state) => state.resetNavigation);
  const pendingOpen2DRequest = useNavigationStore((state) => state.pendingOpen2DRequest);
  const clearOpen2DMapRequest = useNavigationStore((state) => state.clearOpen2DMapRequest);
  const pendingAiNavRequest = useNavigationStore((state) => state.pendingAiNavRequest);
  const clearAiNavigationFlowRequest = useNavigationStore(
    (state) => state.clearAiNavigationFlowRequest
  );

  const isTwinMode = useTwinStore((state) => state.isTwinMode);
  const timeOfDay = useEnvironmentStore((state) => state.resolvedTimeOfDay);
  const isNight = timeOfDay === 'night';
  const isSunset = timeOfDay === 'sunset';
  const glassPill = getIosGlassClass(timeOfDay, 'pill');
  const [pendingAiPrompt, setPendingAiPrompt] = useState<string | null>(null);

  const handleOpenAiWithPrompt = (prompt: string) => {
    setPendingAiPrompt(prompt);
    setShowAiCopilot(true);
  };
  const isQr1Landing = qrParam === 'cs1_qr_1';
  const [show2dModal, setShow2dModal] = useState(isQr1Landing);
  const [open2dWithoutRoomSelection, setOpen2dWithoutRoomSelection] = useState(isQr1Landing);
  const [active2dBuilding, setActive2dBuilding] = useState<
    'toa_a' | 'toa_b' | 'toa_c' | 'toa_d' | 'toa_e' | 'toa_f'
  >('toa_b');
  const [autoOpenSearch, setAutoOpenSearch] = useState(false);
  const [showFloorConfirmModal, setShowFloorConfirmModal] = useState(false);
  const [showAiCopilot, setShowAiCopilot] = useState(false);
  const [showScheduleScanner, setShowScheduleScanner] = useState(false);
  const [showWhereAmI, setShowWhereAmI] = useState(false);
  const [isAiTourActive, setIsAiTourActive] = useState(false);
  const [isLauncherOpen, setIsLauncherOpen] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [showLiveNewsModal, setShowLiveNewsModal] = useState(false);
  const [showCanteenMenu, setShowCanteenMenu] = useState(false);
  const [showGpaModal, setShowGpaModal] = useState(false);
  const [showArCompass, setShowArCompass] = useState(false);
  const requestAiNavigationFlow = useNavigationStore((state) => state.requestAiNavigationFlow);
  const fetchPublicState = useCampusOpsStore((state) => state.fetchPublicState);
  const [selectedBuildingBGate, setSelectedBuildingBGate] = useState<BuildingBGateId | undefined>(
    isQr1Landing ? 'gate1_parking' : undefined
  );
  const [selectedEntryGateId, setSelectedEntryGateId] = useState<string | undefined>(
    isQr1Landing ? 'gate1_parking' : undefined
  );
  const [handoffEntranceId, setHandoffEntranceId] = useState<string | undefined>(undefined);
  const [no2dNoticeRoom, setNo2dNoticeRoom] = useState<string | null>(null);
  const [live2dAutoMode, setLive2dAutoMode] = useState<'pdr' | 'simulator' | null>(null);

  const isLiveActive = useLiveNavStore((state) => state.isLiveActive);
  const startLiveNavigation = useLiveNavStore((state) => state.startLiveNavigation);
  const stopLiveNavigation = useLiveNavStore((state) => state.stopLiveNavigation);
  const setLivePhase = useLiveNavStore((state) => state.setPhase);

  const requestMobileSensors = async () => {
    if (typeof window !== 'undefined' && typeof window.DeviceOrientationEvent !== 'undefined') {
      const doe = window.DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (typeof doe.requestPermission === 'function') {
        try {
          await doe.requestPermission();
        } catch {
          // Ignore denied permission
        }
      }
    }
    if (typeof window !== 'undefined' && typeof window.DeviceMotionEvent !== 'undefined') {
      const dme = window.DeviceMotionEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (typeof dme.requestPermission === 'function') {
        try {
          await dme.requestPermission();
        } catch {
          // Ignore denied permission
        }
      }
    }
  };

  const handleStartLiveGps = async () => {
    await requestMobileSensors();
    if (isQr1AtB301A(currentQr) && targetRoom?.buildingCode === 'toa_b') {
      setActive2dBuilding('toa_b');
      setSelectedBuildingBGate('gate1_parking');
      setLive2dAutoMode('pdr');
      setShow2dModal(true);
      return;
    }
    const startPt = getQrOutdoorStartPoint(currentQr);
    startLiveNavigation('gps', startPt);
  };

  const handleStartLiveDemo = () => {
    if (isQr1AtB301A(currentQr)) {
      if (targetRoom?.buildingCode === 'toa_b') {
        setActive2dBuilding('toa_b');
        setSelectedBuildingBGate('gate1_parking');
        setLive2dAutoMode('simulator');
        setShow2dModal(true);
        return;
      }
      // Start outdoor simulator at Cổng 1 Tòa B (exit below QR 1 • B.301A Tầng 3)
      startLiveNavigation('simulator', getQrOutdoorStartPoint(currentQr));
      return;
    }
    // Start simulator cleanly at the active scanned QR station (e.g., QR 2) or fallback to Võ Oanh main gate
    const startPt = getQrOutdoorStartPoint(currentQr);
    startLiveNavigation('simulator', startPt);
  };

  const handleHandoffTo2D = (
    bldCode: 'toa_a' | 'toa_b' | 'toa_c' | 'toa_d' | 'toa_e' | 'toa_f',
    gate?: BuildingBGateId,
    entranceId?: string
  ) => {
    const currentMode = useLiveNavStore.getState().mode;
    setActive2dBuilding(bldCode);
    setHandoffEntranceId(entranceId);
    if (bldCode === 'toa_b' && gate) {
      setSelectedBuildingBGate(gate);
      setSelectedEntryGateId(gate);
    } else {
      setSelectedEntryGateId(undefined);
    }
    setLive2dAutoMode(currentMode === 'simulator' ? 'simulator' : 'pdr');

    // Open the same Gate Picker & Floor Climb wizard as "Tôi đã tới Tòa nhà (Mở 2D)"
    // so users confirm their entry gate and climb the nearest staircase to the target floor.
    if (targetRoom) {
      setShowFloorConfirmModal(true);
      return;
    }

    setLivePhase('INDOOR_2D');
    setShow2dModal(true);
  };

  const handleClose2dModal = () => {
    setShow2dModal(false);
    setOpen2dWithoutRoomSelection(false);
    setSelectedEntryGateId(undefined);
    if (!isQr1AtB301A(currentQr)) {
      setSelectedBuildingBGate(undefined);
    }
    setLive2dAutoMode(null);
    if (isLiveActive) {
      stopLiveNavigation();
    }
  };

  // Fetch Admin live announcements & room overrides + fire initial page_view telemetry
  useEffect(() => {
    void fetchPublicState();
    trackTelemetry({
      eventType: 'page_view',
      campus: campusParam === 'cs3' ? 'cs3' : 'cs1',
    });
  }, [fetchPublicState, campusParam]);

  // Sync URL query params (?campus=cs1&qr=cs1_qr_1) with Zustand store & prompt room search
  useEffect(() => {
    if (campusParam) {
      setCampus(campusParam);
    }

    if (qrParam) {
      const matchedQr = MOCK_QR_NODES.find((node) => node.code === qrParam);
      if (matchedQr) {
        resetNavigation();
        setCurrentQr(matchedQr);
        trackTelemetry({
          eventType: 'qr_scan',
          campus: campusParam === 'cs3' ? 'cs3' : 'cs1',
          qrCode: matchedQr.code,
        });
        if (isQr1AtB301A(matchedQr)) {
          queueMicrotask(() => {
            setActive2dBuilding('toa_b');
            setSelectedBuildingBGate('gate1_parking');
            setOpen2dWithoutRoomSelection(true);
            setShow2dModal(true);
          });
        } else {
          queueMicrotask(() => setAutoOpenSearch(true));
        }
      }
    }
  }, [campusParam, qrParam, setCampus, setCurrentQr, resetNavigation]);

  // Bridge: Xử lý yêu cầu mở thẳng Bản đồ 2D từ AI Co-Pilot (thông qua Zustand store)
  useEffect(() => {
    if (!pendingOpen2DRequest) return;
    const { buildingCode, highlightRoomCode } = pendingOpen2DRequest;
    clearOpen2DMapRequest();

    const bld = buildingCode.toLowerCase();
    if (bld === 'toa_k') {
      setCampus('cs3');
      if (highlightRoomCode) {
        const matched = matchRoomFromCatalog(highlightRoomCode, 'cs3');
        if (matched) setTargetRoom(matched);
      }
      queueMicrotask(() => setShow2dModal(true));
      return;
    }

    if (
      bld === 'toa_a' ||
      bld === 'toa_b' ||
      bld === 'toa_c' ||
      bld === 'toa_d' ||
      bld === 'toa_e' ||
      bld === 'toa_f'
    ) {
      setCampus('cs1');
      if (highlightRoomCode) {
        const matched = matchRoomFromCatalog(highlightRoomCode, 'cs1');
        if (matched) setTargetRoom(matched);
      }
      queueMicrotask(() => {
        setSelectedEntryGateId(undefined);
        setActive2dBuilding(bld);
        setShow2dModal(true);
      });
    }
  }, [pendingOpen2DRequest, clearOpen2DMapRequest, setCampus, setTargetRoom]);

  // Bridge: Xử lý yêu cầu dẫn đường 3D -> Wizard -> 2D từ AI Co-Pilot & Schedule Timeline
  useEffect(() => {
    if (!pendingAiNavRequest) return;
    const { campus, buildingCode, roomCode } = pendingAiNavRequest;
    clearAiNavigationFlowRequest();

    const matchedRoom = matchRoomFromCatalog(roomCode, campus);
    const resolvedCampus = matchedRoom?.campus ?? campus;
    const resolvedBuilding = matchedRoom?.buildingCode ?? buildingCode;

    setCampus(resolvedCampus);

    if (matchedRoom) {
      setTargetRoom(matchedRoom);
      if (resolvedCampus === 'cs3') {
        const isIndoor = (matchedRoom.floorLevel ?? 0) > 0;
        setRouteSteps([
          {
            id: `ai_step_to_${matchedRoom.code}`,
            stepOrder: 1,
            stage: isIndoor ? 'INDOOR' : 'OUTDOOR',
            instruction: `Di chuyển đến ${matchedRoom.name} (${matchedRoom.code})`,
            subText: `${matchedRoom.buildingName ?? 'Tòa nhà'} • ${
              matchedRoom.floorLevel === 0 ? 'Tầng Trệt' : `Tầng ${matchedRoom.floorLevel}`
            }`,
            directionType: 'STRAIGHT',
            viewMode: isIndoor ? 'BUILDING_FLOOR' : 'OVERALL_CAMPUS',
            buildingCode: resolvedBuilding,
            floorLevel: matchedRoom.floorLevel,
            pathPoints: [[-4.5, 0.2, 7.0], matchedRoom.doorCoordinates],
            cameraPos: [
              matchedRoom.doorCoordinates[0] + 12,
              (matchedRoom.floorLevel ?? 0) * 2.4 + 16,
              matchedRoom.doorCoordinates[2] + 18,
            ],
            cameraTarget: matchedRoom.doorCoordinates,
            distanceMeters: 35,
          },
        ]);
      } else {
        const outdoorSteps = buildCs1OutdoorRoute(currentQr, matchedRoom);
        setRouteSteps(outdoorSteps);
      }
    }

    if (resolvedBuilding) {
      setSelectedBuilding(resolvedBuilding);
    }
  }, [
    pendingAiNavRequest,
    clearAiNavigationFlowRequest,
    currentQr,
    setCampus,
    setTargetRoom,
    setRouteSteps,
    setSelectedBuilding,
  ]);

  // Step 2: User confirms arrival at the highlighted building -> check floor before opening 2D
  const handleConfirmArrivedBuilding = () => {
    const bldCode = targetRoom?.buildingCode;
    const floorLevel = targetRoom?.floorLevel ?? 0;

    if (
      currentCampusCode === 'cs1' &&
      bldCode &&
      bldCode !== 'toa_a' &&
      bldCode !== 'toa_b' &&
      bldCode !== 'toa_c' &&
      bldCode !== 'toa_d' &&
      bldCode !== 'toa_e' &&
      bldCode !== 'toa_f'
    ) {
      const info = CS1_BUILDING_ENTRANCES[bldCode];
      if (!info?.has2DMap) {
        setNo2dNoticeRoom(
          `Bạn đã tới ${targetRoom?.buildingName ?? 'tòa nhà'}! Phòng ${targetRoom?.code ?? ''} nằm tại ${
            floorLevel === 0 ? 'Tầng Trệt' : `Tầng ${floorLevel}`
          } (Bản đồ 2D chi tiết cho tòa này đang được cập nhật).`
        );
        return;
      }
    }

    setNo2dNoticeRoom(null);
    setHandoffEntranceId(undefined);

    if (
      currentCampusCode === 'cs1' &&
      (bldCode === 'toa_a' ||
        bldCode === 'toa_c' ||
        bldCode === 'toa_d' ||
        bldCode === 'toa_e' ||
        bldCode === 'toa_f')
    ) {
      setActive2dBuilding(bldCode);
      setShowFloorConfirmModal(true);
      return;
    }

    // When user scanned QR 1 (already inside Building B, Floor 3, in front of B.301A),
    // skip the ground-gate / climb-up wizard and open Building B 2D directly!
    if (
      currentCampusCode === 'cs1' &&
      isQr1AtB301A(currentQr) &&
      (!bldCode || bldCode === 'toa_b')
    ) {
      setActive2dBuilding('toa_b');
      setSelectedBuildingBGate('gate1_parking');
      setShow2dModal(true);
      return;
    }

    // Always ask which of the 3 Building B gates the user entered (+ floor climb if floor > 0)
    if (currentCampusCode === 'cs1' && (!bldCode || bldCode === 'toa_b')) {
      setActive2dBuilding('toa_b');
      setShowFloorConfirmModal(true);
      return;
    }

    if (floorLevel > 0) {
      setShowFloorConfirmModal(true);
      return;
    }

    setShow2dModal(true);
  };

  // Step 3: User confirms entry gate (+ floor climb) -> open 2D map from that exact gate & nearest staircase
  const handleConfirmArrivedFloor = (entryGate: string) => {
    setSelectedEntryGateId(entryGate);
    if (
      entryGate === 'gate1_parking' ||
      entryGate === 'gate2_north_south' ||
      entryGate === 'gate3_north_east'
    ) {
      setSelectedBuildingBGate(entryGate);
    }
    setShowFloorConfirmModal(false);
    setHandoffEntranceId(undefined);
    if (useLiveNavStore.getState().isLiveActive) {
      setLivePhase('INDOOR_2D');
    }
    setShow2dModal(true);
  };

  return (
    <main
      className={`w-full h-[100dvh] relative overflow-hidden select-none transition-colors duration-500 ${isTwinMode ? 'bg-[#090D16]' : 'bg-[#e9eef4]'
        }`}
    >
      {/* Màn hình chờ khởi động 3D ấn tượng (tự ẩn mượt rồi hiện giao diện bên dưới) */}
      <CampusSplashLoader />
      {/* ==================================================================== */}
      {/* DIGITAL TWIN NOC HUD OVERLAYS (ACTIVE WHEN isTwinMode === true)      */}
      {/* ==================================================================== */}
      {isTwinMode ? (
        <>
          {/* Top Command Bar with KPIs, Breadcrumbs, Scenarios & Controls */}
          <TopCommandBar />

          {/* Floating 3D Layer Pills */}
          <LayerFloatingPills />

          {/* Left Analytics Dock (Ranking & Treemap) */}
          <LeftAnalyticsDock />

          {/* Right Inspector & Alert Dock (SLA Ring, Action Table, Radar, Scatter, RF) */}
          <RightInspectorDock />

          {/* Bottom Timeline & Telemetry Scrubber Bar */}
          <BottomTimelineBar />

          {/* Compare Mode Modal Drawer */}
          <CompareModalDrawer />

          {/* AI WiFi NOC Analyst Floating Panel */}
          <AiNocAdvisorPanel />
        </>
      ) : (
        /* ==================================================================== */
        /* STANDARD CAMPUS NAVIGATION OVERLAYS (ACTIVE WHEN isTwinMode === false)*/
        /* ==================================================================== */
        <>
          {/* Top Responsive Header Container: Unified Search Bar + Floating Action Pills */}
          {!isLiveActive && (
            <header className="absolute top-3 inset-x-3 sm:top-4 sm:left-4 sm:right-4 z-30 pointer-events-none flex flex-col items-center gap-2">
              {/* Layer 1: Top Floating Search Bar + AI Co-Pilot & Schedule Scanner Buttons */}
              <TopSearchBar
                autoOpen={autoOpenSearch}
                onAutoOpenHandled={() => setAutoOpenSearch(false)}
                onOpenAiCopilot={() => setShowAiCopilot(true)}
              />

              {/* Dynamic Island Daily Schedule Countdown (Visible after scanning UTH Timetable) */}
              <DailyScheduleTimeline
                onRescan={() => setShowScheduleScanner(true)}
                onAskAiPlan={handleOpenAiWithPrompt}
              />

              {/* Live Admin Announcement / Campus Event Pill */}
              <CampusAnnouncementBanner />
            </header>
          )}

          {/* Live 3D Outdoor GPS / Simulator Controller + Turn-by-Turn HUD */}
          {isLiveActive && currentCampusCode === 'cs1' && (
            <>
              <LiveNavigationController onHandoffTo2D={handleHandoffTo2D} />
              <LiveNavigationHUD
                onRequestSensorPermissions={requestMobileSensors}
                onEnterBuilding2D={handleHandoffTo2D}
              />
            </>
          )}

          {/* Apple Maps Live Building Sheet (ẩn tự động khi mở Menu tiện ích hoặc bất kỳ modal nào) */}
          {currentCampusCode === 'cs1' &&
            activeSteps.length === 0 &&
            !isAiTourActive &&
            !isLauncherOpen &&
            !showAiCopilot &&
            !showWhereAmI &&
            !showScheduleScanner &&
            !showFeedbackModal &&
            !showLiveNewsModal &&
            !showCanteenMenu && (
            <BuildingProfileSheet
              buildingCode={selectedBuildingCode}
              onClose={() => resetNavigation()}
              onOpen2DMap={(bldCode) => {
                trackTelemetry({
                  eventType: 'open_2d_map',
                  campus: 'cs1',
                  buildingCode: bldCode,
                });
                setSelectedEntryGateId(undefined);
                setSelectedBuildingBGate(undefined);
                setActive2dBuilding(bldCode);
                setShow2dModal(true);
              }}
              onAskAiAboutBuilding={handleOpenAiWithPrompt}
              onOpenCanteenMenu={() => setShowCanteenMenu(true)}
            />
          )}

          {/* AI Guided 3D Campus Tour Player (lazy chunk loaded only when started) */}
          {isAiTourActive && (
            <AiGuidedTourBar
              isActive={isAiTourActive}
              onClose={() => setIsAiTourActive(false)}
              onOpen2DMap={(bldCode) => {
                setSelectedEntryGateId(undefined);
                setSelectedBuildingBGate(undefined);
                setActive2dBuilding(bldCode);
                setShow2dModal(true);
              }}
            />
          )}

          {/* PWA Install & Offline Status Pill */}
          <PwaInstallPrompt />

          {/* Layer 3: Bottom Sheet Card (Step-by-step navigation drawer with 2D Handoff, Live 3D & WebAR Compass) */}
          <StepBottomSheet
            onConfirmArrivedBuilding={handleConfirmArrivedBuilding}
            onOpenArCompass={() => setShowArCompass(true)}
            onStartLiveGps={() => void handleStartLiveGps()}
            onStartLiveDemo={handleStartLiveDemo}
          />

          {/* On-demand Modals (0 KB on initial load until opened) */}
          {showArCompass && (
            <WebArCompassModal
              isOpen={showArCompass}
              originQr={currentQr}
              targetRoom={targetRoom}
              onClose={() => setShowArCompass(false)}
              onConfirmArrivedBuilding={handleConfirmArrivedBuilding}
            />
          )}

          {showFloorConfirmModal && (
            <FloorClimbTransitionModal
              isOpen={showFloorConfirmModal}
              targetRoom={targetRoom}
              initialEntranceId={handoffEntranceId}
              onConfirmArrivedFloor={handleConfirmArrivedFloor}
              onCancel={() => {
                setShowFloorConfirmModal(false);
                setHandoffEntranceId(undefined);
              }}
            />
          )}

          {showAiCopilot && (
            <AiCopilotDrawer
              isOpen={showAiCopilot}
              onClose={() => setShowAiCopilot(false)}
              onOpenScheduleScanner={() => setShowScheduleScanner(true)}
              onOpenWhereAmI={() => setShowWhereAmI(true)}
              initialPrompt={pendingAiPrompt}
              onInitialPromptConsumed={() => setPendingAiPrompt(null)}
            />
          )}

          {showWhereAmI && (
            <AiWhereAmIModal
              isOpen={showWhereAmI}
              onClose={() => setShowWhereAmI(false)}
            />
          )}

          {showScheduleScanner && (
            <ScheduleScannerModal
              isOpen={showScheduleScanner}
              onClose={() => setShowScheduleScanner(false)}
            />
          )}

          {showFeedbackModal && (
            <StudentFeedbackModal
              isOpen={showFeedbackModal}
              onClose={() => setShowFeedbackModal(false)}
            />
          )}

          {showLiveNewsModal && (
            <UthLiveNewsModal
              isOpen={showLiveNewsModal}
              onClose={() => setShowLiveNewsModal(false)}
              onAskAiAboutNews={handleOpenAiWithPrompt}
            />
          )}

          {showCanteenMenu && (
            <CanteenMenuModal
              isOpen={showCanteenMenu}
              onClose={() => setShowCanteenMenu(false)}
              onNavigateToCanteen={() =>
                requestAiNavigationFlow({
                  campus: 'cs1',
                  buildingCode: 'toa_f',
                  roomCode: 'F.001',
                  suggestedGate: 'Cổng 2',
                })
              }
            />
          )}

          {showGpaModal && (
            <GpaPlannerModal
              isOpen={showGpaModal}
              onClose={() => setShowGpaModal(false)}
              isNight={isNight}
            />
          )}

          {/* Dock gọn duy nhất: chọn tòa nhà (CS1) + 1 nút menu tiện ích */}
          {activeSteps.length === 0 && !isAiTourActive && (
            <motion.div
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              className="fixed bottom-4 inset-x-3 z-20 flex justify-center pointer-events-none"
            >
              <div
                className={`pointer-events-auto inline-flex items-center gap-0.5 p-1 rounded-full transition-colors duration-200 ${glassPill}`}
              >
                {currentCampusCode === 'cs1' && (
                  <>
                    <button
                      type="button"
                      data-swarm-target="building-dock-overview"
                      onClick={() => resetNavigation()}
                      className={`relative px-3 h-8 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                        !selectedBuildingCode
                          ? isNight
                            ? 'text-slate-950'
                            : 'text-white'
                          : isNight
                            ? 'text-slate-300 hover:text-white'
                            : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {!selectedBuildingCode && (
                        <motion.span
                          layoutId="activeBuildingDockPill"
                          transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                          className={`absolute inset-0 rounded-full shadow-xs ${
                            isNight
                              ? 'bg-sky-400'
                              : isSunset
                                ? 'bg-gradient-to-r from-amber-500 to-rose-500'
                                : 'bg-slate-900'
                          }`}
                        />
                      )}
                      <span className="relative z-10">Tổng quan</span>
                    </button>
                    {(
                      [
                        { code: 'toa_a', label: 'A' },
                        { code: 'toa_b', label: 'B' },
                        { code: 'toa_c', label: 'C' },
                        { code: 'toa_d', label: 'D' },
                        { code: 'toa_e', label: 'E' },
                        { code: 'toa_f', label: 'F' },
                      ] as const
                    ).map((item) => {
                      const active = selectedBuildingCode === item.code;
                      return (
                        <motion.button
                          key={item.code}
                          type="button"
                          data-swarm-target={`building-dock-${item.code}`}
                          whileTap={{ scale: 0.88 }}
                          onClick={() => {
                            trackTelemetry({
                              eventType: 'building_click',
                              campus: 'cs1',
                              buildingCode: item.code,
                            });
                            setSelectedBuilding(item.code);
                          }}
                          className={`relative w-8 h-8 rounded-full text-xs font-extrabold transition-colors cursor-pointer flex items-center justify-center ${
                            active
                              ? isNight
                                ? 'text-slate-950'
                                : 'text-white'
                              : isNight
                                ? 'text-slate-300 hover:text-sky-300'
                                : 'text-slate-700 hover:text-blue-700'
                          }`}
                          title={`Xem góc 3D Tòa ${item.label}`}
                        >
                          {active && (
                            <motion.span
                              layoutId="activeBuildingDockPill"
                              transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                              className={`absolute inset-0 rounded-full shadow-sm ${
                                isNight
                                  ? 'bg-sky-400'
                                  : isSunset
                                    ? 'bg-gradient-to-r from-amber-500 to-rose-500'
                                    : 'bg-blue-600'
                              }`}
                            />
                          )}
                          <span className="relative z-10">{item.label}</span>
                        </motion.button>
                      );
                    })}
                    <span className={`w-px h-5 mx-1 ${isNight ? 'bg-slate-700' : 'bg-slate-300/70'}`} />
                  </>
                )}

                <ActionLauncher
                  isOpen={isLauncherOpen}
                  onOpenChange={setIsLauncherOpen}
                  onAskAiPrompt={handleOpenAiWithPrompt}
                  onOpenScheduleScanner={() => {
                    trackTelemetry({ eventType: 'ai_schedule_scan', campus: currentCampusCode === 'cs3' ? 'cs3' : 'cs1' });
                    setShowScheduleScanner(true);
                  }}
                  onOpenWhereAmI={() => {
                    trackTelemetry({ eventType: 'ai_where_am_i', campus: currentCampusCode === 'cs3' ? 'cs3' : 'cs1' });
                    setShowWhereAmI(true);
                  }}
                  onStartAiTour={() => {
                    trackTelemetry({ eventType: 'ai_tour', campus: 'cs1' });
                    resetNavigation();
                    setIsAiTourActive(true);
                  }}
                  onOpen2DTowerK={() => {
                    trackTelemetry({ eventType: 'open_2d_map', campus: 'cs3', buildingCode: 'toa_k' });
                    setShow2dModal(true);
                  }}
                  onOpenFeedback={() => setShowFeedbackModal(true)}
                  onOpenLiveNews={() => setShowLiveNewsModal(true)}
                  onOpenCanteenMenu={() => setShowCanteenMenu(true)}
                  onOpenGpaPlanner={() => setShowGpaModal(true)}
                />
              </div>
            </motion.div>
          )}

          {/* Arrival Notice for buildings whose 2D map is coming soon */}
          <AnimatePresence>
            {no2dNoticeRoom && (
              <motion.div
                initial={{ y: 36, opacity: 0, scale: 0.96 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                exit={{ y: 24, opacity: 0, scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                className="fixed inset-x-4 bottom-28 max-w-md mx-auto z-40 pointer-events-auto bg-white/98 backdrop-blur-xl rounded-2xl p-4 shadow-2xl border border-emerald-200 flex items-start justify-between gap-3"
              >
                <div className="text-xs text-slate-800 leading-relaxed font-medium">
                  <div className="font-bold text-emerald-700 mb-1">✓ Đã xác nhận tới tòa nhà</div>
                  {no2dNoticeRoom}
                </div>
                <button
                  type="button"
                  onClick={() => setNo2dNoticeRoom(null)}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 shrink-0 cursor-pointer"
                >
                  Đóng
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}

      {/* Layer 2: Center 3D Viewport (Mount only active canvas & pause WebGL loop while overlay is open for 60 FPS mobile UI) */}
      <div data-swarm-target="campus-3d-viewport" className="absolute inset-0 z-0 touch-none">
        {isTwinMode || currentCampusCode === 'cs1' ? (
          <CampusMaquetteScene
            key="cs1-scene"
            paused={
              isLauncherOpen ||
              show2dModal ||
              showAiCopilot ||
              showWhereAmI ||
              showScheduleScanner ||
              showFeedbackModal ||
              showLiveNewsModal ||
              showCanteenMenu ||
              showGpaModal ||
              showFloorConfirmModal ||
              showArCompass
            }
          />
        ) : (
          <CampusCS3Scene key="cs3-scene" />
        )}
      </div>

      {/* 2D Indoor Wayfinding Modal Dialog Overlay (Silky iPhone Full-Screen Sheet Transition) */}
      <AnimatePresence>
        {show2dModal && (
          <motion.div
            key="modal-2d-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
            className="fixed inset-0 z-50 bg-slate-900/65 sm:backdrop-blur-md flex items-center justify-center p-0 sm:p-4"
          >
            <motion.div
              key="modal-2d-sheet"
              initial={{ y: '100%', scale: 0.96, opacity: 0.8 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              exit={{ y: '100%', scale: 0.97, opacity: 0.6 }}
              transition={{ duration: 0.42, ease: [0.32, 0.72, 0, 1] }}
              className="w-full h-full sm:max-w-7xl sm:h-[92vh] sm:rounded-[32px] overflow-hidden shadow-2xl border border-slate-700/60 bg-slate-900 flex flex-col"
            >
              {currentCampusCode === 'cs1' ? (
                active2dBuilding === 'toa_a' ? (
                  <BuildingA2DNavigator
                    initialRoomCode={
                      targetRoom?.buildingCode === 'toa_a' && targetRoom?.code
                        ? normalizeBuildingARoomCode(targetRoom.code)
                        : 'A001A'
                    }
                    initialRoomName={
                      targetRoom?.buildingCode === 'toa_a' ? targetRoom.name : undefined
                    }
                    initialEntryGate={selectedEntryGateId}
                    onClose={handleClose2dModal}
                  />
                ) : active2dBuilding === 'toa_c' ? (
                  <BuildingC2DNavigator
                    initialRoomCode={
                      targetRoom?.buildingCode === 'toa_c' && targetRoom?.code
                        ? normalizeBuildingCRoomCode(targetRoom.code)
                        : 'C101'
                    }
                    initialEntryGate={selectedEntryGateId}
                    onClose={handleClose2dModal}
                  />
                ) : active2dBuilding === 'toa_d' ? (
                  <BuildingD2DNavigator
                    initialRoomCode={
                      targetRoom?.buildingCode === 'toa_d' && targetRoom?.code
                        ? normalizeBuildingDRoomCode(targetRoom.code)
                        : 'D.101'
                    }
                    initialEntryGate={selectedEntryGateId}
                    onClose={handleClose2dModal}
                  />
                ) : active2dBuilding === 'toa_e' ? (
                  <BuildingE2DNavigator
                    initialRoomCode={
                      targetRoom?.buildingCode === 'toa_e' && targetRoom?.code
                        ? normalizeBuildingERoomCode(targetRoom.code)
                        : 'E.101'
                    }
                    initialEntryGate={selectedEntryGateId}
                    onClose={handleClose2dModal}
                  />
                ) : active2dBuilding === 'toa_f' ? (
                  <BuildingF2DNavigator
                    initialRoomCode={
                      targetRoom?.buildingCode === 'toa_f' && targetRoom?.code
                        ? normalizeBuildingFRoomCode(targetRoom.code)
                        : 'F.101'
                    }
                    initialEntryGate={selectedEntryGateId}
                    onClose={handleClose2dModal}
                  />
                ) : (
                  <BuildingB2DNavigator
                    initialRoomCode={
                      targetRoom?.buildingCode === 'toa_b' && targetRoom?.code
                        ? normalizeBuildingBRoomCode(targetRoom.code)
                        : isQr1AtB301A(currentQr)
                          ? 'B.301A'
                          : 'B.003'
                    }
                    initialFloor={open2dWithoutRoomSelection ? 'floor3' : undefined}
                    startWithoutSelection={open2dWithoutRoomSelection}
                    initialEntryGate={selectedBuildingBGate}
                    originFromQr1={isQr1AtB301A(currentQr) || open2dWithoutRoomSelection}
                    autoStartLiveMode={live2dAutoMode}
                    onClose={handleClose2dModal}
                  />
                )
              ) : (
                <Building2DNavigator onClose={handleClose2dModal} />
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* AI Swarm Cursors Overlay (Multi-Agent UI Choreography) */}
      <AiSwarmCursorsOverlay />
    </main>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="w-full h-[100dvh] bg-[#090D16] flex flex-col items-center justify-center text-slate-200">
          <div className="w-10 h-10 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-sm font-mono tracking-wider uppercase text-cyan-300">
            UTH Campus 3D & Digital Twin
          </p>
        </div>
      }
    >
      <NavigationAppContent />
    </Suspense>
  );
}
