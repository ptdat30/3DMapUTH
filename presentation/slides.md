---
theme: default
title: 3DMapUTH — Bảo vệ Đồ án Bản đồ số 3D WebGL & Trợ lý AI Không gian
info: |
  Báo cáo Bảo vệ Đồ án Dự án 3DMapUTH
  Trường Đại học Giao thông Vận tải TP.HCM (UTH)
highlighter: shiki
drawings:
  persist: false
transition: depth-3d
mdc: true
colorSchema: dark
fonts:
  sans: Plus Jakarta Sans
  serif: Montserrat
  mono: JetBrains Mono
  weights: '400,500,600,700,800,900'
---

<!-- SLIDE 01: TRANG BÌA (HERO 3D) -->
<div class="pointer-events-none absolute inset-0 overflow-hidden">
  <img src="/images/keynote-hero-3d.jpg" alt="" class="w-full h-full object-cover opacity-[0.1] blur-[3px] scale-105" />
  <div class="absolute inset-0 bg-gradient-to-br from-[#070D14]/92 via-[#091423]/88 to-[#0B192C]/92" />
  <div
    class="absolute inset-0 opacity-[0.08]"
    style="background-image: linear-gradient(to right, rgba(0,229,255,0.65) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,229,255,0.65) 1px, transparent 1px); background-size: 42px 42px; mask-image: radial-gradient(ellipse 84% 72% at 54% 48%, black 25%, transparent 100%);"
  />
  <div
    class="absolute inset-x-0 bottom-0 h-[42%] opacity-[0.16]"
    style="background-image: linear-gradient(to right, rgba(0,229,255,0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,229,255,0.5) 1px, transparent 1px); background-size: 46px 26px; transform: perspective(520px) rotateX(64deg); transform-origin: bottom center; mask-image: linear-gradient(to top, black 0%, transparent 88%);"
  />
</div>
<div class="pointer-events-none absolute -bottom-2 -left-2 z-20 w-24 h-20 border-l-2 border-b-2 border-[#00E5FF]/25 rounded-bl-3xl" />

<div class="relative z-10 h-full grid grid-cols-12 gap-7 items-center">
  <div class="col-span-5 space-y-4">
    <div v-motion :initial="{ opacity: 0, y: -10 }" :enter="{ opacity: 1, y: 0, transition: { duration: 420 } }" class="flex items-center gap-2.5">
      <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#071322]/85 border border-[#00E5FF]/32 text-[10px] font-bold tracking-[0.13em] uppercase text-cyan-200 shadow-[0_0_16px_rgba(0,229,255,0.16)]">
        <span class="w-1.5 h-1.5 rounded-full bg-[#00E5FF] shadow-[0_0_8px_#00E5FF] animate-pulse" />
        <span>ĐH Giao thông Vận tải TP.HCM · UTH</span>
      </div>
      <span class="hud-leader-line flex-1 max-w-[42px]" />
    </div>
    <h1 v-motion :initial="{ opacity: 0, y: 24 }" :enter="{ opacity: 1, y: 0, transition: { delay: 90, duration: 560 } }" class="!text-[3.7rem] !leading-[1.0] font-black tracking-[-0.03em]" style="font-family: 'Montserrat', 'Plus Jakarta Sans', sans-serif; font-weight: 900;">
      <span class="metallic-3d">3DMap</span><span class="cyan-outer-glow">UTH</span>
    </h1>
    <div v-motion :initial="{ opacity: 0, y: 16 }" :enter="{ opacity: 1, y: 0, transition: { delay: 190, duration: 520 } }" class="text-[14.5px] text-slate-200 leading-relaxed">
      Bản đồ số <strong class="text-white whitespace-nowrap">3D WebGL</strong>, dẫn đường liên hoàn <strong class="text-white whitespace-nowrap">3D → 2D</strong> và trợ lý <strong class="text-[#00E5FF]">AI không gian</strong> ngay trên trình duyệt.
    </div>
    <div class="grid grid-cols-3 gap-2 pt-0.5">
      <div class="hud-glass-pill rounded-2xl px-2.5 py-2.5">
        <span class="hud-plus top-1 right-1.5 opacity-45">+</span>
        <svg viewBox="0 0 24 24" fill="none" class="w-4 h-4 text-[#00E5FF] mb-1.5" stroke="currentColor" stroke-width="1.5">
          <path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-4h6v4" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <div class="text-[19px] font-black text-white leading-none">300</div>
        <div class="text-[8.8px] text-slate-400 mt-1 whitespace-nowrap">Phòng CS1 &amp; CS3</div>
      </div>
      <div class="hud-glass-pill rounded-2xl px-2.5 py-2.5">
        <span class="hud-plus top-1 right-1.5 opacity-45">+</span>
        <svg viewBox="0 0 24 24" fill="none" class="w-4 h-4 text-[#00E5FF] mb-1.5" stroke="currentColor" stroke-width="1.5">
          <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3zm0 0v9m0 0l8-4.5M12 12L4 7.5" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <div class="text-[19px] font-black text-white leading-none">23</div>
        <div class="text-[8.8px] text-slate-400 mt-1 whitespace-nowrap">Model 3D .glb</div>
      </div>
      <div class="hud-glass-pill rounded-2xl px-2.5 py-2.5">
        <span class="hud-plus top-1 right-1.5 opacity-45">+</span>
        <svg viewBox="0 0 24 24" fill="none" class="w-4 h-4 text-[#00E5FF] mb-1.5" stroke="currentColor" stroke-width="1.5">
          <path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83" stroke-linecap="round" />
        </svg>
        <div class="text-[19px] font-black text-[#00E5FF] leading-none whitespace-nowrap">22 API</div>
        <div class="text-[8.8px] text-slate-400 mt-1 whitespace-nowrap">6 AI Đa phương thức</div>
      </div>
    </div>
    <div class="pt-2 border-t border-white/10 flex items-center justify-between text-[10.5px] text-slate-400">
      <span>SV thực hiện: <strong class="text-slate-200">Nhóm 3DMapUTH (7 SV)</strong></span>
      <span>GVHD: <strong class="text-cyan-200">ThS. Đặng Nhân Cách</strong></span>
    </div>
  </div>
  <div v-motion :initial="{ opacity: 0, scale: 0.95 }" :enter="{ opacity: 1, scale: 1, transition: { delay: 140, duration: 600 } }" class="col-span-7">
    <Campus3DStage initial-model="toa_a" height="400px" :show-switcher="true" />
  </div>
</div>

<!--
[00:00 - 01:00] SLIDE 01 — TRANG BÌA (HERO 3D)
- [THAO TÁC]: Kéo xoay Tòa A 360°, bấm chuyển nhanh sang Tòa B để Hội đồng thấy WebGL 3D chạy trực tiếp.
- Lời thoại: Kính chào Quý Thầy Cô Hội đồng. Em đại diện Nhóm 3DMapUTH dưới sự hướng dẫn của ThS. Đặng Nhân Cách trình bày đồ án 3DMapUTH — hệ thống bản đồ số 3D WebGL, dẫn đường liên hoàn 3D→2D và trợ lý AI không gian cho Trường ĐH Giao thông Vận tải TP.HCM.
-->

---
transition: depth-3d
---

