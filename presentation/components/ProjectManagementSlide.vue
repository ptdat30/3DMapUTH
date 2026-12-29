<script setup lang="ts">
import { ref } from 'vue'

interface SprintItem {
  id: string
  weeks: string
  title: string
  deliverables: string
  badge: string
}

const sprints: SprintItem[] = [
  {
    id: 's1',
    weeks: 'Tuần 1–2',
    title: 'Khảo sát thực địa, ERD & Nén 3D',
    deliverables: 'Đo tọa độ GCP CS1/CS3, thiết kế 7 bảng Prisma O(Q+R) & nén 6 tòa 449MB → 4MB.',
    badge: 'Foundation',
  },
  {
    id: 's2',
    weeks: 'Tuần 3–4',
    title: 'Đồ thị A* 12 cổng & 2D Warm Minimalist',
    deliverables: 'Xây dựng outdoorNavGraph.ts, chuẩn hóa 2D 6 tòa CS1 & khung Indoor2DChrome.',
    badge: 'Core Routing',
  },
  {
    id: 's3',
    weeks: 'Tuần 5–6',
    title: 'Kalman/PDR, Hybrid AI & Digital Twin NOC',
    deliverables: 'Tích hợp PDR 0.68m + Re-Anchor 0m, AI Swarm Cursors 3 lớp & cổng quản trị /admin.',
    badge: 'AI & LiveNav',
  },
  {
    id: 's4',
    weeks: 'Tuần 7',
    title: 'Field QA 8/12, Virtual QA & Bàn giao',
    deliverables: 'Sửa 4 lỗi thực địa CS1, gộp 3 khối Tòa B, 31/31 Vitest PASS & triển khai production.',
    badge: 'QA & Release',
  },
]

const members = [
  { name: 'Huỳnh Phong Đạt', role: 'Tech Lead · 3D–2D · A* · AI & Cloud', color: '#0284C7' },
  { name: 'Nguyễn Hữu Hoàng', role: '2D Warm Minimalist (A, B) · Sync DB', color: '#0D9488' },
  { name: 'Minh Huy', role: 'Indoor2DChrome · Routing · Tòa C, D', color: '#0F4C5C' },
  { name: 'Minh Quân', role: 'Vitest / Playwright E2E · Tòa E, F', color: '#059669' },
  { name: 'Nguyễn Ngọc Tài', role: 'Nghiệp vụ · Tài liệu · Slidev 3D', color: '#7C3AED' },
  { name: 'Nhật Nam', role: 'AI Swarm Cursors · Cảm biến · pfSense', color: '#D97706' },
  { name: 'Lê Hiếu', role: 'Virtual QA Office · Fix UI Frontend', color: '#E11D48' },
]

const activeSprintId = ref('s4')
const activeSprint = () => sprints.find((s) => s.id === activeSprintId.value) ?? sprints[3]
</script>

