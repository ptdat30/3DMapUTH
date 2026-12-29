<script setup lang="ts">
import { ref } from 'vue'

const simulateOutage = ref(false)
</script>

<template>
  <div class="space-y-3">
    <!-- Top HUD Status Bar -->
    <div class="hud-glass-pill rounded-2xl px-4 py-2 flex items-center justify-between gap-3">
      <div class="flex items-center gap-2.5 text-xs text-slate-300">
        <span class="font-mono text-[10px] uppercase tracking-widest text-slate-400">System Telemetry:</span>
        <span
          class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border"
          :class="
            simulateOutage
              ? 'bg-amber-500/15 text-amber-300 border-amber-400/40'
              : 'bg-[#00E5FF]/14 text-cyan-200 border-[#00E5FF]/40'
          "
        >
          <span
            class="w-1.5 h-1.5 rounded-full animate-pulse"
            :class="simulateOutage ? 'bg-amber-400 shadow-[0_0_8px_#F59E0B]' : 'bg-[#00E5FF] shadow-[0_0_8px_#00E5FF]'"
          />
          {{ simulateOutage ? 'Fallback Mode · In-Memory Graph (0ms Downtime)' : 'Online · Aiven PostgreSQL + 23 .glb CDN' }}
        </span>
      </div>

      <button
        type="button"
        @click="simulateOutage = !simulateOutage"
        class="px-3.5 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer border"
        :class="
          simulateOutage
            ? 'bg-white/10 text-white border-white/25 hover:bg-white/15'
            : 'bg-[#00E5FF]/15 text-cyan-100 border-[#00E5FF]/55 shadow-[0_0_16px_rgba(0,229,255,0.22)] hover:bg-[#00E5FF]/25'
        "
      >
        {{ simulateOutage ? '↺ Khôi phục Primary DB' : '⚡ Thử ngắt DB → Auto-Fallback' }}
      </button>
    </div>

    <!-- Dark Sci-Fi HUD SVG Architecture Flow -->
    <div class="hud-glass-pill rounded-2xl p-3.5 relative">
      <span class="hud-plus top-1.5 left-2">+</span>
      <span class="hud-plus top-1.5 right-2">+</span>
      <span class="hud-plus bottom-1.5 left-2">+</span>
      <span class="hud-plus bottom-1.5 right-2">+</span>

      <svg viewBox="0 0 940 296" class="w-full h-[282px] select-none">
        <defs>
          <filter id="cyan-glow-node" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="0" stdDeviation="4" flood-color="#00E5FF" flood-opacity="0.28" />
          </filter>
          <marker id="hud-arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#00E5FF" />
          </marker>
          <marker id="hud-arrow-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#F59E0B" />
          </marker>
        </defs>

        <!-- Layer 1: Client PWA -->
        <rect x="12" y="18" width="204" height="260" rx="16" fill="#091525" stroke="rgba(0,229,255,0.32)" stroke-width="1.3" />
        <rect x="26" y="32" width="96" height="19" rx="9.5" fill="rgba(0,229,255,0.14)" />
        <text x="74" y="45" text-anchor="middle" style="font-size: 9px; font-weight: 800; letter-spacing: 0.8px" fill="#00E5FF">01 · CLIENT WEB</text>
        <text x="26" y="70" style="font-size: 13.5px; font-weight: 800" fill="#FFFFFF">React 19 · Next.js 16</text>

        <rect x="26" y="86" width="176" height="52" rx="11" fill="#0D1D33" stroke="rgba(56,189,248,0.28)" />
        <text x="38" y="108" style="font-size: 11.5px; font-weight: 700" fill="#F8FAFC">Three.js WebGL 3D</text>
        <text x="38" y="125" style="font-size: 9.5px" fill="#94A3B8">23 models .glb · R3F · 60fps</text>

        <rect x="26" y="148" width="176" height="52" rx="11" fill="#0D1D33" stroke="rgba(56,189,248,0.28)" />
        <text x="38" y="170" style="font-size: 11.5px; font-weight: 700" fill="#F8FAFC">2D Indoor &amp; Live PDR</text>
        <text x="38" y="187" style="font-size: 9.5px" fill="#94A3B8">A* 12 cổng · Kalman · Re-Anchor</text>

        <rect x="26" y="210" width="176" height="52" rx="11" fill="#0D1D33" stroke="rgba(56,189,248,0.28)" />
        <text x="38" y="232" style="font-size: 11.5px; font-weight: 700" fill="#F8FAFC">6 Atomic Zustand Stores</text>
        <text x="38" y="249" style="font-size: 9.5px" fill="#94A3B8">Cách ly state UI khỏi Canvas</text>

        <!-- Link 1 <-> 2 -->
        <path d="M 216 148 L 264 148" stroke="#00E5FF" stroke-width="2" class="animate-dash-flow" marker-end="url(#hud-arrow-cyan)" />
        <circle r="4" fill="#00E5FF">
          <animateMotion dur="1.35s" repeatCount="indefinite" path="M 216 148 L 264 148" />
        </circle>

        <!-- Layer 2: Backend API (22 Endpoints) -->
        <g filter="url(#cyan-glow-node)">
          <rect x="270" y="34" width="188" height="228" rx="16" fill="#0C1C32" stroke="#00E5FF" stroke-width="1.5" />
          <rect x="284" y="49" width="106" height="19" rx="9.5" fill="rgba(0,229,255,0.16)" />
          <text x="337" y="62" text-anchor="middle" style="font-size: 9px; font-weight: 800; letter-spacing: 0.8px" fill="#00E5FF">02 · BACKEND API</text>
          <text x="284" y="88" style="font-size: 13.5px; font-weight: 800" fill="#FFFFFF">22 Route Handlers</text>
          <text x="284" y="116" style="font-size: 10px; font-family: monospace" fill="#E2E8F0">/api/route-path</text>
          <text x="284" y="137" style="font-size: 10px; font-family: monospace" fill="#E2E8F0">/api/init-qr</text>
          <text x="284" y="158" style="font-size: 10px; font-family: monospace" fill="#00E5FF">/api/ai-* (6 AI)</text>
          <text x="284" y="179" style="font-size: 10px; font-family: monospace" fill="#7DD3FC">/api/admin/* (Auth)</text>
          <text x="284" y="200" style="font-size: 10px; font-family: monospace" fill="#CBD5E1">/api/telemetry</text>
          <rect x="284" y="218" width="160" height="28" rx="8" fill="rgba(0,229,255,0.09)" stroke="rgba(0,229,255,0.28)" />
          <text x="364" y="236" text-anchor="middle" style="font-size: 9.5px; font-weight: 700" fill="#BAE6FD">Zod Guard · HTTP-Only</text>
        </g>

        <!-- Link 2 <-> 3 -->
        <path d="M 458 148 L 506 148" stroke="#00E5FF" stroke-width="2" class="animate-dash-flow" marker-end="url(#hud-arrow-cyan)" />
        <circle r="4" fill="#38BDF8">
          <animateMotion dur="1.35s" begin="0.35s" repeatCount="indefinite" path="M 458 148 L 506 148" />
        </circle>

        <!-- Layer 3: AI Layer (6 AI Đa phương thức) -->
        <rect x="512" y="18" width="196" height="260" rx="16" fill="#091525" stroke="rgba(56,189,248,0.34)" stroke-width="1.3" />
        <rect x="526" y="32" width="96" height="19" rx="9.5" fill="rgba(56,189,248,0.16)" />
        <text x="574" y="45" text-anchor="middle" style="font-size: 9px; font-weight: 800; letter-spacing: 0.8px" fill="#38BDF8">03 · AI LAYER</text>
        <text x="526" y="70" style="font-size: 13.5px; font-weight: 800" fill="#FFFFFF">6 AI Đa phương thức</text>

        <rect x="526" y="86" width="168" height="52" rx="11" fill="#0D1D33" stroke="rgba(0,229,255,0.28)" />
        <text x="538" y="108" style="font-size: 11px; font-weight: 700" fill="#00E5FF">Fast-Path (0 Token)</text>
        <text x="538" y="125" style="font-size: 9.5px" fill="#94A3B8">Khớp phòng &lt;15ms tại chỗ</text>

        <rect x="526" y="148" width="168" height="52" rx="11" fill="#0D1D33" stroke="rgba(56,189,248,0.28)" />
        <text x="538" y="170" style="font-size: 11px; font-weight: 700" fill="#F8FAFC">Groq LLM + Swarm UI</text>
        <text x="538" y="187" style="font-size: 9.5px" fill="#94A3B8">Tool Calling &amp; bay camera</text>

        <rect x="526" y="210" width="168" height="52" rx="11" fill="#0D1D33" stroke="rgba(56,189,248,0.28)" />
        <text x="538" y="232" style="font-size: 11px; font-weight: 700" fill="#F8FAFC">Gemini 6-Key Vision</text>
        <text x="538" y="249" style="font-size: 9.5px" fill="#94A3B8">OCR TKB · GPA · Where-Am-I</text>

        <!-- Branch to DB & Storage -->
        <path
          d="M 708 110 C 734 110, 734 86, 756 86"
          fill="none"
          :stroke="simulateOutage ? 'rgba(148,163,184,0.3)' : '#00E5FF'"
          :stroke-width="simulateOutage ? 1.5 : 2.3"
          :class="simulateOutage ? '' : 'animate-dash-flow'"
          :marker-end="simulateOutage ? '' : 'url(#hud-arrow-cyan)'"
        />
        <circle v-if="!simulateOutage" r="4" fill="#00E5FF">
          <animateMotion dur="1.2s" begin="0.7s" repeatCount="indefinite" path="M 708 110 C 734 110, 734 86, 756 86" />
        </circle>

        <path
          d="M 708 188 C 734 188, 734 214, 756 214"
          fill="none"
          :stroke="simulateOutage ? '#F59E0B' : 'rgba(56,189,248,0.45)'"
          :stroke-width="simulateOutage ? 2.5 : 1.6"
          class="animate-dash-flow"
          :marker-end="simulateOutage ? 'url(#hud-arrow-amber)' : 'url(#hud-arrow-cyan)'"
        />
        <circle r="4" :fill="simulateOutage ? '#F59E0B' : '#38BDF8'">
          <animateMotion dur="1.15s" begin="0.2s" repeatCount="indefinite" path="M 708 188 C 734 188, 734 214, 756 214" />
        </circle>

        <!-- Node 4A: Aiven PostgreSQL -->
        <rect
          x="762"
          y="24"
          width="166"
          height="116"
          rx="14"
          :fill="simulateOutage ? 'rgba(244,63,94,0.1)' : '#0A1C30'"
          :stroke="simulateOutage ? '#FB7185' : '#00E5FF'"
          stroke-width="1.5"
        />
        <text x="776" y="48" style="font-size: 9.2px; font-weight: 800" :fill="simulateOutage ? '#FDA4AF' : '#00E5FF'">
          {{ simulateOutage ? '✕ DB OFFLINE' : '● 04 · DATABASE (TLS)' }}
        </text>
        <text x="776" y="72" style="font-size: 13px; font-weight: 800" fill="#FFFFFF">Aiven PostgreSQL</text>
        <text x="776" y="93" style="font-size: 9.8px" fill="#CBD5E1">Prisma ORM · 300 Rooms</text>
        <text x="776" y="112" style="font-size: 9.5px" fill="#94A3B8">7 Bảng · Ghép tuyến O(Q+R)</text>

        <!-- Node 4B: Asset Storage & Fallback -->
        <rect
          x="762"
          y="156"
          width="166"
          height="116"
          rx="14"
          :fill="simulateOutage ? 'rgba(245,158,11,0.14)' : '#0A1C30'"
          :stroke="simulateOutage ? '#F59E0B' : 'rgba(56,189,248,0.36)'"
          :stroke-width="simulateOutage ? 2 : 1.3"
        />
        <text x="776" y="180" style="font-size: 9.2px; font-weight: 800" :fill="simulateOutage ? '#FBBF24' : '#38BDF8'">
          {{ simulateOutage ? '⚡ ACTIVE FALLBACK' : '● ASSET &amp; CACHE' }}
        </text>
        <text x="776" y="204" style="font-size: 13px; font-weight: 800" fill="#FFFFFF">CDN .glb &amp; Fallback</text>
        <text x="776" y="225" style="font-size: 9.8px" fill="#CBD5E1">23 Models (4MB) · Edge</text>
        <text x="776" y="244" style="font-size: 9.5px" fill="#94A3B8">In-Memory Graph · 0ms</text>
      </svg>
    </div>
  </div>
</template>
