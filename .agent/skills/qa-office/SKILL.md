---
name: qa-office
description: Điều phối "Văn phòng Phát triển & Kiểm thử Phần mềm Ảo" (Virtual QA Office) với 3 nhân sự QA Lead, SDET và Test Runner chạy theo lịch /schedule hoặc thủ công (--run-now / --dry-run) trong Antigravity IDE.
---

# Virtual QA Office — Quy Trình Điều Phối Đa Agent Trong Antigravity IDE

Sử dụng skill này khi chạy chu trình QA định kỳ (`/schedule`), khi người dùng yêu cầu kiểm thử tự động theo thay đổi mới nhất của dự án, hoặc khi chạy bảo trì hệ thống test.

## LUẬT CỨNG KHÔNG ĐƯỢC VI PHẠM (CRITICAL GUARDRAILS)
1. **READ-ONLY với code chính:** Tuyệt đối không tạo, sửa hay xóa bất kỳ file nào trong `src/`, `prisma/`, `public/`.
2. **Không tự ý sửa bug trong `src/`:** Phát hiện bug code chính $\rightarrow$ ghi vào Bug Report kèm stack trace & đề xuất hướng sửa, giữ nguyên `src/`.
3. **Phạm vi ghi hợp lệ:** Chỉ ghi trong `tests/` và `.qa-office/`.
4. **Circuit Breaker (`max_retries = 3`):** Mỗi lỗi kịch bản test chỉ tự sửa + chạy lại tối đa **3 lần**. Vẫn fail $\rightarrow$ gắn `[NEEDS_HUMAN_REVIEW]` và chuyển sang task tiếp theo.
5. **Audit Log:** Mọi pha đều phải đi qua CLI `.qa-office/orchestrator/scheduler.ts` để ghi log `.qa-office/logs/YYYY-MM-DD.jsonl` và kiểm tra Guardrails.

---

## Quy Trình Vận Hành Theo Khung Giờ Hành Chính (08:00 – 17:30)

### 1. Kiểm tra trạng thái & Bắt đầu pha (Orchestrator CLI)
Luôn chạy lệnh kiểm tra trước để biết đang ở pha nào (`STANDUP`, `WORK_CYCLE`, `LUNCH_BREAK`, `CHECKOUT`, hoặc `OFF_HOURS`):

```powershell
# Chạy thử toàn chu trình ngay lập tức (không đợi giờ hành chính):
npm run qa:run-now

# Mô phỏng kiểm tra không ghi đè test / không chạy heavy E2E:
npm run qa:dry-run

# Chạy từng pha cụ thể theo lịch /schedule:
npm run qa:standup
npm run qa:cycle
npm run qa:checkout
```

### 2. Điều phối 3 Subagent IDE (Khi chạy trong Antigravity)
Dựa trên kết quả từ `npm run qa:standup` (hoặc `--run-now`), kích hoạt lần lượt hoặc theo pipeline:

1. **Bước 1 — QA Lead Agent** (`.qa-office/agents/qa-lead.md`, dùng `sequential-thinking` MCP):
   - Đọc `git diff` / `git log` + `.qa-office/plans/daily-plan-YYYY-MM-DD.md` + `coverage/coverage-summary.json`.
   - Bổ sung/tinh chỉnh các ca kiểm thử Edge Case & Boundary Value Analysis cụ thể theo thay đổi code mới nhất (hoặc chọn module coverage thấp nhất nếu ở chế độ *Maintenance Mode*).
2. **Bước 2 — SDET Agent** (`.qa-office/agents/sdet.md`, dùng `context7` MCP nếu cần API Vitest/Playwright mới):
   - Dựa trên Daily Plan, viết mới / refactor test trong `tests/unit/`, `tests/integration/`, `tests/e2e/`, và `tests/fixtures/` + `tests/helpers/`.
   - **Tuyệt đối không chạm `src/`.**
3. **Bước 3 — Test Runner & Bug Reporter Agent** (`.qa-office/agents/test-runner.md`, kết hợp `playwright` MCP / `browser` subagent cho E2E):
   - Chạy `npm run qa:cycle` (thực thi Vitest + Coverage + Playwright E2E + Guardrails check).
   - Phân loại lỗi:
     - `TEST_BUG`: trả lại SDET sửa (tối đa **3 lần** theo Circuit Breaker).
     - `APP_BUG`: **không sửa `src/`**, lập Bug Report chi tiết.
4. **Bước 4 — Check-out cuối ngày (17:30 hoặc kết thúc `--run-now`):**
   - Chạy `npm run qa:checkout` để chốt `.qa-office/reports/report-YYYY-MM-DD.md` (Coverage, Pass/Fail, Bug list + `[NEEDS_HUMAN_REVIEW]`) và tắt toàn bộ tiến trình nền đến `08:00` hôm sau.

## Gợi ý cài đặt `/schedule` trong Antigravity IDE
Người dùng có thể thiết lập các lịch cron sau bằng `/schedule`:
- `0 8 * * 1-5` — **Morning Standup:** *"Kích hoạt skill qa-office thực hiện Morning Standup (08:00) cho dự án 3DMapUTH."*
- `0 10,14,16 * * 1-5` — **Working Cycles (cách 2h, né nghỉ trưa):** *"Kích hoạt skill qa-office chạy 1 chu kỳ SDET + Test Runner + Guardrails."*
- `30 17 * * 1-5` — **Check-out & Report:** *"Kích hoạt skill qa-office thực hiện Check-out 17:30, xuất báo cáo cuối ngày và dừng toàn bộ tiến trình."*
