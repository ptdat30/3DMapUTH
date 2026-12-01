import { z } from 'zod';

// ============================================================================
// Tập trung toàn bộ Zod Schemas & TypeScript Types cho 4 Module AI của 3DMapUTH
// Đảm bảo Zero `any` và validate 100% đầu vào / đầu ra API.
// ============================================================================

// ----------------------------------------------------------------------------
// MODULE 1: AI Spatial Co-Pilot (3D -> Wizard -> 2D)
// ----------------------------------------------------------------------------
export const CampusCodeSchema = z.enum(['cs1', 'cs3']);
export type CampusCode = z.infer<typeof CampusCodeSchema>;

export const BuildingWingSchema = z.enum(['part1', 'part2', 'part3', 'master']);
export type BuildingWing = z.infer<typeof BuildingWingSchema>;

export const CopilotHistoryMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().min(1).max(2000),
});

export const CopilotLiveContextSchema = z.object({
  weatherText: z.string().max(120).optional(),
  timeOfDay: z.enum(['day', 'sunset', 'night']).optional(),
  scheduleSummary: z.string().max(400).optional(),
  crowdSummary: z.string().max(300).optional(),
});

export const CopilotRequestSchema = z.object({
  message: z.string().trim().min(1, 'Vui lòng nhập câu hỏi hoặc yêu cầu dẫn đường.').max(1000),
  currentCampus: CampusCodeSchema.default('cs1'),
  currentQrCode: z.string().nullable().optional(),
  history: z.array(CopilotHistoryMessageSchema).max(10).optional(),
  liveContext: CopilotLiveContextSchema.optional(),
});
export type CopilotRequest = z.infer<typeof CopilotRequestSchema>;

export const HighlightBuildingToolInputSchema = z.object({
  campus: CampusCodeSchema.describe('Cơ sở UTH đích: cs1 (Cơ sở 1 Võ Oanh) hoặc cs3 (Cơ sở 3)'),
  buildingCode: z
    .string()
    .min(1)
    .describe('Mã tòa nhà chuẩn (VD: toa_a, toa_b, toa_c, toa_d, toa_e, toa_f, toa_h, toa_k, toa_j)'),
  reason: z.string().optional().describe('Lý do ngắn gọn cần focus tòa nhà này'),
});

export const OpenNavigationFlowToolInputSchema = z.object({
  campus: CampusCodeSchema.describe('Cơ sở UTH đích: cs1 hoặc cs3'),
  buildingCode: z.string().min(1).describe('Mã tòa nhà chuẩn (VD: toa_b, toa_c, toa_d, toa_e, toa_f, toa_k)'),
  roomCode: z.string().min(1).describe('Mã phòng đích (VD: E.002, F.001, D.501, B.302, C101, K001)'),
  suggestedGate: z.string().optional().describe('Gợi ý cổng vào gần nhất nếu có (VD: Cổng 1, Cổng 2, Cổng 3)'),
});

export const OpenBuilding2DMapToolInputSchema = z.object({
  buildingCode: z.string().min(1).describe('Mã tòa nhà có bản đồ 2D (toa_b, toa_c, toa_d, toa_e, toa_f, toa_k)'),
  floorLevel: z.number().int().min(0).max(6).describe('Số tầng (0 = Tầng Trệt, 1..6 = Tầng 1..6)'),
  highlightRoomCode: z.string().optional().describe('Mã phòng cần highlight trên sơ đồ 2D'),
  wing: BuildingWingSchema.optional().describe('Cánh/Khối riêng cho Tòa B (part1=Nam, part2=Bắc, part3=Đông, master=Tổng thể chữ L)'),
});

export const CopilotActionSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('highlightBuilding'),
    payload: HighlightBuildingToolInputSchema,
  }),
  z.object({
    type: z.literal('openNavigationFlow'),
    payload: OpenNavigationFlowToolInputSchema,
  }),
  z.object({
    type: z.literal('openBuilding2DMap'),
    payload: OpenBuilding2DMapToolInputSchema,
  }),
]);
export type CopilotAction = z.infer<typeof CopilotActionSchema>;

