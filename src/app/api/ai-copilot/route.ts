import { NextResponse } from 'next/server';
import { generateText, tool } from 'ai';
import { getGeminiModel, resolveAiRouteError } from '@/lib/ai/gemini';
import {
  CopilotAction,
  CopilotRequestSchema,
  CopilotResponse,
  HighlightBuildingToolInputSchema,
  OpenBuilding2DMapToolInputSchema,
  OpenNavigationFlowToolInputSchema,
} from '@/lib/ai/schemas';
import { buildCampusKnowledgeContext, matchRoomFromCatalog } from '@/lib/ai/roomMatcher';

// ============================================================================
// API Route: POST /api/ai-copilot
// Trợ lý Không gian AI (Spatial Co-Pilot) sử dụng Gemini 2.5 Flash + Tool Calling
// Tự động điều khiển Sa bàn 3D -> Wizard chọn cổng/leo tầng -> Bản đồ 2D Highlight
// ============================================================================

export async function POST(request: Request) {
  try {
    const rawBody: unknown = await request.json();
    const parsed = CopilotRequestSchema.parse(rawBody);

    const collectedActions: CopilotAction[] = [];

    // Kế hoạch logic:
    // 1. Nạp ngữ cảnh không gian UTH CS1 & CS3 từ JSON/TS cục bộ (không phụ thuộc DB).
    // 2. Định nghĩa 3 tool Zod-validated cho Gemini chọn gọi khi sinh viên hỏi đường/mở sơ đồ.
    // 3. Gom các tool calls thành mảng actions có kiểu chặt chẽ để client dispatch vào Zustand.
    const systemPrompt = `
Bạn là **UTH Spatial AI Co-Pilot** — trợ lý bản đồ thông minh của Trường Đại học Giao thông Vận tải TP.HCM (UTH).
Người dùng hiện đang ở cơ sở: **${parsed.currentCampus.toUpperCase()}**${
      parsed.currentQrCode ? ` (Vị trí quét QR hiện tại: ${parsed.currentQrCode})` : ''
    }.

${buildCampusKnowledgeContext()}

QUY TẮC TRẢ LỜI & GỌI CÔNG CỤ:
1. Luôn trả lời bằng tiếng Việt tự nhiên, thân thiện, ngắn gọn (2-4 câu), đi thẳng vào hướng dẫn thực tế.
2. Nếu sinh viên hỏi đường đến 1 phòng học hoặc địa điểm cụ thể (VD: "tư vấn tuyển sinh", "căn tin", "phòng gym", "thư viện", "C101", "B.302", "D.501", "K201"):
   → BẮT BUỘC gọi tool \`openNavigationFlow\` với đúng \`campus\`, \`buildingCode\`, \`roomCode\` và \`suggestedGate\` gần nhất.
3. Nếu sinh viên yêu cầu xem thẳng bản đồ 2D của 1 tòa/tầng/cánh (VD: "Mở sơ đồ tầng 2 cánh Đông Tòa B", "Xem bản đồ 2D Tầng 3 Tòa C"):
   → BẮT BUỘC gọi tool \`openBuilding2DMap\` với đúng \`buildingCode\`, \`floorLevel\`, \`highlightRoomCode\` (nếu có) và \`wing\` (nếu là Tòa B).
4. Nếu sinh viên chỉ muốn xem vị trí tổng quan 1 tòa nhà trên bản đồ 3D (VD: "Tòa D nằm ở đâu?"):
   → Gọi tool \`highlightBuilding\`.
5. Không bịa đặt phòng không tồn tại. Nếu không chắc mã phòng, ưu tiên dẫn tới tòa nhà hoặc phòng chức năng gần nhất và giải thích rõ.
`.trim();

    const conversationHistory = (parsed.history ?? []).map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));

    const result = await generateText({
      model: getGeminiModel(),
      system: systemPrompt,
      messages: [
        ...conversationHistory,
        {
          role: 'user',
          content: parsed.message,
        },
      ],
      tools: {
        highlightBuilding: tool({
          description: 'Zoom camera 3D và làm nổi bật một tòa nhà cụ thể trên sa bàn UTH.',
          inputSchema: HighlightBuildingToolInputSchema,
          execute: async (input) => {
            collectedActions.push({
              type: 'highlightBuilding',
              payload: input,
            });
            return {
              ok: true,
              message: `Đã focus tòa ${input.buildingCode} tại ${input.campus.toUpperCase()}.`,
            };
          },
        }),
        openNavigationFlow: tool({
          description:
            'Kích hoạt luồng dẫn đường hoàn chỉnh từ 3D Highlight -> Wizard chọn cổng/leo tầng -> Bản đồ 2D Highlight tới phòng đích.',
          inputSchema: OpenNavigationFlowToolInputSchema,
          execute: async (input) => {
            const matched = matchRoomFromCatalog(input.roomCode, input.campus);
            const normalizedPayload = {
              campus: matched?.campus ?? input.campus,
              buildingCode: matched?.buildingCode ?? input.buildingCode,
              roomCode: matched?.code ?? input.roomCode,
              suggestedGate: input.suggestedGate,
            };
            collectedActions.push({
              type: 'openNavigationFlow',
              payload: normalizedPayload,
            });
            return {
              ok: true,
              resolvedRoom: normalizedPayload,
            };
          },
        }),
        openBuilding2DMap: tool({
          description:
            'Mở trực tiếp bản đồ mặt bằng 2D của một tòa nhà đã hỗ trợ (toa_b, toa_c, toa_d, toa_e, toa_f, toa_k).',
          inputSchema: OpenBuilding2DMapToolInputSchema,
          execute: async (input) => {
            collectedActions.push({
              type: 'openBuilding2DMap',
              payload: input,
            });
            return {
              ok: true,
              opened: input,
            };
          },
        }),
      },
    });

    // Nếu model chỉ gọi tool mà không sinh text, tạo lời phản hồi tiếng Việt rõ ràng từ action
    let replyText = result.text.trim();
    if (!replyText && collectedActions.length > 0) {
      const firstAction = collectedActions[0];
      if (firstAction.type === 'openNavigationFlow') {
        replyText = `Đã kích hoạt dẫn đường tới **${firstAction.payload.roomCode}** (${firstAction.payload.buildingCode.toUpperCase()})${
          firstAction.payload.suggestedGate ? ` — gợi ý vào từ **${firstAction.payload.suggestedGate}**` : ''
        }.`;
      } else if (firstAction.type === 'openBuilding2DMap') {
        const floorText =
          firstAction.payload.floorLevel === 0
            ? 'Tầng Trệt'
            : `Tầng ${firstAction.payload.floorLevel}`;
        replyText = `Đã mở trực tiếp bản đồ 2D **${firstAction.payload.buildingCode.toUpperCase()} — ${floorText}**.`;
      } else {
        replyText = `Đã xoay camera 3D và làm nổi bật **${firstAction.payload.buildingCode.toUpperCase()}**.`;
      }
    }

    if (!replyText) {
      replyText = 'Tôi chưa tìm thấy thông tin phù hợp. Bạn có thể nêu rõ mã phòng hoặc tên địa điểm tại UTH nhé!';
    }

    const responseBody: CopilotResponse = {
      reply: replyText,
      actions: collectedActions,
    };

    return NextResponse.json(responseBody);
  } catch (error: unknown) {
    const { status, body } = resolveAiRouteError(error);
    return NextResponse.json(body, { status });
  }
}
