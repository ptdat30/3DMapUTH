import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { mutateAdminStore } from '@/lib/admin/storage';
import type { StudentFeedbackRecord } from '@/types/admin';

const FeedbackSubmitSchema = z.object({
  campus: z.enum(['cs1', 'cs3']).default('cs1'),
  buildingCode: z.string().max(40).optional(),
  roomCode: z.string().max(40).optional(),
  category: z.enum(['wrong_location', 'room_facility', 'map_bug', 'suggestion']),
  message: z.string().trim().min(5, 'Vui lòng mô tả ít nhất 5 ký tự').max(600),
  contact: z.string().trim().max(100).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = FeedbackSubmitSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Dữ liệu phản hồi không hợp lệ' },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();
    const record: StudentFeedbackRecord = {
      id: randomUUID(),
      campus: parsed.data.campus,
      buildingCode: parsed.data.buildingCode || undefined,
      roomCode: parsed.data.roomCode || undefined,
      category: parsed.data.category,
      message: parsed.data.message,
      contact: parsed.data.contact || undefined,
      status: 'new',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await mutateAdminStore((draft) => {
      draft.feedback.unshift(record);
    });

    return NextResponse.json({ ok: true, id: record.id }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Không thể gửi phản hồi lúc này.' }, { status: 500 });
  }
}