<!-- SLIDE 02: ĐẶT VẤN ĐỀ (PAIN POINTS — 3 THẺ BENTO GRID) -->
<div class="space-y-4">
  <div>
    <div class="flex items-center gap-2.5 mb-2">
      <div class="inline-flex items-center gap-2 px-3 py-0.5 rounded-full bg-[#071322]/85 border border-[#00E5FF]/30 text-[10px] font-bold tracking-[0.14em] uppercase text-cyan-200">
        <span class="w-1.5 h-1.5 rounded-full bg-[#00E5FF] shadow-[0_0_8px_#00E5FF]" />
        <span>02 · Đặt vấn đề</span>
      </div>
      <span class="hud-leader-line w-16" />
    </div>
    <h2 class="!text-[2.1rem] !leading-[1.1] font-black tracking-[-0.03em]" style="font-family: 'Montserrat', sans-serif; font-weight: 900;">
      <span class="metallic-3d">Google Maps dừng lại ở </span><span class="cyan-outer-glow">cổng trường.</span>
    </h2>
  </div>
  <div class="grid grid-cols-3 gap-4">
    <TiltSpotlightCard>
      <div class="p-5 h-[225px] flex flex-col justify-between">
        <div class="flex items-center justify-between">
          <div class="w-9 h-9 rounded-xl bg-[#00E5FF]/12 border border-[#00E5FF]/30 flex items-center justify-center text-[#00E5FF]">
            <svg viewBox="0 0 24 24" fill="none" class="w-5 h-5" stroke="currentColor" stroke-width="1.5">
              <path d="M3 21h18M4 21V6l8-3 8 3v15M9 9h2m2 0h2M9 13h2m2 0h2M9 17h6" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </div>
          <span class="text-[10px] font-mono text-cyan-300/80">PAIN 01</span>
        </div>
        <div>
          <div class="text-base font-extrabold text-white">Khuôn viên rộng, nhiều dãy nhà</div>
          <div class="text-xs text-slate-300 mt-1.5 leading-relaxed">CS1 (6 tòa A–F, nhiều khối chữ L) &amp; CS3 (5 tòa H–L) với <strong class="text-white">300 phòng</strong> đan xen dễ gây mất phương hướng.</div>
        </div>
      </div>
    </TiltSpotlightCard>
    <TiltSpotlightCard>
      <div class="p-5 h-[225px] flex flex-col justify-between">
        <div class="flex items-center justify-between">
          <div class="w-9 h-9 rounded-xl bg-[#00E5FF]/12 border border-[#00E5FF]/30 flex items-center justify-center text-[#00E5FF]">
            <svg viewBox="0 0 24 24" fill="none" class="w-5 h-5" stroke="currentColor" stroke-width="1.5">
              <path d="M12 21s7-5.686 7-11a7 7 0 1 0-14 0c0 5.314 7 11 7 11zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </div>
          <span class="text-[10px] font-mono text-cyan-300/80">PAIN 02</span>
        </div>
        <div>
          <div class="text-base font-extrabold text-white">Tân sinh viên &amp; khách khó tìm phòng</div>
          <div class="text-xs text-slate-300 mt-1.5 leading-relaxed">Vào hành lang bê tông, GPS lệch <strong class="text-[#00E5FF]">±25m</strong> và mất thông tin tầng — mất 10–15 phút tìm đúng lớp đầu học kỳ.</div>
        </div>
      </div>
    </TiltSpotlightCard>
    <TiltSpotlightCard>
      <div class="p-5 h-[225px] flex flex-col justify-between">
        <div class="flex items-center justify-between">
          <div class="w-9 h-9 rounded-xl bg-[#00E5FF]/12 border border-[#00E5FF]/30 flex items-center justify-center text-[#00E5FF]">
            <svg viewBox="0 0 24 24" fill="none" class="w-5 h-5" stroke="currentColor" stroke-width="1.5">
              <path d="M9 20l-5.447-2.724A1 1 0 0 1 3 16.382V5.618a1 1 0 0 1 1.447-.894L9 7m0 13l6-3m-6 3V7m6 10l5.447 2.724A1 1 0 0 0 21 18.382V7.618a1 1 0 0 0-.553-.894L15 4m0 13V4m0 0L9 7" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </div>
          <span class="text-[10px] font-mono text-cyan-300/80">PAIN 03</span>
        </div>
        <div>
          <div class="text-base font-extrabold text-white">Bản đồ tĩnh không chỉ đúng cổng</div>
          <div class="text-xs text-slate-300 mt-1.5 leading-relaxed">Sơ đồ giấy/ảnh 2D thiếu trực quan 3D, không tự chọn lối vào gần cánh nhà và không hỗ trợ hỏi đáp thông minh.</div>
        </div>
      </div>
    </TiltSpotlightCard>
  </div>
  <div class="hud-glass-pill rounded-2xl px-5 py-3 flex items-center justify-between gap-6">
    <div class="flex-1 flex items-center gap-3 text-xs">
      <span class="font-bold text-slate-200 whitespace-nowrap">GPS ngoài trời</span>
      <div class="flex-1 h-2 rounded-full bg-white/10 overflow-hidden"><div class="h-full w-[16%] bg-[#00E5FF] shadow-[0_0_10px_#00E5FF] rounded-full animate-grow-x" /></div>
      <span class="font-mono font-bold text-[#00E5FF]">±3m</span>
    </div>
    <span class="w-px h-5 bg-white/15" />
    <div class="flex-1 flex items-center gap-3 text-xs">
      <span class="font-bold text-slate-200 whitespace-nowrap">GPS trong hành lang</span>
      <div class="flex-1 h-2 rounded-full bg-white/10 overflow-hidden"><div class="h-full w-[86%] bg-gradient-to-r from-[#38BDF8] to-amber-400 rounded-full animate-grow-x" /></div>
      <span class="font-mono font-bold text-amber-300 whitespace-nowrap">±25m · Mất tầng</span>
    </div>
  </div>
</div>

<div class="deck-footer">
  <span>3DMapUTH · Thực trạng &amp; Bài toán Định vị Khuôn viên</span>
  <span>02 / 12</span>
</div>

<!--
[01:00 - 01:55] SLIDE 02 — ĐẶT VẤN ĐỀ (PAIN POINTS)
- Lời thoại: Ba nỗi đau thực tế tại UTH: khuôn viên CS1 và CS3 rộng tới 11 tòa nhà với 300 phòng; bước vào hành lang bê tông GPS lệch ±25m và mất tầng khiến tân sinh viên khó tìm lớp; còn sơ đồ 2D tĩnh không chỉ đường tới đúng cổng tòa nhà.
-->

---
transition: depth-3d
---

