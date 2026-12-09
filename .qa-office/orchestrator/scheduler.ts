// ============================================================================
// Virtual QA Office — Core Scheduler & Multi-Mode CLI Orchestrator
// Supports:
//   tsx .qa-office/orchestrator/scheduler.ts standup
//   tsx .qa-office/orchestrator/scheduler.ts cycle [--with-e2e]
//   tsx .qa-office/orchestrator/scheduler.ts checkout
//   tsx .qa-office/orchestrator/scheduler.ts --run-now [--dry-run] [--with-e2e]
//   tsx .qa-office/orchestrator/scheduler.ts daemon
// ============================================================================

import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
  readCoverageSummary,
  scanGitChanges,
} from './git-watcher';
import {
  takeProtectedSnapshot,
  verifyGuardrails,
} from './guardrails';
import {
  appendAuditLog,
  logToConsole,
  writeDailyPlanMarkdown,
  writeEndOfDayReportMarkdown,
} from './reporter';
import {
  applyCircuitBreaker,
  classifyFailureOrigin,
  loadOfficeState,
  recordCycleSummary,
  resetDailyCycleResultsIfNewDay,
  saveOfficeState,
  suggestDeveloperFix,
} from './state-machine';
import type {
  ClassifiedFailure,
  OfficeConfig,
  OfficePhase,
  SuiteExecutionSummary,
} from './types';

const ROOT_DIR = process.cwd();
const CONFIG_PATH = path.join(ROOT_DIR, '.qa-office', 'office.config.json');

function loadConfig(): OfficeConfig {
  const raw = fs.readFileSync(CONFIG_PATH, 'utf8');
  return JSON.parse(raw) as OfficeConfig;
}

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((n) => Number.parseInt(n, 10));
  return h * 60 + m;
}

export function resolveCurrentOfficePhase(
  config: OfficeConfig,
  now: Date = new Date()
): OfficePhase {
  const day = now.getDay();
  if (!config.workingHours.workDays.includes(day)) {
    return 'OFF_HOURS';
  }

  const mins = now.getHours() * 60 + now.getMinutes();
  const standupMin = parseMinutes(config.workingHours.standupTime);
  const workStartMin = parseMinutes(config.workingHours.workStartTime);
  const lunchStartMin = parseMinutes(config.workingHours.lunchBreak.start);
  const lunchEndMin = parseMinutes(config.workingHours.lunchBreak.end);
  const workEndMin = parseMinutes(config.workingHours.workEndTime);
  const checkoutMin = parseMinutes(config.workingHours.checkoutTime);

  if (mins >= standupMin && mins < workStartMin) return 'STANDUP';
  if (mins >= lunchStartMin && mins < lunchEndMin) return 'LUNCH_BREAK';
  if (mins >= workStartMin && mins < workEndMin) return 'WORK_CYCLE';
  if (mins >= workEndMin && mins <= checkoutMin + 10) return 'CHECKOUT';
  return 'OFF_HOURS';
}

interface VitestAssertionResult {
  fullName?: string;
  title?: string;
  status?: string;
  failureMessages?: string[];
}

interface VitestSuiteResult {
  name?: string;
  assertionResults?: VitestAssertionResult[];
}

interface VitestJsonOutput {
  numTotalTests?: number;
  numPassedTests?: number;
  numFailedTests?: number;
  numPendingTests?: number;
  success?: boolean;
  testResults?: VitestSuiteResult[];
}

