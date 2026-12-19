# Project Progress & Development Tracking

## 1. Các tính năng đã hoàn thành (Completed Features)

- [x] **Sửa tuyến dẫn đường 3D → 2D từ Tòa B sang Tòa F vòng gọn qua phía Đông tháp cầu thang hở Tòa B (2026-12-19):**
  - **Nguyên nhân:** Sau khi thay model `toa_b.glb?v=10` mới có tháp cầu thang hở cuối cánh Bắc (`Right_End_Open_Stair_Tower`, `X ∈ [-7.98, -6.10], Z ∈ [-11.36, -8.03]`), hai nút `j_b_ne_corner` (`-6.8, -4.5`) và `j_b_north_pass` (`-6.8, -13.895`) trong `src/lib/routing/outdoorNavGraph.ts` chạy thẳng ở `X = -6.8` nên cắt xuyên qua tháp cầu thang Tòa B.
  - **Khắc phục:**
    - Cập nhật trục hành lang Bắc Tòa B lên mép Bắc sân (`Z = -6.5`, đồng bộ `j_nw_court`, `j_b_ne_corner`, `toa_b_gate3` trong `src/data/cs1Layout.ts` và nối thẳng `e_bne_nspine` sang `j_north_spine`).
    - Dịch đoạn vòng phía Đông tháp cầu thang Tòa B sang `X = -4.6` (`j_b_ne_corner: (-4.6, -6.5)` → `j_b_north_pass: (-4.6, -13.95)` → `j_d_west_pass: (-8.0, -13.95)` → `j_f_east_pass: (-8.55, -13.95)` → `ent_toa_f_main: (-9.1, -14.2)`), đảm bảo khe hở rõ ràng ngoài tháp cầu thang và khớp sát nét vẽ thực tế.
    - Cập nhật `CS1_BUILDING_OBSTACLES` theo bounding box đo thực tế của `toa_b.glb`, `toa_d.glb`, `toa_f.glb` (bổ sung riêng khối `toa_b_stair_tower`) và cập nhật regression test trong `tests/unit/outdoorNavGraph.test.ts`.
  - **Kiểm chứng:** `vitest run tests/unit` (34/34 pass), `tsc --noEmit` (0 lỗi), `eslint --quiet` (0 lỗi), và kiểm chứng trực quan 3D trên `http://localhost:3000` (tuyến từ QR 1 → F001 vòng gọn qua phía Đông tháp cầu thang Tòa B vào Cổng Tòa F, 0 lỗi console).
- [x] **Thay thế mô hình 3D Tòa B mới (`toa_b.glb`) cho Cơ sở 1 (2026-12-19):**
  - Tối ưu hóa `toa_b.glb` (`6.49 MB → 0.33 MB`, giảm 94.9%) bằng hàn đỉnh không mất hình học (`149,964 → 88,825` vertices, giữ nguyên 100% 49,988 tam giác & 32 mesh), nén `KHR_draco_mesh_compression` 14-bit, chuyển toàn bộ 18 texture sang `EXT_texture_webp` giữ nguyên độ phân giải gốc (ưu tiên chất lượng 92 cho `Campus_Yellow_Sign_Plaque`), chuẩn hóa tâm & trục dài nhất `X ∈ [-0.95, +0.95]`; ghi đè trực tiếp vào `public/models/cs1/toa_b.glb`.
  - Căn chỉnh tỷ lệ `scale: [22.5, 29.0, 22.5]` (`height: 8.2m`, che thêm 1 tầng Tòa F phía sau và cân xứng chiều cao với Tòa C `8.04m` đối diện mà không thay đổi số tầng/hình học mesh gốc), `position: [-18.0, 4.13, 7.9]`, `rotation: [0, Math.PI / 2, 0]`, `heightOffset: -1.52` trong `src/data/cs1Layout.ts` (góc chữ L hướng Tây Bắc, Cổng 1 mái xanh đặt ngay cạnh `QR 1`, Cổng 3 mái xanh góc trong chữ L, tháp cầu thang hở cuối cánh Bắc nối sang hành lang Tòa D, tách gọn trước Tòa F và áp sát mặt sân).
  - Thêm cache-busting `?v=10` trong `src/data/cs1Layout.ts` & `src/components/canvas/CampusMaquetteScene.tsx` và nâng `CACHE_NAME` của `public/sw.js` lên `uth-3dmap-offline-v10`.
  - Kiểm chứng: ESLint (0 lỗi), `tsc --noEmit` (0 lỗi), `vitest run tests/unit` (34/34 pass), và chụp ảnh xác thực 3D trên `http://localhost:3000` (0 lỗi console, đủ 6/6 nhãn A–F & QR 1/2).
- [x] **Khắc phục triệt để lỗi mất tag tên 3D Tòa A (lúc có lúc không) & chuẩn hóa vị trí tag Tòa A / Tòa E (2026-12-19):**
  - **Nguyên nhân gốc rễ:** `@react-three/drei <Html>` tái sử dụng cùng 1 DOM node (`useState`) và gọi `currentRoot.unmount()` đồng bộ trong cleanup; trên React 19 Strict Mode / `<Suspense>` (khi `toa_a.glb?v=6` đang tải), React 19 trì hoãn `unmount()` và chạy đè lên root mới → xóa rỗng nội dung tag theo kiểu race condition (lúc có lúc không). Bản `SafeHtmlOverlay` trước đó (`e2f26d3`) gọi `setMountSeq` trong `useEffect` nên bị ESLint (`react-hooks/set-state-in-effect`) chặn trên CI và bị revert ở `965c80a`.
  - **Khắc phục (`src/components/canvas/CADBuildingModel.tsx` & `src/components/canvas/CampusMaquetteScene.tsx`):** Cài đặt lại `SafeHtmlOverlay` tạo mới DOM container mỗi lần mount + defer `root.unmount()` bằng `queueMicrotask` + dùng 2 `useEffect` theo thứ tự khai báo (0 `setState` trong `useEffect`, pass 100% ESLint `--quiet`), tách `BuildingNameBadge` ra ngoài `<Suspense>` để việc tải `.glb` không bao giờ unmount/race tag, và chuyển toàn bộ tag QR / `ĐÍCH ĐẾN` trên CS1 sang `SafeHtmlOverlay`.
  - **Căn chỉnh tọa độ (`src/data/cs1Layout.ts` & `src/components/canvas/CampusMaquetteScene.tsx`):** Hạ `heightOffset` Tòa A `-1.25 → -1.5` (`Y ≈ 11.4m`), Tòa E `-1.15 → -1.42` (`Y ≈ 11.2m`), gỡ 2 `<Html>` thừa trong `proceduralFallback` và nâng pin `ĐÍCH ĐẾN` lên `height + 2.5`.
  - **Kiểm chứng:** `eslint --quiet` (`0` lỗi), `tsc --noEmit` (`0` lỗi), `next build` (pass), và reload 3 lần liên tiếp trên `http://localhost:3000`: `0` console error, `0` Next.js DevTools issue, đủ 6/6 tag Tòa A–F ổn định 100%.
- [x] **Thay thế mô hình 3D Tòa D bản đã sửa (`toa_d.glb`) cho Cơ sở 1 (2026-12-19):**
  - Tối ưu hóa `toa_d.glb` bản đã sửa (`8.61 MB → 0.83 MB`, giảm 90.3%) bằng hàn đỉnh không mất hình học (`65,526 → 33,861` vertices, giữ nguyên 100% 21,842 tam giác), nén `KHR_draco_mesh_compression` 14-bit, chuyển toàn bộ 41 texture sang `EXT_texture_webp` giữ nguyên độ phân giải gốc (ưu tiên chất lượng 92 cho tranh `Hoa_Mai_Banner_Art`, cửa sổ `Rose_Window_Tracery`, bảng `Building_D_Signboard` và bảng `Outer_Gate_UTH_Sign`), chuẩn hóa tâm & trục dài nhất `Y ∈ [-0.95, +0.95]`; ghi đè trực tiếp vào `public/models/cs1/toa_d.glb`.
  - Căn chỉnh tỷ lệ đồng nhất `scale: [7.5, 7.5, 7.5]`, `position: [-3.6, 7.16, -19.2]`, `rotation: [0, 0, 0]`, `height: 14.3`, `heightOffset: -0.35` trong `src/data/cs1Layout.ts`.
  - Thêm cache-busting `?v=9` trong `src/data/cs1Layout.ts` & `src/components/canvas/CampusMaquetteScene.tsx` và nâng `CACHE_NAME` của `public/sw.js` lên `uth-3dmap-offline-v9`.
  - Kiểm chứng `tsc --noEmit` (0 lỗi), `vitest run tests/unit` (34/34 pass) và chụp ảnh xác thực 3D trực tiếp trên `http://localhost:3000`.
