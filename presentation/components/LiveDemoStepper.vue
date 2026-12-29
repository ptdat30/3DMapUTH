<script setup lang="ts">
import { ref } from 'vue'

interface DemoStep {
  num: string
  label: string
  title: string
  desc: string
  image: string
  mobileImage?: string
  urlPath: string
  badge: string
}

const steps: DemoStep[] = [
  {
    num: '01',
    label: 'Khám phá 3D',
    title: 'Sa bàn 3D WebGL toàn cảnh CS1 & CS3',
    desc: 'Xoay 360°, chọn trực tiếp 11 tòa nhà với 23 mô hình .glb tối ưu, giữ 60fps ngay trên trình duyệt di động.',
    image: '/images/campus-3d-route.png',
    urlPath: '3-d-map-uth.vercel.app/?campus=cs1',
    badge: 'WebGL 3D · 60fps',
  },
  {
    num: '02',
    label: 'Tìm phòng bằng AI',
    title: 'Trợ lý AI không gian + Swarm Cursor tự thao tác',
    desc: 'Nhập câu hỏi tự nhiên ("tìm phòng C010" hoặc "WC gần nhất") — AI định vị tức thời <15ms và tự điều khiển giao diện.',
    image: '/images/toa-c-2d.png',
    urlPath: '3-d-map-uth.vercel.app/?ai=C010',
    badge: 'Hybrid AI · <15ms',
  },
  {
    num: '03',
    label: 'Dẫn đường tới cổng',
    title: 'Thuật toán A* 12 cổng chọn lối vào ngắn nhất',
    desc: 'Vẽ tuyến đường 3D ngoài trời từ vị trí QR/GPS tới đúng cổng gần cánh phòng đích nhất (vd: Cổng 3 Tòa C).',
    image: '/images/campus-3d-route.png',
    urlPath: '3-d-map-uth.vercel.app/?route=C010&gate=3',
    badge: 'A* 12 Gates · AR',
  },
  {
    num: '04',
    label: 'Xem mặt bằng 2D',
    title: 'Chuyển mượt vào 2D từng tầng (Desktop + Mobile 375px)',
    desc: 'Hiển thị đường đi chi tiết từng tầng tới đúng cửa phòng, hỗ trợ đếm bước PDR và chốt sai số 0.0m.',
    image: '/images/toa-b-2d.png',
    mobileImage: '/images/toa-b-mobile.png',
    urlPath: '3-d-map-uth.vercel.app/?building=B&floor=0',
    badge: 'Indoor 2D · 0px Overlap',
  },
]

const activeIdx = ref(0)
const current = () => steps[activeIdx.value]
</script>

<template>
  <div class="space-y-3">
    <!-- 4-Step Interactive Demo Stepper -->
    <div class="grid grid-cols-4 gap-2.5">
      <button
        v-for="(step, idx) in steps"
        :key="step.num"
        type="button"
        @click="activeIdx = idx"
        class="rounded-2xl px-3.5 py-2.5 text-left transition-all cursor-pointer border backdrop-blur-md flex items-center gap-2.5"
        :class="
          activeIdx === idx
            ? 'bg-[#00E5FF]/16 border-[#00E5FF]/70 shadow-[0_0_20px_rgba(0,229,255,0.24)]'
            : 'bg-[#081322]/70 border-white/10 hover:border-[#00E5FF]/35'
        "
      >
        <span
          class="w-6 h-6 rounded-full text-[10.5px] font-mono font-black flex items-center justify-center shrink-0"
          :class="activeIdx === idx ? 'bg-[#00E5FF] text-[#05101A]' : 'bg-white/10 text-slate-300'"
        >
          {{ step.num }}
        </span>
        <span
          class="text-xs font-extrabold truncate"
          :class="activeIdx === idx ? 'text-white' : 'text-slate-300'"
        >
          {{ step.label }}
        </span>
      </button>
    </div>

    <!-- Large Live Demo Frame -->
    <Transition name="fade-slide" mode="out-in">
      <div :key="current().num" class="hud-glass-pill rounded-3xl overflow-hidden relative">
        <span class="hud-plus top-2 left-2.5">+</span>
        <span class="hud-plus top-2 right-2.5">+</span>

        <!-- Browser Top Bar -->
        <div class="px-5 py-2 bg-[#060E18]/90 border-b border-[#00E5FF]/18 flex items-center justify-between gap-3">
          <div class="flex items-center gap-1.5">
            <span class="w-2.5 h-2.5 rounded-full bg-slate-600" />
            <span class="w-2.5 h-2.5 rounded-full bg-slate-600" />
            <span class="w-2.5 h-2.5 rounded-full bg-[#00E5FF]" />
          </div>
          <div class="px-4 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10.5px] font-mono text-cyan-200/90">
            https://{{ current().urlPath }}
          </div>
          <span class="px-2.5 py-0.5 rounded-full bg-[#00E5FF]/15 border border-[#00E5FF]/40 text-[10px] font-bold text-[#00E5FF]">
            {{ current().badge }}
          </span>
        </div>

        <!-- Preview Stage Body -->
        <div class="grid grid-cols-12 gap-4 p-4 items-center">
          <div :class="current().mobileImage ? 'col-span-6' : 'col-span-8'">
            <div class="rounded-2xl overflow-hidden border border-white/12 bg-[#050A12]">
              <img
                :src="current().image"
                :alt="current().title"
                class="w-full h-[252px] object-cover object-center"
              />
            </div>
          </div>

          <div v-if="current().mobileImage" class="col-span-2 flex justify-center">
            <div class="phone-bezel w-[122px]">
              <img
                :src="current().mobileImage"
                alt="Mobile 375px"
                class="w-full h-[242px] object-cover rounded-[20px]"
              />
            </div>
          </div>

          <div class="col-span-4 space-y-3">
            <div class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#00E5FF]/12 border border-[#00E5FF]/30 text-[10px] font-mono font-bold text-[#00E5FF]">
              STEP {{ current().num }} / 04
            </div>
            <h3 class="text-base font-extrabold text-white leading-snug">
              {{ current().title }}
            </h3>
            <div class="text-xs text-slate-300 leading-relaxed">
              {{ current().desc }}
            </div>
            <a
              href="https://3-d-map-uth.vercel.app"
              target="_blank"
              rel="noreferrer"
              class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#00E5FF]/16 !border !border-solid !border-[#00E5FF]/65 text-xs font-bold text-white hover:bg-[#00E5FF]/28 transition-all shadow-[0_0_18px_rgba(0,229,255,0.22)]"
            >
              <span>Mở Live Web App</span>
              <span>↗</span>
            </a>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>
