import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { isRequestAdminAuthenticated } from '@/lib/admin/auth';
import { mutateAdminStore, readAdminStore } from '@/lib/admin/storage';
import type { CampusAnnouncement } from '@/types/admin';

const CreateAnnouncementSchema = z.object({
  title: z.string().trim().min(3).max(140),
  message: z.string().trim().min(5).max(500),
  severity: z.enum(['info', 'warning', 'urgent', 'event']).default('info'),
  campus: z.enum(['all', 'cs1', 'cs3']).default('cs1'),
  buildingCode: z.string().max(40).optional(),
  roomCode: z.string().max(40).optional(),
  active: z.boolean().default(true),
  startsAt: z.string().optional(),
  endsAt: z.string().optional(),
});

const PatchAnnouncementSchema = CreateAnnouncementSchema.partial().extend({
  id: z.string().min(1),
});

export async function GET(req: NextRequest) {
  if (!isRequestAdminAuthenticated(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { data, backend } = await readAdminStore();
  return NextResponse.json({ announcements: data.announcements, backend });
}

export async function POST(req: NextRequest) {
  if (!isRequestAdminAuthenticated(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = CreateAnnouncementSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Dữ liệu thông báo không hợp lệ.' }, { status: 400 });
    }

    const nowIso = new Date().toISOString();
    const item: CampusAnnouncement = {
      id: randomUUID(),
      title: parsed.data.title,
      message: parsed.data.message,
      severity: parsed.data.severity,
      campus: parsed.data.campus,
      buildingCode: parsed.data.buildingCode || undefined,
      roomCode: parsed.data.roomCode || undefined,
      active: parsed.data.active,
      startsAt: parsed.data.startsAt || undefined,
      endsAt: parsed.data.endsAt || undefined,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const { backend } = await mutateAdminStore((draft) => {
      draft.announcements.unshift(item);
    });

    return NextResponse.json({ announcement: item, backend }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Không thể tạo thông báo.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!isRequestAdminAuthenticated(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = PatchAnnouncementSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Dữ liệu cập nhật không hợp lệ.' }, { status: 400 });
    }

    const { result, backend } = await mutateAdminStore((draft) => {
      const idx = draft.announcements.findIndex((a) => a.id === parsed.data.id);
      if (idx === -1) return null;
      const updated: CampusAnnouncement = {
        ...draft.announcements[idx],
        ...parsed.data,
        buildingCode:
          parsed.data.buildingCode === ''
            ? undefined
            : parsed.data.buildingCode ?? draft.announcements[idx].buildingCode,
        roomCode:
          parsed.data.roomCode === ''
            ? undefined
            : parsed.data.roomCode ?? draft.announcements[idx].roomCode,
        updatedAt: new Date().toISOString(),
      };
      draft.announcements[idx] = updated;
      return updated;
    });

    if (!result) {
      return NextResponse.json({ error: 'Không tìm thấy thông báo.' }, { status: 404 });
    }
    return NextResponse.json({ announcement: result, backend });
  } catch {
    return NextResponse.json({ error: 'Không thể cập nhật thông báo.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!isRequestAdminAuthenticated(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const id = req.nextUrl.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Thiếu id thông báo.' }, { status: 400 });
  }

  const { backend } = await mutateAdminStore((draft) => {
    draft.announcements = draft.announcements.filter((a) => a.id !== id);
  });

  return NextResponse.json({ ok: true, backend });
}
