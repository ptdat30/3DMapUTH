import { NextRequest, NextResponse, connection } from 'next/server';
import { z } from 'zod';
import { isRequestAdminAuthenticated } from '@/lib/admin/auth';
import {
  deleteGpaSubmission,
  listGpaSubmissions,
  updateGpaSubmissionVisibility,
} from '@/lib/admin/storage';
import { round2 } from '@/lib/gpa/calculator';

const PatchGpaSchema = z.object({
  id: z.string().min(3),
  optInLeaderboard: z.boolean(),
});

/**
 * GET /api/admin/gpa
 * Trả về toàn bộ dữ liệu thống kê GPA & Học lực sinh viên cho Command Center (/admin).
 */
export async function GET(req: NextRequest) {
  await connection();
  if (!isRequestAdminAuthenticated(req)) {
    return NextResponse.json({ error: 'Chưa đăng nhập quản trị.' }, { status: 401 });
  }

  const { submissions, backend } = await listGpaSubmissions();
  const totalCount = submissions.length;
  const aiScanCount = submissions.filter((s) => s.source === 'ai_scan').length;
  const verifiedCount = submissions.filter((s) => s.verifiedByAi).length;
  const optInCount = submissions.filter((s) => s.optInLeaderboard).length;
  const avgGpa4 =
    totalCount > 0 ? round2(submissions.reduce((acc, cur) => acc + cur.gpa4, 0) / totalCount) : 0;
  const highHonorCount = submissions.filter((s) => s.gpa4 >= 3.2).length;
  const highHonorRate = totalCount > 0 ? Math.round((highHonorCount / totalCount) * 100) : 0;

  const rankOrder = ['Xuất sắc', 'Giỏi', 'Khá', 'Trung bình', 'Yếu / Cảnh báo'] as const;
  const rankDistribution = rankOrder.map((rank) => {
    const count = submissions.filter((s) => s.rankLabel === rank).length;
    return {
      rank,
      count,
      percent: totalCount > 0 ? Math.round((count / totalCount) * 100) : 0,
    };
  });

  const majorMap = new Map<
    string,
    { majorCode: string; majorLabel: string; count: number; sumGpa4: number; maxGpa4: number }
  >();
  for (const item of submissions) {
    const prev = majorMap.get(item.majorCode);
    if (prev) {
      prev.count += 1;
      prev.sumGpa4 += item.gpa4;
      if (item.gpa4 > prev.maxGpa4) prev.maxGpa4 = item.gpa4;
    } else {
      majorMap.set(item.majorCode, {
        majorCode: item.majorCode,
        majorLabel: item.majorLabel,
        count: 1,
        sumGpa4: item.gpa4,
        maxGpa4: item.gpa4,
      });
    }
  }

  const majorStats = Array.from(majorMap.values())
    .map((m) => ({
      majorCode: m.majorCode,
      majorLabel: m.majorLabel,
      count: m.count,
      avgGpa4: round2(m.sumGpa4 / m.count),
      maxGpa4: round2(m.maxGpa4),
    }))
    .sort((a, b) => b.count - a.count || b.avgGpa4 - a.avgGpa4);

  return NextResponse.json({
    backend,
    summary: {
      totalCount,
      aiScanCount,
      verifiedCount,
      optInCount,
      avgGpa4,
      highHonorCount,
      highHonorRate,
    },
    rankDistribution,
    majorStats,
    submissions,
  });
}

export async function PATCH(req: NextRequest) {
  if (!isRequestAdminAuthenticated(req)) {
    return NextResponse.json({ error: 'Chưa đăng nhập quản trị.' }, { status: 401 });
  }
  try {
    const raw: unknown = await req.json();
    const parsed = PatchGpaSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Dữ liệu cập nhật không hợp lệ.' }, { status: 400 });
    }
    const updated = await updateGpaSubmissionVisibility(
      parsed.data.id,
      parsed.data.optInLeaderboard
    );
    if (!updated) {
      return NextResponse.json({ error: 'Không tìm thấy bản ghi GPA.' }, { status: 404 });
    }
    return NextResponse.json({ ok: true, record: updated });
  } catch {
    return NextResponse.json({ error: 'Lỗi cập nhật trạng thái hiển thị.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!isRequestAdminAuthenticated(req)) {
    return NextResponse.json({ error: 'Chưa đăng nhập quản trị.' }, { status: 401 });
  }
  const id = req.nextUrl.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Thiếu mã id cần xóa.' }, { status: 400 });
  }
  const deleted = await deleteGpaSubmission(id);
  if (!deleted) {
    return NextResponse.json({ error: 'Không tìm thấy bản ghi để xóa.' }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
