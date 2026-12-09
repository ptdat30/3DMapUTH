# Daily QA Test Plan — 2026-12-08 (DRY-RUN PREVIEW)

- **Chế độ vận hành:** `CHANGE_DRIVEN`
- **HEAD Commit:** `3c128f2`
- **Tác giả kế hoạch:** QA Lead Agent

## 1. Biến động mã nguồn quét lúc Standup (08:00)
- `3c128f2` (2026-12-06 • repo-visualizer): **docs(viz): update repo-visualizer diagram.svg**
- `a9f6eb3` (2026-12-07 • Dat): **feat(routing,3d): add 12 building entrances, nearest-entrance A* routing & clean Google Maps destination pin**

### Danh sách file `src/` chịu tác động
- `src/components/canvas/UserLocationBeacon3D.tsx`
- `src/components/ui/WebArCompassModal.tsx`
- `src/data/cs1Layout.ts`
- `src/data/cs1OutdoorRouting.ts`
- `src/lib/geo/cs1Calibration.ts`
- `src/lib/routing/outdoorNavGraph.ts`

## 2. Mục tiêu công việc ngày 2026-12-08
1. **[QA Lead]** Phân tích Boundary Value & Edge Cases cho các vùng bị ảnh hưởng: Three.js / R3F 3D Campus Rendering, General Application Source, 3D/2D Navigation, Calibration & A* Routing.
2. **[SDET]** Bổ sung/cập nhật Unit & Integration tests tương ứng trong `tests/unit/` và `tests/integration/` (tuyệt đối không sửa `src/`).
3. **[Test Runner]** Thực thi `npm run test:coverage` + `npm run test:e2e`, kiểm tra `guardrails` và phân loại lỗi (`APP_BUG` vs `TEST_BUG`).

## 3. Trọng tâm nâng Coverage (Coverage Hotspots)
- *(Chưa có dữ liệu `coverage-summary.json` — sẽ đo ở chu kỳ 08:30)*

## 4. Hàng đợi [NEEDS_HUMAN_REVIEW] (Circuit Breaker ≥ 3)
- *(Không có task nào bị kẹt từ ngày trước)*

## 5. Ràng buộc an toàn bắt buộc
- Read-only tuyệt đối với `src/`, `prisma/`, `public/`.
- Nếu phát hiện lỗi ở `src/`, chỉ ghi Bug Report, **không tự ý sửa code chính**.