function runVitestSuite(
  config: OfficeConfig,
  dryRun: boolean
): {
  summary: SuiteExecutionSummary;
  passedCaseIds: string[];
} {
  const jsonOutAbs = path.join(ROOT_DIR, config.paths.vitestJson);
  fs.mkdirSync(path.dirname(jsonOutAbs), { recursive: true });
  const cmd = `npx vitest run --coverage --reporter=default --reporter=json --outputFile="${config.paths.vitestJson}"`;

  if (dryRun) {
    return {
      summary: {
        suiteName: 'Vitest (Unit + Integration + Coverage)',
        command: cmd,
        executed: false,
        dryRun: true,
        passed: true,
        totalTests: 0,
        passedTests: 0,
        failedTests: 0,
        skippedTests: 0,
        durationMs: 0,
        failures: [],
      },
      passedCaseIds: [],
    };
  }

  const t0 = Date.now();
  let exitOk = true;
  try {
    execSync(cmd, { cwd: ROOT_DIR, stdio: 'inherit' });
  } catch {
    exitOk = false;
  }
  const durationMs = Date.now() - t0;

  let parsed: VitestJsonOutput = {};
  if (fs.existsSync(jsonOutAbs)) {
    try {
      parsed = JSON.parse(fs.readFileSync(jsonOutAbs, 'utf8')) as VitestJsonOutput;
    } catch {
      parsed = {};
    }
  }

  const failures: ClassifiedFailure[] = [];
  const passedCaseIds: string[] = [];

  for (const suite of parsed.testResults ?? []) {
    const relFile = suite.name
      ? path.relative(ROOT_DIR, suite.name).replace(/\\/g, '/')
      : 'tests/unknown';
    for (const assertion of suite.assertionResults ?? []) {
      const title = assertion.fullName || assertion.title || 'Unnamed test';
      const caseId = `${relFile}::${title}`;
      if (assertion.status === 'passed') {
        passedCaseIds.push(caseId);
      } else if (assertion.status === 'failed') {
        const rawMsg = (assertion.failureMessages ?? []).join('\n');
        const lines = rawMsg.split('\n');
        const errorMessage = lines.slice(0, 6).join('\n') || 'Test assertion failed';
        const stackTrace = lines.slice(6, 18).join('\n');
        const classification = classifyFailureOrigin(errorMessage, stackTrace, relFile);

        failures.push({
          caseId,
          title,
          file: relFile,
          classification,
          errorMessage,
          stackTrace,
          retryCount: 0,
          needsHumanReview: false,
          suggestedDeveloperFix: suggestDeveloperFix(classification, relFile, errorMessage),
          reproCommand: `npx vitest run "${relFile}"`,
        });
      }
    }
  }

  const totalTests = parsed.numTotalTests ?? 0;
  const passedTests = parsed.numPassedTests ?? 0;
  const failedTests = parsed.numFailedTests ?? failures.length;
  const skippedTests = parsed.numPendingTests ?? 0;

  return {
    summary: {
      suiteName: 'Vitest (Unit + Integration + Coverage)',
      command: cmd,
      executed: true,
      dryRun: false,
      passed: exitOk && failedTests === 0,
      totalTests,
      passedTests,
      failedTests,
      skippedTests,
      durationMs,
      failures,
    },
    passedCaseIds,
  };
}

function runPlaywrightE2E(
  config: OfficeConfig,
  dryRun: boolean
): SuiteExecutionSummary {
  const cmd = config.suites.e2e;
  if (dryRun) {
    return {
      suiteName: 'Playwright E2E (Chromium)',
      command: cmd,
      executed: false,
      dryRun: true,
      passed: true,
      totalTests: 0,
      passedTests: 0,
      failedTests: 0,
      skippedTests: 0,
      durationMs: 0,
      failures: [],
    };
  }

  const t0 = Date.now();
  let exitOk = true;
  try {
    execSync(cmd, { cwd: ROOT_DIR, stdio: 'inherit' });
  } catch {
    exitOk = false;
  }
  const durationMs = Date.now() - t0;

  const jsonPath = path.join(ROOT_DIR, config.paths.playwrightJson);
  let totalTests = 0;
  let passedTests = 0;
  let failedTests = 0;
  let skippedTests = 0;
  const failures: ClassifiedFailure[] = [];

  if (fs.existsSync(jsonPath)) {
    try {
      const report = JSON.parse(fs.readFileSync(jsonPath, 'utf8')) as {
        stats?: { expected?: number; unexpected?: number; skipped?: number };
      };
      passedTests = report.stats?.expected ?? 0;
      failedTests = report.stats?.unexpected ?? 0;
      skippedTests = report.stats?.skipped ?? 0;
      totalTests = passedTests + failedTests + skippedTests;
    } catch {
      // Ignore malformed json
    }
  }

  if (!exitOk && failures.length === 0 && totalTests === 0) {
    failures.push({
      caseId: 'tests/e2e::playwright-runner',
      title: 'Playwright E2E Suite Execution',
      file: 'tests/e2e',
      classification: 'ENVIRONMENT_ERROR',
      errorMessage: 'Playwright test runner exited with non-zero code (check build or webServer).',
      stackTrace: '',
      retryCount: 1,
      needsHumanReview: false,
      suggestedDeveloperFix: 'Đảm bảo đã chạy `npm run build` trước khi test E2E với Next.js production server.',
      reproCommand: cmd,
    });
    failedTests = 1;
    totalTests = 1;
  }

  return {
    suiteName: 'Playwright E2E (Chromium)',
    command: cmd,
    executed: true,
    dryRun: false,
    passed: exitOk && failedTests === 0,
    totalTests,
    passedTests,
    failedTests,
    skippedTests,
    durationMs,
    failures,
  };
}

