import { NextResponse } from 'next/server';
import { generateObject } from 'ai';
import { resolveAiRouteError } from '@/lib/ai/gemini';
import { isAnyTextAiConfigured, runWithTextAiFallback } from '@/lib/ai/textProvider';
import {
  MatchedScheduleItem,
  NoticeParseRequestSchema,
  NoticeParseResponse,
  RawNoticeExtractSchema,
} from '@/lib/ai/schemas';
import { matchRoomFromCatalog } from '@/lib/ai/roomMatcher';

// ============================================================================
// API Route: POST /api/ai-notice-parse
// AI Smart Notice-to-Map: Dán tin nhắn Zalo / Email đổi phòng / Lịch thi
// -> Gemini trích xuất phòng đích mới nhất, giờ học & nạp thẳng vào Timeline TKB
// ============================================================================

function runLocalNoticeFallback(noticeText: string): NoticeParseResponse {
  const lower = noticeText.toLowerCase();
  const alertTag: NoticeParseResponse['alertTag'] = lower.includes('đổi') || lower.includes('chuyển')
    ? 'ROOM_CHANGE'
    : lower.includes('thi')
      ? 'EXAM'
      : lower.includes('sự kiện') || lower.includes('hội thảo')
        ? 'EVENT'
        : 'SCHEDULE';

  // Tìm tất cả mã phòng xuất hiện trong tin nhắn (nếu có câu "từ X sang Y", ưu tiên phòng sau "sang/về/tại/ở")
  const targetAfterSwitch = /(?:sang|chuyển về|chuyển đến|đổi sang|tại phòng|ở phòng)\s*(?:phòng\s*(?:máy|học|lab)?\s*)?([A-FHIJKL]\.?\d{3}[A-Z]?)/gi;
  const preferredCodes = Array.from(noticeText.matchAll(targetAfterSwitch)).map((m) => m[1]);
  const allCodes =
    preferredCodes.length > 0
      ? preferredCodes
      : Array.from(noticeText.matchAll(/\b([A-FHIJKL]\.?\d{3}[A-Z]?)\b/gi)).map((m) => m[1]);

  const timeMatches = Array.from(
    noticeText.matchAll(/(\d{1,2}\s*[:hH]\s*\d{2}(?:\s*[-–]\s*\d{1,2}\s*[:hH]\s*\d{2})?)/g)
  ).map((m) => m[1].replace(/[hH]/g, ':').replace(/\s+/g, ''));

  const uniqueCodes = Array.from(new Set(allCodes.map((c) => c.toUpperCase())));
  const items: MatchedScheduleItem[] = uniqueCodes.map((rawCode, idx) => {
    const matched = matchRoomFromCatalog(rawCode);
    const defaultSubject =
      alertTag === 'EXAM'
        ? `Ca thi tại ${matched?.code ?? rawCode}`
        : alertTag === 'ROOM_CHANGE'
          ? `Lớp đổi sang ${matched?.code ?? rawCode}`
          : matched?.name ?? `Buổi học ${rawCode}`;

    return {
      subject: defaultSubject,
      timeSlot: timeMatches[idx] ?? timeMatches[0] ?? 'Hôm nay',
      rawRoomCode: rawCode,
      matchedCampus: matched?.campus ?? null,
      matchedBuilding: matched?.buildingCode ?? null,
      matchedRoomCode: matched?.code ?? null,
      matchedRoomName: matched?.name ?? null,
      floorLevel: matched?.floorLevel ?? null,
    };
  });

  return {
    summary:
      items.length > 0
        ? `Đã nhận diện ${items.length} phòng đích từ thông báo và đồng bộ lên bản đồ UTH.`
        : 'Không tìm thấy mã phòng hợp lệ (VD: B302, C204, D501) trong tin nhắn vừa dán.',
    alertTag,
    items,
    reminder: lower.includes('thẻ') ? 'Nhớ mang theo Thẻ sinh viên hoặc CCCD.' : undefined,
  };
}

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const rawBody: unknown = await request.json();
    const parsed = NoticeParseRequestSchema.parse(rawBody);

    if (!isAnyTextAiConfigured(request)) {
      return NextResponse.json(runLocalNoticeFallback(parsed.noticeText));
    }

    const {
      result: { object },
    } = await runWithTextAiFallback(request, ({ model, providerOptions }) =>
      generateObject({
        model,
        maxRetries: 0,
        ...(providerOptions ? { providerOptions } : {}),
        schema: RawNoticeExtractSchema,
        prompt: `Bạn là trợ lý AI chuyên đọc hiểu tin nhắn Zalo, thông báo group lớp và email của sinh viên Trường Đại học Giao thông Vận tải TP.HCM (UTH).
Hãy đọc đoạn thông báo sau và trích xuất các buổi học / ca thi / sự kiện kèm PHÒNG ĐÍCH MỚI NHẤT cần đi tới:

"""
${parsed.noticeText}
"""

QUY TẮC QUAN TRỌNG:
1. Nếu thông báo ghi "đổi từ phòng B302 sang phòng C204", CHỈ trích xuất phòng MỚI là "C204" (tuyệt đối không xuất phòng cũ B302).
2. Chuẩn hóa khung giờ rõ dạng HH:MM (VD: "Hôm nay • 13:30 - 16:00" hoặc "Sáng mai • 07:30 - 09:30") để đồng hồ đếm ngược có thể tính chính xác.
3. Tóm tắt ngắn gọn 1 câu tiếng Việt tự nhiên, không dùng ký hiệu Markdown thô.`,
      })
    );

    const matchedItems: MatchedScheduleItem[] = object.items.map((item) => {
      const matched = matchRoomFromCatalog(item.rawRoomCode);
      return {
        subject: item.subject,
        timeSlot: item.timeSlot,
        rawRoomCode: item.rawRoomCode,
        matchedCampus: matched?.campus ?? null,
        matchedBuilding: matched?.buildingCode ?? null,
        matchedRoomCode: matched?.code ?? null,
        matchedRoomName: matched?.name ?? null,
        floorLevel: matched?.floorLevel ?? null,
      };
    });

    const responseBody: NoticeParseResponse = {
      summary: object.summary,
      alertTag: object.alertTag,
      items: matchedItems,
      reminder: object.reminder,
    };

    return NextResponse.json(responseBody);
  } catch (error: unknown) {
    const { status, body } = resolveAiRouteError(error);
    return NextResponse.json(body, { status });
  }
}
