<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useNav } from '@slidev/client'

const { currentPage, total, next, prev, go, currentSlideRoute } = useNav()

const isFullscreen = ref(false)
const isPresenterOrOverview = ref(false)
const showOverviewModal = ref(false)
let lastWheelTime = 0

const slideCatalog = [
  { num: 1, tag: 'HERO 3D', title: 'Trang bìa · 3DMapUTH WebGL' },
  { num: 2, tag: 'PAIN POINTS', title: 'Đặt vấn đề · Google Maps dừng ở cổng' },
  { num: 3, tag: 'SCOPE', title: 'Mục tiêu & Phạm vi CS1 – CS3' },
  { num: 4, tag: 'BENCHMARK', title: 'Khảo sát & So sánh giải pháp' },
  { num: 5, tag: 'ARCHITECTURE', title: 'Kiến trúc 4 tầng & Auto-Fallback' },
  { num: 6, tag: 'TECH STACK', title: 'Công nghệ sử dụng & Lý do chọn' },
  { num: 7, tag: 'TECH #01', title: 'Dẫn đường liên hoàn 3D → 2D' },
  { num: 8, tag: 'TECH #02', title: 'Tối ưu WebGL 60fps & AI 3 lớp' },
  { num: 9, tag: 'LIVE DEMO', title: 'Demo sản phẩm 4 bước trực tiếp' },
  { num: 10, tag: 'QA & PERF', title: 'Kiểm thử & Đánh giá hiệu năng' },
  { num: 11, tag: 'ROADMAP', title: 'Kết luận & Hướng phát triển' },
  { num: 12, tag: 'Q&A · QR', title: 'Cảm ơn & Quét QR trải nghiệm' },
]

function jumpToSlide(num: number) {
  go(num)
  showOverviewModal.value = false
}

// Smooth damped mouse-tracking parallax for multi-layer 3D HUD & glowing embers
const targetX = ref(0)
const targetY = ref(0)
const curX = ref(0)
const curY = ref(0)
let rafId = 0

// Deterministic floating glowing cinematic particles (cyan + warm amber)
const particles = [
  { left: '8%',  top: '78%', size: 3, dur: '11s', delay: '0s',    warm: false },
  { left: '16%', top: '34%', size: 2, dur: '14s', delay: '-3s',   warm: true  },
  { left: '28%', top: '86%', size: 2.5, dur: '12s', delay: '-6s', warm: false },
  { left: '42%', top: '22%', size: 2, dur: '15s', delay: '-2s',   warm: false },
  { left: '54%', top: '88%', size: 3, dur: '10s', delay: '-4s',   warm: true  },
  { left: '66%', top: '18%', size: 2, dur: '13s', delay: '-7s',   warm: false },
  { left: '78%', top: '76%', size: 2.5, dur: '11s', delay: '-1s', warm: false },
  { left: '88%', top: '42%', size: 3, dur: '14s', delay: '-5s',   warm: true  },
  { left: '93%', top: '82%', size: 2, dur: '12s', delay: '-8s',   warm: false },
  { left: '22%', top: '62%', size: 2, dur: '16s', delay: '-9s',   warm: false },
]

const progressPct = computed(() => {
  const t = total.value || 1
  return Math.min(100, Math.max(0, (currentPage.value / t) * 100))
})

const isLightSlide = computed(() => {
  const fm = (currentSlideRoute.value?.meta?.slide as { frontmatter?: Record<string, unknown> } | undefined)?.frontmatter
  const cls = String(fm?.class ?? '')
  const layoutCls = String(fm?.layoutClass ?? '')
  return cls.includes('slide-light') || layoutCls.includes('slide-light')
})

function onPointerMove(e: MouseEvent) {
  const w = window.innerWidth || 1
  const h = window.innerHeight || 1
  targetX.value = (e.clientX / w - 0.5) * 2
  targetY.value = (e.clientY / h - 0.5) * 2
}

function tick() {
  curX.value += (targetX.value - curX.value) * 0.065
  curY.value += (targetY.value - curY.value) * 0.065
  rafId = window.requestAnimationFrame(tick)
}

const layerCubeStyle = computed(() => ({
  transform: `translate3d(${(curX.value * 18).toFixed(1)}px, ${(curY.value * 12).toFixed(1)}px, 0) rotateX(${(curY.value * -6).toFixed(2)}deg) rotateY(${(curX.value * 6).toFixed(2)}deg)`,
}))

const layerRingStyle = computed(() => ({
  transform: `translate3d(${(curX.value * -14).toFixed(1)}px, ${(curY.value * -10).toFixed(1)}px, 0)`,
}))

