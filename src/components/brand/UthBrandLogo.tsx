'use client';

import React, { useId } from 'react';
import { motion } from 'framer-motion';

export type UthLogoVariant = 'badge' | 'circle' | 'mark';

export interface UthBrandLogoProps {
  /** Pixel width/height of the logo icon mark */
  size?: number;
  /** Visual container style: Apple squircle badge, circular badge, or bare mark */
  variant?: UthLogoVariant;
  /** Enable continuous 60fps floating pin + isometric radar pulse */
  animated?: boolean;
  /** Optionally render the "3DMapUTH" wordmark beside the icon */
  showWordmark?: boolean;
  /** Color scheme when showWordmark is enabled */
  wordmarkTheme?: 'light' | 'dark';
  className?: string;
}

/**
 * Official Animated Brand Logo for 3DMapUTH.
 * Concept: Open Isometric 3D Campus Cube (forming a subtle U-cradle)
 * with a levitating spatial Map Pin and pulsing isometric radar rings.
 */
export function UthBrandLogo({
  size = 48,
  variant = 'badge',
  animated = true,
  showWordmark = false,
  wordmarkTheme = 'light',
  className = '',
}: UthBrandLogoProps) {
  const uid = useId().replace(/:/g, '');
  const isFramed = variant === 'badge' || variant === 'circle';

  // Unique SVG defs IDs to prevent collisions across multiple mounted instances
  const bgGradId = `uth-bg-${uid}`;
  const leftFacetId = `uth-left-${uid}`;
  const rightFacetId = `uth-right-${uid}`;
  const floorGradId = `uth-floor-${uid}`;
  const pinGradId = `uth-pin-${uid}`;
  const dotGradId = `uth-dot-${uid}`;
  const sheenId = `uth-sheen-${uid}`;
  const pinShadowId = `uth-shadow-${uid}`;

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="3DMapUTH Logo"
        className="shrink-0 overflow-visible"
      >
        <defs>
          {/* Container Badge Gradient (UTH Royal Blue -> Deep Cobalt) */}
          <linearGradient id={bgGradId} x1="12" y1="8" x2="108" y2="114" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="38%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#1E3A8A" />
          </linearGradient>

          {/* Left Facet Gradient */}
          <linearGradient id={leftFacetId} x1="24" y1="54" x2="60" y2="100" gradientUnits="userSpaceOnUse">
            {isFramed ? (
              <>
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.96" />
                <stop offset="100%" stopColor="#DBEAFE" stopOpacity="0.82" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#2563EB" />
              </>
            )}
          </linearGradient>

          {/* Right Facet Gradient (Sculpted shadow side for 3D depth) */}
          <linearGradient id={rightFacetId} x1="96" y1="54" x2="60" y2="100" gradientUnits="userSpaceOnUse">
            {isFramed ? (
              <>
                <stop offset="0%" stopColor="#BFDBFE" stopOpacity="0.82" />
                <stop offset="100%" stopColor="#93C5FD" stopOpacity="0.54" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#2563EB" />
                <stop offset="100%" stopColor="#1E3A8A" />
              </>
            )}
          </linearGradient>

          {/* Inner Isometric Floor Gradient */}
          <linearGradient id={floorGradId} x1="60" y1="42" x2="60" y2="86" gradientUnits="userSpaceOnUse">
            {isFramed ? (
              <>
                <stop offset="0%" stopColor="#0F172A" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.22" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#BAE6FD" stopOpacity="0.7" />
                <stop offset="100%" stopColor="#93C5FD" stopOpacity="0.4" />
              </>
            )}
          </linearGradient>

          {/* Floating Map Pin Gradient */}
          <linearGradient id={pinGradId} x1="46" y1="18" x2="74" y2="64" gradientUnits="userSpaceOnUse">
            {isFramed ? (
              <>
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="100%" stopColor="#E0F2FE" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#0EA5E9" />
                <stop offset="55%" stopColor="#2563EB" />
                <stop offset="100%" stopColor="#1D4ED8" />
              </>
            )}
          </linearGradient>

          {/* Pin Center Aperture Dot */}
          <linearGradient id={dotGradId} x1="54" y1="30" x2="66" y2="44" gradientUnits="userSpaceOnUse">
            {isFramed ? (
              <>
                <stop offset="0%" stopColor="#0EA5E9" />
                <stop offset="100%" stopColor="#1D4ED8" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="100%" stopColor="#E0F2FE" />
              </>
            )}
          </linearGradient>

          {/* Top Specular Gloss */}
          <linearGradient id={sheenId} x1="20" y1="6" x2="88" y2="62" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>

          {/* Soft Drop Shadow for Map Pin */}
          <filter id={pinShadowId} x="-30%" y="-20%" width="160%" height="160%">
            <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#0F172A" floodOpacity="0.22" />
          </filter>
        </defs>

        {/* Optional Squircle or Circular App Container */}
        {variant === 'badge' && (
          <g>
            <rect x="4" y="4" width="112" height="112" rx="28" fill={`url(#${bgGradId})`} />
            <rect
              x="5"
              y="5"
              width="110"
              height="110"
              rx="27"
              stroke="rgba(255,255,255,0.28)"
              strokeWidth="1.5"
            />
            <path
              d="M32 6 H88 C102 6 114 18 114 32 V42 C86 52 34 52 6 42 V32 C6 18 18 6 32 6 Z"
              fill={`url(#${sheenId})`}
            />
          </g>
        )}

        {variant === 'circle' && (
          <g>
            <circle cx="60" cy="60" r="56" fill={`url(#${bgGradId})`} />
            <circle cx="60" cy="60" r="55" stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" />
            <ellipse cx="60" cy="26" rx="38" ry="18" fill={`url(#${sheenId})`} />
          </g>
        )}

        {/* Isometric 3D Open Campus Cube Group (subtle spatial breath) */}
        <motion.g
          animate={animated ? { y: [0, 1.2, 0] } : undefined}
          transition={animated ? { duration: 2.8, repeat: Infinity, ease: 'easeInOut' } : undefined}
        >
          {/* Back-Inner Isometric Cavity Walls */}
          <path
            d="M60 40 L27 57.5 L60 75 L93 57.5 Z"
            fill={`url(#${floorGradId})`}
            stroke={isFramed ? 'rgba(255,255,255,0.24)' : 'rgba(37,99,235,0.2)'}
            strokeWidth="1"
          />

          {/* Pulsing Isometric Radar Rings on Cube Floor */}
          {animated ? (
            <>
              <motion.ellipse
                cx="60"
                cy="62"
                rx="10"
                ry="5.5"
                stroke={isFramed ? '#BAE6FD' : '#38BDF8'}
                strokeWidth="2"
                fill="none"
                initial={{ scale: 0.45, opacity: 0.9 }}
                animate={{ scale: [0.45, 2.3], opacity: [0.85, 0] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: 'easeOut' }}
                style={{ transformOrigin: '60px 62px' }}
              />
              <motion.ellipse
                cx="60"
                cy="62"
                rx="10"
                ry="5.5"
                stroke={isFramed ? '#FFFFFF' : '#2563EB'}
                strokeWidth="1.6"
                fill="none"
                initial={{ scale: 0.45, opacity: 0.7 }}
                animate={{ scale: [0.45, 2.3], opacity: [0.7, 0] }}
                transition={{ duration: 2.4, delay: 1.2, repeat: Infinity, ease: 'easeOut' }}
                style={{ transformOrigin: '60px 62px' }}
              />
            </>
          ) : (
            <ellipse
              cx="60"
              cy="62"
              rx="16"
              ry="8.5"
              stroke={isFramed ? '#BAE6FD' : '#38BDF8'}
              strokeWidth="1.6"
              strokeOpacity="0.6"
              fill="none"
            />
          )}

          {/* Pin Floor Contact Shadow (shrinks inversely as pin floats higher) */}
          <motion.ellipse
            cx="60"
            cy="63"
            rx="10.5"
            ry="5"
            fill={isFramed ? 'rgba(15, 23, 42, 0.34)' : 'rgba(30, 58, 138, 0.24)'}
            animate={animated ? { scale: [1, 0.74, 1], opacity: [0.85, 0.45, 0.85] } : undefined}
            transition={animated ? { duration: 2.4, repeat: Infinity, ease: 'easeInOut' } : undefined}
            style={{ transformOrigin: '60px 63px' }}
          />

          {/* Front-Left 3D Isometric Cube Wall */}
          <path
            d="M27 57.5 L60 75 L60 100 L27 82.5 Z"
            fill={`url(#${leftFacetId})`}
          />

          {/* Front-Right 3D Isometric Cube Wall */}
          <path
            d="M93 57.5 L60 75 L60 100 L93 82.5 Z"
            fill={`url(#${rightFacetId})`}
          />

          {/* Machined Top Isometric V-Bevel & Center Seam */}
          <path
            d="M27 57.5 L60 75 L93 57.5"
            stroke={isFramed ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.65)'}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <line
            x1="60"
            y1="75"
            x2="60"
            y2="100"
            stroke={isFramed ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.35)'}
            strokeWidth="1.3"
          />
        </motion.g>

        {/* Floating 3D Spatial Map Pin Hero */}
        <motion.g
          filter={`url(#${pinShadowId})`}
          animate={animated ? { y: [0, -5.5, 0] } : undefined}
          transition={animated ? { duration: 2.4, repeat: Infinity, ease: 'easeInOut' } : undefined}
        >
          <path
            d="M60 62 C60 62 43.5 47.2 43.5 36.2 C43.5 27.1 50.9 19.7 60 19.7 C69.1 19.7 76.5 27.1 76.5 36.2 C76.5 47.2 60 62 60 62 Z"
            fill={`url(#${pinGradId})`}
          />
          {/* Inner Spatial Core Aperture */}
          <circle cx="60" cy="36.2" r="6.3" fill={`url(#${dotGradId})`} />
          {/* Specular Glass Glint */}
          <circle cx="53.6" cy="29.4" r="2.2" fill="#FFFFFF" fillOpacity={isFramed ? '0.9' : '0.45'} />
        </motion.g>
      </svg>

      {showWordmark && (
        <span
          className={`font-extrabold tracking-tight leading-none ${
            wordmarkTheme === 'dark' ? 'text-white' : 'text-slate-900'
          }`}
          style={{ fontSize: Math.max(15, Math.round(size * 0.44)) }}
        >
          3DMap<span className={wordmarkTheme === 'dark' ? 'text-sky-400' : 'text-blue-600'}>UTH</span>
        </span>
      )}
    </span>
  );
}