- [x] **Thay thế mô hình 3D Tòa F mới (`toa_f.glb`) cho Cơ sở 1 (2026-12-18):**
  - Tối ưu hóa `toa_f.glb` (`8.44 MB → 0.48 MB`, giảm 94.4%) bằng hàn đỉnh không mất hình học (`181,740 → 98,612` vertices, giữ nguyên 100% 60,580 tam giác), nén `KHR_draco_mesh_compression` 14-bit, chuyển toàn bộ 23 texture sang `EXT_texture_webp` giữ nguyên độ phân giải gốc (ưu tiên chất lượng 92 cho mặt đồng hồ `Clock_Tower_Dial` và bảng hiệu `Building_F_Signboard`), chuẩn hóa tâm & tỷ lệ `X ∈ [-0.95, +0.95]`; ghi đè trực tiếp vào `public/models/cs1/toa_f.glb`.
  - Căn chỉnh tỷ lệ đồng nhất `scale: [10.5, 10.5, 10.5]`, `position: [-19.9, 5.74, -18.2]`, `rotation: [0, 0, 0]`, `height: 11.4`, `heightOffset: -0.9` trong `src/data/cs1Layout.ts` (Tháp đồng hồ nằm đúng góc Đông-Nam cạnh `toa_f_main` & Tòa D, tách gọn sau nhánh Bắc Tòa B và áp sát mặt sân).
  - Thêm cache-busting `?v=7` trong `src/data/cs1Layout.ts` & `src/components/canvas/CampusMaquetteScene.tsx` và nâng `CACHE_NAME` của `public/sw.js` lên `uth-3dmap-offline-v7`.
  - Kiểm chứng `tsc --noEmit` (0 lỗi), `vitest run tests/unit` (34/34 pass) và chụp ảnh xác thực 3D trực tiếp trên `http://localhost:3000`.
- [x] **Thay thế mô hình 3D Tòa A & Tòa E bản mới cho Cơ sở 1 (2026-12-18):**
  - **Tòa A (`public/models/cs1/toa_a.glb`):** Tối ưu hóa bản mới (`16.57 MB → 1.08 MB`, giảm 93.5%, hàn đỉnh `274,308 → 146,306` giữ nguyên 100% 91,436 tam giác, Draco 14-bit, 62 texture WebP giữ nguyên độ phân giải gốc, chuẩn hóa `X ∈ [-0.95, +0.95]`); cấu hình tỷ lệ đồng nhất `scale: [18.2, 18.2, 18.2]`, `position: [2.0, 5.02, 20.35]`, `height: 10.0`, `heightOffset: -1.25` tại `src/data/cs1Layout.ts`; đồng thời nhích Bãi xe mặt tiền (`Z: 25.7 → 27.5`), Cổng chính & tường rào mặt tiền (`Z: 29.0 → 30.8`) tiến về phía đường Võ Oanh thêm `+1.8m` (căn gọn vỉa hè Bắc `Z: 32.4, depth: 3.2`) để mở thoáng hoàn toàn khoảng sân và vòng tròn `QR 2` (`[16.8, 0.25, 14.5]`).
  - **Tòa E (`public/models/cs1/toa_e.glb`):** Tối ưu hóa bản mới (`3.42 MB → 0.23 MB`, giảm 93.3%, hàn đỉnh `51,636 → 29,022` giữ nguyên 100% 17,212 tam giác, Draco 14-bit, 15 texture WebP giữ nguyên độ phân giải gốc, chuẩn hóa `X ∈ [-0.95, +0.95]`); cấu hình tỷ lệ đồng nhất `scale: [15.2, 15.2, 15.2]`, `position: [27.9, 4.63, 12.7]`, `rotation: [0, -Math.PI / 2, 0]`, `height: 9.2`, `heightOffset: -1.15` tại `src/data/cs1Layout.ts`.
  - Gắn cache-busting `?v=6` trong `src/data/cs1Layout.ts` & `src/components/canvas/CampusMaquetteScene.tsx` và nâng `CACHE_NAME` trong `public/sw.js` lên `uth-3dmap-offline-v6`.
  - Kiểm chứng `tsc --noEmit` (0 lỗi), `vitest run tests/unit` (34/34 pass) và chụp ảnh xác thực 3D trực tiếp trên `http://localhost:3000`.
