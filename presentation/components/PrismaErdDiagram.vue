<script setup lang="ts">
import { ref } from 'vue'

interface EntityBox {
  id: string
  name: string
  tag: string
  x: number
  y: number
  w: number
  h: number
  fields: string[]
  detail: string
  accent: string
}

const entities: EntityBox[] = [
  {
    id: 'campus',
    name: 'Campus',
    tag: 'ROOT',
    x: 16,
    y: 26,
    w: 175,
    h: 96,
    fields: ['PK id: String (cuid)', 'UQ code: "cs1" | "cs3"', 'name · overviewModelUrl'],
    detail: 'Quản lý đa cơ sở độc lập (CS1 Võ Oanh, CS3 Tô Ký), mỗi cơ sở có mô hình tổng thể .glb riêng.',
    accent: '#38BDF8',
  },
  {
    id: 'building',
    name: 'Building',
    tag: '1 : N',
    x: 245,
    y: 26,
    w: 195,
    h: 106,
    fields: ['PK id · FK campusId', 'UQ [campusId, code]', 'hubCoordinates: Json [x,y,z]', 'routesToHub / FromHub'],
    detail: 'Lưu hubCoordinates (sảnh trung tâm) đóng vai trò nút khớp nối giữa Chặng 1 Ngoài trời và Chặng 2 Trong nhà.',
    accent: '#38BDF8',
  },
  {
    id: 'floor',
    name: 'Floor',
    tag: '1 : N',
    x: 494,
    y: 26,
    w: 185,
    h: 96,
    fields: ['PK id · FK buildingId', 'UQ [buildingId, level]', 'level: Int · modelUrl'],
    detail: 'Tách từng tầng (Trệt=0, T1..T6), cho phép bật sáng mặt cắt riêng từng tầng và gom nhóm phòng.',
    accent: '#34D399',
  },
  {
    id: 'room',
    name: 'Room (300)',
    tag: 'LEAF',
    x: 730,
    y: 26,
    w: 194,
    h: 108,
    fields: ['PK id · FK floorId', 'code · name · roomType', 'searchKeywords: String', 'doorCoordinates: Json'],
    detail: '300 bản ghi thực tế (192 CS1 + 108 CS3), hỗ trợ tìm kiếm không dấu và trỏ thẳng tọa độ cửa phòng.',
    accent: '#34D399',
  },
  {
    id: 'qr',
    name: 'QrNode',
    tag: 'ANCHOR',
    x: 16,
    y: 184,
    w: 210,
    h: 108,
    fields: ['PK id · UQ code', 'FK campusId · buildingId?', 'coordinates: Json [x,y,z]', 'initialCameraPos / Target'],
    detail: 'Điểm neo định vị vật lý: lưu sẵn vị trí camera và góc nhìn khớp đúng hướng mắt sinh viên khi quét QR.',
    accent: '#FBBF24',
  },
  {
    id: 'segment',
    name: 'RouteSegment',
    tag: '2-STAGE',
    x: 294,
    y: 184,
    w: 255,
    h: 108,
    fields: ['PK id · type: SegmentType', 'OUTDOOR_QR_TO_HUB | INDOOR', 'FK fromQrId · toBuildingId', 'FK fromBuildingId · toRoomId'],
    detail: 'Kỹ thuật ghép 2 chặng (QR→Hub + Hub→Room) giảm tổ hợp lưu trữ tuyến từ O(Q×R) xuống O(Q+R).',
    accent: '#A78BFA',
  },
  {
    id: 'step',
    name: 'RouteStep',
    tag: 'CASCADE',
    x: 616,
    y: 184,
    w: 308,
    h: 108,
    fields: ['PK id · FK segmentId (Cascade)', 'stepOrder · directionType · viewMode', 'pathPoints: Json [[x,y,z]...]', 'cameraPos · cameraTarget · photoUrl'],
    detail: 'Mỗi bước chỉ đường kèm mảng tọa độ pathPoints vẽ đường 3D và góc bay camera tự động mượt mà.',
    accent: '#A78BFA',
  },
]