<!-- SLIDE 03: MỤC TIÊU & PHẠM VI ĐỀ TÀI (2 CỘT RÕ RÀNG) -->
<div class="space-y-4">
  <div>
    <div class="flex items-center gap-2.5 mb-2">
      <div class="inline-flex items-center gap-2 px-3 py-0.5 rounded-full bg-[#071322]/85 border border-[#00E5FF]/30 text-[10px] font-bold tracking-[0.14em] uppercase text-cyan-200">
        <span class="w-1.5 h-1.5 rounded-full bg-[#00E5FF] shadow-[0_0_8px_#00E5FF]" />
        <span>03 · Mục tiêu &amp; Phạm vi</span>
      </div>
      <span class="hud-leader-line w-16" />
    </div>
    <h2 class="!text-[2.1rem] !leading-[1.1] font-black tracking-[-0.03em]" style="font-family: 'Montserrat', sans-serif; font-weight: 900;">
      <span class="metallic-3d">Một Web App duy nhất — </span><span class="cyan-outer-glow">0đ phần cứng Beacon.</span>
    </h2>
  </div>
  <div class="grid grid-cols-2 gap-5 items-stretch">
    <TiltSpotlightCard>
      <div class="p-5 space-y-3.5 h-full flex flex-col justify-between">
        <div>
          <div class="text-[10.5px] font-mono font-bold tracking-widest text-[#00E5FF] uppercase">01 · Mục tiêu cốt lõi</div>
          <div class="text-lg font-extrabold text-white mt-0.5">3 Trụ cột Trải nghiệm Thông minh</div>
        </div>
        <div class="space-y-2.5 text-xs">
          <div class="rounded-xl bg-white/[0.04] border border-[#00E5FF]/20 p-3 flex items-start gap-3">
            <span class="w-6 h-6 rounded-lg bg-[#00E5FF]/16 text-[#00E5FF] font-mono font-black text-[11px] flex items-center justify-center shrink-0">01</span>
            <div>
              <div class="font-extrabold text-white">Trực quan hóa <span class="whitespace-nowrap">WebGL 3D</span></div>
              <div class="text-slate-300 mt-0.5">Tái hiện sống động 11 tòa nhà với 23 model <code>.glb</code> xoay mượt 60fps trên trình duyệt.</div>
            </div>
          </div>
          <div class="rounded-xl bg-white/[0.04] border border-[#00E5FF]/20 p-3 flex items-start gap-3">
            <span class="w-6 h-6 rounded-lg bg-[#00E5FF]/16 text-[#00E5FF] font-mono font-black text-[11px] flex items-center justify-center shrink-0">02</span>
            <div>
              <div class="font-extrabold text-white">Dẫn đường liền mạch <span class="whitespace-nowrap">3D → 2D</span></div>
              <div class="text-slate-300 mt-0.5">Từ ngoài trời (A* 12 cổng) chuyển mượt vào mặt bằng 2D từng tầng tới đúng cửa phòng.</div>
            </div>
          </div>
          <div class="rounded-xl bg-white/[0.04] border border-[#00E5FF]/20 p-3 flex items-start gap-3">
            <span class="w-6 h-6 rounded-lg bg-[#00E5FF]/16 text-[#00E5FF] font-mono font-black text-[11px] flex items-center justify-center shrink-0">03</span>
            <div>
              <div class="font-extrabold text-white">Trợ lý AI không gian đa phương thức</div>
              <div class="text-slate-300 mt-0.5">Hỏi đáp tiếng Việt tự nhiên, tự thao tác giao diện (Swarm Cursor) &amp; OCR lịch học.</div>
            </div>
          </div>
        </div>
      </div>
    </TiltSpotlightCard>
    <TiltSpotlightCard>
      <div class="p-5 space-y-3.5 h-full flex flex-col justify-between">
        <div>
          <div class="text-[10.5px] font-mono font-bold tracking-widest text-[#38BDF8] uppercase">02 · Phạm vi triển khai</div>
          <div class="text-lg font-extrabold text-white mt-0.5">Triển khai thực tế tại CS1 &amp; CS3</div>
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          <div class="rounded-xl bg-white/[0.04] border border-white/10 p-3.5">
            <div class="text-2xl font-black text-[#00E5FF]">2 Cơ sở</div>
            <div class="text-[11px] text-slate-300 mt-1">CS1 (6 tòa A–F) &amp; CS3 (5 tòa H–L)</div>
          </div>
          <div class="rounded-xl bg-white/[0.04] border border-white/10 p-3.5">
            <div class="text-2xl font-black text-white">300 Phòng</div>
            <div class="text-[11px] text-slate-300 mt-1">192 phòng CS1 (đủ WC) · 108 CS3</div>
          </div>
          <div class="rounded-xl bg-white/[0.04] border border-white/10 p-3.5">
            <div class="text-2xl font-black text-white">Web PWA</div>
            <div class="text-[11px] text-slate-300 mt-1">Chạy thẳng trình duyệt, không cài app</div>
          </div>
          <div class="rounded-xl bg-white/[0.04] border border-white/10 p-3.5">
            <div class="text-2xl font-black text-[#00E5FF]">0đ Beacon</div>
            <div class="text-[11px] text-slate-300 mt-1">QR + Kalman + PDR + Re-Anchor 0m</div>
          </div>
        </div>
        <div class="rounded-xl bg-[#00E5FF]/10 border border-[#00E5FF]/30 px-3.5 py-2.5 text-[11.5px] text-cyan-100">
          Kèm cổng quản trị <strong>Digital Twin NOC (/admin)</strong> giúp cán bộ trường cập nhật phòng &amp; thông báo tức thời.
        </div>
      </div>
    </TiltSpotlightCard>
  </div>
</div>

<div class="deck-footer">
  <span>3DMapUTH · Mục tiêu Nghiệp vụ &amp; Giới hạn Phạm vi</span>
  <span>03 / 12</span>
</div>

<!--
[01:55 - 02:45] SLIDE 03 — MỤC TIÊU & PHẠM VI ĐỀ TÀI
- Lời thoại: Đề tài tập trung vào 3 mục tiêu cốt lõi: trực quan hóa WebGL 3D, dẫn đường liên hoàn 3D→2D và trợ lý AI không gian; triển khai trọn vẹn cho 2 cơ sở CS1 & CS3 với 300 phòng dưới dạng Web PWA không cần cài app và không tốn chi phí lắp Beacon.
-->

---
transition: depth-3d
---

