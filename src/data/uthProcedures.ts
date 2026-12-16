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
  stepsList?: string[];
  portalUrl?: string;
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
    id: 'proc_course_registration',
    title: 'Đăng ký học phần trực tuyến (portal.ut.edu.vn)',
    keywords: [
      'đăng ký học phần',
      'đkhp',
      'dkhp',
      'học phần',
      'đăng ký môn',
      'khảo sát & đăng ký',
      'portal.ut.edu.vn',
    ],
    department: 'Cổng sinh viên portal.ut.edu.vn & Phòng Đào tạo — Tòa A',
    campus: 'cs1',
    buildingCode: 'toa_a',
    roomCode: 'A001A',
    suggestedGate: 'Cổng Chính Tòa A',
    officeHours: 'Trực tuyến 24/7 theo lịch mở cổng · Hỗ trợ trực tiếp Thứ 2 – Thứ 6 (07:30 – 11:30 & 13:30 – 16:30)',
    requiredDocs: 'Tài khoản sinh viên đăng nhập portal.ut.edu.vn (nếu cần hỗ trợ trực tiếp mang theo Thẻ SV / MSSV)',
    portalUrl: 'https://portal.ut.edu.vn',
    stepsSummary:
      'Để thực hiện đăng ký học phần, sinh viên truy cập trang https://portal.ut.edu.vn, đăng nhập và chọn thanh menu tại màn hình chính, chọn "KHẢO SÁT & ĐĂNG KÝ", chọn "Đăng ký học phần", sau đó chọn kỳ học muốn đăng ký, chọn học phần muốn đăng ký, chọn lớp muốn đăng ký và bấm "Đăng Ký". Nếu gặp lỗi cần hỗ trợ trực tiếp thì đến Phòng Đào tạo tại Tòa A.',
    stepsList: [
      'Truy cập https://portal.ut.edu.vn và đăng nhập tài khoản sinh viên.',
      'Chọn thanh **Menu** tại màn hình chính → chọn **"KHẢO SÁT & ĐĂNG KÝ"** → chọn **"Đăng ký học phần"**.',
      'Chọn **kỳ học**, chọn **học phần** và **lớp** muốn đăng ký.',
      'Bấm **"Đăng Ký"** để hoàn tất (gặp lỗi liên hệ Phòng Đào tạo — Tòa A).',
    ],
  },
  {
    id: 'proc_academic_affairs',
    title: 'Bảng điểm / Hoãn thi / Phúc khảo / Bảo lưu / Xét tốt nghiệp',
    keywords: ['đào tạo', 'bảng điểm', 'phúc khảo', 'hoãn thi', 'bảo lưu', 'tốt nghiệp', 'xét tốt nghiệp', 'chuyển ngành', 'chứng chỉ', 'tiếng anh đầu ra'],
    department: 'Phòng Đào tạo — Khu Hiệu bộ Tòa A',
    campus: 'cs1',
    buildingCode: 'toa_a',
    roomCode: 'A001A',
    suggestedGate: 'Cổng Chính Tòa A',
    officeHours: 'Thứ 2 – Thứ 6 (07:30 – 11:30 & 13:30 – 16:30)',
    requiredDocs: 'Đơn theo mẫu trên cổng đào tạo UTH + Thẻ sinh viên + Minh chứng kèm theo (nếu xin hoãn thi/bảo lưu)',
    portalUrl: 'https://portal.ut.edu.vn',
    stepsSummary: 'Tải mẫu đơn trên cổng đào tạo UTH (https://portal.ut.edu.vn), điền đầy đủ thông tin có xác nhận Khoa (nếu cần), rồi nộp trực tiếp tại Phòng Đào tạo ở Tòa A.',
    stepsList: [
      'Tải mẫu đơn tương ứng trên https://portal.ut.edu.vn.',
      'Điền đầy đủ thông tin và xin xác nhận Khoa (nếu thủ tục yêu cầu).',
      'Nộp trực tiếp kèm Thẻ SV & minh chứng tại **Phòng Đào tạo — Tòa A (A001A)**.',
    ],
  },
  {
    id: 'proc_tuition_finance',
    title: 'Thanh toán học phí, Tra cứu công nợ & Xét học bổng',
    keywords: [
      'học phí',
      'thanh toán học phí',
      'đóng học phí',
      'đóng tiền',
      'vnpay',
      'payment.ut.edu.vn',
      'công nợ',
      'tra cứu công nợ',
      'xét học bổng',
      'học bổng',
      'hóa đơn',
      'tài chính',
      'kế toán',
      'miễn giảm',
      'nợ học phí',
    ],
    department: 'Cổng trực tuyến UTH & Phòng Kế hoạch – Tài chính — Tòa A',
    campus: 'cs1',
    buildingCode: 'toa_a',
    roomCode: 'A001A',
    suggestedGate: 'Cổng Chính Tòa A',
    officeHours: 'Trực tuyến 24/7 · Quầy hỗ trợ Thứ 2 – Thứ 6 (07:30 – 11:30 & 13:30 – 16:30)',
    requiredDocs: 'Mã số sinh viên + Tài khoản ngân hàng / ví hỗ trợ VNPAY (mang biên lai & Thẻ SV nếu cần đối soát trực tiếp)',
    portalUrl: 'https://payment.ut.edu.vn',
    stepsSummary:
      'Để thanh toán học phí, sinh viên truy cập trang https://payment.ut.edu.vn, điền thông tin cần thiết và bấm kiểm tra thông tin, sau đó chọn thanh toán học phí qua VNPAY, chọn ngân hàng và phương thức thanh toán để thực hiện đóng học phí. Để tra cứu công nợ hoặc xét học bổng, sinh viên truy cập trang https://portal.ut.edu.vn để thực hiện. Trường hợp cần xuất hóa đơn hoặc đối soát trực tiếp thì ghé Phòng Kế hoạch – Tài chính tại Tòa A.',
    stepsList: [
      '**Thanh toán học phí:** Truy cập https://payment.ut.edu.vn → điền thông tin cần thiết → bấm **Kiểm tra thông tin** → chọn thanh toán qua **VNPAY** → chọn ngân hàng & phương thức thanh toán.',
      '**Tra cứu công nợ / Xét học bổng:** Truy cập https://portal.ut.edu.vn để kiểm tra và đăng ký.',
      '**Đối soát / Xuất hóa đơn trực tiếp:** Ghé **Phòng Kế hoạch – Tài chính — Tòa A (A001A)**.',
    ],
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
    stepsSummary: 'Ghé trực tiếp Trung tâm Tư vấn Tuyển sinh ở Tầng Trệt Tòa E (phòng E.002) hoặc sảnh đón tiếp Tòa A để được hướng dẫn nộp hồ sơ, hoặc tra cứu trực tuyến tại https://tuyensinh.ut.edu.vn.',
    portalUrl: 'https://tuyensinh.ut.edu.vn',
    stepsList: [
      'Tra cứu thông tin ngành học, điểm chuẩn và hồ sơ tại https://tuyensinh.ut.edu.vn (chương trình quốc tế xem tại https://iec.ut.edu.vn).',
      'Đến trực tiếp **Trung tâm Tư vấn Tuyển sinh — Tầng Trệt Tòa E (E.002)** hoặc sảnh đón tiếp Tòa A để được tư vấn & nộp hồ sơ.',
    ],
  },
  {
    id: 'proc_library',
    title: 'Thư viện UTH / Làm thẻ thư viện / Mượn giáo trình / Tự học',
    keywords: ['thẻ thư viện', 'mượn sách', 'giáo trình', 'thư viện', 'tự học', 'máy lạnh', 'đọc sách', 'b.301a', 'b301a'],
    department: 'Thư viện Tòa B (Phòng B.301A — Tầng 3) & Thư viện Trung tâm Tòa D (Tầng 4 — D.401)',
    campus: 'cs1',
    buildingCode: 'toa_b',
    roomCode: 'B.301A',
    suggestedGate: 'Cổng 1',
    officeHours: 'Thứ 2 – Thứ 6 (07:30 – 17:00), Thứ 7 (07:30 – 11:30)',
    requiredDocs: 'Thẻ sinh viên (hoặc ứng dụng thẻ SV điện tử UTH) để quét cổng / mượn tài liệu',
    portalUrl: 'https://lic.ut.edu.vn',
    stepsSummary:
      'Cơ sở 1 có 2 khu thư viện: Thư viện Tòa B (Trung tâm Thông tin – Thư viện) tại phòng B.301A (Tầng 3 Tòa B, ngay cạnh Cầu Thang 1) và Thư viện Trung tâm tại Tầng 4 Tòa D (D.401, có thang máy lên thẳng). Tra cứu sách & tài liệu số tại https://lic.ut.edu.vn.',
    stepsList: [
      '**Thư viện Tòa B — Phòng B.301A (Tầng 3 Tòa B):** Vào Cổng 1 Tòa B → lên Cầu Thang 1 tới Tầng 3 → cửa Trung tâm Thông tin – Thư viện B.301A nằm ngay bên cạnh.',
      '**Thư viện Trung tâm — Tầng 4 Tòa D (D.401):** Vào Tòa D → đi thang máy lên thẳng Tầng 4.',
      'Tra cứu tài liệu số / mượn sách trực tuyến tại https://lic.ut.edu.vn và mang **Thẻ sinh viên** khi vào khu tự học.',
    ],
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
    stepsSummary: 'Khu giảng đường và các phòng Lab Khoa CNTT tập trung tại Tòa B (vào Cổng 1 sảnh mái xanh Nam; trạm QR 1 đặt tại Tầng 3 trước cửa thư viện B.301A). Bạn có thể mở bản đồ 2D Tòa B để chọn đúng cánh Nam/Bắc/Đông.',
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

  const lines: string[] = [
    `**${matched.title}**`,
    `- **Đơn vị hỗ trợ:** ${matched.department}`,
    `- **Giờ làm việc:** ${matched.officeHours}`,
    `- **Hồ sơ cần có:** ${matched.requiredDocs}`,
  ];

  if (matched.stepsList && matched.stepsList.length > 0) {
    lines.push('**Các bước thực hiện:**');
    matched.stepsList.forEach((step, idx) => {
      lines.push(`${idx + 1}. ${step}`);
    });
  } else {
    lines.push(`- **Hướng dẫn:** ${matched.stepsSummary}`);
  }

  lines.push('Mình đã bật dẫn đường trực tiếp tới vị trí hỗ trợ trên bản đồ 3D rồi nhé!');

  return {
    reply: lines.join('\n'),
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
