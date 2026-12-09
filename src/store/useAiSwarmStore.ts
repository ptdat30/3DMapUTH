'use client';

// ============================================================================
// AI SWARM CURSORS ORCHESTRATION STORE
// Drives crisp, purposeful Figma/Linear-style AI cursors locked onto real
// visible DOM controls (`data-swarm-target`) verified via `elementFromPoint`.
// Never drifts aimlessly across empty viewport percentages. Strictly
// non-blocking (`pointer-events: none`), auto-hides cleanly when done.
// ============================================================================

import { create } from 'zustand';
import type { CopilotAction } from '@/lib/ai/schemas';

export type SwarmAgentId = 'copilot' | 'scout' | 'router' | 'vision';

export interface SwarmAgentCursor {
  id: SwarmAgentId;
  name: string;
  role: string;
  color: string;
  glowColor: string;
  visible: boolean;
  x: number;
  y: number;
  statusText: string;
  targetKey: string | null;
  isClicking: boolean;
}

export interface SwarmClickPulse {
  id: string;
  x: number;
  y: number;
  color: string;
  label?: string;
}

export interface SwarmSpotlightBox {
  id: string;
  left: number;
  top: number;
  width: number;
  height: number;
  color: string;
  label: string;
}

interface AiSwarmState {
  enabled: boolean;
  isSwarmBusy: boolean;
  bannerText: string | null;
  cursors: Record<SwarmAgentId, SwarmAgentCursor>;
  clickPulses: SwarmClickPulse[];
  spotlights: SwarmSpotlightBox[];

  setEnabled: (enabled: boolean) => void;
  moveCursorToDomTarget: (
    agentId: SwarmAgentId,
    targetKey: string,
    statusText: string,
    options?: {
      relX?: number;
      relY?: number;
      spotlightBox?: boolean;
    }
  ) => boolean;
  triggerClickPulse: (
    agentId: SwarmAgentId,
    targetKey?: string | null,
    spotlightLabel?: string
  ) => void;
  setBannerText: (text: string | null) => void;
  setSwarmBusy: (busy: boolean) => void;
  hideAllCursors: () => void;
}

const INITIAL_CURSORS: Record<SwarmAgentId, SwarmAgentCursor> = {
  copilot: {
    id: 'copilot',
    name: 'UTH Co-Pilot',
    role: 'Điều phối AI',
    color: '#2563EB',
    glowColor: 'rgba(37, 99, 235, 0.32)',
    visible: false,
    x: 240,
    y: 120,
    statusText: '',
    targetKey: null,
    isClicking: false,
  },
  scout: {
    id: 'scout',
    name: 'Spatial Scout',
    role: 'Định vị Tòa nhà',
    color: '#10B981',
    glowColor: 'rgba(16, 185, 129, 0.32)',
    visible: false,
    x: 160,
    y: 260,
    statusText: '',
    targetKey: null,
    isClicking: false,
  },
  router: {
    id: 'router',
    name: 'Route Architect',
    role: 'Dẫn đường 3D/2D',
    color: '#7C3AED',
    glowColor: 'rgba(124, 58, 237, 0.32)',
    visible: false,
    x: 320,
    y: 340,
    statusText: '',
    targetKey: null,
    isClicking: false,
  },
  vision: {
    id: 'vision',
    name: 'Vision Analyst',
    role: 'Thị giác AI',
    color: '#F59E0B',
    glowColor: 'rgba(245, 158, 11, 0.32)',
    visible: false,
    x: 220,
    y: 220,
    statusText: '',
    targetKey: null,
    isClicking: false,
  },
};

/**
 * Resolve a DOM target ONLY if it is genuinely mounted, inside the viewport,
 * and NOT covered by another modal/drawer at its interaction point.
 */
