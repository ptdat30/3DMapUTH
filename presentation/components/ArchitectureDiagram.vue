<script setup lang="ts">
import { ref } from 'vue'

const simulateOutage = ref(false)
</script>

<template>
  <div class="space-y-3">
    <!-- Interactive Resilience Switch -->
    <div class="flex items-center justify-between">
      <div class="text-xs font-medium text-[#57534E]">
        Trạng thái luồng dữ liệu thực tế:
        <span
          class="ml-1.5 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold"
          :class="
            simulateOutage
              ? 'bg-amber-100 text-amber-900 border border-amber-300'
              : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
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
        class="px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border shadow-sm"
        :class="
          simulateOutage
            ? 'bg-[#111318] text-white border-[#111318]'
            : 'bg-white text-[#111318] border-[#D6D0C6] hover:border-[#111318]'
        "
      >
        {{ simulateOutage ? '↺ Khôi phục Aiven PostgreSQL' : '⚡ Thử ngắt DB → Xem Auto-Fallback' }}
      </button>
    </div>

    <!-- Animated SVG Live Flow Canvas -->
    <div class="paper-card p-4 bg-white">
      <svg viewBox="0 0 940 315" class="w-full h-[290px] select-none">
        <defs>
          <marker id="arrow-teal" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#0F4C5C" />
          </marker>
          <marker id="arrow-amber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#D97706" />
          </marker>
        </defs>

        <!-- Layer 1: Client -->
        <rect x="14" y="24" width="200" height="266" rx="14" fill="#FAF8F4" stroke="#E2DCD2" stroke-width="1.5" />
        <text x="30" y="50" style="font-size: 10px; font-weight: 800; letter-spacing: 1.1px" fill="#0F4C5C">01 · CLIENT PWA</text>
        <text x="30" y="70" style="font-size: 14px; font-weight: 800" fill="#111318">Next.js 16 + React 19</text>

        <rect x="28" y="88" width="172" height="52" rx="10" fill="#FFFFFF" stroke="#E5E0D8" />
        <text x="40" y="110" style="font-size: 11.5px; font-weight: 700" fill="#111318">3D Canvas (Three.js)</text>
        <text x="40" y="126" style="font-size: 9.5px" fill="#6B655D">23 models .glb · R3F · Drei</text>

        <rect x="28" y="152" width="172" height="52" rx="10" fill="#FFFFFF" stroke="#E5E0D8" />
        <text x="40" y="174" style="font-size: 11.5px; font-weight: 700" fill="#111318">2D Warm Minimalist</text>
        <text x="40" y="190" style="font-size: 9.5px" fill="#6B655D">6 tòa CS1 + Tòa K · Zero-Overlap</text>

        <rect x="28" y="216" width="172" height="56" rx="10" fill="#FFFFFF" stroke="#E5E0D8" />
        <text x="40" y="238" style="font-size: 11.5px; font-weight: 700" fill="#111318">Zustand State Stores</text>
        <text x="40" y="255" style="font-size: 9.5px" fill="#6B655D">Tách state 3D · LiveNav · Twin</text>

        <!-- Animated Connection 1 -> 2 -->
        <path id="p12" d="M 214 156 L 266 156" stroke="#0F4C5C" stroke-width="2" class="animate-dash-flow" marker-end="url(#arrow-teal)" />
        <circle r="4" fill="#1A63EB">
          <animateMotion dur="1.5s" repeatCount="indefinite" path="M 214 156 L 266 156" />
        </circle>

        <!-- Layer 2: Navigation & AI Core -->
        <rect x="272" y="24" width="204" height="266" rx="14" fill="#FAF8F4" stroke="#E2DCD2" stroke-width="1.5" />
        <text x="288" y="50" style="font-size: 10px; font-weight: 800; letter-spacing: 1.1px" fill="#0F4C5C">02 · ENGINE &amp; AI</text>
        <text x="288" y="70" style="font-size: 14px; font-weight: 800" fill="#111318">Core Algorithms</text>

        <rect x="286" y="88" width="176" height="54" rx="10" fill="#FFFFFF" stroke="#E5E0D8" />
        <text x="298" y="110" style="font-size: 11.5px; font-weight: 700" fill="#111318">A* Hybrid Routing</text>
        <text x="298" y="127" style="font-size: 9.5px" fill="#6B655D">3D ngoài trời → 2D đa tầng</text>

        <rect x="286" y="154" width="176" height="54" rx="10" fill="#FFFFFF" stroke="#E5E0D8" />
        <text x="298" y="176" style="font-size: 11.5px; font-weight: 700" fill="#111318">Kalman + Indoor PDR</text>
        <text x="298" y="193" style="font-size: 9.5px" fill="#6B655D">Corridor Snap + Re-Anchor 0m</text>

        <rect x="286" y="220" width="176" height="52" rx="10" fill="#EFF6FF" stroke="#BFDBFE" />
        <text x="298" y="241" style="font-size: 11.5px; font-weight: 700" fill="#1E3A8A">Vercel AI SDK</text>
        <text x="298" y="257" style="font-size: 9.5px" fill="#1D4ED8">Gemini / Groq · Swarm · Vision</text>

        <!-- Animated Connection 2 -> 3 -->
        <path d="M 476 156 L 528 156" stroke="#0F4C5C" stroke-width="2" class="animate-dash-flow" marker-end="url(#arrow-teal)" />
        <circle r="4" fill="#0F4C5C">
          <animateMotion dur="1.5s" begin="0.4s" repeatCount="indefinite" path="M 476 156 L 528 156" />
        </circle>

        <!-- Layer 3: Serverless API -->
        <rect x="534" y="64" width="166" height="186" rx="14" fill="#111318" />
        <text x="550" y="92" style="font-size: 10px; font-weight: 800; letter-spacing: 1.1px" fill="#94A3B8">03 · API LAYER</text>
        <text x="550" y="114" style="font-size: 14px; font-weight: 800" fill="#FFFFFF">22 Route Handlers</text>
        <text x="550" y="142" style="font-size: 10.5px; font-family: monospace" fill="#CBD5E1">/api/route-path</text>
        <text x="550" y="162" style="font-size: 10.5px; font-family: monospace" fill="#CBD5E1">/api/init-qr</text>
        <text x="550" y="182" style="font-size: 10.5px; font-family: monospace" fill="#7DD3FC">/api/ai-* (6 AI)</text>
        <text x="550" y="202" style="font-size: 10.5px; font-family: monospace" fill="#CBD5E1">/api/admin/*</text>
        <text x="550" y="222" style="font-size: 10.5px; font-family: monospace" fill="#6EE7B7">/api/telemetry</text>

        <!-- Branch A: Primary Aiven DB -->
        <path
          d="M 700 120 C 730 120, 730 96, 756 96"
          fill="none"
          :stroke="simulateOutage ? '#CBD5E1' : '#0F4C5C'"
          :stroke-width="simulateOutage ? 1.5 : 2.4"
          :class="simulateOutage ? '' : 'animate-dash-flow'"
          :marker-end="simulateOutage ? '' : 'url(#arrow-teal)'"
        />
        <circle v-if="!simulateOutage" r="4" fill="#10B981">
          <animateMotion dur="1.4s" begin="0.8s" repeatCount="indefinite" path="M 700 120 C 730 120, 730 96, 756 96" />
        </circle>

        <!-- Branch B: Fallback -->
        <path
          d="M 700 194 C 730 194, 730 222, 756 222"
          fill="none"
          :stroke="simulateOutage ? '#D97706' : '#CBD5E1'"
          :stroke-width="simulateOutage ? 2.6 : 1.5"
          :class="simulateOutage ? 'animate-dash-flow' : ''"
          :marker-end="simulateOutage ? 'url(#arrow-amber)' : ''"
        />
        <circle v-if="simulateOutage" r="4.5" fill="#D97706">
          <animateMotion dur="1.1s" repeatCount="indefinite" path="M 700 194 C 730 194, 730 222, 756 222" />
        </circle>

        <!-- Node 4A: Aiven PostgreSQL -->
        <rect
          x="762"
          y="36"
          width="164"
          height="112"
          rx="14"
          :fill="simulateOutage ? '#FEF2F2' : '#ECFDF5'"
          :stroke="simulateOutage ? '#FCA5A5' : '#6EE7B7'"
          stroke-width="1.8"
        />
        <text x="776" y="62" style="font-size: 10px; font-weight: 800" :fill="simulateOutage ? '#DC2626' : '#047857'">
          {{ simulateOutage ? '✕ DB OFFLINE' : '● PRIMARY DB' }}
        </text>
        <text x="776" y="84" style="font-size: 13px; font-weight: 800" fill="#111318">Aiven PostgreSQL</text>
        <text x="776" y="104" style="font-size: 10px" fill="#4B5563">Prisma ORM · 300 Rooms</text>
        <text x="776" y="122" style="font-size: 9.5px" fill="#6B7280">Building · Floor · QR · GPA</text>

        <!-- Node 4B: In-Memory Fallback -->
        <rect
          x="762"
          y="168"
          width="164"
          height="112"
          rx="14"
          :fill="simulateOutage ? '#FFFBEB' : '#F8FAFC'"
          :stroke="simulateOutage ? '#F59E0B' : '#CBD5E1'"
          :stroke-width="simulateOutage ? 2.2 : 1.4"
        />
        <text x="776" y="194" style="font-size: 10px; font-weight: 800" :fill="simulateOutage ? '#B45309' : '#64748B'">
          {{ simulateOutage ? '⚡ ACTIVE FALLBACK' : 'STANDBY' }}
        </text>
        <text x="776" y="216" style="font-size: 13px; font-weight: 800" fill="#111318">In-Memory Graph</text>
        <text x="776" y="236" style="font-size: 10px" fill="#4B5563">Zero-Downtime Cache</text>
        <text x="776" y="254" style="font-size: 9.5px" fill="#6B7280">App chạy liên tục 100%</text>
      </svg>
    </div>
  </div>
</template>
