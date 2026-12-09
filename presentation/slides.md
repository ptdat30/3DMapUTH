---
theme: default
title: 3DMapUTH — Bản đồ Số 3D & Dẫn đường Thông minh UTH
info: |
  Báo cáo Đồ án Dự án 3DMapUTH
  Trường Đại học Giao thông Vận tải TP.HCM (UTH)
class: slide-cinema
highlighter: shiki
drawings:
  persist: false
transition: slide-left
mdc: true
colorSchema: light
fonts:
  sans: Be Vietnam Pro
  mono: JetBrains Mono
---

<!-- SLIDE 1: FULL-BLEED CINEMA COVER WITH KEN BURNS MOTION -->
<div class="absolute inset-0 overflow-hidden">
  <img src="/images/campus-3d-route.png" alt="3DMapUTH" class="w-full h-full object-cover opacity-40 animate-ken-burns" />
  <div class="absolute inset-0 bg-gradient-to-r from-[#090B10] via-[#090B10]/85 to-[#090B10]/30" />
</div>

<div class="relative z-10 h-full flex flex-col justify-between py-4">
  <div v-motion :initial="{ opacity: 0, y: -12 }" :enter="{ opacity: 1, y: 0, transition: { duration: 500 } }" class="flex items-center justify-between">
    <div class="kicker"><span class="kicker-line" /><span>Đại học Giao thông Vận tải TP.HCM · UTH</span></div>
    <span class="text-xs font-mono text-slate-400">Báo cáo Đồ án · 2026</span>
  </div>
  <div class="max-w-2xl space-y-5">
    <h1 v-motion :initial="{ opacity: 0, y: 28 }" :enter="{ opacity: 1, y: 0, transition: { delay: 120, duration: 650 } }" class="!text-7xl !leading-[1.02] font-black tracking-tight text-white">
      3DMap<span class="text-sky-400">UTH</span>
    </h1>
    <p v-motion :initial="{ opacity: 0, y: 20 }" :enter="{ opacity: 1, y: 0, transition: { delay: 260, duration: 600 } }" class="text-xl text-slate-200 font-medium leading-relaxed">
      Từ cổng trường đến từng cửa phòng học — Bản đồ số <strong>3D</strong>, chuyển tiếp <strong>2D đa tầng</strong>, định vị không phần cứng &amp; trợ lý <strong>AI không gian</strong>.
    </p>
    <div v-motion :initial="{ opacity: 0, scaleX: 0 }" :enter="{ opacity: 1, scaleX: 1, transition: { delay: 400, duration: 600 } }" class="w-28 h-[2px] bg-sky-400 origin-left" />
    <div v-motion :initial="{ opacity: 0 }" :enter="{ opacity: 1, transition: { delay: 520, duration: 500 } }" class="flex items-center gap-6 text-xs font-semibold text-slate-300 pt-1">
      <span>2 Cơ sở (CS1 &amp; CS3)</span>
      <span class="text-slate-600">/</span>
      <span>300 Phòng số hóa</span>
      <span class="text-slate-600">/</span>
      <span>Next.js 16 · Three.js · AI SDK</span>
    </div>
  </div>
  <div class="flex items-center justify-between text-[11px] text-slate-400 font-medium">
    <span>Nhấn phím Space hoặc → để bắt đầu trình bày</span>
    <span>01 / 12</span>
  </div>
</div>

<!--
Lời mở đầu:
- Kính chào Quý Thầy Cô và Hội đồng. Hôm nay em xin báo cáo dự án 3DMapUTH — nền tảng bản đồ số 3D kết hợp dẫn đường trong nhà 2D và trợ lý AI cho Đại học GTVT TP.HCM.
-->

---
transition: fade-out
---