function resolveVisibleDomRect(targetKey: string, relX = 0.5, relY = 0.5): DOMRect | null {
  if (typeof document === 'undefined' || typeof window === 'undefined') return null;
  const el = document.querySelector(`[data-swarm-target="${targetKey}"]`);
  if (!el) return null;

  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  if (
    rect.right <= 8 ||
    rect.bottom <= 8 ||
    rect.left >= window.innerWidth - 8 ||
    rect.top >= window.innerHeight - 8
  ) {
    return null;
  }

  const probeX = Math.max(2, Math.min(window.innerWidth - 2, rect.left + rect.width * relX));
  const probeY = Math.max(2, Math.min(window.innerHeight - 2, rect.top + rect.height * relY));
  const topEl = document.elementFromPoint(probeX, probeY);
  if (topEl && !el.contains(topEl) && !topEl.contains(el)) {
    return null;
  }

  return rect;
}

function clampToViewport(x: number, y: number): { x: number; y: number } {
  if (typeof window === 'undefined') return { x, y };
  return {
    x: Math.max(12, Math.min(window.innerWidth - 110, x)),
    y: Math.max(12, Math.min(window.innerHeight - 36, y)),
  };
}

let activeTimers: number[] = [];

function clearSwarmTimers(): void {
  if (typeof window === 'undefined') return;
  for (const id of activeTimers) {
    window.clearTimeout(id);
  }
  activeTimers = [];
}

function scheduleSwarmStep(delayMs: number, fn: () => void): void {
  if (typeof window === 'undefined') return;
  const id = window.setTimeout(fn, delayMs);
  activeTimers.push(id);
}

/**
 * Poll briefly (every 70ms up to maxWaitMs) for a newly mounted target button
 * (e.g. StepBottomSheet CTA or freshly rendered assistant action badge).
 */
function waitForVisibleDomTarget(
  targetKeys: string[],
  maxWaitMs: number,
  onFound: (matchedKey: string) => void,
  onTimeout?: () => void
): void {
  const startedAt = Date.now();
  const attempt = () => {
    for (const key of targetKeys) {
      if (resolveVisibleDomRect(key)) {
        onFound(key);
        return;
      }
    }
    if (Date.now() - startedAt >= maxWaitMs) {
      onTimeout?.();
      return;
    }
    scheduleSwarmStep(70, attempt);
  };
  scheduleSwarmStep(40, attempt);
}

