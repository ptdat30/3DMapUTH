<script setup lang="ts">
import { ref } from 'vue'

interface SecurityLayer {
  id: string
  tag: string
  title: string
  detail: string
  accent: string
}

const layers: SecurityLayer[] = [
  {
    id: 'auth',
    tag: '01 · HTTP-ONLY AUTH',
    title: 'Bảo vệ 8 API /admin/*',
    detail: 'Session ký mã hóa đặt trong HTTP-Only Cookie + SameSite, chống đánh cắp token qua XSS trên cổng NOC.',
    accent: '#0284C7',
  },
  {
    id: 'zod',
    tag: '02 · ZOD GUARD',
    title: 'Kiểm soát Schema đầu vào',
    detail: 'Mọi payload từ AI Co-Pilot, Telemetry, OCR & Admin đều xác thực nghiêm ngặt bằng Zod trước khi chạm Prisma.',
    accent: '#0D9488',
  },
  {
    id: 'secrets',
    tag: '03 · SECRET & POOL',
    title: 'Cách ly Env & 6-Key Pool',
    detail: 'Khóa Aiven TLS, Groq và 6 API key Gemini chỉ tồn tại ở Server Route Handler, tự xoay vòng khi gặp 429.',
    accent: '#D97706',
  },
  {
    id: 'qa',
    tag: '04 · CI & QA GUARD',
    title: 'Read-Only QA & Circuit Breaker',
    detail: 'GitHub đẩy mã qua cổng kiểm thử Vitest (31/31) & Playwright 375px; Virtual QA bị khóa cứng không sửa src/.',
    accent: '#7C3AED',
  },
]

const selectedId = ref('auth')
</script>