<template>
  <div class="grid grid-cols-12 gap-3.5 items-stretch">
    <!-- Left Column: Actors/Use-Case + NFR -->
    <div class="col-span-5 flex flex-col justify-between gap-2">
      <!-- 3 Actors -->
      <div class="paper-card px-3 py-2.5 space-y-1.5">
        <div class="flex items-center justify-between gap-2">
          <div class="text-[9.5px] font-extrabold uppercase tracking-wider text-[#0F4C5C]">
            Yêu cầu · 3 Tác nhân (Use-Case)
          </div>
          <span class="text-[9px] font-mono px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 whitespace-nowrap">
            FR-01 → FR-12
          </span>
        </div>

        <div class="space-y-1 text-[10.5px]">
          <div class="rounded-xl bg-slate-50 border border-slate-200/80 px-2.5 py-1.5 flex items-start gap-2">
            <span class="w-4.5 h-4.5 rounded-md bg-sky-600 text-white text-[9.5px] font-black flex items-center justify-center shrink-0 mt-0.5">01</span>
            <div>
              <div class="font-extrabold text-slate-900 leading-tight">Tân sinh viên &amp; Khách công tác</div>
              <div class="text-[9.5px] text-slate-600 leading-snug">Quét QR trạm, tìm phòng/WC không dấu, dẫn đường 3D→2D &amp; AR.</div>
            </div>
          </div>
          <div class="rounded-xl bg-slate-50 border border-slate-200/80 px-2.5 py-1.5 flex items-start gap-2">
            <span class="w-4.5 h-4.5 rounded-md bg-teal-600 text-white text-[9.5px] font-black flex items-center justify-center shrink-0 mt-0.5">02</span>
            <div>
              <div class="font-extrabold text-slate-900 leading-tight">Sinh viên nội bộ UTH</div>
              <div class="text-[9.5px] text-slate-600 leading-snug">AI Co-Pilot Swarm, OCR TKB/GPA, Live PDR 0m &amp; phản hồi.</div>
            </div>
          </div>
          <div class="rounded-xl bg-slate-50 border border-slate-200/80 px-2.5 py-1.5 flex items-start gap-2">
            <span class="w-4.5 h-4.5 rounded-md bg-slate-800 text-white text-[9.5px] font-black flex items-center justify-center shrink-0 mt-0.5">03</span>
            <div>
              <div class="font-extrabold text-slate-900 leading-tight">Cán bộ Trung tâm TT-TV (NOC)</div>
              <div class="text-[9.5px] text-slate-600 leading-snug">Quản trị 300 phòng, cảnh báo 3D, xuất QR &amp; AI Analyst.</div>
            </div>
          </div>
        </div>
      </div>

      <!-- 4 NFR Targets -->
      <div class="paper-card px-3 py-2.5">
        <div class="text-[9.5px] font-extrabold uppercase tracking-wider text-[#0284C7] mb-1.5">
          Yêu cầu Phi chức năng cam kết (NFR)
        </div>
        <div class="grid grid-cols-2 gap-1.5">
          <div class="rounded-xl bg-gradient-to-br from-sky-50 to-white border border-sky-200/80 px-2.5 py-1">
            <div class="text-sm font-black text-slate-900 leading-tight">&lt; 2.0s</div>
            <div class="text-[9px] font-semibold text-slate-600">First Load 4G · 26 Lazy</div>
          </div>
          <div class="rounded-xl bg-gradient-to-br from-emerald-50 to-white border border-emerald-200/80 px-2.5 py-1">
            <div class="text-sm font-black text-emerald-700 leading-tight">60 fps</div>
            <div class="text-[9px] font-semibold text-slate-600">WebGL · 4.0MB / 6 tòa</div>
          </div>
          <div class="rounded-xl bg-gradient-to-br from-amber-50 to-white border border-amber-200/80 px-2.5 py-1">
            <div class="text-sm font-black text-amber-700 leading-tight">0 ms</div>
            <div class="text-[9px] font-semibold text-slate-600">Auto-Fallback mất DB</div>
          </div>
          <div class="rounded-xl bg-gradient-to-br from-teal-50 to-white border border-teal-200/80 px-2.5 py-1">
            <div class="text-sm font-black text-[#0F4C5C] leading-tight">0 px</div>
            <div class="text-[9px] font-semibold text-slate-600">UI Overlap @ 375×812</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Right Column: Agile 7-Week Sprints + 7 Team Members -->
    <div class="col-span-7 flex flex-col justify-between gap-2">
      <!-- Agile Sprints Interactive Strip -->
      <div class="paper-card px-3 py-2.5 space-y-1.5">
        <div class="flex items-center justify-between">
          <div class="text-[9.5px] font-extrabold uppercase tracking-wider text-[#0F4C5C]">
            Tiến độ Agile Scrum (7 Tuần · 4 Sprint)
          </div>
          <span class="text-[9px] font-semibold text-slate-500">Bấm từng Sprint để xem bàn giao</span>
        </div>

        <div class="grid grid-cols-4 gap-1.5">
          <button
            v-for="sp in sprints"
            :key="sp.id"
            type="button"
            @click="activeSprintId = sp.id"
            class="px-2 py-1 rounded-xl text-left transition-all cursor-pointer border"
            :class="
              activeSprintId === sp.id
                ? 'bg-gradient-to-r from-[#0F4C5C] to-[#0284C7] text-white border-transparent shadow-sm'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            "
          >
            <div class="text-[9px] font-mono font-bold opacity-80">{{ sp.weeks }}</div>
            <div class="text-[10px] font-extrabold truncate">{{ sp.badge }}</div>
          </button>
        </div>

        <div class="rounded-xl bg-slate-900 text-white px-3 py-1.5 flex items-center justify-between gap-3">
          <div>
            <div class="text-[10.5px] font-extrabold text-sky-300">{{ activeSprint().weeks }} · {{ activeSprint().title }}</div>
            <div class="text-[10px] text-slate-200 mt-0.5 leading-snug">{{ activeSprint().deliverables }}</div>
          </div>
          <span class="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[9px] font-bold shrink-0">
            ✓ Done
          </span>
        </div>
      </div>

      <!-- 7 Members Matrix -->
      <div class="paper-card px-3 py-2.5">
        <div class="flex items-center justify-between mb-1.5">
          <div class="text-[9.5px] font-extrabold uppercase tracking-wider text-[#0F4C5C]">
            Phân công 7 Thành viên · GVHD: ThS. Đặng Nhân Cách
          </div>
          <span class="text-[9px] font-bold text-slate-500">Trung tâm TT-TV · UTH</span>
        </div>

        <div class="grid grid-cols-2 gap-1">
          <div
            v-for="(m, i) in members"
            :key="m.name"
            class="rounded-lg bg-slate-50/90 border border-slate-200/80 px-2 py-1 flex items-center gap-2"
            :class="i === 6 ? 'col-span-2' : ''"
          >
            <span
              class="w-1.5 h-5 rounded-full shrink-0"
              :style="{ backgroundColor: m.color }"
            />
            <div class="min-w-0">
              <div class="text-[10.5px] font-extrabold text-slate-900 leading-tight truncate">{{ m.name }}</div>
              <div class="text-[9px] text-slate-600 leading-tight truncate">{{ m.role }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
