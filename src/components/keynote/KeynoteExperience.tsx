'use client';

import React, { useCallback, useEffect, useRef } from 'react';
import { Keynote3DCanvas } from './Keynote3DCanvas';
import { KeynoteHudOverlay } from './KeynoteHudOverlay';
import { KEYNOTE_SLIDES } from './keynoteData';
import { useKeynoteStore } from './useKeynoteStore';

export function KeynoteExperience() {
  const slideIndex = useKeynoteStore((s) => s.slideIndex);
  const lastWheelRef = useRef(0);
  const spec = KEYNOTE_SLIDES[slideIndex] ?? KEYNOTE_SLIDES[0];

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore browser fullscreen permission restrictions
    }
  }, []);

  useEffect(() => {
    const syncFs = () =>
      useKeynoteStore.getState().setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', syncFs);
    return () => document.removeEventListener('fullscreenchange', syncFs);
  }, []);

  // Keyboard navigation using store.getState()
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      const state = useKeynoteStore.getState();

      // Pause slide navigation while the evidence photo lightbox is open
      if (state.activeEvidenceId) {
        if (e.key === 'Escape') {
          e.preventDefault();
          state.setActiveEvidenceId(null);
        }
        return;
      }

      if (e.key === 'g' || e.key === 'G') {
        e.preventDefault();
        state.toggleOverview();
        return;
      }
      if (e.key === 'Escape' && state.showOverview) {
        e.preventDefault();
        state.setShowOverview(false);
        return;
      }
      if (state.showOverview) return;

      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        state.next();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        state.prev();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Debounced Mouse Wheel navigation
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      const state = useKeynoteStore.getState();
      if (state.showOverview || state.activeEvidenceId) return;
      if (Math.abs(e.deltaY) < 32) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('iframe')) return;

      const now = Date.now();
      if (now - lastWheelRef.current < 750) return;
      lastWheelRef.current = now;

      if (e.deltaY > 0) {
        state.next();
      } else {
        state.prev();
      }
    };

    window.addEventListener('wheel', onWheel, { passive: true });
    return () => window.removeEventListener('wheel', onWheel);
  }, []);

  const bgClass =
    spec.theme === 'light'
      ? 'bg-[#F4F6F9] text-[#0F172A]'
      : spec.theme === 'dawn'
        ? 'bg-[linear-gradient(180deg,#1B2838_0%,#2C3E50_44%,#785B42_82%,#C69A63_100%)] text-[#F8FAFC]'
        : 'bg-[radial-gradient(ellipse_at_50%_0%,#162032_0%,#0B111B_74%)] text-[#F8FAFC]';

  return (
    <div
      className={`relative h-screen w-screen overflow-hidden select-none transition-colors duration-700 ${bgClass}`}
    >
      {/* Persistent Single 3D WebGL Canvas (hidden cleanly on Slides 04, 05, 06) */}
      <Keynote3DCanvas />

      {/* 12-Slide Interactive Presentation Layer */}
      <KeynoteHudOverlay onToggleFullscreen={toggleFullscreen} />
    </div>
  );
}
