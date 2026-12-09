<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

interface StepFrame {
  x: number
  y: number
  caption: string
  searchText: string
  highlightResult: boolean
  routeReady: boolean
}

const frames: StepFrame[] = [
  { x: 18, y: 20, caption: '1. Người dùng ra lệnh: “Đưa mình tới phòng C010”', searchText: '', highlightResult: false, routeReady: false },
  { x: 46, y: 24, caption: '2. Swarm Cursor tự động di chuyển & kích hoạt thanh tìm kiếm', searchText: 'C010', highlightResult: false, routeReady: false },
  { x: 48, y: 50, caption: '3. Tự chọn đúng phòng C010 · Tòa C · Tầng Trệt (CS1)', searchText: 'C010', highlightResult: true, routeReady: false },
  { x: 76, y: 78, caption: '4. Vẽ lộ trình A* & mở thẳng Bản đồ 2D từ Cổng 3', searchText: 'C010', highlightResult: true, routeReady: true },
]

const idx = ref(0)
let timer: number | null = null

const current = () => frames[idx.value]

onMounted(() => {
  timer = window.setInterval(() => {
    idx.value = (idx.value + 1) % frames.length
  }, 2100)
})

onUnmounted(() => {
  if (timer) window.clearInterval(timer)
})
</script>

<template>
  <div class="grid grid-cols-12 gap-5 items-center">
    <!-- Left: Interactive Animated Mini UI Stage -->
    <div class="col-span-7">
      <div class="relative rounded-2xl bg-[#0F172A] border border-white/15 p-4 h-[290px] overflow-hidden shadow-2xl">
        <!-- Mini App Search Bar -->
        <div class="flex items-center gap-2 bg-white/10 border border-white/15 rounded-xl px-3 py-2 text-xs text-white">
          <span class="text-sky-300 font-bold">🔍</span>
          <span class="font-mono">{{ current().searchText || 'Tìm phòng (C010, WC, B002...)' }}</span>
          <span v-if="current().searchText" class="ml-auto px-2 py-0.5 rounded bg-sky-500/25 text-sky-200 text-[10px] font-bold">
            AI đang thao tác
          </span>
        </div>

        <!-- Dropdown Result -->
        <div
          class="mt-2.5 rounded-xl p-2.5 border transition-all duration-300"
          :class="
            current().highlightResult
              ? 'bg-sky-500/20 border-sky-400 scale-[1.01]'
              : 'bg-white/5 border-white/10 opacity-75'
          "
        >
          <div class="flex items-center justify-between text-xs">
            <span class="font-extrabold text-white">C010 · Phòng học Tòa C</span>
            <span class="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">Tầng Trệt</span>
          </div>
          <div class="text-[10.5px] text-slate-300 mt-0.5">Đồng bộ Aiven PostgreSQL · Gợi ý Cổng 3</div>
        </div>

        <!-- Mini Route Preview Canvas -->
        <div class="mt-3 rounded-xl bg-slate-900/90 border border-white/10 p-3 flex items-center justify-between">
          <div>
            <div class="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Trạng thái điều hướng</div>
            <div class="text-xs font-bold mt-0.5" :class="current().routeReady ? 'text-emerald-300' : 'text-slate-300'">
              {{ current().routeReady ? '✓ Đã vẽ tuyến A* & Mở bản đồ 2D (5m)' : 'Đang phân tích ngữ cảnh không gian...' }}
            </div>
          </div>
          <div
            class="px-3 py-1.5 rounded-lg text-[11px] font-extrabold transition-all"
            :class="current().routeReady ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/30' : 'bg-white/10 text-slate-300'"
          >
            Mở 2D →
          </div>
        </div>

        <!-- Animated Swarm Cursor -->
        <div
          class="absolute pointer-events-none z-20 flex items-center gap-1.5"
          :style="{
            left: current().x + '%',
            top: current().y + '%',
            transition: 'all 0.75s cubic-bezier(0.22, 1, 0.36, 1)',
          }"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" class="drop-shadow-[0_4px_10px_rgba(56,189,248,0.85)]">
            <path d="M3 2l7.5 19 2.6-7.2L20.5 11 3 2z" fill="#38BDF8" stroke="#FFFFFF" stroke-width="1.6" />
          </svg>
          <span class="px-2 py-0.5 rounded-full bg-sky-400 text-slate-950 text-[10px] font-black shadow">
            UTH AI
          </span>
        </div>

        <!-- Live Caption Bar -->
        <div class="absolute bottom-3 inset-x-4 rounded-xl bg-black/55 border border-white/10 px-3 py-2 text-[11px] text-sky-200 font-semibold">
          {{ current().caption }}
        </div>
      </div>
    </div>

    <!-- Right: 6 AI Endpoints Summary -->
    <div class="col-span-5 space-y-2">
      <div
        v-for="(item, i) in [
          { title: 'AI Spatial Co-Pilot + Swarm UI', api: '/api/ai-copilot', desc: 'Hiểu tiếng Việt tự nhiên, tự điều khiển UI & bay camera 3D.' },
          { title: 'Quét ảnh Thời khóa biểu', api: '/api/ai-schedule-scan', desc: 'Vision OCR trích xuất lớp học → tạo nút dẫn đường 1 chạm.' },
          { title: 'Tôi đang ở đâu? (Where-Am-I)', api: '/api/ai-where-am-i', desc: 'Chụp ảnh góc hành lang để định vị lại 0m không cần GPS.' },
          { title: 'Blueprint · GPA · NOC Analyst', api: '3 AI mở rộng', desc: 'Số hóa bản vẽ mặt bằng, quét bảng điểm & phân tích vận hành.' },
        ]"
        :key="i"
        @click="idx = i"
        class="cinema-card px-3 py-2.5 cursor-pointer transition-all"
        :class="idx === i ? 'border-sky-400/70 bg-white/10' : 'hover:bg-white/7'"
      >
        <div class="flex items-center justify-between">
          <span class="text-xs font-extrabold text-white">{{ item.title }}</span>
          <span class="text-[10px] font-mono text-sky-300">{{ item.api }}</span>
        </div>
        <p class="text-[11px] text-slate-300 mt-1 leading-snug">{{ item.desc }}</p>
      </div>
    </div>
  </div>
</template>
