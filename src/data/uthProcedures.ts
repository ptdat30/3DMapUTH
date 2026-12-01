import type { CopilotAction } from '@/lib/ai/schemas';

export interface UthProcedureEntry {
  id: string;
  title: string;
  keywords: string[];
  department: string;
  campus: 'cs1' | 'cs3';
  buildingCode: string;
  roomCode: string;
  suggestedGate?: string;
  officeHours: string;
  requiredDocs: string;
  stepsSummary: string;
}

/**
 * Cẩm nang Thủ tục Hành chính & Công tác Sinh viên UTH (Cơ sở 1 — Số 2 Võ Oanh)
 * Dùng cho AI Spatial Co-Pilot (RAG Prompt + Offline Local Fallback).
 */
export const UTH_PROCEDURES_KB: UthProcedureEntry[] = [
  {
    id: 'proc_student_confirm',
    title: 'Xin giấy xác nhận sinh viên / Hoãn NVQS / Vay vốn',
    keywords: ['xác nhận sinh viên', 'giấy xác nhận', 'nghĩa vụ quân sự', 'nvqs', 'vay vốn', 'thẻ sinh viên', 'thẻ sv', 'làm lại thẻ', 'ctsv', 'công tác sinh viên', 'bảo hiểm y tế', 'bhyt'],
    department: 'Phòng Công tác Sinh viên (CTSV) — Khu Hiệu bộ Tòa A',
    campus: 'cs1',
    buildingCode: 'toa_a',
    roomCode: 'A001A',
    suggestedGate: 'Cổng Chính Tòa A',
    officeHours: 'Thứ 2 – Thứ 6 (07:30 – 11:30 & 13:30 – 16:30)',
    requiredDocs: 'Thẻ sinh viên hoặc CCCD + Mã số sinh viên (đăng ký trước trên cổng sinh viên UTH nếu có)',
    stepsSummary: 'Đăng ký yêu cầu trên cổng thông tin sinh viên UTH, sau đó mang thẻ SV/CCCD đến quầy một cửa Phòng CTSV tại Tầng Trệt Tòa A để đóng dấu và nhận giấy.',
  },
  {
    id: 'proc_academic_affairs',
    title: 'Đăng ký học phần / Bảng điểm / Hoãn thi / Phúc khảo / Bảo lưu',
    keywords: ['đào tạo', 'bảng điểm', 'phúc khảo', 'hoãn thi', 'bảo lưu', 'đăng ký học phần', 'học phần', 'tốt nghiệp', 'xét tốt nghiệp', 'chuyển ngành', 'chứng chỉ', 'tiếng anh đầu ra'],
    department: 'Phòng Đào tạo — Khu Hiệu bộ Tòa A',
    campus: 'cs1',
    buildingCode: 'toa_a',
    roomCode: 'A001A',
    suggestedGate: 'Cổng Chính Tòa A',
    officeHours: 'Thứ 2 – Thứ 6 (07:30 – 11:30 & 13:30 – 16:30)',
    requiredDocs: 'Đơn theo mẫu trên cổng đào tạo UTH + Thẻ sinh viên + Minh chứng kèm theo (nếu xin hoãn thi/bảo lưu)',
    stepsSummary: 'Tải mẫu đơn trên cổng đào tạo UTH, điền đầy đủ thông tin có xác nhận Khoa (nếu cần), rồi nộp trực tiếp tại Phòng Đào tạo ở Tòa A.',
  },
  {
    id: 'proc_tuition_finance',
    title: 'Đóng học phí / Hóa đơn / Miễn giảm học phí / Học bổng',
    keywords: ['học phí', 'đóng tiền', 'hóa đơn', 'tài chính', 'kế toán', 'miễn giảm', 'học bổng', 'nợ học phí'],
    department: 'Phòng Kế hoạch – Tài chính — Khu Hiệu bộ Tòa A',
    campus: 'cs1',
    buildingCode: 'toa_a',
    roomCode: 'A001A',
    suggestedGate: 'Cổng Chính Tòa A',
    officeHours: 'Thứ 2 – Thứ 6 (07:30 – 11:30 & 13:30 – 16:30)',
    requiredDocs: 'Biên lai chuyển khoản (nếu đối soát) + Mã số sinh viên + Thẻ SV/CCCD',
    stepsSummary: 'Sinh viên ưu tiên đóng học phí trực tuyến qua ngân hàng liên kết theo MSSV; trường hợp cần xuất biên lai hoặc đối soát công nợ thì ghé Phòng Kế hoạch – Tài chính tại Tòa A.',
  },
  {
    id: 'proc_admissions',
    title: 'Tư vấn tuyển sinh / Hồ sơ nhập học Tân sinh viên',
    keywords: ['tuyển sinh', 'nhập học', 'tư vấn', 'tân sinh viên', 'hồ sơ nhập học', 'xét tuyển'],
    department: 'Trung tâm Tư vấn Tuyển sinh — E.002 (Tòa E) & A001A (Tòa A)',
    campus: 'cs1',
    buildingCode: 'toa_e',
    roomCode: 'E.002',
    suggestedGate: 'Cổng 1',
    officeHours: 'Thứ 2 – Thứ 7 (07:30 – 17:00 mùa tuyển sinh)',
    requiredDocs: 'Giấy báo trúng tuyển / CCCD / Hồ sơ học bạ (khi làm thủ tục nhập học)',
    stepsSummary: 'Ghé trực tiếp Trung tâm Tư vấn Tuyển sinh ở Tầng Trệt Tòa E (phòng E.002) hoặc sảnh đón tiếp Tòa A để được hướng dẫn nộp hồ sơ.',
  },
  {
    id: 'proc_library',
    title: 'Làm thẻ thư viện / Mượn giáo trình / Phòng tự học máy lạnh',
    keywords: ['thẻ thư viện', 'mượn sách', 'giáo trình', 'thư viện', 'tự học', 'máy lạnh', 'đọc sách'],
    department: 'Thư viện Trung tâm UTH — Tầng 4 Tòa D (D.401)',
    campus: 'cs1',
    buildingCode: 'toa_d',
    roomCode: 'D.401',
    suggestedGate: 'Cổng 1',
    officeHours: 'Thứ 2 – Thứ 6 (07:30 – 17:00), Thứ 7 (07:30 – 11:30)',
    requiredDocs: 'Thẻ sinh viên (hoặc ứng dụng thẻ SV điện tử UTH) để quét cổng tự động',
    stepsSummary: 'Đi vào Tòa D và đi thang máy lên thẳng Tầng 4. Gửi balo ở tủ khóa bên ngoài và quẹt thẻ sinh viên tại cổng từ để vào khu tự học hoặc mượn giáo trình.',
  },
  {
    id: 'proc_it_faculty',
    title: 'Văn phòng Khoa CNTT / Đồ án / Thực tập / Phòng Lab máy tính',
    keywords: ['khoa cntt', 'công nghệ thông tin', 'văn phòng khoa', 'thực tập', 'đồ án', 'phòng lab', 'phòng máy'],
    department: 'Khoa Công nghệ Thông tin — Tòa B',
    campus: 'cs1',
    buildingCode: 'toa_b',
    roomCode: 'B302',
    suggestedGate: 'Cổng 1',
    officeHours: 'Thứ 2 – Thứ 6 (07:30 – 11:30 & 13:30 – 16:30)',
    requiredDocs: 'Thẻ sinh viên + Giấy giới thiệu thực tập / Phiếu đăng ký đồ án (nếu xin ký xác nhận)',
    stepsSummary: 'Khu giảng đường và các phòng Lab Khoa CNTT tập trung tại Tòa B (ngay cạnh lối vào QR 1). Bạn có thể mở bản đồ 2D Tòa B để chọn đúng cánh Nam/Bắc/Đông.',
  },
];