- [x] **Di dời vị trí Mã QR 1 (`cs1_qr_1`) vào trước cửa phòng B.301A (Tầng 3 • Tòa B) & Cập nhật Chỉ đường (2026-12-16):**
  - **Chỉ cập nhật đúng QR 1 (`cs1_qr_1`), giữ nguyên QR 2 (`cs1_qr_2`) và không đụng Database:**
    - Cập nhật siêu dữ liệu & tọa độ 3D của `cs1_qr_1`: giữ nguyên địa điểm gốc là trước cửa `B.301A` (`buildingId: 'bld_toa_b'`, `floorLevel: 3`, `roomCode: 'B.301A'`), còn biểu tượng pin 3D đặt gọn dưới mặt sân trước cửa sảnh mái xanh Cổng 1 Tòa B (`[-20.6, 0.25, 17.0]`, hiển thị trọn vòng tròn) tại `src/data/cs1OutdoorRouting.ts`, đồng thời cập nhật `CampusMaquetteScene.tsx` để tự tính lại lộ trình khi đổi trạm QR.
    - Cập nhật `buildCs1OutdoorRoute()` (`src/data/cs1OutdoorRouting.ts`) và `/api/route-path` hỗ trợ đầy đủ 4 kịch bản từ QR 1: tới chính `B.301A`, tới phòng khác cùng Tầng 3 Tòa B, xuống Cầu Thang 1 (`CT1`) tới Trệt/T1/T2 Tòa B, và lộ trình 2 chặng (xuống CT1 ra Cổng 1 Tòa B → đi qua sân tới tòa khác).
    - Bổ sung điểm xuất phát **QR 1** ngay trước cửa phòng `B.301A` (`{ x: 190, y: 234 }` trên Hành lang Nam Tầng 3) trong `src/components/navigation2d/BuildingB2DNavigator.tsx`, tự chọn làm điểm xuất phát mặc định khi quét QR 1 (tính khoảng cách thực theo đường đi và sinh chỉ dẫn tiếng Việt từ QR 1).
    - Nối luồng chuyển cảnh 3D ↔ 2D & Live Demo (`src/app/page.tsx`, `src/components/ui/StepBottomSheet.tsx`): bỏ qua modal hỏi chọn cổng/leo tầng khi ở QR 1 tìm phòng trong Tòa B; xuất phát Live GPS/Demo từ Cổng 1 Tòa B (`-20.0, 18.2`) khi đi sang tòa khác.
    - Quét QR 1 hoặc mở thẳng URL `/?campus=cs1&qr=cs1_qr_1` sẽ hiện màn hình chờ khởi động 3D (`CampusSplashLoader`) rồi chuyển mượt sang bản đồ 2D **Tòa B • Tầng 3 • QR 1** ở trạng thái **chưa chọn phòng nào** (không vẽ tuyến/ghim đỏ, nổi bật mốc `QR 1` trước cửa `B.301A`, sẵn sàng chạm phòng hoặc bấm Tìm phòng); QR 2 giữ nguyên luồng cũ.
    - **Luồng dẫn đường đa tầng 2 chặng từ QR 1 (Tầng 3 → Tầng 2 / Tầng 1 / Tầng Trệt) trong Tòa B:**
      - Tạo component [BuildingBFloorDescentModal.tsx](file:///c:/Users/lmh20/3DMapUTH/src/components/navigation2d/BuildingBFloorDescentModal.tsx) gồm 2 bước: (1) Sơ đồ `Tầng 3 • Tòa B` chọn cầu thang đi xuống (`CT1` gắn nhãn `Gần QR 1`, `CT2`, `CT3`) với hiệu ứng radar & điểm chạy từ `QR 1` vào cầu thang; (2) Animation nhân vật đi **XUỐNG** cầu thang 3D (`DescendingStairsAnimation`) từ `Tầng 3` (trên trái) xuống tầng đích (dưới phải) đồng bộ 100% phong cách Apple Pictogram với animation đi lên.
      - Tích hợp vào [BuildingB2DNavigator.tsx](file:///c:/Users/lmh20/3DMapUTH/src/components/navigation2d/BuildingB2DNavigator.tsx): khi xuất phát từ QR 1 (Tầng 3) và chọn phòng ở tầng thấp hơn (VD `B.107`), Chặng 1/2 giữ nguyên Tầng 3 vẽ tuyến `QR 1 → CT1` kèm nút `Tiếp tục • Xuống Tầng X →` (tự mở modal sau khi `Đi thử 2D` tới CT1); sau khi xác nhận `Đã xuống Tầng X • Mở 2D`, tự chuyển sang tầng đích và vẽ Chặng 2/2 từ đúng cầu thang vừa xuống (`CT1`/`CT2`/`CT3` hoặc cổng tương ứng ở Trệt) tới phòng đích.
    - Kiểm chứng `tsc --noEmit` đạt 0 lỗi.
- [x] **Tối ưu hóa Toàn diện Chức năng WiFi Digital Twin NOC trên Mobile:**
  - **Triệt tiêu hiện tượng 2 panel 380px đè lấp toàn bộ màn hình 3D:**
    - Cấu hình cả 2 dock `LeftAnalyticsDock.tsx` và `RightInspectorDock.tsx` mặc định **thu gọn (collapsed)** khi mở trên màn hình di động (< 1024px). Sa bàn 3D (cột sáng cảnh báo, quả cầu AP, heatmap) hiển thị trọn vẹn 100% tầm nhìn.
    - Bổ sung 2 nút pill mở nhanh nổi bật ở 2 bên mép dưới: `[ 📊 Xếp hạng Tòa ]` và `[ 🛡️ SLA & Cảnh báo (N) ]` với huy hiệu số lượng sự cố đang mở.
    - Khi người dùng bấm mở, panel hiển thị dưới dạng **Drawer Modal toàn màn hình** (`max-w-md mx-auto`) có lớp phủ nền mờ và nút đóng `[ Đóng ✕ ]` to rõ ràng ở góc trên.
    - Khi bấm `[Định vị 3D]` hoặc `[Tự động tối ưu]` trong bảng cảnh báo, modal tự động đóng lại trên mobile để người dùng lập tức quan sát camera 3D bay tới AP gặp sự cố.
  - **Khắc phục lỗi chồng chéo và tràn chữ thanh Timeline đáy (`BottomTimelineBar.tsx` & `TelemetryLineChart.tsx`):**
    - Sắp xếp lại dòng thông số Băng thông (Mbps) và Độ trễ (ms) trong đồ thị telemetry với cờ `nowrap` và ngắt dòng thông minh, loại bỏ hoàn toàn hiện tượng rớt chữ ("Băng o thông") và gạch nối biến dạng.
    - Căn chỉnh thanh điều khiển Play/Pause, tua tốc độ và đồng hồ hiển thị linh hoạt theo chiều ngang.
  - **Tối ưu hóa thanh TopCommandBar trên mobile:**
    - Co gọn logo thành `TWIN NOC`, giữ nút `TẮT ✕` dứt khoát ở góc trái, thu hẹp dropdown kịch bản và ẩn nút so sánh/nút tắt phụ trên mobile để thanh trên cùng không bị vỡ giao diện.
- [x] **Tái cấu trúc & Tối ưu hóa Toàn diện Giao diện Mobile (Mobile-First UX):**
  - **Khắc phục triệt để lỗi nút WIFI DIGITAL TWIN bị cắt cụt mép phải (Action Pills Cutoff):**
    - Rút gọn nhãn cơ sở từ `Cơ sở 3 (3D Masterplan)` thành `Cơ sở 3` tiêu chuẩn, súc tích.
    - Tối ưu nút `NocToggleBadge.tsx` thành dạng pill đồng nhất `[ ⚡ WiFi Twin | BẬT/TẮT ]` với chấm xanh nhấp nháy, loại bỏ dòng phụ "Nhấn để Bật Giám sát" chiếm diện tích ngang.
    - Mở rộng container hàng nút từ `max-w-md` (448px) lên `sm:max-w-lg` (512px) và căn giữa `justify-center`, giúp cả 3 nút (Cơ sở 1/3, 2D Tòa K, WiFi Twin) chỉ chiếm tổng cộng ~340px, hiển thị trọn vẹn 100% không bị che lấp trên mọi kích thước màn hình.
  - **Triệt tiêu 100% hiện tượng chồng chéo thanh điều khiển (Header Collisions):**
    - Gom toàn bộ thanh tìm kiếm `TopSearchBar` và các phím chức năng vào một container phân cấp dọc duy nhất (`flex flex-col items-center gap-2`).
    - Dòng 1: Thanh tìm kiếm nổi bo cong mềm mại tràn viền mobile `max-w-md`.
    - Dòng 2: Hàng phím tiện ích ngang (`overflow-x-auto scrollbar-none`): Bộ chuyển cơ sở `[CS 1 | CS 3]`, Phím dẫn đường `[🗺️ 2D Tòa K]`, và Phím giám sát `[⚡ NOC Twin | BẬT/TẮT]` tự động co gọn trên mobile, không còn hiện tượng chèn ép, đè lấp lên nhau.
  - **Tối ưu vị trí & kích thước Bộ chọn Tầng (`FloorSelector.tsx`):**
    - Tịnh tiến vị trí xuống `top-32 sm:top-28` để không bao giờ va chạm với hàng phím chức năng phía trên.
    - Tối ưu kích thước trên mobile xuống `w-11` (thay vì 54px) và các nút tròn $36\text{px}$ chuẩn công thái học di động, trả lại không gian thoáng đãng cho sa bàn 3D.
  - **Nâng cấp Thẻ Dẫn đường Đáy Thông minh (`StepBottomSheet.tsx`):**
    - **Chế độ Thu gọn / Mở rộng (Collapse / Expand Mode):** Chạm vào thanh drag handle hoặc nút chevron để thu gọn thẻ dẫn đường thành thanh mini-bar mỏng gọn $44\text{px}$ ở mép dưới (`Bước 1/4: Hướng Tòa Nhà B`), giải phóng hơn 90% diện tích màn hình để người dùng quan sát toàn cảnh 3D.
    - **Sửa triệt để lỗi không thể đóng dẫn đường:** Loại bỏ vòng lặp `useEffect` ép mở lại lộ trình mẫu khi `isNavigating` tắt; cập nhật `resetNavigation()` xóa sạch `activeSteps: []` giúp nút đóng `[X]` hoạt động dứt khoát.
    - Khi không trong trạng thái dẫn đường, thay thế toàn bộ thẻ to bằng nút pill nhỏ gọn `[ 🧭 Lộ trình mẫu: Cổng chính → P.302 ]` ở đáy màn hình.
  - **Tối ưu Bản đồ 2D Tòa K trên màn hình di động (`Building2DNavigator.tsx`):**
    - Thêm nút chuyển đổi nhanh `[Bản đồ / Chỉ dẫn]` trên header mobile để ẩn/hiện bảng danh sách bước đi theo nhu cầu.
    - Hàng phím chọn tầng (Trệt, T1, T2, T3) hỗ trợ vuốt cuộn ngang mượt mà, không bị vỡ layout.
- [x] **Hệ thống Giao diện Mẫu Dẫn đường 2D Tối Giản Tông Ấm (Warm Minimalist 2D Architectural Wayfinding):**
  - **Tài liệu Đặc tả Thiết kế Kiến trúc:** Đã xuất bản file master [dac_ta_giao_dien_ban_do_2d_uth.md](file:///c:/Users/DAT/OneDrive%20-%20ut.edu.vn/Documents/Desktop/3DMapUTH/dac_ta_giao_dien_ban_do_2d_uth.md) và lưu trữ ảnh gốc [public/2d_map_reference.jpg](file:///c:/Users/DAT/OneDrive%20-%20ut.edu.vn/Documents/Desktop/3DMapUTH/public/2d_map_reference.jpg).
  - **Lập trình Component Mới [WarmMinimalist2DNavigator.tsx](file:///c:/Users/DAT/OneDrive%20-%20ut.edu.vn/Documents/Desktop/3DMapUTH/src/components/navigation2d/WarmMinimalist2DNavigator.tsx):**
    - Khổ dọc chuẩn di động 3:4 (`viewBox="0 0 480 640"`), triệt tiêu hoàn toàn co giật và méo hình học.
    - Màu sắc quy chuẩn: Nền kem `#F3EFEA`, viền than `#4A4540`, P.301 `#FAF2E6`, P.302 `#C8BEB3`, Cầu thang `#605B55` với dải sọc `#48443F`, WC `#B5C2C9`, Tuyến đường `#0F4C5C`.
    - Đục khe cửa ra vào $40\text{px}$, vân bậc tam cấp, icon WC Nam/Nữ ISO.
    - Tuyến đường di chuyển từ Cầu Thang 2 -> Hành lang -> Phòng 301 với 4 mũi tên chỉ hướng rẽ.
    - Pin giọt nước có icon người trắng, tính năng "Mô phỏng bước đi" di chuyển thời gian thực.
    - Thẻ chỉ dẫn đáy có nút thu gọn/mở rộng, hỗ trợ pan/zoom đa điểm trên mobile.
  - **Tích hợp Kép vào [Building2DNavigator.tsx](file:///c:/Users/DAT/OneDrive%20-%20ut.edu.vn/Documents/Desktop/3DMapUTH/src/components/navigation2d/Building2DNavigator.tsx):**
    - Mặc định khởi động chế độ Tối Giản Tông Ấm khi bấm nút `[2D Tòa K]`.
    - Hỗ trợ chuyển đổi mượt mà qua lại giữa bản vẽ tối giản và bản vẽ kỹ thuật phân tầng.
- [x] **Hệ thống Giao diện Mẫu Dẫn đường 2D Tòa K (Cơ sở 3 - 4 Tầng):**
  - **Mặt bằng Kiến trúc SVG Chuẩn xác:** Hệ tọa độ thực 1000x400 (60m bề rộng thực tế, scale 0.06m/px) đầy đủ cho cả 4 tầng (Tầng trệt, Tầng 1, Tầng 2, Tầng 3), màu sắc quy chuẩn kiến trúc: Hành lang hồng (`#e59cf5`), Tường bê tông xám (`#c5cdd4`), Bậc thang đen (`#2b2b2b`), Nhà vệ sinh xanh mạ (`#b8f566`), Cầu thang xanh da trời (`#2db2ff`), Phòng học vàng (`#ffdd55`).
  - **Mô hình Đồ thị & Thuật toán Dijkstra Đa Tầng:** 44 nút mạng (Nodes) và 65 cạnh (Edges) bao gồm các liên kết thẳng đứng xuyên tầng qua 3 cụm cầu thang (Đông-Bắc `NE`, Đông-Nam `SE`, Tây-Nam `SW`).
  - **Bộ tính toán Chỉ dẫn Từng bước (Turn-by-turn Guidance):** Tự động sinh chỉ dẫn bằng tiếng Việt tự nhiên ("Đi thẳng 18m", "Rẽ trái vào hành lang", "Lên cầu thang Đông-Bắc lên Tầng 2", "Điểm đến P.301 ở phía bên phải").
  - **Tương tác Bản đồ Pan & Zoom Đẳng cấp:** Kéo thả chuột di chuyển mặt bằng, lăn chuột phóng to/thu nhỏ, nút bấm zoom in/out và Reset 100%, bật/tắt nhãn phòng và lưới tọa độ.
  - **Mô phỏng Avatar Người di chuyển Thời gian thực:** Chức năng Play/Pause, thanh tua tiến trình (Scrubber Slider 0-100%), tùy chỉnh tốc độ 1x/2x/3x, tự động chuyển tầng theo bước chân avatar.
  - **Chọn điểm Tương tác Trực tiếp trên Mặt bằng:** Click vào bất kỳ phòng học hoặc lối đi nào để hiện menu popup chọn làm "Điểm xuất phát" hoặc "Điểm đến".
  - **Tích hợp Kép Đầy đủ:**
    - Tuyến đường riêng biệt: `/navigation-2d` ([src/app/navigation-2d/page.tsx](file:///c:/Users/DAT/OneDrive%20-%20ut.edu.vn/Documents/Desktop/3DMapUTH/src/app/navigation-2d/page.tsx)).
    - Bản thuần HTML: `/navigation-2d.html` ([public/navigation-2d.html](file:///c:/Users/DAT/OneDrive%20-%20ut.edu.vn/Documents/Desktop/3DMapUTH/public/navigation-2d.html)).
    - Nút bấm trực tiếp trên Sa bàn 3D chính `[ 🗺️ Dẫn đường 2D (Tòa K) ]` ([src/app/page.tsx](file:///c:/Users/DAT/OneDrive%20-%20ut.edu.vn/Documents/Desktop/3DMapUTH/src/app/page.tsx)) mở Modal Overlay tương tác toàn màn hình có nút "Quay lại 3D".
- [x] **3D Campus WiFi Digital Twin & NOC Command Center (Đặc tả Master Spec):**
  - **Chế độ Bật / Tắt (ON/OFF Dual-Mode):**
    - Nút chuyển đổi công nghệ cao `NocToggleBadge.tsx` trên giao diện sa bàn giúp bật chế độ Digital Twin.
    - **Bổ sung 3 vị trí TẮT trực diện, nổi bật và không thể bỏ lỡ khi đang ở chế độ Digital Twin:**
      1. **Góc trên bên trái ([TopCommandBar.tsx](file:///c:/Users/DAT/OneDrive%20-%20ut.edu.vn/Documents/Desktop/3DMapUTH/src/components/hud/TopCommandBar.tsx)):** Nút badge `ĐANG BẬT [ TẮT ✕ ]` nằm ngay cạnh logo thương hiệu để bấm tắt tức thì tại vị trí vừa bật.
      2. **Góc trên bên phải ([TopCommandBar.tsx](file:///c:/Users/DAT/OneDrive%20-%20ut.edu.vn/Documents/Desktop/3DMapUTH/src/components/hud/TopCommandBar.tsx)):** Nút đỏ nổi bật `[ TẮT DIGITAL TWIN ]` với chữ to rõ ràng trên mọi kích thước màn hình.
      3. **Thanh Toolbar 3D nổi giữa màn hình ([LayerFloatingPills.tsx](file:///c:/Users/DAT/OneDrive%20-%20ut.edu.vn/Documents/Desktop/3DMapUTH/src/components/hud/LayerFloatingPills.tsx)):** Nút pill màu đỏ `[ TẮT DIGITAL TWIN ]` nằm ngay giữa tầm mắt phía trên viewport 3D.
  - **Môi trường Tactical Dark Mode (Obsidian Glass):** Background `#090D16`, Dark Fog, ánh sáng đa chiều làm nổi bật 6 tòa nhà và các lớp trực quan hóa.
  - **Hệ thống dữ liệu PRNG xác thực cố định (`mulberry32` seed 42):** 6 phân khu (Tòa A, B, C, D, E, Khu F), 75 Access Points, 5 kịch bản mô phỏng thực tế (`NORMAL_DAY`, `PEAK_SHIFT_CHANGE`, `ONLINE_EXAM_SURGE`, `COURTYARD_FESTIVAL`, `AP_POWER_OUTAGE`), và chuỗi thời gian 24h (48 mốc).
  - **Hệ thống HUD Overlays & Biểu đồ Chuyển động Sinh động (Live Animated Charts):**
    - **Live RF Spectrum Analyzer ([RfSpectrumChart.tsx](file:///c:/Users/DAT/OneDrive%20-%20ut.edu.vn/Documents/Desktop/3DMapUTH/src/components/charts/RfSpectrumChart.tsx)):** Đường cong Gauss dao động nhịp nhàng theo thời gian thực mô phỏng nhiễu sóng và bùng nổ gói tin WiFi; tia quét laser quang phổ (Oscilloscope sweep line) quét liên tục 60 FPS qua các kênh.
    - **Floating & Pulsing Scatter Plot ([ClientScatterChart.tsx](file:///c:/Users/DAT/OneDrive%20-%20ut.edu.vn/Documents/Desktop/3DMapUTH/src/components/charts/ClientScatterChart.tsx)):** Các chấm AP bồng bềnh hữu cơ; các điểm vượt ngưỡng SLA 50ms và nguy cấp phát sóng gợn lan tỏa (ripple waves); vạch quét radar chạy qua toàn bộ vùng phân tích; AP đang chọn có vòng ngắm laser xoay 360°.
    - **Tactical Rotating Radar ([QualityRadarChart.tsx](file:///c:/Users/DAT/OneDrive%20-%20ut.edu.vn/Documents/Desktop/3DMapUTH/src/components/charts/QualityRadarChart.tsx)):** Chùm quét radar chiến thuật xoay tròn 360° quét qua 6 đỉnh đa giác; các điểm đỉnh phát sáng và xung động liên tục.
    - **Orbiting SLA Score Gauge ([SlaScoreRing.tsx](file:///c:/Users/DAT/OneDrive%20-%20ut.edu.vn/Documents/Desktop/3DMapUTH/src/components/charts/SlaScoreRing.tsx)):** Vòng quỹ đạo vệ tinh nét đứt xoay tròn mượt mà quanh đồng hồ SLA, tâm điểm số phát sáng nhịp thở và bộ đếm chuyển động mượt.
    - **Shimmering Health Bars ([BuildingRankChart.tsx](file:///c:/Users/DAT/OneDrive%20-%20ut.edu.vn/Documents/Desktop/3DMapUTH/src/components/charts/BuildingRankChart.tsx)):** Dải năng lượng ánh sáng (light shimmer) lướt liên tục dọc theo các thanh tiến độ xếp hạng của 6 tòa nhà.
    - **Live Telemetry Scrubber ([TelemetryLineChart.tsx](file:///c:/Users/DAT/OneDrive%20-%20ut.edu.vn/Documents/Desktop/3DMapUTH/src/components/charts/TelemetryLineChart.tsx)):** Đầu con trỏ thời gian phát xung nhịp pinging radar màu cyan, đồng bộ cùng thanh tua thời gian.
    - `TopCommandBar.tsx`: 5 thẻ KPI tổng hợp (SLA Score, Online APs, Active Clients, Avg Latency, Throughput), Breadcrumb phân cấp (`Toàn trường > Tòa > Tầng > AP`), bộ chọn 5 kịch bản, nút So sánh và Reset View.
    - `LayerFloatingPills.tsx`: 5 nút bật/tắt lớp 3D (Heatmap, Chùm sóng AP, Nhãn Tòa nhà, Tách tầng X-Ray, Cột sáng Cảnh báo).
    - `LeftAnalyticsDock.tsx`: Thanh tìm kiếm nhanh, lọc theo 5 mức trạng thái, Biểu đồ 4 (Xếp hạng sức khỏe tòa nhà) và Biểu đồ 6 (Treemap nguyên nhân sự cố).
    - `RightInspectorDock.tsx`: Biểu đồ 5 (SLA Score Ring), Biểu đồ 8 (Bảng Cảnh báo Ưu tiên với `[Định vị 3D]` và `[Tự động tối ưu / Auto-Fix]`), Biểu đồ 2 (Radar đối chiếu chất lượng 6 trục), Biểu đồ 7 (Scatter plot Client vs Latency có ngưỡng SLA 50ms), Biểu đồ 9 (Phổ giao thoa kênh RF 2.4GHz/5GHz), và thẻ thanh tra phần cứng AP cấp 4.
    - `BottomTimelineBar.tsx`: Cụm tua thời gian 24h, Play/Pause, tốc độ (1x, 5x, 10x), Biểu đồ 3 (Telemetry Line Chart).
    - `CompareModalDrawer.tsx`: Bảng đối chiếu trực tiếp 2 tòa nhà side-by-side.
  - **Các lớp 3D tích hợp trên CS1:**
    - `AlertPillars.tsx`: Cột sáng laser đỏ/cam thẳng đứng xung động trên các tòa/AP có sự cố nghiêm trọng (Tòa C AP-C4-02).
    - `BuildingHealthBadges.tsx`: Huy hiệu Glassmorphism nổi trên nóc 6 tòa nhà hiển thị điểm sức khỏe và trạng thái.
    - `ApNodesLayer.tsx`: Các quả cầu AP phát sáng theo màu trạng thái và sóng lan tỏa (Pulse Ring).
    - `FloorXRaySlice.tsx`: Mặt cắt tầng Hologram 2.5D với bản đồ nhiệt Canvas Heatmap RSSI.
    - `TwinCameraRig.tsx`: Bay camera mượt mà $0.6\text{s} - 0.8\text{s}$ tới tòa nhà hoặc AP được chọn.
  - **Tính năng Tự động Tối ưu hóa (Auto-Fix):** Nhấn `[Tự động tối ưu]` lập tức phục hồi AP-C4-02, tăng điểm Tòa C từ 36 (CRITICAL) lên 86 (GOOD), giải tỏa cảnh báo đỏ.
- [x] **Thiết kế & Tái cấu trúc Mặt bằng 3D Cơ sở 1 (CS1 - Số 2 Võ Oanh):**
  - **100% Hoàn thành tích hợp toàn bộ 6 mô hình 3D thực tế (.glb):** `toa_a.glb`, `toa_b.glb`, `toa_c.glb`, `toa_d.glb`, `toa_e.glb`, `toa_f.glb`.
  - Tối ưu hóa siêu nén Draco + texture PBR 2K giảm tải từ **~470 MB xuống chỉ còn ~21 MB** (giảm hơn 95% dung lượng, tải tức thì <1s, 60 FPS mượt mà trên mọi thiết bị):
    - `toa_a.glb`: 2.40 MB (gốc 66.4 MB, 385k tris)
    - `toa_b.glb`: 4.26 MB (gốc 96.6 MB)
    - `toa_c.glb`: 2.60 MB (gốc 60.6 MB)
    - `toa_d.glb`: 4.12 MB (gốc 82.5 MB)
    - `toa_e.glb`: 2.24 MB (gốc 44.5 MB, 140k tris)
    - `toa_f.glb`: 5.22 MB (gốc 120.8 MB)
  - Căn chỉnh góc xoay & tọa độ hình học chuẩn xác theo sơ đồ mặt bằng:
    - **Tòa A:** Khối duy nhất trải dài mặt tiền trung tâm `[2.0, 4.3, 18.2]`, scale `[18.7, 13.2, 8.5]`, rotation `[0, 0, 0]`.
    - **Tòa B:** Xoay $+90^\circ$ (`Math.PI / 2`) để nhánh dọc chạy dọc mép Tây và nhánh ngang ở mép Bắc.
    - **Tòa C:** Xoay $-90^\circ$ (`-Math.PI / 2`) để nhánh dọc ôm mép Đông bãi xe và nhánh ngang ở mép Bắc.
    - **Tòa D:** Đặt thẳng hàng cuối hành lang thông gió B-C `[-3.6, 4.0, -21.5]`, scale `[7.0, 4.2, 8.0]`.
    - **Tòa E:** Khối dọc chạy theo trục Bắc-Nam dọc mép ranh giới Đông `[25.9, 4.25, 14.7]`, rotation `[0, -Math.PI / 2, 0]` (đã xoay 180° để mặt tiền hướng chuẩn vào sân trường), scale `[15.2, 13.5, 11.4]`.
    - **Tòa F:** Đặt tại góc Tây Bắc phía sau Tòa B `[-19.9, 3.5, -17.3]`.
  - Quản lý tập trung qua `src/data/cs1Layout.ts` gồm 6 khối tòa nhà và 3 khu vực bãi xe.
  - Nâng cấp component `CampusMaquetteScene.tsx` với đầy đủ `CADBuildingModel` cho cả 6 tòa, cơ chế preload `useGLTF.preload` và procedural fallback dự phòng sự cố mạng.
  - Đã gỡ bỏ đường mũi tên phát sáng xuyên qua Tòa A và 3 nhãn đỏ nổi "BÃI XE", "NHÀ XE" khỏi không gian 3D giúp khung cảnh khuôn viên thông thoáng, sạch sẽ.
  - Sửa lỗi lệch màu sân cổng chính: Đồng bộ vật liệu `roadAsphalt` sang màu xám nhựa đường `#818183` và loại bỏ tấm plane trắng thừa đè lên bãi xe mặt tiền, giúp toàn bộ khoảng sân trước Cổng Chính và Tòa A đồng nhất một màu sắc liền lạc.
- [x] **Dựng sa bàn 3D Cơ sở 1 (CS1):** Mô hình kiến trúc tòa nhà, hệ thống phân tầng và định tuyến QR Code.
- [x] **Tái cấu trúc tổng thể Cơ sở 3 (CS3):**
  - Khởi tạo file cấu hình tập trung `src/data/cs3Layout.ts` quản lý 8 công trình cốt lõi và 2 khu tiện ích.
  - Căn chỉnh khớp 100% bản vẽ quy hoạch mặt bằng (Masterplan Blueprint): Cổng 1 ($X=8.0$), Cổng 2 ($X=22.0$), Bãi xe Đông, Sân bóng đá mini ($X=0, Z=-19.5$).
  - Gióng thẳng hàng mặt tiền Phòng Gym (Tòa L) và Nhà Đa Năng sát tường rào Cổng 2 ($Z=24.8$).
- [x] **Tối ưu hóa hiệu năng & Triệt tiêu Drop FPS (Rock-Solid 60 FPS trên toàn bộ thiết bị):**
  - **Tối ưu Raycasting Bounding Box trên các mô hình CAD nặng:** Thay thế thuật toán duyệt va chạm từng tam giác (hơn 2.5 triệu đa giác trong scene) bằng kiểm tra va chạm Bounding Box $O(1)$ với các ma trận tĩnh tái sử dụng (`_inverseMatrix`, `_ray`, `_hitPoint`), triệt tiêu 100% hiện tượng drop FPS / nghẽn CPU khi di chuột (mousemove).
  - **Loại bỏ `castShadow` trên `GlowingArrowPath`:** Vật thể phát sáng (neon emissive) không cần tính bóng đổ, ngăn chặn hoàn toàn việc làm bẩn (dirty) và render lại Shadow Map 60 lần/giây do chuyển động sóng sin.
  - **Tối ưu hóa Shadow Map GPU:** Thu hẹp shadow camera frustum và giảm shadow map từ 2048 xuống 1024x1024, giảm 75% áp lực VRAM và thời gian xử lý shadow pass.
  - **Điều tiết độ phân giải thích ứng (Adaptive DPR) & Throttling sự kiện:** Thiết lập `dpr={[1, 1.5]}`, `performance={{ min: 0.6 }}` cùng `<AdaptiveDpr pixelated />` và `<AdaptiveEvents />` cho cả CS1 và CS3, tự động hạ tải khi camera xoay nhanh hoặc trên màn hình Retina / 4K / High-DPI.
  - **Phục hồi Early-Z Culling phần cứng:** Loại bỏ `logarithmicDepthBuffer` (do mặt sân và đường đã được phân tách khối 3D với `polygonOffset`), cho phép GPU loại bỏ sớm các pixel bị che khuất ở cấp độ phần cứng.
  - Unmount hoàn toàn WebGL Canvas không hoạt động khi chuyển đổi giữa CS1 và CS3.
  - Sử dụng `WeakMap` cache tuned scene trong `CADBuildingModel.tsx`, ngăn chặn cấp phát 50MB trên heap V8.
  - Tắt `receiveShadow` trên tất cả mặt đường, vạch sơn, sân bóng, bãi xe và khối đế móng.
  - Tắt `castShadow` trên 7 đoạn tường rào và 4 cột cổng.
  - Bật `frustumCulled={true}` cho toàn bộ primitive và mesh con của các tòa nhà.
  - Nén lưới đa giác (mesh decimation) toàn bộ model: Tòa H (5.37MB $\rightarrow$ 935KB), Nhà Đa Năng (4.39MB $\rightarrow$ 763KB), Xưởng Ô tô (43MB $\rightarrow$ 1.6MB).
- [x] **Khắc phục lỗi Tòa J:**
  - Thay thế bằng mô hình chính thức `toakytucxa.glb` (1.63 MB, 92k tris).
  - Tách rời hoàn toàn khỏi Sân bóng đá (khoảng đệm an toàn 3.5m) và vỉa hè đường ngang (1.7m).
- [x] **Kịch bản Cinematic Tour Camera:**
  - Custom hook `useCinematicTour.ts` điều phối kịch bản bay camera GSAP, highlight phát quang phòng Gym UTH Fitness và vẽ dần tuyến đường đi từ Cổng chính.
  - Nút "Bỏ qua" (Skip Tour) phản hồi tức thì.
- [x] **Hệ sinh thái Vibe Coding & 3D Web + Blender (Toàn diện 5 Bước):**
  - **Bước 1 (Môi trường & MCP):** Node v24.16.0, Python 3.14.5, uv 0.13.6; cấu hình 5 MCP Servers (`context7`, `playwright`, `sequential-thinking`, `magic-ui`, `blender`) trên cả `.antigravity/mcp.json`, `.cursor/mcp.json` và global IDE; tải Addon Blender MCP v1.8 tại `tools/blender_mcp_addon.py`.
  - **Bước 2 (Bộ thư viện 3D):** Cài đặt thành công 10 gói thư viện Web 3D (`three`, `@types/three`, `@react-three/fiber`, `@react-three/drei`, `@react-three/rapier`, `@react-three/postprocessing`, `gsap`, `@theatre/core`, `@theatre/studio`, `framer-motion`).
  - **Bước 3 (Memory Bank):** Khởi tạo `.agent/memory/architecture.md` và `.agent/memory/progress.md`.
  - **Bước 4 (6 Kỹ năng Chuyên sâu):** Xây dựng đủ 6 file `SKILL.md` chi tiết kỹ thuật cao và đồng bộ sang `.antigravity/skills/`:
    1. `vibe-fullstack-architect`: UI component, Next.js App Router, React 19, Zustand, Magic UI.
    2. `r3f-3d-architect`: gltfjsx, zero-allocation useFrame, InstancedMesh, dispose, 60 FPS standard.
    3. `glsl-shader-wizard`: Custom shaderMaterial, Simplex Noise, Fresnel math, Bloom/ToneMapping.
    4. `blender-python-animator`: bpy automation, bottom-center origin, PBR shader node tree, Draco GLB export.
    5. `web-3d-motion-director`: ScrollTrigger, Drei ScrollControls, HTML/WebGL pointer-events isolation, camera lerping.
    6. `vibe-debugger-memory`: Memory Bank workflow, Playwright autonomous test, self-healing loop.
  - **Bước 5 (Auto-Skill Router):** Thiết lập `.agent/rules/auto-skill-router.md` (`alwaysApply: true`), cập nhật `.antigravityrules` và `.cursorrules` với quy trình 4 bước bắt buộc và format huy hiệu:
    `⚡ [Auto-Skills Activated: ...] | 🔌 [MCPs: ...]`

## 2. Các lỗi đã giải quyết (Resolved Bugs)

- **Lỗi 17 (Thanh tìm kiếm phòng trong bản đồ 2D bị nhảy xuống dưới và bị bàn phím điện thoại che mất khi quét QR 1 vào Tòa B — 2026-12-19):**
  - *Nguyên nhân:* Modal tìm phòng dùng chung trong [Indoor2DChrome.tsx](file:///c:/Users/lmh20/3DMapUTH/src/components/navigation2d/Indoor2DChrome.tsx) (và bản thuần HTML [navigation-toab-2d.html](file:///c:/Users/lmh20/3DMapUTH/public/navigation-toab-2d.html)) dùng `items-end` trên mobile cùng chiều cao động `max-h-[82dvh]`, nên khi mở bàn phím ảo hoặc gõ từ khóa làm danh sách kết quả ngắn lại, toàn bộ hộp tìm kiếm tụt xuống đáy màn hình nằm sau bàn phím; đồng thời ô `<input>` dùng `text-xs` (`12px`) gây tự động phóng to / trượt khung nhìn trên iOS Safari và chưa bám theo `window.visualViewport`.
  - *Khắc phục:*
    1. Đổi căn chỉnh modal tìm phòng trong [Indoor2DChrome.tsx](file:///c:/Users/lmh20/3DMapUTH/src/components/navigation2d/Indoor2DChrome.tsx) từ `items-end` sang ghim cố định trên đỉnh (`items-start`, `pt-[max(0.625rem,env(safe-area-inset-top))]`), đồng bộ `shrink-0` cho thanh nhập và hàng lọc tầng, cùng `flex-1 min-h-0 overflow-y-auto overscroll-contain` cho danh sách kết quả (áp dụng tự động cho Tòa B và toàn bộ 6 tòa CS1 A–F).
    2. Bám theo `window.visualViewport` (`offsetTop` & `height`) khi mở tìm kiếm trên mobile để hộp tìm kiếm luôn nằm gọn phía trên bàn phím ảo, chuyển font ô nhập sang `text-[16px] sm:text-sm` chống iOS auto-zoom, và gọi `focus({ preventScroll: true })` trong `useLayoutEffect` để không bị nhảy cuộn trang.
    3. Đồng bộ bản HTML độc lập [navigation-toab-2d.html](file:///c:/Users/lmh20/3DMapUTH/public/navigation-toab-2d.html) sang ghim đỉnh (`align-items: flex-start`), `font-size: 16px` và lắng nghe `visualViewport`.
    4. Kiểm chứng: `tsc --noEmit` (0 lỗi), ESLint (0 lỗi), `vitest run tests/unit` (34/34 pass), và Playwright mobile (`390×844` & `390×440` giả lập bàn phím mở) trên `/?campus=cs1&qr=cs1_qr_1` xác nhận tọa độ ô nhập khóa cứng tại `top = 24px` (`Δy = 0px` qua mọi trạng thái gõ lọc 0/2/18 kết quả), 0 lỗi console.
- **Lỗi 16 (Hoàn tác `SafeHtmlOverlay` về `<Html>` gốc từ commit `1e5dcb9` theo yêu cầu người dùng để xanh CI Quality Gate — 2026-12-19):**
  - *Lý do:* Commit `e2f26d3` (`update model toà D`) thêm `SafeHtmlOverlay` có `setMountSeq` trong `useEffect` gây lỗi ESLint `react-hooks/set-state-in-effect` trên CI Quality Gate. Theo yêu cầu người dùng, đã trả toàn bộ phần nhãn 3D ([CADBuildingModel.tsx](file:///c:/Users/lmh20/3DMapUTH/src/components/canvas/CADBuildingModel.tsx), [CampusMaquetteScene.tsx](file:///c:/Users/lmh20/3DMapUTH/src/components/canvas/CampusMaquetteScene.tsx), và `toa_a.heightOffset: -1.25` trong [cs1Layout.ts](file:///c:/Users/lmh20/3DMapUTH/src/data/cs1Layout.ts)) về đúng trạng thái `<Html>` gốc của commit `1e5dcb9`, giữ nguyên toàn bộ model Tòa D mới (`toa_d.glb?v=9`) và bản sửa thanh tìm kiếm 2D.
- **Lỗi 15 (Mô phỏng "Đi thử 3D → 2D" bị đứng tại khúc cua đầu, xoay vòng liên tục khi đi lệch / camera, hiện nhầm Geofence tòa cũ và cắt chéo bãi xe khi dẫn đường sang Tòa D / Tòa F — 2026-12-18):**
  - *Nguyên nhân:*
    1. `OutdoorMapMatcher.match` dùng so sánh `<` nghiêm ngặt và không khử điểm trùng đầu `remainingPoints` tại góc cua (`t ≈ 1`), kết hợp vòng lặp mô phỏng dùng `rem[1]` với ngưỡng `segDist > 0.05` khiến chấm xanh đứng chết ở ngay góc cua đầu tiên; mỗi lần bấm sang tòa khác làm `page.tsx` re-render truyền ref mới của `onHandoffTo2D` kích hoạt lại `useEffect` A* nên chỉ nhích thêm 1 đoạn rồi lại đứng.
    2. Chế độ "Thử đi lệch" cộng dồn `headingDeg + 85°` mỗi frame (60 FPS) và `simDeviateNonce` không reset khi bắt đầu/dừng mô phỏng khiến chấm xanh và camera `FOLLOW_HEADING_UP` xoay lòng vòng tại chỗ; đồng thời `OrbitControls` truyền mảng inline `target={[0, 3, 4]}` làm nhảy tâm camera khi re-render.
    3. `detectNearbyBuildingEntrance` rơi về tòa gần nhất bất kỳ làm bật nhầm thẻ Geofence "Bạn đã tới Cổng 1 Tòa B" ngay khi xuất phát từ QR 1 sang tòa khác.
    4. Các cạnh đi qua `j_center_plaza` không có trọng số phạt bãi xe nên A* cắt chéo giữa bãi xe trung tâm thay vì đi men hành lang quanh Tòa B tới Tòa D và Tòa F.
  - *Khắc phục:*
    1. Cập nhật [mapMatcher3D.ts](file:///c:/Users/lmh20/3DMapUTH/src/lib/routing/mapMatcher3D.ts): bổ sung `samplePolylinePoseAtDistance`, ưu tiên đoạn phía trước tại góc cua, tự động nâng `bestSegIdx` khi `t >= 0.999` và loại điểm trùng đầu `remainingPoints`.
    2. Cập nhật [LiveNavigationController.tsx](file:///c:/Users/lmh20/3DMapUTH/src/components/navigation/LiveNavigationController.tsx), [useLiveNavStore.ts](file:///c:/Users/lmh20/3DMapUTH/src/store/useLiveNavStore.ts) và [page.tsx](file:///c:/Users/lmh20/3DMapUTH/src/app/page.tsx): di chuyển mô phỏng liên tục theo con trỏ khoảng cách polyline `simDistanceUnitsRef`, gỡ `onHandoffTo2D` khỏi deps khởi tạo A*, khóa hướng cố định hướng ra sân khi bấm "Thử đi lệch", reset `simDeviateNonce: 0` khi start/stop, khởi tạo góc hướng theo đoạn đầu tiên và chỉ kích hoạt thẻ Geofence cho đúng tòa nhà đích.
    3. Cập nhật [CameraRig.tsx](file:///c:/Users/lmh20/3DMapUTH/src/components/canvas/CameraRig.tsx) và [CampusMaquetteScene.tsx](file:///c:/Users/lmh20/3DMapUTH/src/components/canvas/CampusMaquetteScene.tsx): làm mượt góc yaw camera theo cung tròn ngắn nhất trong `FOLLOW_HEADING_UP`, tách hằng số `DEFAULT_ORBIT_TARGET` và tắt `autoRotate` khi đang dẫn đường trực tiếp.
    4. Cập nhật [outdoorNavGraph.ts](file:///c:/Users/lmh20/3DMapUTH/src/lib/routing/outdoorNavGraph.ts): bổ sung nút hành lang `j_b_ne_corner` (`-6.8, -4.5`) và `j_b_north_pass` (`-6.8, -13.895`) cùng cờ phạt `isParkingCrossing` (`×1.65`) cho các cạnh băng qua bãi xe trung tâm, giúp lộ trình tới Tòa D và Tòa F bám sát hành lang Tòa B đúng mẫu vẽ.
    5. Đồng bộ luồng chuyển tiếp 3D → 2D ([cs1Calibration.ts](file:///c:/Users/lmh20/3DMapUTH/src/lib/geo/cs1Calibration.ts), [LiveNavigationHUD.tsx](file:///c:/Users/lmh20/3DMapUTH/src/components/navigation/LiveNavigationHUD.tsx), [FloorClimbTransitionModal.tsx](file:///c:/Users/lmh20/3DMapUTH/src/components/ui/FloorClimbTransitionModal.tsx), [page.tsx](file:///c:/Users/lmh20/3DMapUTH/src/app/page.tsx)): khi kết thúc "Đi thử 3D → 2D" / Live 3D tới cửa tòa nhà, mở đúng wizard `FloorClimbTransitionModal` chọn cổng vào (tự chọn sẵn đúng cổng vừa đi tới ở 3D, vẫn cho đổi sang bất kỳ cổng nào khác) → animation leo lên tầng đích bằng đúng cầu thang gần cổng đã chọn → mở bản đồ 2D xuất phát từ đúng cầu thang đó (kèm luồng 2 chặng riêng của Cổng 2 Tòa C).
    6. Bổ sung unit test hồi quy trong [outdoorNavGraph.test.ts](file:///c:/Users/lmh20/3DMapUTH/tests/unit/outdoorNavGraph.test.ts) (34/34 test đạt, `tsc --noEmit` & ESLint 0 lỗi).

- **Lỗi 14 (Chọn cổng vào trên các tòa nhà CS1 nhưng lên tầng trên lại bị nhảy sang cầu thang gần phòng đích thay vì cầu thang gần cổng đã chọn + Luồng 2 chặng Cổng 2 → CT1 → Lên tầng tại Tòa C — 2026-12-16):**
  - *Nguyên nhân:* `FloorClimbTransitionModal` không truyền cổng đã chọn của các tòa A/C/D/E/F về `page.tsx`, và toàn bộ 6 navigator (`Building[A..F]2DNavigator`) tự ghi đè điểm xuất phát tầng trên bằng cầu thang gần phòng đích (`getNearestStairIdBuilding*` / `initialRoom.nearestStairs`). Ngoài ra Cổng 2 Tòa C (góc chữ L) không có cầu thang trực tiếp ngay cổng nên cần dẫn đi bộ Tầng Trệt tới CT1 trước khi leo tầng.
  - *Khắc phục:*
    1. Bổ sung ánh xạ chuẩn cổng → cầu thang gần nhất cho toàn bộ 6 tòa CS1 (`getNearestStairForGateBuilding[A,C,D,E,F]` trong [indoor2dRouting.ts](file:///c:/Users/lmh20/3DMapUTH/src/lib/navigation2d/indoor2dRouting.ts), thêm `CT5` vào `BUILDING_A_STAIRS` & định tuyến Tầng 1 theo đúng cầu thang đang chọn, giữ đúng mapping `f_gate_2` Tây → `CT1` và `f_gate_1` Đông → `CT2` ở Tòa F).
    2. Cập nhật [FloorClimbTransitionModal.tsx](file:///c:/Users/lmh20/3DMapUTH/src/components/ui/FloorClimbTransitionModal.tsx) và [page.tsx](file:///c:/Users/lmh20/3DMapUTH/src/app/page.tsx) truyền đúng mã cổng đã chọn (`initialEntryGate`) cho tất cả 6 tòa A, B, C, D, E, F.
    3. Cập nhật toàn bộ 6 navigator (`Building[A..F]2DNavigator.tsx`) khởi tạo cầu thang xuất phát theo đúng cầu thang gần cổng đã chọn, đồng bộ cầu thang khi đổi cổng ở Tầng Trệt và giữ nguyên điểm xuất phát khi đổi phòng đích.
    4. Xây dựng luồng 2 chặng cho **Cổng 2 Tòa C** (không có cầu thang tại cổng) giống luồng QR 1 Tòa B: bổ sung `BuildingCFloorClimbModal` trong [FloorClimbTransitionModal.tsx](file:///c:/Users/lmh20/3DMapUTH/src/components/ui/FloorClimbTransitionModal.tsx), tích hợp Chặng 1/2 (`Tầng Trệt`: `Cổng 2 → CT1` với nút `Lên Tầng X (Phòng) →` / `Tiếp tục • Lên Tầng X →` và tự mở modal sau khi `Đi thử 2D` tới CT1) → Chặng 2/2 (`Tầng X`: `CT1 → Phòng đích`) trong [BuildingC2DNavigator.tsx](file:///c:/Users/lmh20/3DMapUTH/src/components/navigation2d/BuildingC2DNavigator.tsx), cùng bộ unit test gộp vào [indoorCorridorSnap.test.ts](file:///c:/Users/lmh20/3DMapUTH/tests/unit/indoorCorridorSnap.test.ts).
- **Lỗi 13 (Đổi tầng trên bản đồ 2D làm mất phòng đích đang chọn — VD từ B.302 Tầng 3 sang Tầng 2 bị tự đổi thành B.201):**
  - *Khắc phục:* Bỏ hành vi ghi đè `selectedRoomId` trong `onSelectFloor` / `handleSelectFloor` trên toàn bộ 6 tòa (`BuildingA..F2DNavigator.tsx` và `public/navigation-toab-2d.html`).
  - Khi xem tầng khác với tầng của phòng đích: giữ nguyên phòng đích trên thanh tiêu đề (kèm badge đúng tầng của phòng đích, VD `Tòa B • B.302 [T3]`) và thẻ đáy, ẩn sạch đường dẫn/ghim đỏ trên tầng đang xem, hiển thị nút pill `Về đích <Phòng> (<Tầng>)` để quay lại 1 chạm, và tự động chuyển về đúng tầng đích khi bấm `Đi thử 2D` / `Bước thật`.
- **Lỗi 12 (Đồng bộ điểm xuất phát trên các tầng trên là cầu thang/thang máy gần nhất thay vì cổng cho toàn bộ 6 tòa CS1: A, B, C, D, E, F):**
  - *Khắc phục:*
    1. Tòa B ([BuildingB2DNavigator.tsx](file:///c:/Users/lmh20/3DMapUTH/src/components/navigation2d/BuildingB2DNavigator.tsx)) & [Indoor2DChrome.tsx](file:///c:/Users/lmh20/3DMapUTH/src/components/navigation2d/Indoor2DChrome.tsx): tự động chọn `CT1`–`CT4` gần nhất trên Tầng 1–3, đổi tiêu đề menu sang `Điểm xuất phát (Cầu thang)`, cập nhật nhãn `Tầng X • CT*` / `Từ CT*` và nút chọn `CT1`–`CT4` trên Toàn cảnh.
    2. Tòa A, C, D, E, F ([indoor2dRouting.ts](file:///c:/Users/lmh20/3DMapUTH/src/lib/navigation2d/indoor2dRouting.ts) + `Building[A,C,D,E,F]2DNavigator.tsx`): bổ sung `BUILDING_[A,C,D,E,F]_STAIRS` và hàm `getNearestStairIdBuilding*` tự động chọn cầu thang/thang máy gần nhất khi lên tầng trên (`A: CT6/CT3/CT4`, `C: CT1/CT2`, `D: CT1/CT2/Thang máy`, `E: CT1/CT2`, `F: CT1/CT2/Thang máy`), đồng thời giữ nguyên hệ thống cổng vào tại `Tầng Trệt`.
- **Lỗi 11 (Chuẩn hóa vị trí CT6 & đường chỉ dẫn Tầng 1 Tòa A — từ CT6 vào cánh phải & Hội trường, không vẽ đường kẻ bên trái Hội trường):**
  - *Khắc phục:*
    1. Dời `a_1_ct6` ([buildingA2dData.ts](file:///c:/Users/lmh20/3DMapUTH/src/data/buildingA2dData.ts)) xuống ngoài mép dưới cánh phải (`x: 1068, y: 378, width: 48, height: 50`) khớp hoàn toàn với Tầng Trệt; mở khe cửa vào hành lang Tầng 1 tại `x = 1004..1040` ([BuildingA2DNavigator.tsx](file:///c:/Users/lmh20/3DMapUTH/src/components/navigation2d/BuildingA2DNavigator.tsx)).
    2. Cập nhật `computeRouteBuildingA` ([indoor2dRouting.ts](file:///c:/Users/lmh20/3DMapUTH/src/lib/navigation2d/indoor2dRouting.ts)): mọi phòng cánh phải (`A104`, `A102`, `WC`, `A103`, `A101`, `CT5`) và `Hội trường` trên Tầng 1 xuất phát từ `CT6` (`1068, 403`) qua lối hành lang `x = 1022` vào đúng cửa; bên trái Hội trường (`Phòng đào tạo • TT-TV`, `CT1`–`CT4`) ẩn hoàn toàn đường kẻ & chấm định vị. Kiểm chứng 100/100 tuyến Tòa A đạt **0 va chạm**.
- **Lỗi 10 (Đường dẫn tới các cầu thang ngoài trời CT1, CT2, CT6 Tòa A đi xuyên qua tường/phòng):**
  - *Khắc phục:* Bổ sung tuyến đi vòng theo lối hành lang ngoài trời phía Bắc (`y = 32`), phía Nam (`y = 472`) và men theo góc ngoài Sảnh Chính (`x = 362`, `x = 758`) cho `CT1`, `CT2`, `CT6` trong `computeRouteBuildingA` ([indoor2dRouting.ts](file:///c:/Users/lmh20/3DMapUTH/src/lib/navigation2d/indoor2dRouting.ts)) đúng theo sơ đồ thực tế (đi xuyên qua Sảnh Chính ra cổng cùng phía nếu xuất phát từ cổng đối diện, tuyệt đối không xuyên qua phòng học hay tường tòa nhà).
- **Lỗi 9 (Đường dẫn 2D Tòa A đâm xuyên vào trong các phòng toàn chiều cao cánh như P.HTSV, P.ĐSTĐC, P.Đào tạo):**
  - *Nguyên nhân:* `computeRouteBuildingA` chỉ xét `cy < 248` để chọn cạnh trên/dưới nên các phòng có chiều cao kéo dài qua trục hành lang `y = 248` (tâm `cy = 250`) bị nối thẳng vào giữa phòng rồi chĩa dọc lên mép tường trên (`y = 128`).
  - *Khắc phục:* Cập nhật `computeRouteBuildingA` trong `src/lib/navigation2d/indoor2dRouting.ts` dừng tuyến đường gọn ngay tại mép cửa hướng ra hành lang/sảnh chính (`rightX` với cánh trái, `leftX` với cánh phải, mép gần cầu thang với Hội trường, và mép phải với Phòng thường trực từ Cổng 1).
- **Lỗi 8 (Gộp phòng Trung tâm điều hành vào Phòng mô phỏng ĐSTĐC tại Tòa A 2D):**
  - *Yêu cầu:* Xóa khối phòng `TT Điều hành` (`a_0_ttdh`) nằm riêng lẻ giữa Sảnh chính Tầng Trệt Tòa A và gộp tên `Trung tâm điều hành` ngay dưới `Phòng mô phỏng ĐSTĐC` (cánh phải) vì cả hai là chung một phòng.
  - *Khắc phục:*
    1. Xóa phòng `a_0_ttdh` trong `src/data/buildingA2dData.ts`, cập nhật thông tin `a_0_dstdc` và ánh xạ từ khóa `dieu hanh` / `ttdh` trong `getRoomAByCode()` trỏ thẳng về `a_0_dstdc`.
    2. Cập nhật `src/components/navigation2d/BuildingA2DNavigator.tsx` hiển thị nhãn 2 dòng `Phòng mô phỏng ĐSTĐC` + `Trung tâm điều hành` ngay dưới trong cùng khối phòng cánh phải.
    3. Đồng bộ gộp bản ghi tìm kiếm `P.TTĐH` vào `P.ĐSTĐC` trong `src/data/cs1RoomsData.json`.
- **Lỗi 7 (Dẫn đường 2D Tòa B vẽ sai vị trí phòng khi chuyển sang khu vực khác):**
  - *Hiện tượng:* Khi người dùng đã chọn chỉ đường đến một phòng (VD: `B.001` thuộc Phần 1) rồi chuyển sang xem Phần 2 hoặc Phần 3, đường dẫn màu xanh và chấm định vị vẫn lấy tọa độ `partCoords.door` của phòng cũ áp vào hệ tọa độ SVG của khu vực mới (chỉ nhầm vào giữa `B.005` hoặc `B.009`).
  - *Khắc phục:*
    1. Chặn tính toán `routeWaypoints` (`return []`) và ẩn `IndoorLiveTrackingLayer` khi `activePart !== 'master'` mà `selectedRoom` không thuộc `activePart` / `currentFloor` đang hiển thị (`src/components/navigation2d/BuildingB2DNavigator.tsx`, đồng bộ `public/navigation-toab-2d.html`).
    2. Giữ nguyên phòng đích khi chuyển khu vực bằng `handleSwitchActivePart`, thêm nút pill `Về đích <Phòng>` và tự động quay về khu vực đích (hoặc Toàn cảnh nếu xuyên cánh) khi bấm `Đi thử 2D` / `Bước thật`.
    3. Bảo toàn nguyên vẹn logic xuyên cánh (`Cổng 1 → Phần 1`, `Cổng 2 → Phần 2`, `Cổng 3 → Phần 3`, chọn phòng khác cánh tự nhảy ra **Toàn cảnh**).
- **Lỗi 6 (Nhấp nháy sọc vằn / Shadow Acne & Z-fighting mặt sân CS1):**
  - *Hiện tượng:* Bề mặt sân trường và lối đi giữa Tòa B và Tòa D xuất hiện sọc vằn xám/trắng nhấp nháy moiré liên tục khi xoay camera.
  - *Nguyên nhân:*
    1. `directionalLight` thiếu `shadow-bias` và `shadow-normalBias`, gây ra hiện tượng tự đổ bóng sọc vằn (shadow acne) trên mặt phẳng nằm ngang.
    2. Hai mặt phẳng 2D `planeGeometry` nền tổng và sân trường chỉ cách nhau 0.01m, gây Z-fighting khi camera ở xa với `near: 0.1`.
    3. `ContactShadows` tạo một tấm quad trong suốt ở $Y=0.02$ đè trực tiếp lên mặt đường và hành lang $Y=0.02$.
  - *Khắc phục:*
    1. Bổ sung `shadow-bias={-0.0004}` và `shadow-normalBias={0.02}` vào `directionalLight`, đổi loại bóng thành `THREE.PCFSoftShadowMap`.
    2. Chuyển sang khối đế hộp có độ dày (`boxGeometry` 140x0.04x140m ở $Y=-0.02$ và sân 68x0.02x64m ở $Y=+0.01$).
    3. Thêm `polygonOffset: true` (`factor: -2, units: -2`) cho `roadAsphalt` và `walkwayPavement` tại $Y=0.025$.
    4. Nâng `camera.near` từ `0.1` lên `0.5` và bật `logarithmicDepthBuffer: true` trên WebGL context.
    5. Gỡ bỏ `ContactShadows` triệt tiêu xung đột rendering giống chuẩn CS3.
- **Lỗi 5 (Build Error Turbopack Unexpected token ','):** Lỗi cú pháp do dòng mô tả và key `scale` bị lặp trong cấu hình Tòa D tại `src/data/cs1Layout.ts`. Đã làm sạch toàn bộ đối tượng cấu hình và kiểm chứng `next build` thành công hoàn toàn.
- **Lỗi 1 (Drop FPS chu kỳ 4s):** Do chạy song song 2 WebGL Canvas và clone scene deep 50MB mỗi frame. Đã khắc phục bằng conditional unmount và WeakMap scene cache.
- **Lỗi 2 (Z-Fighting đường xe & sân bóng):** Do cao độ $Y$ bị trùng nhau ($Y=0.03$). Đã nâng sân bóng và móng tòa nhà lên $Y=0.10$ và tịnh tiến trục đường ngang về $Z=-11.0$.
- **Lỗi 3 (2 tòa J dính chùm):** File model cũ chứa 2 khối nhà hàn dính vào nhau. Đã thay bằng `toakytucxa.glb` chuẩn 1 khối.
- **Lỗi 4 (Lộ dữ liệu cá nhân trên GitHub):** Đã thu hồi toàn bộ báo cáo phân tích nội bộ, task Jira, CSV học vụ khỏi git tracking qua `.gitignore` và giữ nguyên trên máy cục bộ.

## 3. Kế hoạch tiếp theo (Roadmap / Next Steps)

- [ ] Tích hợp hiệu ứng Post-processing (Bloom nhẹ cho ống ánh sáng NavigationPath3D).
- [ ] Bổ sung bảng thông tin chi tiết từng phòng học khi click vào Tòa J và Tòa H.
- [ ] Tích hợp kết nối trực tiếp với Blender qua `blender-mcp` để tinh chỉnh chi tiết nội thất phòng học.
- [ ] Tự động hóa bộ test Playwright kiểm tra canvas render và bắt lỗi WebGL trên mobile viewport.
