'use client';

// ============================================================================
// REUSABLE 2D SVG LIVE TRACKING LAYER (Indoor Corridor-Constrained PDR + Simulator)
// Drop directly inside any Building[A..F]2DNavigator <svg> right before </svg>.
// Renders:
// 1. Completed trail behind user (muted slate dashed line).
// 2. Remaining active route ahead of user (vibrant Google/Apple blue line).
// 3. Rotating Heading Vision Cone aligned to compass / corridor tangent.
// 4. Pulsing live blue user dot (turns amber when walking wrong way).
// ============================================================================

import React from 'react';
import type { Point2D } from '@/lib/routing/indoorCorridorSnap';

export interface IndoorLiveTrackingLayerProps {
  visible: boolean;
  completedPathD: string;
  remainingPathD: string;
  userPoint: Point2D;
  headingDeg: number; // Clockwise from SVG -Y (0 = up, 90 = right, 180 = down, 270 = left)
  isWalkingWrongWay?: boolean;
  scale?: number;
}

export function IndoorLiveTrackingLayer({
  visible,
  completedPathD,
  remainingPathD,
  userPoint,
  headingDeg,
  isWalkingWrongWay = false,
  scale = 1,
}: IndoorLiveTrackingLayerProps) {
  if (!visible) return null;

  const puckColor = isWalkingWrongWay ? '#F59E0B' : '#1A63EB';
  const coneColor = isWalkingWrongWay ? '#FBBF24' : '#38BDF8';

  return (
    <g id="indoor-live-tracking-layer" pointerEvents="none">
      {/* 1. Completed path behind user */}
      {completedPathD && (
        <path
          d={completedPathD}
          fill="none"
          stroke="#94A3B8"
          strokeWidth={6 * scale}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="10 8"
          opacity={0.75}
        />
      )}

      {/* 2. Remaining active route ahead of user */}
      {remainingPathD && (
        <g>
          <path
            d={remainingPathD}
            fill="none"
            stroke="#93C5FD"
            strokeWidth={13 * scale}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.45}
          />
          <path
            d={remainingPathD}
            fill="none"
            stroke="#1A63EB"
            strokeWidth={7 * scale}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}

      {/* 3. Live User Position Puck + Rotating Heading Cone */}
      <g transform={`translate(${userPoint.x}, ${userPoint.y})`}>
        {/* Directional Heading Vision Cone (points upward -Y at 0 deg) */}
        <g transform={`rotate(${headingDeg})`}>
          <path
            d={`M 0 0 L ${-22 * scale} ${-46 * scale} A ${50 * scale} ${50 * scale} 0 0 1 ${22 * scale} ${-46 * scale} Z`}
            fill={coneColor}
            opacity={0.34}
          />
        </g>

        {/* Soft Pulse Accuracy Halo */}
        <circle
          cx={0}
          cy={0}
          r={22 * scale}
          fill={puckColor}
          opacity={0.18}
        >
          <animate
            attributeName="r"
            values={`${15 * scale};${28 * scale};${15 * scale}`}
            dur="2.1s"
            repeatCount="indefinite"
          />
          <animate
            attributeName="opacity"
            values="0.28;0.05;0.28"
            dur="2.1s"
            repeatCount="indefinite"
          />
        </circle>

        {/* White Border + Core Live Dot */}
        <circle
          cx={0}
          cy={0}
          r={11.5 * scale}
          fill="#FFFFFF"
          stroke="#0F172A"
          strokeOpacity={0.14}
          strokeWidth={1.5}
        />
        <circle cx={0} cy={0} r={7.5 * scale} fill={puckColor} />
      </g>
    </g>
  );
}