export function buildUthProceduresContext(): string {
  const lines = UTH_PROCEDURES_KB.map(
    (p) =>
      `- ${p.title}: ${p.department} (Mã tòa: ${p.buildingCode}, phòng: ${p.roomCode}) | Giờ: ${p.officeHours} | Giấy tờ: ${p.requiredDocs} | Quy trình: ${p.stepsSummary}`
  );
  return `CẨM NANG THỦ TỤC HÀNH CHÍNH & HỖ TRỢ SINH VIÊN UTH (CƠ SỞ 1):\n${lines.join('\n')}`;
}

export function matchLocalProcedureFallback(
  message: string
): { reply: string; actions: CopilotAction[] } | null {
  const lower = message.toLowerCase();
  const matched = UTH_PROCEDURES_KB.find((proc) =>
    proc.keywords.some((kw) => lower.includes(kw))
  );
  if (!matched) return null;

  return {
    reply: `${matched.title}: Bạn đến ${matched.department} (${matched.officeHours}). Giấy tờ cần mang: ${matched.requiredDocs}. ${matched.stepsSummary} Mình đã bật dẫn đường thẳng tới đó trên bản đồ rồi nhé!`,
    actions: [
      {
        type: 'openNavigationFlow',
        payload: {
          campus: matched.campus,
          buildingCode: matched.buildingCode,
          roomCode: matched.roomCode,
          suggestedGate: matched.suggestedGate,
        },
      },
    ],
  };
}
