import { NextResponse } from 'next/server';
import { generateObject } from 'ai';
import { resolveAiRouteError } from '@/lib/ai/gemini';
import { isAnyTextAiConfigured, runWithTextAiFallback } from '@/lib/ai/textProvider';
import {
  NocAnalystRequestSchema,
  NocAnalystResponse,
  NocAnalystResponseSchema,
  NocSnapshot,
} from '@/lib/ai/schemas';

/**
 * Bộ chẩn đoán NOC cục bộ khi thành viên nhóm chưa cấu hình GEMINI_API_KEY.
 */
function runLocalNocFallback(snapshot: NocSnapshot): NocAnalystResponse {
  const worstBuilding = [...snapshot.buildings].sort((a, b) => a.healthScore - b.healthScore)[0];
  const criticalAlert = snapshot.activeAlerts.find((a) => a.severity === 'CRITICAL');
  const severity: 'CRITICAL' | 'WARNING' | 'NORMAL' =
    criticalAlert || (worstBuilding && worstBuilding.healthScore < 55)
      ? 'CRITICAL'
      : worstBuilding && worstBuilding.healthScore < 80
      ? 'WARNING'
      : 'NORMAL';

  if (!worstBuilding) {
    return {
      summary: 'Hệ thống WiFi toàn trường đang vận hành ổn định (chế độ phân tích cục bộ).',
      rootCause: 'Không ghi nhận điểm nghẽn bất thường trên các Access Point.',
      recommendations: ['Duy trì giám sát định kỳ tải kênh 5GHz và trạng thái nguồn PoE.'],
      focusBuildingCode: null,
      focusBuildingId: null,
      severity: 'NORMAL',
    };
  }

  return {
    summary: `${worstBuilding.name} đang có chất lượng WiFi thấp nhất (${worstBuilding.healthScore}/100, độ trễ ${worstBuilding.latencyMs}ms, ${worstBuilding.clientCount} clients). (Chế độ phân tích cục bộ)`,
    rootCause:
      criticalAlert?.title ||
      worstBuilding.primaryIssue ||
      `Mức tải AP đạt ${worstBuilding.apLoadPercent}% và nhiễu kênh ${worstBuilding.interferencePercent}%.`,
    recommendations: [
      `Kiểm tra ngay các AP tại ${worstBuilding.name} (tải hiện tại ${worstBuilding.apLoadPercent}%).`,
      'Bật Band Steering ưu tiên 5GHz và tái cân bằng kênh (Auto-RF) để giảm nhiễu đồng kênh.',
      'Kiểm tra nguồn cấp PoE Switch tại các tầng có cảnh báo đỏ.',
    ],
    focusBuildingCode: worstBuilding.code,
    focusBuildingId: worstBuilding.id,
    severity,
  };
}

// ============================================================================
// API Route: POST /api/ai-noc-analyst
// Trợ lý AI Chẩn đoán Hạ tầng WiFi Digital Twin NOC (Gemini 2.5 Flash)
// ============================================================================

export async function POST(request: Request) {
  try {
    const rawBody: unknown = await request.json();
    const parsed = NocAnalystRequestSchema.parse(rawBody);
    const { snapshot, question } = parsed;

    if (!isAnyTextAiConfigured(request)) {
      return NextResponse.json(runLocalNocFallback(snapshot));
    }

    const formattedHour = `${Math.floor(snapshot.currentHour)
      .toString()
      .padStart(2, '0')}:${snapshot.currentHour % 1 === 0.5 ? '30' : '00'}`;

    const userPrompt = question?.trim()
      ? `Câu hỏi của quản trị viên NOC: "${question.trim()}"`
      : 'Thực hiện chẩn đoán nhanh toàn bộ khuôn viên, chỉ ra khu vực nghiêm trọng nhất hiện tại và đề xuất phương án xử lý tức thì.';

    const {
      result: { object },
    } = await runWithTextAiFallback(request, ({ model, providerOptions }) =>
      generateObject({
        model,
        maxRetries: 0,
        ...(providerOptions ? { providerOptions } : {}),
        schema: NocAnalystResponseSchema,
        system: `Bạn là Kỹ sư Trưởng Trung tâm Điều hành Mạng (Senior WiFi NOC Engineer) cho hệ thống Digital Twin 3D của Đại học GTVT TP.HCM (UTH).
PHẠM VI BẮT BUỘC: Chỉ phân tích dữ liệu WiFi, AP, SLA, băng thông, nhiễu sóng, sự cố mạng trong Digital Twin UTH. Nếu câu hỏi không liên quan đến hạ tầng mạng/WiFi, hãy từ chối lịch sự trong trường summary và giữ focusBuildingCode = null, focusBuildingId = null.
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
      })
    );

    const responseBody: NocAnalystResponse = object;
    return NextResponse.json(responseBody);
  } catch (error: unknown) {
    const { status, body } = resolveAiRouteError(error);
    return NextResponse.json(body, { status });
  }
}