<!-- SLIDE 2: EDITORIAL SPLIT LIGHT — STATEMENT LỚN + THANH SAI SỐ ĐỘNG -->
<div class="h-full grid grid-cols-12 gap-8 items-center">
  <div class="col-span-5 space-y-5">
    <div v-motion :initial="{ opacity: 0, x: -16 }" :enter="{ opacity: 1, x: 0, transition: { duration: 450 } }" class="kicker">
      <span class="kicker-line" /><span>01 · Vấn đề thực tế</span>
    </div>
    <h2 v-motion :initial="{ opacity: 0, y: 20 }" :enter="{ opacity: 1, y: 0, transition: { delay: 100, duration: 550 } }" class="!text-4xl !leading-[1.14] font-black text-[#111318]">
      Google Maps dừng lại ở <span class="text-[#0F4C5C] underline decoration-2 underline-offset-6">cổng trường.</span>
    </h2>
    <p class="text-sm text-[#57534E] leading-relaxed">
      Bên trong khuôn viên đa tòa nhà như CS1 (6 tòa A–F) và CS3 (5 tòa H–L), tân sinh viên và khách vẫn phải hỏi đường thủ công từng cầu thang, từng cánh nhà.
    </p>
    <div class="pt-2 space-y-2.5">
      <div>
        <div class="flex justify-between text-[11px] font-bold text-[#111318] mb-1">
          <span>Độ chính xác GPS ngoài trời</span>
          <span class="text-emerald-700">±3m</span>
        </div>
        <div class="h-2 rounded-full bg-[#E6E0D6] overflow-hidden">
          <div class="h-full w-[16%] bg-emerald-600 rounded-full animate-grow-x" />
        </div>
      </div>
      <div>
        <div class="flex justify-between text-[11px] font-bold text-[#111318] mb-1">
          <span>Sai số GPS khi vào hành lang bê tông</span>
          <span class="text-rose-600">±25m (mất tầng)</span>
        </div>
        <div class="h-2 rounded-full bg-[#E6E0D6] overflow-hidden">
          <div class="h-full w-[88%] bg-rose-500 rounded-full animate-grow-x" />
        </div>
      </div>
    </div>
  </div>
  <div class="col-span-7 space-y-3.5">
    <div v-click class="paper-card p-5 flex items-start gap-4">
      <div class="text-3xl font-black text-[#D6CEC2] leading-none">01</div>
      <div>
        <h3 class="text-base font-extrabold text-[#111318]">Đứt gãy trải nghiệm ngoài trời → trong nhà</h3>
        <p class="text-xs text-[#57534E] mt-1 leading-relaxed">Không có công cụ nào nối liền đường đi từ cổng trường vào đúng sảnh, chọn đúng cổng vào của tòa nhà chữ L (Tòa B, Tòa C) rồi dẫn thẳng tới cửa phòng.</p>
      </div>
    </div>
    <div v-click class="paper-card p-5 flex items-start gap-4">
      <div class="text-3xl font-black text-[#D6CEC2] leading-none">02</div>
      <div>
        <h3 class="text-base font-extrabold text-[#111318]">Chi phí hạ tầng phần cứng quá lớn</h3>
        <p class="text-xs text-[#57534E] mt-1 leading-relaxed">Triển khai hàng trăm Bluetooth Beacon cho 300 phòng học tốn chi phí đầu tư và bảo trì cao — cần giải pháp định vị thuần phần mềm chạy ngay trên trình duyệt.</p>
      </div>
    </div>
    <div v-click class="paper-card p-5 flex items-start gap-4 border-l-4 border-l-[#0F4C5C] bg-[#FAF8F4]">
      <div class="text-3xl font-black text-[#0F4C5C] leading-none">→</div>
      <div>
        <h3 class="text-base font-extrabold text-[#0F4C5C]">Cách tiếp cận của 3DMapUTH</h3>
        <p class="text-xs text-[#292524] mt-1 leading-relaxed">Web App PWA không cần cài đặt: <strong>Sa bàn 3D + Bản đồ 2D Warm Minimalist + Định vị PDR không phần cứng + AI tương tác trực tiếp</strong>.</p>
      </div>
    </div>
  </div>
</div>

<div class="deck-footer">
  <span>3DMapUTH · Bài toán &amp; Định hướng giải pháp</span>
  <span>02 / 12</span>
</div>

<!--
Ghi chú trình bày:
- Chỉ vào 2 thanh so sánh sai số GPS ở góc trái: đây là nút thắt kỹ thuật cốt lõi mà nhóm phải giải quyết bằng thuật toán thay vì phần cứng.
-->

---
transition: slide-left
---