<template>
  <div class="space-y-2">
    <!-- Animated Production Deployment & CI/CD SVG -->
    <div class="paper-card p-3">
      <svg viewBox="0 0 940 218" class="w-full h-[186px] select-none">
        <defs>
          <filter id="dep-shadow" x="-10%" y="-10%" width="120%" height="125%">
            <feDropShadow dx="0" dy="4" stdDeviation="5" flood-color="#0F172A" flood-opacity="0.06" />
          </filter>
          <linearGradient id="vercel-dark" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#0F172A" />
            <stop offset="100%" stop-color="#1E293B" />
          </linearGradient>
          <marker id="dep-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#0284C7" />
          </marker>
        </defs>

        <!-- Stage 1: GitHub Source -->
        <g filter="url(#dep-shadow)">
          <rect x="12" y="34" width="166" height="150" rx="14" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.3" />
          <rect x="24" y="48" width="84" height="19" rx="9.5" fill="#F1F5F9" />
          <text x="66" y="61" text-anchor="middle" style="font-size: 9px; font-weight: 800" fill="#334155">01 · SOURCE</text>
          <text x="26" y="88" style="font-size: 13px; font-weight: 800" fill="#0F172A">GitHub (main)</text>
          <text x="26" y="109" style="font-size: 10px; font-family: monospace" fill="#475569">ptdat30/3DMapUTH</text>
          <text x="26" y="129" style="font-size: 9.8px" fill="#64748B">• 165 TS Strict files</text>
          <text x="26" y="147" style="font-size: 9.8px" fill="#64748B">• PR Review &amp; Diff</text>
          <text x="26" y="165" style="font-size: 9.8px" fill="#64748B">• glTF-Transform CLI</text>
        </g>

        <!-- Arrow 1 -> 2 -->
        <path d="M 178 109 L 218 109" stroke="#0284C7" stroke-width="2" class="animate-dash-flow" marker-end="url(#dep-arrow)" />
        <circle r="3.8" fill="#0EA5E9">
          <animateMotion dur="1.3s" repeatCount="indefinite" path="M 178 109 L 218 109" />
        </circle>

        <!-- Stage 2: CI / QA Quality Gate -->
        <g filter="url(#dep-shadow)">
          <rect
            x="224"
            y="34"
            width="184"
            height="150"
            rx="14"
            :fill="selectedId === 'qa' ? '#F5F3FF' : '#FFFFFF'"
            :stroke="selectedId === 'qa' ? '#7C3AED' : '#CBD5E1'"
            :stroke-width="selectedId === 'qa' ? 2.2 : 1.3"
          />
          <rect x="236" y="48" width="98" height="19" rx="9.5" fill="#EDE9FE" />
          <text x="285" y="61" text-anchor="middle" style="font-size: 9px; font-weight: 800" fill="#6D28D9">02 · QUALITY GATE</text>
          <text x="238" y="88" style="font-size: 13px; font-weight: 800" fill="#0F172A">CI &amp; Virtual QA</text>
          <text x="238" y="110" style="font-size: 10px; font-weight: 700" fill="#059669">✓ Vitest: 31/31 PASS</text>
          <text x="238" y="129" style="font-size: 10px" fill="#475569">✓ Playwright E2E 375px</text>
          <text x="238" y="148" style="font-size: 10px" fill="#475569">✓ Next Build: 32/32 OK</text>
          <text x="238" y="167" style="font-size: 9.5px" fill="#6D28D9">Read-Only src/ Guardrail</text>
        </g>

        <!-- Arrow 2 -> 3 -->
        <path d="M 408 109 L 448 109" stroke="#0284C7" stroke-width="2" class="animate-dash-flow" marker-end="url(#dep-arrow)" />
        <circle r="3.8" fill="#0D9488">
          <animateMotion dur="1.3s" begin="0.35s" repeatCount="indefinite" path="M 408 109 L 448 109" />
        </circle>

        <!-- Stage 3: Vercel Production Runtime -->
        <g filter="url(#dep-shadow)">
          <rect
            x="454"
            y="22"
            width="216"
            height="174"
            rx="16"
            fill="url(#vercel-dark)"
            :stroke="selectedId === 'auth' || selectedId === 'zod' ? '#38BDF8' : '#334155'"
            :stroke-width="selectedId === 'auth' || selectedId === 'zod' ? 2.4 : 1.4"
          />
          <rect x="470" y="36" width="114" height="19" rx="9.5" fill="rgba(56,189,248,0.16)" />
          <text x="527" y="49" text-anchor="middle" style="font-size: 9px; font-weight: 800" fill="#38BDF8">03 · PRODUCTION CDN</text>
          <text x="470" y="76" style="font-size: 13.5px; font-weight: 800" fill="#FFFFFF">Vercel · 3-d-map-uth.vercel.app</text>
          <text x="470" y="99" style="font-size: 10px; font-family: monospace" fill="#CBD5E1">• Edge CDN: 23 GLB (4MB)</text>
          <text x="470" y="119" style="font-size: 10px; font-family: monospace" fill="#7DD3FC">• 22 Serverless Functions</text>
          <text x="470" y="139" style="font-size: 10px; font-family: monospace" fill="#6EE7B7">• Zod Schema Validation</text>
          <text x="470" y="159" style="font-size: 10px; font-family: monospace" fill="#FDE68A">• HTTP-Only Admin Cookie</text>
          <text x="470" y="179" style="font-size: 9.5px" fill="#94A3B8">HTTPS TLS 1.3 · Auto-Scale</text>
        </g>

        <!-- Branch to Cloud Services -->
        <path d="M 670 76 C 698 76, 698 62, 724 62" fill="none" stroke="#0284C7" stroke-width="2" class="animate-dash-flow" marker-end="url(#dep-arrow)" />
        <path d="M 670 146 C 698 146, 698 158, 724 158" fill="none" stroke="#D97706" stroke-width="2" class="animate-dash-flow" marker-end="url(#dep-arrow)" />
        <circle r="3.6" fill="#10B981">
          <animateMotion dur="1.2s" begin="0.6s" repeatCount="indefinite" path="M 670 76 C 698 76, 698 62, 724 62" />
        </circle>
        <circle r="3.6" fill="#F59E0B">
          <animateMotion dur="1.2s" begin="0.8s" repeatCount="indefinite" path="M 670 146 C 698 146, 698 158, 724 158" />
        </circle>

        <!-- Cloud 4A: Aiven PostgreSQL -->
        <g filter="url(#dep-shadow)">
          <rect x="730" y="18" width="198" height="86" rx="14" fill="#ECFDF5" stroke="#34D399" stroke-width="1.6" />
          <text x="744" y="40" style="font-size: 9.5px; font-weight: 800" fill="#047857">● MANAGED CLOUD DB (SSL)</text>
          <text x="744" y="61" style="font-size: 12.5px; font-weight: 800" fill="#0F172A">Aiven PostgreSQL</text>
          <text x="744" y="80" style="font-size: 9.5px" fill="#475569">Prisma Pool · 0ms Fallback</text>

          <!-- Cloud 4B: Hybrid AI Pool -->
          <rect
            x="730"
            y="114"
            width="198"
            height="86"
            rx="14"
            :fill="selectedId === 'secrets' ? '#FFFBEB' : '#FFFFFF'"
            :stroke="selectedId === 'secrets' ? '#D97706' : '#CBD5E1'"
            :stroke-width="selectedId === 'secrets' ? 2.2 : 1.4"
          />
          <text x="744" y="136" style="font-size: 9.5px; font-weight: 800" fill="#B45309">⚡ SERVER-SIDE AI POOL</text>
          <text x="744" y="157" style="font-size: 12.5px; font-weight: 800" fill="#0F172A">Groq + Gemini 6-Key</text>
          <text x="744" y="176" style="font-size: 9.5px" fill="#475569">Env Secret · Auto Rate-Rotate</text>
        </g>
      </svg>
    </div>

    <!-- 4 Security & DevOps Guardrail Cards -->
    <div class="grid grid-cols-4 gap-2">
      <button
        v-for="item in layers"
        :key="item.id"
        type="button"
        @click="selectedId = item.id"
        class="paper-card p-2.5 text-left cursor-pointer transition-all"
        :style="{
          borderColor: selectedId === item.id ? item.accent : undefined,
          boxShadow: selectedId === item.id ? `0 8px 24px -10px ${item.accent}55` : undefined,
        }"
      >
        <div class="text-[9px] font-mono font-extrabold" :style="{ color: item.accent }">
          {{ item.tag }}
        </div>
        <div class="text-[11.5px] font-extrabold text-slate-900 mt-0.5 leading-snug">
          {{ item.title }}
        </div>
        <div class="text-[9.5px] text-slate-600 mt-1 leading-snug">
          {{ item.detail }}
        </div>
      </button>
    </div>
  </div>
</template>
