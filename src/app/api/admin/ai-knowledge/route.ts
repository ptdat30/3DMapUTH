import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { isRequestAdminAuthenticated } from '@/lib/admin/auth';
import { mutateAdminStore, readAdminStore } from '@/lib/admin/storage';
import { UTH_PROCEDURES_KB } from '@/data/uthProcedures';
import type { CustomAiProcedure } from '@/types/admin';

const ProcedureSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(3).max(160),
  keywords: z.array(z.string().trim().min(1)).min(1),
  department: z.string().trim().min(2).max(160),
  campus: z.enum(['cs1', 'cs3']).default('cs1'),
  buildingCode: z.string().trim().min(2).max(40),
  roomCode: z.string().trim().min(1).max(40),
  suggestedGate: z.string().trim().max(80).optional(),
  officeHours: z.string().trim().min(2).max(160),
  requiredDocs: z.string().trim().min(2).max(300),
  stepsSummary: z.string().trim().min(5).max(600),
});

export async function GET(req: NextRequest) {
  if (!isRequestAdminAuthenticated(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { data, backend } = await readAdminStore();
  return NextResponse.json({
    builtIn: UTH_PROCEDURES_KB,
    custom: data.aiProcedures,
    backend,
  });
}

export async function POST(req: NextRequest) {
  if (!isRequestAdminAuthenticated(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = ProcedureSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Dữ liệu tri thức AI không hợp lệ.' }, { status: 400 });
    }

    const entry: CustomAiProcedure = {
      ...parsed.data,
      id: parsed.data.id?.trim() || `custom_${randomUUID().slice(0, 8)}`,
      isCustom: true,
      updatedAt: new Date().toISOString(),
    };

    const { backend } = await mutateAdminStore((draft) => {
      const idx = draft.aiProcedures.findIndex((p) => p.id === entry.id);
      if (idx === -1) draft.aiProcedures.unshift(entry);
      else draft.aiProcedures[idx] = entry;
    });

    return NextResponse.json({ entry, backend }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Không thể lưu mục tri thức AI.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!isRequestAdminAuthenticated(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const id = req.nextUrl.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  }

  const { backend } = await mutateAdminStore((draft) => {
    draft.aiProcedures = draft.aiProcedures.filter((p) => p.id !== id);
  });

  return NextResponse.json({ ok: true, backend });
}
