import type { CopilotAction } from '@/lib/ai/schemas';

/**
 * Hồ sơ thông tin chính thức & cập nhật của Trường Đại học Giao thông Vận tải TP.HCM (UTH)
 * Dùng để nạp vào AI Spatial Co-Pilot (Gemini System Context + Local Fallback).
 */
export const UTH_UNIVERSITY_PROFILE_CONTEXT = `
HỒ SƠ THÔNG TIN CHÍNH THỨC TRƯỜNG ĐẠI HỌC GIAO THÔNG VẬN TẢI TP.HCM (UTH):

1. Thông tin tổng quan:
- Tên đầy đủ: Trường Đại học Giao thông Vận tải Thành phố Hồ Chí Minh (University of Transport Ho Chi Minh City — mã trường: UTH).
- Loại hình: Đại học công lập đa ngành, trực thuộc Bộ Xây dựng (trước đây trực thuộc Bộ Giao thông Vận tải).
- Lịch sử: Tiền thân là Phân hiệu Đại học Hàng hải (1988); chính thức thành lập ngày 26/04/2001 theo Quyết định số 66/2001/QĐ-TTg của Thủ tướng Chính phủ.
- Quy mô: Hơn 50.000 sinh viên. Hiệu trưởng: PGS.TS. Nguyễn Xuân Phương.
- Liên hệ: Điện thoại (028) 3899 1373 – (028) 3899 2862 – (028) 3512 8986 | Email: ut-hcmc@ut.edu.vn.

2. Hệ thống các cơ sở đào tạo & Ký túc xá:
- Cơ sở 1 (Trụ sở chính): Số 02 đường Võ Oanh, phường Thạnh Mỹ Tây, TP.HCM (trung tâm hành chính, giảng đường chính, phòng thí nghiệm, chương trình liên kết quốc tế).
- Cơ sở 2 & Ký túc xá: Số 10 đường số 12 (khu vực Trần Não), phường An Khánh, TP.HCM (giảng đường và ký túc xá sinh viên).
- Cơ sở 3: Số 70 đường Tô Ký, phường Trung Mỹ Tây, TP.HCM (cơ sở giảng đường quy mô lớn, đông sinh viên).
- Cơ sở 4: Số 17 đường 3 Tháng 2, phường Phước Thắng, TP.HCM (khu vực Bà Rịa – Vũng Tàu cũ; đào tạo chương trình tiên tiến về CNTT, Công nghệ số, Kinh tế số, Hàng hải, Logistics).
- Cơ sở Đào Trí: Số 33 đường Đào Trí, phường Phú Thuận, TP.HCM.
- Cơ sở thực hành: Xã Bình An, tỉnh Đồng Nai.

3. Các nhóm ngành đào tạo trọng điểm:
- CNTT & Công nghệ số: Công nghệ thông tin, Khoa học dữ liệu (Blockchain & AI), Mạng máy tính & truyền thông dữ liệu, Hệ thống thông tin quản lý (Kinh tế số & AI), Truyền thông số & Đổi mới sáng tạo.
- Logistics, Vận tải & Kinh tế: Logistics & Quản lý chuỗi cung ứng, Quản trị logistics & vận tải đa phương thức, Kinh tế vận tải, Quản trị kinh doanh, Kinh tế xây dựng, Ngôn ngữ Anh (Thương mại, Logistics & Vận tải quốc tế).
- Hàng hải & Tàu thủy: Khoa học hàng hải (Điều khiển tàu biển, Khai thác máy tàu thủy, Quản lý hàng hải & đường thủy, Quản lý cảng), Kỹ thuật tàu thủy & công trình nổi.
- Xây dựng & Hạ tầng giao thông: Kỹ thuật xây dựng công trình giao thông (Cầu đường, Đường bộ, Giao thông đô thị, Đường sắt tốc độ cao & Metro), Công trình thủy, Dân dụng & công nghiệp.
- Cơ khí, Ô tô & Điện – Tự động hóa: Công nghệ kỹ thuật ô tô, Kỹ thuật cơ khí (Tự động, Đường sắt tốc độ cao, Hàng không), Kỹ thuật điều khiển & tự động hóa (UAS/thiết bị bay không người lái, Năng lượng gió, Tín hiệu đường sắt tốc độ cao), Điện – Điện tử – Viễn thông.
- Môi trường: Kỹ thuật môi trường, Quản lý an toàn & môi trường.

4. Hệ đào tạo & Học phí tham khảo (2025 – 2026):
- Đào tạo theo hệ thống tín chỉ (có thể học vượt tốt nghiệp trong ~3 năm với chương trình 120 tín chỉ).
- Chương trình chuẩn: ~450.000 – 515.000 VNĐ/tín chỉ (toàn khóa 120 tín chỉ khóa 2026 ước tính ~61,8 triệu VNĐ).
- Chương trình tiên tiến (CLC): ~980.000 VNĐ/tín chỉ.
- Chương trình hoàn toàn bằng Tiếng Anh: ~980.000 VNĐ/tín chỉ (học phần tiếng Việt) và ~1.500.000 VNĐ/tín chỉ (học phần tiếng Anh).
- Vừa làm vừa học / Liên thông / Văn bằng 2: ~700.000 VNĐ/tín chỉ.
- Liên kết quốc tế (Viện IEC) & Sau đại học (Thạc sĩ, Tiến sĩ): theo quy định riêng từng chương trình.

5. Thế mạnh & Thành tích nổi bật:
- Đơn vị đại học duy nhất phía Nam đào tạo chuyên sâu nhóm ngành Hàng hải & khai thác tàu biển.
- Tiên phong đào tạo & chuyển giao công nghệ Đường sắt tốc độ cao và Đường sắt đô thị (Metro).
- Dẫn đầu cả nước về đào tạo Logistics sớm nhất với hệ sinh thái chuyên ngành đa dạng.
- Thành viên liên kết mạng lưới kiểm định chất lượng đại học Đông Nam Á (AUN-QA) từ tháng 10/2019.

6. Cổng thông tin chính thức UTH:
- Trang chủ: https://ut.edu.vn
- Cổng thông tin sinh viên: https://portal.ut.edu.vn
- Thanh toán học phí: https://payment.ut.edu.vn
- Phòng Đào tạo: https://daotao.ut.edu.vn
- Cổng Tuyển sinh: https://tuyensinh.ut.edu.vn
- Trung tâm Thông tin – Thư viện (LIC): https://lic.ut.edu.vn
- Viện Đào tạo & Hợp tác Quốc tế (IEC): https://iec.ut.edu.vn

7. Thông tin dự án 3DMapUTH & Đội ngũ phát triển:
- Tên dự án: 3DMapUTH – Hệ thống Bản đồ 3D & Dẫn đường Trong nhà 2D thông minh Đại học GTVT TP.HCM (tên miền: 3dmaputh.online / 3-d-map-uth.vercel.app; GitHub: https://github.com/ptdat30/3DMapUTH).
- Người sáng lập & Tech Lead: Phong Đạt (ptdat30) — sinh viên UTH, chủ nhân dự án, phụ trách kiến trúc hệ thống 3D/2D, Design System 2D UTH, Bản đồ 2D Tòa B & Tòa K, luồng QR CS1 và Trợ lý AI Spatial Co-Pilot.
- Nhóm phát triển 3DMapUTH (7 thành viên UTH):
  + Phong Đạt (ptdat30): Tech Lead & Kiến trúc 3D/2D, AI Co-Pilot.
  + Lê Hiếu (Lehieu3065): Data Engineering & Chuẩn hóa tìm kiếm phòng CS1/CS3.
  + Nguyễn Hữu Hoàng (HuangToughGuy): Tương tác Camera 3D & Tìm kiếm phòng.
  + Minh Huy: Số hóa sơ đồ mặt bằng 2D Tòa C & UI/UX di động.
  + Tài: Khảo sát thực địa & Bộ bản vẽ mặt bằng 2D 7 tầng Tòa D.
  + Minh Quân: Kiểm thử tích hợp (QA) & Khảo sát Tòa F, CS3.
  + Nhật Nam: Thành viên nhóm hỗ trợ dự án.
`.trim();

