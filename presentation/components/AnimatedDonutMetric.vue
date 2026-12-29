<script setup lang="ts">
import { ref, onMounted } from 'vue'

const props = defineProps<{
  percent: number
  valueLabel: string
  title: string
  subtitle: string
  color?: string
}>()

const dashOffset = ref(264)
const circumference = 264

onMounted(() => {
  window.setTimeout(() => {
    dashOffset.value = circumference - (circumference * Math.min(100, props.percent)) / 100
  }, 180)
})
</script>

<template>
  <div class="flex flex-col items-center text-center p-4">
    <div class="relative w-28 h-28 flex items-center justify-center">
      <svg viewBox="0 0 100 100" class="w-full h-full -rotate-90">
        <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="6" />
        <circle
          cx="50"
          cy="50"
          r="42"
          fill="none"
          :stroke="props.color ?? '#38BDF8'"
          stroke-width="6"
          stroke-linecap="round"
          :stroke-dasharray="circumference"
          :stroke-dashoffset="dashOffset"
          style="transition: stroke-dashoffset 1.2s cubic-bezier(0.22, 1, 0.36, 1);"
        />
      </svg>
      <div class="absolute inset-0 flex items-center justify-center">
        <span class="text-2xl font-black text-white tracking-tight">{{ props.valueLabel }}</span>
      </div>
    </div>
    <div class="text-sm font-extrabold text-white mt-2.5">{{ props.title }}</div>
    <div class="text-[11px] text-slate-400 mt-0.5 leading-snug">{{ props.subtitle }}</div>
  </div>
</template>
