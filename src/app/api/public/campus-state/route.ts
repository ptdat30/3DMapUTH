import { connection, NextResponse } from 'next/server';
import { readAdminStore } from '@/lib/admin/storage';
import type { PublicCampusState } from '@/types/admin';

export async function GET() {
  await connection();
  try {
    const { data } = await readAdminStore();
    const now = Date.now();

    const activeAnnouncements = data.announcements
      .filter((item) => {
        if (!item.active) return false;
        if (item.startsAt) {
          const start = Date.parse(item.startsAt);
          if (Number.isFinite(start) && now < start) return false;
        }
        if (item.endsAt) {
          const end = Date.parse(item.endsAt);
          if (Number.isFinite(end) && now > end) return false;
        }
        return true;
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

    const payload: PublicCampusState = {
      announcements: activeAnnouncements,
      roomOverrides: data.roomOverrides,
    };

    return NextResponse.json(payload, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch {
    const empty: PublicCampusState = { announcements: [], roomOverrides: [] };
    return NextResponse.json(empty);
  }
}
