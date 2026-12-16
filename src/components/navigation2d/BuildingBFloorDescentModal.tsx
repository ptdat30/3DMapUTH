'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, ArrowLeft, ArrowRight } from 'lucide-react';
import { BuildingPart, RoomBInfo } from '@/data/buildingB2dData';

export type BuildingBDescentStairId = 'CT1' | 'CT2' | 'CT3';

export interface BuildingBFloorDescentModalProps {
  isOpen: boolean;
  targetRoom: RoomBInfo | null;
  initialStair?: BuildingBDescentStairId;
  onSelectStairChange?: (stair: BuildingBDescentStairId) => void;
  onConfirmDescended: (stair: BuildingBDescentStairId) => void;
  onCancel: () => void;
}

const IOS_EASE: [number, number, number, number] = [0.32, 0.72, 0, 1];
const IOS_SPRING = {
  type: 'spring' as const,
  stiffness: 380,
  damping: 32,
  mass: 0.9,
};

interface DescentStairOption {
  id: BuildingBDescentStairId;
  shortLabel: BuildingBDescentStairId;
  shortDesc: string;
  x: number;
  y: number;
  badgeDy: number;
}

const DESCENT_STAIR_OPTIONS: DescentStairOption[] = [
  {
    id: 'CT1',
    shortLabel: 'CT1',
    shortDesc: 'Cạnh B.301A',
    x: 82,
    y: 82,
    badgeDy: 20,
  },
  {
    id: 'CT2',
    shortLabel: 'CT2',
    shortDesc: 'Khối Bắc • WC',
    x: 168,
    y: 82,
    badgeDy: 20,
  },
  {
    id: 'CT3',
    shortLabel: 'CT3',
    shortDesc: 'Góc Cánh Đông',
    x: 240,
    y: 92,
    badgeDy: -18,
  },
];

// QR 1 anchor inside viewBox 0 0 320 185 (right in front of B.301A on Khối Nam corridor)
const QR1_OVERVIEW_PT = { x: 52, y: 82 };

/**
 * Step 1 Interactive Stage: Full L-shape Building B Floor 3 overview map showing
 * QR 1 (trước B.301A), all 3 clickable staircases (CT1 nearest, CT2, CT3),
 * target room wing pin, and animated walking guide from QR 1 to the selected staircase.
 */
