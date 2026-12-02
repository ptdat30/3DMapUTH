import cs1RoomsJson from '@/data/cs1RoomsData.json';
import cs3RoomsJson from '@/data/realRoomsData.json';
import { CS1_BUILDING_ENTRANCES, CS1_QR_STATIONS } from '@/data/cs1OutdoorRouting';
import { RoomData } from '@/types/navigation';
import { CampusCode } from '@/lib/ai/schemas';

// ============================================================================
// Bộ đối chiếu mã phòng & xây dựng ngữ cảnh không gian UTH cho AI Co-Pilot / Vision
// Hoạt động 100% cục bộ không phụ thuộc PostgreSQL.
// ============================================================================

interface RawJsonRoom {
  id: string;
  code: string;
  name: string;
  searchKeywords: string;
  floorId?: string;
  doorCoordinates: number[];
  buildingCode?: string;
  buildingName?: string;
  floorLevel?: number;
  roomType?: string;
  notes?: string;
}

const CS1_ROOMS: RoomData[] = (cs1RoomsJson as RawJsonRoom[]).map((r) => ({
  id: r.id,
  code: r.code,
  name: r.name,
  searchKeywords: r.searchKeywords,
  floorId: r.floorId ?? `floor_${r.buildingCode ?? 'cs1'}_${r.floorLevel ?? 0}`,
  doorCoordinates: [
    r.doorCoordinates[0] ?? 0,
    r.doorCoordinates[1] ?? 0.5,
    r.doorCoordinates[2] ?? 0,
  ],
  buildingCode: r.buildingCode,
  buildingName: r.buildingName,
  floorLevel: r.floorLevel ?? 0,
  roomType: r.roomType,
  notes: r.notes,
  campus: 'cs1',
}));

const CS3_ROOMS: RoomData[] = (cs3RoomsJson as RawJsonRoom[]).map((r) => ({
  id: r.id,
  code: r.code,
  name: r.name,
  searchKeywords: r.searchKeywords,
  floorId: r.floorId ?? `floor_${r.buildingCode ?? 'cs3'}_${r.floorLevel ?? 0}`,
  doorCoordinates: [
    r.doorCoordinates[0] ?? 0,
    r.doorCoordinates[1] ?? 0.5,
    r.doorCoordinates[2] ?? 0,
  ],
  buildingCode: r.buildingCode,
  buildingName: r.buildingName,
  floorLevel: r.floorLevel ?? 0,
  roomType: r.roomType,
  notes: r.notes,
  campus: 'cs3',
}));

export const ALL_CATALOG_ROOMS: RoomData[] = [...CS1_ROOMS, ...CS3_ROOMS];

/**
 * Chuẩn hóa mã phòng (bỏ khoảng trắng, dấu chấm, gạch ngang, chuyển chữ hoa).
 * VD: "c.101" | "C 101" | "C101" -> "C101"
 */
export function normalizeRoomCodeKey(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/^P\.?\s*/i, '')
    .replace(/[\s._-]+/g, '');
}

/**
 * Suy đoán mã tòa & cơ sở từ ký tự đầu mã phòng nếu chưa có trong JSON.
 */
export function inferBuildingFromRoomCode(rawCode: string): {
  campus: CampusCode;
  buildingCode: string;
  floorLevel: number;
} | null {
  const norm = normalizeRoomCodeKey(rawCode);
  const match = /^([A-Z])(\d)(\d{2})/.exec(norm);
  if (!match) return null;

  const letter = match[1];
  const floorDigit = Number.parseInt(match[2], 10);

  if (['A', 'B', 'C', 'D', 'E', 'F'].includes(letter)) {
    return {
      campus: 'cs1',
      buildingCode: `toa_${letter.toLowerCase()}`,
      floorLevel: Number.isNaN(floorDigit) ? 0 : floorDigit,
    };
  }
  if (['H', 'I', 'J', 'K', 'L'].includes(letter)) {
    return {
      campus: 'cs3',
      buildingCode: letter === 'I' ? 'toa_i_lon' : `toa_${letter.toLowerCase()}`,
      floorLevel: Number.isNaN(floorDigit) ? 0 : floorDigit,
    };
  }
  return null;
}

/**
 * Đối chiếu mã phòng thô (từ AI Vision hoặc người dùng) với danh mục phòng thực tế CS1 & CS3.
 */