const layerPrismStyle = computed(() => ({
  transform: `translate3d(${(curX.value * -22).toFixed(1)}px, ${(curY.value * 14).toFixed(1)}px, 0)`,
}))

const layerParticleStyle = computed(() => ({
  transform: `translate3d(${(curX.value * -10).toFixed(1)}px, ${(curY.value * -8).toFixed(1)}px, 0)`,
}))

function syncFullscreen() {
  isFullscreen.value = Boolean(document.fullscreenElement)
}

async function toggleFullscreen() {
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen()
    } else {
      await document.exitFullscreen()
    }
  } catch {
    // Ignore browser fullscreen permission restrictions
  }
}

function handleWheel(e: WheelEvent) {
  if (isPresenterOrOverview.value) return
  if (Math.abs(e.deltaY) < 28) return

  const target = e.target as HTMLElement | null
  if (target?.closest('canvas, .campus-3d-stage, pre, [data-no-wheel-nav]')) return

  const now = Date.now()
  if (now - lastWheelTime < 680) return
  lastWheelTime = now

  if (e.deltaY > 0) {
    next()
  } else {
    prev()
  }
}

function handleKeydown(e: KeyboardEvent) {
  if (isPresenterOrOverview.value) return
  const target = e.target as HTMLElement | null
  if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return
  if ((e.key === 'g' || e.key === 'G') && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault()
    showOverviewModal.value = !showOverviewModal.value
  } else if (e.key === 'Escape' && showOverviewModal.value) {
    e.preventDefault()
    showOverviewModal.value = false
  }
}

onMounted(() => {
  const p = window.location.pathname
  isPresenterOrOverview.value = p.includes('/presenter') || p.includes('/overview')
  syncFullscreen()
  document.addEventListener('fullscreenchange', syncFullscreen)
  window.addEventListener('wheel', handleWheel, { passive: true })
  window.addEventListener('mousemove', onPointerMove, { passive: true })
  window.addEventListener('keydown', handleKeydown)
  rafId = window.requestAnimationFrame(tick)
})

onUnmounted(() => {
  document.removeEventListener('fullscreenchange', syncFullscreen)
  window.removeEventListener('wheel', handleWheel)
  window.removeEventListener('mousemove', onPointerMove)
  window.removeEventListener('keydown', handleKeydown)
  if (rafId) window.cancelAnimationFrame(rafId)
})
</script>