function BuildingBFloor3StairStage({
  selectedStair,
  recommendedStair,
  targetPart,
  targetRoomCode,
  onSelectStair,
}: {
  selectedStair: BuildingBDescentStairId;
  recommendedStair: BuildingBDescentStairId;
  targetPart: BuildingPart;
  targetRoomCode: string;
  onSelectStair: (stair: BuildingBDescentStairId) => void;
}) {
  const targetPinPos: Record<BuildingPart, { x: number; y: number }> = {
    part1: { x: 96, y: 50 },
    part2: { x: 196, y: 44 },
    part3: { x: 274, y: 122 },
  };

  const activeStair =
    DESCENT_STAIR_OPTIONS.find((s) => s.id === selectedStair) ?? DESCENT_STAIR_OPTIONS[0];
  const pinPos = targetPinPos[targetPart];

  return (
    <div className="relative w-full flex-1 min-h-[240px] sm:flex-none sm:h-48 rounded-[24px] overflow-hidden bg-gradient-to-b from-[#F0F7FF] via-[#E8F2FF] to-[#DCEBFF] border border-blue-200/70 shadow-inner flex items-center justify-center p-2">
      {/* Top-Left Legend */}
      <div className="absolute top-2.5 left-3 px-2.5 py-0.5 rounded-full bg-white/90 backdrop-blur-xs text-slate-600 text-[10px] font-bold border border-slate-200/80 shadow-xs">
        Tầng 3 • Tòa B
      </div>

      {/* Top-Right Room Pin Indicator */}
      <div className="absolute top-2.5 right-3 px-2.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold shadow-sm flex items-center gap-1">
        <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
        <span>{targetRoomCode}</span>
      </div>

      <svg
        viewBox="0 0 320 185"
        className="w-full h-full max-w-[330px]"
        aria-label="Sơ đồ chọn cầu thang đi xuống tại Tầng 3 Tòa B"
      >
        {/* Subtle outer frame */}
        <rect
          x="14"
          y="20"
          width="292"
          height="150"
          rx="14"
          fill="#F8FAFC"
          stroke="#CBD5E1"
          strokeWidth="1.5"
        />

        {/* Continuous L-Shape Corridor */}
        <path
          d="M 24 76 L 246 76 L 246 162 L 234 162 L 234 88 L 24 88 Z"
          fill="#FFFFFF"
          stroke="#94A3B8"
          strokeWidth="1.2"
        />

        {/* Wing 1: Khối Nam (contains B.301A & CT1) */}
        <rect
          x="24"
          y="36"
          width="116"
          height="40"
          rx="6"
          fill={targetPart === 'part1' ? '#BFDBFE' : '#DBEAFE'}
          stroke={targetPart === 'part1' ? '#1A63EB' : '#64748B'}
          strokeWidth={targetPart === 'part1' ? '2.2' : '1.4'}
        />
        <text x="82" y="59" fill="#1E293B" fontSize="9.5" fontWeight="800" textAnchor="middle">
          KHỐI NAM
        </text>

        {/* Wing 2: Khối Bắc */}
        <rect
          x="148"
          y="24"
          width="96"
          height="52"
          rx="6"
          fill={targetPart === 'part2' ? '#BFDBFE' : '#DBEAFE'}
          stroke={targetPart === 'part2' ? '#1A63EB' : '#64748B'}
          strokeWidth={targetPart === 'part2' ? '2.2' : '1.4'}
        />
        <text x="196" y="53" fill="#1E293B" fontSize="9.5" fontWeight="800" textAnchor="middle">
          KHỐI BẮC
        </text>

        {/* Wing 3: Cánh Đông */}
        <rect
          x="248"
          y="24"
          width="50"
          height="138"
          rx="6"
          fill={targetPart === 'part3' ? '#BFDBFE' : '#DBEAFE'}
          stroke={targetPart === 'part3' ? '#1A63EB' : '#64748B'}
          strokeWidth={targetPart === 'part3' ? '2.2' : '1.4'}
        />
        <text x="273" y="91" fill="#1E293B" fontSize="9" fontWeight="800" textAnchor="middle">
          CÁNH
        </text>
        <text x="273" y="103" fill="#1E293B" fontSize="9" fontWeight="800" textAnchor="middle">
          ĐÔNG
        </text>

        {/* QR 1 Origin Badge (Trước B.301A) */}
        <g pointerEvents="none">
          <line
            x1={QR1_OVERVIEW_PT.x}
            y1={QR1_OVERVIEW_PT.y}
            x2={QR1_OVERVIEW_PT.x}
            y2={132}
            stroke="#2563EB"
            strokeWidth="1.5"
            strokeDasharray="3 2.5"
          />
          <circle
            cx={QR1_OVERVIEW_PT.x}
            cy={QR1_OVERVIEW_PT.y}
            r="5"
            fill="#1D4ED8"
            stroke="#FFFFFF"
            strokeWidth="1.8"
          />
          <rect
            x={QR1_OVERVIEW_PT.x - 24}
            y={132}
            width="48"
            height="17"
            rx="8.5"
            fill="#1D4ED8"
          />
          <text
            x={QR1_OVERVIEW_PT.x}
            y={143.5}
            fill="#FFFFFF"
            fontSize="7.8"
            fontWeight="800"
            textAnchor="middle"
          >
            QR 1
          </text>
          <text
            x={QR1_OVERVIEW_PT.x}
            y={160}
            fill="#475569"
            fontSize="7"
            fontWeight="700"
            textAnchor="middle"
          >
            Trước B.301A
          </text>
        </g>

        {/* Target Room Wing Red Pin */}
        <g transform={`translate(${pinPos.x}, ${pinPos.y})`} pointerEvents="none">
          <motion.g
            animate={{ y: [0, -3, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
          >
            <path
              d="M 0,2 C -5,-4 -7,-8 -7,-11 C -7,-15 -4,-18 0,-18 C 4,-18 7,-15 7,-11 C 7,-8 5,-4 0,2 Z"
              fill="#EF4444"
              stroke="#FFFFFF"
              strokeWidth="1.4"
            />
            <circle cx="0" cy="-11" r="2.2" fill="#FFFFFF" />
          </motion.g>
        </g>

        {/* Animated Radar Ripple + Corridor Path from QR 1 to Selected Staircase */}
        <g key={`descent-stair-anim-${selectedStair}`} pointerEvents="none">
          <circle
            cx={activeStair.x}
            cy={activeStair.y}
            r="7"
            fill="none"
            stroke="#1A63EB"
            strokeWidth="2.2"
          >
            <animate attributeName="r" values="6;22" dur="1.5s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.9;0" dur="1.5s" repeatCount="indefinite" />
          </circle>
          <circle
            cx={activeStair.x}
            cy={activeStair.y}
            r="7"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="1.6"
          >
            <animate
              attributeName="r"
              values="6;22"
              begin="0.75s"
              dur="1.5s"
              repeatCount="indefinite"
            />
            <animate
              attributeName="opacity"
              values="0.75;0"
              begin="0.75s"
              dur="1.5s"
              repeatCount="indefinite"
            />
          </circle>

          {/* Dashed walkway path from QR 1 to selected staircase */}
          <line
            x1={QR1_OVERVIEW_PT.x}
            y1={QR1_OVERVIEW_PT.y}
            x2={activeStair.x}
            y2={activeStair.y}
            stroke="#1A63EB"
            strokeWidth="2.6"
            strokeDasharray="4 4"
            strokeLinecap="round"
            opacity="0.9"
          >
            <animate
              attributeName="stroke-dashoffset"
              values="16;0"
              dur="0.9s"
              repeatCount="indefinite"
            />
          </line>

          {/* Gliding Blue Dot moving from QR 1 to selected staircase */}
          <motion.circle
            r="4"
            fill="#1A63EB"
            stroke="#FFFFFF"
            strokeWidth="1.5"
            initial={{ cx: QR1_OVERVIEW_PT.x, cy: QR1_OVERVIEW_PT.y, opacity: 0 }}
            animate={{
              cx: [QR1_OVERVIEW_PT.x, activeStair.x],
              cy: [QR1_OVERVIEW_PT.y, activeStair.y],
              opacity: [0, 1, 1, 0],
            }}
            transition={{
              duration: 1.4,
              times: [0, 0.15, 0.85, 1],
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        </g>

        {/* 3 Clickable Staircase Pins on the Overview Map */}
        {DESCENT_STAIR_OPTIONS.map((st) => {
          const isActive = selectedStair === st.id;
          const isRec = recommendedStair === st.id;
          return (
            <g
              key={`overview-stair-${st.id}`}
              onClick={() => onSelectStair(st.id)}
              className="cursor-pointer"
            >
              <circle
                cx={st.x}
                cy={st.y}
                r={isActive ? 7.5 : 5.5}
                fill={isActive ? '#1A63EB' : isRec ? '#10B981' : '#FFFFFF'}
                stroke={isActive ? '#FFFFFF' : '#334155'}
                strokeWidth="2"
              />
              <rect
                x={st.x - 19}
                y={st.y + st.badgeDy - 8}
                width="38"
                height="15"
                rx="7.5"
                fill={isActive ? '#1A63EB' : '#FFFFFF'}
                stroke={isActive ? '#1D4ED8' : '#CBD5E1'}
                strokeWidth="1.2"
              />
              <text
                x={st.x}
                y={st.y + st.badgeDy + 2.5}
                fill={isActive ? '#FFFFFF' : '#1E293B'}
                fontSize="8.2"
                fontWeight="800"
                textAnchor="middle"
              >
                {st.shortLabel}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/**
 * Step 2 Animation: Seamless monolithic Apple-pictogram stick-figure walking DOWN
 * a 3D-shaded architectural staircase from top-left (Tầng 3) to bottom-right (target floor).
 */
export function DescendingStairsAnimation({
  fromFloorLabel = 'Tầng 3',
  targetFloorLabel,
}: {
  fromFloorLabel?: string;
  targetFloorLabel: string;
}) {
  const cycle = 2.8;

  // 4 step tread highlights going DOWN from top-left landing to bottom-right landing
  const stepHighlights = [
    { x: 34, y: 54, w: 86, delay: 0.0 },
    { x: 120, y: 78, w: 46, delay: 0.65 },
    { x: 166, y: 102, w: 46, delay: 1.3 },
    { x: 212, y: 126, w: 54, delay: 1.95 },
  ];

  return (
    <div className="relative w-full flex-1 min-h-[240px] sm:flex-none sm:h-48 rounded-[24px] overflow-hidden bg-gradient-to-b from-[#F0F7FF] via-[#E8F2FF] to-[#DCEBFF] border border-blue-200/70 shadow-inner flex items-center justify-center p-2">
      {/* Soft ambient radial lights */}
      <motion.div
        animate={{ scale: [1, 1.15, 1], opacity: [0.4, 0.7, 0.4] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -bottom-8 right-2 w-40 h-40 rounded-full bg-sky-300/40 blur-2xl pointer-events-none"
      />
      <div className="absolute -top-10 -left-6 w-36 h-36 rounded-full bg-indigo-300/25 blur-2xl pointer-events-none" />

      {/* Top-Left Origin Floor Pill */}
      <div className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-white/90 backdrop-blur-xs text-slate-600 text-[10px] font-bold border border-slate-200/80 shadow-xs">
        {fromFloorLabel}
      </div>

      {/* Bottom-Right Destination Floor Pill */}
      <motion.div
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.12, ...IOS_SPRING }}
        className="absolute bottom-3 right-3 px-3 py-1 rounded-full bg-[#1A63EB] text-white text-[11px] font-extrabold shadow-md shadow-blue-600/25 flex items-center gap-1.5"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />
        <span>{targetFloorLabel}</span>
      </motion.div>

      {/* Layered Descending Architectural Staircase & Student Stick-Figure SVG */}
      <svg viewBox="0 0 300 165" className="w-full h-full max-w-[320px]" aria-hidden="true">
        <defs>
          <linearGradient id="stairDownSideWall" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1E3A8A" />
            <stop offset="50%" stopColor="#1D4ED8" />
            <stop offset="100%" stopColor="#3B82F6" />
          </linearGradient>
          <linearGradient id="stairDownFloorShadow" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#475569" stopOpacity="0.14" />
            <stop offset="50%" stopColor="#64748B" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#94A3B8" stopOpacity="0.06" />
          </linearGradient>
        </defs>

        {/* Subtle floor shadow */}
        <ellipse cx="150" cy="151" rx="122" ry="7" fill="url(#stairDownFloorShadow)" />

        {/* Sleek glass handrail descending left-to-right */}
        <path
          d="M 44 34 L 114 34 L 248 104"
          fill="none"
          stroke="#93C5FD"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line x1="92" y1="34" x2="92" y2="54" stroke="#BFDBFE" strokeWidth="2.2" />
        <line x1="140" y1="48" x2="140" y2="78" stroke="#BFDBFE" strokeWidth="2.2" />
        <line x1="186" y1="72" x2="186" y2="102" stroke="#BFDBFE" strokeWidth="2.2" />
        <line x1="232" y1="96" x2="232" y2="126" stroke="#BFDBFE" strokeWidth="2.2" />

        {/* 3D Shaded Architectural Staircase Body (High Left -> Low Right) */}
        <path
          d="M 34 150 L 34 54 L 120 54 L 120 78 L 166 78 L 166 102 L 212 102 L 212 126 L 266 126 L 266 150 Z"
          fill="url(#stairDownSideWall)"
        />

        {/* Crisp white top treads */}
        <rect x="34" y="52" width="88" height="5.5" rx="2.5" fill="#FFFFFF" />
        <rect x="118" y="76" width="50" height="5" rx="2.5" fill="#FFFFFF" />
        <rect x="164" y="100" width="50" height="5" rx="2.5" fill="#FFFFFF" />
        <rect x="210" y="124" width="56" height="5" rx="2.5" fill="#FFFFFF" />

        {/* Sequential Glowing Highlight Bar descending step-by-step */}
        {stepHighlights.map((st, idx) => (
          <motion.rect
            key={`down-step-glow-${idx}`}
            x={st.x}
            y={st.y - 2}
            width={st.w}
            height="5"
            rx="2.5"
            fill="#38BDF8"
            animate={{ opacity: [0, 0.95, 0] }}
            transition={{
              duration: 0.75,
              delay: st.delay,
              repeat: Infinity,
              repeatDelay: cycle - 0.75,
              ease: 'easeInOut',
            }}
          />
        ))}

        {/* Destination Beacon Pin on Bottom-Right Landing */}
        <g transform="translate(248, 118)">
          <ellipse cx="0" cy="6" rx="7" ry="2.2" fill="#1E3A8A" opacity="0.22" />
          <motion.g
            animate={{ y: [0, -3.5, 0] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
          >
            <path
              d="M 0,4 C -6,-3 -9,-8 -9,-12 C -9,-17 -5,-21 0,-21 C 5,-21 9,-17 9,-12 C 9,-8 6,-3 0,4 Z"
              fill="#EF4444"
              stroke="#FFFFFF"
              strokeWidth="1.8"
            />
            <circle cx="0" cy="-12" r="3" fill="#FFFFFF" />
          </motion.g>
        </g>

        {/* Seamless Monolithic Stick-Figure Walker Descending Stairs (Top-Left -> Bottom-Right) */}
        <motion.g
          animate={{
            x: [64, 96, 128, 150, 174, 196, 220, 232],
            y: [52, 52, 66, 76, 90, 100, 114, 124],
            opacity: [0, 1, 1, 1, 1, 1, 1, 0],
          }}
          transition={{
            duration: cycle,
            times: [0, 0.14, 0.28, 0.42, 0.56, 0.7, 0.86, 1],
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          {/* Contact shadow beneath feet */}
          <ellipse cx="1" cy="1" rx="10" ry="2.4" fill="#0F172A" opacity="0.22" />

          {/* Back Leg — anchored strictly at Hip (0, -21) */}
          <g transform="translate(0, -21)">
            <g>
              <animateTransform
                attributeName="transform"
                type="rotate"
                values="26 0 0;-28 0 0;26 0 0;-28 0 0;26 0 0"
                keyTimes="0;0.25;0.5;0.75;1"
                calcMode="spline"
                keySplines="0.45 0 0.55 1;0.45 0 0.55 1;0.45 0 0.55 1;0.45 0 0.55 1"
                dur={`${cycle}s`}
                repeatCount="indefinite"
              />
              <path
                d="M 0 0 L 4 10 L 1 20"
                fill="none"
                stroke="#334155"
                strokeWidth="5.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </g>

          {/* Back Arm — anchored strictly at Shoulder (2, -38) */}
          <g transform="translate(2, -38)">
            <g>
              <animateTransform
                attributeName="transform"
                type="rotate"
                values="-28 0 0;26 0 0;-28 0 0;26 0 0;-28 0 0"
                keyTimes="0;0.25;0.5;0.75;1"
                calcMode="spline"
                keySplines="0.45 0 0.55 1;0.45 0 0.55 1;0.45 0 0.55 1;0.45 0 0.55 1"
                dur={`${cycle}s`}
                repeatCount="indefinite"
              />
              <path
                d="M 0 0 L 3 9 L 8 15"
                fill="none"
                stroke="#334155"
                strokeWidth="4.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </g>

          {/* Unified Seamless Torso slightly upright-balanced while walking downstairs */}
          <path
            d="M 0 -21 L 2 -38"
            fill="none"
            stroke="#0F172A"
            strokeWidth="7.4"
            strokeLinecap="round"
          />

          {/* Front Leg — anchored strictly at Hip (0, -21) */}
          <g transform="translate(0, -21)">
            <g>
              <animateTransform
                attributeName="transform"
                type="rotate"
                values="-28 0 0;26 0 0;-28 0 0;26 0 0;-28 0 0"
                keyTimes="0;0.25;0.5;0.75;1"
                calcMode="spline"
                keySplines="0.45 0 0.55 1;0.45 0 0.55 1;0.45 0 0.55 1;0.45 0 0.55 1"
                dur={`${cycle}s`}
                repeatCount="indefinite"
              />
              <path
                d="M 0 0 L 5 10 L 2 20"
                fill="none"
                stroke="#0F172A"
                strokeWidth="5.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </g>

          {/* Front Arm — anchored strictly at Shoulder (2, -38) */}
          <g transform="translate(2, -38)">
            <g>
              <animateTransform
                attributeName="transform"
                type="rotate"
                values="28 0 0;-26 0 0;28 0 0;-26 0 0;28 0 0"
                keyTimes="0;0.25;0.5;0.75;1"
                calcMode="spline"
                keySplines="0.45 0 0.55 1;0.45 0 0.55 1;0.45 0 0.55 1;0.45 0 0.55 1"
                dur={`${cycle}s`}
                repeatCount="indefinite"
              />
              <path
                d="M 0 0 L 3 9 L 8 15"
                fill="none"
                stroke="#0F172A"
                strokeWidth="4.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </g>

          {/* Solid Head aligned cleanly above Shoulder */}
          <circle cx="3.6" cy="-49.5" r="6.2" fill="#0F172A" />
        </motion.g>
      </svg>
    </div>
  );
}

export function BuildingBFloorDescentModal({
  isOpen,
  targetRoom,
  initialStair = 'CT1',
  onSelectStairChange,
  onConfirmDescended,
  onCancel,
}: BuildingBFloorDescentModalProps) {
  const [selectedStair, setSelectedStair] = useState<BuildingBDescentStairId>(initialStair);
  const [wizardStep, setWizardStep] = useState<'select_stair' | 'descend_floor'>('select_stair');

  useEffect(() => {
    if (isOpen) {
      queueMicrotask(() => {
        setSelectedStair(initialStair);
        setWizardStep('select_stair');
      });
    }
  }, [isOpen, initialStair]);

  const handlePickStair = (next: BuildingBDescentStairId) => {
    setSelectedStair(next);
    onSelectStairChange?.(next);
  };

  const targetFloorLabel = targetRoom?.floorLabel ?? 'Tầng 1';
  const targetPart: BuildingPart = targetRoom?.part ?? 'part1';
  const wingLabel =
    targetRoom?.partLabel.replace(/^Phần \d+\s*\((.+)\)$/, '$1') ?? 'Khối Nam';

  return (
    <AnimatePresence>
      {isOpen && targetRoom && (
        <motion.div
          key="floor-descent-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.26, ease: IOS_EASE }}
          className="fixed inset-0 z-50 bg-white sm:bg-slate-900/50 sm:backdrop-blur-md flex items-stretch sm:items-center justify-center p-0 sm:p-4"
          onClick={onCancel}
        >
          <motion.div
            key="floor-descent-card"
            initial={{ y: '100%', opacity: 0.6 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.6 }}
            transition={{ duration: 0.36, ease: IOS_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full h-[100dvh] sm:h-auto sm:max-w-[420px] sm:max-h-[92dvh] overflow-y-auto bg-white sm:bg-white/98 sm:backdrop-blur-xl rounded-none sm:rounded-[30px] px-5 pt-6 pb-8 sm:p-5 sm:shadow-[0_24px_60px_rgba(15,23,42,0.28)] sm:border sm:border-white/90 text-center flex flex-col"
          >
            {/* 2-Step Indicator Dots */}
            <div className="flex items-center justify-center gap-1.5 mb-4 sm:mb-3 shrink-0">
              <span
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  wizardStep === 'select_stair' ? 'w-6 bg-[#1A63EB]' : 'w-2 bg-blue-200'
                }`}
              />
              <span
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  wizardStep === 'descend_floor' ? 'w-6 bg-[#1A63EB]' : 'w-2 bg-slate-200'
                }`}
              />
            </div>

            {/* Smooth iOS Horizontal Step Transition */}
            <AnimatePresence mode="wait" initial={false}>
              {wizardStep === 'select_stair' ? (
                <motion.div
                  key="step-select-stair"
                  initial={{ x: -28, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: -28, opacity: 0 }}
                  transition={{ duration: 0.24, ease: IOS_EASE }}
                  className="flex-1 flex flex-col justify-between gap-4 sm:gap-3.5"
                >
                  <BuildingBFloor3StairStage
                    selectedStair={selectedStair}
                    recommendedStair="CT1"
                    targetPart={targetPart}
                    targetRoomCode={targetRoom.code}
                    onSelectStair={handlePickStair}
                  />

                  <div className="space-y-1">
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[11px] font-extrabold tracking-wide border border-blue-100">
                      {targetRoom.code} • {wingLabel} ({targetFloorLabel})
                    </span>
                    <h2 className="text-[20px] font-extrabold text-slate-900 tracking-tight leading-snug">
                      Chọn cầu thang đi xuống
                    </h2>
                  </div>

                  {/* 3 Staircase Options on Floor 3 */}
                  <div className="grid grid-cols-3 gap-1.5 pt-1">
                    {DESCENT_STAIR_OPTIONS.map((st) => {
                      const isActive = selectedStair === st.id;
                      const isNearestQr1 = st.id === 'CT1';
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => handlePickStair(st.id)}
                          className={`relative px-2 py-2.5 rounded-2xl border text-center transition-all cursor-pointer ${
                            isActive
                              ? 'bg-blue-50 border-[#1A63EB] ring-2 ring-blue-500/15'
                              : 'bg-slate-50 border-slate-200/80 hover:bg-slate-100'
                          }`}
                        >
                          {isNearestQr1 && (
                            <span className="absolute -top-2 left-1/2 -translate-x-1/2 px-1.5 py-0.2 rounded-full bg-emerald-500 text-white text-[9px] font-bold whitespace-nowrap shadow-xs">
                              Gần QR 1
                            </span>
                          )}
                          <div
                            className={`text-xs font-extrabold ${
                              isActive ? 'text-[#1A63EB]' : 'text-slate-900'
                            }`}
                          >
                            Cầu thang {st.shortLabel}
                          </div>
                          <div className="text-[10.5px] text-slate-500 mt-0.5 truncate">
                            {st.shortDesc}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Step 1 Primary CTA */}
                  <div className="space-y-1.5 pt-0.5">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      transition={{ duration: 0.12 }}
                      onClick={() => setWizardStep('descend_floor')}
                      className="w-full py-3.5 px-4 rounded-full bg-[#1A63EB] hover:bg-[#1554CC] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-[0_8px_22px_rgba(26,99,235,0.35)] transition-colors cursor-pointer"
                    >
                      <span>Tiếp tục • Xuống {targetFloorLabel}</span>
                      <ArrowRight className="w-4 h-4" strokeWidth={2} />
                    </motion.button>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      transition={{ duration: 0.12 }}
                      onClick={onCancel}
                      className="w-full py-2 rounded-full text-slate-500 hover:text-slate-700 font-semibold text-xs flex items-center justify-center gap-1 transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>Quay lại bản đồ Tầng 3</span>
                    </motion.button>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="step-descend-floor"
                  initial={{ x: 28, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: 28, opacity: 0 }}
                  transition={{ duration: 0.24, ease: IOS_EASE }}
                  className="flex-1 flex flex-col justify-between gap-4 sm:gap-3.5"
                >
                  {/* Live Seamless Stick-Figure Walking Down Stairs Animation */}
                  <DescendingStairsAnimation
                    fromFloorLabel="Tầng 3"
                    targetFloorLabel={targetFloorLabel}
                  />

                  <div className="space-y-1">
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[11px] font-extrabold tracking-wide border border-blue-100">
                      Từ QR 1 • Cầu thang {selectedStair}
                    </span>
                    <h2 className="text-[20px] font-extrabold text-slate-900 tracking-tight leading-snug">
                      Xuống {targetFloorLabel}
                    </h2>
                  </div>

                  {/* Step 2 Action Buttons */}
                  <div className="space-y-1.5 pt-0.5">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      transition={{ duration: 0.12 }}
                      onClick={() => onConfirmDescended(selectedStair)}
                      className="w-full py-3.5 px-4 rounded-full bg-[#1A63EB] hover:bg-[#1554CC] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-[0_8px_22px_rgba(26,99,235,0.35)] transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" strokeWidth={2} />
                      <span>Đã xuống {targetFloorLabel} • Mở 2D</span>
                    </motion.button>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      transition={{ duration: 0.12 }}
                      onClick={() => setWizardStep('select_stair')}
                      className="w-full py-2 rounded-full text-slate-500 hover:text-slate-700 font-semibold text-xs flex items-center justify-center gap-1 transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>Đổi cầu thang</span>
                    </motion.button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
