import { connection, NextRequest, NextResponse } from 'next/server';
import { getUthLiveNews } from '@/lib/news/uthLiveNews';

export const maxDuration = 60;

export async function GET(req: NextRequest) {
  await connection();
  const forceRefresh = req.nextUrl.searchParams.get('refresh') === '1';

  try {
    const payload = await getUthLiveNews({ forceRefresh, request: req });
    return NextResponse.json(payload, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch {
    return NextResponse.json(
      {
        items: [],
        updatedAt: new Date().toISOString(),
        fromCache: false,
        sourcesStatus: { adminCount: 0, portalAiCount: 0, pressRssCount: 0 },
      },
      { status: 200 }
    );
  }
}
