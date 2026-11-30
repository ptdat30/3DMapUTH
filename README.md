<p align="center">
  <img src="./public/images/uth-ai-mascot-badge.jpg" alt="3DMapUTH AI Mascot" width="140" />
</p>

# 3DMapUTH

Hệ thống bản đồ số **3D Isometric** kết hợp **định vị mặt bằng 2D trong nhà (Indoor Wayfinding)** phục vụ số hóa không gian học đường tại **Trường Đại học Giao thông Vận tải TP.HCM (UTH)**. Ứng dụng hỗ trợ quét mã QR thực địa ngoài sân trường, tự động tìm phòng & làm nổi bật tòa nhà trên sa bàn 3D, hướng dẫn chọn đúng cổng vào / lên tầng theo giao diện mượt chuẩn iOS, và mở bản đồ 2D highlight chính xác vị trí phòng học.

[![Next.js](https://img.shields.io/badge/Next.js-16.4.3-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3.0-23272f?style=flat-square&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x_(Strict)-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-r186-049ef4?style=flat-square&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![Framer Motion](https://img.shields.io/badge/Framer_Motion-14.x-0055ff?style=flat-square&logo=framer&logoColor=white)](https://motion.dev/)
[![Prisma](https://img.shields.io/badge/Prisma-6.19-2d3748?style=flat-square&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06b6d4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![GitDiagram](https://img.shields.io/badge/GitDiagram-Interactive_Architecture-7c3aed?style=flat-square&logo=github&logoColor=white)](https://gitdiagram.com/ptdat30/3DMapUTH)

---

## Codebase Visualizations

- **Interactive Architecture (GitDiagram):** [Open 3DMapUTH on GitDiagram](https://gitdiagram.com/ptdat30/3DMapUTH)
- **3D Code City (CodeCharta):** Mở `visualizations/3dmaputh-codecity.cc.json` trên [CodeCharta Web Studio](https://maibornwolff.github.io/codecharta/visualization/app/index.html) (`npm run viz:codecharta`)
- **Interactive Architecture (Archify):** `.archify/architecture-3dmaputh-20261127-033500/3dmaputh-architecture.html`
- **Git Commit History Animation (Gource):** Chạy `npm run viz:gource` để xuất video hoạt hình lịch sử commit MP4
- **Repository Structure (GitHub Octo Repo Visualizer):** Tự động cập nhật mỗi lần push lên `main` qua `.github/workflows/repo-visualizer.yml`

![Visualization of the 3DMapUTH codebase](./diagram.svg)

---

## 1. Tiến độ hiện tại & Độ phủ bản đồ 2D/3D

| Cơ sở | Tòa nhà | Sa bàn 3D | Bản đồ 2D Highlight | Số tầng & Đặc điểm đã triển khai | Trạng thái |
| :--- | :--- | :---: | :---: | :--- | :---: |
| **Cơ sở 1** | **Tòa B** | ✅ | ✅ | **4 tầng × 3 khối** (Khối Nam, Khối Bắc, Cánh Đông) + Sơ đồ tổng thể chữ L, 3 cổng vào, 12 bản vẽ gốc | **Hoàn thành** |
| **Cơ sở 1** | **Tòa C** | ✅ | ✅ | **4 tầng** chữ L ngược (`C001–C010`, `C101–C210`, `C301–C303`), 3 cổng vào, `WC 1/2`, `CT1/CT2` | **Hoàn thành** |
| **Cơ sở 1** | **Tòa D** | ✅ | ✅ | **7 tầng** (`Trệt → Tầng 6`): Bảo vệ, Thư viện T4, Active Learning `D.501`, Thang máy, 2 cổng thông | **Hoàn thành** |
| **Cơ sở 1** | **Tòa E** | ✅ | ✅ | **4 tầng** (`Trệt → Tầng 3`): Gym `E.001`, TT Tư vấn TS `E.002`, `E.101–E.302`, 2 cổng vào | **Hoàn thành** |
| **Cơ sở 1** | **Tòa F** | ✅ | ✅ | **7 tầng** (`Trệt → Tầng 6`): Căn tin & Nhà ăn `F.001–F.003`, `F.101–F.603`, Thang máy, 2 cổng vào | **Hoàn thành** |
| **Cơ sở 1** | **Tòa A** | ✅ | ✅ | **2 tầng** (`Trệt & Tầng 1`): Hỗ trợ SV, Tư vấn TS `A001A`, Mô phỏng ĐSTĐC, Hội trường, Phòng Đào tạo, `A101–A104`, 4 cổng | **Hoàn thành** |
| **Cơ sở 3** | **Tòa K & Khuôn viên CS3** | ✅ | ✅ | Sa bàn 3D (Tòa H, J, K, L, Xưởng Ô tô) + Bản đồ 2D **Tòa K** (4 tầng, chuẩn Warm Minimalist) | **Hoàn thành** |

---

## 2. Tính năng nổi bật (Key Features)

- **Luồng quét QR thực địa → 3D Highlight → 2D Highlight (End-to-End):**
  1. **Quét mã QR tại sân trường CS1** (`?campus=cs1&qr=cs1_qr_1` hoặc `cs1_qr_2`) → tự động ghim vị trí hiện tại trên bản đồ 3D và mở thanh tìm kiếm phòng.
  2. **Tìm kiếm thông minh theo mã tòa & tên phòng (`TopSearchBar`):** Gõ 1 chữ cái mã tòa (`B`, `C`, `D`, `E`, `F`, `K`...) để lọc trực tiếp các phòng thuộc tòa đó; hỗ trợ có hoặc không có dấu chấm (`C.101` / `C101`) và xếp hạng ưu tiên mã phòng.
  3. **Highlight Tòa nhà trên Sa bàn 3D:** Tự động zoom camera & đánh dấu nổi bật tòa nhà đích, gợi ý cổng vào gần nhất.
  4. **Wizard 2 bước full-screen mobile chuẩn iOS (`FloorClimbTransitionModal`):**
     - *Bước 1:* Hiển thị **sơ đồ toàn cảnh tòa nhà** và cho chọn **đúng cổng vừa đi vào** kèm hiệu ứng sóng radar xanh động.
     - *Bước 2:* Nếu phòng ở tầng trên, chuyển cảnh trượt ngang mượt sang **animation người que liền khối leo cầu thang** hiển thị đúng cầu thang/thang máy tương ứng.
  5. **Bản đồ 2D Highlight sắc nét:** Căn thẳng góc `0°`, chỉ **làm nổi bật phòng đích + Ghim đỏ** (không vẽ đường dẫn rối mắt), icon cầu thang ISO, hỗ trợ zoom/pan cảm ứng, chuyển nhanh các tầng và xem **bản vẽ gốc** từng tầng. Với Tòa B, nếu người dùng vào cổng khác cánh sẽ tự động mở **sơ đồ tổng thể chữ L 3 khối**.

- **Trang quản trị & In Poster QR (`/qr-admin`):**
  Tự động nhận domain production, sinh sẵn 2 poster mã QR thực địa Cơ sở 1 (Sảnh Tòa A–B & Sảnh Trung tâm A–E) hỗ trợ in trực tiếp khổ A4/A5.

- **Chế độ Digital Twin WiFi NOC (Opt-in):**
  Tích hợp lớp giám sát hạ tầng WiFi 3D (`useTwinStore` + HUD phân tích, biểu đồ SLA/Radar/Treemap/Timeline) có thể bật/tắt linh hoạt trên cùng khung hình 3D.

- **Hoạt động ổn định cả khi không có Database:**
  Các API `/api/init-qr` và `/api/route-path` ưu tiên truy vấn PostgreSQL qua Prisma và tự động fallback mượt mà sang bộ dữ liệu cục bộ nếu DB offline.

---

## 3. Tech Stack

| Tầng kiến trúc | Công nghệ sử dụng | Mục đích triển khai |
| :--- | :--- | :--- |
| **Frontend Framework** | **Next.js 16.4 (App Router)** | Server/Client Components, Turbopack, Route Handlers, `devIndicators: false` |
| **Runtime & Language** | **React 19 + TypeScript (Strict)** | Kiểm soát kiểu tĩnh nghiêm ngặt (`0` lỗi `tsc` & `0` lỗi ESLint React 19) |
| **Styling & Motion** | **Tailwind CSS v4 + Framer Motion + GSAP** | Giao diện mobile-first full-screen `100dvh`, chuyển cảnh spring chuẩn iOS, Lucide Icons |
| **3D WebGL Graphics** | **Three.js r186 + R3F + Drei** | Render mô hình 3D nén Draco/Meshopt, CameraRig, Highlight tòa nhà & QR Pins |
| **State Management** | **Zustand** | Quản lý tách biệt `useNavigationStore` (định vị) và `useTwinStore` (WiFi NOC) |
| **Database & ORM** | **PostgreSQL + Prisma ORM v6** | Lưu trữ quan hệ phân cấp `Campus → Building → Floor → Room / QrNode` |

---

## 4. Project Structure

```text
3DMapUTH/
├── .github/workflows/
│   └── repo-visualizer.yml           # GitHub Action tự cập nhật diagram.svg
├── public/
│   ├── models/                       # Mô hình 3D .glb đã nén tối ưu (cs1/ & cs3/)
│   ├── toab/2d/                      # 13 ảnh bản vẽ gốc Tòa B
│   ├── toac/2d/                      # 3 ảnh bản vẽ gốc Tòa C
│   ├── toad/2d/                      # 7 ảnh bản vẽ gốc Tòa D
│   ├── toae/2d/                      # 4 ảnh bản vẽ gốc Tòa E
│   └── toaf/2d/                      # 7 ảnh bản vẽ gốc Tòa F
├── src/
│   ├── app/
│   │   ├── layout.tsx                # Root layout + ClientPatch chống lỗi DOM/Hydration
│   │   ├── page.tsx                  # Điều phối 3D Campus, QR Sync, Wizard & 2D Modals
│   │   ├── qr-admin/page.tsx         # Trang tạo & in 2 poster mã QR thực địa CS1
│   │   ├── navigation-2d/page.tsx    # Route độc lập cho bản đồ 2D
│   │   └── api/                      # /api/init-qr & /api/route-path (Prisma + Fallback)
│   ├── components/
│   │   ├── canvas/                   # Lớp đồ họa 3D (CampusMaquetteScene, CampusCS3Scene...)
│   │   ├── navigation2d/             # 6 bộ bản đồ 2D Highlight (Tòa B, C, D, E, F & Tòa K)
│   │   ├── ui/                       # TopSearchBar, StepBottomSheet, FloorClimbTransitionModal...
│   │   ├── hud/ & charts/ & scene3d/ # Digital Twin WiFi NOC HUD & 3D Telemetry layers
│   │   └── common/ClientPatch.tsx    # Guard DOM portal & filter cảnh báo Three.js
│   ├── data/
│   │   ├── buildingB2dData.ts        # Dữ liệu 2D Tòa B (4 tầng × 3 khối + 3 cổng)
│   │   ├── buildingC2dData.ts        # Dữ liệu 2D Tòa C (4 tầng chữ L ngược)
│   │   ├── buildingD2dData.ts        # Dữ liệu 2D Tòa D (7 tầng)
│   │   ├── buildingE2dData.ts        # Dữ liệu 2D Tòa E (4 tầng)
│   │   ├── buildingF2dData.ts        # Dữ liệu 2D Tòa F (7 tầng)
│   │   ├── buildingK2dData.ts        # Dữ liệu 2D Tòa K (CS3)
│   │   ├── cs1OutdoorRouting.ts      # 2 trạm QR CS1 & tọa độ sảnh các tòa CS1
│   │   ├── cs1RoomsData.json         # Danh mục phòng thực tế Cơ sở 1
│   │   └── realRoomsData.json        # Danh mục 108 phòng thực tế Cơ sở 3
│   └── store/                        # useNavigationStore.ts & useTwinStore.ts
├── scripts/
│   ├── optimize-models.mjs           # Nén Draco / meshoptimizer cho file .glb
│   ├── generate-codecharta.mjs       # Xuất dữ liệu 3D Code City (.cc.json)
│   └── render-gource.ps1             # Xuất video lịch sử commit Git bằng Gource + FFmpeg
├── prisma/                           # schema.prisma & idempotent seed.ts
└── visualizations/                   # 3dmaputh-codecity.cc.json
```

---

## 5. Getting Started & Deploy

### 5.1. Chạy Local (Development)
```bash
git clone https://github.com/ptdat30/3DMapUTH.git
cd 3DMapUTH
npm install
npm run dev
```
Truy cập:
- **Ứng dụng chính:** `http://localhost:3000`
- **Mô phỏng quét QR 1 (CS1):** `http://localhost:3000/?campus=cs1&qr=cs1_qr_1`
- **Trang in poster QR:** `http://localhost:3000/qr-admin`

*(Tùy chọn nối PostgreSQL: sao chép `.env.example` thành `.env`, điền `DATABASE_URL`, rồi chạy `npx prisma db push && npm run db:seed`.)*

### 5.2. Deploy Production (Vercel — Khuyên dùng)
1. Import repository `ptdat30/3DMapUTH` tại [vercel.com/new](https://vercel.com/new).
2. Chọn Framework **Next.js**, giữ nguyên lệnh build mặc định `npm run build` và bấm **Deploy**.
3. Sau khi có domain HTTPS (ví dụ `https://3dmaputh.vercel.app`), mở `/qr-admin` để in 2 mã QR dán thực địa.

---

## 6. Development Scripts

| Lệnh thực thi | Mô tả chức năng |
| :--- | :--- |
| `npm run dev` | Khởi động Next.js development server (Turbopack) tại port 3000 |
| `npm run build` | Kiểm tra TypeScript và build bản Production |
| `npm run start` | Khởi chạy máy chủ Production |
| `npm run lint` | Kiểm tra tĩnh mã nguồn bằng ESLint v9 (React 19 strict rules) |
| `npm run db:seed` | Nạp dữ liệu cơ sở, tòa nhà, tầng, phòng vào PostgreSQL qua Prisma |
| `npm run models:optimize` | Nén tối ưu các mô hình 3D `.glb` trong `public/models/` |
| `npm run viz:codecharta` | Cập nhật bản đồ Thành phố 3D `visualizations/3dmaputh-codecity.cc.json` |
| `npm run viz:gource` | Xuất video MP4 hoạt hình lịch sử commit Git bằng Gource + FFmpeg |
