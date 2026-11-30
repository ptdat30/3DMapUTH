import { CS1_BUILDINGS_LAYOUT } from '@/data/cs1Layout';
import { create } from 'zustand';
import {
  NavigationStoreState,
  NavigationStep,
  NavigationRouteResult,
  QrNodeData,
  RoomData,
  Vector3Tuple,
  ViewMode,
} from '@/types/navigation';
import {
  MOCK_QR_NODES,
  MOCK_ROUTE_CS3_H_TO_J,
} from '@/data/mockNavigationData';

const DEFAULT_ORIGIN_QR = MOCK_QR_NODES[0];
const DEFAULT_OVERVIEW_CAMERA_POS: Vector3Tuple = [32, 42, 38];
const DEFAULT_OVERVIEW_CAMERA_TARGET: Vector3Tuple = [0, 2, 4];

// Góc máy Hero chuẩn cho từng tòa nhà Cơ sở 1 (khớp chính xác góc nhìn thực tế từng mặt tiền)
const CS1_BUILDING_CAMERA_PRESETS: Record<
  string,
  { position: Vector3Tuple; target: Vector3Tuple }
> = {
  // Tòa A: Chính diện từ phía Nam nhìn thẳng qua cổng chính vào mái vòm vàng
  toa_a: {
    position: [2.0, 14.5, 52.0],
    target: [2.0, 4.5, 16.5],
  },
  // Tòa B: Góc Tây Nam nhìn bao trọn chữ L mái xanh & sân trước QR 1
  toa_b: {
    position: [-26.0, 26.0, 52.0],
    target: [-17.5, 4.0, 4.5],
  },
  // Tòa C: Từ sân trung tâm nhìn chéo Đông Bắc vào góc chữ L Tòa C
  toa_c: {
    position: [-14.0, 23.0, 25.0],
    target: [11.5, 4.0, -2.0],
  },
  // Tòa D: Chính diện từ phía Nam nhìn thẳng mặt tiền Tòa D giữa Tòa B & C
  toa_d: {
    position: [-3.6, 15.0, 6.5],
    target: [-3.6, 4.5, -21.5],
  },
  // Tòa E: Góc Tây Nam nhìn dọc dãy cửa vòm Tòa E (thấy góc Tòa A & QR 2 bên trái)
  toa_e: {
    position: [10.0, 21.0, 39.0],
    target: [27.5, 4.2, 12.2],
  },
  // Tòa F: Góc phía Bắc nhìn ngược về Nam (thấy trọn mặt tiền Tòa F & mái xanh Tòa B phía sau)
  toa_f: {
    position: [-23.0, 20.0, -47.0],
    target: [-19.9, 3.5, -17.0],
  },
};

