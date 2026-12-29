<script setup lang="ts">
import { ref } from 'vue'

const simulateOutage = ref(false)
</script>

<template>
  <div class="space-y-2.5">
    <!-- Interactive Resilience Status Bar -->
    <div class="paper-card px-4 py-2 flex items-center justify-between">
      <div class="text-xs font-medium text-slate-600 flex items-center gap-2">
        <span>Trạng thái luồng dữ liệu:</span>
        <span
          class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold"
          :class="
            simulateOutage
              ? 'bg-amber-50 text-amber-800 border border-amber-300'
              : 'bg-emerald-50 text-emerald-800 border border-emerald-300'
          "
        >
          <span
            class="w-2 h-2 rounded-full"
            :class="simulateOutage ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500 animate-pulse'"
          />
          {{ simulateOutage ? 'Fallback Mode · In-Memory Graph Active (0ms Downtime)' : 'Normal Mode · Aiven PostgreSQL Connected' }}
        </span>
      </div>

      <button
        type="button"
        @click="simulateOutage = !simulateOutage"
        class="px-3.5 py-1.5 rounded-full text-[11.5px] font-bold transition-all cursor-pointer border shadow-sm"
        :class="
          simulateOutage
            ? 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
            : 'bg-gradient-to-r from-[#0F4C5C] to-[#0284C7] text-white border-transparent hover:opacity-95'
        "
      >
        {{ simulateOutage ? '↺ Khôi phục Aiven PostgreSQL' : '⚡ Thử ngắt DB → Xem Auto-Fallback' }}
      </button>
    </div>

    <!-- Animated SVG Live Flow Canvas -->
    <div class="paper-card p-3.5">
      <svg viewBox="0 0 940 310" class="w-full h-[288px] select-none">
        <defs>
          <filter id="arch-shadow" x="-10%" y="-10%" width="120%" height="125%">
            <feDropShadow dx="0" dy="4" stdDeviation="5" flood-color="#0F172A" flood-opacity="0.06" />
          </filter>
          <linearGradient id="api-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#0F172A" />
            <stop offset="100%" stop-color="#1E293B" />
          </linearGradient>
          <linearGradient id="layer-tint" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#F8FAFC" />
            <stop offset="100%" stop-color="#F1F5F9" />
          </linearGradient>
          <marker id="arrow-teal" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#0284C7" />
          </marker>
          <marker id="arrow-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#D97706" />
          </marker>
        </defs>

        <!-- Layer 1: Client -->
        <rect x="14" y="20" width="202" height="270" rx="16" fill="url(#layer-tint)" stroke="#CBD5E1" stroke-width="1.2" />
        <rect x="28" y="34" width="96" height="20" rx="10" fill="#E0F2FE" />
        <text x="76" y="47" text-anchor="middle" style="font-size: 9.5px; font-weight: 800; letter-spacing: 0.7px" fill="#0369A1">01 · CLIENT PWA</text>
        <text x="30" y="72" style="font-size: 13.5px; font-weight: 800" fill="#0F172A">Next.js 16 + React 19</text>

        <g filter="url(#arch-shadow)">
          <rect x="28" y="88" width="174" height="54" rx="12" fill="#FFFFFF" stroke="#E2E8F0" />
          <rect x="28" y="88" width="4" height="54" rx="2" fill="#0EA5E9" />
          <text x="42" y="110" style="font-size: 11.5px; font-weight: 700" fill="#0F172A">3D Canvas (Three.js)</text>
          <text x="42" y="127" style="font-size: 9.5px" fill="#64748B">23 models .glb · R3F · Drei</text>

          <rect x="28" y="152" width="174" height="54" rx="12" fill="#FFFFFF" stroke="#E2E8F0" />
          <rect x="28" y="152" width="4" height="54" rx="2" fill="#0D9488" />
          <text x="42" y="174" style="font-size: 11.5px; font-weight: 700" fill="#0F172A">2D Warm Minimalist</text>
          <text x="42" y="191" style="font-size: 9.5px" fill="#64748B">6 tòa CS1 + Tòa K · Zero-Overlap</text>

          <rect x="28" y="216" width="174" height="58" rx="12" fill="#FFFFFF" stroke="#E2E8F0" />
          <rect x="28" y="216" width="4" height="58" rx="2" fill="#6366F1" />
          <text x="42" y="238" style="font-size: 11.5px; font-weight: 700" fill="#0F172A">6 Atomic Zustand Stores</text>
          <text x="42" y="256" style="font-size: 9.5px" fill="#64748B">Cách ly state UI khỏi WebGL</text>
        </g>

        <!-- Animated Connection 1 -> 2 -->
        <path d="M 216 155 L 266 155" stroke="#0284C7" stroke-width="2.2" class="animate-dash-flow" marker-end="url(#arrow-teal)" />
        <circle r="4.2" fill="#0EA5E9">
          <animateMotion dur="1.4s" repeatCount="indefinite" path="M 216 155 L 266 155" />
        </circle>

        <!-- Layer 2: Navigation & AI Core -->
        <rect x="272" y="20" width="204" height="270" rx="16" fill="url(#layer-tint)" stroke="#CBD5E1" stroke-width="1.2" />
        <rect x="286" y="34" width="102" height="20" rx="10" fill="#CCFBF1" />
        <text x="337" y="47" text-anchor="middle" style="font-size: 9.5px; font-weight: 800; letter-spacing: 0.7px" fill="#0F766E">02 · ENGINE &amp; AI</text>
        <text x="288" y="72" style="font-size: 13.5px; font-weight: 800" fill="#0F172A">Core Algorithms</text>

        <g filter="url(#arch-shadow)">
          <rect x="286" y="88" width="176" height="54" rx="12" fill="#FFFFFF" stroke="#E2E8F0" />
          <text x="300" y="110" style="font-size: 11.5px; font-weight: 700" fill="#0F172A">Affine GCP + A* 12 Gates</text>
          <text x="300" y="127" style="font-size: 9.5px" fill="#64748B">3D ngoài trời → 2D đa tầng</text>

          <rect x="286" y="152" width="176" height="54" rx="12" fill="#FFFFFF" stroke="#E2E8F0" />
          <text x="300" y="174" style="font-size: 11.5px; font-weight: 700" fill="#0F172A">Kalman + Indoor PDR</text>
          <text x="300" y="191" style="font-size: 9.5px" fill="#64748B">Corridor Snap + Re-Anchor 0m</text>

          <rect x="286" y="216" width="176" height="58" rx="12" fill="#EFF6FF" stroke="#93C5FD" />
          <text x="300" y="238" style="font-size: 11.5px; font-weight: 700" fill="#1E3A8A">Hybrid AI 3-Tier SDK</text>
          <text x="300" y="256" style="font-size: 9.5px" fill="#1D4ED8">0-Token · Groq · Gemini Vision</text>
        </g>

        <!-- Animated Connection 2 -> 3 -->
        <path d="M 476 155 L 526 155" stroke="#0284C7" stroke-width="2.2" class="animate-dash-flow" marker-end="url(#arrow-teal)" />
        <circle r="4.2" fill="#0D9488">
          <animateMotion dur="1.4s" begin="0.35s" repeatCount="indefinite" path="M 476 155 L 526 155" />
        </circle>

        <!-- Layer 3: Serverless API -->
        <g filter="url(#arch-shadow)">
          <rect x="532" y="54" width="170" height="202" rx="16" fill="url(#api-grad)" stroke="#334155" />
          <rect x="548" y="70" width="90" height="19" rx="9.5" fill="rgba(56,189,248,0.16)" />
          <text x="593" y="83" text-anchor="middle" style="font-size: 9px; font-weight: 800; letter-spacing: 0.8px" fill="#38BDF8">03 · API LAYER</text>
          <text x="548" y="110" style="font-size: 13.5px; font-weight: 800" fill="#FFFFFF">22 Route Handlers</text>
          <text x="548" y="138" style="font-size: 10.5px; font-family: monospace" fill="#CBD5E1">/api/route-path</text>
          <text x="548" y="159" style="font-size: 10.5px; font-family: monospace" fill="#CBD5E1">/api/init-qr</text>
          <text x="548" y="180" style="font-size: 10.5px; font-family: monospace" fill="#7DD3FC">/api/ai-* (6 AI)</text>
          <text x="548" y="201" style="font-size: 10.5px; font-family: monospace" fill="#FDE68A">/api/admin/* (8)</text>
          <text x="548" y="222" style="font-size: 10.5px; font-family: monospace" fill="#6EE7B7">/api/telemetry</text>
        </g>

        <!-- Branch A: Primary Aiven DB -->
        <path
          d="M 702 118 C 732 118, 732 92, 756 92"
          fill="none"
          :stroke="simulateOutage ? '#CBD5E1' : '#0284C7'"
          :stroke-width="simulateOutage ? 1.5 : 2.5"
          :class="simulateOutage ? '' : 'animate-dash-flow'"
          :marker-end="simulateOutage ? '' : 'url(#arrow-teal)'"
        />
        <circle v-if="!simulateOutage" r="4.2" fill="#10B981">
          <animateMotion dur="1.3s" begin="0.7s" repeatCount="indefinite" path="M 702 118 C 732 118, 732 92, 756 92" />
        </circle>

        <!-- Branch B: Fallback -->
        <path
          d="M 702 192 C 732 192, 732 220, 756 220"
          fill="none"
          :stroke="simulateOutage ? '#D97706' : '#CBD5E1'"
          :stroke-width="simulateOutage ? 2.6 : 1.5"
          :class="simulateOutage ? 'animate-dash-flow' : ''"
          :marker-end="simulateOutage ? 'url(#arrow-amber)' : ''"
        />
        <circle v-if="simulateOutage" r="4.5" fill="#D97706">
          <animateMotion dur="1.05s" repeatCount="indefinite" path="M 702 192 C 732 192, 732 220, 756 220" />
        </circle>

        <!-- Node 4A: Aiven PostgreSQL -->
        <g filter="url(#arch-shadow)">
          <rect
            x="762"
            y="34"
            width="164"
            height="114"
            rx="14"
            :fill="simulateOutage ? '#FEF2F2' : '#ECFDF5'"
            :stroke="simulateOutage ? '#FCA5A5' : '#34D399'"
            stroke-width="1.8"
          />
          <text x="776" y="59" style="font-size: 9.8px; font-weight: 800" :fill="simulateOutage ? '#DC2626' : '#047857'">
            {{ simulateOutage ? '✕ DB OFFLINE' : '● PRIMARY DB (TLS)' }}
          </text>
          <text x="776" y="82" style="font-size: 13px; font-weight: 800" fill="#0F172A">Aiven PostgreSQL</text>
          <text x="776" y="102" style="font-size: 10px" fill="#475569">Prisma ORM · 300 Rooms</text>
          <text x="776" y="120" style="font-size: 9.5px" fill="#64748B">7 Entities · O(Q+R) Routes</text>

          <!-- Node 4B: In-Memory Fallback -->
          <rect
            x="762"
            y="164"
            width="164"
            height="114"
            rx="14"
            :fill="simulateOutage ? '#FFFBEB' : '#FFFFFF'"
            :stroke="simulateOutage ? '#F59E0B' : '#CBD5E1'"
            :stroke-width="simulateOutage ? 2.2 : 1.4"
          />
          <text x="776" y="189" style="font-size: 9.8px; font-weight: 800" :fill="simulateOutage ? '#B45309' : '#64748B'">
            {{ simulateOutage ? '⚡ ACTIVE FALLBACK' : 'STANDBY MIRROR' }}
          </text>
          <text x="776" y="212" style="font-size: 13px; font-weight: 800" fill="#0F172A">In-Memory Graph</text>
          <text x="776" y="232" style="font-size: 10px" fill="#475569">Zero-Downtime Cache</text>
          <text x="776" y="250" style="font-size: 9.5px" fill="#64748B">Ứng dụng chạy liên tục 100%</text>
        </g>
      </svg>
    </div>
  </div>
</template>
