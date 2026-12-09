// ============================================================================
// Audit Logger, Daily Plan Writer (08:00), & End-of-Day Report Writer (17:30)
// ============================================================================

import fs from 'node:fs';
import path from 'node:path';
import type {
  AgentRole,
  AuditLogEntry,
  CoverageTotals,
  GitChangeReport,
  GuardrailCheckResult,
  OfficePhase,
  OfficeRuntimeState,
} from './types';

export function appendAuditLog(
  rootDir: string,
  logsDirRel: string,
  entry: Omit<AuditLogEntry, 'timestamp' | 'date'>,
  dateStr: string
): void {
  const dir = path.join(rootDir, logsDirRel);
  fs.mkdirSync(dir, { recursive: true });
  const filePath = path.join(dir, `${dateStr}.jsonl`);

  const full: AuditLogEntry = {
    timestamp: new Date().toISOString(),
    date: dateStr,
    ...entry,
  };
  fs.appendFileSync(filePath, `${JSON.stringify(full)}\n`, 'utf8');
}

export function logToConsole(agent: AgentRole, phase: OfficePhase, message: string): void {
  const time = new Date().toLocaleTimeString('vi-VN', { hour12: false });
  console.log(`[${time}] [${phase}] [${agent}] ${message}`);
}

export function writeDailyPlanMarkdown(
  rootDir: string,
  plansDirRel: string,
  gitReport: GitChangeReport,
  coverage: CoverageTotals | null,
  state: OfficeRuntimeState,
  dryRun = false
): string {
  const planFileName = dryRun
    ? `daily-plan-${gitReport.dateStr}.dry-run.md`
    : `daily-plan-${gitReport.dateStr}.md`;
  const absPath = path.join(rootDir, plansDirRel, planFileName);
  fs.mkdirSync(path.dirname(absPath), { recursive: true });

  const quarantineEntries = Object.values(state.retriesByCase).filter(
    (entry) => entry.needsHumanReview
  );

  const commitsBlock =
    gitReport.recentCommits.length > 0
      ? gitReport.recentCommits
          .map(
            (c) =>
              `- \`${c.hash}\` (${c.date} • ${c.author}): **${c.subject}**`
          )
          .join('\n')
      : '- *(Không ghi nhận commit code mới từ hôm trước — kích hoạt Chế độ Bảo trì)*';

  const changedFilesBlock =
    gitReport.changedSrcFiles.length > 0
      ? gitReport.changedSrcFiles.map((f) => `- \`${f}\``).join('\n')
      : '- *(Không có file `src/` nào thay đổi)*';

  const lowCovBlock =
    coverage && coverage.lowestFiles.length > 0
      ? coverage.lowestFiles
          .map((item) => `- \`${item.file}\` — Lines Coverage: **${item.linesPct}%**`)
          .join('\n')
      : '- *(Chưa có dữ liệu `coverage-summary.json` — sẽ đo ở chu kỳ 08:30)*';

  const tasksBlock =
    gitReport.mode === 'CHANGE_DRIVEN'
      ? [
          `1. **[QA Lead]** Phân tích Boundary Value & Edge Cases cho các vùng bị ảnh hưởng: ${
            gitReport.impactedDomains.join(', ') || 'Source changes'
          }.`,
          '2. **[SDET]** Bổ sung/cập nhật Unit & Integration tests tương ứng trong `tests/unit/` và `tests/integration/` (tuyệt đối không sửa `src/`).',
          '3. **[Test Runner]** Thực thi `npm run test:coverage` + `npm run test:e2e`, kiểm tra `guardrails` và phân loại lỗi (`APP_BUG` vs `TEST_BUG`).',
        ].join('\n')
      : [
          '1. **[MAINTENANCE MODE]** Tập trung nâng độ phủ Unit/Integration test cho các file có coverage thấp nhất ở bảng dưới.',
          '2. **[SDET]** Rà soát & tinh gọn `tests/fixtures/` và Page Objects trong `tests/helpers/`.',
          '3. **[Test Runner]** Chạy full regression suite + đo lại delta Coverage cuối ngày.',
        ].join('\n');

  const humanReviewBlock =
    quarantineEntries.length > 0
      ? quarantineEntries
          .map(
            (q) =>
              `- **[NEEDS_HUMAN_REVIEW]** \`${q.caseId}\` (${q.file}) — đã retry ${q.retries} lần`
          )
          .join('\n')
      : '- *(Không có task nào bị kẹt từ ngày trước)*';

  const content = `# Daily QA Test Plan — ${gitReport.dateStr}${dryRun ? ' (DRY-RUN PREVIEW)' : ''}

- **Chế độ vận hành:** \`${gitReport.mode}\`
- **HEAD Commit:** \`${gitReport.headCommit}\`
- **Tác giả kế hoạch:** QA Lead Agent

## 1. Biến động mã nguồn quét lúc Standup (08:00)
${commitsBlock}

### Danh sách file \`src/\` chịu tác động
${changedFilesBlock}

## 2. Mục tiêu công việc ngày ${gitReport.dateStr}
${tasksBlock}

## 3. Trọng tâm nâng Coverage (Coverage Hotspots)
${lowCovBlock}

## 4. Hàng đợi [NEEDS_HUMAN_REVIEW] (Circuit Breaker ≥ 3)
${humanReviewBlock}

## 5. Ràng buộc an toàn bắt buộc
- Read-only tuyệt đối với \`src/\`, \`prisma/\`, \`public/\`.
- Nếu phát hiện lỗi ở \`src/\`, chỉ ghi Bug Report, **không tự ý sửa code chính**.
`;

  fs.writeFileSync(absPath, content, 'utf8');
  return path.relative(rootDir, absPath).replace(/\\/g, '/');
}