export const useAiSwarmStore = create<AiSwarmState>((set, get) => ({
  enabled: true,
  isSwarmBusy: false,
  bannerText: null,
  cursors: INITIAL_CURSORS,
  clickPulses: [],
  spotlights: [],

  setEnabled: (enabled) => {
    if (!enabled) {
      clearSwarmTimers();
      get().hideAllCursors();
    }
    set({ enabled });
  },

  moveCursorToDomTarget: (agentId, targetKey, statusText, options) => {
    if (!get().enabled || typeof window === 'undefined') return false;

    const relX = options?.relX ?? 0.5;
    const relY = options?.relY ?? 0.5;
    const rect = resolveVisibleDomRect(targetKey, relX, relY);
    if (!rect) return false;

    const { x, y } = clampToViewport(
      rect.left + rect.width * relX,
      rect.top + rect.height * relY
    );

    const spotlightId = `hover_${agentId}_${targetKey}`;

    set((state) => ({
      cursors: {
        ...state.cursors,
        [agentId]: {
          ...state.cursors[agentId],
          visible: true,
          x,
          y,
          statusText,
          targetKey,
        },
      },
      spotlights: options?.spotlightBox
        ? [
            {
              id: spotlightId,
              left: rect.left - 3,
              top: rect.top - 3,
              width: rect.width + 6,
              height: rect.height + 6,
              color: state.cursors[agentId].color,
              label: statusText,
            },
          ]
        : state.spotlights,
    }));

    return true;
  },

  triggerClickPulse: (agentId, targetKey, spotlightLabel) => {
    const state = get();
    if (!state.enabled || typeof window === 'undefined') return;
    const cursor = state.cursors[agentId];
    if (!cursor) return;

    const resolvedKey = targetKey ?? cursor.targetKey;
    const rect = resolvedKey ? resolveVisibleDomRect(resolvedKey) : null;
    if (!rect && !cursor.visible) return;

    const pulseX = rect ? rect.left + rect.width * 0.5 : cursor.x;
    const pulseY = rect ? rect.top + rect.height * 0.5 : cursor.y;
    const pulseId = `pulse_${agentId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    set((prev) => ({
      cursors: {
        ...prev.cursors,
        [agentId]: {
          ...prev.cursors[agentId],
          isClicking: true,
        },
      },
      clickPulses: [
        ...prev.clickPulses.slice(-4),
        {
          id: pulseId,
          x: pulseX,
          y: pulseY,
          color: cursor.color,
          label: spotlightLabel,
        },
      ],
      spotlights: rect
        ? [
            {
              id: pulseId,
              left: rect.left - 3,
              top: rect.top - 3,
              width: rect.width + 6,
              height: rect.height + 6,
              color: cursor.color,
              label: spotlightLabel ?? cursor.name,
            },
          ]
        : prev.spotlights,
    }));

    scheduleSwarmStep(200, () => {
      set((prev) => ({
        cursors: {
          ...prev.cursors,
          [agentId]: {
            ...prev.cursors[agentId],
            isClicking: false,
          },
        },
      }));
    });

    scheduleSwarmStep(800, () => {
      set((prev) => ({
        clickPulses: prev.clickPulses.filter((p) => p.id !== pulseId),
        spotlights: prev.spotlights.filter((s) => s.id !== pulseId),
      }));
    });
  },

  setBannerText: (bannerText) => set({ bannerText }),

  setSwarmBusy: (isSwarmBusy) => set({ isSwarmBusy }),

  hideAllCursors: () => {
    set((state) => ({
      isSwarmBusy: false,
      bannerText: null,
      clickPulses: [],
      spotlights: [],
      cursors: {
        copilot: { ...state.cursors.copilot, visible: false, isClicking: false },
        scout: { ...state.cursors.scout, visible: false, isClicking: false },
        router: { ...state.cursors.router, visible: false, isClicking: false },
        vision: { ...state.cursors.vision, visible: false, isClicking: false },
      },
    }));
  },
}));

// ============================================================================
// PURPOSEFUL, ZERO-DRIFT AI CURSOR CHOREOGRAPHIES
// ============================================================================

/**
 * Phase 1 (Copilot Thinking):
 * Anchor ONE cursor steadily onto the live thinking indicator inside the drawer
 * (and only hint the building dock if visibly unobstructed on desktop).
 * Never hovers over empty space.
 */
export function startCopilotThinkingSwarm(userQuery: string): void {
  const store = useAiSwarmStore.getState();
  if (!store.enabled || typeof window === 'undefined') return;

  clearSwarmTimers();
  store.setSwarmBusy(true);

  const lower = userQuery.toLowerCase();
  const statusLabel =
    lower.includes('đường') || lower.includes('phòng')
      ? 'Đang tìm tuyến ngắn nhất...'
      : lower.includes('2d') || lower.includes('sơ đồ')
        ? 'Đang tra cứu sơ đồ 2D...'
        : 'Đang tổng hợp dữ liệu UTH...';

  // Anchor cleanly onto the newly mounted thinking bubble inside AiCopilotDrawer
  waitForVisibleDomTarget(
    ['copilot-thinking-card', 'copilot-send-btn'],
    350,
    (key) => {
      const s = useAiSwarmStore.getState();
      if (!s.isSwarmBusy) return;
      s.moveCursorToDomTarget('copilot', key, statusLabel, {
        relX: key === 'copilot-thinking-card' ? 0.88 : 0.5,
        relY: 0.5,
        spotlightBox: key === 'copilot-thinking-card',
      });
    }
  );
}

/**
 * Phase 2 (Executing Spatial Action):
 * Cursor explicitly targets & clicks ONLY visible, uncovered DOM buttons:
 * - Either clicks the newly rendered action badge inside Copilot Drawer (`copilot-latest-action-0`)
 * - Or (when Drawer is closed / on wide desktop) clicks the real building dock pill + StepBottomSheet CTA.
 */
export function runCopilotActionsSwarm(
  actions: CopilotAction[],
  onDispatchOne: (action: CopilotAction) => void
): void {
  const store = useAiSwarmStore.getState();
  clearSwarmTimers();

  if (!store.enabled || typeof window === 'undefined' || actions.length === 0) {
    for (const a of actions) onDispatchOne(a);
    store.hideAllCursors();
    return;
  }

  store.setSwarmBusy(true);

  const primaryAction = actions[0];
  const remainingActions = actions.slice(1);

  const buildingCode =
    primaryAction.type === 'highlightBuilding' ||
    primaryAction.type === 'openNavigationFlow' ||
    primaryAction.type === 'openBuilding2DMap'
      ? primaryAction.payload.buildingCode
      : null;

  const dockTarget = buildingCode ? `building-dock-${buildingCode}` : null;
  const actionLabel =
    primaryAction.type === 'openNavigationFlow'
      ? `Chọn đích ${primaryAction.payload.roomCode}`
      : primaryAction.type === 'openBuilding2DMap'
        ? `Mở 2D ${primaryAction.payload.buildingCode.replace('toa_', 'Tòa ').toUpperCase()}`
        : `Focus ${primaryAction.payload.buildingCode.replace('toa_', 'Tòa ').toUpperCase()}`;

  // Step 1: Prefer visible building dock if unobstructed; otherwise click latest Copilot action chip
  const candidateTargets = [
    ...(dockTarget ? [dockTarget] : []),
    'copilot-latest-action-0',
  ];

  waitForVisibleDomTarget(
    candidateTargets,
    380,
    (matchedKey) => {
      const s = useAiSwarmStore.getState();
      const agent: SwarmAgentId = matchedKey.startsWith('building-dock') ? 'scout' : 'copilot';

      s.moveCursorToDomTarget(agent, matchedKey, actionLabel, {
        relX: 0.5,
        relY: 0.5,
        spotlightBox: true,
      });

      scheduleSwarmStep(260, () => {
        const cur = useAiSwarmStore.getState();
        cur.triggerClickPulse(agent, matchedKey, actionLabel);
        for (const act of actions) onDispatchOne(act);

        // Step 2: If navigation flow opened StepBottomSheet visibly, glide Route Architect onto CTA
        if (primaryAction.type === 'openNavigationFlow') {
          waitForVisibleDomTarget(
            ['step-live-demo-btn', 'step-open-2d-btn'],
            750,
            (ctaKey) => {
              const s2 = useAiSwarmStore.getState();
              const ctaText =
                ctaKey === 'step-live-demo-btn'
                  ? `Sẵn sàng đi thử -> ${primaryAction.payload.roomCode}`
                  : `Sẵn sàng vào 2D ${primaryAction.payload.roomCode}`;
              s2.moveCursorToDomTarget('router', ctaKey, ctaText, {
                relX: 0.5,
                relY: 0.5,
                spotlightBox: true,
              });
              scheduleSwarmStep(240, () => {
                useAiSwarmStore.getState().triggerClickPulse('router', ctaKey, primaryAction.payload.roomCode);
                scheduleSwarmStep(650, () => {
                  useAiSwarmStore.getState().hideAllCursors();
                });
              });
            },
            () => {
              scheduleSwarmStep(500, () => {
                useAiSwarmStore.getState().hideAllCursors();
              });
            }
          );
        } else {
          // Also dispatch any trailing actions cleanly
          if (remainingActions.length > 0 && dockTarget !== matchedKey) {
            // already dispatched in the loop above
          }
          scheduleSwarmStep(600, () => {
            useAiSwarmStore.getState().hideAllCursors();
          });
        }
      });
    },
    () => {
      // No uncovered target found right now -> dispatch immediately without waving cursor
      for (const act of actions) onDispatchOne(act);
      useAiSwarmStore.getState().hideAllCursors();
    }
  );
}

/**
 * Vision AI Scanners (Where Am I & Schedule Scanner):
 * Locks a single cursor strictly inside the real uploaded image preview container
 * while scanning, then snaps directly onto the result button when finished.
 */
export function runVisionSwarm(
  phase: 'scanning' | 'complete',
  message: string,
  previewTargetKey = 'vision-preview-box',
  resultTargetKey = 'vision-result-focus-btn'
): void {
  const store = useAiSwarmStore.getState();
  if (!store.enabled || typeof window === 'undefined') return;

  clearSwarmTimers();

  if (phase === 'scanning') {
    store.setSwarmBusy(true);
    waitForVisibleDomTarget([previewTargetKey, 'vision-analyze-btn', 'schedule-scan-btn'], 250, (key) => {
      const s = useAiSwarmStore.getState();
      if (!s.isSwarmBusy) return;
      s.moveCursorToDomTarget('vision', key, message, {
        relX: 0.32,
        relY: 0.42,
        spotlightBox: true,
      });

      // Single deliberate reading sweep across the exact preview image bounds
      if (key === previewTargetKey) {
        scheduleSwarmStep(650, () => {
          const cur = useAiSwarmStore.getState();
          if (!cur.isSwarmBusy) return;
          cur.moveCursorToDomTarget('vision', key, 'Đọc biển phòng & ký hiệu...', {
            relX: 0.68,
            relY: 0.58,
            spotlightBox: true,
          });
        });
      }
    });
    return;
  }

  waitForVisibleDomTarget(
    [resultTargetKey],
    550,
    (key) => {
      const s = useAiSwarmStore.getState();
      s.moveCursorToDomTarget('vision', key, message, {
        relX: 0.5,
        relY: 0.5,
        spotlightBox: true,
      });
      scheduleSwarmStep(240, () => {
        useAiSwarmStore.getState().triggerClickPulse('vision', key, 'Xong');
        scheduleSwarmStep(650, () => {
          useAiSwarmStore.getState().hideAllCursors();
        });
      });
    },
    () => {
      useAiSwarmStore.getState().hideAllCursors();
    }
  );
}

/**
 * Guided Tour Focus:
 * Single Spatial Scout cursor clicks the exact building dock pill once and clears cleanly.
 */
export function runTourSwarm(buildingCode: string, title: string): void {
  const store = useAiSwarmStore.getState();
  if (!store.enabled || typeof window === 'undefined') return;

  clearSwarmTimers();
  const dockKey = `building-dock-${buildingCode}`;
  const moved = store.moveCursorToDomTarget('scout', dockKey, title, {
    relX: 0.5,
    relY: 0.5,
    spotlightBox: true,
  });

  if (!moved) {
    store.hideAllCursors();
    return;
  }

  store.setSwarmBusy(true);
  scheduleSwarmStep(220, () => {
    useAiSwarmStore.getState().triggerClickPulse('scout', dockKey, title);
    scheduleSwarmStep(650, () => {
      useAiSwarmStore.getState().hideAllCursors();
    });
  });
}

/**
 * NOC Digital Twin AI Panel:
 * Locks cursor onto the real `AI Chẩn đoán` button while analyzing, then cleanly hides.
 */
export function runNocAnalysisSwarm(phase: 'analyzing' | 'complete', summaryText?: string): void {
  const store = useAiSwarmStore.getState();
  if (!store.enabled || typeof window === 'undefined') return;

  clearSwarmTimers();

  if (phase === 'analyzing') {
    store.setSwarmBusy(true);
    store.moveCursorToDomTarget('copilot', 'noc-analyze-btn', 'Đang quét telemetry WiFi...', {
      relX: 0.5,
      relY: 0.5,
      spotlightBox: true,
    });
    return;
  }

  const label = summaryText || 'Hoàn tất chẩn đoán NOC';
  const moved = store.moveCursorToDomTarget('scout', 'noc-advisor-panel', label, {
    relX: 0.5,
    relY: 0.25,
    spotlightBox: true,
  });

  if (!moved) {
    store.hideAllCursors();
    return;
  }

  scheduleSwarmStep(220, () => {
    useAiSwarmStore.getState().triggerClickPulse('scout', 'noc-advisor-panel', 'Đã focus');
    scheduleSwarmStep(600, () => {
      useAiSwarmStore.getState().hideAllCursors();
    });
  });
}
