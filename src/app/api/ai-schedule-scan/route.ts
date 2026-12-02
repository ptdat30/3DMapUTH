import { NextResponse } from 'next/server';
import { generateObject } from 'ai';
import { resolveAiRouteError, runWithGeminiKeyRotation } from '@/lib/ai/gemini';
import {
  MatchedScheduleItem,
  RawScheduleExtractSchema,
  ScheduleScanRequestSchema,
  ScheduleScanResponse,
} from '@/lib/ai/schemas';
import { matchRoomFromCatalog } from '@/lib/ai/roomMatcher';

// ============================================================================
// API Route: POST /api/ai-schedule-scan
// Vision AI Quét ảnh Thời khóa biểu UTH -> Đối chiếu danh mục phòng CS1 & CS3
// Hỗ trợ cả JSON { imageDataUrl } và multipart/form-data (field "image")
// ============================================================================

async function extractImageDataUrl(request: Request): Promise<string> {
  const contentType = request.headers.get('content-type') ?? '';

  if (contentType.includes('multipart/form-data')) {
    const formData = await request.formData();
    const fileEntry = formData.get('image');
    if (!(fileEntry instanceof File)) {
      throw new Error('Không tìm thấy tệp ảnh thời khóa biểu trong trường "image".');
    }
    const arrayBuffer = await fileEntry.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');
    const mimeType = fileEntry.type || 'image/png';
    return `data:${mimeType};base64,${base64}`;
  }

  const rawBody: unknown = await request.json();
  const parsed = ScheduleScanRequestSchema.parse(rawBody);
  return parsed.imageDataUrl;
}

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const imageDataUrl = await extractImageDataUrl(request);

    const { object } = await runWithGeminiKeyRotation(request, (model) =>
      generateObject({
        model,
        schema: RawScheduleExtractSchema,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: `Bạn là hệ thống OCR + AI phân tích ảnh chụp Thời khóa biểu của sinh viên Trường Đại học Giao thông Vận tải TP.HCM (UTH).
Hãy đọc cẩn thận bảng thời khóa biểu trong ảnh và trích xuất TẤT CẢ các buổi học / tiết học có mặt trong ảnh:
- subject: Tên môn học tiếng Việt đầy đủ.
- timeSlot: Thứ (nếu có) + khung giờ hoặc tiết học (VD: "T2 • Tiết 1-3 (07:00-09:30)").
- rawRoomCode: Mã phòng gốc trên ảnh (VD: "B.302", "C101", "D501", "E201", "F102", "K203", "H101").
Nếu ảnh không phải thời khóa biểu hoặc quá mờ, trả về items rỗng và giải thích ngắn gọn trong notes.`,
              },
              {
                type: 'image',
                image: imageDataUrl,
              },
            ],
          },
        ],
      })
    );

    // Chuẩn hóa & đối chiếu từng mã phòng với dữ liệu thực tế CS1 & CS3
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

    const responseBody: ScheduleScanResponse = {
      items: matchedItems,
      notes: object.notes,
    };

    return NextResponse.json(responseBody);
  } catch (error: unknown) {
    const { status, body } = resolveAiRouteError(error);
    return NextResponse.json(body, { status });
  }
}
