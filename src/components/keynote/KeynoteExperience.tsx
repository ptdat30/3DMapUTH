'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Keynote3DCanvas } from './Keynote3DCanvas';
import { KeynoteHudOverlay } from './KeynoteHudOverlay';
import { AiLaserPreset, KEYNOTE_SLIDES } from './keynoteData';

export function KeynoteExperience() {
  const [slideIndex, setSlideIndex] = useState(0);
  const [exploded2D, setExploded2D] = useState(false);
  const [activeLaser, setActiveLaser] = useState<AiLaserPreset | null>(null);
  const [scanPulseKey, setScanPulseKey] = useState(1);
  const [showOverview, setShowOverview] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const lastWheelRef = useRef(0);

  const goTo = useCallback((idx: number) => {
    const clamped = Math.max(0, Math.min(KEYNOTE_SLIDES.length - 1, idx));
    setSlideIndex(clamped);
    setScanPulseKey((k) => k + 1);
    if (clamped !== 6) setExploded2D(false);
    if (clamped !== 7) setActiveLaser(null);
  }, []);

  const next = useCallback(() => {
    goTo(slideIndex + 1);
  }, [goTo, slideIndex]);

  const prev = useCallback(() => {
    goTo(slideIndex - 1);
  }, [goTo, slideIndex]);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen browser restrictions
    }
  }, []);

  useEffect(() => {
    const syncFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', syncFs);
    return () => document.removeEventListener('fullscreenchange', syncFs);
  }, []);

  // Keyboard navigation: Left / Right / Space / G (Overview) / Esc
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

      if (e.key === 'g' || e.key === 'G') {
        e.preventDefault();
        setShowOverview((v) => !v);
        return;
      }
      if (e.key === 'Escape' && showOverview) {
        e.preventDefault();
        setShowOverview(false);
        return;
      }
      if (showOverview) return;

      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        next();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        prev();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [next, prev, showOverview]);

  // Debounced Mouse Wheel navigation (skips live iframe & overview modal)
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (showOverview) return;
      if (Math.abs(e.deltaY) < 32) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('iframe')) return;

      const now = Date.now();
      if (now - lastWheelRef.current < 750) return;
      lastWheelRef.current = now;

      if (e.deltaY > 0) {
        next();
      } else {
        prev();
      }
    };

    window.addEventListener('wheel', onWheel, { passive: true });
    return () => window.removeEventListener('wheel', onWheel);
  }, [next, prev, showOverview]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#060b13] text-slate-100 select-none">
      {/* Persistent 100vw x 100vh Single 3D WebGL Canvas */}
      <Keynote3DCanvas
        slideIndex={slideIndex}
        exploded2D={exploded2D}
        activeLaser={activeLaser}
        scanPulseKey={scanPulseKey}
      />

      {/* Kinetic Typography & Interactive 12-Slide HUD Layer */}
      <KeynoteHudOverlay
        slideIndex={slideIndex}
        onGoTo={goTo}
        onNext={next}
        onPrev={prev}
        exploded2D={exploded2D}
        onToggleExploded2D={() => setExploded2D((v) => !v)}
        activeLaser={activeLaser}
        onSelectLaser={(preset) => setActiveLaser(preset)}
        onTriggerScan={() => setScanPulseKey((k) => k + 1)}
        showOverview={showOverview}
        onToggleOverview={() => setShowOverview((v) => !v)}
        isFullscreen={isFullscreen}
        onToggleFullscreen={toggleFullscreen}
      />
    </div>
  );
}
