'use client';

import type { DeviceCategory, TelemetryEventType } from '@/types/admin';

const SESSION_KEY = 'uth_telemetry_sid_v1';

function getOrCreateSessionId(): string {
  if (typeof window === 'undefined') return 'ssr';
  try {
    const existing = window.sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const generated =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID().slice(0, 16)
        : `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    window.sessionStorage.setItem(SESSION_KEY, generated);
    return generated;
  } catch {
    return 'anon';
  }
}

function detectDeviceCategory(): DeviceCategory {
  if (typeof window === 'undefined') return 'desktop';
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (isStandalone) return 'pwa';
  return window.innerWidth < 768 ? 'mobile' : 'desktop';
}

export interface TrackTelemetryInput {
  eventType: TelemetryEventType;
  campus?: 'cs1' | 'cs3';
  query?: string;
  buildingCode?: string;
  roomCode?: string;
  qrCode?: string;
  aiStatus?: 'ok' | 'fallback' | 'error';
}

/**
 * Zero-lag fire-and-forget telemetry sender. Uses navigator.sendBeacon so 3D FPS is never blocked.
 */
export function trackTelemetry(input: TrackTelemetryInput): void {
  if (typeof window === 'undefined') return;
  try {
    const payload = JSON.stringify({
      eventType: input.eventType,
      campus: input.campus ?? 'cs1',
      sessionId: getOrCreateSessionId(),
      device: detectDeviceCategory(),
      query: input.query?.slice(0, 150),
      buildingCode: input.buildingCode,
      roomCode: input.roomCode,
      qrCode: input.qrCode,
      aiStatus: input.aiStatus,
    });

    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([payload], { type: 'application/json' });
      const queued = navigator.sendBeacon('/api/telemetry', blob);
      if (queued) return;
    }

    void fetch('/api/telemetry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // Silent fail: telemetry must never throw to UI
  }
}
