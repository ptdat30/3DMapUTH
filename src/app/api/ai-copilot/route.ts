import { after, NextResponse } from 'next/server';
import { generateText, stepCountIs, tool } from 'ai';
import { resolveAiRouteError } from '@/lib/ai/gemini';
import { isAnyTextAiConfigured, runWithTextAiFallback } from '@/lib/ai/textProvider';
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
import { buildCanteenMenuPromptContext, matchLocalCanteenReply } from '@/data/canteenMenu';

interface LocalSpatialResult {
  response: CopilotResponse;
  matched: boolean;
}

const UNIVERSITY_TOPIC_RE =
  /(?:trường|uth|cơ sở|học phí|ngành|hiệu trưởng|tuyển sinh|lịch sử|ký túc xá|ktx|địa chỉ|cổng thông tin|portal|website|link|web|aun|chất lượng|tiếng anh|liên hệ|hotline|bao nhiêu cơ sở|mấy cơ sở|giới thiệu|tổng quan|3dmaputh|phong đạt|đạt|ptdat|tác giả|chủ nhân|ai tạo|ai làm|ai phát triển|nhóm phát triển|đội ngũ|thành viên|trưởng nhóm|dự án này|ứng dụng này|web này|tôi là ai)/i;

const PROCEDURE_TOPIC_RE =
  /(?:thủ tục|đăng ký|học phần|tín chỉ|công nợ|học bổng|vnpay|đóng học phí|thanh toán|xác nhận|bảng điểm|phúc khảo|bảo lưu|thẻ sv|thẻ sinh viên|bhyt|thư viện|làm thẻ|đào tạo|ctct|qlsv|tài chính|kế toán|khảo thí|chứng chỉ|tốt nghiệp|khoa|viện|giấy|hồ sơ|mấy giờ|làm việc|mở cửa|portal|payment)/i;

const CANTEEN_TOPIC_RE =
  /(?:căn tin|canteen|nhà ăn|menu|thực đơn|món|giá|cơm|bánh mì|phở|bún|hủ tíu|nui|mì|trà sữa|trà tắc|cà phê|cafe|bạc xỉu|nước ép|rau má|nước ngọt|nước suối|ăn sáng|ăn trưa|đói|uống|mang về)/i;

const NEWS_TOPIC_RE =
  /(?:tin tức|tin mới|thông báo|sự kiện|mới nhất|gần đây|hôm nay|tuần này|tháng này|lịch khám|khám sức khỏe|lịch thi|lịch nghỉ|báo chí|có gì mới|hoạt động)/i;

function buildWeatherHint(weatherText?: string): string {
  if (!weatherText) return '';
  const lower = weatherText.toLowerCase();
  if (lower.includes('mưa')) {
    return `\n- **Lưu ý thời tiết (${weatherText}):** Trời đang mưa, bạn nên đi men theo hành lang sảnh Tòa A hoặc lối nối Tòa B – Tòa C để tránh ướt nhé!`;
  }
  if (lower.includes('nắng') || lower.includes('nóng')) {
    return `\n- **Lưu ý thời tiết (${weatherText}):** Trời khá nắng, bạn nên ưu tiên đi dọc hành lang có mái che giữa các tòa nhé!`;
  }
  return '';
}

/**
 * Fast-Path 0-Token: xử lý tức thì (<10ms, tốn 0 token Gemini) các lệnh định vị/mở 2D rõ ràng
 * khi bắt đầu hội thoại mới (VD: "B302", "tìm phòng C101", "mở 2D tòa B tầng 2", "tòa E ở đâu").
 */