export function matchRoomFromCatalog(
  rawRoomCode: string,
  preferredCampus?: CampusCode
): RoomData | null {
  const norm = normalizeRoomCodeKey(rawRoomCode);
  if (!norm) return null;

  const orderedPool = preferredCampus
    ? [
        ...ALL_CATALOG_ROOMS.filter((r) => r.campus === preferredCampus),
        ...ALL_CATALOG_ROOMS.filter((r) => r.campus !== preferredCampus),
      ]
    : ALL_CATALOG_ROOMS;

  // 1. Khớp chính xác mã phòng chuẩn hóa (bỏ dấu chấm)
  const exact = orderedPool.find((r) => normalizeRoomCodeKey(r.code) === norm);
  if (exact) return exact;

  // 2. Khớp tiền tố hoặc chứa mã phòng
  const partial = orderedPool.find((r) => {
    const codeNorm = normalizeRoomCodeKey(r.code);
    return codeNorm.startsWith(norm) || norm.startsWith(codeNorm);
  });
  if (partial) return partial;

  // 3. Fallback tổng hợp nếu mã phòng theo quy chuẩn (VD: C101, F.202, D.501, E.001) chưa có trong JSON
  const inferred = inferBuildingFromRoomCode(rawRoomCode);
  if (inferred) {
    const entrance = CS1_BUILDING_ENTRANCES[inferred.buildingCode];
    const formattedCode = rawRoomCode.trim().toUpperCase();
    return {
      id: `ai_inferred_${norm.toLowerCase()}`,
      code: formattedCode,
      name: `Phòng ${formattedCode}`,
      searchKeywords: `${formattedCode.toLowerCase()} ${inferred.buildingCode}`,
      floorId: `floor_${inferred.buildingCode}_${inferred.floorLevel}`,
      doorCoordinates: entrance?.coordinates ?? [0, 0.5, 0],
      buildingCode: inferred.buildingCode,
      buildingName:
        entrance?.buildingName ?? `Tòa Nhà ${inferred.buildingCode.replace('toa_', '').toUpperCase()}`,
      floorLevel: inferred.floorLevel,
      roomType: 'CLASSROOM',
      campus: inferred.campus,
    };
  }

  return null;
}

/**
 * Xây dựng ngữ cảnh không gian súc tích cho Gemini 2.5 Flash Co-Pilot.
 */
export function buildCampusKnowledgeContext(): string {
  const qrSummary = CS1_QR_STATIONS.map((q) => `- ${q.code}: ${q.name}`).join('\n');
  const bldSummary = Object.values(CS1_BUILDING_ENTRANCES)
    .map(
      (b) =>
        `- ${b.buildingCode} (${b.buildingName}): ${b.entranceName}. Bản đồ 2D: ${
          b.has2DMap ? 'Đã có' : 'Đang cập nhật'
        }.`
    )
    .join('\n');

  return `
THÔNG TIN KHÔNG GIAN ĐẠI HỌC GIAO THÔNG VẬN TẢI TP.HCM (UTH):

1. CƠ SỞ 1 (campus: "cs1", số 2 Võ Oanh, Bình Thạnh):
Trạm QR ngoài sân trường:
${qrSummary}

Các tòa nhà Cơ sở 1:
${bldSummary}

Địa điểm & tiện ích đặc biệt Cơ sở 1 (rất hay được sinh viên hỏi):
- Phòng Gym / Thể hình: E.001 (Tầng Trệt Tòa E, buildingCode: "toa_e", floorLevel: 0)
- Trung tâm Tư vấn Tuyển sinh: E.002 (Tầng Trệt Tòa E, buildingCode: "toa_e", floorLevel: 0) và A001A (Tầng Trệt Tòa A, buildingCode: "toa_a", floorLevel: 0)
- Phòng Hỗ trợ Sinh viên / Hành chính: Khu A (Tầng Trệt Tòa A, buildingCode: "toa_a")
- Căn tin & Nhà ăn sinh viên (ăn uống, giải khát): F.001, F.002, F.003 (Tầng Trệt Tòa F, buildingCode: "toa_f", floorLevel: 0) — có 2 cổng (Cổng 1 hành lang trái, Cổng 2 cửa Căn tin góc trên phải) và Thang máy.
- Thư viện & Phòng tự học CS1 (có 2 địa điểm):
  + Thư viện Tòa B (Trung tâm Thông tin - Thư viện): Phòng B.301A (Tầng 3 Tòa B, buildingCode: "toa_b", floorLevel: 3, Khối Nam cạnh Cầu Thang 1). (Lưu ý: B.201A Tầng 2 là Phòng Chuyên Đề, không phải thư viện).
  + Thư viện Trung tâm Tòa D: Tầng 4 Tòa D (D.401 / Thư viện, buildingCode: "toa_d", floorLevel: 4, có thang máy).
- Phòng học Active Learning: D.501 (Tầng 5 Tòa D, buildingCode: "toa_d", floorLevel: 5). Tòa D có 7 tầng (Trệt -> Tầng 6), có Thang máy và 2 cổng thông lối đi chính.
- Tòa B (buildingCode: "toa_b", 4 tầng Trệt->T3): Cấu trúc chữ L gồm 3 khối — Khối Nam (wing: "part1", Cổng 1 gần nhà xe), Khối Bắc (wing: "part2", Cổng 2 nối Bắc-Nam), Cánh Đông (wing: "part3", Cổng 3 nối Bắc-Đông), hoặc Tổng thể chữ L (wing: "master").
- Tòa C (buildingCode: "toa_c", 4 tầng Trệt->T3, chữ L ngược): C001-C010 (Trệt), C101-C110 (T1), C201-C210 (T2), Giảng đường lớn C301-C303 (T3). Có 3 cổng: Cổng 1 (dưới trái CT1), Cổng 2 (góc trong chữ L), Cổng 3 (trên phải CT2).
- Tòa E (buildingCode: "toa_e", 4 tầng Trệt->T3): E.001 Gym, E.002 Tư vấn TS, E.101-E.302. Có 2 cổng dưới CT1 & CT2.

2. CƠ SỞ 3 (campus: "cs3"):
- Gồm các tòa: Tòa H (toa_h), Tòa I Lớn (toa_i_lon), Tòa J (toa_j), Tòa K (toa_k — đã có bản đồ 2D 4 tầng: K001..K306), Tòa L (toa_l), Xưởng Ô tô (xuong_oto).
`.trim();
}
