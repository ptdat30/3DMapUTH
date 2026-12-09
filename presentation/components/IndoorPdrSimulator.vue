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
  <div class="paper-card p-4 bg-[#FAF7F2] space-y-3">
    <div class="flex items-center justify-between">
      <div>
        <div class="text-[10px] font-extrabold uppercase tracking-wider text-[#0F4C5C]">
          Live Simulation · Indoor PDR
        </div>
        <div class="text-sm font-extrabold text-[#111318]">
          Hành lang Tòa B · Đích B.002
        </div>
      </div>
      <div class="flex items-center gap-1.5">
        <button
          type="button"
          @click="playing = !playing"
          class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white border border-[#D8D1C5] text-[#111318] cursor-pointer hover:bg-[#F3EFEA]"
        >
          {{ playing ? '⏸ Dừng' : '▶ Chạy' }}
        </button>
        <button
          type="button"
          @click="triggerReAnchor"
          class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#0F4C5C] text-white cursor-pointer hover:bg-[#0B3A47] shadow-sm"
        >
          📍 Chốt biển phòng (0m)
        </button>
      </div>
    </div>

    <!-- Mini Architectural Floorplan SVG -->
    <svg viewBox="0 0 430 245" class="w-full h-[205px] rounded-xl bg-[#FAF7F2] border border-[#E5DDD3]">
      <!-- Rooms -->
      <rect x="92" y="24" width="76" height="62" rx="4" fill="#FAF2E6" stroke="#4A4540" stroke-width="2" />
      <text x="130" y="60" text-anchor="middle" style="font-size: 12px; font-weight: 800" fill="#2E2A26">B.001</text>

      <rect x="176" y="24" width="76" height="62" rx="4" fill="#FAF2E6" stroke="#4A4540" stroke-width="2" />
      <text x="214" y="60" text-anchor="middle" style="font-size: 12px; font-weight: 800" fill="#2E2A26">CT1</text>

      <rect x="260" y="24" width="60" height="62" rx="4" fill="#B5C2C9" stroke="#4A4540" stroke-width="2" />
      <text x="290" y="60" text-anchor="middle" style="font-size: 12px; font-weight: 800" fill="#1E293B">WC</text>

      <rect x="328" y="24" width="76" height="62" rx="4" fill="#FEF3C7" stroke="#0F4C5C" stroke-width="2.5" stroke-dasharray="5 3" />
      <text x="366" y="60" text-anchor="middle" style="font-size: 12.5px; font-weight: 800" fill="#0F4C5C">B.002</text>

      <!-- Corridor Shell -->
      <path d="M 36 220 L 36 98 L 410 98 L 410 148 L 84 148 L 84 220 Z" fill="#F3EFEA" stroke="#4A4540" stroke-width="2.5" />

      <!-- Route Path -->
      <path d="M 58 210 L 58 122 L 356 122 L 356 84" fill="none" stroke="#1A63EB" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" class="animate-dash-flow" />

      <!-- Gate 1 Tag -->
      <rect x="24" y="212" width="68" height="22" rx="11" fill="#0F4C5C" />
      <text x="58" y="227" text-anchor="middle" style="font-size: 10px; font-weight: 800" fill="#FFFFFF">CỔNG 1</text>

      <!-- Drift Uncertainty Circle -->
      <circle
        :cx="pos.x"
        :cy="pos.y"
        :r="driftRadius"
        :fill="driftMeters < 0.8 ? 'rgba(16,185,129,0.22)' : 'rgba(245,158,11,0.25)'"
        :stroke="driftMeters < 0.8 ? '#10B981' : '#F59E0B'"
        stroke-width="1.5"
        style="transition: all 0.45s cubic-bezier(0.22, 1, 0.36, 1);"
      />

      <!-- Live User Puck -->
      <circle
        :cx="pos.x"
        :cy="pos.y"
        r="7"
        fill="#1A63EB"
        stroke="#FFFFFF"
        stroke-width="2.5"
        style="transition: all 0.45s cubic-bezier(0.22, 1, 0.36, 1);"
      />
    </svg>

    <!-- Telemetry Strip -->
    <div class="grid grid-cols-3 gap-2 text-center">
      <div class="rounded-xl bg-white border border-[#E5DDD3] py-1.5 px-2">
        <div class="text-[10px] text-[#7A736B] font-semibold">Số bước PDR</div>
        <div class="text-sm font-black text-[#111318] tabular-nums">{{ steps }} bước</div>
      </div>
      <div class="rounded-xl bg-white border border-[#E5DDD3] py-1.5 px-2">
        <div class="text-[10px] text-[#7A736B] font-semibold">Sai số tích lũy</div>
        <div
          class="text-sm font-black tabular-nums"
          :class="driftMeters < 0.8 ? 'text-emerald-600' : 'text-amber-600'"
        >
          ±{{ driftMeters.toFixed(1) }}m
        </div>
      </div>
      <div class="rounded-xl bg-white border border-[#E5DDD3] py-1.5 px-2">
        <div class="text-[10px] text-[#7A736B] font-semibold">Trạng thái</div>
        <div class="text-[11px] font-extrabold text-[#0F4C5C] truncate">
          {{ anchoredToast ? '✓ Đã chốt 0.0m' : 'Corridor Snap' }}
        </div>
      </div>
    </div>
  </div>
</template>
