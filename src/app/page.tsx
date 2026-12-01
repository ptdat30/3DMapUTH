'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Map } from 'lucide-react';
import { CampusMaquetteScene } from '@/components/canvas/CampusMaquetteScene';
import { CampusCS3Scene } from '@/components/canvas/CampusCS3Scene';
import { TopSearchBar } from '@/components/ui/TopSearchBar';
import { StepBottomSheet } from '@/components/ui/StepBottomSheet';
import { FloorClimbTransitionModal } from '@/components/ui/FloorClimbTransitionModal';
import { AiCopilotDrawer } from '@/components/ui/AiCopilotDrawer';
import { ScheduleScannerModal } from '@/components/ui/ScheduleScannerModal';
import { DailyScheduleTimeline } from '@/components/ui/DailyScheduleTimeline';
import { WebArCompassModal } from '@/components/ui/WebArCompassModal';
import { CampusSplashLoader } from '@/components/ui/CampusSplashLoader';
import { Building2DNavigator } from '@/components/navigation2d/Building2DNavigator';
import { BuildingA2DNavigator } from '@/components/navigation2d/BuildingA2DNavigator';
import { BuildingB2DNavigator } from '@/components/navigation2d/BuildingB2DNavigator';
import { BuildingC2DNavigator } from '@/components/navigation2d/BuildingC2DNavigator';
import { BuildingD2DNavigator } from '@/components/navigation2d/BuildingD2DNavigator';
import { BuildingE2DNavigator } from '@/components/navigation2d/BuildingE2DNavigator';
import { BuildingF2DNavigator } from '@/components/navigation2d/BuildingF2DNavigator';
import { normalizeBuildingARoomCode } from '@/data/buildingA2dData';
import { BuildingBGateId } from '@/data/buildingB2dData';
import { normalizeBuildingCRoomCode } from '@/data/buildingC2dData';
import { normalizeBuildingDRoomCode } from '@/data/buildingD2dData';
import { normalizeBuildingERoomCode } from '@/data/buildingE2dData';
import { normalizeBuildingFRoomCode } from '@/data/buildingF2dData';
import { useNavigationStore } from '@/store/useNavigationStore';
import { useTwinStore } from '@/store/useTwinStore';
import { useEnvironmentStore } from '@/store/useEnvironmentStore';
import { MOCK_QR_NODES } from '@/data/mockNavigationData';
import {
  buildCs1OutdoorRoute,
  CS1_BUILDING_ENTRANCES,
  normalizeBuildingBRoomCode,
} from '@/data/cs1OutdoorRouting';
import { matchRoomFromCatalog } from '@/lib/ai/roomMatcher';