export const CopilotResponseSchema = z.object({
  reply: z.string(),
  actions: z.array(CopilotActionSchema),
});
export type CopilotResponse = z.infer<typeof CopilotResponseSchema>;

// ----------------------------------------------------------------------------
// MODULE 2: Vision AI — Quét Thời khóa biểu UTH thành Lộ trình trong ngày
// ----------------------------------------------------------------------------
export const ScheduleScanRequestSchema = z.object({
  imageDataUrl: z
    .string()
    .min(20, 'Ảnh thời khóa biểu không hợp lệ.')
    .refine(
      (val) => val.startsWith('data:image/'),
      'Định dạng ảnh phải là data URL hợp lệ (PNG, JPG, WEBP).'
    ),
});

export const RawScheduleExtractSchema = z.object({
  items: z
    .array(
      z.object({
        subject: z.string().describe('Tên môn học hoặc học phần tiếng Việt'),
        timeSlot: z.string().describe('Khung giờ hoặc tiết học (VD: Tiết 1-3 (07:00 - 09:30))'),
        rawRoomCode: z.string().describe('Mã phòng gốc đọc được trên ảnh (VD: C101, B.302, D501, K204)'),
      })
    )
    .describe('Danh sách các buổi học/tiết học trích xuất từ ảnh thời khóa biểu UTH'),
  notes: z.string().optional().describe('Ghi chú ngắn nếu ảnh mờ hoặc thiếu thông tin'),
});

export const MatchedScheduleItemSchema = z.object({
  subject: z.string(),
  timeSlot: z.string(),
  rawRoomCode: z.string(),
  matchedCampus: CampusCodeSchema.nullable(),
  matchedBuilding: z.string().nullable(),
  matchedRoomCode: z.string().nullable(),
  matchedRoomName: z.string().nullable().optional(),
  floorLevel: z.number().int().nullable().optional(),
});
export type MatchedScheduleItem = z.infer<typeof MatchedScheduleItemSchema>;

export const ScheduleScanResponseSchema = z.object({
  items: z.array(MatchedScheduleItemSchema),
  notes: z.string().optional(),
});
export type ScheduleScanResponse = z.infer<typeof ScheduleScanResponseSchema>;

// ----------------------------------------------------------------------------
// MODULE 3: AI WiFi NOC Analyst (Digital Twin WiFi)
// ----------------------------------------------------------------------------
export const NocBuildingSummarySchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  healthScore: z.number(),
  status: z.string(),
  latencyMs: z.number(),
  packetLossPercent: z.number(),
  clientCount: z.number(),
  apLoadPercent: z.number(),
  channelUtilizationPercent: z.number(),
  interferencePercent: z.number(),
  primaryIssue: z.string(),
});

export const NocAlertSummarySchema = z.object({
  id: z.string(),
  severity: z.enum(['CRITICAL', 'WARNING', 'INFO']),
  category: z.string(),
  buildingId: z.string(),
  floorNumber: z.number().optional(),
  apId: z.string().optional(),
  title: z.string(),
  metricTrigger: z.string(),
});

export const NocSnapshotSchema = z.object({
  scenario: z.string(),
  currentHour: z.number(),
  campusHealthScore: z.number(),
  totalClients: z.number(),
  onlineAps: z.number(),
  totalAps: z.number(),
  selectedBuildingId: z.string().nullable().optional(),
  buildings: z.array(NocBuildingSummarySchema),
  activeAlerts: z.array(NocAlertSummarySchema),
});
export type NocSnapshot = z.infer<typeof NocSnapshotSchema>;

export const NocAnalystRequestSchema = z.object({
  snapshot: NocSnapshotSchema,
  question: z.string().trim().max(500).optional(),
});
export type NocAnalystRequest = z.infer<typeof NocAnalystRequestSchema>;

