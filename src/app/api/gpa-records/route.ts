import { NextRequest, NextResponse, connection } from 'next/server';
import { z } from 'zod';
import { addGpaSubmission, listGpaSubmissions } from '@/lib/admin/storage';
import { classifyGpa4, getMajorLabel, round2, UTH_MAJORS } from '@/lib/gpa/calculator';

const VALID_MAJOR_CODES = new Set(UTH_MAJORS.map((m) => m.code));

const CreateGpaRecordSchema = z.object({
  displayName: z.string().trim().max(60).optional(),
  majorCode: z.string().trim().min(2).max(30).default('CNTT'),
  cohort: z.string().trim().max(12).optional(),
  gpa4: z.number().min(0).max(4),
  gpa10: z.number().min(0).max(10).optional(),
  earnedCredits: z.number().int().min(0).max(250),
  totalProgramCredits: z.number().int().min(60).max(250).default(120),
  debtCredits: z.number().int().min(0).max(100).default(0),
  source: z.enum(['ai_scan', 'manual']).default('manual'),
  verifiedByAi: z.boolean().default(false),
  optInLeaderboard: z.boolean().default(false),
  targetRank: z.string().trim().max(30).optional(),
});

/**
 * GET /api/gpa-records?major=ALL
 * Trả về Bảng Vàng Top GPA UTH (CHỈ các bản ghi sinh viên tự nguyện bật optInLeaderboard)
 * kèm thống kê tổng hợp ẩn danh toàn khuôn viên.
 */
export async function GET(req: NextRequest) {
  await connection();
  const majorFilter = (req.nextUrl.searchParams.get('major') ?? 'ALL').toUpperCase();
  const { submissions } = await listGpaSubmissions();

  const publicAll = submissions.filter((s) => s.optInLeaderboard);
  const filtered =
    majorFilter === 'ALL'
      ? publicAll
      : publicAll.filter((s) => s.majorCode.toUpperCase() === majorFilter);

  const sorted = [...filtered]
    .sort((a, b) => {
      if (b.gpa4 !== a.gpa4) return b.gpa4 - a.gpa4;
      if (b.earnedCredits !== a.earnedCredits) return b.earnedCredits - a.earnedCredits;
      return b.createdAt.localeCompare(a.createdAt);
    })
    .slice(0, 50)
    .map((item, idx) => ({
      rank: idx + 1,
      id: item.id,
      displayName: item.displayName || 'Sinh viên UTH',
      majorCode: item.majorCode,
      majorLabel: item.majorLabel,
      cohort: item.cohort,
      gpa4: item.gpa4,
      gpa10: item.gpa10,
      earnedCredits: item.earnedCredits,
      rankLabel: item.rankLabel,
      verifiedByAi: item.verifiedByAi,
      createdAt: item.createdAt,
    }));

  const avgCampusGpa4 =
    submissions.length > 0
      ? round2(submissions.reduce((acc, cur) => acc + cur.gpa4, 0) / submissions.length)
      : 0;

  return NextResponse.json({
    leaderboard: sorted,
    summary: {
      totalTracked: submissions.length,
      totalOptIn: publicAll.length,
      avgCampusGpa4,
    },
  });
}

/**
 * POST /api/gpa-records
 * Lưu kết quả tính / quét GPA vào Neon PostgreSQL Cloud cho trang quản trị /admin
 * (ẩn danh mặc định; chỉ lưu displayName khi sinh viên tự nguyện chọn tham gia Bảng Vàng).
 */
export async function POST(req: NextRequest) {
  try {
    const raw: unknown = await req.json();
    const parsed = CreateGpaRecordSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Dữ liệu GPA không hợp lệ. Vui lòng kiểm tra lại điểm (0–4.00) và số tín chỉ.' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const majorCode = VALID_MAJOR_CODES.has(data.majorCode) ? data.majorCode : 'NGON_NGU';
    const cleanGpa4 = round2(data.gpa4);
    const cleanGpa10 = typeof data.gpa10 === 'number' ? round2(data.gpa10) : undefined;
    const rankLabel = classifyGpa4(cleanGpa4);

    // Quyền riêng tư: chỉ lưu tên hiển thị khi SV bật Opt-in công khai
    const safeDisplayName = data.optInLeaderboard
      ? data.displayName?.trim() || 'Sinh viên UTH ẩn danh'
      : undefined;

    const saved = await addGpaSubmission({
      displayName: safeDisplayName,
      majorCode,
      majorLabel: getMajorLabel(majorCode),
      cohort: data.cohort?.trim() || undefined,
      gpa4: cleanGpa4,
      gpa10: cleanGpa10,
      earnedCredits: data.earnedCredits,
      totalProgramCredits: data.totalProgramCredits,
      debtCredits: data.debtCredits,
      rankLabel,
      source: data.source,
      verifiedByAi: data.verifiedByAi,
      optInLeaderboard: data.optInLeaderboard,
      targetRank: data.targetRank,
    });

    return NextResponse.json({ ok: true, record: saved }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Không thể lưu dữ liệu GPA lúc này.' }, { status: 500 });
  }
}
