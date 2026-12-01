import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { isRequestAdminAuthenticated } from '@/lib/admin/auth';
import { mutateAdminStore, readAdminStore } from '@/lib/admin/storage';
import type { RoomOverrideRecord } from '@/types/admin';

const UpsertRoomOverrideSchema = z.object({
  campus: z.enum(['cs1', 'cs3']),
  buildingCode: z.string().min(1).max(40),
  roomCode: z.string().min(1).max(40),
  status: z.enum(['active', 'maintenance', 'closed']),
  extraKeywords: z.string().max(300).optional(),
  note: z.string().max(300).optional(),
});

export async function GET(req: NextRequest) {
  if (!isRequestAdminAuthenticated(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { data, backend } = await readAdminStore();
  return NextResponse.json({ roomOverrides: data.roomOverrides, backend });
}

export async function PUT(req: NextRequest) {
  if (!isRequestAdminAuthenticated(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = UpsertRoomOverrideSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Dữ liệu cập nhật phòng không hợp lệ.' }, { status: 400 });
    }

    const roomKey = `${parsed.data.campus}:${parsed.data.roomCode.toUpperCase()}`;
    const record: RoomOverrideRecord = {
      roomKey,
      campus: parsed.data.campus,
      buildingCode: parsed.data.buildingCode,
      roomCode: parsed.data.roomCode,
      status: parsed.data.status,
      extraKeywords: parsed.data.extraKeywords?.trim() || undefined,
      note: parsed.data.note?.trim() || undefined,
      updatedAt: new Date().toISOString(),
    };

    const { backend } = await mutateAdminStore((draft) => {
      const idx = draft.roomOverrides.findIndex((r) => r.roomKey === roomKey);
      if (idx === -1) draft.roomOverrides.unshift(record);
      else draft.roomOverrides[idx] = record;
    });

    return NextResponse.json({ roomOverride: record, backend });
  } catch {
    return NextResponse.json({ error: 'Không thể lưu trạng thái phòng.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!isRequestAdminAuthenticated(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const roomKey = req.nextUrl.searchParams.get('roomKey');
  if (!roomKey) {
    return NextResponse.json({ error: 'Missing roomKey' }, { status: 400 });
  }

  const { backend } = await mutateAdminStore((draft) => {
    draft.roomOverrides = draft.roomOverrides.filter((r) => r.roomKey !== roomKey);
  });

  return NextResponse.json({ ok: true, backend });
}
