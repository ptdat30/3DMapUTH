// ============================================================================
// Persistent State Machine & Circuit Breaker (max_retries = 3)
// Prevents infinite self-healing loops by quarantining persistently failing
// test cases under `[NEEDS_HUMAN_REVIEW]` and separating APP_BUG vs TEST_BUG.
// ============================================================================

import fs from 'node:fs';
import path from 'node:path';
import type {
  ClassifiedFailure,
  FailureClassification,
  OfficeRuntimeState,
  SuiteExecutionSummary,
} from './types';

const INITIAL_STATE: OfficeRuntimeState = {
  lastStandupDate: null,
  lastStandupHeadCommit: null,
  lastCycleAt: null,
  lastCheckoutDate: null,
  lastPlanMode: null,
  retriesByCase: {},
  confirmedAppBugs: [],
  cycleResultsToday: [],
};

export function loadOfficeState(rootDir: string, stateRelPath: string): OfficeRuntimeState {
  const abs = path.join(rootDir, stateRelPath);
  if (!fs.existsSync(abs)) return { ...INITIAL_STATE, retriesByCase: {}, confirmedAppBugs: [], cycleResultsToday: [] };

  try {
    const parsed = JSON.parse(fs.readFileSync(abs, 'utf8')) as Partial<OfficeRuntimeState>;
    return {
      ...INITIAL_STATE,
      ...parsed,
      retriesByCase: parsed.retriesByCase ?? {},
      confirmedAppBugs: parsed.confirmedAppBugs ?? [],
      cycleResultsToday: parsed.cycleResultsToday ?? [],
    };
  } catch {
    return { ...INITIAL_STATE, retriesByCase: {}, confirmedAppBugs: [], cycleResultsToday: [] };
  }
}

export function saveOfficeState(
  rootDir: string,
  stateRelPath: string,
  state: OfficeRuntimeState,
  dryRun = false
): void {
  if (dryRun) return;
  const abs = path.join(rootDir, stateRelPath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(state, null, 2), 'utf8');
}

/**
 * Classify a test failure heuristically into TEST_BUG vs APP_BUG vs ENVIRONMENT_ERROR.
 */
export function classifyFailureOrigin(
  errorMessage: string,
  stackTrace: string,
  testFile: string
): FailureClassification {
  const combined = `${errorMessage}\n${stackTrace}`;

  if (
    /Cannot find module|ERR_MODULE_NOT_FOUND|SyntaxError|ReferenceError.*is not defined|locator\.|Strict mode violation/i.test(
      combined
    )
  ) {
    return 'TEST_BUG';
  }

  if (
    /ECONNREFUSED|Executable doesn't exist|ENOTFOUND|TIMEOUT.*webServer|rate limit/i.test(combined)
  ) {
    return 'ENVIRONMENT_ERROR';
  }

  // Assertion mismatch originating from src/ or AssertionError => true APP_BUG candidate
  if (
    stackTrace.includes('src/') ||
    stackTrace.includes('src\\') ||
    /AssertionError|expected .* to (equal|be|contain|match)|HTTP 500/i.test(combined)
  ) {
    void testFile;
    return 'APP_BUG';
  }

  return 'TEST_BUG';
}

export function suggestDeveloperFix(
  classification: FailureClassification,
  file: string,
  errorMessage: string
): string {
  if (classification === 'TEST_BUG') {
    return `Kiểm tra import/mock hoặc selector trong \`${file}\`; nếu lỗi tái diễn >= 3 lần cần người review.`;
  }
  if (classification === 'ENVIRONMENT_ERROR') {
    return 'Kiểm tra môi trường chạy (cổng localhost, Playwright browser binary hoặc biến môi trường).';
  }
  const shortMsg = errorMessage.split('\n')[0]?.slice(0, 120) ?? 'Sai khác kết quả kỳ vọng';
  return `Kiểm tra logic hàm/API trong \`src/\` liên quan tới lỗi: "${shortMsg}". Không sửa test để che lỗi.`;
}

/**
 * Apply Circuit Breaker (`maxRetriesPerCase = 3`) on a suite's failure list.
 */
export function applyCircuitBreaker(
  state: OfficeRuntimeState,
  failures: ClassifiedFailure[],
  maxRetriesPerCase: number,
  passedCaseIds: string[]
): {
  updatedFailures: ClassifiedFailure[];
  needsHumanReviewCases: ClassifiedFailure[];
  confirmedAppBugs: ClassifiedFailure[];
} {
  const nowIso = new Date().toISOString();

  // Clear retry count for cases that passed cleanly
  for (const id of passedCaseIds) {
    if (state.retriesByCase[id]) {
      delete state.retriesByCase[id];
    }
  }

  const updatedFailures: ClassifiedFailure[] = [];
  const needsHumanReviewCases: ClassifiedFailure[] = [];
  const confirmedAppBugs: ClassifiedFailure[] = [];

  for (const fail of failures) {
    if (fail.classification === 'APP_BUG') {
      // App bugs are recorded directly; never retried by modifying src/
      confirmedAppBugs.push(fail);
      updatedFailures.push(fail);
      continue;
    }

    const existing = state.retriesByCase[fail.caseId];
    const nextRetries = (existing?.retries ?? 0) + 1;
    const isQuarantined = nextRetries >= maxRetriesPerCase;

    state.retriesByCase[fail.caseId] = {
      caseId: fail.caseId,
      file: fail.file,
      title: fail.title,
      retries: nextRetries,
      needsHumanReview: isQuarantined,
      lastError: fail.errorMessage.slice(0, 400),
      lastUpdated: nowIso,
    };

    const enriched: ClassifiedFailure = {
      ...fail,
      retryCount: nextRetries,
      needsHumanReview: isQuarantined,
    };
    updatedFailures.push(enriched);

    if (isQuarantined) {
      needsHumanReviewCases.push(enriched);
    }
  }

  state.confirmedAppBugs = confirmedAppBugs;
  return { updatedFailures, needsHumanReviewCases, confirmedAppBugs };
}

export function resetDailyCycleResultsIfNewDay(
  state: OfficeRuntimeState,
  todayStr: string
): void {
  if (state.lastStandupDate && state.lastStandupDate !== todayStr) {
    state.cycleResultsToday = [];
    state.confirmedAppBugs = [];
  }
}

export function recordCycleSummary(
  state: OfficeRuntimeState,
  summary: SuiteExecutionSummary
): void {
  // Replace previous run of the same suiteName for today so report stays crisp
  state.cycleResultsToday = state.cycleResultsToday.filter(
    (s) => s.suiteName !== summary.suiteName
  );
  state.cycleResultsToday.push(summary);
  state.lastCycleAt = new Date().toISOString();
}
