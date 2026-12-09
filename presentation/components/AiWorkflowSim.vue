<script setup lang="ts">
import { ref } from 'vue'

interface Scenario {
  id: string
  prompt: string
  tag: string
  steps: { role: string; detail: string; ms: string }[]
  result: string
}

const scenarios: Scenario[] = [
  {
    id: 'route',
    prompt: '“Đưa mình từ cổng CS1 tới phòng C010 nhanh nhất”',
    tag: 'AI Spatial Co-Pilot + Swarm Cursors',
    steps: [
      { role: 'Intent Parser (Gemini / Groq)', detail: 'Nhận diện đích C010 · Tòa C · Tầng Trệt (CS1)', ms: '180ms' },
      { role: 'Swarm UI Action', detail: 'Con trỏ AI tự động mở thanh tìm kiếm → chọn C010 → bay camera 3D', ms: '320ms' },
      { role: 'Hybrid Routing Engine', detail: 'Tính tuyến A* ngoài trời → gợi ý Cổng 3 Tòa C → mở bản đồ 2D', ms: '45ms' },
    ],
    result: 'Hiển thị đường dẫn 3D + bản đồ 2D Tòa C (5m từ Cổng 3) kèm mô phỏng Bước thật PDR',
  },
  {
    id: 'schedule',
    prompt: 'Upload ảnh Thời khóa biểu sinh viên UTH',
    tag: 'Multi-Modal Vision (/api/ai-schedule-scan)',
    steps: [
      { role: 'Vision OCR + Structuring', detail: 'Trích xuất môn học, thứ, tiết, mã phòng (B.204, C110, E102)', ms: '1.1s' },
      { role: 'Catalog Matcher', detail: 'Ánh xạ 100% mã phòng vào dữ liệu 300 phòng CS1/CS3', ms: '22ms' },
      { role: 'Timeline Builder', detail: 'Tạo lịch trình ngày có nút “Dẫn đường tới lớp tiếp theo”', ms: '35ms' },
    ],
    result: 'Sinh viên chỉ cần chạm 1 nút trước giờ học để đi thẳng tới đúng cửa phòng',
  },
  {
    id: 'where',
    prompt: 'Chụp ảnh góc hành lang khi bị lạc đường',
    tag: 'AI Where-Am-I (/api/ai-where-am-i)',
    steps: [
      { role: 'Visual Landmark Analysis', detail: 'Nhận diện biển phòng, cầu thang, kiến trúc tòa nhà từ ảnh chụp', ms: '940ms' },
      { role: 'Zero-Drift Re-Anchor', detail: 'Chốt lại tọa độ người dùng về sai số 0m trên hành lang 2D', ms: '18ms' },
      { role: 'Live Recalculation', detail: 'Vẽ lại mũi tên chỉ đường mới + cảnh báo nếu đang đi ngược hướng', ms: '25ms' },
    ],
    result: 'Giải quyết bài toán định vị trong nhà không cần lắp phần cứng Bluetooth Beacon',
  },
]

const activeId = ref('route')
const current = () => scenarios.find((s) => s.id === activeId.value) ?? scenarios[0]
</script>

<template>
  <div class="space-y-3">
    <!-- Prompt Selector -->
    <div class="grid grid-cols-3 gap-2.5">
      <button
        v-for="item in scenarios"
        :key="item.id"
        type="button"
        @click="activeId = item.id"
        class="p-3 rounded-xl text-left transition-all cursor-pointer border"
        :class="
          activeId === item.id
            ? 'bg-sky-500/18 border-sky-400 shadow-lg shadow-sky-500/10'
            : 'bg-slate-900/60 border-slate-700/70 hover:border-slate-500'
        "
      >
        <div class="text-[10px] font-bold uppercase tracking-wider text-sky-400">
          {{ item.tag }}
        </div>
        <div class="text-xs font-semibold text-white mt-1 leading-snug">
          {{ item.prompt }}
        </div>
      </button>
    </div>

    <!-- Execution Pipeline -->
    <div class="glass-card p-4 space-y-3">
      <div class="grid grid-cols-3 gap-3">
        <div
          v-for="(step, idx) in current().steps"
          :key="idx"
          class="rounded-xl bg-slate-950/70 border border-slate-700/70 p-3 relative"
        >
          <div class="flex items-center justify-between mb-1.5">
            <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300">
              Bước {{ idx + 1 }}
            </span>
            <span class="text-[10px] font-mono text-emerald-400">{{ step.ms }}</span>
          </div>
          <div class="text-xs font-bold text-white">{{ step.role }}</div>
          <p class="text-[11px] text-slate-300 mt-1 leading-relaxed">{{ step.detail }}</p>
        </div>
      </div>

      <div class="rounded-xl bg-emerald-500/12 border border-emerald-400/30 px-3.5 py-2.5 flex items-center gap-2.5">
        <span class="pulse-dot shrink-0" />
        <span class="text-xs font-semibold text-emerald-200">
          Kết quả trực quan: <strong class="text-white">{{ current().result }}</strong>
        </span>
      </div>
    </div>
  </div>
</template>
