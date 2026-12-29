  <script setup lang="ts">
import { ref } from 'vue'

interface StageItem {
  id: string
  step: string
  title: string
  tech: string
  desc: string
  image: string
  metric: string
}

const stages: StageItem[] = [
  {
    id: 'outdoor',
    step: 'CHẶNG 01',
    title: 'Bản đồ 3D Ngoài trời',
    tech: 'Affine 2D (GCP) + A* 12 Cổng',
    desc: 'Ánh xạ GPS WGS84 lên hệ trục (x,z) Three.js bằng điểm khống chế GCP và tìm đường ngắn nhất tới đúng sảnh gần phòng đích.',
    image: '/images/campus-3d-route.png',
    metric: '12 cổng · 6 tòa CS1',
  },
  {
    id: 'gate',
    step: 'CHẶNG 02',
    title: 'Chọn cổng tòa nhà gần nhất',
    tech: 'Smart Gate Picker · Auto Floor',
    desc: 'Tự động gợi ý lối vào tối ưu (vd: Cổng 3 Tòa C cho C010, Cổng 1 Tòa A cho A001A) rồi mở thẳng tầng đích.',
    image: '/images/toa-a-2d.png',
    metric: 'Giảm 60% quãng đi bộ',
  },
  {
    id: 'indoor',
    step: 'CHẶNG 03',
    title: 'Mặt bằng 2D từng tầng & PDR',
    tech: 'Indoor2DChrome + PDR Re-Anchor 0m',
    desc: 'Vẽ đường hành lang chi tiết tới đúng cửa phòng, hút tim hành lang (Corridor Snap) và chốt sai số về 0.0m không cần Beacon.',
    image: '/images/toa-c-2d.png',
    metric: '0đ Beacon · 0px Overlap',
  },
]

const activeId = ref('outdoor')
const active = () => stages.find((s) => s.id === activeId.value) ?? stages[0]
</script>

<template>
  <div class="grid grid-cols-12 gap-4 items-stretch">
    <!-- Left 3 Interactive Stages -->
    <div class="col-span-5 flex flex-col justify-between gap-2.5">
      <button
        v-for="s in stages"
        :key="s.id"
        type="button"
        @click="activeId = s.id"
        class="hud-glass-pill rounded-2xl p-3.5 text-left transition-all cursor-pointer"
        :class="
          activeId === s.id
            ? '!border-[#00E5FF]/70 shadow-[0_0_24px_-6px_rgba(0,229,255,0.4)]'
            : 'opacity-80 hover:opacity-100'
        "
      >
        <span class="hud-plus top-1.5 right-2">+</span>
        <div class="flex items-center justify-between text-[10px] font-mono font-bold">
          <span class="text-[#00E5FF]">{{ s.step }}</span>
          <span class="text-slate-400">{{ s.metric }}</span>
        </div>
        <div class="text-sm font-extrabold text-white mt-0.5">{{ s.title }}</div>
        <div class="text-[10.5px] font-mono text-sky-300/90 mt-0.5">{{ s.tech }}</div>
        <div class="text-[11px] text-slate-300 mt-1 leading-snug">{{ s.desc }}</div>
      </button>
    </div>

    <!-- Right Visual Stage -->
    <div class="col-span-7 hud-glass-pill rounded-3xl p-3.5 flex flex-col justify-between relative">
      <span class="hud-plus top-2 left-2.5">+</span>
      <span class="hud-plus top-2 right-2.5">+</span>

      <div class="flex items-center justify-between px-1 pb-2">
        <div class="flex items-center gap-2 text-xs font-bold text-white">
          <span class="w-2 h-2 rounded-full bg-[#00E5FF] shadow-[0_0_8px_#00E5FF] animate-pulse" />
          <span>{{ active().step }} · {{ active().title }}</span>
        </div>
        <span class="text-[10px] font-mono text-cyan-200/80">{{ active().tech }}</span>
      </div>

      <Transition name="fade-slide" mode="out-in">
        <div :key="active().id" class="rounded-2xl overflow-hidden border border-[#00E5FF]/20 bg-[#050A12]">
          <img
            :src="active().image"
            :alt="active().title"
            class="w-full h-[278px] object-cover object-center"
          />
        </div>
      </Transition>
    </div>
  </div>
</template>
