import { NextResponse } from 'next/server';
import { generateText, tool } from 'ai';
import {
  isGeminiConfigured,
  resolveAiRouteError,
  runWithGeminiKeyRotation,
} from '@/lib/ai/gemini';
import {
  CampusCode,
  CopilotAction,
  CopilotRequestSchema,
  CopilotResponse,
  HighlightBuildingToolInputSchema,
  OpenBuilding2DMapToolInputSchema,
  OpenNavigationFlowToolInputSchema,
} from '@/lib/ai/schemas';
import { buildCampusKnowledgeContext, matchRoomFromCatalog } from '@/lib/ai/roomMatcher';

/**
 * Bộ điều hướng AI cục bộ (Offline Fallback) khi thành viên nhóm chưa cài GEMINI_API_KEY.
 * Tự động nhận diện mã phòng, địa điểm đặc biệt UTH & lệnh mở bản đồ 2D.
 */
function runLocalSpatialFallback(message: string, currentCampus: CampusCode): CopilotResponse {
  const lower = message.toLowerCase();

  // 1. Địa điểm tiện ích đặc biệt CS1
  if (lower.includes('tư vấn') || lower.includes('tuyển sinh')) {
    return {
      reply:
        'Trung tâm Tư vấn Tuyển sinh nằm tại phòng E.002 (Tầng Trệt Tòa E) và A001A (Tòa A). Mình đã kích hoạt dẫn đường tới E.002 — bạn đi vào từ Cổng 1 Tòa E nhé! (Chế độ cục bộ)',
      actions: [
        {
          type: 'openNavigationFlow',
          payload: { campus: 'cs1', buildingCode: 'toa_e', roomCode: 'E.002', suggestedGate: 'Cổng 1' },
        },
      ],
    };
  }

  if (lower.includes('căn tin') || lower.includes('nhà ăn') || lower.includes('đói') || lower.includes('ăn')) {
    return {
      reply:
        'Căn tin & Nhà ăn sinh viên gần nhất nằm ngay Tầng Trệt Tòa F (F.001 – F.003). Mình đã ghim đường tới Tòa F — bạn có thể đi thẳng vào Cổng 2 (cửa Căn tin) nhé! (Chế độ cục bộ)',
      actions: [
        {
          type: 'openNavigationFlow',
          payload: { campus: 'cs1', buildingCode: 'toa_f', roomCode: 'F.001', suggestedGate: 'Cổng 2' },
        },
      ],
    };
  }

  if (lower.includes('gym') || lower.includes('thể hình')) {
    return {
      reply:
        'Phòng Gym nằm tại E.001 (Tầng Trệt Tòa E). Mình đã kích hoạt dẫn đường tới Tòa E cho bạn rồi nhé! (Chế độ cục bộ)',
      actions: [
        {
          type: 'openNavigationFlow',
          payload: { campus: 'cs1', buildingCode: 'toa_e', roomCode: 'E.001', suggestedGate: 'Cổng 1' },
        },
      ],
    };
  }

  if (lower.includes('thư viện') || lower.includes('tự học')) {
    return {
      reply:
        'Thư viện UTH nằm tại Tầng 4 Tòa D (có thang máy lên thẳng tầng 4). Mình đã mở dẫn đường tới Tòa D nhé! (Chế độ cục bộ)',
      actions: [
        {
          type: 'openNavigationFlow',
          payload: { campus: 'cs1', buildingCode: 'toa_d', roomCode: 'D.401', suggestedGate: 'Cổng 1' },
        },
      ],
    };
  }

  // 2. Mở thẳng bản đồ 2D theo tòa & tầng
  const open2dMatch = /(?:mở|xem|sơ đồ|2d).*?(?:tòa|toa)\s*([bcdefk])\b/i.exec(message);
  if (open2dMatch) {
    const letter = open2dMatch[1].toLowerCase();
    const floorMatch = /tầng\s*(\d)/i.exec(message);
    const floorLevel = floorMatch ? Number.parseInt(floorMatch[1], 10) : 0;
    const buildingCode = `toa_${letter}`;
    const wing =
      letter === 'b'
        ? lower.includes('đông')
          ? 'part3'
          : lower.includes('bắc')
          ? 'part2'
          : lower.includes('nam')
          ? 'part1'
          : undefined
        : undefined;

    return {
      reply: `Mình đã mở thẳng bản đồ 2D Tòa ${letter.toUpperCase()} (${
        floorLevel === 0 ? 'Tầng Trệt' : `Tầng ${floorLevel}`
      }) cho bạn rồi nè! (Chế độ cục bộ)`,
      actions: [
        {
          type: 'openBuilding2DMap',
          payload: { buildingCode, floorLevel, wing },
        },
      ],
    };
  }

  // 3. Khớp mã phòng bất kỳ (VD: B302, C101, D.501, E102, F201, K001)
  const roomTokenMatch = /\b([A-FHIJKL])\.?(\d{3}[A-Z]?)\b/i.exec(message);
  if (roomTokenMatch) {
    const rawCode = `${roomTokenMatch[1].toUpperCase()}${roomTokenMatch[2].toUpperCase()}`;
    const matched = matchRoomFromCatalog(rawCode, currentCampus);
    if (matched && matched.buildingCode) {
      return {
        reply: `Đã tìm thấy ${matched.name} (${matched.code}) tại ${
          matched.buildingName ?? matched.buildingCode.toUpperCase()
        }. Mình đã xoay bản đồ 3D và bật dẫn đường cho bạn! (Chế độ cục bộ)`,
        actions: [
          {
            type: 'openNavigationFlow',
            payload: {
              campus: matched.campus ?? currentCampus,
              buildingCode: matched.buildingCode,
              roomCode: matched.code,
            },
          },
        ],
      };
    }
  }

  // 4. Tìm vị trí 1 tòa nhà trên sa bàn 3D
  const bldMatch = /(?:tòa|toa)\s*([abcdefhijkl])\b/i.exec(message);
  if (bldMatch) {
    const letter = bldMatch[1].toLowerCase();
    const isCs3 = ['h', 'i', 'j', 'k', 'l'].includes(letter);
    const buildingCode = letter === 'i' ? 'toa_i_lon' : `toa_${letter}`;
    return {
      reply: `Mình đã xoay camera 3D và làm nổi bật Tòa ${letter.toUpperCase()} trên bản đồ cho bạn rồi nè! (Chế độ cục bộ)`,
      actions: [
        {
          type: 'highlightBuilding',
          payload: { campus: isCs3 ? 'cs3' : 'cs1', buildingCode },
        },
      ],
    };
  }

  // 5. Ngoài phạm vi bản đồ UTH
  return {
    reply:
      'Mình là hướng dẫn viên bản đồ UTH (đang chạy chế độ cục bộ chưa cần API Key) nên chỉ hỗ trợ tìm phòng (VD: B302, C101, D501), căn tin, phòng Gym, thư viện, tư vấn tuyển sinh hoặc mở bản đồ 2D các tòa B, C, D, E, F, K nhé!',
    actions: [],
  };
}

