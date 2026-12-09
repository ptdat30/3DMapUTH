<script setup lang="ts">
import { ref, onMounted } from 'vue'

const props = defineProps<{
  target: number
  suffix?: string
  duration?: number
}>()

const current = ref(0)

onMounted(() => {
  const duration = props.duration ?? 950
  const start = performance.now()
  const step = (now: number) => {
    const progress = Math.min((now - start) / duration, 1)
    const eased = 1 - Math.pow(1 - progress, 3)
    current.value = Math.round(eased * props.target)
    if (progress < 1) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
})
</script>

<template>
  <span class="tabular-nums">{{ current }}{{ suffix ?? '' }}</span>
</template>
