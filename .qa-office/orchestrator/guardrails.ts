// ============================================================================
// Guardrails Enforcer — Strictly Protects Main Source Code (`src/`, `prisma/`, `public/`)
// Uses SHA-256 content hashes before and after each QA Agent cycle so ANY edit
// to protected files is immediately detected, logged, and reverted.
// ============================================================================

import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { GuardrailCheckResult, OfficeConfig } from './types';

function hashFile(absPath: string): string | null {
  try {
    const buf = fs.readFileSync(absPath);
    return createHash('sha256').update(buf).digest('hex');
  } catch {
    return null;
  }
}

function collectFilesUnder(rootDir: string, relPrefix: string): Map<string, string> {
  const result = new Map<string, string>();
  const normalizedPrefix = relPrefix.replace(/\\/g, '/').replace(/\/+$/, '');
  const absTarget = path.join(rootDir, normalizedPrefix);

  if (!fs.existsSync(absTarget)) return result;

  const stat = fs.statSync(absTarget);
  if (stat.isFile()) {
    const h = hashFile(absTarget);
    if (h) result.set(normalizedPrefix, h);
    return result;
  }

  const walk = (dir: string) => {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name === 'node_modules' || entry.name === '.next') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile()) {
        const rel = path.relative(rootDir, full).replace(/\\/g, '/');
        const h = hashFile(full);
        if (h) result.set(rel, h);
      }
    }
  };

  walk(absTarget);
  return result;
}

export type ProtectedSnapshot = Map<string, string>;

export function takeProtectedSnapshot(
  rootDir: string,
  config: OfficeConfig
): ProtectedSnapshot {
  const snapshot: ProtectedSnapshot = new Map();
  for (const rel of config.guardrails.readOnlyPaths) {
    const sub = collectFilesUnder(rootDir, rel);
    for (const [k, v] of sub.entries()) {
      snapshot.set(k, v);
    }
  }
  return snapshot;
}

export function verifyGuardrails(
  rootDir: string,
  config: OfficeConfig,
  beforeSnapshot: ProtectedSnapshot,
  dryRun = false
): GuardrailCheckResult {
  const afterSnapshot = takeProtectedSnapshot(rootDir, config);
  const violations: string[] = [];
  const rolledBackFiles: string[] = [];

  for (const [file, beforeHash] of beforeSnapshot.entries()) {
    const afterHash = afterSnapshot.get(file);
    if (!afterHash) {
      violations.push(`Protected file deleted: ${file}`);
    } else if (afterHash !== beforeHash) {
      violations.push(`Protected file modified: ${file}`);
    }
  }

  for (const file of afterSnapshot.keys()) {
    if (!beforeSnapshot.has(file)) {
      violations.push(`Unexpected file created inside read-only zone: ${file}`);
    }
  }

  // Auto-restore tracked modified/deleted protected files when violations occur (unless dryRun)
  if (violations.length > 0 && !dryRun) {
    for (const msg of violations) {
      const rel = msg.split(': ')[1];
      if (!rel) continue;
      try {
        execSync(`git checkout -- "${rel}"`, { cwd: rootDir, stdio: 'ignore' });
        rolledBackFiles.push(rel);
      } catch {
        // File might be untracked; cannot git checkout
      }
    }
  }

  return {
    passed: violations.length === 0,
    violations,
    rolledBackFiles,
    checkedAt: new Date().toISOString(),
  };
}