function executeStandup(config: OfficeConfig, dryRun: boolean): void {
  const dateStr = getTodayDateString();
  const state = loadOfficeState(ROOT_DIR, config.paths.stateFile);
  resetDailyCycleResultsIfNewDay(state, dateStr);

  logToConsole('QA_LEAD', 'STANDUP', `Bắt đầu Morning Standup ngày ${dateStr}${dryRun ? ' [DRY-RUN]' : ''}...`);
  const gitReport = scanGitChanges(ROOT_DIR, dateStr);
  const coverage = readCoverageSummary(ROOT_DIR, config.paths.coverageSummary);

  const planPath = writeDailyPlanMarkdown(
    ROOT_DIR,
    config.paths.plansDir,
    gitReport,
    coverage,
    state,
    dryRun
  );

  state.lastStandupDate = dateStr;
  state.lastStandupHeadCommit = gitReport.headCommit;
  state.lastPlanMode = gitReport.mode;
  saveOfficeState(ROOT_DIR, config.paths.stateFile, state, dryRun);

  appendAuditLog(
    ROOT_DIR,
    config.paths.logsDir,
    {
      agent: 'QA_LEAD',
      phase: 'STANDUP',
      action: `Created daily test plan (${gitReport.mode}) -> ${planPath}`,
      status: 'PASS',
      dryRun,
      details: {
        headCommit: gitReport.headCommit,
        changedSrcCount: gitReport.changedSrcFiles.length,
        impactedDomains: gitReport.impactedDomains,
      },
    },
    dateStr
  );

  logToConsole(
    'QA_LEAD',
    'STANDUP',
    `Xong Standup (${gitReport.mode}) • ${gitReport.changedSrcFiles.length} file src/ mới • Kế hoạch: ${planPath}`
  );
}