<!-- SLIDE 04: KHẢO SÁT & SO SÁNH GIẢI PHÁP (BẢNG SO SÁNH TRỰC QUAN) -->
<div class="space-y-4">
  <div>
    <div class="flex items-center gap-2.5 mb-2">
      <div class="inline-flex items-center gap-2 px-3 py-0.5 rounded-full bg-[#071322]/85 border border-[#00E5FF]/30 text-[10px] font-bold tracking-[0.14em] uppercase text-cyan-200">
        <span class="w-1.5 h-1.5 rounded-full bg-[#00E5FF] shadow-[0_0_8px_#00E5FF]" />
        <span>04 · Khảo sát &amp; So sánh giải pháp</span>
      </div>
      <span class="hud-leader-line w-16" />
    </div>
    <h2 class="!text-[2.1rem] !leading-[1.1] font-black tracking-[-0.03em]" style="font-family: 'Montserrat', sans-serif; font-weight: 900;">
      <span class="metallic-3d">Lợi thế khác biệt của </span><span class="cyan-outer-glow">3DMapUTH.</span>
    </h2>
  </div>
  <div class="hud-glass-pill rounded-3xl overflow-hidden relative">
    <span class="hud-plus top-2 left-2.5">+</span>
    <span class="hud-plus top-2 right-2.5">+</span>
    <table class="w-full text-left border-collapse text-xs">
      <thead>
        <tr class="border-b border-[#00E5FF]/20 bg-[#06101E]/85">
          <th class="py-3.5 px-5 font-mono text-[10.5px] uppercase tracking-wider text-slate-400">Tiêu chí đánh giá</th>
          <th class="py-3.5 px-5 font-extrabold text-sm text-[#00E5FF] bg-[#00E5FF]/10 border-x border-[#00E5FF]/25">3DMapUTH (Đề xuất)</th>
          <th class="py-3.5 px-5 font-bold text-slate-300">Google Maps</th>
          <th class="py-3.5 px-5 font-bold text-slate-300">Bản đồ tĩnh / Giấy</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-white/8">
        <tr>
          <td class="py-3.5 px-5 font-bold text-white">Mô hình <span class="whitespace-nowrap">WebGL 3D</span> tòa nhà</td>
          <td class="py-3.5 px-5 bg-[#00E5FF]/[0.06] border-x border-[#00E5FF]/20 text-white font-bold"><span class="text-[#00E5FF] mr-1.5">✓</span>23 model .glb chi tiết CS1 &amp; CS3</td>
          <td class="py-3.5 px-5 text-slate-400"><span class="text-slate-500 mr-1.5">△</span>Khối 3D xám đơn giản</td>
          <td class="py-3.5 px-5 text-slate-500"><span class="text-rose-400/80 mr-1.5">✕</span>Không hỗ trợ</td>
        </tr>
        <tr>
          <td class="py-3.5 px-5 font-bold text-white">Dẫn đường trong nhà (Indoor)</td>
          <td class="py-3.5 px-5 bg-[#00E5FF]/[0.06] border-x border-[#00E5FF]/20 text-white font-bold"><span class="text-[#00E5FF] mr-1.5">✓</span>Liên hoàn <span class="whitespace-nowrap">3D → 2D</span> từng tầng &amp; PDR 0m</td>
          <td class="py-3.5 px-5 text-slate-500"><span class="text-rose-400/80 mr-1.5">✕</span>Dừng ở cổng, mất tầng</td>
          <td class="py-3.5 px-5 text-slate-400"><span class="text-slate-500 mr-1.5">△</span>Tự dò thủ công bằng mắt</td>
        </tr>
        <tr>
          <td class="py-3.5 px-5 font-bold text-white">Trợ lý AI không gian</td>
          <td class="py-3.5 px-5 bg-[#00E5FF]/[0.06] border-x border-[#00E5FF]/20 text-white font-bold"><span class="text-[#00E5FF] mr-1.5">✓</span>6 AI đa phương thức &amp; Swarm UI</td>
          <td class="py-3.5 px-5 text-slate-500"><span class="text-rose-400/80 mr-1.5">✕</span>Không chuyên biệt trường học</td>
          <td class="py-3.5 px-5 text-slate-500"><span class="text-rose-400/80 mr-1.5">✕</span>Không hỗ trợ</td>
        </tr>
        <tr>
          <td class="py-3.5 px-5 font-bold text-white">Chọn cổng tối ưu theo phòng</td>
          <td class="py-3.5 px-5 bg-[#00E5FF]/[0.06] border-x border-[#00E5FF]/20 text-white font-bold"><span class="text-[#00E5FF] mr-1.5">✓</span>Đồ thị A* 12 cổng CS1</td>
          <td class="py-3.5 px-5 text-slate-500"><span class="text-rose-400/80 mr-1.5">✕</span>Chỉ ghim 1 tâm tòa nhà</td>
          <td class="py-3.5 px-5 text-slate-500"><span class="text-rose-400/80 mr-1.5">✕</span>Không tự tính đường</td>
        </tr>
        <tr>
          <td class="py-3.5 px-5 font-bold text-white">Tốc độ tải trên Web &amp; Chi phí</td>
          <td class="py-3.5 px-5 bg-[#00E5FF]/[0.06] border-x border-[#00E5FF]/20 text-white font-bold"><span class="text-[#00E5FF] mr-1.5">✓</span>Nén -99.1% (~4MB) · 0đ Beacon</td>
          <td class="py-3.5 px-5 text-slate-300"><span class="text-[#38BDF8] mr-1.5">✓</span>Tải nhanh, miễn phí</td>
          <td class="py-3.5 px-5 text-slate-400"><span class="text-slate-500 mr-1.5">△</span>Ảnh nặng, khó cập nhật</td>
        </tr>
      </tbody>
    </table>
  </div>
</div>

<div class="deck-footer">
  <span>3DMapUTH · So sánh Giải pháp Hiện có &amp; Giá trị Đột phá</span>
  <span>04 / 12</span>
</div>

<!--
[02:45 - 03:35] SLIDE 04 — KHẢO SÁT & SO SÁNH GIẢI PHÁP
- Lời thoại: Đặt cạnh Google Maps và bản đồ tĩnh truyền thống trên 5 tiêu chí trọng tâm, 3DMapUTH là giải pháp duy nhất giải quyết trọn vẹn cả 3D chi tiết, dẫn đường trong nhà đa tầng chọn đúng cổng vào, trợ lý AI không gian mà vẫn tải nhanh trên web với 0đ phần cứng Beacon.
-->

---
transition: flip-3d
---

<!-- SLIDE 05: KIẾN TRÚC TỔNG QUAN HỆ THỐNG (INTERACTIVE HUD ARCHITECTURE) -->
<div class="space-y-3">
  <div>
    <div class="flex items-center gap-2.5 mb-1.5">
      <div class="inline-flex items-center gap-2 px-3 py-0.5 rounded-full bg-[#071322]/85 border border-[#00E5FF]/30 text-[10px] font-bold tracking-[0.14em] uppercase text-cyan-200">
        <span class="w-1.5 h-1.5 rounded-full bg-[#00E5FF] shadow-[0_0_8px_#00E5FF]" />
        <span>05 · Kiến trúc tổng quan hệ thống</span>
      </div>
      <span class="hud-leader-line w-16" />
    </div>
    <h2 class="!text-[1.85rem] !leading-[1.1] font-black tracking-[-0.03em]" style="font-family: 'Montserrat', sans-serif; font-weight: 900;">
      <span class="metallic-3d">Kiến trúc 4 tầng &amp; </span><span class="cyan-outer-glow">Auto-Fallback 0ms.</span>
    </h2>
  </div>
  <HudArchitectureDiagram />
</div>

<div class="deck-footer">
  <span>3DMapUTH · Bấm nút “⚡ Thử ngắt DB → Auto-Fallback” để kiểm chứng khả năng chịu lỗi tức thì</span>
  <span>05 / 12</span>
</div>

<!--
[03:35 - 04:30] SLIDE 05 — KIẾN TRÚC TỔNG QUAN HỆ THỐNG
- [THAO TÁC QUAN TRỌNG]: BẤM NÚT "⚡ Thử ngắt DB → Auto-Fallback" cho Hội đồng xem hạt dữ liệu tự đổi hướng sang In-Memory Graph (0ms downtime).
- Lời thoại: Kiến trúc phân tách rõ 4 tầng: Client Web (React 19 / Three.js WebGL / 6 Zustand Stores) ↔ Backend 22 Serverless APIs (Zod + HTTP-Only Auth) ↔ AI Layer (6 AI đa phương thức) ↔ Aiven PostgreSQL + CDN 23 model .glb kèm cơ chế Auto-Fallback 0ms.
-->

---
transition: depth-3d
---