const selectedId = ref('segment')
const current = () => entities.find((e) => e.id === selectedId.value) ?? entities[0]
</script>

<template>
  <div class="space-y-3">
    <div class="rounded-2xl bg-[#0B101B] border border-white/12 p-3.5 shadow-2xl">
      <svg viewBox="0 0 940 308" class="w-full h-[272px] select-none">
        <defs>
          <marker id="erd-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" />
          </marker>
        </defs>

        <!-- Hierarchy Edges -->
        <path d="M 191 74 L 243 74" stroke="#38BDF8" stroke-width="1.8" marker-end="url(#erd-arrow)" />
        <path d="M 440 74 L 492 74" stroke="#34D399" stroke-width="1.8" marker-end="url(#erd-arrow)" />
        <path d="M 679 74 L 728 74" stroke="#34D399" stroke-width="1.8" marker-end="url(#erd-arrow)" />

        <!-- Cross Relations -->
        <path d="M 104 122 L 104 182" stroke="#FBBF24" stroke-width="1.6" stroke-dasharray="4 3" marker-end="url(#erd-arrow)" />
        <path d="M 226 238 L 292 238" stroke="#A78BFA" stroke-width="2" class="animate-dash-flow" marker-end="url(#erd-arrow)" />
        <path d="M 549 238 L 614 238" stroke="#A78BFA" stroke-width="2" class="animate-dash-flow" marker-end="url(#erd-arrow)" />
        <path d="M 342 132 L 385 182" stroke="#64748B" stroke-width="1.5" stroke-dasharray="4 3" marker-end="url(#erd-arrow)" />
        <path d="M 810 134 C 810 162, 495 152, 470 182" fill="none" stroke="#64748B" stroke-width="1.5" stroke-dasharray="4 3" marker-end="url(#erd-arrow)" />

        <!-- Entity Cards -->
        <g
          v-for="e in entities"
          :key="e.id"
          class="cursor-pointer"
          @click="selectedId = e.id"
        >
          <rect
            :x="e.x"
            :y="e.y"
            :width="e.w"
            :height="e.h"
            rx="12"
            :fill="selectedId === e.id ? '#151E32' : '#0F1626'"
            :stroke="selectedId === e.id ? e.accent : 'rgba(255,255,255,0.14)'"
            :stroke-width="selectedId === e.id ? 2.2 : 1.2"
          />
          <rect :x="e.x" :y="e.y" :width="e.w" height="28" rx="12" :fill="e.accent" fill-opacity="0.16" />
          <text :x="e.x + 12" :y="e.y + 18" style="font-size: 12px; font-weight: 800" fill="#FFFFFF">
            {{ e.name }}
          </text>
          <text :x="e.x + e.w - 10" :y="e.y + 18" text-anchor="end" style="font-size: 9px; font-weight: 800; font-family: monospace" :fill="e.accent">
            {{ e.tag }}
          </text>
          <text
            v-for="(f, idx) in e.fields"
            :key="idx"
            :x="e.x + 12"
            :y="e.y + 46 + idx * 16"
            style="font-size: 9.5px; font-family: monospace"
            :fill="idx === 0 ? '#E2E8F0' : '#94A3B8'"
          >
            {{ f }}
          </text>
        </g>
      </svg>
    </div>

    <!-- Active Entity Technical Callout -->
    <div class="cinema-card px-4 py-2.5 flex items-center justify-between gap-4 border-l-2 border-l-sky-400">
      <div class="text-xs text-slate-200">
        <span class="font-mono font-extrabold text-sky-300 mr-2">{{ current().name }}:</span>
        <span>{{ current().detail }}</span>
      </div>
      <span class="text-[10.5px] font-mono text-slate-400 shrink-0">Prisma ORM · PostgreSQL</span>
    </div>
  </div>
</template>
