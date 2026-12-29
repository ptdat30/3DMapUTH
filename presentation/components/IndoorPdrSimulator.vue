<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'

const progress = ref(0.12)
const driftMeters = ref(0.4)
const steps = ref(3)
const anchoredToast = ref(false)
const playing = ref(true)
let timer: number | null = null

// L-shaped corridor polyline points
const pts = [
  { x: 58, y: 210 },
  { x: 58, y: 122 },
  { x: 356, y: 122 },
  { x: 356, y: 84 },
]

function samplePoint(t: number) {
  const segs = [
    { a: pts[0], b: pts[1], len: 88 },
    { a: pts[1], b: pts[2], len: 298 },
    { a: pts[2], b: pts[3], len: 38 },
  ]
  const total = 424
  let dist = Math.max(0, Math.min(1, t)) * total
  for (const s of segs) {
    if (dist <= s.len) {
      const r = dist / s.len
      return {
        x: s.a.x + (s.b.x - s.a.x) * r,
        y: s.a.y + (s.b.y - s.a.y) * r,
      }
    }
    dist -= s.len
  }
  return pts[3]
}

const pos = computed(() => samplePoint(progress.value))
const driftRadius = computed(() => Math.min(34, 8 + driftMeters.value * 5.2))

function triggerReAnchor() {
  driftMeters.value = 0
  anchoredToast.value = true
  window.setTimeout(() => {
    anchoredToast.value = false
  }, 1800)
}

function stepForward() {
  steps.value += 1
  progress.value = progress.value >= 0.96 ? 0.08 : progress.value + 0.045
  driftMeters.value = Math.min(4.8, Number((driftMeters.value + 0.32).toFixed(1)))
}

onMounted(() => {
  timer = window.setInterval(() => {
    if (!playing.value) return
    stepForward()
  }, 650)
})

onUnmounted(() => {
  if (timer) window.clearInterval(timer)
})
</script>

<template>
  <div class="paper-card p-3.5 space-y-2.5">
    <div class="flex items-center justify-between gap-2">
      <div class="min-w-0">
        <div class="text-[9px] font-extrabold uppercase tracking-wider text-[#0284C7]">
          Live Simulation · Indoor PDR
        </div>
        <div class="text-[13px] font-extrabold text-slate-900 truncate">
          Hành lang Tòa B → B.002
        </div>
      </div>
      <div class="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          @click="playing = !playing"
          class="px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-slate-100 border border-slate-200 text-slate-800 cursor-pointer hover:bg-slate-200/70 whitespace-nowrap"
        >
          {{ playing ? '⏸ Dừng' : '▶ Chạy' }}
        </button>
        <button
          type="button"
          @click="triggerReAnchor"
          class="px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-gradient-to-r from-[#0F4C5C] to-[#0284C7] text-white cursor-pointer hover:opacity-95 shadow-sm whitespace-nowrap"
        >
          📍 Chốt 0m
        </button>
      </div>
    </div>

    <!-- Mini Architectural Floorplan SVG -->
    <svg viewBox="0 0 430 245" class="w-full h-[202px] rounded-xl bg-[#FAF7F2] border border-slate-200/90 shadow-inner">
      <!-- Rooms -->
      <rect x="92" y="24" width="76" height="62" rx="5" fill="#FAF2E6" stroke="#475569" stroke-width="1.8" />
      <text x="130" y="60" text-anchor="middle" style="font-size: 12px; font-weight: 800" fill="#1E293B">B.001</text>

      <rect x="176" y="24" width="76" height="62" rx="5" fill="#FAF2E6" stroke="#475569" stroke-width="1.8" />
      <text x="214" y="60" text-anchor="middle" style="font-size: 12px; font-weight: 800" fill="#1E293B">CT1</text>

      <rect x="260" y="24" width="60" height="62" rx="5" fill="#DCE7EE" stroke="#475569" stroke-width="1.8" />
      <text x="290" y="60" text-anchor="middle" style="font-size: 12px; font-weight: 800" fill="#0F4C5C">WC</text>

      <rect x="328" y="24" width="76" height="62" rx="5" fill="#FEF3C7" stroke="#0284C7" stroke-width="2.4" stroke-dasharray="5 3" />
      <text x="366" y="60" text-anchor="middle" style="font-size: 12.5px; font-weight: 800" fill="#0F4C5C">B.002</text>

      <!-- Corridor Shell -->
      <path d="M 36 220 L 36 98 L 410 98 L 410 148 L 84 148 L 84 220 Z" fill="#F1EFEA" stroke="#475569" stroke-width="2.2" />

      <!-- Route Path -->
      <path d="M 58 210 L 58 122 L 356 122 L 356 84" fill="none" stroke="#0284C7" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" class="animate-dash-flow" />

      <!-- Gate 1 Tag -->
      <rect x="24" y="212" width="68" height="22" rx="11" fill="#0F4C5C" />
      <text x="58" y="227" text-anchor="middle" style="font-size: 10px; font-weight: 800" fill="#FFFFFF">CỔNG 1</text>

      <!-- Drift Uncertainty Circle -->
      <circle
        :cx="pos.x"
        :cy="pos.y"
        :r="driftRadius"
        :fill="driftMeters < 0.8 ? 'rgba(16,185,129,0.22)' : 'rgba(245,158,11,0.26)'"
        :stroke="driftMeters < 0.8 ? '#10B981' : '#F59E0B'"
        stroke-width="1.6"
        style="transition: all 0.45s cubic-bezier(0.22, 1, 0.36, 1);"
      />

      <!-- Live User Puck -->
      <circle
        :cx="pos.x"
        :cy="pos.y"
        r="7"
        fill="#0284C7"
        stroke="#FFFFFF"
        stroke-width="2.5"
        style="transition: all 0.45s cubic-bezier(0.22, 1, 0.36, 1);"
      />
    </svg>

    <!-- Telemetry Strip -->
    <div class="grid grid-cols-3 gap-2 text-center">
      <div class="rounded-xl bg-slate-50 border border-slate-200/80 py-1.5 px-2">
        <div class="text-[9.5px] text-slate-500 font-bold uppercase">Số bước PDR</div>
        <div class="text-sm font-black text-slate-900 tabular-nums">{{ steps }} bước</div>
      </div>
      <div class="rounded-xl bg-slate-50 border border-slate-200/80 py-1.5 px-2">
        <div class="text-[9.5px] text-slate-500 font-bold uppercase">Sai số tích lũy</div>
        <div
          class="text-sm font-black tabular-nums"
          :class="driftMeters < 0.8 ? 'text-emerald-600' : 'text-amber-600'"
        >
          ±{{ driftMeters.toFixed(1) }}m
        </div>
      </div>
      <div class="rounded-xl bg-slate-50 border border-slate-200/80 py-1.5 px-2">
        <div class="text-[9.5px] text-slate-500 font-bold uppercase">Trạng thái</div>
        <div class="text-[11px] font-extrabold text-[#0F4C5C] truncate">
          {{ anchoredToast ? '✓ Đã chốt 0.0m' : 'Corridor Snap' }}
        </div>
      </div>
    </div>
  </div>
</template>
