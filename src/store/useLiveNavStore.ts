'use client';

// ============================================================================
// UNIFIED LIVE NAVIGATION ZUSTAND STORE (3D Outdoor <-> 2D Indoor)
// Decoupled from legacy useNavigationStore so existing search/AI/QR flows stay
// 100% untouched while live GPS/PDR/Simulator state updates smoothly at 60 FPS.
// ============================================================================

import { create } from 'zustand';
import type { Vector3Tuple } from '@/types/navigation';
import type {
  CampusGeofenceStatus,
  DoorHandoffCandidate,
} from '@/lib/geo/cs1Calibration';
import type { GpsSignalQuality } from '@/hooks/useLiveLocation';
import type { LiveTurnInstruction } from '@/lib/routing/turnByTurnEngine';

export type LiveNavPhase =
  | 'IDLE'
  | 'OUTDOOR_3D'
  | 'HANDOFF_DOOR'
  | 'INDOOR_2D'
  | 'ARRIVED';

export type LiveNavMode = 'gps' | 'simulator';

export type CameraFollowMode =
  | 'FREE_ORBIT'
  | 'FOLLOW_NORTH_UP'
  | 'FOLLOW_HEADING_UP';

export interface LiveNavStoreState {
  isLiveActive: boolean;
  phase: LiveNavPhase;
  mode: LiveNavMode;
  cameraFollowMode: CameraFollowMode;

  // Filtered 3D outdoor user pose
  userWorldX: number;
  userWorldZ: number;
  userHeadingDeg: number;
  accuracyMeters: number;
  speedMps: number;
  signalQuality: GpsSignalQuality;
  geofenceStatus: CampusGeofenceStatus | null;
  sensorError: string | null;

  // Dynamic A* route & progress
  routePoints3D: Vector3Tuple[];
  completedPoints3D: Vector3Tuple[];
  remainingPoints3D: Vector3Tuple[];
  offRouteMeters: number;
  rerouteCount: number;
  lastRerouteBannerAt: number | null;
  turnInstruction: LiveTurnInstruction | null;
  handoffCandidate: DoorHandoffCandidate | null;

  // Routing & simulator preferences
  preferCovered: boolean;
  simSpeedMultiplier: 1 | 2 | 3;
  simPaused: boolean;
  simDeviateNonce: number;
  startNonce: number;

  // Actions
  startLiveNavigation: (mode: LiveNavMode, initialStart?: { x: number; z: number }) => void;
  stopLiveNavigation: () => void;
  setMode: (mode: LiveNavMode) => void;
  setPhase: (phase: LiveNavPhase) => void;
  setCameraFollowMode: (mode: CameraFollowMode) => void;
  setPreferCovered: (prefer: boolean) => void;
  setSimSpeedMultiplier: (speed: 1 | 2 | 3) => void;
  toggleSimPaused: () => void;
  triggerSimDeviation: () => void;
  setSensorError: (msg: string | null) => void;
  updateLiveFrame: (payload: {
    userWorldX: number;
    userWorldZ: number;
    userHeadingDeg: number;
    accuracyMeters: number;
    speedMps: number;
    signalQuality: GpsSignalQuality;
    geofenceStatus: CampusGeofenceStatus | null;
    routePoints3D?: Vector3Tuple[];
    completedPoints3D: Vector3Tuple[];
    remainingPoints3D: Vector3Tuple[];
    offRouteMeters: number;
    turnInstruction: LiveTurnInstruction | null;
    handoffCandidate: DoorHandoffCandidate | null;
    didReroute?: boolean;
  }) => void;
}

export const useLiveNavStore = create<LiveNavStoreState>((set) => ({
  isLiveActive: false,
  phase: 'IDLE',
  mode: 'gps',
  cameraFollowMode: 'FOLLOW_HEADING_UP',

  // Default start at Võ Oanh main gate
  userWorldX: 2.0,
  userWorldZ: 29.0,
  userHeadingDeg: 0,
  accuracyMeters: 5,
  speedMps: 0,
  signalQuality: 'NONE',
  geofenceStatus: null,
  sensorError: null,

  routePoints3D: [],
  completedPoints3D: [],
  remainingPoints3D: [],
  offRouteMeters: 0,
  rerouteCount: 0,
  lastRerouteBannerAt: null,
  turnInstruction: null,
  handoffCandidate: null,

  preferCovered: false,
  simSpeedMultiplier: 2,
  simPaused: false,
  simDeviateNonce: 0,
  startNonce: 0,

  startLiveNavigation: (mode, initialStart) =>
    set((s) => ({
      isLiveActive: true,
      phase: 'OUTDOOR_3D',
      mode,
      cameraFollowMode: 'FOLLOW_HEADING_UP',
      userWorldX: initialStart?.x ?? 2.0,
      userWorldZ: initialStart?.z ?? 29.0,
      userHeadingDeg: 0,
      accuracyMeters: mode === 'simulator' ? 4 : 12,
      signalQuality: mode === 'simulator' ? 'EXCELLENT' : 'NONE',
      sensorError: null,
      handoffCandidate: null,
      rerouteCount: 0,
      lastRerouteBannerAt: null,
      simPaused: false,
      simDeviateNonce: 0,
      startNonce: s.startNonce + 1,
    })),

  stopLiveNavigation: () =>
    set({
      isLiveActive: false,
      phase: 'IDLE',
      cameraFollowMode: 'FREE_ORBIT',
      routePoints3D: [],
      completedPoints3D: [],
      remainingPoints3D: [],
      turnInstruction: null,
      handoffCandidate: null,
      sensorError: null,
      simPaused: false,
      simDeviateNonce: 0,
    }),

  setMode: (mode) =>
    set({
      mode,
      sensorError: null,
      signalQuality: mode === 'simulator' ? 'EXCELLENT' : 'NONE',
    }),

  setPhase: (phase) => set({ phase }),

  setCameraFollowMode: (cameraFollowMode) => set({ cameraFollowMode }),

  setPreferCovered: (preferCovered) => set({ preferCovered }),

  setSimSpeedMultiplier: (simSpeedMultiplier) => set({ simSpeedMultiplier }),

  toggleSimPaused: () => set((s) => ({ simPaused: !s.simPaused })),

  triggerSimDeviation: () => set((s) => ({ simDeviateNonce: s.simDeviateNonce + 1 })),

  setSensorError: (sensorError) => set({ sensorError }),

  updateLiveFrame: (payload) =>
    set((state) => ({
      userWorldX: payload.userWorldX,
      userWorldZ: payload.userWorldZ,
      userHeadingDeg: payload.userHeadingDeg,
      accuracyMeters: payload.accuracyMeters,
      speedMps: payload.speedMps,
      signalQuality: payload.signalQuality,
      geofenceStatus: payload.geofenceStatus,
      routePoints3D: payload.routePoints3D ?? state.routePoints3D,
      completedPoints3D: payload.completedPoints3D,
      remainingPoints3D: payload.remainingPoints3D,
      offRouteMeters: payload.offRouteMeters,
      turnInstruction: payload.turnInstruction,
      handoffCandidate: payload.handoffCandidate,
      rerouteCount: payload.didReroute ? state.rerouteCount + 1 : state.rerouteCount,
      lastRerouteBannerAt: payload.didReroute ? Date.now() : state.lastRerouteBannerAt,
    })),
}));