export const useNavigationStore = create<NavigationStoreState>((set, get) => ({
  // Defaults: Bắt đầu ở trạng thái sạch (chưa chọn phòng / chưa bật dẫn đường mẫu cũ)
  currentCampusCode: 'cs1',
  currentQr: DEFAULT_ORIGIN_QR,
  targetRoom: null,
  selectedBuildingCode: null,
  activeRoute: null,

  activeSteps: [],
  currentStepIndex: 0,
  isNavigating: false,

  viewMode: 'OVERALL_CAMPUS',
  activeBuildingCode: null,
  activeFloorLevel: null,

  cameraPosition: DEFAULT_OVERVIEW_CAMERA_POS,
  cameraTarget: DEFAULT_OVERVIEW_CAMERA_TARGET,
  isCameraAnimating: false,
  selectedLandmarkPhoto: null,

  pendingOpen2DRequest: null,
  pendingAiNavRequest: null,
  dailyScheduleItems: [],

  setCampus: (campusCode: string) => {
    set({ currentCampusCode: campusCode });
  },

  setCurrentQr: (qr: QrNodeData) => {
    set({
      currentQr: qr,
      cameraPosition: qr.initialCameraPos,
      cameraTarget: qr.initialCameraTarget,
      currentStepIndex: 0,
    });
  },

  setTargetRoom: (room: RoomData | null) => {
    set({ targetRoom: room });
  },

  setSelectedBuilding: (code: string | null) => {
    set({ selectedBuildingCode: code });

    if (!code) return;

    // Ưu tiên góc máy Hero đã tinh chỉnh riêng cho từng tòa nhà Cơ sở 1
    const preset = CS1_BUILDING_CAMERA_PRESETS[code];
    if (preset) {
      set({
        cameraPosition: preset.position,
        cameraTarget: preset.target,
        isCameraAnimating: true,
      });
      return;
    }

    // Fallback tự tính khoảng cách nếu có tòa mới tại Cơ sở 1
    const building = CS1_BUILDINGS_LAYOUT.find((item) => item.code === code);

    if (building) {
      const [x, y, z] = building.position;
      const distance = Math.max(...building.plotSize) * 1.2;
      const target: Vector3Tuple = [x, y + 2, z];
      const position: Vector3Tuple = [
        x + distance * 0.65,
        y + 2 + distance * 0.65,
        z + distance * 0.85,
      ];

      set({
        cameraPosition: position,
        cameraTarget: target,
        isCameraAnimating: true,
      });

      return;
    }

    // Giữ nguyên camera của Cơ sở 3
    if (code === 'toa_j') {
      set({
        cameraPosition: [25, 18, -6],
        cameraTarget: [13.5, 2, -15.4],
        isCameraAnimating: true,
      });
    } else if (code === 'toa_h') {
      set({
        cameraPosition: [6, 18, 18],
        cameraTarget: [-4.5, 2, 7],
        isCameraAnimating: true,
      });
    }
  },

  setActiveRoute: (route: NavigationRouteResult | null) => {
    if (!route) {
      set({
        activeRoute: null,
        activeSteps: [],
        currentStepIndex: 0,
        isNavigating: false,
      });
      return;
    }

    set({
      activeRoute: route,
      activeSteps: route.steps,
      currentStepIndex: 0,
      isNavigating: true,
      viewMode: 'OVERALL_CAMPUS',
      cameraPosition: [16, 26, 22],
      cameraTarget: [4, 0, -3],
      isCameraAnimating: true,
    });
  },

  startRouteBetweenBuildings: (originCode: string, targetCode: string) => {
    if (originCode === 'toa_h' && targetCode === 'toa_j') {
      const route = MOCK_ROUTE_CS3_H_TO_J;
      set({
        activeRoute: route,
        activeSteps: route.steps,
        currentStepIndex: 0,
        isNavigating: true,
        selectedBuildingCode: 'toa_j',
        viewMode: 'OVERALL_CAMPUS',
        cameraPosition: [16, 26, 22],
        cameraTarget: [4, 0, -3],
        isCameraAnimating: true,
      });
    }
  },

  setRouteSteps: (steps: NavigationStep[]) => {
    if (!steps || steps.length === 0) {
      set({
        activeSteps: [],
        currentStepIndex: 0,
        isNavigating: false,
      });
      return;
    }

    const firstStep = steps[0];
    set({
      activeSteps: steps,
      currentStepIndex: 0,
      isNavigating: true,
      viewMode: firstStep.viewMode,
      activeBuildingCode: firstStep.buildingCode ?? null,
      activeFloorLevel: firstStep.floorLevel ?? null,
      cameraPosition: firstStep.cameraPos,
      cameraTarget: firstStep.cameraTarget,
      isCameraAnimating: true,
    });
  },

  nextStep: () => {
    const { activeSteps, currentStepIndex } = get();
    if (currentStepIndex >= activeSteps.length - 1) return;

    const nextIdx = currentStepIndex + 1;
    const nextStepData = activeSteps[nextIdx];

    set({
      currentStepIndex: nextIdx,
      viewMode: nextStepData.viewMode,
      activeBuildingCode: nextStepData.buildingCode ?? null,
      activeFloorLevel: nextStepData.floorLevel ?? null,
      cameraPosition: nextStepData.cameraPos,
      cameraTarget: nextStepData.cameraTarget,
      isCameraAnimating: true,
    });
  },

  prevStep: () => {
    const { activeSteps, currentStepIndex } = get();
    if (currentStepIndex <= 0) return;

    const prevIdx = currentStepIndex - 1;
    const prevStepData = activeSteps[prevIdx];

    set({
      currentStepIndex: prevIdx,
      viewMode: prevStepData.viewMode,
      activeBuildingCode: prevStepData.buildingCode ?? null,
      activeFloorLevel: prevStepData.floorLevel ?? null,
      cameraPosition: prevStepData.cameraPos,
      cameraTarget: prevStepData.cameraTarget,
      isCameraAnimating: true,
    });
  },

  goToStep: (index: number) => {
    const { activeSteps } = get();
    if (index < 0 || index >= activeSteps.length) return;

    const targetStep = activeSteps[index];
    set({
      currentStepIndex: index,
      viewMode: targetStep.viewMode,
      activeBuildingCode: targetStep.buildingCode ?? null,
      activeFloorLevel: targetStep.floorLevel ?? null,
      cameraPosition: targetStep.cameraPos,
      cameraTarget: targetStep.cameraTarget,
      isCameraAnimating: true,
    });
  },

  setViewMode: (mode: ViewMode, buildingCode?: string, floorLevel?: number) => {
    set({
      viewMode: mode,
      activeBuildingCode: buildingCode ?? null,
      activeFloorLevel: floorLevel ?? null,
    });
  },

  setCameraTransform: (position: Vector3Tuple, target: Vector3Tuple) => {
    set({
      cameraPosition: position,
      cameraTarget: target,
    });
  },

  setCameraAnimating: (isAnimating: boolean) => {
    set({ isCameraAnimating: isAnimating });
  },

  setSelectedLandmarkPhoto: (url: string | null) => {
    set({ selectedLandmarkPhoto: url });
  },

  requestOpen2DMap: (req) => {
    set({
      pendingOpen2DRequest: {
        ...req,
        requestId: Date.now(),
      },
    });
  },

  clearOpen2DMapRequest: () => {
    set({ pendingOpen2DRequest: null });
  },

  requestAiNavigationFlow: (req) => {
    set({
      pendingAiNavRequest: {
        ...req,
        requestId: Date.now(),
      },
    });
  },

  clearAiNavigationFlowRequest: () => {
    set({ pendingAiNavRequest: null });
  },

  setDailySchedule: (items) => {
    set({ dailyScheduleItems: items });
  },

  clearDailySchedule: () => {
    set({ dailyScheduleItems: [] });
  },

  resetNavigation: () => {
    const { currentQr } = get();
    const fallbackPos: Vector3Tuple = currentQr?.initialCameraPos ?? [0, 20, 35];
    const fallbackTarget: Vector3Tuple = currentQr?.initialCameraTarget ?? [0, 0, 0];

    set({
      activeSteps: [],
      currentStepIndex: 0,
      isNavigating: false,
      targetRoom: null,
      selectedBuildingCode: null,
      activeRoute: null,
      viewMode: 'OVERALL_CAMPUS',
      activeBuildingCode: null,
      activeFloorLevel: null,
      cameraPosition: fallbackPos,
      cameraTarget: fallbackTarget,
      selectedLandmarkPhoto: null,
    });
  },
}));
