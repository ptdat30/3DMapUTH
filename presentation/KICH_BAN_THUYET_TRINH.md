# KỊCH BẢN & LỜI THOẠI THUYẾT TRÌNH BẢO VỆ ĐỒ ÁN 3DMAPUTH (BẢN 12 SLIDES)

- **Bộ slide sử dụng:** `presentation/slides.md` (**12 slide bảo vệ đồ án** phong cách Cinematic HUD + Dark 3D Glassmorphism trên Slidev v53 + Three.js WebGL)
- **Thời lượng chuẩn:** **10–11 phút** trình bày slide + **2–3 phút** Live Demo trực tiếp tại [https://3-d-map-uth.vercel.app](https://3-d-map-uth.vercel.app)
- **Phím tắt điều khiển khi bảo vệ:**
  - `←` / `→` / `Space` / Cuộn chuột: Chuyển slide mượt kiểu Morph/Parallax
  - `G`: Mở nhanh **lưới xem toàn bộ 12 slide** (Slide Overview) — cực tiện khi Hội đồng hỏi quay lại một slide bất kỳ
  - `P`: Mở **Presenter Mode** (hiện lời thoại & đồng hồ đếm giờ trên màn hình laptop)
  - Nút `⛶` góc dưới phải: Bật/tắt **Fullscreen** 16:9

---

## BẢNG PHÂN BỔ THỜI LƯỢNG (12 PHÚT CHUẨN BẢO VỆ)

| Chặng | Slide | Nội dung trọng tâm | Thời lượng |
| --- | :---: | --- | :---: |
| 1. Mở đầu & Đặt vấn đề | Slide 01 – 03 | Hero 3D WebGL, 3 Pain Points, Mục tiêu & Phạm vi CS1–CS3 | 2 phút 45 giây |
| 2. Giải pháp & Kiến trúc | Slide 04 – 06 | So sánh Google Maps, Kiến trúc 4 tầng Auto-Fallback, Tech Stack | 2 phút 30 giây |
| 3. Điểm nhấn Kỹ thuật | Slide 07 – 08 | Dẫn đường liên hoàn `3D → Cổng → 2D`, Nén 3D `-99.1%` & Hybrid AI 3 lớp | 1 phút 55 giây |
| 4. Live Demo & Kiểm thử | Slide 09 – 10 | 4 bước Demo trực tiếp tại `3-d-map-uth.vercel.app`, Biểu đồ Kiểm thử & Hiệu năng | 3 phút 00 giây |
| 5. Kết luận & Q&A | Slide 11 – 12 | Kết quả vs Mục tiêu, Hướng phát triển & Quét QR trải nghiệm trực tiếp | 1 phút 30 giây |

---

## LỜI THOẠI CHI TIẾT TỪNG SLIDE (01 → 12)

### SLIDE 01 — Trang bìa (Hero 3D) *(~1 phút)*
> **[THAO TÁC]:** Kéo xoay nhẹ mô hình **Tòa A** (mới nhất 1.13 MB) 360°, sau đó bấm nút kính **`Tòa B`** để Hội đồng thấy 3D WebGL chạy trực tiếp trên trình duyệt.

"Em xin kính chào Quý Thầy Cô trong Hội đồng. Em đại diện cho Nhóm phát triển 3DMapUTH gồm 7 sinh viên thực hiện dưới sự hướng dẫn của **ThS. Đặng Nhân Cách**, xin trình bày đồ án **3DMapUTH** — Hệ thống bản đồ số **3D WebGL**, dẫn đường liên hoàn **3D → 2D** và trợ lý **AI không gian** cho Trường Đại học Giao thông Vận tải TP.HCM (UTH).

Ngay trên trang bìa là mô hình 3D thật của Tòa A và Tòa B đang chạy trực tiếp bằng WebGL. Hiện hệ thống đã số hóa **300 phòng CS1 & CS3**, **23 model 3D `.glb`** và **22 API** gồm **6 AI đa phương thức**."

---

### SLIDE 02 — Đặt vấn đề (Pain Points) *(~55 giây)*
"Bài toán bắt nguồn từ một thực tế quen thuộc: **Google Maps dừng lại ở cổng trường.**
1. **Khuôn viên rộng, nhiều dãy nhà:** UTH có 11 tòa nhà ở CS1 (6 tòa A–F, nhiều khối chữ L) và CS3 (5 tòa H–L) với 300 phòng đan xen.
2. **Tân sinh viên & khách khó tìm phòng:** Ngay khi bước vào hành lang bê tông, sai số GPS tăng từ **±3m** lên **±25m** và mất hoàn toàn thông tin tầng.
3. **Bản đồ tĩnh thiếu trực quan:** Sơ đồ giấy/ảnh 2D không chỉ đường tới đúng cổng tòa nhà gần phòng đích nhất."

---

### SLIDE 03 — Mục tiêu & Phạm vi đề tài *(~50 giây)*
"Đề tài hướng đến **3 mục tiêu cốt lõi**: trực quan hóa khuôn viên bằng WebGL 3D mượt 60fps, dẫn đường liền mạch `3D → 2D` từ ngoài sân vào tới đúng cửa phòng, và tích hợp trợ lý AI không gian tiếng Việt.

Về **phạm vi triển khai**, hệ thống phủ trọn **2 cơ sở CS1 & CS3 (300 phòng, đủ WC 6 tòa CS1)**, chạy trực tiếp dạng **Web PWA không cần cài app** và đạt **0 đồng chi phí phần cứng Bluetooth Beacon**, kèm cổng quản trị Digital Twin NOC `/admin`."

---

### SLIDE 04 — Khảo sát & So sánh giải pháp *(~50 giây)*
"Đặt cạnh Google Maps và bản đồ tĩnh truyền thống trên 5 tiêu chí: Google Maps mạnh ngoài đường phố nhưng dừng ở cổng trường và không chọn được cổng gần phòng đích; bản đồ giấy không tương tác và khó cập nhật. **3DMapUTH** giải quyết trọn vẹn cả 5 tiêu chí: 23 model 3D chi tiết, dẫn đường `3D → 2D` từng tầng, 6 AI đa phương thức, đồ thị A\* 12 cổng và tải nhẹ ~4MB trên web."

---

### SLIDE 05 — Kiến trúc tổng quan hệ thống *(~55 giây)*
> **[THAO TÁC QUAN TRỌNG]:** Bấm nút **`⚡ Thử ngắt DB → Auto-Fallback`** ở góc trên phải để Hội đồng thấy luồng dữ liệu lập tức chuyển từ nhánh Cyan sang nhánh Amber (*In-Memory Graph · 0ms Downtime*).

"Hệ thống tổ chức theo **4 tầng tách biệt**:
- **Client Web:** React 19, Next.js 16, Three.js WebGL và 6 Atomic Zustand Stores tách UI khỏi Canvas 3D.
- **Backend API:** 22 Serverless Route Handlers có Zod Guard và xác thực HTTP-Only Cookie.
- **AI Layer:** 6 AI đa phương thức chạy 3 tầng (0-Token Fast-Path, Groq Swarm UI, Gemini 6-Key Vision).
- **Database & Asset Storage:** Aiven PostgreSQL (7 bảng ghép tuyến `O(Q+R)`) cùng CDN `.glb`. Khi DB bị gián đoạn *(bấm nút thử)*, hệ thống tự chuyển sang **In-Memory Graph** với **0ms downtime**."

---

### SLIDE 06 — Công nghệ sử dụng (Tech Stack) *(~45 giây)*
"Mỗi công nghệ được chọn theo lý do kỹ thuật rõ ràng: Next.js 16 + Three.js + Zustand để tách code 26 phân hệ và giữ WebGL 60fps; 22 Serverless APIs + Prisma + Zod + Vitest để bảo mật và dễ mở rộng; kết hợp Vercel AI SDK (Groq/Gemini), Aiven PostgreSQL và `glTF-Transform` nén mô hình 3D giảm 99.1%."

---

### SLIDE 07 — Điểm nhấn kỹ thuật 1: Dẫn đường liên hoàn `3D → 2D` *(~55 giây)*
> **[THAO TÁC]:** Bấm lần lượt **Chặng 01 → Chặng 02 → Chặng 03** bên trái để hình ảnh thực tế bên phải chuyển theo.

"Điểm nhấn kỹ thuật thứ nhất là mạch dẫn đường liền khối 3 chặng:
- **Chặng 01 (3D Ngoài trời):** Hiệu chuẩn ma trận Affine 2D từ các điểm khống chế GCP để khớp GPS thực lên sa bàn 3D, chạy **A\*** trên đồ thị **12 cổng CS1**.
- **Chặng 02 (Chọn cổng tối ưu):** Smart Gate Picker tự gợi ý lối vào gần phòng đích nhất (ví dụ Cổng 3 Tòa C cho `C010`).
- **Chặng 03 (2D Trong nhà & PDR):** Chuyển mượt vào mặt bằng 2D đúng tầng, kết hợp đếm bước chân PDR, hút tim hành lang và **Chốt biển phòng 0.0m** mà không cần lắp Beacon."

---

### SLIDE 08 — Điểm nhấn kỹ thuật 2: Tối ưu WebGL & AI không gian *(~1 phút)*
"Điểm nhấn thứ hai nằm ở hiệu năng 3D và trí tuệ nhân tạo:
- **Bên trái (Tối ưu WebGL):** Pipeline `glTF-Transform` (Meshopt/Draco) nén 6 tòa CS1 từ **449.6 MB xuống chỉ còn ~4.0 MB (-99.1%)**, kết hợp lazy-load 26 module (`ssr: false`), cache `useGLTF` và giới hạn `pixelRatio ≤ 2` để điện thoại không nóng máy.
- **Bên phải (AI không gian 3 lớp):** Tầng 1 `roomMatcher.ts` khớp phòng phổ biến trong **< 15ms với 0 token**; Tầng 2 Groq hiểu tiếng Việt tự nhiên và sinh Tool Call bám `data-swarm-target` để AI tự điều khiển giao diện; Tầng 3 xoay vòng **6 khóa Gemini Vision** đọc ảnh Thời khóa biểu, Bảng điểm và hành lang chống Rate-Limit."

---

### SLIDE 09 — Demo sản phẩm trực tiếp *(~2 phút 15 giây tính cả Live Demo)*
> **[THAO TÁC]:** Bấm nhanh qua 4 bước Stepper (`01 Khám phá 3D` → `02 Tìm phòng bằng AI` → `03 Dẫn đường tới cổng` → `04 Xem mặt bằng 2D`) rồi bấm **`Mở Live Web App ↗`** để demo trực tiếp trên `https://3-d-map-uth.vercel.app`!

"Sau đây em xin trình diễn nhanh kịch bản 4 bước trực tiếp trên sản phẩm thật tại **`3-d-map-uth.vercel.app`**:
1. Xoay sa bàn 3D toàn cảnh CS1.
2. Nhập câu hỏi vào Trợ lý AI (*'Tìm phòng C010'* hoặc *'WC gần nhất Tòa B'*) để xem AI Swarm Cursor tự tìm và định vị.
3. Xem tuyến A\* 3D dẫn tới đúng cổng vào tòa nhà.
4. Chuyển mượt vào bản đồ 2D từng tầng (và thu gọn màn hình di động 375px chứng minh 0 chồng lấn UI)."

---

### SLIDE 10 — Kiểm thử & Đánh giá hiệu năng *(~50 giây)*
"Toàn bộ chất lượng hệ thống được đo đạc tự động và kiểm chứng thực địa ngày 8/12/2026:
- **31/31 Test Cases PASS** (28 Vitest unit/integration + 3 Playwright E2E, khắc phục triệt để các lỗi phòng `C010–C210`, WC 6 tòa, gộp 3 khối Tòa B).
- **32/32 Next.js routes build sạch** (0 lỗi TypeScript/ESLint), tải lần đầu dưới 2 giây trên 4G, AI Fast-Path **< 15ms**, duy trì **60 fps WebGL**, **0ms Auto-Fallback** và **0px chồng lấn** trên màn hình di động 375×812px."

---

### SLIDE 11 — Kết luận & Hướng phát triển *(~50 giây)*
"Đối chiếu mục tiêu ban đầu, nhóm đã hoàn thành 100% phạm vi đề ra và đưa sản phẩm vào vận hành thực tế tại `3-d-map-uth.vercel.app`. Trong phiên bản tiếp theo, nhóm hướng tới 3 nâng cấp lớn: tích hợp định vị thời gian thực nâng cao (WebXR AR Core), nhân rộng số hóa sang Cơ sở 2 kèm đồng bộ SSO lịch học theo MSSV, và bổ sung tương tác giọng nói rảnh tay (Speech-to-Text / Text-to-Speech)."

---

### SLIDE 12 — Cảm ơn & Q&A *(~30 giây)*
> **[THAO TÁC]:** Mời Hội đồng đưa camera điện thoại quét trực tiếp **mã QR phát sáng bên phải** để mở `https://3-d-map-uth.vercel.app` ngay tại phòng bảo vệ!

"Em xin trân trọng cảm ơn Quý Thầy Cô Hội đồng đã lắng nghe phần trình bày của Nhóm 3DMapUTH. Quý Thầy Cô có thể quét trực tiếp mã QR trên màn hình để trải nghiệm ngay sản phẩm trên điện thoại. Nhóm em rất mong nhận được ý kiến góp ý và câu hỏi phản biện từ Quý Thầy Cô ạ!"
