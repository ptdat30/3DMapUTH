'use client';

import React, { useState, useRef, useCallback } from 'react';

export interface MapPoint {
  x: number;
  y: number;
}

export interface UseMapPinchZoomOptions {
  minZoom?: number;
  maxZoom?: number;
  initialZoom?: number;
}

export interface UseMapPinchZoomReturn {
  zoom: number;
  pan: MapPoint;
  isInteracting: boolean;
  zoomIn: () => void;
  zoomOut: () => void;
  resetTransform: () => void;
  setZoom: React.Dispatch<React.SetStateAction<number>>;
  setPan: React.Dispatch<React.SetStateAction<MapPoint>>;
  bindHandlers: {
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
    onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => void;
    onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => void;
    onPointerCancel: (e: React.PointerEvent<HTMLDivElement>) => void;
    onPointerLeave: (e: React.PointerEvent<HTMLDivElement>) => void;
    onWheel: (e: React.WheelEvent<HTMLDivElement>) => void;
  };
}

function getDistance(a: MapPoint, b: MapPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function getMidpoint(a: MapPoint, b: MapPoint): MapPoint {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

/**
 * Hook tương tác bản đồ 2D chuẩn cảm ứng di động:
 * - Chụm / mở 2 ngón tay để Zoom + Pan đồng thời (Pinch-to-Zoom)
 * - Kéo 1 ngón để di chuyển bản đồ mượt không giật khi thả bớt ngón
 * - Chạm đúp (Double-tap) để phóng to 2x / thu về 1x
 * - Cuộn chuột (Wheel) trên máy tính + nút Zoom In / Out
 */
export function useMapPinchZoom({
  minZoom = 0.65,
  maxZoom = 3.2,
  initialZoom = 1,
}: UseMapPinchZoomOptions = {}): UseMapPinchZoomReturn {
  const [zoom, setZoom] = useState<number>(initialZoom);
  const [pan, setPan] = useState<MapPoint>({ x: 0, y: 0 });
  const [isInteracting, setIsInteracting] = useState<boolean>(false);

  const zoomRef = useRef<number>(initialZoom);
  const panRef = useRef<MapPoint>({ x: 0, y: 0 });

  const pointersRef = useRef<Map<number, MapPoint>>(new Map());
  const dragOriginRef = useRef<{ pointer: MapPoint; pan: MapPoint } | null>(null);
  const pinchOriginRef = useRef<{
    dist: number;
    mid: MapPoint;
    zoom: number;
    pan: MapPoint;
  } | null>(null);

  const lastTapRef = useRef<{ time: number; point: MapPoint } | null>(null);

  const clampZoom = useCallback(
    (val: number) => Math.max(minZoom, Math.min(maxZoom, val)),
    [minZoom, maxZoom]
  );

  const applyZoom = useCallback(
    (next: number) => {
      const clamped = clampZoom(next);
      zoomRef.current = clamped;
      setZoom(clamped);
    },
    [clampZoom]
  );

  const applyPan = useCallback((next: MapPoint) => {
    panRef.current = next;
    setPan(next);
  }, []);

  const resetTransform = useCallback(() => {
    applyZoom(initialZoom);
    applyPan({ x: 0, y: 0 });
  }, [applyZoom, applyPan, initialZoom]);

  const zoomIn = useCallback(() => {
    applyZoom(zoomRef.current + 0.35);
  }, [applyZoom]);

  const zoomOut = useCallback(() => {
    applyZoom(zoomRef.current - 0.35);
  }, [applyZoom]);

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      // Bỏ qua nếu chạm trực tiếp vào nút điều khiển UI
      if ((e.target as HTMLElement).closest('button, input, select, a')) return;

      const pt: MapPoint = { x: e.clientX, y: e.clientY };
      pointersRef.current.set(e.pointerId, pt);
      setIsInteracting(true);

      const active = Array.from(pointersRef.current.values());

      if (active.length === 1) {
        // Kiểm tra Double-tap trên điện thoại
        const now = Date.now();
        const prevTap = lastTapRef.current;
        if (prevTap && now - prevTap.time < 280 && getDistance(prevTap.point, pt) < 30) {
          lastTapRef.current = null;
          if (zoomRef.current > 1.35) {
            applyZoom(1);
            applyPan({ x: 0, y: 0 });
          } else {
            applyZoom(2.0);
          }
          return;
        }
        lastTapRef.current = { time: now, point: pt };

        pinchOriginRef.current = null;
        dragOriginRef.current = {
          pointer: pt,
          pan: { ...panRef.current },
        };
      } else if (active.length === 2) {
        // Bắt đầu cử chỉ chụm/mở 2 ngón tay (Pinch-to-Zoom)
        lastTapRef.current = null;
        dragOriginRef.current = null;
        const dist = Math.max(10, getDistance(active[0], active[1]));
        pinchOriginRef.current = {
          dist,
          mid: getMidpoint(active[0], active[1]),
          zoom: zoomRef.current,
          pan: { ...panRef.current },
        };
      }
    },
    [applyZoom, applyPan]
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!pointersRef.current.has(e.pointerId)) return;

      const pt: MapPoint = { x: e.clientX, y: e.clientY };
      pointersRef.current.set(e.pointerId, pt);
      const active = Array.from(pointersRef.current.values());

      if (active.length >= 2 && pinchOriginRef.current) {
        const currDist = Math.max(10, getDistance(active[0], active[1]));
        const currMid = getMidpoint(active[0], active[1]);
        const scaleRatio = currDist / pinchOriginRef.current.dist;
        const nextZoom = clampZoom(pinchOriginRef.current.zoom * scaleRatio);
        const effectiveRatio = nextZoom / pinchOriginRef.current.zoom;

        // Zoom quanh đúng tâm 2 ngón tay (focal-point pinch zoom chuẩn Apple/Google Maps)
        const rect = e.currentTarget.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const offsetX = pinchOriginRef.current.mid.x - centerX;
        const offsetY = pinchOriginRef.current.mid.y - centerY;

        applyZoom(nextZoom);
        applyPan({
          x:
            pinchOriginRef.current.pan.x * effectiveRatio +
            offsetX * (1 - effectiveRatio) +
            (currMid.x - pinchOriginRef.current.mid.x),
          y:
            pinchOriginRef.current.pan.y * effectiveRatio +
            offsetY * (1 - effectiveRatio) +
            (currMid.y - pinchOriginRef.current.mid.y),
        });
      } else if (active.length === 1 && dragOriginRef.current) {
        const dx = active[0].x - dragOriginRef.current.pointer.x;
        const dy = active[0].y - dragOriginRef.current.pointer.y;
        if (Math.hypot(dx, dy) > 10) {
          lastTapRef.current = null;
        }
        applyPan({
          x: dragOriginRef.current.pan.x + dx,
          y: dragOriginRef.current.pan.y + dy,
        });
      }
    },
    [applyZoom, applyPan, clampZoom]
  );

  const handlePointerRelease = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    const remaining = Array.from(pointersRef.current.values());

    if (remaining.length === 0) {
      setIsInteracting(false);
      dragOriginRef.current = null;
      pinchOriginRef.current = null;
    } else if (remaining.length === 1) {
      // Chuyển mượt từ 2 ngón về 1 ngón mà không nhảy vị trí bản đồ
      pinchOriginRef.current = null;
      dragOriginRef.current = {
        pointer: remaining[0],
        pan: { ...panRef.current },
      };
    }
  }, []);

  const onPointerLeave = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === 'mouse') {
        handlePointerRelease(e);
      }
    },
    [handlePointerRelease]
  );

  const onWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      const delta = e.deltaY > 0 ? -0.15 : 0.15;
      applyZoom(zoomRef.current + delta);
    },
    [applyZoom]
  );

  return {
    zoom,
    pan,
    isInteracting,
    zoomIn,
    zoomOut,
    resetTransform,
    setZoom,
    setPan,
    bindHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: handlePointerRelease,
      onPointerCancel: handlePointerRelease,
      onPointerLeave,
      onWheel,
    },
  };
}
