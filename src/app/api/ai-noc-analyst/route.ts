import { NextResponse } from 'next/server';
import { generateObject } from 'ai';
import { getGeminiModel, resolveAiRouteError } from '@/lib/ai/gemini';
import {
  NocAnalystRequestSchema,
  NocAnalystResponse,
  NocAnalystResponseSchema,
} from '@/lib/ai/schemas';

// ============================================================================
// API Route: POST /api/ai-noc-analyst
// Trợ lý AI Chẩn đoán Hạ tầng WiFi Digital Twin NOC (Gemini 2.5 Flash)
// ============================================================================

export async function POST(request: Request) {
  try {
    const rawBody: unknown = await request.json();
    const parsed = NocAnalystRequestSchema.parse(rawBody);
    const { snapshot, question } = parsed;

    const formattedHour = `${Math.floor(snapshot.currentHour)
      .toString()
      .padStart(2, '0')}:${snapshot.currentHour % 1 === 0.5 ? '30' : '00'}`;

    const userPrompt = question?.trim()
      ? `Câu hỏi của quản trị viên NOC: "${question.trim()}"`
      : 'Thực hiện chẩn đoán nhanh toàn bộ khuôn viên, chỉ ra khu vực nghiêm trọng nhất hiện tại và đề xuất phương án xử lý tức thì.';

    const { object } = await generateObject({
      model: getGeminiModel(),
      schema: NocAnalystResponseSchema,
      system: `Bạn là Kỹ sư Trưởng Trung tâm Điều hành Mạng (Senior WiFi NOC Engineer) cho hệ thống Digital Twin 3D của Đại học GTVT TP.HCM (UTH).
Hãy phân tích dữ liệu telemetry thời gian thực và trả về chẩn đoán chuẩn xác, súc tích bằng tiếng Việt chuyên ngành mạng (RSSI, SNR, Channel Utilization, PoE Switch, Band Steering, Fast Roaming 802.11r/k/v).
Lưu ý:
- focusBuildingCode phải là mã chuẩn (toa_a, toa_b, toa_c, toa_d, toa_e, toa_f) khớp với tòa có vấn đề cần kiểm tra nhất (hoặc khớp với tòa người dùng hỏi).
- focusBuildingId phải là ID khớp trong dữ liệu snapshot (VD: bldg-A, bldg-B, bldg-C, bldg-D, bldg-E, bldg-F).`,
      prompt: `
SNAPSHOT TELEMETRY HIỆN TẠI:
- Kịch bản mô phỏng: ${snapshot.scenario}
- Khung giờ: ${formattedHour}
- Điểm sức khỏe toàn trường (SLA): ${snapshot.campusHealthScore}/100
- Tổng thiết bị kết nối: ${snapshot.totalClients} clients
- Trạng thái AP: ${snapshot.onlineAps}/${snapshot.totalAps} trực tuyến
- Tòa đang chọn: ${snapshot.selectedBuildingId ?? 'Toàn khuôn viên'}

CHỈ SỐ TỪNG TÒA NHÀ:
${JSON.stringify(snapshot.buildings, null, 2)}

CẢNH BÁO ĐANG MỞ (${snapshot.activeAlerts.length}):
${JSON.stringify(snapshot.activeAlerts, null, 2)}

YÊU CẦU:
${userPrompt}
`.trim(),
    });

    const responseBody: NocAnalystResponse = object;
    return NextResponse.json(responseBody);
  } catch (error: unknown) {
    const { status, body } = resolveAiRouteError(error);
    return NextResponse.json(body, { status });
  }
}
