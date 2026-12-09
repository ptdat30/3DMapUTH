<script setup lang="ts">
import { ref } from 'vue'

interface DemoTab {
  id: string
  label: string
  badge: string
  title: string
  subtitle: string
  image: string
  mobileImage?: string
  highlights: string[]
}

const tabs: DemoTab[] = [
  {
    id: 'toa-a',
    label: 'Tòa A · Warm Minimalist',
    badge: '4 Cổng vào',
    title: 'Tòa A — Chuẩn Kiến trúc Tối giản Tông ấm',
    subtitle: 'Nâng cấp đồng bộ 100% bảng màu Warm Minimalist, dẫn đường 2D & chọn Cổng 1–4',
    image: '/images/toa-a-2d.png',
    highlights: [
      'Nền giấy bản vẽ #FAF7F2 & tường CAD #4A4540 dễ đọc ngoài nắng',
      'Bổ sung đầy đủ WC Nam/Nữ Tầng Trệt & Tầng 1 vào tìm kiếm + DB',
      'Tuyến đường hành lang 2D kèm chấm xanh định hướng thực tế',
    ],
  },
  {
    id: 'toa-c',
    label: 'Tòa C · Dẫn đường chữ L',
    badge: 'C010 / C110 / C210',
    title: 'Tòa C — Đồng bộ C010–C210 & Chọn 3 cổng',
    subtitle: 'Bổ sung đủ phòng thiếu trên thanh tìm kiếm & đồng bộ trực tiếp lên Aiven PostgreSQL',
    image: '/images/toa-c-2d.png',
    highlights: [
      'Đầy đủ C010, C110, C210 & cụm WC1 / WC2 mọi tầng',
      'Tự động gợi ý Cổng 3 gần nhất, tính mét & thời gian đi bộ',
      'Chuyển mượt giữa Bản đồ Vector, Đi thử 2D, Bước thật & Ảnh gốc',
    ],
  },
  {
    id: 'toa-b',
    label: 'Tòa B · Zero-Collision HUD',
    badge: 'Desktop + Mobile 375px',
    title: 'Tòa B — Tối ưu chống chồng lấn mọi màn hình',
    subtitle: 'HUD dùng chung Indoor2DChrome (Top ~90px · Right 38px · Bottom ~96px)',
    image: '/images/toa-b-2d.png',
    mobileImage: '/images/toa-b-mobile.png',
    highlights: [
      'Hiển thị trọn vẹn bản đồ ngay cả trên màn hình nhỏ 375×812px',
      'Chuyển linh hoạt giữa Toàn cảnh 3 khối chữ L & Zoom từng cánh',
      'Kiểm chứng bằng Playwright: bounding-box overlap = false',
    ],
  },
]

const activeId = ref('toa-a')
const activeTab = () => tabs.find((t) => t.id === activeId.value) ?? tabs[0]
</script>

<template>
  <div class="space-y-3">
    <!-- Clean Editorial Segmented Tabs -->
    <div class="inline-flex items-center gap-1.5 p-1 rounded-full bg-[#ECE7DF] border border-[#DDD6CA]">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        type="button"
        @click="activeId = tab.id"
        class="px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-2"
        :class="
          activeId === tab.id
            ? 'bg-[#111318] text-white shadow-sm'
            : 'text-[#57534E] hover:text-[#111318]'
        "
      >
        <span>{{ tab.label }}</span>
        <span
          class="px-1.5 py-0.5 rounded-full text-[10px]"
          :class="activeId === tab.id ? 'bg-white/15 text-white' : 'bg-black/6 text-[#57534E]'"
        >
          {{ tab.badge }}
        </span>
      </button>
    </div>

    <Transition name="fade-slide" mode="out-in">
      <div :key="activeTab().id" class="grid grid-cols-12 gap-4 items-center">
        <div :class="activeTab().mobileImage ? 'col-span-6' : 'col-span-8'">
          <div class="editorial-frame">
            <img
              :src="activeTab().image"
              :alt="activeTab().title"
              class="w-full h-[300px] object-cover object-center bg-[#FAF7F2]"
            />
          </div>
        </div>

        <div v-if="activeTab().mobileImage" class="col-span-2 flex justify-center">
          <div class="phone-bezel w-[132px]">
            <img
              :src="activeTab().mobileImage"
              alt="Mobile 375x812"
              class="w-full h-[288px] object-cover rounded-[22px]"
            />
          </div>
        </div>

        <div class="col-span-4 paper-card p-5 space-y-3 h-full flex flex-col justify-between">
          <div>
            <div class="text-[10px] font-extrabold uppercase tracking-widest text-[#0F4C5C] mb-1">
              Ảnh chụp thực tế từ sản phẩm
            </div>
            <h3 class="text-base font-extrabold text-[#111318] leading-snug">
              {{ activeTab().title }}
            </h3>
            <p class="text-xs text-[#57534E] mt-1.5 leading-relaxed">
              {{ activeTab().subtitle }}
            </p>
          </div>

          <ul class="space-y-2 text-xs text-[#292524]">
            <li
              v-for="(item, idx) in activeTab().highlights"
              :key="idx"
              class="flex items-start gap-2"
            >
              <span class="w-4 h-4 rounded-full bg-[#0F4C5C] text-white flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                ✓
              </span>
              <span class="leading-snug">{{ item }}</span>
            </li>
          </ul>
        </div>
      </div>
    </Transition>
  </div>
</template>