<!-- SLIDE 06: CÔNG NGHỆ SỬ DỤNG (TECH STACK — GLASSMORPHISM GRID) -->
<div class="space-y-4">
  <div>
    <div class="flex items-center gap-2.5 mb-2">
      <div class="inline-flex items-center gap-2 px-3 py-0.5 rounded-full bg-[#071322]/85 border border-[#00E5FF]/30 text-[10px] font-bold tracking-[0.14em] uppercase text-cyan-200">
        <span class="w-1.5 h-1.5 rounded-full bg-[#00E5FF] shadow-[0_0_8px_#00E5FF]" />
        <span>06 · Công nghệ sử dụng (Tech Stack)</span>
      </div>
      <span class="hud-leader-line w-16" />
    </div>
    <h2 class="!text-[2.0rem] !leading-[1.1] font-black tracking-[-0.03em]" style="font-family: 'Montserrat', sans-serif; font-weight: 900;">
      <span class="metallic-3d">Lựa chọn công nghệ tối ưu cho </span><span class="cyan-outer-glow">hiệu năng &amp; mở rộng.</span>
    </h2>
  </div>
  <div class="grid grid-cols-3 gap-4 items-stretch">
    <TiltSpotlightCard>
      <div class="p-4 space-y-2.5 h-full">
        <div class="text-[10px] font-mono font-bold tracking-widest text-[#00E5FF] uppercase">01 · Frontend &amp; 3D WebGL</div>
        <div class="space-y-2 text-xs">
          <div class="rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2">
            <div class="font-extrabold text-white">Next.js 16 + React 19 + TS</div>
            <div class="text-[10.5px] text-slate-400 mt-0.5">SSR/Code-splitting 26 module &amp; Strict typing.</div>
          </div>
          <div class="rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2">
            <div class="font-extrabold text-white">Three.js · R3F · Drei</div>
            <div class="text-[10.5px] text-slate-400 mt-0.5">Kết xuất <span class="whitespace-nowrap">WebGL 3D</span> trực tiếp trên trình duyệt.</div>
          </div>
          <div class="rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2">
            <div class="font-extrabold text-white">Zustand (6 Stores) + Tailwind</div>
            <div class="text-[10.5px] text-slate-400 mt-0.5">Cách ly state UI, giữ Canvas 3D mượt 60fps.</div>
          </div>
        </div>
      </div>
    </TiltSpotlightCard>
    <TiltSpotlightCard>
      <div class="p-4 space-y-2.5 h-full">
        <div class="text-[10px] font-mono font-bold tracking-widest text-[#38BDF8] uppercase">02 · Backend &amp; API</div>
        <div class="space-y-2 text-xs">
          <div class="rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2">
            <div class="font-extrabold text-white">22 Serverless Route Handlers</div>
            <div class="text-[10.5px] text-slate-400 mt-0.5">Triển khai Vercel tự động mở rộng tải cao.</div>
          </div>
          <div class="rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2">
            <div class="font-extrabold text-white">Prisma ORM + Zod Guard</div>
            <div class="text-[10.5px] text-slate-400 mt-0.5">Truy vấn an toàn kiểu &amp; kiểm soát đầu vào.</div>
          </div>
          <div class="rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2">
            <div class="font-extrabold text-white">HTTP-Only Auth + Vitest</div>
            <div class="text-[10.5px] text-slate-400 mt-0.5">Bảo vệ 8 API quản trị NOC &amp; 31 ca test tự động.</div>
          </div>
        </div>
      </div>
    </TiltSpotlightCard>
    <TiltSpotlightCard>
      <div class="p-4 space-y-2.5 h-full">
        <div class="text-[10px] font-mono font-bold tracking-widest text-[#00E5FF] uppercase">03 · AI &amp; Dữ liệu Không gian</div>
        <div class="space-y-2 text-xs">
          <div class="rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2">
            <div class="font-extrabold text-white">Vercel AI SDK · Groq · Gemini</div>
            <div class="text-[10.5px] text-slate-400 mt-0.5">Hybrid 3 lớp: 0-Token → LLM → 6-Key Vision.</div>
          </div>
          <div class="rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2">
            <div class="font-extrabold text-white">Aiven PostgreSQL (7 Bảng)</div>
            <div class="text-[10.5px] text-slate-400 mt-0.5">Ghép tuyến 2 chặng giảm lưu trữ O(Q+R).</div>
          </div>
          <div class="rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2">
            <div class="font-extrabold text-white">glTF-Transform · Meshopt/Draco</div>
            <div class="text-[10.5px] text-slate-400 mt-0.5">Nén 6 tòa CS1 từ 449 MB xuống còn ~4.0 MB.</div>
          </div>
        </div>
      </div>
    </TiltSpotlightCard>
  </div>
</div>

<div class="deck-footer">
  <span>3DMapUTH · Stack Công nghệ hiện đại, chuẩn hóa TypeScript 100%</span>
  <span>06 / 12</span>
</div>

<!--
[04:30 - 05:15] SLIDE 06 — CÔNG NGHỆ SỬ DỤNG (TECH STACK)
- Lời thoại: Toàn bộ stack được chọn có chủ đích: Next.js 16 + Three.js + 6 Zustand stores để giữ WebGL 60fps; 22 Serverless APIs + Prisma + Zod + HTTP-Only Auth để mở rộng và an toàn; cùng Hybrid AI (Groq + Gemini 6-Key Pool), Aiven PostgreSQL O(Q+R) và pipeline glTF-Transform nén 3D giảm 99.1%.
-->

---
transition: depth-3d
---

<!-- SLIDE 07: ĐIỂM NHẤN KỸ THUẬT 1 — DẪN ĐƯỜNG LIÊN HOÀN 3D → 2D -->
<div class="space-y-3">
  <div>
    <div class="flex items-center gap-2.5 mb-1.5">
      <div class="inline-flex items-center gap-2 px-3 py-0.5 rounded-full bg-[#071322]/85 border border-[#00E5FF]/30 text-[10px] font-bold tracking-[0.14em] uppercase text-cyan-200">
        <span class="w-1.5 h-1.5 rounded-full bg-[#00E5FF] shadow-[0_0_8px_#00E5FF]" />
        <span>07 · Điểm nhấn kỹ thuật 1</span>
      </div>
      <span class="hud-leader-line w-16" />
    </div>
    <h2 class="!text-[1.9rem] !leading-[1.1] font-black tracking-[-0.03em]" style="font-family: 'Montserrat', sans-serif; font-weight: 900;">
      <span class="metallic-3d">Dẫn đường liên hoàn </span><span class="cyan-outer-glow whitespace-nowrap">3D → Cổng → 2D.</span>
    </h2>
  </div>
  <HybridRouteVisual />
</div>

<div class="deck-footer">
  <span>3DMapUTH · Bấm chọn từng Chặng (01 → 02 → 03) để xem luồng chuyển tiếp thực tế</span>
  <span>07 / 12</span>
</div>

<!--
[05:15 - 06:10] SLIDE 07 — ĐIỂM NHẤN KỸ THUẬT 1: DẪN ĐƯỜNG LIÊN HOÀN 3D → 2D
- [THAO TÁC]: Bấm lần lượt Chặng 01 (3D ngoài trời) → Chặng 02 (Chọn cổng) → Chặng 03 (2D từng tầng).
- Lời thoại: Điểm nhấn kỹ thuật đầu tiên là mạch dẫn đường liền khối 3 chặng: (1) Hiệu chuẩn Affine 2D ánh xạ GPS thực lên sa bàn 3D và chạy A* qua 12 cổng CS1; (2) Tự động gợi ý cổng gần phòng đích nhất; (3) Mở thẳng bản đồ 2D đúng tầng kèm đếm bước PDR, hút tim hành lang và chốt biển phòng 0.0m.
-->

---
transition: depth-3d
---