/**
 * Bộ trả lời nhanh cục bộ cho các câu hỏi thông tin chung về trường UTH
 * (cơ sở, học phí, ngành học, hiệu trưởng, lịch sử, cổng thông tin).
 */
export function matchLocalUniversityInfoFallback(
  message: string
): { reply: string; actions: CopilotAction[] } | null {
  const lower = message.toLowerCase();

  // 1. Hỏi về học phí tham khảo 2025-2026 / các hệ đào tạo
  if (
    (lower.includes('học phí') && (lower.includes('bao nhiêu') || lower.includes('tín chỉ') || lower.includes('tham khảo') || lower.includes('mức') || lower.includes('chương trình') || lower.includes('clc') || lower.includes('tiên tiến'))) ||
    lower.includes('hệ đào tạo')
  ) {
    return {
      reply: [
        '**Các hệ đào tạo & Học phí tham khảo UTH (2025 – 2026)**',
        '- **Chương trình chuẩn:** ~450.000 – 515.000 VNĐ/tín chỉ (toàn khóa 120 tín chỉ khóa 2026 ước tính ~61,8 triệu VNĐ).',
        '- **Chương trình tiên tiến (CLC):** ~980.000 VNĐ/tín chỉ.',
        '- **Chương trình hoàn toàn bằng Tiếng Anh:** ~980.000 VNĐ/tín chỉ (học phần tiếng Việt) và ~1.500.000 VNĐ/tín chỉ (học phần tiếng Anh).',
        '- **Vừa làm vừa học / Liên thông / Văn bằng 2:** ~700.000 VNĐ/tín chỉ.',
        '- **Liên kết quốc tế (Viện IEC) & Sau đại học:** Quy định riêng từng chương trình — xem thêm tại https://iec.ut.edu.vn hoặc https://tuyensinh.ut.edu.vn.',
        '- **Đóng học phí trực tuyến:** https://payment.ut.edu.vn (qua VNPAY) · **Tra cứu công nợ:** https://portal.ut.edu.vn.',
      ].join('\n'),
      actions: [],
    };
  }

  // 2. Hỏi về các cơ sở đào tạo & ký túc xá
  if (
    lower.includes('mấy cơ sở') ||
    lower.includes('các cơ sở') ||
    lower.includes('địa chỉ') ||
    lower.includes('ký túc xá') ||
    lower.includes('ktx') ||
    lower.includes('cơ sở 2') ||
    lower.includes('cơ sở 4') ||
    lower.includes('đào trí') ||
    lower.includes('đồng nai')
  ) {
    return {
      reply: [
        '**Hệ thống các cơ sở đào tạo & Ký túc xá UTH**',
        '- **Cơ sở 1 (Trụ sở chính):** Số 02 đường Võ Oanh, P. Thạnh Mỹ Tây, TP.HCM.',
        '- **Cơ sở 2 & Ký túc xá:** Số 10 đường số 12 (khu Trần Não), P. An Khánh, TP.HCM.',
        '- **Cơ sở 3:** Số 70 đường Tô Ký, P. Trung Mỹ Tây, TP.HCM.',
        '- **Cơ sở 4:** Số 17 đường 3 Tháng 2, P. Phước Thắng, TP.HCM (khu vực Bà Rịa – Vũng Tàu cũ).',
        '- **Cơ sở Đào Trí:** Số 33 đường Đào Trí, P. Phú Thuận, TP.HCM.',
        '- **Cơ sở thực hành:** Xã Bình An, tỉnh Đồng Nai.',
        'Bạn có thể chuyển nhanh giữa bản đồ 3D **CS 1** và **CS 3** ngay trong menu ứng dụng hoặc xem thêm tại https://ut.edu.vn.',
      ].join('\n'),
      actions: [],
    };
  }

  // 3. Hỏi về ngành đào tạo / chuyên ngành
  if (
    lower.includes('ngành đào tạo') ||
    lower.includes('các ngành') ||
    lower.includes('nhóm ngành') ||
    lower.includes('chuyên ngành') ||
    lower.includes('hàng hải') ||
    lower.includes('đường sắt tốc độ cao') ||
    lower.includes('metro') ||
    lower.includes('logistics')
  ) {
    return {
      reply: [
        '**6 Nhóm ngành đào tạo trọng điểm tại UTH**',
        '- **CNTT & Công nghệ số:** CNTT, Khoa học dữ liệu (Blockchain & AI), Mạng máy tính, HTTT Quản lý (Kinh tế số & AI), Truyền thông số.',
        '- **Logistics, Vận tải & Kinh tế:** Logistics & QL chuỗi cung ứng, Vận tải đa phương thức, Kinh tế vận tải, QTKD, Kinh tế xây dựng, Ngôn ngữ Anh.',
        '- **Hàng hải & Tàu thủy (duy nhất phía Nam):** Khoa học hàng hải, Kỹ thuật tàu thủy & công trình nổi.',
        '- **Xây dựng & Hạ tầng giao thông:** Cầu đường, Đường sắt tốc độ cao & Metro, Công trình thủy, Dân dụng & công nghiệp.',
        '- **Cơ khí, Ô tô & Tự động hóa:** Công nghệ kỹ thuật ô tô, Cơ khí (hàng không, đường sắt tốc độ cao), Tự động hóa (UAS, năng lượng gió), Điện – Viễn thông.',
        '- **Môi trường:** Kỹ thuật môi trường, Quản lý an toàn & môi trường.',
        'Xem chi tiết chương trình đào tạo tại https://daotao.ut.edu.vn và https://tuyensinh.ut.edu.vn.',
      ].join('\n'),
      actions: [],
    };
  }

  // 4. Hỏi về cổng thông tin / trang web / link chính thức
  if (
    lower.includes('cổng thông tin') ||
    lower.includes('trang web') ||
    lower.includes('website') ||
    lower.includes('link trường') ||
    lower.includes('liên kết quốc tế') ||
    lower.includes('viện iec') ||
    lower.includes('lic.ut.edu.vn')
  ) {
    return {
      reply: [
        '**Hệ thống cổng thông tin chính thức UTH**',
        '- **Trang chủ nhà trường:** https://ut.edu.vn',
        '- **Cổng thông tin sinh viên (ĐKHP, Công nợ, Học bổng):** https://portal.ut.edu.vn',
        '- **Thanh toán học phí (VNPAY):** https://payment.ut.edu.vn',
        '- **Phòng Đào tạo:** https://daotao.ut.edu.vn',
        '- **Cổng Tuyển sinh:** https://tuyensinh.ut.edu.vn',
        '- **Trung tâm Thông tin – Thư viện (LIC):** https://lic.ut.edu.vn',
        '- **Viện Đào tạo & Hợp tác Quốc tế (IEC):** https://iec.ut.edu.vn',
      ].join('\n'),
      actions: [],
    };
  }

  // 5. Hỏi thông tin tổng quan / hiệu trưởng / lịch sử / liên hệ / thành tích UTH
  if (
    lower.includes('hiệu trưởng') ||
    lower.includes('lịch sử') ||
    lower.includes('thành lập') ||
    lower.includes('giới thiệu') ||
    lower.includes('tổng quan') ||
    lower.includes('hotline') ||
    lower.includes('số điện thoại') ||
    lower.includes('email trường') ||
    lower.includes('aun-qa') ||
    lower.includes('bộ chủ quản') ||
    lower.includes('trực thuộc') ||
    lower.includes('uth là trường gì')
  ) {
    return {
      reply: [
        '**Trường Đại học Giao thông Vận tải TP.HCM (UTH)**',
        '- **Tên tiếng Anh:** University of Transport Ho Chi Minh City (Đại học công lập đa ngành trực thuộc **Bộ Xây dựng**).',
        '- **Lịch sử:** Tiền thân là Phân hiệu ĐH Hàng hải (1988); thành lập ngày **26/04/2001** (QĐ 66/2001/QĐ-TTg).',
        '- **Quy mô & Lãnh đạo:** Hơn **50.000 sinh viên** · Hiệu trưởng: **PGS.TS. Nguyễn Xuân Phương**.',
        '- **Thế mạnh:** Đào tạo Hàng hải duy nhất phía Nam, tiên phong Đường sắt tốc độ cao/Metro, dẫn đầu Logistics, thành viên **AUN-QA** từ 10/2019.',
        '- **Liên hệ:** (028) 3899 1373 – (028) 3899 2862 – (028) 3512 8986 · Email: ut-hcmc@ut.edu.vn · https://ut.edu.vn',
      ].join('\n'),
      actions: [],
    };
  }

  // 6. Hỏi về tác giả, chủ nhân, nhóm phát triển dự án 3DMapUTH
  if (
    lower.includes('3dmaputh') ||
    lower.includes('phong đạt') ||
    lower.includes('ptdat30') ||
    lower.includes('ai tạo ra') ||
    lower.includes('ai làm ra') ||
    lower.includes('ai phát triển') ||
    lower.includes('tác giả') ||
    lower.includes('chủ nhân') ||
    lower.includes('nhóm phát triển') ||
    lower.includes('đội ngũ') ||
    lower.includes('trưởng nhóm') ||
    lower.includes('dự án này') ||
    lower.includes('ứng dụng này') ||
    lower.includes('web này') ||
    lower.includes('tôi là ai')
  ) {
    return {
      reply: [
        '**Dự án 3DMapUTH & Đội ngũ phát triển (UTH)**',
        '- **Sản phẩm:** Hệ thống Bản đồ 3D & Dẫn đường Trong nhà 2D thông minh Đại học GTVT TP.HCM (`3dmaputh.online` / `3-d-map-uth.vercel.app`).',
        '- **Người sáng lập & Tech Lead:** **Phong Đạt (`ptdat30`)** — sinh viên UTH, phụ trách kiến trúc 3D/2D, Design System, Bản đồ 2D Tòa B & Tòa K, luồng QR CS1 và Trợ lý AI Co-Pilot.',
        '- **Thành viên nhóm 3DMapUTH:** **Lê Hiếu** (Dữ liệu & Tìm kiếm CS1/CS3), **Nguyễn Hữu Hoàng** (Camera 3D & Search UX), **Minh Huy** (2D Tòa C & UI/UX di động), **Tài** (Khảo sát & 2D 7 tầng Tòa D), **Minh Quân** (QA & Khảo sát Tòa F/CS3), **Nhật Nam** (Hỗ trợ dự án).',
        '- **Mã nguồn:** https://github.com/ptdat30/3DMapUTH',
      ].join('\n'),
      actions: [],
    };
  }

  return null;
}