// Digital Twin NOC Overlays
import { TopCommandBar } from '@/components/hud/TopCommandBar';
import { LayerFloatingPills } from '@/components/hud/LayerFloatingPills';
import { LeftAnalyticsDock } from '@/components/hud/LeftAnalyticsDock';
import { RightInspectorDock } from '@/components/hud/RightInspectorDock';
import { BottomTimelineBar } from '@/components/hud/BottomTimelineBar';
import { CompareModalDrawer } from '@/components/hud/CompareModalDrawer';
import { NocToggleBadge } from '@/components/hud/NocToggleBadge';
import { AiNocAdvisorPanel } from '@/components/hud/AiNocAdvisorPanel';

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
  const [show2dModal, setShow2dModal] = useState(false);
  const [active2dBuilding, setActive2dBuilding] = useState<
    'toa_a' | 'toa_b' | 'toa_c' | 'toa_d' | 'toa_e' | 'toa_f'
  >('toa_b');
  const [autoOpenSearch, setAutoOpenSearch] = useState(false);
  const [showFloorConfirmModal, setShowFloorConfirmModal] = useState(false);
  const [showAiCopilot, setShowAiCopilot] = useState(false);
  const [showScheduleScanner, setShowScheduleScanner] = useState(false);
  const [showArCompass, setShowArCompass] = useState(false);
  const [selectedBuildingBGate, setSelectedBuildingBGate] = useState<BuildingBGateId | undefined>(
    undefined
  );
  const [no2dNoticeRoom, setNo2dNoticeRoom] = useState<string | null>(null);

  // Sync URL query params (?campus=cs1&qr=cs1_qr_1) with Zustand store & prompt room search
  useEffect(() => {
    if (campusParam) {
      setCampus(campusParam);
    }

    if (qrParam) {
      const matchedQr = MOCK_QR_NODES.find((node) => node.code === qrParam);
      if (matchedQr) {
        setCurrentQr(matchedQr);
        resetNavigation();
        queueMicrotask(() => setAutoOpenSearch(true));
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

  // Step 3: User confirms entry gate (+ floor climb) -> open 2D map from that exact gate & floor
  const handleConfirmArrivedFloor = (entryGate: BuildingBGateId) => {
    setSelectedBuildingBGate(entryGate);
    setShowFloorConfirmModal(false);
    setShow2dModal(true);
  };

  return (
    <main
      className={`w-full h-[100dvh] relative overflow-hidden select-none transition-colors duration-500 ${isTwinMode ? 'bg-[#090D16]' : 'bg-[#e9eef4]'
        }`}
    >
      {/* Màn hình chờ khởi động 3D ấn tượng (tự ẩn mượt khi sa bàn .glb tải xong) */}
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
          <header className="absolute top-3 inset-x-3 sm:top-4 sm:left-4 sm:right-4 z-30 pointer-events-none flex flex-col items-center gap-2">
            {/* Layer 1: Top Floating Search Bar + AI Co-Pilot & Schedule Scanner Buttons */}
            <TopSearchBar
              autoOpen={autoOpenSearch}
              onAutoOpenHandled={() => setAutoOpenSearch(false)}
              onOpenAiCopilot={() => setShowAiCopilot(true)}
              onOpenScheduleScanner={() => setShowScheduleScanner(true)}
            />

            {/* Daily Schedule Timeline Strip (Visible after scanning UTH Timetable) */}
            <DailyScheduleTimeline onRescan={() => setShowScheduleScanner(true)} />

            {/* Layer 2: Quick Action Pills (Campus Switcher & WiFi NOC Digital Twin) */}
            <div className="w-full max-w-md sm:max-w-lg flex items-center justify-between sm:justify-center gap-2 pointer-events-auto py-0.5 px-0.5">
              {/* Campus Switcher Pill (Real-Time Adaptive Theme) */}
              <div
                className={`flex items-center p-1 rounded-2xl backdrop-blur-xl shadow-md border text-xs font-semibold shrink-0 transition-colors duration-200 ${
                  isNight
                    ? 'bg-slate-900/90 border-slate-700/80'
                    : isSunset
                      ? 'bg-amber-50/90 border-amber-200/80'
                      : 'bg-white/95 border-slate-200/80'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setCampus('cs1')}
                  className={`px-2.5 sm:px-3 py-1 rounded-xl transition-all cursor-pointer ${
                    currentCampusCode === 'cs1'
                      ? isNight
                        ? 'bg-sky-400 text-slate-950 shadow-sm'
                        : isSunset
                          ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-white shadow-sm'
                          : 'bg-blue-600 text-white shadow-sm'
                      : isNight
                        ? 'text-slate-300 hover:text-white'
                        : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span className="sm:hidden">CS 1</span>
                  <span className="hidden sm:inline">Cơ sở 1</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCampus('cs3')}
                  className={`px-2.5 sm:px-3 py-1 rounded-xl transition-all cursor-pointer ${
                    currentCampusCode === 'cs3'
                      ? isNight
                        ? 'bg-sky-400 text-slate-950 shadow-sm'
                        : isSunset
                          ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-white shadow-sm'
                          : 'bg-blue-600 text-white shadow-sm'
                      : isNight
                        ? 'text-slate-300 hover:text-white'
                        : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span className="sm:hidden">CS 3</span>
                  <span className="hidden sm:inline">Cơ sở 3</span>
                </button>
              </div>

              {/* 2D Indoor Wayfinding Launcher (CS3 Tòa K) */}
              {currentCampusCode === 'cs3' && (
                <button
                  type="button"
                  onClick={() => setShow2dModal(true)}
                  className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white shadow-md border border-indigo-500 text-xs font-bold transition-all cursor-pointer shrink-0"
                  title="Mở hệ thống dẫn đường 2D Tòa K (Cơ sở 3)"
                >
                  <Map className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>2D Tòa K</span>
                </button>
              )}

              {/* High-Tech Digital Twin NOC ON/OFF Toggle Button */}
              <div className="shrink-0">
                <NocToggleBadge />
              </div>
            </div>
          </header>

          {/* Layer 3: Bottom Sheet Card (Step-by-step navigation drawer with 2D Handoff & WebAR Compass) */}
          <StepBottomSheet
            onConfirmArrivedBuilding={handleConfirmArrivedBuilding}
            onOpenArCompass={() => setShowArCompass(true)}
          />

          {/* WebAR Compass Arrow Fullscreen Overlay (CS1 Outdoor) */}
          <WebArCompassModal
            isOpen={showArCompass}
            originQr={currentQr}
            targetRoom={targetRoom}
            onClose={() => setShowArCompass(false)}
            onConfirmArrivedBuilding={handleConfirmArrivedBuilding}
          />

          {/* Floor Escalation Confirmation Modal with Climbing Stairs Animation & iOS Spring */}
          <FloorClimbTransitionModal
            isOpen={showFloorConfirmModal}
            targetRoom={targetRoom}
            onConfirmArrivedFloor={handleConfirmArrivedFloor}
            onCancel={() => setShowFloorConfirmModal(false)}
          />

          {/* AI Spatial Co-Pilot Drawer (Gemini 2.5 Flash Tool Calling) */}
          <AiCopilotDrawer
            isOpen={showAiCopilot}
            onClose={() => setShowAiCopilot(false)}
            onOpenScheduleScanner={() => setShowScheduleScanner(true)}
          />

          {/* Vision AI UTH Timetable Scanner Modal */}
          <ScheduleScannerModal
            isOpen={showScheduleScanner}
            onClose={() => setShowScheduleScanner(false)}
          />

          {/* Thanh chọn nhanh tòa nhà tối giản với hiệu ứng trượt pill vật lý chuẩn iOS */}
          {currentCampusCode === 'cs1' && activeSteps.length === 0 && (
            <motion.div
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              className="fixed bottom-4 inset-x-3 z-20 flex justify-center pointer-events-none"
            >
              <div
                className={`pointer-events-auto inline-flex items-center gap-1 p-1.5 rounded-2xl backdrop-blur-xl border transition-colors duration-200 ${
                  isNight
                    ? 'bg-slate-900/90 border-slate-700/80 shadow-[0_12px_36px_rgba(2,6,23,0.55)]'
                    : isSunset
                      ? 'bg-amber-50/90 border-amber-200/80 shadow-[0_10px_32px_rgba(120,53,15,0.16)]'
                      : 'bg-white/95 border-white/90 shadow-[0_10px_32px_rgba(15,23,42,0.14)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => resetNavigation()}
                  className={`relative px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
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
                      transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                      className={`absolute inset-0 rounded-xl shadow-xs ${
                        isNight
                          ? 'bg-sky-400'
                          : isSunset
                            ? 'bg-gradient-to-r from-amber-500 to-rose-500'
                            : 'bg-slate-900'
                      }`}
                    />
                  )}
                  <span className="relative z-10">Toàn cảnh</span>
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
                      whileTap={{ scale: 0.9 }}
                      onClick={() => setSelectedBuilding(item.code)}
                      className={`relative w-8 h-8 rounded-xl text-xs font-extrabold transition-colors cursor-pointer flex items-center justify-center ${
                        active
                          ? isNight
                            ? 'text-slate-950'
                            : 'text-white'
                          : isNight
                            ? 'text-slate-300 hover:text-sky-300'
                            : isSunset
                              ? 'text-slate-700 hover:text-amber-700'
                              : 'text-slate-700 hover:text-blue-700'
                      }`}
                      title={`Xem góc 3D Tòa ${item.label}`}
                    >
                      {active && (
                        <motion.span
                          layoutId="activeBuildingDockPill"
                          transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                          className={`absolute inset-0 rounded-xl shadow-sm ${
                            isNight
                              ? 'bg-sky-400 shadow-sky-400/30'
                              : isSunset
                                ? 'bg-gradient-to-r from-amber-500 to-rose-500 shadow-amber-500/30'
                                : 'bg-blue-600 shadow-blue-600/30'
                          }`}
                        />
                      )}
                      <span className="relative z-10">{item.label}</span>
                    </motion.button>
                  );
                })}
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

      {/* Layer 2: Center 3D Viewport (Mount only active canvas to prevent dual WebGL frame drop) */}
      <div className="absolute inset-0 z-0 touch-none">
        {isTwinMode || currentCampusCode === 'cs1' ? (
          <CampusMaquetteScene key="cs1-scene" />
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
            transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
            className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-0 sm:p-4"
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
                    onClose={() => setShow2dModal(false)}
                  />
                ) : active2dBuilding === 'toa_c' ? (
                  <BuildingC2DNavigator
                    initialRoomCode={
                      targetRoom?.buildingCode === 'toa_c' && targetRoom?.code
                        ? normalizeBuildingCRoomCode(targetRoom.code)
                        : 'C101'
                    }
                    onClose={() => setShow2dModal(false)}
                  />
                ) : active2dBuilding === 'toa_d' ? (
                  <BuildingD2DNavigator
                    initialRoomCode={
                      targetRoom?.buildingCode === 'toa_d' && targetRoom?.code
                        ? normalizeBuildingDRoomCode(targetRoom.code)
                        : 'D.101'
                    }
                    onClose={() => setShow2dModal(false)}
                  />
                ) : active2dBuilding === 'toa_e' ? (
                  <BuildingE2DNavigator
                    initialRoomCode={
                      targetRoom?.buildingCode === 'toa_e' && targetRoom?.code
                        ? normalizeBuildingERoomCode(targetRoom.code)
                        : 'E.101'
                    }
                    onClose={() => setShow2dModal(false)}
                  />
                ) : active2dBuilding === 'toa_f' ? (
                  <BuildingF2DNavigator
                    initialRoomCode={
                      targetRoom?.buildingCode === 'toa_f' && targetRoom?.code
                        ? normalizeBuildingFRoomCode(targetRoom.code)
                        : 'F.101'
                    }
                    onClose={() => setShow2dModal(false)}
                  />
                ) : (
                  <BuildingB2DNavigator
                    initialRoomCode={
                      targetRoom?.buildingCode === 'toa_b' && targetRoom?.code
                        ? normalizeBuildingBRoomCode(targetRoom.code)
                        : 'B.003'
                    }
                    initialEntryGate={selectedBuildingBGate}
                    onClose={() => setShow2dModal(false)}
                  />
                )
              ) : (
                <Building2DNavigator onClose={() => setShow2dModal(false)} />
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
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
