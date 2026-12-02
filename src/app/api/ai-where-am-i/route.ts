import { NextResponse } from 'next/server';
import { generateObject } from 'ai';
import {
  isGeminiConfigured,
  resolveAiRouteError,
  runWithGeminiKeyRotation,
} from '@/lib/ai/gemini';
import {
  WhereAmIRequestSchema,
  WhereAmIResponse,
  WhereAmIResponseSchema,
} from '@/lib/ai/schemas';
import { buildCampusKnowledgeContext, matchRoomFromCatalog } from '@/lib/ai/roomMatcher';

// ============================================================================
// API Route: POST /api/ai-where-am-i
// AI Vision Định vị không cần QR: chụp ảnh biển phòng, hành lang, mặt tiền tòa
// -> Gemini 2.5 Flash Vision nhận diện tòa nhà + tầng + phòng gần nhất
// ============================================================================

function runLocalHintFallback(hintText?: string): WhereAmIResponse {
  const raw = (hintText ?? '').trim();
  const roomMatch = /\b([A-FHIJKL])\.?(\d{3}[A-Z]?)\b/i.exec(raw);
  if (roomMatch) {
    const code = `${roomMatch[1].toUpperCase()}${roomMatch[2].toUpperCase()}`;
    const matched = matchRoomFromCatalog(code);
    if (matched) {
      return {
        detectedCampus: matched.campus ?? 'cs1',
        buildingCode: matched.buildingCode ?? null,
        buildingName: matched.buildingName ?? `Tòa ${roomMatch[1].toUpperCase()}`,
        floorLevel: matched.floorLevel ?? 0,
        nearbyRoomCode: matched.code,
        confidence: 'HIGH',
        explanation: `Nhận diện mã phòng ${matched.code} (${matched.name}) từ mô tả đi kèm ảnh (chế độ cục bộ chưa cài Gemini API Key).`,
        nextTip: 'Bấm Mở bản đồ 2D tại đây hoặc nhập phòng muốn đến để AI dẫn đường ngay!',
      };
    }
  }

  return {
    detectedCampus: 'cs1',
    buildingCode: 'toa_a',
    buildingName: 'Khu Trung tâm Sảnh Tòa A (Cơ sở 1)',
    floorLevel: 0,
    nearbyRoomCode: 'A001A',
    confidence: 'LOW',
    explanation:
      'Hiện chưa cấu hình GEMINI_API_KEY để phân tích điểm ảnh trực tiếp. Bạn có thể nhập thêm chữ/số phòng nhìn thấy gần bạn hoặc gắn API Key cá nhân trong khung AI Co-Pilot.',
    nextTip: 'Thử nhập mã phòng gần nhất (VD: B302, C101) vào ô ghi chú hoặc quét bảng QR gần đó nhé!',
  };
}

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const rawBody: unknown = await request.json();
    const parsed = WhereAmIRequestSchema.parse(rawBody);

    if (!isGeminiConfigured(request)) {
      return NextResponse.json(runLocalHintFallback(parsed.hintText));
    }

    const { object } = await runWithGeminiKeyRotation(request, (model) =>
      generateObject({
        model,
        schema: WhereAmIResponseSchema,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: `Bạn là hệ thống AI Định vị Thị giác (Visual Indoor & Campus Localization) của Trường Đại học Giao thông Vận tải TP.HCM (UTH).
Hãy phân tích kỹ bức ảnh người dùng chụp để đoán xem họ đang đứng ở tòa nhà nào, tầng nào và gần phòng nào tại UTH:

DẤU HIỆU KIẾN TRÚC UTH CƠ SỞ 1 (SỐ 2 VÕ OANH):
- Tòa A (toa_a): Tòa Hiệu bộ mặt tiền có mái vòm vàng nổi bật ở giữa, sảnh cột trắng, Phòng Đào tạo, CTSV, A001A.
- Tòa B (toa_b): Khối chữ L mái xanh dương đậm bên trái sân trường, Khoa CNTT, phòng Lab, mã phòng B1xx–B5xx.
- Tòa C (toa_c): Khối chữ L màu xám sáng cửa vòm cao bên phải sân trường, Giảng đường C1xx–C5xx.
- Tòa D (toa_d): Tòa phía sau giữa Tòa B & C, có tranh/mảng tường nổi bật mặt tiền, có thang máy, Thư viện Tầng 4 (D.401), phòng D1xx–D5xx.
- Tòa E (toa_e): Tòa nằm dọc bên phải cùng (hướng Đông), Tầng Trệt có Phòng Gym (E.001) & Trung tâm Tư vấn Tuyển sinh (E.002).
- Tòa F (toa_f): Tòa góc Tây Bắc, Tầng Trệt là Căn tin & Nhà ăn sinh viên (F.001–F.003).
- Cơ sở 3 (cs3): Tòa H, I, J, K, L (mã phòng K001, H101...).

${buildCampusKnowledgeContext()}

${parsed.hintText ? `Gợi ý thêm từ người dùng: "${parsed.hintText}"` : ''}

Hãy ưu tiên đọc biển số phòng, bảng chỉ dẫn, cầu thang, logo khoa/phòng ban trong ảnh trước; nếu là ảnh ngoài trời thì dựa vào kiến trúc tòa nhà. Trả về JSON tiếng Việt tự nhiên, ngắn gọn, không bịa đặt nếu ảnh không liên quan đến trường học (khi đó đặt confidence = "LOW" và buildingCode = null).`,
              },
              {
                type: 'image',
                image: parsed.imageDataUrl,
              },
            ],
          },
        ],
      })
    );

    // Chuẩn hóa lại mã phòng / tòa nhà với danh mục thật nếu AI đọc được mã phòng
    let normalized = object;
    if (object.nearbyRoomCode) {
      const matched = matchRoomFromCatalog(object.nearbyRoomCode, object.detectedCampus);
      if (matched) {
        normalized = {
          ...object,
          detectedCampus: matched.campus ?? object.detectedCampus,
          buildingCode: matched.buildingCode ?? object.buildingCode,
          buildingName: matched.buildingName ?? object.buildingName,
          floorLevel: matched.floorLevel ?? object.floorLevel,
          nearbyRoomCode: matched.code,
        };
      }
    }

    return NextResponse.json(normalized);
  } catch (error: unknown) {
    const { status, body } = resolveAiRouteError(error);
    return NextResponse.json(body, { status });
  }
}