function executeWorkCycle(
  config: OfficeConfig,
  dryRun: boolean,
  withE2E: boolean
): boolean {
  const dateStr = getTodayDateString();
  const state = loadOfficeState(ROOT_DIR, config.paths.stateFile);
  resetDailyCycleResultsIfNewDay(state, dateStr);

  logToConsole('ORCHESTRATOR', 'WORK_CYCLE', `Chụp snapshot Guardrails cho src/, prisma/, public/...`);
  const snapshot = takeProtectedSnapshot(ROOT_DIR, config);

  appendAuditLog(
    ROOT_DIR,
    config.paths.logsDir,
    {
      agent: 'GUARDRAILS',
      phase: 'WORK_CYCLE',
      action: 'Protected snapshot taken before test execution',
      status: 'INFO',
      dryRun,
      details: { protectedFilesCount: snapshot.size },
    },
    dateStr
  );

  logToConsole('TEST_RUNNER', 'WORK_CYCLE', 'Thực thi Vitest Unit + Integration + Coverage...');
  const { summary: vitestSummary, passedCaseIds } = runVitestSuite(config, dryRun);
  const breaker = applyCircuitBreaker(
    state,
    vitestSummary.failures,
    config.guardrails.maxRetriesPerCase,
    passedCaseIds
  );
  vitestSummary.failures = breaker.updatedFailures;
  recordCycleSummary(state, vitestSummary);

  appendAuditLog(
    ROOT_DIR,
    config.paths.logsDir,
    {
      agent: 'TEST_RUNNER',
      phase: 'WORK_CYCLE',
      action: `Vitest finished: ${vitestSummary.passedTests}/${vitestSummary.totalTests} passed`,
      status: vitestSummary.passed ? 'PASS' : 'FAIL',
      dryRun,
      details: {
        failedTests: vitestSummary.failedTests,
        appBugs: breaker.confirmedAppBugs.length,
        quarantined: breaker.needsHumanReviewCases.length,
      },
    },
    dateStr
  );

  let e2eOk = true;
  if (withE2E) {
    logToConsole('TEST_RUNNER', 'WORK_CYCLE', 'Thực thi Playwright E2E trên Chromium...');
    const e2eSummary = runPlaywrightE2E(config, dryRun);
    recordCycleSummary(state, e2eSummary);
    e2eOk = e2eSummary.passed;
    appendAuditLog(
      ROOT_DIR,
      config.paths.logsDir,
      {
        agent: 'TEST_RUNNER',
        phase: 'WORK_CYCLE',
        action: `Playwright E2E finished: ${e2eSummary.passedTests}/${e2eSummary.totalTests} passed`,
        status: e2eSummary.passed ? 'PASS' : 'FAIL',
        dryRun,
      },
      dateStr
    );
  }

  // Post-flight Guardrails enforcement
  const guardResult = verifyGuardrails(ROOT_DIR, config, snapshot, dryRun);
  appendAuditLog(
    ROOT_DIR,
    config.paths.logsDir,
    {
      agent: 'GUARDRAILS',
      phase: 'WORK_CYCLE',
      action: guardResult.passed
        ? 'Verified zero unauthorized edits in src/'
        : `VIOLATION: ${guardResult.violations.join(', ')}`,
      status: guardResult.passed ? 'PASS' : 'BLOCKED',
      dryRun,
      details: { violations: guardResult.violations, rolledBack: guardResult.rolledBackFiles },
    },
    dateStr
  );

  saveOfficeState(ROOT_DIR, config.paths.stateFile, state, dryRun);

  if (!guardResult.passed) {
    logToConsole('GUARDRAILS', 'WORK_CYCLE', `CẢNH BÁO ĐỎ: Phát hiện chỉnh sửa trái phép ${guardResult.violations.join(', ')}!`);
    return false;
  }

  return vitestSummary.passed && e2eOk;
}

function executeCheckout(config: OfficeConfig, dryRun: boolean): void {
  const dateStr = getTodayDateString();
  const state = loadOfficeState(ROOT_DIR, config.paths.stateFile);
  const gitReport = scanGitChanges(ROOT_DIR, dateStr);
  const coverage = readCoverageSummary(ROOT_DIR, config.paths.coverageSummary);
  const guardrails = verifyGuardrails(
    ROOT_DIR,
    config,
    takeProtectedSnapshot(ROOT_DIR, config),
    dryRun
  );

  const reportPath = writeEndOfDayReportMarkdown(
    ROOT_DIR,
    config.paths.reportsDir,
    dateStr,
    gitReport,
    coverage,
    guardrails,
    state,
    dryRun
  );

  state.lastCheckoutDate = dateStr;
  saveOfficeState(ROOT_DIR, config.paths.stateFile, state, dryRun);

  appendAuditLog(
    ROOT_DIR,
    config.paths.logsDir,
    {
      agent: 'TEST_RUNNER',
      phase: 'CHECKOUT',
      action: `17:30 Checkout completed — Report exported to ${reportPath}. Halting processes until 08:00.`,
      status: 'PASS',
      dryRun,
      details: { reportPath, coverage },
    },
    dateStr
  );

  logToConsole(
    'TEST_RUNNER',
    'CHECKOUT',
    `Đã xuất báo cáo cuối ngày: ${reportPath} — Văn phòng QA nghỉ ca đến 08:00 sáng mai.`
  );
}