export function writeEndOfDayReportMarkdown(
  rootDir: string,
  reportsDirRel: string,
  dateStr: string,
  gitReport: GitChangeReport,
  coverage: CoverageTotals | null,
  guardrails: GuardrailCheckResult,
  state: OfficeRuntimeState,
  dryRun = false
): string {
  const fileName = dryRun
    ? `report-${dateStr}.dry-run.md`
    : `report-${dateStr}.md`;
  const absPath = path.join(rootDir, reportsDirRel, fileName);
  fs.mkdirSync(path.dirname(absPath), { recursive: true });

  const suites = state.cycleResultsToday;
  const totalTests = suites.reduce((acc, s) => acc + s.totalTests, 0);
  const totalPassed = suites.reduce((acc, s) => acc + s.passedTests, 0);
  const totalFailed = suites.reduce((acc, s) => acc + s.failedTests, 0);
  const totalSkipped = suites.reduce((acc, s) => acc + s.skippedTests, 0);

  const suiteTableRows =
    suites.length > 0
      ? suites
          .map(
            (s) =>
              `| ${s.suiteName} | ${s.dryRun ? 'DRY-RUN' : s.passed ? 'PASS' : 'FAIL'} | ${s.totalTests} | ${s.passedTests} | ${s.failedTests} | ${s.skippedTests} | ${(s.durationMs / 1000).toFixed(1)}s |`
          )
          .join('\n')
      : '| *(Chưa có suite nào chạy hôm nay)* | — | 0 | 0 | 0 | 0 | 0s |';

  const coverageSection = coverage
    ? `| Metric | Tỷ lệ phủ (%) |
|---|---|
| Lines | **${coverage.linesPct}%** |
| Statements | **${coverage.statementsPct}%** |
| Functions | **${coverage.functionsPct}%** |
| Branches | **${coverage.branchesPct}%** |`
    : '> *(Chưa có số liệu coverage — chạy `npm run test:coverage` ở chu kỳ tiếp theo để cập nhật)*';

  const allFailures = suites.flatMap((s) => s.failures);
  const appBugs = allFailures.filter((f) => f.classification === 'APP_BUG');
  const reviewQueue = Object.values(state.retriesByCase).filter(
    (entry) => entry.needsHumanReview
  );

  const bugsSection =
    appBugs.length > 0
      ? appBugs
          .map(
            (b, i) => `### Bug #${i + 1}: ${b.title}
- **Mã case:** \`${b.caseId}\`
- **File test phát hiện:** \`${b.file}\`
- **Phân loại:** \`${b.classification}\`
- **Lệnh tái hiện:** \`${b.reproCommand}\`
- **Đề xuất hướng sửa (không sửa trực tiếp):** ${b.suggestedDeveloperFix}
- **Chi tiết & Stack trace:**
\`\`\`text
${b.errorMessage}
${b.stackTrace}
\`\`\``
          )
          .join('\n\n')
      : '- Không phát hiện bug mới ở source code chính trong ngày.';

  const humanReviewSection =
    reviewQueue.length > 0
      ? reviewQueue
          .map(
            (item) =>
              `- **[NEEDS_HUMAN_REVIEW]** \`${item.caseId}\` (\`${item.file}\`) — Retries: ${item.retries}/3 — Lỗi cuối: \`${item.lastError.split('\n')[0]}\``
          )
          .join('\n')
      : '- Không có test case nào vượt ngưỡng Circuit Breaker (3 lần).';

  const guardrailStatus = guardrails.passed
    ? 'PASS — 100% file trong `src/`, `prisma/`, `public/` nguyên vẹn (Read-Only Verified).'
    : `VIOLATION DETECTED — ${guardrails.violations.join('; ')} (Đã rollback: ${
        guardrails.rolledBackFiles.join(', ') || 'Không'
      })`;

  const content = `# Virtual QA Office — Báo Cáo Tổng Kết Ngày ${dateStr}${dryRun ? ' (DRY-RUN)' : ''}

- **Trạng thái Check-out:** Hoàn tất đóng ca (17:30), dừng toàn bộ tiến trình tới 08:00 sáng hôm sau
- **Chế độ trong ngày:** \`${gitReport.mode}\` (HEAD: \`${gitReport.headCommit}\`)
- **Tổng hợp kết quả:** **${totalPassed}/${totalTests} PASS** | **${totalFailed} FAIL** | **${totalSkipped} SKIP**
- **Kiểm tra Guardrails:** ${guardrailStatus}

## 1. Kết quả thực thi theo từng bộ Test
| Bộ kiểm thử | Trạng thái | Tổng | Pass | Fail | Skip | Thời lượng |
|---|---|---:|---:|---:|---:|---:|
${suiteTableRows}

## 2. Báo cáo Test Coverage (Vitest V8)
${coverageSection}

## 3. Danh sách Bug mới phát hiện (APP_BUG)
${bugsSection}

## 4. Hàng đợi cần Con người kiểm tra [NEEDS_HUMAN_REVIEW]
${humanReviewSection}

## 5. Nhật ký kiểm toán (Audit Trail)
- Chi tiết toàn bộ hoạt động có timestamp được lưu tại: \`.qa-office/logs/${dateStr}.jsonl\`
`;

  fs.writeFileSync(absPath, content, 'utf8');
  return path.relative(rootDir, absPath).replace(/\\/g, '/');
}