export const NocAnalystResponseSchema = z.object({
  summary: z.string().describe('Tóm tắt tình trạng WiFi hiện tại bằng tiếng Việt ngắn gọn, trực diện'),
  rootCause: z.string().describe('Phân tích nguyên nhân gốc rễ (nhiễu kênh, quá tải client, mất nguồn PoE...)'),
  recommendations: z
    .array(z.string())
    .min(1)
    .max(5)
    .describe('Danh sách 2-4 hành động khắc phục cụ thể cho kỹ sư NOC'),
  focusBuildingCode: z
    .string()
    .nullable()
    .describe('Mã tòa nhà cần bay camera 3D tới kiểm tra (VD: toa_a, toa_b, toa_c, toa_d, toa_e, toa_f hoặc null)'),
  focusBuildingId: z
    .string()
    .nullable()
    .describe('ID tòa nhà trong Digital Twin (VD: bldg-A, bldg-B, bldg-C, bldg-D, bldg-E, bldg-F hoặc null)'),
  severity: z.enum(['CRITICAL', 'WARNING', 'NORMAL']),
});
export type NocAnalystResponse = z.infer<typeof NocAnalystResponseSchema>;

// ----------------------------------------------------------------------------
// MODULE 4: AI Blueprint-to-2DMap Studio (Số hóa bản vẽ mặt bằng 2D)
// ----------------------------------------------------------------------------
export const BlueprintCategorySchema = z.enum([
  'classroom',
  'stairs',
  'elevator',
  'restroom',
  'office',
  'facility',
  'entrance',
]);
export type BlueprintCategory = z.infer<typeof BlueprintCategorySchema>;

export const BlueprintDigitizeRequestSchema = z.object({
  imageDataUrl: z
    .string()
    .min(20, 'Ảnh bản vẽ không hợp lệ.')
    .refine(
      (val) => val.startsWith('data:image/'),
      'Định dạng ảnh phải là data URL hợp lệ (PNG, JPG, WEBP).'
    ),
  buildingCode: z.string().trim().min(1).max(30),
  floorLevel: z.number().int().min(0).max(10),
  floorLabel: z.string().trim().min(1).max(40).optional(),
});
export type BlueprintDigitizeRequest = z.infer<typeof BlueprintDigitizeRequestSchema>;

export const DigitizedRoomSchema = z.object({
  id: z.string().describe('ID duy nhất dạng snake_case (VD: a_101, a_1_ct1, a_1_wc1)'),
  code: z.string().describe('Mã phòng hoặc ký hiệu ngắn (VD: A.101, CT1, TM, WC, Cổng 1)'),
  name: z.string().describe('Tên tiếng Việt đầy đủ (VD: Phòng học A.101, Cầu thang bộ 1)'),
  category: BlueprintCategorySchema,
  x: z.number().min(0).max(1120).describe('Tọa độ X trong viewBox 0..1120'),
  y: z.number().min(0).max(620).describe('Tọa độ Y trong viewBox 0..620'),
  width: z.number().min(20).max(1080).describe('Chiều rộng hình chữ nhật trong viewBox 0..1120'),
  height: z.number().min(20).max(580).describe('Chiều cao hình chữ nhật trong viewBox 0..620'),
  nearestAccess: z.string().optional().describe('Cổng hoặc cầu thang gần nhất'),
});
export type DigitizedRoom = z.infer<typeof DigitizedRoomSchema>;

export const DigitizedEntranceSchema = z.object({
  id: z.string(),
  label: z.string().describe('Nhãn cổng (VD: CỔNG VÀO 1)'),
  x: z.number().min(0).max(1120),
  y: z.number().min(0).max(620),
  direction: z.enum(['top', 'bottom', 'left', 'right']),
});
export type DigitizedEntrance = z.infer<typeof DigitizedEntranceSchema>;

export const DigitizedFloorPlanSchema = z.object({
  buildingCode: z.string(),
  floorLevel: z.number().int().min(0).max(10),
  floorLabel: z.string(),
  viewBoxWidth: z.number().int().default(1120),
  viewBoxHeight: z.number().int().default(620),
  rooms: z.array(DigitizedRoomSchema),
  entrances: z.array(DigitizedEntranceSchema),
  summary: z.string().describe('Tóm tắt ngắn gọn tiếng Việt về số phòng, cầu thang, WC đã nhận diện'),
});
export type DigitizedFloorPlan = z.infer<typeof DigitizedFloorPlanSchema>;

