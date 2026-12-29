<script setup lang="ts">
import { ref, onMounted } from 'vue'

interface BuildingStat {
  name: string
  rawMb: number
  optMb: number
  ratio: string
}

const rows: BuildingStat[] = [
  { name: 'Tòa F (CS1)', rawMb: 115.26, optMb: 0.50, ratio: '-99.6%' },
  { name: 'Tòa B (CS1)', rawMb: 92.17, optMb: 0.74, ratio: '-99.2%' },
  { name: 'Tòa D (CS1)', rawMb: 78.68, optMb: 0.87, ratio: '-98.9%' },
  { name: 'Tòa A (CS1)', rawMb: 63.28, optMb: 1.13, ratio: '-98.2%' },
  { name: 'Tòa C (CS1)', rawMb: 57.79, optMb: 0.54, ratio: '-99.1%' },
  { name: 'Tòa E (CS1)', rawMb: 42.41, optMb: 0.24, ratio: '-99.4%' },
]

const ready = ref(false)
onMounted(() => {
  window.setTimeout(() => {
    ready.value = true
  }, 160)
})
</script>

<template>
  <div class="cinema-card p-3.5 space-y-2.5">
    <span class="hud-plus top-1.5 left-2">+</span>
    <span class="hud-plus top-1.5 right-2">+</span>

    <div class="flex items-center justify-between pb-1.5 border-b border-[#00E5FF]/15">
      <div>
        <div class="text-[9.5px] font-mono font-bold uppercase tracking-wider text-[#00E5FF]">
          glTF-Transform · Meshopt / Draco
        </div>
        <div class="text-[13px] font-extrabold text-white">
          Nén 6 tòa CS1: 449.6 MB → ~4.0 MB WebGL
        </div>
      </div>
      <span class="px-2.5 py-0.5 rounded-full bg-[#00E5FF]/15 border border-[#00E5FF]/40 text-[#00E5FF] text-[11px] font-black font-mono whitespace-nowrap">
        -99.1%
      </span>
    </div>

    <div class="space-y-1.5">
      <div v-for="r in rows" :key="r.name" class="space-y-0.5">
        <div class="flex items-center justify-between text-[10.5px]">
          <span class="font-bold text-slate-200">{{ r.name }}</span>
          <span class="font-mono text-slate-400">
            <span class="line-through text-slate-500">{{ r.rawMb }} MB</span>
            <span class="mx-1 text-slate-600">→</span>
            <strong class="text-[#00E5FF]">{{ r.optMb }} MB</strong>
            <span class="ml-1 text-sky-300/80">({{ r.ratio }})</span>
          </span>
        </div>
        <div class="h-1.5 rounded-full bg-white/8 overflow-hidden relative">
          <div
            class="h-full bg-slate-500/35 rounded-full transition-all duration-700"
            :style="{ width: ready ? `${(r.rawMb / 120) * 100}%` : '0%' }"
          />
          <div
            class="absolute inset-y-0 left-0 bg-[#00E5FF] shadow-[0_0_8px_#00E5FF] rounded-full transition-all duration-1000"
            :style="{ width: ready ? `${Math.max(2.6, (r.optMb / 120) * 100)}%` : '0%' }"
          />
        </div>
      </div>
    </div>
  </div>
</template>