<template>
  <div v-if="!isPresenterOrOverview" class="deck-chrome-root">
    <!-- Subtle Floating 3D Parallax Accents + Cinematic Volumetric Light Rays & Particles -->
    <div
      class="ambient-3d-stage"
      :class="isLightSlide ? 'ambient-3d-light' : 'ambient-3d-dark'"
      aria-hidden="true"
    >
      <!-- Cinematic Diagonal Volumetric Light Rays (Dark Slides) -->
      <div v-if="!isLightSlide" class="volumetric-rays" />

      <!-- Floating Glowing Light Particles / Embers (Dark Slides) -->
      <div v-if="!isLightSlide" class="particle-field" :style="layerParticleStyle">
        <span
          v-for="(pt, idx) in particles"
          :key="idx"
          class="glow-particle"
          :class="pt.warm ? 'particle-warm' : 'particle-cyan'"
          :style="{
            left: pt.left,
            top: pt.top,
            width: `${pt.size}px`,
            height: `${pt.size}px`,
            animationDuration: pt.dur,
            animationDelay: pt.delay,
          }"
        />
      </div>

      <!-- Top-Right Perimeter: Minimalist 3D Glass Wireframe Cube -->
      <div class="ambient-layer ambient-cube-pos" :style="layerCubeStyle">
        <div class="geo-cube">
          <span class="geo-face face-front" />
          <span class="geo-face face-back" />
          <span class="geo-face face-right" />
          <span class="geo-face face-left" />
          <span class="geo-face face-top" />
          <span class="geo-face face-bottom" />
        </div>
      </div>

      <!-- Top-Left Perimeter: Architectural Orbital Ring -->
      <div class="ambient-layer ambient-ring-pos" :style="layerRingStyle">
        <div class="geo-ring">
          <span class="geo-ring-inner" />
        </div>
      </div>

      <!-- Right-Bottom Perimeter: Floating Isometric Glass Diamond -->
      <div class="ambient-layer ambient-prism-pos" :style="layerPrismStyle">
        <div class="geo-prism" />
      </div>
    </div>

    <!-- Subtle Bottom-Right Interactive Navigation & Fullscreen Pill -->
    <div
      class="deck-nav-pill"
      :class="isLightSlide ? 'deck-nav-pill-light' : 'deck-nav-pill-dark'"
    >
      <button
        type="button"
        class="deck-nav-btn"
        :disabled="currentPage <= 1"
        title="Slide trước (← hoặc Cuộn lên)"
        aria-label="Slide trước"
        @click="prev()"
      >
        <svg viewBox="0 0 20 20" fill="none" class="w-3.5 h-3.5">
          <path d="M12.5 5L7.5 10L12.5 15" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>

      <span class="deck-nav-counter tabular-nums">
        {{ String(currentPage).padStart(2, '0') }} / {{ String(total).padStart(2, '0') }}
      </span>

      <button
        type="button"
        class="deck-nav-btn"
        :disabled="currentPage >= total"
        title="Slide tiếp theo (→ hoặc Cuộn xuống)"
        aria-label="Slide tiếp theo"
        @click="next()"
      >
        <svg viewBox="0 0 20 20" fill="none" class="w-3.5 h-3.5">
          <path d="M7.5 5L12.5 10L7.5 15" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>

      <span class="deck-nav-sep" />

      <button
        type="button"
        class="deck-nav-btn"
        title="Xem nhanh lưới 12 slide (Phím G)"
        aria-label="Mở lưới xem nhanh tất cả slide"
        @click="showOverviewModal = !showOverviewModal"
      >
        <svg viewBox="0 0 20 20" fill="none" class="w-3.5 h-3.5">
          <rect x="3.5" y="3.5" width="5" height="5" rx="1.2" stroke="currentColor" stroke-width="1.6" />
          <rect x="11.5" y="3.5" width="5" height="5" rx="1.2" stroke="currentColor" stroke-width="1.6" />
          <rect x="3.5" y="11.5" width="5" height="5" rx="1.2" stroke="currentColor" stroke-width="1.6" />
          <rect x="11.5" y="11.5" width="5" height="5" rx="1.2" stroke="currentColor" stroke-width="1.6" />
        </svg>
      </button>

      <button
        type="button"
        class="deck-nav-btn"
        :title="isFullscreen ? 'Thoát toàn màn hình (Esc)' : 'Toàn màn hình (Fullscreen)'"
        :aria-label="isFullscreen ? 'Thoát toàn màn hình' : 'Bật toàn màn hình'"
        @click="toggleFullscreen"
      >
        <svg v-if="!isFullscreen" viewBox="0 0 20 20" fill="none" class="w-3.5 h-3.5">
          <path d="M3.5 7.5V4.5C3.5 3.95 3.95 3.5 4.5 3.5H7.5M12.5 3.5H15.5C16.05 3.5 16.5 3.95 16.5 4.5V7.5M16.5 12.5V15.5C16.5 16.05 16.05 16.5 15.5 16.5H12.5M7.5 16.5H4.5C3.95 16.5 3.5 16.05 3.5 15.5V12.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
        </svg>
        <svg v-else viewBox="0 0 20 20" fill="none" class="w-3.5 h-3.5">
          <path d="M7.5 3.5V6.5C7.5 7.05 7.05 7.5 6.5 7.5H3.5M16.5 7.5H13.5C12.95 7.5 12.5 7.05 12.5 6.5V3.5M12.5 16.5V13.5C12.5 12.95 12.95 12.5 13.5 12.5H16.5M3.5 12.5H6.5C7.05 12.5 7.5 12.95 7.5 13.5V16.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
        </svg>
      </button>
    </div>

    <!-- Ultra-Thin Bottom Progress Bar (#00E5FF Cyan Glow) -->
    <div class="deck-progress-track" :class="isLightSlide ? 'track-light' : 'track-dark'">
      <div class="deck-progress-fill" :style="{ width: `${progressPct}%` }" />
    </div>

    <!-- Sci-Fi HUD 12-Slide Quick Overview Modal (Shortcut: G) -->
    <Transition name="fade-slide">
      <div
        v-if="showOverviewModal"
        class="slides-overview fixed inset-0 z-50 flex items-center justify-center p-8 bg-[#050B14]/88 backdrop-blur-xl pointer-events-auto"
        @click.self="showOverviewModal = false"
      >
        <div class="w-full max-w-4xl hud-glass-pill rounded-3xl p-6 space-y-4">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2.5">
              <span class="w-2 h-2 rounded-full bg-[#00E5FF] shadow-[0_0_8px_#00E5FF]" />
              <span class="text-xs font-mono font-bold uppercase tracking-widest text-[#00E5FF]">
                3DMapUTH · Lưới xem nhanh 12 Slide (Phím G)
              </span>
            </div>
            <button
              type="button"
              class="px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold text-white cursor-pointer"
              @click="showOverviewModal = false"
            >
              Đóng (Esc)
            </button>
          </div>
          <div class="grid grid-cols-4 gap-3">
            <button
              v-for="s in slideCatalog"
              :key="s.num"
              type="button"
              @click="jumpToSlide(s.num)"
              class="rounded-2xl p-3.5 text-left transition-all cursor-pointer border"
              :class="
                currentPage === s.num
                  ? 'bg-[#00E5FF]/18 border-[#00E5FF] shadow-[0_0_20px_rgba(0,229,255,0.3)]'
                  : 'bg-[#081322]/80 border-white/10 hover:border-[#00E5FF]/50 hover:bg-[#0D1E36]'
              "
            >
              <div class="flex items-center justify-between text-[10px] font-mono font-bold">
                <span class="text-[#00E5FF]">{{ String(s.num).padStart(2, '0') }}</span>
                <span class="text-slate-400">{{ s.tag }}</span>
              </div>
              <div class="text-xs font-extrabold text-white mt-1.5 leading-snug">
                {{ s.title }}
              </div>
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.deck-chrome-root {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 40;
}

.ambient-3d-stage {
  position: fixed;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  perspective: 1200px;
}

/* Cinematic Diagonal Volumetric Light Rays */
.volumetric-rays {
  position: absolute;
  inset: -10%;
  background:
    linear-gradient(122deg, transparent 14%, rgba(0, 229, 255, 0.045) 22%, transparent 31%),
    linear-gradient(128deg, transparent 54%, rgba(0, 229, 255, 0.035) 60%, transparent 69%);
  filter: blur(10px);
  animation: rayDrift 16s ease-in-out infinite alternate;
}

/* Floating Glowing Particles / Embers */
.particle-field {
  position: absolute;
  inset: 0;
  will-change: transform;
}

.glow-particle {
  position: absolute;
  border-radius: 9999px;
  animation: particleFloat linear infinite;
}

.particle-cyan {
  background: #00e5ff;
  box-shadow: 0 0 8px 1px rgba(0, 229, 255, 0.7);
  opacity: 0.45;
}

.particle-warm {
  background: #ffb547;
  box-shadow: 0 0 8px 1px rgba(255, 181, 71, 0.65);
  opacity: 0.4;
}

@keyframes particleFloat {
  0%   { transform: translate3d(0, 18px, 0) scale(0.8); opacity: 0; }
  20%  { opacity: 0.48; }
  80%  { opacity: 0.42; }
  100% { transform: translate3d(14px, -95px, 0) scale(1.1); opacity: 0; }
}

@keyframes rayDrift {
  0%   { transform: translate3d(-2%, 0, 0); opacity: 0.7; }
  100% { transform: translate3d(3%, -1%, 0); opacity: 1; }
}

.ambient-layer {
  position: absolute;
  transform-style: preserve-3d;
  will-change: transform;
}

.ambient-cube-pos {
  top: 18px;
  right: 22px;
}

.geo-cube {
  width: 44px;
  height: 44px;
  position: relative;
  transform-style: preserve-3d;
  animation: slowSpin3D 26s linear infinite;
}

.geo-face {
  position: absolute;
  inset: 0;
  border-radius: 8px;
  border: 1px solid rgba(0, 229, 255, 0.36);
  background: linear-gradient(135deg, rgba(0, 229, 255, 0.1), rgba(11, 25, 44, 0.02));
  box-shadow: inset 0 0 10px rgba(0, 229, 255, 0.09);
}

.ambient-3d-light .geo-face {
  border-color: rgba(2, 132, 199, 0.28);
  background: linear-gradient(135deg, rgba(14, 165, 233, 0.12), rgba(15, 118, 110, 0.03));
  box-shadow: inset 0 0 8px rgba(2, 132, 199, 0.07);
}

.face-front  { transform: translateZ(22px); }
.face-back   { transform: rotateY(180deg) translateZ(22px); }
.face-right  { transform: rotateY(90deg) translateZ(22px); }
.face-left   { transform: rotateY(-90deg) translateZ(22px); }
.face-top    { transform: rotateX(90deg) translateZ(22px); }
.face-bottom { transform: rotateX(-90deg) translateZ(22px); }

.ambient-ring-pos {
  top: -42px;
  left: -34px;
}

.geo-ring {
  width: 118px;
  height: 118px;
  border-radius: 9999px;
  border: 1.5px solid rgba(0, 229, 255, 0.25);
  background: radial-gradient(circle at 35% 35%, rgba(0, 229, 255, 0.1), transparent 68%);
  transform: rotateX(62deg) rotateZ(-20deg);
  display: flex;
  align-items: center;
  justify-content: center;
  animation: floatGentle 12s ease-in-out infinite alternate;
}

.geo-ring-inner {
  width: 68px;
  height: 68px;
  border-radius: 9999px;
  border: 1px dashed rgba(0, 229, 255, 0.3);
}

.ambient-3d-light .geo-ring {
  border-color: rgba(15, 76, 92, 0.18);
  background: radial-gradient(circle at 35% 35%, rgba(14, 165, 233, 0.1), transparent 68%);
}

.ambient-3d-light .geo-ring-inner {
  border-color: rgba(13, 148, 136, 0.22);
}

.ambient-prism-pos {
  bottom: 54px;
  right: 12px;
}

.geo-prism {
  width: 22px;
  height: 22px;
  border-radius: 6px;
  border: 1px solid rgba(0, 229, 255, 0.35);
  background: linear-gradient(145deg, rgba(0, 229, 255, 0.16), rgba(11, 25, 44, 0.04));
  transform: rotate(45deg);
  animation: floatPrism 9s ease-in-out infinite alternate-reverse;
}

.ambient-3d-light .geo-prism {
  border-color: rgba(13, 148, 136, 0.24);
  background: linear-gradient(145deg, rgba(13, 148, 136, 0.12), rgba(14, 165, 233, 0.03));
}

@keyframes slowSpin3D {
  0%   { transform: rotateX(-20deg) rotateY(0deg) rotateZ(6deg); }
  100% { transform: rotateX(-20deg) rotateY(360deg) rotateZ(6deg); }
}

@keyframes floatGentle {
  0%   { transform: translateY(0px) rotateX(62deg) rotateZ(-20deg); }
  100% { transform: translateY(-8px) rotateX(66deg) rotateZ(-12deg); }
}

@keyframes floatPrism {
  0%   { transform: translateY(0px) rotate(45deg); }
  100% { transform: translateY(-8px) rotate(60deg); }
}

/* Bottom-Right Control Pill */
.deck-nav-pill {
  position: fixed;
  bottom: 10px;
  right: 36px;
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 3px 8px;
  border-radius: 9999px;
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  opacity: 0.48;
  transition: opacity 0.26s ease, transform 0.26s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.26s ease;
}

.deck-nav-pill:hover,
.deck-nav-pill:focus-within {
  opacity: 1;
  transform: translateY(-1px);
}

.deck-nav-pill-dark {
  background: rgba(7, 13, 20, 0.76);
  border: 1px solid rgba(0, 229, 255, 0.24);
  color: #e2e8f0;
  box-shadow: 0 8px 22px -8px rgba(0, 0, 0, 0.72), 0 0 16px -8px rgba(0, 229, 255, 0.35);
}

.deck-nav-pill-light {
  background: rgba(255, 255, 255, 0.88);
  border: 1px solid rgba(15, 23, 42, 0.12);
  color: #0f172a;
  box-shadow: 0 6px 18px -6px rgba(15, 76, 92, 0.2);
}

.deck-nav-btn {
  width: 22px;
  height: 22px;
  border-radius: 9999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 0.2s ease, opacity 0.2s ease;
}

.deck-nav-pill-dark .deck-nav-btn:hover:not(:disabled) {
  background: rgba(0, 229, 255, 0.2);
  color: #00e5ff;
}

.deck-nav-pill-light .deck-nav-btn:hover:not(:disabled) {
  background: rgba(15, 76, 92, 0.1);
  color: #0f4c5c;
}

.deck-nav-btn:disabled {
  opacity: 0.28;
  cursor: not-allowed;
}

.deck-nav-counter {
  font-size: 10px;
  font-weight: 700;
  font-family: 'JetBrains Mono', monospace;
  padding: 0 4px;
  user-select: none;
}

.deck-nav-sep {
  width: 1px;
  height: 12px;
  background: currentColor;
  opacity: 0.2;
  margin: 0 2px;
}

/* Thin Bottom Progress Bar */
.deck-progress-track {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  height: 3px;
  overflow: hidden;
}

.track-dark {
  background: rgba(0, 229, 255, 0.1);
}

.track-light {
  background: rgba(15, 23, 42, 0.07);
}

.deck-progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #0284c7 0%, #00e5ff 65%, #7dd3fc 100%);
  box-shadow: 0 0 12px rgba(0, 229, 255, 0.78);
  transition: width 0.55s cubic-bezier(0.22, 1, 0.36, 1);
  border-top-right-radius: 999px;
  border-bottom-right-radius: 999px;
}

@media print {
  .deck-chrome-root {
    display: none !important;
  }
}
</style>
