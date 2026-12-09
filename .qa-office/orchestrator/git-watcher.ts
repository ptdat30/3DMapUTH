// ============================================================================
// Git Watcher & Coverage Inspector — Feeds QA Lead Agent Standup Planning
// ============================================================================

import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type {
  CoverageTotals,
  GitChangeReport,
  GitCommitSummary,
} from './types';

function runGit(rootDir: string, cmd: string): string {
  try {
    return execSync(cmd, { cwd: rootDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

function classifyImpactedDomains(files: string[]): string[] {
  const domains = new Set<string>();
  for (const f of files) {
    if (f.includes('lib/geo') || f.includes('lib/routing') || f.includes('navigation')) {
      domains.add('3D/2D Navigation, Calibration & A* Routing');
    } else if (f.includes('app/api/')) {
      domains.add('Next.js Backend API Route Handlers');
    } else if (f.includes('lib/ai/') || f.includes('Ai')) {
      domains.add('AI Co-Pilot & Vision Pipelines');
    } else if (f.includes('admin') || f.includes('lib/admin/')) {
      domains.add('Admin Portal & Auth Security');
    } else if (f.includes('canvas/') || f.includes('scene3d/')) {
      domains.add('Three.js / R3F 3D Campus Rendering');
    } else if (f.includes('navigation2d/') || f.includes('2dData')) {
      domains.add('2D Indoor Building Maps & Room Search');
    } else if (f.includes('gpa')) {
      domains.add('GPA Calculator & Academic Records');
    } else if (f.startsWith('src/')) {
      domains.add('General Application Source');
    }
  }
  return Array.from(domains);
}

export function scanGitChanges(rootDir: string, dateStr: string): GitChangeReport {
  const headCommit = runGit(rootDir, 'git rev-parse --short HEAD') || 'unknown';

  // Detect any local uncommitted changes in src/
  const porcelain = runGit(rootDir, 'git status --porcelain');
  const dirtySourceFiles = porcelain
    .split(/\r?\n/)
    .map((line) => line.slice(3).trim().replace(/^"|"$/g, ''))
    .filter((file) => file.startsWith('src/'));

  // Scan commits from yesterday 00:00 (24-48h window) touching code
  const rawLog = runGit(
    rootDir,
    'git log --since="yesterday 00:00" --name-only --pretty=format:"__COMMIT__%h|%an|%ad|%s" --date=short'
  );

  const recentCommits: GitCommitSummary[] = [];
  let current: GitCommitSummary | null = null;

  for (const line of rawLog.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith('__COMMIT__')) {
      if (current) recentCommits.push(current);
      const [hash, author, date, ...rest] = trimmed.replace('__COMMIT__', '').split('|');
      current = {
        hash: hash ?? '',
        author: author ?? '',
        date: date ?? '',
        subject: rest.join('|'),
        files: [],
      };
    } else if (current) {
      current.files.push(trimmed);
    }
  }
  if (current) recentCommits.push(current);

  const changedSrcSet = new Set<string>(dirtySourceFiles);
  for (const commit of recentCommits) {
    for (const file of commit.files) {
      if (file.startsWith('src/')) {
        changedSrcSet.add(file);
      }
    }
  }

  const changedSrcFiles = Array.from(changedSrcSet).sort();
  const mode = changedSrcFiles.length > 0 ? 'CHANGE_DRIVEN' : 'MAINTENANCE_MODE';
  const impactedDomains = classifyImpactedDomains(changedSrcFiles);

  return {
    dateStr,
    mode,
    headCommit,
    dirtySourceFiles,
    recentCommits,
    changedSrcFiles,
    impactedDomains,
  };
}

interface VitestCoverageFileMetrics {
  lines?: { pct?: number };
  statements?: { pct?: number };
  functions?: { pct?: number };
  branches?: { pct?: number };
}

export function readCoverageSummary(
  rootDir: string,
  coverageRelPath: string
): CoverageTotals | null {
  const absPath = path.join(rootDir, coverageRelPath);
  if (!fs.existsSync(absPath)) return null;

  try {
    const raw = JSON.parse(fs.readFileSync(absPath, 'utf8')) as Record<
      string,
      VitestCoverageFileMetrics
    >;
    const total = raw.total;
    if (!total) return null;

    const lowestFiles: Array<{ file: string; linesPct: number }> = [];
    for (const [key, val] of Object.entries(raw)) {
      if (key === 'total') continue;
      const rel = path.relative(rootDir, key).replace(/\\/g, '/');
      lowestFiles.push({
        file: rel,
        linesPct: Number((val.lines?.pct ?? 0).toFixed(1)),
      });
    }
    lowestFiles.sort((a, b) => a.linesPct - b.linesPct);

    return {
      linesPct: Number((total.lines?.pct ?? 0).toFixed(1)),
      statementsPct: Number((total.statements?.pct ?? 0).toFixed(1)),
      functionsPct: Number((total.functions?.pct ?? 0).toFixed(1)),
      branchesPct: Number((total.branches?.pct ?? 0).toFixed(1)),
      lowestFiles: lowestFiles.slice(0, 8),
    };
  } catch {
    return null;
  }
}
