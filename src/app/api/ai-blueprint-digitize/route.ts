import { NextResponse } from 'next/server';
import { generateObject } from 'ai';
import { resolveAiRouteError, runWithGeminiKeyRotation } from '@/lib/ai/gemini';
import {
  BlueprintDigitizeRequest,
  BlueprintDigitizeRequestSchema,
  DigitizedFloorPlan,
  DigitizedFloorPlanSchema,
} from '@/lib/ai/schemas';

// ============================================================================
// API Route: POST /api/ai-blueprint-digitize
// Vision AI Số hóa ảnh bản vẽ mặt bằng 2D -> JSON/TypeScript chuẩn 3DMapUTH
// Phục vụ số hóa nhanh Tòa A và các tòa mới trong /qr-admin
// ============================================================================

async function parseBlueprintInput(request: Request): Promise<BlueprintDigitizeRequest> {
  const contentType = request.headers.get('content-type') ?? '';

  if (contentType.includes('multipart/form-data')) {
    const formData = await request.formData();
    const fileEntry = formData.get('image');
    if (!(fileEntry instanceof File)) {
      throw new Error('Không tìm thấy tệp ảnh bản vẽ trong trường "image".');
    }
    const arrayBuffer = await fileEntry.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');
    const mimeType = fileEntry.type || 'image/png';
    const imageDataUrl = `data:${mimeType};base64,${base64}`;

    return BlueprintDigitizeRequestSchema.parse({
      imageDataUrl,
      buildingCode: String(formData.get('buildingCode') ?? 'toa_a'),
      floorLevel: Number(formData.get('floorLevel') ?? 0),
      floorLabel: formData.get('floorLabel') ? String(formData.get('floorLabel')) : undefined,
    });
  }

  const rawBody: unknown = await request.json();
  return BlueprintDigitizeRequestSchema.parse(rawBody);
}

export async function POST(request: Request) {
  try {
    const input = await parseBlueprintInput(request);
    const resolvedFloorLabel =
      input.floorLabel?.trim() || (input.floorLevel === 0 ? 'Tầng Trệt' : `Tầng ${input.floorLevel}`);

    const { object } = await runWithGeminiKeyRotation(request, (model) =>
      generateObject({
        model,
        schema: DigitizedFloorPlanSchema,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: `Bạn là Kiến trúc sư Số hóa Bản đồ 2D cho hệ thống 3DMapUTH.
Hãy phân tích ảnh bản vẽ mặt bằng tầng **${resolvedFloorLabel}** của tòa **${input.buildingCode.toUpperCase()}** và trích xuất toàn bộ bố cục thành tọa độ hình chữ nhật sạch đẹp trên khung SVG chuẩn **viewBox 0 0 1120 620** (giữ lề padding ~24px xung quanh, các phòng không chồng lấn nhau):

1. Nhận diện đầy đủ các khối trong ảnh:
   - Phòng học / giảng đường: category = "classroom"
   - Văn phòng / trung tâm / bảo vệ: category = "office"
   - Cầu thang bộ (CT1, CT2...): category = "stairs"
   - Thang máy (TM): category = "elevator"
   - Nhà vệ sinh (WC, Toilet): category = "restroom"
   - Căn tin, nhà ăn, thư viện, khu nghỉ ngơi: category = "facility"
2. Nhận diện các vị trí cổng vào / lối vào (entrances) nếu có ở tầng trệt (hoặc vị trí cửa vào chính):
   - Mỗi entrance gồm id, label (VD: "CỔNG VÀO 1"), tọa độ (x, y) nằm trên viền khung bao, và direction ("top" | "bottom" | "left" | "right").
3. Đặt id dạng snake_case gọn (VD: "${input.buildingCode.replace('toa_', '')}_${input.floorLevel}_101", "${input.buildingCode.replace('toa_', '')}_${input.floorLevel}_ct1").
4. Giữ nguyên buildingCode = "${input.buildingCode}", floorLevel = ${input.floorLevel}, floorLabel = "${resolvedFloorLabel}", viewBoxWidth = 1120, viewBoxHeight = 620.`,
              },
              {
                type: 'image',
                image: input.imageDataUrl,
              },
            ],
          },
        ],
      })
    );

    const responseBody: DigitizedFloorPlan = {
      ...object,
      buildingCode: input.buildingCode,
      floorLevel: input.floorLevel,
      floorLabel: resolvedFloorLabel,
      viewBoxWidth: 1120,
      viewBoxHeight: 620,
    };

    return NextResponse.json(responseBody);
  } catch (error: unknown) {
    const { status, body } = resolveAiRouteError(error);
    return NextResponse.json(body, { status });
  }
}