async function runOfficeHoursDaemon(config: OfficeConfig, dryRun: boolean, withE2E: boolean) {
  logToConsole(
    'ORCHESTRATOR',
    'WORK_CYCLE',
    `Khởi động Daemon giờ hành chính (${config.workingHours.standupTime} - ${config.workingHours.checkoutTime}). Sẽ tự dừng lúc ${config.workingHours.checkoutTime}.`
  );

  let lastCycleCommit = '';
  let lastCycleMs = 0;

  while (true) {
    const now = new Date();
    const dateStr = getTodayDateString();
    const phase = resolveCurrentOfficePhase(config, now);
    const state = loadOfficeState(ROOT_DIR, config.paths.stateFile);

    if (phase === 'OFF_HOURS') {
      logToConsole('ORCHESTRATOR', 'OFF_HOURS', 'Ngoài giờ hành chính — tự động tắt Daemon.');
      break;
    }

    if (phase === 'STANDUP' && state.lastStandupDate !== dateStr) {
      executeStandup(config, dryRun);
    } else if (phase === 'LUNCH_BREAK') {
      logToConsole('ORCHESTRATOR', 'LUNCH_BREAK', 'Đang trong giờ nghỉ trưa (11:30–13:00), tạm ngưng chạy test...');
    } else if (phase === 'WORK_CYCLE') {
      const gitReport = scanGitChanges(ROOT_DIR, dateStr);
      const elapsedMin = (Date.now() - lastCycleMs) / 60_000;
      const hasNewCommit = gitReport.headCommit !== lastCycleCommit;

      if (hasNewCommit || elapsedMin >= config.workingHours.cycleIntervalMinutes) {
        if (state.lastStandupDate !== dateStr) {
          executeStandup(config, dryRun);
        }
        executeWorkCycle(config, dryRun, withE2E);
        lastCycleCommit = gitReport.headCommit;
        lastCycleMs = Date.now();
      }
    } else if (phase === 'CHECKOUT') {
      if (state.lastCheckoutDate !== dateStr) {
        executeCheckout(config, dryRun);
      }
      logToConsole('ORCHESTRATOR', 'CHECKOUT', 'Đã đến 17:30 — Tự động dừng toàn bộ tiến trình nền.');
      break;
    }

    if (dryRun) break;
    await new Promise((resolve) => setTimeout(resolve, 60_000));
  }
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const runNow = args.includes('--run-now');
  const withE2E = args.includes('--with-e2e');
  const command = args.find((a) => !a.startsWith('--')) ?? (runNow ? 'run-now' : 'status');

  const config = loadConfig();

  if (runNow || command === 'run-now') {
    logToConsole(
      'ORCHESTRATOR',
      'WORK_CYCLE',
      `Chế độ --run-now${dryRun ? ' --dry-run' : ''}: Chạy trọn 1 chu trình Standup -> Work Cycle -> Checkout ngay lập tức.`
    );
    executeStandup(config, dryRun);
    const ok = executeWorkCycle(config, dryRun, withE2E);
    executeCheckout(config, dryRun);
    if (!ok) {
      process.exitCode = 1;
    }
    return;
  }

  switch (command) {
    case 'standup':
      executeStandup(config, dryRun);
      break;
    case 'cycle': {
      const ok = executeWorkCycle(config, dryRun, withE2E);
      if (!ok) process.exitCode = 1;
      break;
    }
    case 'checkout':
    case 'report':
      executeCheckout(config, dryRun);
      break;
    case 'daemon':
      await runOfficeHoursDaemon(config, dryRun, withE2E);
      break;
    default: {
      const phase = resolveCurrentOfficePhase(config);
      console.log(`Virtual QA Office (${config.officeName}) | Phase hiện tại: ${phase}`);
      console.log('Lệnh hỗ trợ: standup | cycle | checkout | --run-now | --dry-run | --with-e2e | daemon');
    }
  }
}

void main();