<!-- SLIDE 3: BEFORE VS AFTER EVOLUTION WITH ANIMATED GROWTH BARS -->
<div class="space-y-5">
  <div class="flex items-end justify-between">
    <div>
      <div class="kicker mb-2"><span class="kicker-line" /><span>02 · Bước nhảy vọt dự án</span></div>
      <h2 class="!text-3xl font-black text-[#111318]">Từ đề bài ban đầu đến <span class="text-[#0F4C5C]">hệ sinh thái hoàn chỉnh</span></h2>
    </div>
    <div class="text-xs font-semibold text-[#57534E]">So sánh Phạm vi gốc vs. Thực tế bàn giao</div>
  </div>
  <div class="grid grid-cols-12 gap-5">
    <div class="col-span-7 paper-card overflow-hidden">
      <table class="w-full text-left border-collapse text-xs">
        <thead>
          <tr class="bg-[#F2EFE9] border-b border-[#E5E0D8] text-[#57534E] uppercase tracking-wider text-[10px]">
            <th class="py-2.5 px-4">Trụ cột</th>
            <th class="py-2.5 px-4">Bài toán ban đầu</th>
            <th class="py-2.5 px-4 text-[#0F4C5C]">Đã hoàn thiện thực tế</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-[#EFECE6]">
          <tr v-click>
            <td class="py-3 px-4 font-extrabold text-[#111318]">Dữ liệu</td>
            <td class="py-3 px-4 text-[#78716C]">1 cơ sở, phòng mẫu</td>
            <td class="py-3 px-4 font-bold text-[#0F4C5C]">2 cơ sở · 300 phòng · Aiven DB</td>
          </tr>
          <tr v-click>
            <td class="py-3 px-4 font-extrabold text-[#111318]">Dẫn đường</td>
            <td class="py-3 px-4 text-[#78716C]">Chỉ xem khối 3D</td>
            <td class="py-3 px-4 font-bold text-[#0F4C5C]">Hybrid 3D → 2D đủ 6 tòa A–F + K</td>
          </tr>
          <tr v-click>
            <td class="py-3 px-4 font-extrabold text-[#111318]">Định vị</td>
            <td class="py-3 px-4 text-[#78716C]">Chọn tay điểm đầu</td>
            <td class="py-3 px-4 font-bold text-[#0F4C5C]">QR + GPS Kalman + Indoor PDR 0m</td>
          </tr>
          <tr v-click>
            <td class="py-3 px-4 font-extrabold text-[#111318]">Trí tuệ AI</td>
            <td class="py-3 px-4 text-[#78716C]">Chưa có</td>
            <td class="py-3 px-4 font-bold text-[#0F4C5C]">6 AI APIs · Swarm UI · Vision OCR</td>
          </tr>
          <tr v-click>
            <td class="py-3 px-4 font-extrabold text-[#111318]">Vận hành</td>
            <td class="py-3 px-4 text-[#78716C]">Test thủ công</td>
            <td class="py-3 px-4 font-bold text-[#0F4C5C]">Digital Twin NOC + Virtual QA Office</td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="col-span-5 paper-card p-5 flex flex-col justify-between bg-[#111318] text-white">
      <div>
        <div class="text-[10px] font-extrabold uppercase tracking-widest text-sky-400">Tốc độ mở rộng tính năng</div>
        <h3 class="text-lg font-extrabold mt-1">Vượt kỳ vọng trên mọi chỉ số</h3>
      </div>
      <div class="space-y-4 my-2">
        <div>
          <div class="flex justify-between text-xs font-bold mb-1"><span>Độ phủ phòng CS1 + CS3</span><span class="text-sky-300">300 phòng</span></div>
          <div class="h-2.5 rounded-full bg-white/10 overflow-hidden"><div class="h-full w-full bg-sky-400 rounded-full animate-grow-x" /></div>
        </div>
        <div>
          <div class="flex justify-between text-xs font-bold mb-1"><span>Bản đồ 2D có dẫn đường &amp; chọn cổng</span><span class="text-emerald-300">7/7 tòa</span></div>
          <div class="h-2.5 rounded-full bg-white/10 overflow-hidden"><div class="h-full w-full bg-emerald-400 rounded-full animate-grow-x" /></div>
        </div>
        <div>
          <div class="flex justify-between text-xs font-bold mb-1"><span>Năng lực AI Đa phương thức</span><span class="text-amber-300">6 Endpoints</span></div>
          <div class="h-2.5 rounded-full bg-white/10 overflow-hidden"><div class="h-full w-[92%] bg-amber-400 rounded-full animate-grow-x" /></div>
        </div>
      </div>
      <div class="text-[11px] text-slate-400 border-t border-white/10 pt-3">
        Toàn bộ tính năng đã được tích hợp và kiểm chứng trên bản build production.
      </div>
    </div>
  </div>
</div>

<div class="deck-footer">
  <span>3DMapUTH · So sánh Phạm vi Ban đầu &amp; Hiện tại</span>
  <span>03 / 12</span>
</div>

<!--
Ghi chú trình bày:
- Nhấn mạnh bảng đối chiếu 5 trụ cột để hội đồng thấy sự trưởng thành thực chất của dự án qua từng sprint.
-->

---
class: slide-white
transition: slide-left
---

<!-- SLIDE 4: APPLE KEYNOTE ASYMMETRIC BENTO GRID WITH ANIMATED COUNTERS -->
<div class="space-y-4">
  <div>
    <div class="kicker mb-1.5"><span class="kicker-line" /><span>03 · Quy mô thực chứng từ Codebase</span></div>
    <h2 class="!text-3xl font-black text-[#111318]">Con số thật. <span class="text-[#0F4C5C]">Sản phẩm thật.</span></h2>
  </div>
  <div class="grid grid-cols-12 gap-4">
    <div v-motion :initial="{ opacity: 0, y: 18 }" :enter="{ opacity: 1, y: 0, transition: { duration: 500 } }" class="col-span-5 rounded-2xl bg-[#0F4C5C] text-white p-6 flex flex-col justify-between shadow-lg">
      <div class="text-[11px] font-bold uppercase tracking-widest text-teal-200">Cơ sở dữ liệu không gian</div>
      <div class="my-3">
        <div class="text-7xl font-black leading-none"><AnimatedCounter :target="300" /></div>
        <div class="text-sm font-bold text-teal-100 mt-2">Phòng học, Văn phòng &amp; WC số hóa</div>
      </div>
      <div class="flex items-center gap-3 text-xs text-teal-100/90 border-t border-white/15 pt-3">
        <span><strong>192</strong> phòng CS1 (A–F)</span>
        <span>·</span>
        <span><strong>108</strong> phòng CS3 (H–L)</span>
      </div>
    </div>
    <div class="col-span-7 grid grid-cols-2 gap-4">
      <div v-motion :initial="{ opacity: 0, y: 18 }" :enter="{ opacity: 1, y: 0, transition: { delay: 100, duration: 500 } }" class="paper-card p-5 bg-[#FAF8F4]">
        <div class="text-4xl font-black text-[#111318]"><AnimatedCounter :target="23" /></div>
        <div class="text-xs font-extrabold text-[#0F4C5C] mt-1">Mô hình 3D (.glb)</div>
        <p class="text-[11px] text-[#57534E] mt-1">Nén tối ưu WebGL, render mượt 60fps trên trình duyệt.</p>
      </div>
      <div v-motion :initial="{ opacity: 0, y: 18 }" :enter="{ opacity: 1, y: 0, transition: { delay: 180, duration: 500 } }" class="paper-card p-5 bg-[#FAF8F4]">
        <div class="text-4xl font-black text-[#111318]"><AnimatedCounter :target="22" /></div>
        <div class="text-xs font-extrabold text-[#1A63EB] mt-1">API Route Handlers</div>
        <p class="text-[11px] text-[#57534E] mt-1">Gồm 6 AI APIs, Routing, QR, Admin NOC &amp; Telemetry.</p>
      </div>
      <div v-motion :initial="{ opacity: 0, y: 18 }" :enter="{ opacity: 1, y: 0, transition: { delay: 260, duration: 500 } }" class="paper-card p-5 bg-[#FAF8F4]">
        <div class="text-4xl font-black text-[#111318]"><AnimatedCounter :target="165" /></div>
        <div class="text-xs font-extrabold text-[#111318] mt-1">File TypeScript Strict</div>
        <p class="text-[11px] text-[#57534E] mt-1">0 lỗi biên dịch TypeScript, 0 lỗi ESLint.</p>
      </div>
      <div v-motion :initial="{ opacity: 0, y: 18 }" :enter="{ opacity: 1, y: 0, transition: { delay: 340, duration: 500 } }" class="rounded-2xl bg-[#111318] text-white p-5 flex flex-col justify-between">
        <div class="flex items-baseline justify-between">
          <span class="text-4xl font-black text-emerald-400">28/28</span>
          <span class="text-xs font-mono text-slate-400">32/32 routes</span>
        </div>
        <div class="text-xs font-bold mt-1">Vitest Pass · Next.js 16 Build</div>
        <p class="text-[11px] text-slate-400 mt-0.5">Kiểm chứng toàn bộ thuật toán &amp; API trước bàn giao.</p>
      </div>
    </div>
  </div>
</div>

<div class="deck-footer">
  <span>3DMapUTH · Verified Codebase Metrics</span>
  <span>04 / 12</span>
</div>

<!--
Ghi chú trình bày:
- Dừng 3 giây để hội đồng quan sát các số liệu tự đếm và nhấn mạnh sự nghiêm túc về kỹ thuật: 165 file TypeScript Strict Mode, 0 lỗi lint, 28/28 tests pass.
-->

---
transition: slide-left
---

<!-- SLIDE 5: LIVE ANIMATED ARCHITECTURE WITH INTERACTIVE OUTAGE FALLBACK -->
<div class="space-y-3">
  <div>
    <div class="kicker mb-1"><span class="kicker-line" /><span>04 · Kiến trúc Hệ thống &amp; Khả năng chịu lỗi</span></div>
    <h2 class="!text-3xl font-black text-[#111318]">Luồng dữ liệu 4 tầng &amp; <span class="text-[#0F4C5C]">Zero-Downtime Fallback</span></h2>
  </div>
  <ArchitectureDiagram />
</div>

<div class="deck-footer">
  <span>3DMapUTH · Bấm nút “Thử ngắt DB” góc trên phải để xem hệ thống tự chuyển nhánh dự phòng</span>
  <span>05 / 12</span>
</div>

<!--
Ghi chú trình bày:
- (Mẹo ăn điểm cực mạnh): Khi trình bày tới đây, hãy BẤM TRỰC TIẾP vào nút "Thử ngắt DB → Xem Auto-Fallback" ngay trên slide!
- Hạt sáng sẽ lập tức đổi từ nhánh Aiven PostgreSQL sang nhánh In-Memory Graph màu hổ phách — chứng minh cơ chế chịu lỗi thực tế của hệ thống.
-->

---
class: slide-cinema
transition: fade-out
---

<!-- SLIDE 6: CINEMA SHOWCASE — 3D OUTDOOR TO 2D TRANSITION -->
<div class="space-y-4">
  <div class="flex items-end justify-between">
    <div>
      <div class="kicker mb-1.5"><span class="kicker-line" /><span>05 · Dẫn đường liên hoàn</span></div>
      <h2 class="!text-3xl font-black text-white">Một hành trình liền mạch: <span class="text-sky-400">3D Ngoài trời → 2D Nội khu</span></h2>
    </div>
  </div>
  <div class="grid grid-cols-12 gap-6 items-center">
    <div v-motion :initial="{ opacity: 0, scale: 0.96 }" :enter="{ opacity: 1, scale: 1, transition: { duration: 600 } }" class="col-span-7">
      <div class="editorial-frame">
        <img src="/images/campus-3d-route.png" alt="3D Outdoor Route to C010" class="w-full h-[335px] object-cover" />
      </div>
    </div>
    <div class="col-span-5 space-y-3">
      <div v-click class="cinema-card p-4 border-l-2 border-l-sky-400">
        <div class="text-[11px] font-bold uppercase tracking-wider text-sky-400">01 · Quét QR hoặc Tìm phòng</div>
        <p class="text-xs text-slate-300 mt-1 leading-relaxed">Hỗ trợ lọc tiếng Việt không dấu, tự chuẩn hóa mã phòng (<code>B002 → B.002</code>, <code>C010</code>, <code>WC</code>) trên toàn bộ 300 phòng.</p>
      </div>
      <div v-click class="cinema-card p-4 border-l-2 border-l-emerald-400">
        <div class="text-[11px] font-bold uppercase tracking-wider text-emerald-400">02 · Dẫn đường 3D &amp; La bàn AR</div>
        <p class="text-xs text-slate-300 mt-1 leading-relaxed">Thuật toán A* vẽ tuyến đường 3D ngoài trời tới đúng sảnh tòa nhà, kèm chế độ mô phỏng <strong>Đi thử 3D → 2D</strong>.</p>
      </div>
      <div v-click class="cinema-card p-4 border-l-2 border-l-amber-400">
        <div class="text-[11px] font-bold uppercase tracking-wider text-amber-400">03 · Chọn cổng vào &amp; Mở bản đồ 2D</div>
        <p class="text-xs text-slate-300 mt-1 leading-relaxed">Modal chọn cổng tự động gợi ý cổng gần phòng đích nhất (ví dụ Cổng 3 cho <code>C010</code>) rồi mở thẳng bản đồ 2D đúng tầng.</p>
      </div>
    </div>
  </div>
</div>

<div class="deck-footer">
  <span>3DMapUTH · Seamless 3D → 2D Wayfinding</span>
  <span>06 / 12</span>
</div>

<!--
Ghi chú trình bày:
- Slide nền tối để tôn nổi hình ảnh sa bàn 3D ban đêm thực tế của UTH. Nhấn mạnh sự liền mạch 3 bước không đứt gãy.
-->

---
transition: slide-left
---

<!-- SLIDE 7: INTERACTIVE 2D SHOWCASE (WARM MINIMALIST + ZERO COLLISION) -->
<div class="space-y-3">
  <div>
    <div class="kicker mb-1"><span class="kicker-line" /><span>06 · Bản đồ 2D Warm Minimalist &amp; Zero-Collision HUD</span></div>
    <h2 class="!text-2xl font-black text-[#111318]">Đồng bộ 6 tòa CS1 (<span class="text-[#0F4C5C]">A · B · C · D · E · F</span>) — Chuẩn Mobile 375px</h2>
  </div>
  <InteractiveNavDemo />
</div>

<div class="deck-footer">
  <span>3DMapUTH · Bấm chuyển trực tiếp giữa Tòa A, Tòa C và Tòa B (Desktop + Mobile 375px)</span>
  <span>07 / 12</span>
</div>

<!--
Ghi chú trình bày:
- Bấm trực tiếp 3 tab Tòa A, Tòa C, Tòa B để cho hội đồng thấy hiệu ứng trượt chuyển mượt và đặc biệt là ảnh chụp Mobile 375×812px của Tòa B hoàn toàn không chồng lấn.
-->

---
layout: two-cols-header
layoutClass: gap-6
transition: slide-left
---

<div class="mb-2">
  <div class="kicker mb-1"><span class="kicker-line" /><span>07 · Định vị Trong nhà Không phần cứng</span></div>
  <h2 class="!text-3xl font-black text-[#111318]">Live Demo thuật toán: <span class="text-[#0F4C5C]">PDR + Corridor Snap + Re-Anchor 0m</span></h2>
</div>

::left::

<IndoorPdrSimulator />

::right::

````md magic-move {lines: true}
```ts
// 1. Lọc nhiễu GPS ngoài trời (Kalman Filter)
export function updateKalman(
  s: KalmanState,
  lat: number,
  lng: number,
  acc: number,
) {
  const R = Math.max(acc * acc, 9)
  const K = s.P / (s.P + R)
  return {
    lat: s.lat + K * (lat - s.lat),
    lng: s.lng + K * (lng - s.lng),
    P: (1 - K) * s.P + Q_NOISE,
  }
}
```

```ts
// 2. Trong nhà: Đếm bước PDR + Hút tim hành lang
export function advanceIndoorPdr(
  progress: number,
  totalMeters: number,
  stepM = 0.68,
) {
  const next = Math.min(1, progress + stepM / totalMeters)
  // Hút chấm xanh lên tim hành lang & cảnh báo đi ngược
  return snapToCorridor(waypoints, next, headingDeg)
}
```

```ts
// 3. Chốt sai số về 0.0m bằng biển phòng
export function reAnchorToRoomSign(
  roomDoor: Point2D,
  roomCode: string,
) {
  const t = projectPointOntoRoute(waypoints, roomDoor)
  setProgress(t) // Khử hoàn toàn drift tích lũy
  setLastAnchoredLabel(roomCode)
}
```
````

<div class="deck-footer">
  <span>3DMapUTH · Bấm nút “📍 Chốt biển phòng (0m)” bên trái để thử khử sai số ngay trên slide!</span>
  <span>08 / 12</span>
</div>

<!--
Ghi chú trình bày:
- Slide "đinh" về mặt thuật toán: vừa nói vừa chỉ sang khung mô phỏng bên trái đang tự chạy chấm xanh — khi vòng tròn sai số màu cam phình to ra, hãy BẤM NÚT "Chốt biển phòng (0m)" để vòng tròn lập tức thu về màu xanh 0.0m!
- Đồng thời bấm Space để code bên phải biến hóa Magic Move qua 3 bước Kalman → PDR → Re-Anchor.
-->

---
class: slide-cinema
transition: fade-out
---

<!-- SLIDE 9: LIVE SWARM CURSOR DEMO ON CINEMA STAGE -->
<div class="space-y-4">
  <div>
    <div class="kicker mb-1.5"><span class="kicker-line" /><span>08 · Trợ lý AI Thời đại Mới</span></div>
    <h2 class="!text-3xl font-black text-white">AI không chỉ chat — <span class="text-sky-400">Swarm Cursor tự thao tác giao diện</span></h2>
  </div>
  <SwarmCursorDemo />
</div>

<div class="deck-footer">
  <span>3DMapUTH · 6 Multimodal AI Endpoints · Con trỏ Swarm đang tự trình diễn luồng thao tác</span>
  <span>09 / 12</span>
</div>

<!--
Ghi chú trình bày:
- Chỉ trực tiếp vào con trỏ "UTH AI" đang bay và tự gõ C010, chọn kết quả, mở bản đồ 2D ở khung bên trái.
- Có thể bấm vào 4 thẻ bên phải để dừng/chuyển sang từng kịch bản AI (Co-Pilot, Quét TKB, Where-Am-I, Blueprint/GPA/NOC).
-->

---
transition: slide-left
---

<!-- SLIDE 10: DIGITAL TWIN NOC & LIVE VIRTUAL QA OFFICE TERMINAL -->
<div class="space-y-4">
  <div>
    <div class="kicker mb-1.5"><span class="kicker-line" /><span>09 · Vận hành &amp; Kiểm thử Tự động</span></div>
    <h2 class="!text-3xl font-black text-[#111318]">Digital Twin NOC &amp; <span class="text-[#0F4C5C]">Văn phòng QA Ảo Đa tác tử</span></h2>
  </div>
  <div class="grid grid-cols-12 gap-5 items-stretch">
    <div class="col-span-6 paper-card p-5 flex flex-col justify-between">
      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-extrabold uppercase tracking-wider text-[#0F4C5C]">Admin &amp; Digital Twin NOC</span>
          <span class="text-[11px] font-mono text-[#78716C]">/admin · /qr-admin</span>
        </div>
        <h3 class="text-lg font-extrabold text-[#111318]">Trung tâm điều hành khuôn viên số</h3>
        <ul class="text-xs text-[#44403C] space-y-2 leading-relaxed">
          <li><strong>Quản trị 300 phòng &amp; thông báo:</strong> Cập nhật trạng thái phòng học, phát thông báo tức thời lên Web App.</li>
          <li><strong>QR Studio:</strong> Sinh &amp; in mã QR định vị hàng loạt dán tại bảng hiệu phòng học.</li>
          <li><strong>Telemetry &amp; AI NOC Analyst:</strong> Thống kê phòng được tìm nhiều nhất, phản hồi sinh viên &amp; tối ưu luồng di chuyển.</li>
        </ul>
      </div>
      <div class="mt-3 pt-3 border-t border-[#E5E0D8] flex items-center justify-between text-[11px] font-semibold text-[#57534E]">
        <span>Phân quyền xác thực Admin Cookie</span>
        <span class="text-emerald-700 font-bold">● Production Ready</span>
      </div>
    </div>
    <div class="col-span-6 flex flex-col justify-between gap-3">
      <QaTerminalDemo />
      <div class="paper-card p-3.5 text-xs text-[#292524] flex items-center justify-between">
        <span><strong>3 Agent độc lập:</strong> QA Lead · SDET · Test Runner</span>
        <span class="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px]">28/28 Pass</span>
      </div>
    </div>
  </div>
</div>

<div class="deck-footer">
  <span>3DMapUTH · Enterprise Operations &amp; Multi-Agent QA</span>
  <span>10 / 12</span>
</div>

<!--
Ghi chú trình bày:
- Bên phải là mô phỏng terminal thật của Virtual QA Office chạy tự động kiểm tra mã nguồn với luật bảo vệ cứng: tuyệt đối Read-Only với code chính src/.
-->

---
class: slide-white
transition: slide-left
---

<!-- SLIDE 11: FIELD QA RESOLUTION TIMELINE (8/12/2026) -->
<div class="space-y-5">
  <div>
    <div class="kicker mb-1.5"><span class="kicker-line" /><span>10 · Kỷ luật Kỹ thuật &amp; Kiểm chứng Thực địa</span></div>
    <h2 class="!text-3xl font-black text-[#111318]">Xử lý triệt để <span class="text-[#0F4C5C]">4 nhóm lỗi thực địa ngày 8/12/2026</span></h2>
  </div>
  <div class="grid grid-cols-4 gap-3.5">
    <div v-click class="paper-card p-4 bg-[#FAF8F4] space-y-2 border-t-4 border-t-[#0F4C5C]">
      <div class="text-[11px] font-extrabold text-[#0F4C5C]">BUG #01 · FIXED</div>
      <h3 class="text-sm font-extrabold text-[#111318]">Thiếu C010, C110, C210</h3>
      <p class="text-[11.5px] text-[#57534E] leading-relaxed">Bổ sung đầy đủ vào thanh tìm kiếm, mở đúng tầng Tòa C và đồng bộ lên Aiven PostgreSQL.</p>
    </div>
    <div v-click class="paper-card p-4 bg-[#FAF8F4] space-y-2 border-t-4 border-t-[#1A63EB]">
      <div class="text-[11px] font-extrabold text-[#1A63EB]">BUG #02 · FIXED</div>
      <h3 class="text-sm font-extrabold text-[#111318]">Thiếu WC các tòa CS1</h3>
      <p class="text-[11.5px] text-[#57534E] leading-relaxed">Bổ sung WC Nam/Nữ cho đủ 6 tòa A–F (tăng <strong>157 → 192</strong> phòng CS1) &amp; đồng bộ DB.</p>
    </div>
    <div v-click class="paper-card p-4 bg-[#FAF8F4] space-y-2 border-t-4 border-t-emerald-600">
      <div class="text-[11px] font-extrabold text-emerald-700">BUG #03 · FIXED</div>
      <h3 class="text-sm font-extrabold text-[#111318]">Tòa A &amp; tính năng C–F</h3>
      <p class="text-[11.5px] text-[#57534E] leading-relaxed">Nâng cấp Tòa A theo Warm Minimalist; đồng bộ dẫn đường 2D &amp; chọn cổng cho cả A, C, D, E, F.</p>
    </div>
    <div v-click class="paper-card p-4 bg-[#FAF8F4] space-y-2 border-t-4 border-t-amber-500">
      <div class="text-[11px] font-extrabold text-amber-700">BUG #04 · FIXED</div>
      <h3 class="text-sm font-extrabold text-[#111318]">Chồng lấn HUD Tòa B</h3>
      <p class="text-[11.5px] text-[#57534E] leading-relaxed">Chuẩn hóa <code>Indoor2DChrome</code>; Playwright xác nhận <strong>0 overlap</strong> trên mobile 375×812px.</p>
    </div>
  </div>
  <div class="rounded-2xl bg-[#111318] text-white px-5 py-3.5 flex items-center justify-between text-xs font-mono">
    <span class="text-emerald-400 font-bold">✓ RELEASE QUALITY GATE: PASSED</span>
    <span class="text-slate-300">tsc (0) · eslint (0) · vitest (28/28) · next build (32/32 routes)</span>
  </div>
</div>

<div class="deck-footer">
  <span>3DMapUTH · Field QA Verification Log</span>
  <span>11 / 12</span>
</div>

<!--
Ghi chú trình bày:
- Minh chứng rõ nét nhất về thái độ làm sản phẩm nghiêm túc: có kiểm thử thực địa, sửa tận gốc từ Frontend đến Database Aiven và verify lại bằng bộ test tự động.
-->

---
class: slide-cinema
transition: fade-out
---

<!-- SLIDE 12: MINIMAL APPLE KEYNOTE CLOSING -->
<div class="h-full flex flex-col justify-between py-4">
  <div class="kicker"><span class="kicker-line" /><span>11 · Lộ trình Mở rộng &amp; Live Demo</span></div>
  <div class="space-y-6">
    <h2 v-motion :initial="{ opacity: 0, y: 20 }" :enter="{ opacity: 1, y: 0, transition: { duration: 600 } }" class="!text-5xl !leading-[1.1] font-black text-white max-w-3xl">
      Sẵn sàng cho trải nghiệm thực tế. <span class="text-sky-400">Mời Hội đồng xem Live Demo.</span>
    </h2>
    <div class="grid grid-cols-3 gap-4 pt-2">
      <div class="cinema-card p-4 space-y-1">
        <div class="text-[11px] font-bold text-sky-400">01 · Lịch học UTH</div>
        <p class="text-xs text-slate-300">Tích hợp trực tiếp API thời khóa biểu theo MSSV để nhắc giờ và mở sẵn đường đi.</p>
      </div>
      <div class="cinema-card p-4 space-y-1">
        <div class="text-[11px] font-bold text-emerald-400">02 · WebXR AR Core</div>
        <p class="text-xs text-slate-300">Mũi tên chỉ đường AR bám mặt sàn qua camera tại các nút giao lớn trong sân trường.</p>
      </div>
      <div class="cinema-card p-4 space-y-1">
        <div class="text-[11px] font-bold text-amber-400">03 · Đa cơ sở UTH</div>
        <p class="text-xs text-slate-300">Nhân rộng mô hình Digital Twin + AI Blueprint Digitizer sang toàn bộ cơ sở nhà trường.</p>
      </div>
    </div>
  </div>
  <div class="flex items-center justify-between border-t border-white/15 pt-4">
    <div>
      <div class="text-base font-extrabold text-white">Trân trọng cảm ơn Quý Thầy Cô &amp; Hội đồng!</div>
      <div class="text-xs text-slate-400 mt-0.5">3DMapUTH · Q&amp;A &amp; Trình diễn trực tiếp trên Web / Mobile</div>
    </div>
    <div class="px-5 py-2.5 rounded-full bg-white text-[#111318] font-extrabold text-xs tracking-wide">
      Bắt đầu Live Demo →
    </div>
  </div>
</div>

<!--
Lời kết:
- Trân trọng cảm ơn Quý Thầy Cô đã lắng nghe. Em xin chuyển sang màn hình Live Demo ứng dụng thực tế và đón nhận câu hỏi góp ý từ Hội đồng.
-->
