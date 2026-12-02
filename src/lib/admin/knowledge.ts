import { UTH_PROCEDURES_KB, type UthProcedureEntry } from '@/data/uthProcedures';
import { readAdminStore } from '@/lib/admin/storage';

/**
 * Combines built-in UTH procedures with live Admin-managed custom entries
 * so edits in /admin immediately empower the AI Spatial Co-Pilot without redeploying.
 * Capped at 600ms so AI Copilot never stalls waiting on storage.
 */
export async function getMergedUthProcedures(): Promise<UthProcedureEntry[]> {
  try {
    const { data } = await Promise.race([
      readAdminStore(),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('KB_TIMEOUT')), 600)),
    ]);
    if (!data.aiProcedures.length) return UTH_PROCEDURES_KB;

    const customById = new Map(data.aiProcedures.map((p) => [p.id, p]));
    const merged: UthProcedureEntry[] = UTH_PROCEDURES_KB.map((base) => {
      const override = customById.get(base.id);
      if (!override) return base;
      customById.delete(base.id);
      return override;
    });

    for (const extra of customById.values()) {
      merged.push(extra);
    }
    return merged;
  } catch {
    return UTH_PROCEDURES_KB;
  }
}

export function buildDynamicProceduresContext(entries: UthProcedureEntry[]): string {
  return entries
    .map(
      (p) =>
        `- ${p.title}: ${p.department} | Phòng ${p.roomCode} (${p.buildingCode.toUpperCase()}, ${p.campus.toUpperCase()}${p.suggestedGate ? `, cổng ${p.suggestedGate}` : ''}) | Giờ: ${p.officeHours} | Hồ sơ: ${p.requiredDocs} | Hướng dẫn: ${p.stepsSummary}`
    )
    .join('\n');
}
