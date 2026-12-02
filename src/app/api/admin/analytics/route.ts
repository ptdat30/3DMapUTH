import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { isRequestAdminAuthenticated } from '@/lib/admin/auth';
import { buildAnalyticsSummary, telemetryToCsv } from '@/lib/admin/analytics';
import { buildDemoSeedData, getAdminPgDiagnostic, mutateAdminStore, readAdminStore } from '@/lib/admin/storage';

const ActionSchema = z.object({
  action: z.enum(['seed_demo', 'clear_demo', 'clear_all_telemetry']),
});

export async function GET(req: NextRequest) {
  if (!isRequestAdminAuthenticated(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const rangeParam = req.nextUrl.searchParams.get('range');
  const range: '7d' | '30d' | 'all' =
    rangeParam === '30d' || rangeParam === 'all' ? rangeParam : '7d';
  const format = req.nextUrl.searchParams.get('format');

  const { data, backend } = await readAdminStore();

  if (format === 'csv') {
    const csv = telemetryToCsv(data.telemetry);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="3dmaputh-telemetry-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  }

  if (format === 'json') {
    const summary = buildAnalyticsSummary(data, backend, range);
    return new NextResponse(JSON.stringify({ summary, exportedAt: new Date().toISOString() }, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="3dmaputh-report-${new Date().toISOString().slice(0, 10)}.json"`,
      },
    });
  }

  const summary = {
    ...buildAnalyticsSummary(data, backend, range),
    pgDiagnostic: getAdminPgDiagnostic(),
  };
  return NextResponse.json(summary, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(req: NextRequest) {
  if (!isRequestAdminAuthenticated(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = ActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    if (parsed.data.action === 'seed_demo') {
      const seed = buildDemoSeedData();
      const { backend } = await mutateAdminStore((draft) => {
        draft.telemetry = [...draft.telemetry.filter((t) => !t.isDemo), ...seed.telemetry];
        draft.feedback = [...draft.feedback.filter((f) => !f.isDemo), ...seed.feedback];
        if (!draft.announcements.some((a) => a.id === 'demo-ann-1')) {
          draft.announcements.unshift(...seed.announcements);
        }
      });
      return NextResponse.json({ ok: true, backend, seeded: seed.telemetry.length });
    }

    if (parsed.data.action === 'clear_demo') {
      const { backend } = await mutateAdminStore((draft) => {
        draft.telemetry = draft.telemetry.filter((t) => !t.isDemo);
        draft.feedback = draft.feedback.filter((f) => !f.isDemo);
        draft.announcements = draft.announcements.filter((a) => !a.id.startsWith('demo-'));
      });
      return NextResponse.json({ ok: true, backend });
    }

    const { backend } = await mutateAdminStore((draft) => {
      draft.telemetry = [];
    });
    return NextResponse.json({ ok: true, backend });
  } catch {
    return NextResponse.json({ error: 'Failed to process action' }, { status: 500 });
  }
}