function tryZeroTokenFastPath(
  message: string,
  currentCampus: CampusCode,
  weatherText?: string
): CopilotResponse | null {
  const trimmed = message.trim();
  const lower = trimmed.toLowerCase();

  // 0. Lời chào & cảm ơn ngắn gọn (0 token, phản hồi tức thì)
  if (/^(?:hi|hello|hey|alo|chào|xin chào|chào bạn|chào bot|chào ai|good morning|good afternoon|good evening)[!.\s]*$/i.test(trimmed)) {
    return {
      reply: [
        '**Chào bạn! Mình là UTH Spatial AI Co-Pilot**',
        '- **Tìm đường 3D/2D:** Nhập mã phòng (VD: `B302`, `C101`, `D501`, `B.301A`) hoặc địa điểm (Căn tin, Thư viện, Phòng Gym, Tư vấn Tuyển sinh).',
        '- **Thủ tục sinh viên:** Hỏi đăng ký học phần, đóng học phí VNPAY, xin giấy xác nhận SV, bảng điểm, thẻ SV...',
        '- **Mở sơ đồ 2D nhanh:** VD *"Mở bản đồ 2D tòa B tầng 3"* hoặc hỏi giá món Căn tin UTH nhé!',
      ].join('\n'),
      actions: [],
    };
  }

  if (/^(?:cảm ơn|cám ơn|thank|thanks|thank you|tks|ty|ok cảm ơn|oke cảm ơn)[!.\s]*$/i.test(trimmed)) {
    return {
      reply: 'Không có gì nè! Chúc bạn có một buổi học thật suôn sẻ tại UTH. Cần tìm phòng, xem thực đơn căn tin hay hỏi thủ tục cứ nhắn mình nhé!',
      actions: [],
    };
  }

  // 1. Tra cứu trực tiếp mã phòng (VD: "B302", "tìm phòng C101", "chỉ đường đến B.301A")
  const pureRoomRe =
    /^(?:(?:tìm|tìm giúp|cho mình|cho em|chỉ đường|đường đi|đường tới|đến|tới|ở đâu|phòng|phong|mở|dẫn đường(?:\s+(?:đến|tới|đi))?)\s*)*([A-FHIJKL])\.?(\d{3}[A-Z]?)(?:\s*(?:ở đâu|tầng mấy|tòa nào|nhé|nha|ạ|với|giúp mình|\?|!|\.))*\s*$/i;
  const pureRoomMatch = pureRoomRe.exec(trimmed);
  if (pureRoomMatch) {
    const rawCode = `${pureRoomMatch[1].toUpperCase()}${pureRoomMatch[2].toUpperCase()}`;
    const matched = matchRoomFromCatalog(rawCode, currentCampus);
    if (matched && matched.buildingCode) {
      const buildingLabel = matched.buildingName ?? matched.buildingCode.toUpperCase();
      return {
        reply: [
          `**Dẫn đường tới phòng ${matched.code}**`,
          `- **Tên phòng:** ${matched.name}`,
          `- **Vị trí:** ${buildingLabel} (Cơ sở ${(matched.campus ?? currentCampus).toUpperCase()})`,
          '- **Trạng thái:** Mình đã xoay bản đồ 3D và bật luồng dẫn đường chi tiết cho bạn!',
        ].join('\n') + buildWeatherHint(weatherText),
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

  // 2. Lệnh mở thẳng sơ đồ 2D ngắn gọn (VD: "Mở bản đồ 2D tòa B tầng 3", "xem sơ đồ 2D tòa K")
  if (trimmed.length <= 60 && !PROCEDURE_TOPIC_RE.test(lower) && !CANTEEN_TOPIC_RE.test(lower)) {
    const open2dMatch = /(?:mở|xem|sơ đồ|bản đồ)\s*(?:mặt bằng\s*)?(?:2d\s*)?(?:tòa|toa)\s*([bcdefk])\b/i.exec(
      trimmed
    );
    if (open2dMatch && (lower.includes('2d') || lower.includes('sơ đồ') || lower.includes('mặt bằng'))) {
      const letter = open2dMatch[1].toLowerCase();
      const floorMatch = /tầng\s*(\d)/i.exec(trimmed);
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
        reply: [
          `**Mở sơ đồ 2D Tòa ${letter.toUpperCase()}**`,
          `- **Khu vực:** ${floorLevel === 0 ? 'Tầng Trệt' : `Tầng ${floorLevel}`}${
            wing ? ` (${wing === 'part1' ? 'Cánh Nam' : wing === 'part2' ? 'Cánh Bắc' : 'Cánh Đông'})` : ''
          }`,
          '- Bạn có thể chạm vào từng phòng trên sơ đồ để xem chi tiết hoặc tìm lối đi từ cầu thang/thang máy.',
        ].join('\n'),
        actions: [
          {
            type: 'openBuilding2DMap',
            payload: { buildingCode, floorLevel, wing },
          },
        ],
      };
    }
  }

  // 3. Hỏi vị trí 1 tòa nhà ngắn gọn (VD: "Tòa E ở đâu?", "vị trí tòa K")
  if (
    trimmed.length <= 45 &&
    !PROCEDURE_TOPIC_RE.test(lower) &&
    !CANTEEN_TOPIC_RE.test(lower) &&
    !/\b[A-FHIJKL]\.?\d{3}/i.test(trimmed)
  ) {
    const pureBldRe =
      /^(?:(?:tìm|xem|vị trí|cho mình xem|chỉ|đến|tới|focus|làm nổi bật)\s*)*(?:tòa|toa|nhà)\s*(?:nhà\s*)?([abcdefhijkl])\s*(?:ở đâu|nằm ở đâu|nhé|nha|ạ|\?|!|\.)*$/i;
    const pureBldMatch = pureBldRe.exec(trimmed);
    if (pureBldMatch) {
      const letter = pureBldMatch[1].toLowerCase();
      const isCs3 = ['h', 'i', 'j', 'k', 'l'].includes(letter);
      const buildingCode = letter === 'i' ? 'toa_i_lon' : `toa_${letter}`;
      return {
        reply: [
          `**Vị trí Tòa ${letter.toUpperCase()} (Cơ sở ${isCs3 ? '3' : '1'})**`,
          `- Mình đã xoay camera 3D và làm nổi bật **Tòa ${letter.toUpperCase()}** trên sa bàn cho bạn rồi nhé!`,
          '- Bạn có thể bấm trực tiếp vào tòa nhà hoặc nhập mã phòng cụ thể để xem sơ đồ 2D.',
        ].join('\n'),
        actions: [
          {
            type: 'highlightBuilding',
            payload: { campus: isCs3 ? 'cs3' : 'cs1', buildingCode },
          },
        ],
      };
    }
  }

  return null;
}

/**
 * Bộ điều hướng AI cục bộ (Offline / Rate-Limit Fallback) khi chưa cài GEMINI_API_KEY
 * hoặc khi toàn bộ API Key & Model Cascade đều chạm giới hạn.
 * Trả về `matched: true` nếu khớp tri thức UTH nội bộ để trả lời mượt mà không lỗi 429.
 */
function runLocalSpatialFallback(
  message: string,
  currentCampus: CampusCode,
  weatherText?: string
): LocalSpatialResult {
  const lower = message.toLowerCase();

  // 0. Hỏi thời tiết hoặc tránh mưa/nắng trực tiếp
  if (lower.includes('thời tiết') || lower.includes('mưa') || lower.includes('nắng') || lower.includes('nhiệt độ')) {
    const info = weatherText
      ? `Thời tiết thực tế tại khuôn viên UTH hiện tại là **${weatherText}**.`
      : 'Hiện chưa tải được nhiệt độ trực tiếp, bạn nhớ kiểm tra bầu trời bên ngoài nhé.';
    return {
      matched: true,
      response: {
        reply: [
          '**Thời tiết khuôn viên UTH**',
          `- ${info}`,
          '- **Gợi ý di chuyển:** Nếu trời nắng gắt hoặc mưa, bạn nên đi bám theo sảnh Tòa A và hành lang nối giữa Tòa B – Tòa C để hạn chế ra sân giữa nhé!',
        ].join('\n'),
        actions: [],
      },
    };
  }

  // 0.3. Thực đơn & giá món Căn tin UTH CS1
  const canteenReply = matchLocalCanteenReply(message);
  if (canteenReply) {
    return {
      matched: true,
      response: {
        reply: canteenReply,
        actions: [
          {
            type: 'openNavigationFlow',
            payload: { campus: 'cs1', buildingCode: 'toa_f', roomCode: 'F.001', suggestedGate: 'Cổng 2' },
          },
        ],
      },
    };
  }

  // 0.4. Thông tin tổng quan về trường UTH (cơ sở, học phí, ngành học, hiệu trưởng, cổng thông tin)
  const univInfoHit = matchLocalUniversityInfoFallback(message);
  if (univInfoHit) {
    return { matched: true, response: univInfoHit };
  }

  // 0.5. Tư vấn thủ tục hành chính sinh viên UTH gắn liền bản đồ
  const procHit = matchLocalProcedureFallback(message);
  if (procHit) {
    return { matched: true, response: procHit };
  }

  // 1. Địa điểm tiện ích đặc biệt CS1
  if (lower.includes('tư vấn') || lower.includes('tuyển sinh')) {
    return {
      matched: true,
      response: {
        reply: [
          '**Trung tâm Tư vấn Tuyển sinh UTH**',
          '- **Địa điểm:** Phòng **E.002** (Tầng Trệt Tòa E) và **A001A** (Tòa A) — Cơ sở 1.',
          '- **Đường đi:** Mình đã kích hoạt dẫn đường tới **E.002** (gợi ý vào từ **Cổng 1 Tòa E**).',
          '- **Cổng thông tin:** https://tuyensinh.ut.edu.vn',
        ].join('\n'),
        actions: [
          {
            type: 'openNavigationFlow',
            payload: { campus: 'cs1', buildingCode: 'toa_e', roomCode: 'E.002', suggestedGate: 'Cổng 1' },
          },
        ],
      },
    };
  }

  if (lower.includes('gym') || lower.includes('thể hình')) {
    return {
      matched: true,
      response: {
        reply: [
          '**Phòng Gym sinh viên UTH**',
          '- **Địa điểm:** Phòng **E.001** (Tầng Trệt Tòa E, Cơ sở 1).',
          '- **Đường đi:** Mình đã kích hoạt dẫn đường tới Tòa E (vào từ **Cổng 1**) cho bạn rồi nhé!',
        ].join('\n'),
        actions: [
          {
            type: 'openNavigationFlow',
            payload: { campus: 'cs1', buildingCode: 'toa_e', roomCode: 'E.001', suggestedGate: 'Cổng 1' },
          },
        ],
      },
    };
  }

  if (lower.includes('thư viện') || lower.includes('tự học')) {
    return {
      matched: true,
      response: {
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
      },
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
      matched: true,
      response: {
        reply: `Mình đã mở thẳng bản đồ 2D **Tòa ${letter.toUpperCase()} (${
          floorLevel === 0 ? 'Tầng Trệt' : `Tầng ${floorLevel}`
        })** cho bạn rồi nè!`,
        actions: [
          {
            type: 'openBuilding2DMap',
            payload: { buildingCode, floorLevel, wing },
          },
        ],
      },
    };
  }

  // 3. Khớp mã phòng bất kỳ (VD: B302, C101, D.501, E102, F201, K001)
  const roomTokenMatch = /\b([A-FHIJKL])\.?(\d{3}[A-Z]?)\b/i.exec(message);
  if (roomTokenMatch) {
    const rawCode = `${roomTokenMatch[1].toUpperCase()}${roomTokenMatch[2].toUpperCase()}`;
    const matched = matchRoomFromCatalog(rawCode, currentCampus);
    if (matched && matched.buildingCode) {
      return {
        matched: true,
        response: {
          reply: [
            `**Đã tìm thấy phòng ${matched.code}**`,
            `- **Tên phòng:** ${matched.name}`,
            `- **Vị trí:** ${matched.buildingName ?? matched.buildingCode.toUpperCase()}`,
            '- Mình đã xoay bản đồ 3D và bật dẫn đường cho bạn rồi nhé!',
          ].join('\n'),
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
        },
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
      matched: true,
      response: {
        reply: `Mình đã xoay camera 3D và làm nổi bật **Tòa ${letter.toUpperCase()}** trên bản đồ cho bạn rồi nè!`,
        actions: [
          {
            type: 'highlightBuilding',
            payload: { campus: isCs3 ? 'cs3' : 'cs1', buildingCode },
          },
        ],
      },
    };
  }

  // 5. Ngoài phạm vi tra cứu cục bộ
  return {
    matched: false,
    response: {
      reply:
        'Mình là hướng dẫn viên bản đồ UTH (chế độ cục bộ) nên hiện hỗ trợ tìm phòng (VD: B302, C101, D501), căn tin & thực đơn, phòng Gym, thư viện, thủ tục sinh viên, thông tin UTH hoặc mở bản đồ 2D các tòa B, C, D, E, F, K nhé!',
      actions: [],
    },
  };
}

// ============================================================================
// API Route: POST /api/ai-copilot
// Trợ lý Không gian AI (Spatial Co-Pilot) sử dụng Gemini 2.5 Flash (+ Lite Cascade)
// Tối ưu token: Zero-Token Fast-Path + Selective Context Injection (~65% ít token hơn)
// ============================================================================

export const maxDuration = 60;

/**
 * Ghi nhận telemetry `ai_chat` qua Next.js `after()` (Vercel waitUntil) để đảm bảo
 * hoàn tất ghi vào Neon PostgreSQL sau khi đã trả response về client (0ms độ trễ thêm,
 * không bị Vercel Serverless ngắt giữa chừng như `void promise`).
 */
function scheduleAiChatTelemetry(
  request: Request,
  campus: CampusCode,
  query: string,
  aiStatus: 'ok' | 'fallback' | 'error'
): void {
  const ua = request.headers.get('user-agent') ?? '';
  const device: 'mobile' | 'desktop' = /android|iphone|ipad|ipod|mobile/i.test(ua)
    ? 'mobile'
    : 'desktop';

  after(async () => {
    try {
      await recordTelemetryEvent({
        eventType: 'ai_chat',
        campus,
        sessionId: 'server-ai',
        device,
        query: query.slice(0, 140),
        aiStatus,
      });
    } catch (err: unknown) {
      console.warn('[Telemetry] Không thể ghi nhận sự kiện ai_chat:', err);
    }
  });
}

export async function POST(request: Request) {
  let parsedPayload: ReturnType<typeof CopilotRequestSchema.parse> | null = null;
  try {
    const rawBody: unknown = await request.json();
    const parsed = CopilotRequestSchema.parse(rawBody);
    parsedPayload = parsed;

    const historyItems = parsed.history ?? [];

    // 1. Fast-Path 0-Token cho các lệnh định vị/mở bản đồ 2D ngắn gọn, rõ ràng (lượt đầu)
    if (historyItems.length === 0) {
      const fastPathResponse = tryZeroTokenFastPath(
        parsed.message,
        parsed.currentCampus,
        parsed.liveContext?.weatherText
      );
      if (fastPathResponse) {
        scheduleAiChatTelemetry(request, parsed.currentCampus, parsed.message, 'ok');
        return NextResponse.json(fastPathResponse);
      }
    }

    // 2. Nếu chưa cấu hình GROQ_API_KEYS và GEMINI_API_KEY (chạy local), dùng bộ điều hướng AI cục bộ
    if (!isAnyTextAiConfigured(request)) {
      scheduleAiChatTelemetry(request, parsed.currentCampus, parsed.message, 'fallback');
      const localRes = runLocalSpatialFallback(
        parsed.message,
        parsed.currentCampus,
        parsed.liveContext?.weatherText
      );
      return NextResponse.json(localRes.response);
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

    // 3. Selective Context Injection: chỉ nạp đúng khối tri thức khớp chủ đề câu hỏi (+ lượt user gần nhất)
    //    Giảm ~65–75% input token mỗi lượt gọi Gemini mà vẫn giữ 100% độ chính xác tri thức UTH.
    const recentUserText = historyItems
      .filter((m) => m.role === 'user')
      .slice(-1)
      .map((m) => m.content)
      .join(' ');
    const topicText = `${recentUserText} ${parsed.message}`.trim();

    const needsUniversityProfile = UNIVERSITY_TOPIC_RE.test(topicText);
    const needsProcedures = PROCEDURE_TOPIC_RE.test(topicText);
    const needsCanteen = CANTEEN_TOPIC_RE.test(topicText);
    const needsLiveNews = NEWS_TOPIC_RE.test(topicText);

    const selectiveBlocks: string[] = [];
    if (needsUniversityProfile) {
      selectiveBlocks.push(UTH_UNIVERSITY_PROFILE_CONTEXT);
    }
    if (needsLiveNews) {
      const newsCtx = getCachedLiveNewsPromptContext();
      if (newsCtx.trim()) selectiveBlocks.push(newsCtx);
    }
    if (needsProcedures) {
      const mergedProcedures = await getMergedUthProcedures();
      selectiveBlocks.push(
        `CẨM NANG THỦ TỤC SINH VIÊN & TRI THỨC QUẢN TRỊ UTH:\n${buildDynamicProceduresContext(mergedProcedures)}`
      );
    }
    if (needsCanteen) {
      selectiveBlocks.push(buildCanteenMenuPromptContext());
    }

    const selectiveContextStr =
      selectiveBlocks.length > 0 ? `\n${selectiveBlocks.join('\n\n')}\n` : '';

    // Kế hoạch logic:
    // 1. Nạp ngữ cảnh không gian UTH CS1 & CS3 + chỉ các khối tri thức khớp chủ đề + ngữ cảnh thời gian thực.
    // 2. Gọi Gemini với Model Cascade (2.5-flash -> 2.5-flash-lite), tắt thinking token, giới hạn lịch sử 4 lượt & maxOutputTokens 450.
    // 3. Gom các tool calls thành mảng actions có kiểu chặt chẽ để client dispatch vào Zustand.
    const systemPrompt = `
Bạn là UTH Spatial AI Co-Pilot — trợ lý hướng dẫn bản đồ và thủ tục sinh viên chuyên biệt của Trường Đại học Giao thông Vận tải TP.HCM (UTH).
Người dùng hiện đang ở cơ sở: ${parsed.currentCampus.toUpperCase()}${
      parsed.currentQrCode ? ` (Vị trí quét QR hiện tại: ${parsed.currentQrCode})` : ''
    }.

${buildCampusKnowledgeContext()}
${selectiveContextStr}${liveContextBlock}
PHẠM VI HOẠT ĐỘNG BẮT BUỘC (STRICT GUARDRAIL):
- Chỉ trả lời các nội dung liên quan trực tiếp đến Trường Đại học Giao thông Vận tải TP.HCM (UTH) và dự án 3DMapUTH (tác giả Phong Đạt & nhóm phát triển 7 thành viên): thông tin trường, cơ sở & KTX, ngành học, học phí, tin tức/thông báo, các cổng chính thức (ut.edu.vn, portal.ut.edu.vn, payment.ut.edu.vn, daotao.ut.edu.vn, tuyensinh.ut.edu.vn, lic.ut.edu.vn, iec.ut.edu.vn), tìm phòng/tòa nhà/cổng/tiện ích (căn tin, thư viện B.301A & D.401, phòng Gym, tư vấn tuyển sinh, WC, bãi xe...), thủ tục hành chính sinh viên, thời tiết/độ đông, mở bản đồ 2D/3D và lời chào ngắn gọn.
- Khi nêu địa chỉ các cơ sở UTH, GIỮ ĐÚNG địa chỉ hành chính 2 cấp mới (VD: P. Thạnh Mỹ Tây, TP.HCM; P. An Khánh, TP.HCM; P. Trung Mỹ Tây, TP.HCM; P. Phước Thắng, TP.HCM; P. Phú Thuận, TP.HCM) — KHÔNG tự ý chèn thêm tên quận/thành phố cũ.
- TỪ CHỐI mọi yêu cầu ngoài phạm vi UTH (viết code, giải bài tập, viết văn, dịch thuật, trò chuyện ngoài lề...) trong 1–2 câu và KHÔNG gọi tool nào.

QUY TẮC TRẢ LỜI & GỌI CÔNG CỤ:
1. Trả lời tiếng Việt ngắn gọn, tách ý rõ ràng để đọc trong 3 giây (không viết thành 1 đoạn dài dính liền):
   - Dòng đầu: **Tiêu đề ngắn gọn** (in đậm).
   - Các ý chính dùng gạch đầu dòng (- **Địa điểm:** ..., - **Giờ làm việc:** ...); quy trình nhiều bước dùng danh sách số 1. 2. 3.
   - Ghi rõ link đầy đủ https://... khi nhắc trang web UTH. Không dùng bảng Markdown, code block \`\`\` hay LaTeX.
2. Khi hỏi thủ tục sinh viên / thao tác cổng trực tuyến: trình bày các bước theo CẨM NANG (kèm link) VÀ gọi tool openNavigationFlow dẫn tới tòa nhà/phòng ban hỗ trợ.
3. Khi hỏi đường đến phòng học/tiện ích (căn tin, thư viện, phòng Gym, B302, C101...): BẮT BUỘC gọi tool openNavigationFlow với đúng campus, buildingCode, roomCode, suggestedGate.
4. Khi yêu cầu xem bản đồ 2D của tòa/tầng/cánh: BẮT BUỘC gọi tool openBuilding2DMap.
5. Khi chỉ xem vị trí tổng quan 1 tòa nhà trên sa bàn 3D: gọi tool highlightBuilding.
6. Không bịa đặt phòng không tồn tại.
`.trim();

    // Giữ tối đa 4 tin nhắn gần nhất (2 lượt hỏi-đáp) để hạn chế phình token lịch sử
    const conversationHistory = historyItems.slice(-4).map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));

    const { result } = await runWithTextAiFallback(
      request,
      ({ model, providerOptions, recommendedMaxOutputTokens }) => {
        collectedActions.length = 0;
        return generateText({
          model,
          system: systemPrompt,
          maxRetries: 0,
          maxOutputTokens: recommendedMaxOutputTokens,
          stopWhen: stepCountIs(2),
          ...(providerOptions ? { providerOptions } : {}),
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
      }
    );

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

    scheduleAiChatTelemetry(request, parsed.currentCampus, parsed.message, 'ok');

    return NextResponse.json(responseBody);
  } catch (error: unknown) {
    // Graceful local fallback: nếu toàn bộ Groq & Gemini Key/Model chạm 429 hoặc lỗi mạng,
    // vẫn trả lời đầy đủ cho mọi câu hỏi khớp tri thức UTH (phòng học, thủ tục, học phí, cơ sở, căn tin, thư viện, 2D...).
    if (parsedPayload) {
      const localRes = runLocalSpatialFallback(
        parsedPayload.message,
        parsedPayload.currentCampus,
        parsedPayload.liveContext?.weatherText
      );
      if (localRes.matched) {
        scheduleAiChatTelemetry(request, parsedPayload.currentCampus, parsedPayload.message, 'fallback');
        return NextResponse.json(localRes.response);
      }
      scheduleAiChatTelemetry(request, parsedPayload.currentCampus, parsedPayload.message, 'error');
    }
    const { status, body } = resolveAiRouteError(error);
    return NextResponse.json(body, { status });
  }
}
