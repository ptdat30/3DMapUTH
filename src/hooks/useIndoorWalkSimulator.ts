'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Shared 2D walking path simulation hook (requestAnimationFrame loop from progress 0 -> 1).
 */
export function useIndoorWalkSimulator(
  initialProgress = 0.08,
  durationMs = 7500,
  onComplete?: () => void
) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [simProgress, setSimProgress] = useState(initialProgress);
  const animRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const baseProgressRef = useRef<number>(initialProgress);
  const onCompleteRef = useRef<(() => void) | undefined>(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const stopSimulation = useCallback(() => {
    setIsPlaying(false);
    if (animRef.current !== null) {
      cancelAnimationFrame(animRef.current);
      animRef.current = null;
    }
  }, []);

  const resetProgress = useCallback(
    (value = 0.08) => {
      stopSimulation();
      setSimProgress(value);
      baseProgressRef.current = value;
    },
    [stopSimulation]
  );

  const toggleSimulation = useCallback(() => {
    setIsPlaying((prev) => {
      const next = !prev;
      if (next) {
        const startVal = simProgress >= 0.98 ? 0.02 : simProgress;
        baseProgressRef.current = startVal;
        startTimeRef.current = null;
        if (simProgress >= 0.98) {
          setSimProgress(0.02);
        }
      }
      return next;
    });
  }, [simProgress]);

  useEffect(() => {
    if (!isPlaying) {
      if (animRef.current !== null) {
        cancelAnimationFrame(animRef.current);
        animRef.current = null;
      }
      return;
    }

    const tick = (now: number) => {
      if (startTimeRef.current === null) {
        startTimeRef.current = now;
      }
      const elapsed = now - startTimeRef.current;
      const next = Math.min(1, baseProgressRef.current + elapsed / durationMs);
      setSimProgress(next);

      if (next >= 1) {
        setIsPlaying(false);
        animRef.current = null;
        onCompleteRef.current?.();
        return;
      }
      animRef.current = requestAnimationFrame(tick);
    };

    animRef.current = requestAnimationFrame(tick);
    return () => {
      if (animRef.current !== null) {
        cancelAnimationFrame(animRef.current);
        animRef.current = null;
      }
    };
  }, [isPlaying, durationMs]);

  return {
    isPlaying,
    simProgress,
    setSimProgress,
    toggleSimulation,
    stopSimulation,
    resetProgress,
  };
}