<!-- SLIDE 08: ĐIỂM NHẤN KỸ THUẬT 2 — TỐI ƯU WEBGL & AI KHÔNG GIAN -->
<div class="space-y-3">
  <div>
    <div class="flex items-center gap-2.5 mb-1.5">
      <div class="inline-flex items-center gap-2 px-3 py-0.5 rounded-full bg-[#071322]/85 border border-[#00E5FF]/30 text-[10px] font-bold tracking-[0.14em] uppercase text-cyan-200">
        <span class="w-1.5 h-1.5 rounded-full bg-[#00E5FF] shadow-[0_0_8px_#00E5FF]" />
        <span>08 · Điểm nhấn kỹ thuật 2</span>
      </div>
      <span class="hud-leader-line w-16" />
    </div>
    <h2 class="!text-[1.85rem] !leading-[1.1] font-black tracking-[-0.03em]" style="font-family: 'Montserrat', sans-serif; font-weight: 900;">
      <span class="metallic-3d">Tối ưu </span><span class="cyan-outer-glow whitespace-nowrap">WebGL 60fps</span><span class="metallic-3d"> &amp; Trợ lý AI không gian.</span>
    </h2>
  </div>
  <div class="grid grid-cols-12 gap-4 items-stretch">
    <div class="col-span-6 flex flex-col justify-between gap-2.5">
      <ModelOptimizationChart />
      <div class="hud-glass-pill rounded-2xl px-3.5 py-2.5 flex items-center justify-between text-[11px]">
        <span class="text-slate-300"><strong class="text-white">Lazy-load 26 module</strong> (ssr: false) · Cache <code>useGLTF</code></span>
        <span class="font-mono font-bold text-[#00E5FF] whitespace-nowrap">pixelRatio ≤ 2</span>
      </div>
    </div>
    <div class="col-span-6 flex flex-col justify-between gap-2.5">
      <TiltSpotlightCard>
        <div class="px-4 py-3 border-l-2 border-l-[#00E5FF]">
          <div class="flex justify-between text-[10px] font-mono font-bold">
            <span class="text-[#00E5FF]">TẦNG 1 · FAST-PATH (0 TOKEN)</span>
            <span class="text-slate-400">&lt; 15ms</span>
          </div>
          <div class="text-[13px] font-extrabold text-white mt-0.5">Khớp mã phòng tức thời bằng <code>roomMatcher.ts</code></div>
          <div class="text-[11px] text-slate-300 mt-0.5 leading-snug">Bắt trực tiếp truy vấn phổ biến (<em>"đến C010"</em>, <em>"tìm WC"</em>) ngay tại chỗ không tốn token LLM.</div>
        </div>
      </TiltSpotlightCard>
      <TiltSpotlightCard>
        <div class="px-4 py-3 border-l-2 border-l-[#38BDF8]">
          <div class="flex justify-between text-[10px] font-mono font-bold">
            <span class="text-[#38BDF8]">TẦNG 2 · TOOL CALLING &amp; SWARM UI</span>
            <span class="text-slate-400">Groq + AI SDK</span>
          </div>
          <div class="text-[13px] font-extrabold text-white mt-0.5">Hiểu tiếng Việt &amp; Tự điều khiển giao diện</div>
          <div class="text-[11px] text-slate-300 mt-0.5 leading-snug">Sinh lệnh JSON bám mốc DOM <code>data-swarm-target</code> để bay camera 3D và vẽ đường tự động.</div>
        </div>
      </TiltSpotlightCard>
      <TiltSpotlightCard>
        <div class="px-4 py-3 border-l-2 border-l-sky-300">
          <div class="flex justify-between text-[10px] font-mono font-bold">
            <span class="text-sky-300">TẦNG 3 · MULTIMODAL VISION</span>
            <span class="text-slate-400">Gemini 6-Key Pool</span>
          </div>
          <div class="text-[13px] font-extrabold text-white mt-0.5">Xoay vòng 6 khóa API chống Rate-Limit</div>
          <div class="text-[11px] text-slate-300 mt-0.5 leading-snug">Đọc ảnh Thời khóa biểu, Bảng điểm GPA, nhận diện hành lang <em>Where-Am-I</em> &amp; bản vẽ 2D.</div>
        </div>
      </TiltSpotlightCard>
    </div>
  </div>
</div>

<div class="deck-footer">
  <span>3DMapUTH · Kỹ thuật Nén 3D WebGL (-99.1%) &amp; Kiến trúc Hybrid AI 3 Lớp</span>
  <span>08 / 12</span>
</div>

<!--
[06:10 - 07:10] SLIDE 08 — ĐIỂM NHẤN KỸ THUẬT 2: TỐI ƯU WEBGL & AI KHÔNG GIAN
- Lời thoại: Bên trái là pipeline nén 23 model .glb — riêng 6 tòa CS1 giảm từ 449.6 MB xuống chỉ còn ~4.0 MB (-99.1%), kết hợp lazy-load 26 module và 6 Zustand stores để chạy mượt 60fps trên 4G. Bên phải là kiến trúc Hybrid AI 3 lớp: Fast-Path 0-Token <15ms → Groq Tool Calling tự lái UI → Gemini 6-Key Pool đọc ảnh đa phương thức.
-->

---
transition: flip-3d
---

<!-- SLIDE 09: DEMO SẢN PHẨM TRỰC TIẾP (4-STEP INTERACTIVE STEPPER) -->
<div class="space-y-3">
  <div>
    <div class="flex items-center gap-2.5 mb-1.5">
      <div class="inline-flex items-center gap-2 px-3 py-0.5 rounded-full bg-[#071322]/85 border border-[#00E5FF]/30 text-[10px] font-bold tracking-[0.14em] uppercase text-cyan-200">
        <span class="w-1.5 h-1.5 rounded-full bg-[#00E5FF] shadow-[0_0_8px_#00E5FF] animate-pulse" />
        <span>09 · Demo sản phẩm trực tiếp</span>
      </div>
      <span class="hud-leader-line w-16" />
    </div>
    <h2 class="!text-[1.85rem] !leading-[1.1] font-black tracking-[-0.03em]" style="font-family: 'Montserrat', sans-serif; font-weight: 900;">
      <span class="metallic-3d">Kịch bản trải nghiệm 4 bước tại </span><span class="cyan-outer-glow">3-d-map-uth.vercel.app</span>
    </h2>
  </div>
  <LiveDemoStepper />
</div>

<div class="deck-footer">
  <span>3DMapUTH · Bấm qua 4 bước Stepper hoặc nhấn “Mở Live Web App ↗” để trình diễn trực tiếp</span>
  <span>09 / 12</span>
</div>

<!--
[07:10 - 08:30] SLIDE 09 — DEMO SẢN PHẨM TRỰC TIẾP
- [THAO TÁC]: Bấm qua 4 bước 01 → 02 → 03 → 04 để giới thiệu nhanh kịch bản, hoặc bấm trực tiếp nút "Mở Live Web App ↗" để demo live 2-3 phút trên trình duyệt thật.
- Lời thoại: Đây là kịch bản trải nghiệm 4 bước khép kín trên bản triển khai thực tế tại 3-d-map-uth.vercel.app: Khám phá 3D → Tìm phòng bằng AI → Dẫn đường tới đúng cổng → Xem mặt bằng 2D trên cả Desktop và Mobile 375px.
-->

---
transition: depth-3d
---