// ----------------------------------------------------------------------------
// MODULE 5: AI Vision "Tôi đang ở đâu?" (Định vị khuôn viên bằng ảnh chụp)
// ----------------------------------------------------------------------------
export const WhereAmIRequestSchema = z.object({
  imageDataUrl: z
    .string()
    .min(20, 'Ảnh chụp vị trí không hợp lệ.')
    .refine(
      (val) => val.startsWith('data:image/'),
      'Định dạng ảnh phải là data URL hợp lệ (PNG, JPG, WEBP).'
    ),
  hintText: z.string().max(200).optional(),
});
export type WhereAmIRequest = z.infer<typeof WhereAmIRequestSchema>;

export const WhereAmIResponseSchema = z.object({
  detectedCampus: CampusCodeSchema.default('cs1'),
  buildingCode: z
    .string()
    .nullable()
    .describe('Mã tòa nhà xác định được (toa_a, toa_b, toa_c, toa_d, toa_e, toa_f, toa_k hoặc null)'),
  buildingName: z.string().describe('Tên tòa nhà hoặc khu vực phát hiện được'),
  floorLevel: z.number().int().min(0).max(6).nullable().describe('Tầng ước lượng (0 = Tầng Trệt)'),
  nearbyRoomCode: z.string().nullable().describe('Mã phòng gần nhất nhìn thấy trong ảnh nếu có (VD: B302, C101)'),
  confidence: z.enum(['HIGH', 'MEDIUM', 'LOW']),
  explanation: z.string().describe('Giải thích ngắn gọn dấu hiệu nhận diện được trong ảnh (tiếng Việt)'),
  nextTip: z.string().describe('Gợi ý bước tiếp theo cho sinh viên (VD: rẽ trái vào cầu thang, hoặc mở bản đồ 2D)'),
});
export type WhereAmIResponse = z.infer<typeof WhereAmIResponseSchema>;

// ----------------------------------------------------------------------------
// MODULE 6: AI Notice-to-Map (Đọc tin nhắn Zalo / Email đổi phòng / Lịch thi)
// ----------------------------------------------------------------------------
export const NoticeParseRequestSchema = z.object({
  noticeText: z
    .string()
    .trim()
    .min(5, 'Vui lòng dán nội dung tin nhắn hoặc thông báo đổi phòng.')
    .max(2500),
});
export type NoticeParseRequest = z.infer<typeof NoticeParseRequestSchema>;

export const RawNoticeExtractSchema = z.object({
  summary: z.string().describe('Tóm tắt ngắn gọn nội dung thông báo trong 1 câu tiếng Việt'),
  alertTag: z
    .enum(['ROOM_CHANGE', 'EXAM', 'SCHEDULE', 'EVENT'])
    .describe('Loại thông báo: đổi phòng, lịch thi, lịch học, hay sự kiện'),
  items: z.array(
    z.object({
      subject: z.string().describe('Tên môn học / sự kiện tiếng Việt'),
      timeSlot: z.string().describe('Khung giờ hoặc buổi (VD: "Hôm nay • 13:30 - 16:00")'),
      rawRoomCode: z.string().describe('Mã phòng đích mới nhất cần đi tới (VD: C204, B302, D501)'),
    })
  ),
  reminder: z.string().optional().describe('Lời nhắc quan trọng (VD: mang thẻ SV, đi sớm 10 phút)'),
});

export const NoticeParseResponseSchema = z.object({
  summary: z.string(),
  alertTag: z.enum(['ROOM_CHANGE', 'EXAM', 'SCHEDULE', 'EVENT']),
  items: z.array(MatchedScheduleItemSchema),
  reminder: z.string().optional(),
});
export type NoticeParseResponse = z.infer<typeof NoticeParseResponseSchema>;
