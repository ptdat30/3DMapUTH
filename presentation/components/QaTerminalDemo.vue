<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

const lines = [
  { tag: 'QA LEAD', color: 'text-sky-400', text: 'Quét git diff → phát hiện thay đổi Indoor2DChrome & CS1 rooms' },
  { tag: 'SDET', color: 'text-amber-300', text: 'Chạy Vitest suite (Read-Only src/, chỉ thao tác tests/)' },
  { tag: 'RUNNER', color: 'text-emerald-400', text: '✓ kalmanAndHeading.test.ts (5/5) · corridorSnap (3/3)' },
  { tag: 'RUNNER', color: 'text-emerald-400', text: '✓ roomAndGpa.test.ts (5/5) · outdoorNavGraph (5/5)' },
  { tag: 'RUNNER', color: 'text-emerald-400', text: '✓ apiRoutes.test.ts (5/5) · cs1Calibration (5/5)' },
  { tag: 'REPORT', color: 'text-white', text: 'ALL GREEN: 28/28 tests passed · 0 ESLint · 32/32 Next routes' },
]

const visibleCount = ref(1)
let timer: number | null = null

onMounted(() => {
  timer = window.setInterval(() => {
    visibleCount.value = visibleCount.value >= lines.length ? 1 : visibleCount.value + 1
  }, 1150)
})

onUnmounted(() => {
  if (timer) window.clearInterval(timer)
})
</script>

<template>
  <div class="rounded-2xl bg-[#111318] text-slate-200 p-4 font-mono text-[11px] shadow-xl border border-black/15 space-y-2 h-[220px] flex flex-col justify-between">
    <div>
      <div class="flex items-center justify-between pb-2 mb-2 border-b border-white/10 text-[10px] text-slate-400">
        <span>.qa-office/orchestrator · Virtual QA Office</span>
        <span class="text-emerald-400 font-bold">● LIVE CYCLE</span>
      </div>
      <div class="space-y-1.5">
        <div
          v-for="(line, i) in lines.slice(0, visibleCount)"
          :key="i"
          class="flex items-start gap-2 leading-snug"
        >
          <span class="font-bold shrink-0 w-16" :class="line.color">[{{ line.tag }}]</span>
          <span class="text-slate-200">{{ line.text }}</span>
        </div>
      </div>
    </div>
    <div class="text-[10px] text-slate-500 pt-1 border-t border-white/10 flex justify-between">
      <span>Guardrail: src/ Read-Only · Circuit Breaker max_retries=3</span>
      <span>Vitest + Playwright</span>
    </div>
  </div>
</template>