<!-- SLIDE 10: KIỂM THỬ & ĐÁNH GIÁ HIỆU NĂNG (ANIMATED CHARTS & COUNT-UP) -->
<div class="space-y-4">
  <div>
    <div class="flex items-center gap-2.5 mb-1.5">
      <div class="inline-flex items-center gap-2 px-3 py-0.5 rounded-full bg-[#071322]/85 border border-[#00E5FF]/30 text-[10px] font-bold tracking-[0.14em] uppercase text-cyan-200">
        <span class="w-1.5 h-1.5 rounded-full bg-[#00E5FF] shadow-[0_0_8px_#00E5FF]" />
        <span>10 · Kiểm thử &amp; Đánh giá hiệu năng</span>
      </div>
      <span class="hud-leader-line w-16" />
    </div>
    <h2 class="!text-[1.95rem] !leading-[1.1] font-black tracking-[-0.03em]" style="font-family: 'Montserrat', sans-serif; font-weight: 900;">
      <span class="metallic-3d">Chất lượng kỹ thuật </span><span class="cyan-outer-glow">kiểm chứng bằng số liệu thật.</span>
    </h2>
  </div>
  <div class="hud-glass-pill rounded-3xl grid grid-cols-4 gap-2 p-2 relative">
    <span class="hud-plus top-2 left-2.5">+</span>
    <span class="hud-plus top-2 right-2.5">+</span>
    <AnimatedDonutMetric :percent="100" value-label="31/31" title="Test Cases Pass" subtitle="28 Vitest · 3 Playwright" color="#00E5FF" />
    <AnimatedDonutMetric :percent="96" value-label="96/100" title="Lighthouse Perf" subtitle="First Load &lt;2s trên 4G" color="#38BDF8" />
    <AnimatedDonutMetric :percent="95" value-label="&lt;15ms" title="AI Fast-Path" subtitle="API trung bình ~120ms" color="#7DD3FC" />
    <AnimatedDonutMetric :percent="100" value-label="60 fps" title="WebGL Ổn định" subtitle="Nén -99.1% · pixelRatio ≤2" color="#00E5FF" />
  </div>
  <div class="grid grid-cols-4 gap-3.5">
    <TiltSpotlightCard>
      <div class="p-3.5 text-center">
        <div class="text-3xl font-black text-white"><AnimatedCounter :target="300" /></div>
        <div class="text-[11px] font-bold text-[#00E5FF] mt-0.5">Phòng CS1 &amp; CS3</div>
        <div class="text-[10px] text-slate-400">Đồng bộ Aiven DB 100%</div>
      </div>
    </TiltSpotlightCard>
    <TiltSpotlightCard>
      <div class="p-3.5 text-center">
        <div class="text-3xl font-black text-white"><AnimatedCounter :target="32" />/32</div>
        <div class="text-[11px] font-bold text-[#38BDF8] mt-0.5">Next.js Build OK</div>
        <div class="text-[10px] text-slate-400">0 lỗi TypeScript / ESLint</div>
      </div>
    </TiltSpotlightCard>
    <TiltSpotlightCard>
      <div class="p-3.5 text-center">
        <div class="text-3xl font-black text-[#00E5FF]">0 ms</div>
        <div class="text-[11px] font-bold text-white mt-0.5">Auto-Fallback DB</div>
        <div class="text-[10px] text-slate-400">Không sập khi mất mạng</div>
      </div>
    </TiltSpotlightCard>
    <TiltSpotlightCard>
      <div class="p-3.5 text-center">
        <div class="text-3xl font-black text-[#00E5FF]">0 px</div>
        <div class="text-[11px] font-bold text-white mt-0.5">Mobile UI Overlap</div>
        <div class="text-[10px] text-slate-400">Playwright @ 375×812px</div>
      </div>
    </TiltSpotlightCard>
  </div>
</div>

<div class="deck-footer">
  <span>3DMapUTH · Kiểm thử Tự động (Vitest + Playwright E2E) &amp; Kiểm chứng Thực địa 8/12/2026</span>
  <span>10 / 12</span>
</div>

<!--
[08:30 - 09:20] SLIDE 10 — KIỂM THỬ & ĐÁNH GIÁ HIỆU NĂNG
- [THAO TÁC]: Dừng 2 giây cho 4 vòng tròn donut và bộ đếm số liệu hoàn tất chuyển động.
- Lời thoại: Hệ thống đạt 31/31 test case tự động PASS (gồm cả kiểm thử thực địa 8/12 và kiểm chứng không chồng lấn trên mobile 375px), điểm hiệu năng cao, phản hồi AI Fast-Path dưới 15ms, giữ vững 60fps WebGL và biên dịch sạch 32/32 routes Next.js.
-->

---
transition: depth-3d
---

<!-- SLIDE 11: KẾT LUẬN & HƯỚNG PHÁT TRIỂN (2 CỘT) -->
<div class="space-y-4">
  <div>
    <div class="flex items-center gap-2.5 mb-2">
      <div class="inline-flex items-center gap-2 px-3 py-0.5 rounded-full bg-[#071322]/85 border border-[#00E5FF]/30 text-[10px] font-bold tracking-[0.14em] uppercase text-cyan-200">
        <span class="w-1.5 h-1.5 rounded-full bg-[#00E5FF] shadow-[0_0_8px_#00E5FF]" />
        <span>11 · Kết luận &amp; Hướng phát triển</span>
      </div>
      <span class="hud-leader-line w-16" />
    </div>
    <h2 class="!text-[2.0rem] !leading-[1.1] font-black tracking-[-0.03em]" style="font-family: 'Montserrat', sans-serif; font-weight: 900;">
      <span class="metallic-3d">Hoàn thành mục tiêu &amp; </span><span class="cyan-outer-glow">Sẵn sàng mở rộng.</span>
    </h2>
  </div>
  <div class="grid grid-cols-2 gap-5 items-stretch">
    <TiltSpotlightCard>
      <div class="p-5 space-y-3 h-full">
        <div class="text-[10.5px] font-mono font-bold tracking-widest text-[#00E5FF] uppercase">01 · Kết quả đạt được</div>
        <div class="text-base font-extrabold text-white">Đáp ứng 100% mục tiêu đề tài &amp; triển khai thực tế</div>
        <div class="space-y-2.5 text-xs text-slate-200 pt-1">
          <div class="flex items-start gap-2.5">
            <span class="w-5 h-5 rounded-full bg-[#00E5FF]/18 border border-[#00E5FF]/50 text-[#00E5FF] text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">✓</span>
            <span>Hoàn thiện bản đồ <strong class="text-white whitespace-nowrap">WebGL 3D</strong> &amp; dẫn đường <strong class="text-white whitespace-nowrap">3D → 2D</strong> cho 300 phòng CS1 &amp; CS3, triển khai trực tuyến tại <code>3-d-map-uth.vercel.app</code>.</span>
          </div>
          <div class="flex items-start gap-2.5">
            <span class="w-5 h-5 rounded-full bg-[#00E5FF]/18 border border-[#00E5FF]/50 text-[#00E5FF] text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">✓</span>
            <span>Tối ưu 23 model <code>.glb</code> giảm <strong class="text-[#00E5FF]">99.1%</strong> dung lượng, giữ mượt 60fps &amp; 0px chồng lấn trên di động 375px.</span>
          </div>
          <div class="flex items-start gap-2.5">
            <span class="w-5 h-5 rounded-full bg-[#00E5FF]/18 border border-[#00E5FF]/50 text-[#00E5FF] text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">✓</span>
            <span>Tích hợp 6 AI đa phương thức (Swarm Cursor), cổng quản trị NOC <code>/admin</code> và 31/31 bài kiểm thử tự động PASS.</span>
          </div>
        </div>
      </div>
    </TiltSpotlightCard>
    <TiltSpotlightCard>
      <div class="p-5 space-y-3 h-full">
        <div class="text-[10.5px] font-mono font-bold tracking-widest text-[#38BDF8] uppercase">02 · Hạn chế &amp; Hướng nâng cấp</div>
        <div class="text-base font-extrabold text-white">Lộ trình phát triển phiên bản tiếp theo</div>
        <div class="space-y-2 text-xs">
          <div class="rounded-xl bg-white/[0.04] border border-white/10 p-3">
            <div class="font-extrabold text-white">Định vị thời gian thực nâng cao</div>
            <div class="text-[11px] text-slate-300 mt-0.5">Kết hợp WebXR AR Core bám mặt sàn &amp; Wi-Fi RTT giúp giảm thêm sai số PDR trong hành lang dài.</div>
          </div>
          <div class="rounded-xl bg-white/[0.04] border border-white/10 p-3">
            <div class="font-extrabold text-white">Mở rộng quy mô toàn trường</div>
            <div class="text-[11px] text-slate-300 mt-0.5">Nhân rộng số hóa Cơ sở 2 và đồng bộ SSO lịch học cá nhân theo MSSV của sinh viên UTH.</div>
          </div>
          <div class="rounded-xl bg-white/[0.04] border border-white/10 p-3">
            <div class="font-extrabold text-white">Tương tác giọng nói (STT / TTS)</div>
            <div class="text-[11px] text-slate-300 mt-0.5">Hỗ trợ hỏi đường bằng giọng nói tiếng Việt và đọc chỉ dẫn rảnh tay khi đang di chuyển.</div>
          </div>
        </div>
      </div>
    </TiltSpotlightCard>
  </div>
