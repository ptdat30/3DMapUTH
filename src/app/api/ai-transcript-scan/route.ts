import { after, NextResponse } from 'next/server';
import { generateObject } from 'ai';
import { z } from 'zod';
import { resolveAiRouteError, runWithGeminiKeyRotation } from '@/lib/ai/gemini';
import { recordTelemetryEvent } from '@/lib/admin/storage';
import { classifyGpa4 } from '@/lib/gpa/calculator';

// ============================================================================
// API Route: POST /api/ai-transcript-scan
// Gemini Vision OCR đọc ảnh chụp bảng điểm từ https://portal.ut.edu.vn/transcript
// Trích xuất GPA tích lũy (hệ 4 & hệ 10), số tín chỉ tích lũy, tín chỉ nợ
// và danh sách các môn học để gợi ý môn nên học cải thiện.
// Không lưu trữ ảnh gốc của sinh viên trên server.
// ============================================================================

const TranscriptScanRequestSchema = z.object({
  imageDataUrl: z.string().min(40),
});

const ExtractedCourseSchema = z.object({
  code: z.string().optional().default(''),
  name: z.string(),
  credits: z.number().min(0).max(20),
  score10: z.number().min(0).max(10).nullable().optional(),
  score4: z.number().min(0).max(4).nullable().optional(),
  letter: z.string().optional().default(''),
});

const RawTranscriptExtractSchema = z.object({
  isValidUthPortal: z
    .boolean()
    .describe('True nếu ảnh là màn hình bảng điểm học tập của Cổng thông tin sinh viên UTH (portal.ut.edu.vn).'),
  studentName: z
    .string()
    .nullable()
    .optional()
    .describe('Tên sinh viên ở góc phải trên cùng nếu thấy rõ (chỉ để gợi ý cục bộ, không bắt buộc).'),
  gpa4: z
    .number()
    .min(0)
    .max(4)
    .nullable()
    .describe('Điểm trung bình tích lũy (hệ 4), VD: 3.32. Ưu tiên giá trị tích lũy, nếu ảnh chỉ có học kỳ thì lấy TB học kỳ.'),
  gpa10: z
    .number()
    .min(0)
    .max(10)
    .nullable()
    .describe('Điểm trung bình tích lũy (hệ 10), VD: 7.91.'),
  earnedCredits: z
    .number()
    .min(0)
    .max(250)
    .nullable()
    .describe('Số tín chỉ tích lũy của sinh viên, VD: 111.'),
  debtCredits: z
    .number()
    .min(0)
    .max(100)
    .nullable()
    .describe('Tổng số tín chỉ nợ tính đến hiện tại, VD: 0.'),
  rankLabel: z.string().nullable().optional().describe('Xếp loại học lực tích lũy (Xuất sắc / Giỏi / Khá / Trung bình).'),
  courses: z
    .array(ExtractedCourseSchema)
    .default([])
    .describe('Danh sách tối đa 15 môn học nhìn thấy rõ trong ảnh kèm tín chỉ và điểm hệ 4 / điểm chữ.'),
  notes: z.string().optional().describe('Ghi chú ngắn gọn bằng tiếng Việt về kết quả đọc ảnh.'),
});

async function extractImageDataUrl(request: Request): Promise<string> {
  const contentType = request.headers.get('content-type') ?? '';
  if (contentType.includes('multipart/form-data')) {
    const formData = await request.formData();
    const fileEntry = formData.get('image');
    if (!(fileEntry instanceof File)) {
      throw new Error('Không tìm thấy ảnh bảng điểm trong trường "image".');
    }
    const arrayBuffer = await fileEntry.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');
    const mimeType = fileEntry.type || 'image/png';
    return `data:${mimeType};base64,${base64}`;
  }

  const rawBody: unknown = await request.json();
  const parsed = TranscriptScanRequestSchema.parse(rawBody);
  return parsed.imageDataUrl;
}

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const imageDataUrl = await extractImageDataUrl(request);

    const { object } = await runWithGeminiKeyRotation(request, (model) =>
      generateObject({
        model,
        maxRetries: 0,
        schema: RawTranscriptExtractSchema,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: `Bạn là hệ thống OCR + AI phân tích ảnh chụp Bảng điểm học tập của sinh viên Trường Đại học Giao thông Vận tải TP.HCM (UTH — portal.ut.edu.vn/transcript).
Hãy đọc thật chính xác các con số trong ảnh (chú ý dấu phẩy thập phân kiểu Việt Nam: "3,32" nghĩa là 3.32, "7,91" nghĩa là 7.91):
1. isValidUthPortal: true nếu thấy giao diện Bảng điểm học tập UTH (logo UTH hoặc cột Mã lớp học phần / Điểm trung bình tích lũy / Số tín chỉ tích lũy).
2. gpa4: ưu tiên "Điểm trung bình tích lũy (hệ 4)". Nếu ảnh bị cắt mất phần tích lũy thì mới lấy "Điểm trung bình học kỳ (hệ 4)".
3. gpa10: ưu tiên "Điểm trung bình tích lũy (hệ 10)".
4. earnedCredits: "Số tín chỉ tích lũy của sinh viên" (VD: 111).
5. debtCredits: "Tổng số tín chỉ nợ tính đến hiện tại" (VD: 0).
6. courses: trích xuất các môn học thấy rõ trong ảnh (tên môn, số tín chỉ, điểm tổng kết hệ 10, điểm hệ 4, điểm chữ) để hệ thống gợi ý môn có thể học cải thiện điểm.
7. Tuyệt đối không bịa số nếu ảnh không phải bảng điểm hoặc quá mờ — khi đó trả về gpa4 = null và giải thích ngắn gọn trong notes.`,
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

    const ua = request.headers.get('user-agent') ?? '';
    const device: 'mobile' | 'desktop' = /android|iphone|ipad|ipod|mobile/i.test(ua)
      ? 'mobile'
      : 'desktop';

    after(async () => {
      try {
        await recordTelemetryEvent({
          eventType: 'ai_gpa_scan',
          campus: 'cs1',
          sessionId: 'server-gpa',
          device,
          aiStatus: 'ok',
        });
      } catch {
        // ignore telemetry errors
      }
    });

    const resolvedRank =
      object.rankLabel?.trim() || (object.gpa4 !== null ? classifyGpa4(object.gpa4) : null);

    return NextResponse.json({
      isValidUthPortal: object.isValidUthPortal,
      studentName: object.studentName ?? null,
      gpa4: object.gpa4,
      gpa10: object.gpa10,
      earnedCredits: object.earnedCredits,
      debtCredits: object.debtCredits ?? 0,
      rankLabel: resolvedRank,
      courses: object.courses,
      notes: object.notes ?? '',
    });
  } catch (error: unknown) {
    const { status, body } = resolveAiRouteError(error);
    return NextResponse.json(body, { status });
  }
}