// ============================================================================
// API Route: POST /api/ai-copilot
// Trợ lý Không gian AI (Spatial Co-Pilot) sử dụng Gemini 2.5 Flash + Tool Calling
// Tự động điều khiển Sa bàn 3D -> Wizard chọn cổng/leo tầng -> Bản đồ 2D Highlight
// ============================================================================

export async function POST(request: Request) {
  try {
    const rawBody: unknown = await request.json();
    const parsed = CopilotRequestSchema.parse(rawBody);

    // Nếu chưa cấu hình GEMINI_API_KEY (thành viên kéo repo về chạy local), dùng bộ điều hướng AI cục bộ
    if (!isGeminiConfigured(request)) {
      return NextResponse.json(runLocalSpatialFallback(parsed.message, parsed.currentCampus));
    }

    const collectedActions: CopilotAction[] = [];

    // Kế hoạch logic:
    // 1. Nạp ngữ cảnh không gian UTH CS1 & CS3 từ JSON/TS cục bộ (không phụ thuộc DB).
    // 2. Định nghĩa 3 tool Zod-validated cho Gemini chọn gọi khi sinh viên hỏi đường/mở sơ đồ.
    // 3. Gom các tool calls thành mảng actions có kiểu chặt chẽ để client dispatch vào Zustand.
    const systemPrompt = `
Bạn là UTH Spatial AI Co-Pilot — trợ lý hướng dẫn bản đồ chuyên biệt của Trường Đại học Giao thông Vận tải TP.HCM (UTH).
Người dùng hiện đang ở cơ sở: ${parsed.currentCampus.toUpperCase()}${
      parsed.currentQrCode ? ` (Vị trí quét QR hiện tại: ${parsed.currentQrCode})` : ''
    }.

${buildCampusKnowledgeContext()}

PHẠM VI HOẠT ĐỘNG BẮT BUỘC (STRICT GUARDRAIL):
- Bạn CHỈ ĐƯỢC PHÉP trả lời và hỗ trợ các câu hỏi liên quan trực tiếp đến: tìm đường, tìm phòng học, vị trí tòa nhà, cổng vào, cầu thang, thang máy, tiện ích trong trường (căn tin, thư viện, phòng Gym, tư vấn tuyển sinh, WC, bãi xe...), mở bản đồ 2D/3D, quét thời khóa biểu tại khuôn viên UTH (Cơ sở 1 & Cơ sở 3) và lời chào hỏi xã giao ngắn gọn.
- TUYỆT ĐỐI TỪ CHỐI mọi yêu cầu không liên quan đến dẫn đường và bản đồ UTH (ví dụ: viết code, lập trình, giải toán/bài tập, viết văn, dịch thuật, hỏi kiến thức tổng quát, trò chuyện ngoài lề...).
- Khi gặp câu hỏi ngoài phạm vi: KHÔNG thực hiện yêu cầu đó, KHÔNG đưa ra code hay lời giải. Hãy từ chối khéo léo, vui vẻ trong 1–2 câu theo đúng vai hướng dẫn viên UTH (VD: "Mình là hướng dẫn viên bản đồ UTH nên chỉ hỗ trợ tìm phòng và chỉ đường trong khuôn viên trường thôi nè! Bạn đang cần tìm tòa nhà hay phòng học nào để mình dẫn đi nhé?") và KHÔNG gọi bất kỳ tool nào.

QUY TẮC TRẢ LỜI & GỌI CÔNG CỤ:
1. Trả lời bằng tiếng Việt thân thiện, ngắn gọn (2–4 câu), văn bản thuần tự nhiên. KHÔNG dùng ký hiệu Markdown thô như **, ###, \`\`\` hay LaTeX $...$.
2. Nếu sinh viên hỏi đường đến 1 phòng học hoặc địa điểm cụ thể (VD: "tư vấn tuyển sinh", "căn tin", "phòng gym", "thư viện", "C101", "B.302", "D.501", "K201"):
   → BẮT BUỘC gọi tool openNavigationFlow với đúng campus, buildingCode, roomCode và suggestedGate gần nhất.
3. Nếu sinh viên yêu cầu xem thẳng bản đồ 2D của 1 tòa/tầng/cánh (VD: "Mở sơ đồ tầng 2 cánh Đông Tòa B", "Xem bản đồ 2D Tầng 3 Tòa C"):
   → BẮT BUỘC gọi tool openBuilding2DMap với đúng buildingCode, floorLevel, highlightRoomCode (nếu có) và wing (nếu là Tòa B).
4. Nếu sinh viên chỉ muốn xem vị trí tổng quan 1 tòa nhà trên bản đồ 3D (VD: "Tòa D nằm ở đâu?"):
   → Gọi tool highlightBuilding.
5. Không bịa đặt phòng không tồn tại. Nếu không chắc mã phòng, ưu tiên dẫn tới tòa nhà hoặc phòng chức năng gần nhất và giải thích rõ.
`.trim();

    const conversationHistory = (parsed.history ?? []).map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));

    const result = await runWithGeminiKeyRotation(request, (model) => {
      collectedActions.length = 0;
      return generateText({
        model,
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
    });

    // Nếu model chỉ gọi tool mà không sinh text, tạo lời phản hồi tiếng Việt rõ ràng từ action
    let replyText = result.text.trim();
    if (!replyText && collectedActions.length > 0) {
      const firstAction = collectedActions[0];
      if (firstAction.type === 'openNavigationFlow') {
        replyText = `Đã kích hoạt dẫn đường tới ${firstAction.payload.roomCode} (${firstAction.payload.buildingCode.toUpperCase()})${
          firstAction.payload.suggestedGate ? ` — gợi ý vào từ ${firstAction.payload.suggestedGate}` : ''
        }.`;
      } else if (firstAction.type === 'openBuilding2DMap') {
        const floorText =
          firstAction.payload.floorLevel === 0
            ? 'Tầng Trệt'
            : `Tầng ${firstAction.payload.floorLevel}`;
        replyText = `Đã mở trực tiếp bản đồ 2D ${firstAction.payload.buildingCode.toUpperCase()} — ${floorText}.`;
      } else {
        replyText = `Đã xoay camera 3D và làm nổi bật ${firstAction.payload.buildingCode.toUpperCase()}.`;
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
