'use client';

import { create } from 'zustand';
import { AiLaserPreset, KEYNOTE_SLIDES } from './keynoteData';

interface KeynoteState {
  slideIndex: number;
  exploded2D: boolean;
  reAnchored: boolean;
  reAnchorCount: number;
  activeLaser: AiLaserPreset | null;
  scanPulseKey: number;
  activeNodeId: string | null;
  simulateDbFail: boolean;
  activeEvidenceId: string | null;
  showOverview: boolean;
  isFullscreen: boolean;

  goTo: (idx: number) => void;
  next: () => void;
  prev: () => void;
  toggleExploded2D: () => void;
  triggerReAnchor: () => void;
  setActiveLaser: (preset: AiLaserPreset | null) => void;
  triggerScan: () => void;
  setActiveNodeId: (id: string | null) => void;
  toggleSimulateDbFail: () => void;
  setActiveEvidenceId: (id: string | null) => void;
  setShowOverview: (v: boolean) => void;
  toggleOverview: () => void;
  setIsFullscreen: (v: boolean) => void;
}

export const useKeynoteStore = create<KeynoteState>((set, get) => ({
  slideIndex: 0,
  exploded2D: false,
  reAnchored: false,
  reAnchorCount: 0,
  activeLaser: null,
  scanPulseKey: 1,
  activeNodeId: null,
  simulateDbFail: false,
  activeEvidenceId: null,
  showOverview: false,
  isFullscreen: false,

  goTo: (idx) => {
    const clamped = Math.max(0, Math.min(KEYNOTE_SLIDES.length - 1, idx));
    set((s) => ({
      slideIndex: clamped,
      scanPulseKey: s.scanPulseKey + 1,
      exploded2D: clamped === 7 ? s.exploded2D : false,
      reAnchored: clamped === 7 ? s.reAnchored : false,
      activeLaser: clamped === 8 ? s.activeLaser : null,
      activeNodeId: clamped === 5 ? s.activeNodeId : null,
      simulateDbFail: clamped === 5 ? s.simulateDbFail : false,
      activeEvidenceId: clamped === 1 ? s.activeEvidenceId : null,
    }));
  },

  next: () => {
    const { slideIndex, goTo } = get();
    goTo(slideIndex + 1);
  },

  prev: () => {
    const { slideIndex, goTo } = get();
    goTo(slideIndex - 1);
  },

  toggleExploded2D: () =>
    set((s) => ({
      exploded2D: !s.exploded2D,
      reAnchored: false,
    })),

  triggerReAnchor: () =>
    set((s) => ({
      exploded2D: true,
      reAnchored: true,
      reAnchorCount: s.reAnchorCount + 1,
    })),

  setActiveLaser: (preset) => set({ activeLaser: preset }),

  triggerScan: () => set((s) => ({ scanPulseKey: s.scanPulseKey + 1 })),

  setActiveNodeId: (id) => set({ activeNodeId: id }),

  toggleSimulateDbFail: () =>
    set((s) => ({ simulateDbFail: !s.simulateDbFail })),

  setActiveEvidenceId: (id) => set({ activeEvidenceId: id }),

  setShowOverview: (v) => set({ showOverview: v }),

  toggleOverview: () => set((s) => ({ showOverview: !s.showOverview })),

  setIsFullscreen: (v) => set({ isFullscreen: v }),
}));
