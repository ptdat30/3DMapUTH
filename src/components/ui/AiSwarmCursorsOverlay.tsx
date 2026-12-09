'use client';

// ============================================================================
// AI SWARM CURSORS MULTIPLAYER OVERLAY
// Renders crisp Figma/Linear-style AI agent pointers, target bounding
// spotlight frames, and click shockwaves over real DOM targets.
// Strictly `pointer-events-none` and clutter-free.
// ============================================================================

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAiSwarmStore, type SwarmAgentCursor } from '@/store/useAiSwarmStore';

function MultiplayerPointerSvg({ color }: { color: string }) {
  return (
    <svg
      width="20"
      height="22"
      viewBox="0 0 22 24"
      fill="none"
      className="drop-shadow-[0_3px_8px_rgba(15,23,42,0.42)]"
      aria-hidden="true"
    >
      <path
        d="M3.2 2.2L19.4 10.1C20.2 10.5 20.1 11.7 19.2 11.9L12.1 13.7L9.3 20.4C8.9 21.3 7.7 21.2 7.4 20.3L2.1 3.4C1.8 2.5 2.5 1.8 3.2 2.2Z"
        fill={color}
        stroke="#FFFFFF"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function AgentCursorNode({ cursor }: { cursor: SwarmAgentCursor }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.72, x: cursor.x, y: cursor.y }}
      animate={{
        opacity: 1,
        scale: cursor.isClicking ? 0.85 : 1,
        x: cursor.x,
        y: cursor.y,
      }}
      exit={{ opacity: 0, scale: 0.7 }}
      transition={{
        x: { type: 'spring', stiffness: 380, damping: 32, mass: 0.55 },
        y: { type: 'spring', stiffness: 380, damping: 32, mass: 0.55 },
        scale: { type: 'spring', stiffness: 550, damping: 28 },
        opacity: { duration: 0.16 },
      }}
      className="fixed top-0 left-0 will-change-transform select-none pointer-events-none"
      style={{ zIndex: 96 }}
    >
      {/* Tip anchored strictly at (cursor.x, cursor.y) */}
      <div className="relative -translate-x-[3px] -translate-y-[2px]">
        <MultiplayerPointerSvg color={cursor.color} />

        {/* Sleek Single-Line/Compact Agent Pill */}
        <div
          className="ml-4 -mt-1 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-white shadow-lg border border-white/30 backdrop-blur-md whitespace-nowrap"
          style={{
            backgroundColor: cursor.color,
            boxShadow: `0 6px 18px ${cursor.glowColor}`,
          }}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse shrink-0" />
          <span className="text-[10.5px] font-extrabold tracking-tight">
            {cursor.name}
          </span>
          {cursor.statusText && (
            <span className="text-[10px] font-medium text-white/90 max-w-[165px] truncate border-l border-white/25 pl-1.5">
              {cursor.statusText}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}

export function AiSwarmCursorsOverlay() {
  const enabled = useAiSwarmStore((s) => s.enabled);
  const cursorsMap = useAiSwarmStore((s) => s.cursors);
  const clickPulses = useAiSwarmStore((s) => s.clickPulses);
  const spotlights = useAiSwarmStore((s) => s.spotlights);

  if (!enabled) return null;

  const visibleCursors = Object.values(cursorsMap).filter((c) => c.visible);
  const isAnythingVisible =
    visibleCursors.length > 0 || clickPulses.length > 0 || spotlights.length > 0;

  if (!isAnythingVisible) return null;

  return (
    <div
      className="fixed inset-0 z-[95] pointer-events-none overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* 1. Target Bounding Spotlight Frame */}
      <AnimatePresence>
        {spotlights.map((box) => (
          <motion.div
            key={box.id}
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed rounded-2xl pointer-events-none"
            style={{
              left: box.left,
              top: box.top,
              width: box.width,
              height: box.height,
              border: `2px solid ${box.color}`,
              boxShadow: `0 0 0 3px ${box.color}24, 0 0 14px ${box.color}48`,
            }}
          />
        ))}
      </AnimatePresence>

      {/* 2. Click Shockwave Ripples */}
      <AnimatePresence>
        {clickPulses.map((pulse) => (
          <motion.div
            key={pulse.id}
            initial={{ opacity: 0.9, scale: 0.35 }}
            animate={{ opacity: 0, scale: 2.1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className="fixed w-9 h-9 -ml-4.5 -mt-4.5 rounded-full pointer-events-none"
            style={{
              left: pulse.x,
              top: pulse.y,
              border: `2.5px solid ${pulse.color}`,
              backgroundColor: `${pulse.color}22`,
            }}
          />
        ))}
      </AnimatePresence>

      {/* 3. Multi-Agent Cursors */}
      <AnimatePresence>
        {visibleCursors.map((cursor) => (
          <AgentCursorNode key={cursor.id} cursor={cursor} />
        ))}
      </AnimatePresence>
    </div>
  );
}
