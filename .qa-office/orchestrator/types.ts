// ============================================================================
// Virtual QA Office — Shared Strict Type Definitions
// ============================================================================

export type AgentRole = 'QA_LEAD' | 'SDET' | 'TEST_RUNNER' | 'ORCHESTRATOR' | 'GUARDRAILS';

export type OfficePhase =
  | 'STANDUP'
  | 'WORK_CYCLE'
  | 'LUNCH_BREAK'
  | 'CHECKOUT'
  | 'OFF_HOURS';

export type DailyPlanMode = 'CHANGE_DRIVEN' | 'MAINTENANCE_MODE';

export type FailureClassification = 'APP_BUG' | 'TEST_BUG' | 'ENVIRONMENT_ERROR';

export interface OfficeConfig {
  officeName: string;
  timezone: string;
  workingHours: {
    workDays: number[];
    standupTime: string;
    workStartTime: string;
    lunchBreak: {
      start: string;
      end: string;
    };
    workEndTime: string;
    checkoutTime: string;
    cycleIntervalMinutes: number;
  };
  guardrails: {
    readOnlyPaths: string[];
    writablePaths: string[];
    maxRetriesPerCase: number;
    neverAutoFixSourceCode: boolean;
    strictAuditLog: boolean;
  };
  suites: {
    unitAndIntegration: string;
    unitOnly: string;
    integrationOnly: string;
    e2e: string;
    typecheck: string;
    lint: string;
  };
  paths: {
    plansDir: string;
    reportsDir: string;
    logsDir: string;
    stateFile: string;
    coverageSummary: string;
    vitestJson: string;
    playwrightJson: string;
  };
}

export interface AuditLogEntry {
  timestamp: string;
  date: string;
  agent: AgentRole;
  phase: OfficePhase;
  action: string;
  status: 'INFO' | 'PASS' | 'WARN' | 'FAIL' | 'BLOCKED';
  dryRun: boolean;
  details?: Record<string, unknown>;
}

export interface GitCommitSummary {
  hash: string;
  author: string;
  date: string;
  subject: string;
  files: string[];
}

export interface GitChangeReport {
  dateStr: string;
  mode: DailyPlanMode;
  headCommit: string;
  dirtySourceFiles: string[];
  recentCommits: GitCommitSummary[];
  changedSrcFiles: string[];
  impactedDomains: string[];
}

export interface GuardrailCheckResult {
  passed: boolean;
  violations: string[];
  rolledBackFiles: string[];
  checkedAt: string;
}

export interface CoverageTotals {
  linesPct: number;
  statementsPct: number;
  functionsPct: number;
  branchesPct: number;
  lowestFiles: Array<{ file: string; linesPct: number }>;
}

export interface ClassifiedFailure {
  caseId: string;
  title: string;
  file: string;
  classification: FailureClassification;
  errorMessage: string;
  stackTrace: string;
  retryCount: number;
  needsHumanReview: boolean;
  suggestedDeveloperFix: string;
  reproCommand: string;
}

export interface SuiteExecutionSummary {
  suiteName: string;
  command: string;
  executed: boolean;
  dryRun: boolean;
  passed: boolean;
  totalTests: number;
  passedTests: number;
  failedTests: number;
  skippedTests: number;
  durationMs: number;
  failures: ClassifiedFailure[];
}

export interface RetryTrackerEntry {
  caseId: string;
  file: string;
  title: string;
  retries: number;
  needsHumanReview: boolean;
  lastError: string;
  lastUpdated: string;
}

export interface OfficeRuntimeState {
  lastStandupDate: string | null;
  lastStandupHeadCommit: string | null;
  lastCycleAt: string | null;
  lastCheckoutDate: string | null;
  lastPlanMode: DailyPlanMode | null;
  retriesByCase: Record<string, RetryTrackerEntry>;
  confirmedAppBugs: ClassifiedFailure[];
  cycleResultsToday: SuiteExecutionSummary[];
}
