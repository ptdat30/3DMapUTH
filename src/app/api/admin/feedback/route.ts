import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { isRequestAdminAuthenticated } from '@/lib/admin/auth';
import { mutateAdminStore, readAdminStore } from '@/lib/admin/storage';

const PatchFeedbackSchema = z.object({
  id: z.string().min(1),
  status: z.enum(['new', 'in_progress', 'resolved']).optional(),
  adminNote: z.string().max(400).optional(),
});

export async function GET(req: NextRequest) {
  if (!isRequestAdminAuthenticated(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data, backend } = await readAdminStore();
  return NextResponse.json({ feedback: data.feedback, backend });
}

export async function PATCH(req: NextRequest) {
  if (!isRequestAdminAuthenticated(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = PatchFeedbackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid feedback update' }, { status: 400 });
    }

    const { result, backend } = await mutateAdminStore((draft) => {
      const idx = draft.feedback.findIndex((f) => f.id === parsed.data.id);
      if (idx === -1) return null;
      const updated = {
        ...draft.feedback[idx],
        ...(parsed.data.status ? { status: parsed.data.status } : {}),
        ...(parsed.data.adminNote !== undefined ? { adminNote: parsed.data.adminNote } : {}),
        updatedAt: new Date().toISOString(),
      };
      draft.feedback[idx] = updated;
      return updated;
    });

    if (!result) {
      return NextResponse.json({ error: 'Feedback not found' }, { status: 404 });
    }

    return NextResponse.json({ item: result, backend });
  } catch {
    return NextResponse.json({ error: 'Failed to update feedback' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!isRequestAdminAuthenticated(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const id = req.nextUrl.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Missing feedback id' }, { status: 400 });
  }

  const { backend } = await mutateAdminStore((draft) => {
    draft.feedback = draft.feedback.filter((f) => f.id !== id);
  });

  return NextResponse.json({ ok: true, backend });
}
