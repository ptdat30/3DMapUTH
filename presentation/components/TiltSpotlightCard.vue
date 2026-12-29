<script setup lang="ts">
import { ref } from 'vue'

const tiltStyle = ref('')
const glowStyle = ref('opacity: 0')
const hovering = ref(false)

function onMove(e: MouseEvent) {
  hovering.value = true
  const el = e.currentTarget as HTMLElement
  const rect = el.getBoundingClientRect()
  const x = (e.clientX - rect.left) / rect.width
  const y = (e.clientY - rect.top) / rect.height
  const rx = (0.5 - y) * 8
  const ry = (x - 0.5) * 8
  tiltStyle.value = `transform: perspective(950px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-2px);`
  glowStyle.value = `opacity: 1; background: radial-gradient(280px circle at ${(x * 100).toFixed(1)}% ${(y * 100).toFixed(1)}%, rgba(0,229,255,0.22), transparent 68%);`
}

function onLeave() {
  hovering.value = false
  tiltStyle.value = 'transform: perspective(950px) rotateX(0deg) rotateY(0deg) translateY(0px);'
  glowStyle.value = 'opacity: 0;'
}
</script>

<template>
  <div
    class="relative rounded-2xl bg-[#081322]/74 backdrop-blur-md border overflow-hidden transition-all duration-250 ease-out will-change-transform"
    :class="hovering ? 'border-[#00E5FF]/45 shadow-[0_16px_38px_-14px_rgba(0,229,255,0.34)]' : 'border-[#00E5FF]/18 shadow-[0_12px_30px_-16px_rgba(0,0,0,0.75)]'"
    :style="tiltStyle"
    @mousemove="onMove"
    @mouseleave="onLeave"
  >
    <!-- Subtle 4-corner Sci-Fi HUD Crosshairs (+) -->
    <span class="hud-plus top-1.5 left-2 opacity-55" aria-hidden="true">+</span>
    <span class="hud-plus top-1.5 right-2 opacity-55" aria-hidden="true">+</span>
    <span class="hud-plus bottom-1.5 left-2 opacity-40" aria-hidden="true">+</span>
    <span class="hud-plus bottom-1.5 right-2 opacity-40" aria-hidden="true">+</span>

    <div class="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#00E5FF]/45 to-transparent" />
    <div class="pointer-events-none absolute inset-0 transition-opacity duration-300" :style="glowStyle" />
    <div class="relative z-10 h-full">
      <slot />
    </div>
  </div>
</template>
