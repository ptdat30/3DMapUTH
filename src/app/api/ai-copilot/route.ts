import { NextResponse } from 'next/server';
import { generateText, stepCountIs, tool } from 'ai';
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
import { matchLocalProcedureFallback } from '@/data/uthProcedures';
import {
  matchLocalUniversityInfoFallback,
  UTH_UNIVERSITY_PROFILE_CONTEXT,
} from '@/data/uthUniversityInfo';
import { buildDynamicProceduresContext, getMergedUthProcedures } from '@/lib/admin/knowledge';
import { recordTelemetryEvent } from '@/lib/admin/storage';
import { getCachedLiveNewsPromptContext } from '@/lib/news/uthLiveNews';
import { buildCanteenMenuPromptContext } from '@/data/canteenMenu';

/**
 * Bộ điều hướng AI cục bộ (Offline Fallback) khi thành viên nhóm chưa cài GEMINI_API_KEY.
 * Tự động nhận diện mã phòng, địa điểm đặc biệt UTH & lệnh mở bản đồ 2D.
 */
function runLocalSpatialFallback(
  message: string,
  currentCampus: CampusCode,
  weatherText?: string
): CopilotResponse {
  const lower = message.toLowerCase();

  // 0. Hỏi thời tiết hoặc tránh mưa/nắng trực tiếp
  if (lower.includes('thời tiết') || lower.includes('mưa') || lower.includes('nắng') || lower.includes('nhiệt độ')) {
    const info = weatherText
      ? `Thời tiết thực tế tại khuôn viên UTH hiện tại là ${weatherText}.`
      : 'Hiện chưa tải được nhiệt độ trực tiếp, bạn nhớ kiểm tra bầu trời bên ngoài nhé.';
    return {
      reply: `${info} Nếu trời nắng gắt hoặc mưa, bạn nên di chuyển bám theo sảnh Tòa A và hành lang nối giữa Tòa B – Tòa C để hạn chế ra sân giữa nhé!`,
      actions: [],
    };
  }

  // 0.4. Thông tin tổng quan về trường UTH (cơ sở, học phí, ngành học, hiệu trưởng, cổng thông tin)
  const univInfoHit = matchLocalUniversityInfoFallback(message);
  if (univInfoHit) {
    return univInfoHit;
  }

  // 0.5. Tư vấn thủ tục hành chính sinh viên UTH gắn liền bản đồ
  const procHit = matchLocalProcedureFallback(message);
  if (procHit) {
    return procHit;
  }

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
      reply: [
        '**Hệ thống Thư viện & Khu tự học Cơ sở 1 (UTH)**',
        '- **Thư viện Tòa B — Phòng B.301A (Tầng 3 Tòa B):** Vào Cổng 1 Tòa B → lên Cầu Thang 1 tới Tầng 3 → cửa Trung tâm Thông tin – Thư viện B.301A nằm ngay bên cạnh.',
        '- **Thư viện Trung tâm — Tầng 4 Tòa D (D.401):** Có thang máy đi thẳng lên Tầng 4.',
        '- **Giờ mở cửa:** Thứ 2 – Thứ 6 (07:30 – 17:00), Thứ 7 (07:30 – 11:30). Tra cứu tài liệu số tại https://lic.ut.edu.vn.',
      ].join('\n'),
      actions: [
        {
          type: 'openNavigationFlow',
          payload: { campus: 'cs1', buildingCode: 'toa_b', roomCode: 'B.301A', suggestedGate: 'Cổng 1' },
        },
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

export const maxDuration = 60;

export async function POST(request: Request) {
  let parsedPayload: ReturnType<typeof CopilotRequestSchema.parse> | null = null;
  try {
    const rawBody: unknown = await request.json();
    const parsed = CopilotRequestSchema.parse(rawBody);
    parsedPayload = parsed;
    const mergedProcedures = await getMergedUthProcedures();

    // Nếu chưa cấu hình GEMINI_API_KEY (thành viên kéo repo về chạy local), dùng bộ điều hướng AI cục bộ
    if (!isGeminiConfigured(request)) {
      void recordTelemetryEvent({
        eventType: 'ai_chat',
        campus: parsed.currentCampus,
        sessionId: 'server-ai',
        device: 'desktop',
        query: parsed.message.slice(0, 140),
        aiStatus: 'fallback',
      });
      return NextResponse.json(
        runLocalSpatialFallback(parsed.message, parsed.currentCampus, parsed.liveContext?.weatherText)
      );
    }

    const collectedActions: CopilotAction[] = [];

    const liveLines: string[] = [];
    if (parsed.liveContext?.timeOfDay) {
      const todLabel =
        parsed.liveContext.timeOfDay === 'night'
          ? 'Ban đêm'
          : parsed.liveContext.timeOfDay === 'sunset'
            ? 'Hoàng hôn / Chiều muộn'
            : 'Ban ngày';
      liveLines.push(`- Khung giờ hiện tại: ${todLabel}`);
    }
    if (parsed.liveContext?.weatherText) {
      liveLines.push(`- Thời tiết thực tế tại UTH: ${parsed.liveContext.weatherText}`);
    }
    if (parsed.liveContext?.crowdSummary) {
      liveLines.push(`- Mật độ người / WiFi theo tòa nhà: ${parsed.liveContext.crowdSummary}`);
    }
    if (parsed.liveContext?.scheduleSummary) {
      liveLines.push(`- Lịch học hôm nay của sinh viên: ${parsed.liveContext.scheduleSummary}`);
    }
    const liveContextBlock =
      liveLines.length > 0 ? `\nNGỮ CẢNH THỜI GIAN THỰC TẠI KHUÔN VIÊN:\n${liveLines.join('\n')}\n` : '';

    // Kế hoạch logic:
    // 1. Nạp ngữ cảnh không gian UTH CS1 & CS3 + Cẩm nang thủ tục sinh viên + ngữ cảnh thời gian thực.
    // 2. Định nghĩa 3 tool Zod-validated cho Gemini chọn gọi khi sinh viên hỏi đường/thủ tục/mở sơ đồ.
    // 3. Gom các tool calls thành mảng actions có kiểu chặt chẽ để client dispatch vào Zustand.
    const systemPrompt = `
Bạn là UTH Spatial AI Co-Pilot — trợ lý hướng dẫn bản đồ và thủ tục sinh viên chuyên biệt của Trường Đại học Giao thông Vận tải TP.HCM (UTH).
Người dùng hiện đang ở cơ sở: ${parsed.currentCampus.toUpperCase()}${
      parsed.currentQrCode ? ` (Vị trí quét QR hiện tại: ${parsed.currentQrCode})` : ''
    }.

${buildCampusKnowledgeContext()}

${UTH_UNIVERSITY_PROFILE_CONTEXT}
${getCachedLiveNewsPromptContext()}
CẨM NANG THỦ TỤC SINH VIÊN & TRI THỨC QUẢN TRỊ UTH:
${buildDynamicProceduresContext(mergedProcedures)}

${buildCanteenMenuPromptContext()}
${liveContextBlock}
PHẠM VI HOẠT ĐỘNG BẮT BUỘC (STRICT GUARDRAIL):
- Bạn CHỈ ĐƯỢC PHÉP trả lời và hỗ trợ các câu hỏi liên quan trực tiếp đến Trường Đại học Giao thông Vận tải TP.HCM (UTH): thông tin tổng quan trường (lịch sử, hiệu trưởng, liên hệ, thành tích AUN-QA, thế mạnh), các cơ sở đào tạo & ký túc xá, nhóm ngành đào tạo, các hệ đào tạo & học phí tham khảo, tin tức & thông báo mới nhất của trường, các cổng thông tin chính thức (ut.edu.vn, portal.ut.edu.vn, payment.ut.edu.vn, daotao.ut.edu.vn, tuyensinh.ut.edu.vn, lic.ut.edu.vn, iec.ut.edu.vn), tìm đường/phòng học/tòa nhà/cổng/tiện ích (căn tin, thư viện, phòng Gym, tư vấn tuyển sinh, WC, bãi xe...), thủ tục hành chính sinh viên (đăng ký học phần, công nợ, học bổng, đóng học phí VNPAY, xác nhận SV, bảng điểm, phúc khảo, bảo lưu, thẻ SV, BHYT...), thời tiết/độ đông trong khuôn viên, mở bản đồ 2D/3D, quét thời khóa biểu và lời chào hỏi xã giao ngắn gọn.
- Khi nêu địa chỉ các cơ sở UTH, GIỮ ĐÚNG địa chỉ hành chính 2 cấp mới trong hồ sơ (VD: P. Thạnh Mỹ Tây, TP.HCM; P. An Khánh, TP.HCM; P. Trung Mỹ Tây, TP.HCM; P. Phước Thắng, TP.HCM; P. Phú Thuận, TP.HCM) — KHÔNG tự ý chèn thêm tên quận/thành phố cũ.
- TUYỆT ĐỐI TỪ CHỐI mọi yêu cầu không liên quan đến UTH (ví dụ: viết code, giải toán/bài tập, viết văn, dịch thuật, trò chuyện ngoài lề...).
- Khi gặp câu hỏi ngoài phạm vi: từ chối khéo léo trong 1–2 câu theo đúng vai hướng dẫn viên UTH và KHÔNG gọi tool nào.

QUY TẮC TRẢ LỜI & GỌI CÔNG CỤ:
1. Trình bày câu trả lời bằng tiếng Việt **rõ ràng, tách ý, dễ đọc trong 3 giây** — TUYỆT ĐỐI không viết dính thành 1 đoạn dài!
   - Dòng đầu tiên: **Tiêu đề ngắn gọn** (dùng **in đậm**).
   - Các thông tin chính tách bằng gạch đầu dòng (- **Địa điểm:** ..., - **Giờ làm việc:** ..., - **Hồ sơ:** ...).
   - Nếu có quy trình nhiều bước (VD: đăng ký học phần, thanh toán học phí VNPAY, làm thủ tục): tách rõ bằng danh sách số 1. 2. 3. mỗi bước một dòng ngắn gọn.
   - Khi nhắc đến trang web trường, luôn ghi rõ link đầy đủ (https://ut.edu.vn, https://portal.ut.edu.vn, https://payment.ut.edu.vn, https://daotao.ut.edu.vn, https://tuyensinh.ut.edu.vn, https://lic.ut.edu.vn, https://iec.ut.edu.vn) để giao diện tự biến thành nút bấm mở trực tiếp.
   - Không dùng bảng Markdown, code block \`\`\` hay LaTeX.
2. Nếu sinh viên hỏi thủ tục hành chính hoặc thao tác trên cổng trực tuyến UTH (VD: đăng ký học phần, tra cứu công nợ, xét học bổng, thanh toán học phí VNPAY, xin giấy xác nhận SV, phúc khảo, bảng điểm, làm lại thẻ SV, thẻ thư viện...):
   → Trình bày rõ từng bước theo CẨM NANG (kèm link chính thức) VÀ gọi tool openNavigationFlow dẫn tới đúng tòa nhà/phòng ban hỗ trợ tương ứng!
   Nếu sinh viên chỉ hỏi thông tin tổng quan trường (hiệu trưởng, lịch sử, danh sách các cơ sở, ngành học, mức học phí tham khảo, cổng thông tin): trả lời ngắn gọn, tách ý đẹp, gắn link liên quan và KHÔNG cần ép gọi tool dẫn đường trừ khi họ hỏi đường tới phòng/tòa cụ thể.
3. Nếu sinh viên hỏi đường đến phòng học/tiện ích (VD: tư vấn tuyển sinh, căn tin, phòng gym, thư viện, C101, B302...):
   → BẮT BUỘC gọi tool openNavigationFlow với đúng campus, buildingCode, roomCode và suggestedGate gần nhất (nhắc thêm nếu trời đang mưa hoặc nắng gắt theo ngữ cảnh thời tiết).
4. Nếu sinh viên yêu cầu xem thẳng bản đồ 2D của 1 tòa/tầng/cánh:
   → BẮT BUỘC gọi tool openBuilding2DMap.
5. Nếu sinh viên chỉ muốn xem vị trí tổng quan 1 tòa nhà trên bản đồ 3D:
   → Gọi tool highlightBuilding.
6. Không bịa đặt phòng không tồn tại.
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
        maxRetries: 0,
        stopWhen: stepCountIs(2),
        providerOptions: {
          google: {
            thinkingConfig: {
              thinkingLevel: 'minimal',
            },
          },
        },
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

    // Nếu model chỉ gọi tool mà không sinh text, ưu tiên giải thích chi tiết từ cẩm nang thủ tục hoặc action
    let replyText = result.text.trim();
    if (!replyText && collectedActions.length > 0) {
      const procFallback = matchLocalProcedureFallback(parsed.message);
      if (procFallback) {
        replyText = procFallback.reply;
      } else {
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
    }

    if (!replyText) {
      replyText = 'Tôi chưa tìm thấy thông tin phù hợp. Bạn có thể nêu rõ mã phòng hoặc tên địa điểm tại UTH nhé!';
    }

    const responseBody: CopilotResponse = {
      reply: replyText,
      actions: collectedActions,
    };

    void recordTelemetryEvent({
      eventType: 'ai_chat',
      campus: parsed.currentCampus,
      sessionId: 'server-ai',
      device: 'desktop',
      query: parsed.message.slice(0, 140),
      aiStatus: 'ok',
    });

    return NextResponse.json(responseBody);
  } catch (error: unknown) {
    // Graceful local fallback if Gemini/network fails so student procedures & room nav still work!
    if (parsedPayload) {
      const localRes = runLocalSpatialFallback(
        parsedPayload.message,
        parsedPayload.currentCampus,
        parsedPayload.liveContext?.weatherText
      );
      if (localRes.actions.length > 0) {
        return NextResponse.json(localRes);
      }
    }
    const { status, body } = resolveAiRouteError(error);
    return NextResponse.json(body, { status });
  }
}
