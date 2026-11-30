'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Map, Navigation } from 'lucide-react';
import { CampusMaquetteScene } from '@/components/canvas/CampusMaquetteScene';
import { CampusCS3Scene } from '@/components/canvas/CampusCS3Scene';
import { TopSearchBar } from '@/components/ui/TopSearchBar';
import { FloorSelector } from '@/components/ui/FloorSelector';
import { StepBottomSheet } from '@/components/ui/StepBottomSheet';
import { FloorClimbTransitionModal } from '@/components/ui/FloorClimbTransitionModal';
import { AiCopilotDrawer } from '@/components/ui/AiCopilotDrawer';
import { ScheduleScannerModal } from '@/components/ui/ScheduleScannerModal';
import { DailyScheduleTimeline } from '@/components/ui/DailyScheduleTimeline';
import { Building2DNavigator } from '@/components/navigation2d/Building2DNavigator';
import { BuildingB2DNavigator } from '@/components/navigation2d/BuildingB2DNavigator';
import { BuildingC2DNavigator } from '@/components/navigation2d/BuildingC2DNavigator';
import { BuildingD2DNavigator } from '@/components/navigation2d/BuildingD2DNavigator';
import { BuildingE2DNavigator } from '@/components/navigation2d/BuildingE2DNavigator';
import { BuildingF2DNavigator } from '@/components/navigation2d/BuildingF2DNavigator';
import { BuildingBGateId } from '@/data/buildingB2dData';
import { normalizeBuildingCRoomCode } from '@/data/buildingC2dData';
import { normalizeBuildingDRoomCode } from '@/data/buildingD2dData';
import { normalizeBuildingERoomCode } from '@/data/buildingE2dData';
import { normalizeBuildingFRoomCode } from '@/data/buildingF2dData';
import { useNavigationStore } from '@/store/useNavigationStore';
import { useTwinStore } from '@/store/useTwinStore';
import { MOCK_QR_NODES, MOCK_STEPS_CS1_TO_B302 } from '@/data/mockNavigationData';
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
  const setCampus = useNavigationStore((state) => state.setCampus);
  const setCurrentQr = useNavigationStore((state) => state.setCurrentQr);
  const setTargetRoom = useNavigationStore((state) => state.setTargetRoom);
  const setSelectedBuilding = useNavigationStore((state) => state.setSelectedBuilding);
  const setRouteSteps = useNavigationStore((state) => state.setRouteSteps);
  const resetNavigation = useNavigationStore((state) => state.resetNavigation);
  const isNavigating = useNavigationStore((state) => state.isNavigating);
  const pendingOpen2DRequest = useNavigationStore((state) => state.pendingOpen2DRequest);
  const clearOpen2DMapRequest = useNavigationStore((state) => state.clearOpen2DMapRequest);
  const pendingAiNavRequest = useNavigationStore((state) => state.pendingAiNavRequest);
  const clearAiNavigationFlowRequest = useNavigationStore(
    (state) => state.clearAiNavigationFlowRequest
  );

  const isTwinMode = useTwinStore((state) => state.isTwinMode);
  const [show2dModal, setShow2dModal] = useState(false);
  const [active2dBuilding, setActive2dBuilding] = useState<'toa_b' | 'toa_c' | 'toa_d' | 'toa_e' | 'toa_f'>('toa_b');
  const [autoOpenSearch, setAutoOpenSearch] = useState(false);
  const [showFloorConfirmModal, setShowFloorConfirmModal] = useState(false);
  const [showAiCopilot, setShowAiCopilot] = useState(false);
  const [showScheduleScanner, setShowScheduleScanner] = useState(false);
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
      (bldCode === 'toa_c' || bldCode === 'toa_d' || bldCode === 'toa_e' || bldCode === 'toa_f')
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
      className={`w-full h-[100dvh] relative overflow-hidden select-none touch-none transition-colors duration-500 ${isTwinMode ? 'bg-[#090D16]' : 'bg-[#e9eef4]'
        }`}
    >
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

            {/* Active Scanned QR Location Pill (Visible when user scanned QR 1 or QR 2) */}
            {currentQr && currentCampusCode === 'cs1' && (
              <div className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-600/95 text-white text-[11px] font-bold shadow-md border border-blue-400/60">
                <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
                <span>Vị trí quét: {currentQr.name}</span>
              </div>
            )}

            {/* Layer 2: Quick Action Pills (Campus Switcher, 2D Wayfinding, WiFi NOC Digital Twin) */}
            <div className="w-full max-w-md sm:max-w-lg flex items-center justify-between sm:justify-center gap-1.5 sm:gap-2 pointer-events-auto py-0.5 px-0.5">
              {/* Campus Switcher Pill */}
              <div className="flex items-center p-1 rounded-2xl bg-white/95 backdrop-blur-md shadow-md border border-slate-200/80 text-xs font-semibold shrink-0">
                <button
                  type="button"
                  onClick={() => setCampus('cs1')}
                  className={`px-2.5 sm:px-3 py-1 rounded-xl transition-all cursor-pointer ${
                    currentCampusCode === 'cs1'
                      ? 'bg-blue-600 text-white shadow-sm'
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
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span className="sm:hidden">CS 3</span>
                  <span className="hidden sm:inline">Cơ sở 3</span>
                </button>
              </div>

              {/* 2D Indoor Wayfinding Navigator Launcher Buttons */}
              {currentCampusCode === 'cs1' ? (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setActive2dBuilding('toa_b');
                      setShow2dModal(true);
                    }}
                    className="flex items-center gap-1 px-2 py-1.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white shadow-md border border-indigo-500 text-xs font-bold transition-all cursor-pointer shrink-0"
                    title="Mở bản đồ 2D Tòa B (Cơ sở 1)"
                  >
                    <Map className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>B</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActive2dBuilding('toa_c');
                      setShow2dModal(true);
                    }}
                    className="flex items-center gap-1 px-2 py-1.5 rounded-2xl bg-amber-600 hover:bg-amber-700 active:scale-95 text-white shadow-md border border-amber-500 text-xs font-bold transition-all cursor-pointer shrink-0"
                    title="Mở bản đồ 2D Tòa C (Cơ sở 1)"
                  >
                    <Map className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>C</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActive2dBuilding('toa_d');
                      setShow2dModal(true);
                    }}
                    className="flex items-center gap-1 px-2 py-1.5 rounded-2xl bg-violet-600 hover:bg-violet-700 active:scale-95 text-white shadow-md border border-violet-500 text-xs font-bold transition-all cursor-pointer shrink-0"
                    title="Mở bản đồ 2D Tòa D (Cơ sở 1)"
                  >
                    <Map className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>D</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActive2dBuilding('toa_e');
                      setShow2dModal(true);
                    }}
                    className="flex items-center gap-1 px-2 py-1.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white shadow-md border border-emerald-500 text-xs font-bold transition-all cursor-pointer shrink-0"
                    title="Mở bản đồ 2D Tòa E (Cơ sở 1)"
                  >
                    <Map className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>E</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActive2dBuilding('toa_f');
                      setShow2dModal(true);
                    }}
                    className="flex items-center gap-1 px-2 py-1.5 rounded-2xl bg-sky-600 hover:bg-sky-700 active:scale-95 text-white shadow-md border border-sky-500 text-xs font-bold transition-all cursor-pointer shrink-0"
                    title="Mở bản đồ 2D Tòa F (Cơ sở 1)"
                  >
                    <Map className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>F</span>
                  </button>
                </div>
              ) : (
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

          {/* Floating Floor Selector Pill on the Right */}
          <FloorSelector />

          {/* Layer 3: Bottom Sheet Card (Step-by-step navigation drawer with 2D Handoff) */}
          <StepBottomSheet onConfirmArrivedBuilding={handleConfirmArrivedBuilding} />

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

          {/* Floating Quick Route Starter Pill (Shown only when not currently in navigation) */}
          {!isNavigating && (
            <div className="absolute bottom-4 inset-x-4 max-w-sm mx-auto z-20 pointer-events-auto flex items-center justify-center">
              <button
                type="button"
                onClick={() => setRouteSteps(MOCK_STEPS_CS1_TO_B302)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/95 backdrop-blur-md hover:bg-white text-slate-800 hover:text-blue-600 shadow-[0_4px_20px_rgba(0,0,0,0.12)] border border-slate-200/90 text-xs font-bold transition-all active:scale-95 cursor-pointer"
                title="Bắt đầu trải nghiệm dẫn đường mẫu từ Cổng chính đến Phòng 302 Tòa B"
              >
                <Navigation className="w-4 h-4 text-blue-600 shrink-0" strokeWidth={1.5} />
                <span className="truncate">Lộ trình mẫu: Cổng chính → P.302 (Tòa B)</span>
              </button>
            </div>
          )}
        </>
      )}

      {/* Layer 2: Center 3D Viewport (Mount only active canvas to prevent dual WebGL frame drop) */}
      <div className="absolute inset-0 z-0">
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
                active2dBuilding === 'toa_c' ? (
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