</div>

<div class="deck-footer">
  <span>3DMapUTH · Tổng kết Kết quả &amp; Định hướng Phát triển</span>
  <span>11 / 12</span>
</div>

<!--
[09:20 - 10:15] SLIDE 11 — KẾT LUẬN & HƯỚNG PHÁT TRIỂN
- Lời thoại: Đối chiếu mục tiêu đề ra, nhóm đã hoàn thiện trọn vẹn sản phẩm triển khai thực tế với hiệu năng và độ tin cậy kiểm chứng. Về hạn chế và hướng nâng cấp, nhóm định hướng tích hợp định vị thời gian thực nâng cao (WebXR), mở rộng sang Cơ sở 2 kèm SSO lịch học, và bổ sung trợ lý giọng nói STT/TTS rảnh tay.
-->

---
transition: flip-3d
---

<!-- SLIDE 12: CẢM ƠN & Q&A (MÃ QR LỚN PHÁT SÁNG TRẢI NGHIỆM TRỰC TIẾP) -->
<div class="absolute inset-0 overflow-hidden">
  <img src="/images/keynote-indoor-beam.jpg" alt="3DMapUTH Closing" class="w-full h-full object-cover opacity-42 animate-ken-burns" />
  <div class="absolute inset-0 bg-gradient-to-r from-[#070D14] via-[#091423]/84 to-[#0B192C]/72" />
  <div class="absolute inset-0 bg-[radial-gradient(circle_at_76%_50%,rgba(0,229,255,0.22),transparent_52%)]" />
</div>
<div class="pointer-events-none absolute -bottom-2 -left-2 z-20 w-24 h-20 border-l-2 border-b-2 border-[#00E5FF]/30 rounded-bl-3xl" />

<div class="relative z-10 h-full grid grid-cols-12 gap-7 items-center">
  <div class="col-span-7 space-y-5">
    <div class="flex items-center gap-2.5">
      <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#071322]/85 border border-[#00E5FF]/32 text-[10px] font-bold tracking-[0.14em] uppercase text-cyan-200">
        <span class="w-1.5 h-1.5 rounded-full bg-[#00E5FF] shadow-[0_0_8px_#00E5FF] animate-pulse" />
        <span>12 · Q&amp;A &amp; Trải nghiệm trực tiếp</span>
      </div>
      <span class="hud-leader-line w-16" />
    </div>
    <h2 v-motion :initial="{ opacity: 0, y: 20 }" :enter="{ opacity: 1, y: 0, transition: { duration: 600 } }" class="!text-[3.25rem] !leading-[1.08] font-black tracking-[-0.03em]" style="font-family: 'Montserrat', sans-serif; font-weight: 900;">
      <span class="metallic-3d">Cảm ơn Quý Thầy Cô </span><span class="cyan-outer-glow">đã lắng nghe!</span>
    </h2>
    <div class="text-[15px] text-slate-300 leading-relaxed max-w-xl">
      Nhóm rất mong nhận được những ý kiến đóng góp và câu hỏi phản biện từ Quý Thầy Cô Hội đồng để tiếp tục hoàn thiện <strong class="text-white">3DMapUTH</strong>.
    </div>
    <div class="hud-glass-pill rounded-2xl px-4 py-3 space-y-1 text-xs max-w-lg">
      <span class="hud-plus top-1.5 right-2">+</span>
      <div class="text-white font-extrabold">Nhóm phát triển 3DMapUTH · Trung tâm Thông tin – Thư viện (UTH)</div>
      <div class="text-slate-300">GVHD: <strong class="text-cyan-200">ThS. Đặng Nhân Cách</strong> · Nhóm trưởng: <strong class="text-white">Huỳnh Phong Đạt</strong></div>
      <div class="font-mono text-[11px] text-[#00E5FF] pt-0.5">https://3-d-map-uth.vercel.app · github.com/ptdat30/3DMapUTH</div>
    </div>
  </div>
  <div class="col-span-5 flex flex-col items-center justify-center">
    <div class="hud-glass-pill rounded-3xl p-5 flex flex-col items-center gap-3 shadow-[0_0_50px_-10px_rgba(0,229,255,0.4)] border-[#00E5FF]/45">
      <span class="hud-plus top-2 left-2.5">+</span>
      <span class="hud-plus top-2 right-2.5">+</span>
      <span class="hud-plus bottom-2 left-2.5">+</span>
      <span class="hud-plus bottom-2 right-2.5">+</span>
      <div class="text-[10.5px] font-mono font-bold uppercase tracking-widest text-[#00E5FF]">
        Quét trải nghiệm trực tiếp
      </div>
      <div class="p-3 rounded-2xl bg-white shadow-[0_0_28px_rgba(0,229,255,0.35)]">
        <img src="/images/qr-3dmaputh.svg" alt="QR Code 3DMapUTH" class="w-44 h-44 block" />
      </div>
      <div class="text-center">
        <div class="text-xs font-extrabold text-white">3-d-map-uth.vercel.app</div>
        <div class="text-[10px] text-slate-400 mt-0.5">Mở ngay trên điện thoại · Không cần cài app</div>
      </div>
    </div>
  </div>
</div>

<!--
[10:15 - 10:45] SLIDE 12 — CẢM ƠN & Q&A
- [THAO TÁC]: Mời Quý Thầy Cô quét trực tiếp mã QR lớn bên phải để trải nghiệm 3DMapUTH trên điện thoại của mình!
- Lời thoại: Em xin trân trọng cảm ơn Quý Thầy Cô trong Hội đồng đã lắng nghe. Quý Thầy Cô có thể quét trực tiếp mã QR trên màn hình để trải nghiệm ngay 3DMapUTH trên điện thoại. Em xin sẵn sàng lắng nghe câu hỏi phản biện từ Hội đồng ạ!
-->
