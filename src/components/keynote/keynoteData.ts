export interface KeynoteSlideSpec {
  id: number;
  chapter: string;
  shortTitle: string;
  camPos: [number, number, number];
  target: [number, number, number];
  fov: number;
  lighting: 'studio' | 'alert' | 'dawn';
  theme: 'dark' | 'light' | 'dawn';
  hideCanvas?: boolean;
  backdropDim: number;
  accentHex: string;
}

export interface AiLaserPreset {
  id: string;
  prompt: string;
  roomCode: string;
  roomName: string;
  response: string;
  targetPos: [number, number, number];
  roomBoxSize: [number, number, number];
  camPos: [number, number, number];
}

export interface TechPillarItem {
  id: string;
  name: string;
  category: string;
  headlineMetric: string;
  detail: string;
  beforeVal?: string;
  afterVal?: string;
  reductionBadge?: string;
}

export const KEYNOTE_SLIDES: KeynoteSlideSpec[] = [
  {
    id: 1,
    chapter: '01 · Giới thiệu',
    shortTitle: 'Giới thiệu 3DMapUTH',
    // Low-angle monumental hero shot looking slightly up at Toa A's red-column portico & gold dome
    camPos: [2.2, 0.4, 4.5],
    target: [-0.75, 0.62, -0.25],
    fov: 38,
    lighting: 'studio',
    theme: 'dark',
    backdropDim: 0.0,
    accentHex: '#38BDF8',
  },
  {
    id: 2,
    chapter: '02 · Hoạt động HKDN',
    shortTitle: 'Hoạt động bên ngoài HKDN',
    camPos: [2.2, 0.4, 4.5],
    target: [-0.75, 0.62, -0.25],
    fov: 38,
    lighting: 'studio',
    theme: 'light',
    hideCanvas: true,
    backdropDim: 0.0,
    accentHex: '#0284C7',
  },
  {
    id: 3,
    chapter: '03 · Bài toán thực tế',
    shortTitle: 'Bài toán thực tế',
    // Dramatic corridor shot inside the narrow gap between Toa B and Toa C looking toward Toa D
    camPos: [-0.65, 1.05, 1.35],
    target: [-0.35, 0.35, -3.1],
    fov: 46,
    lighting: 'alert',
    theme: 'dark',
    backdropDim: 0.08,
    accentHex: '#EF4444',
  },
  {
    id: 4,
    chapter: '04 · Mục tiêu & Phạm vi',
    shortTitle: 'Mục tiêu & Phạm vi',
    // Near-90° top-down masterplan view turning all 6 CS1 buildings into a flat architectural plan
    camPos: [-0.15, 13.8, -1.65],
    target: [-0.15, 0.0, -1.75],
    fov: 36,
    lighting: 'studio',
    theme: 'dark',
    backdropDim: 0.04,
    accentHex: '#38BDF8',
  },
  {
    id: 5,
    chapter: '05 · So sánh giải pháp',
    shortTitle: 'So sánh giải pháp',
    camPos: [-6.1, 2.4, 5.6],
    target: [-1.2, 0.2, 0],
    fov: 36,
    lighting: 'studio',
    theme: 'light',
    hideCanvas: true,
    backdropDim: 0.0,
    accentHex: '#0284C7',
  },
  {
    id: 6,
    chapter: '06 · Kiến trúc hệ thống',
    shortTitle: 'Kiến trúc hệ thống',
    camPos: [0.0, 3.45, 8.6],
    target: [0.0, 1.05, 0.0],
    fov: 38,
    lighting: 'studio',
    theme: 'dark',
    hideCanvas: true,
    backdropDim: 0.0,
    accentHex: '#38BDF8',
  },
  {
    id: 7,
    chapter: '07 · Tối ưu hiệu năng',
    shortTitle: 'Tối ưu hiệu năng',
    camPos: [5.8, 2.85, 5.5],
    target: [0, 0.3, 0],
    fov: 36,
    lighting: 'studio',
    theme: 'light',
    hideCanvas: true,
    backdropDim: 0.0,
    accentHex: '#0284C7',
  },
  {
    id: 8,
    chapter: '08 · Dẫn đường 3D → 2D',
    shortTitle: 'Dẫn đường 3D → 2D',
    // Tight axonometric exploded view framing 2D floorplan at ~60–65% of screen
    camPos: [1.55, 2.35, 2.55],
    target: [0.0, 0.28, -0.05],
    fov: 38,
    lighting: 'studio',
    theme: 'dark',
    backdropDim: 0.04,
    accentHex: '#38BDF8',
  },
  {
    id: 9,
    chapter: '09 · Trợ lý AI',
    shortTitle: 'Trợ lý AI không gian',
    // Close-up on East wing facade to highlight 2nd-floor A204 cleanly
    camPos: [2.45, 1.05, 3.45],
    target: [0.3, 0.32, 0.1],
    fov: 35,
    lighting: 'studio',
    theme: 'dark',
    backdropDim: 0.08,
    accentHex: '#38BDF8',
  },
  {
    id: 10,
    chapter: '10 · Demo trực tiếp',
    shortTitle: 'Demo trực tiếp',
    camPos: [0, 3.5, 7.8],
    target: [0, 0.2, 0],
    fov: 36,
    lighting: 'studio',
    theme: 'dark',
    backdropDim: 0.72,
    accentHex: '#38BDF8',
  },
  {
    id: 11,
    chapter: '11 · Kiểm thử & Hiệu năng',
    shortTitle: 'Kiểm thử & Hiệu năng',
    camPos: [-7.8, 4.6, 9.8],
    target: [-0.2, 0.35, -1.75],
    fov: 38,
    lighting: 'studio',
    theme: 'dark',
    backdropDim: 0.24,
    accentHex: '#38BDF8',
  },
  {
    id: 12,
    chapter: '12 · Kết luận & Hướng phát triển',
    shortTitle: 'Kết luận & Hướng phát triển',
    // Framed comfortably in middle band: clear sky for title above, clear margin above roadmap cards below
    camPos: [8.2, 4.8, 10.8],
    target: [-0.2, 0.15, -1.75],
    fov: 38,
    lighting: 'dawn',
    theme: 'dawn',
    backdropDim: 0.0,
    accentHex: '#38BDF8',
  },
  {
    id: 13,
    chapter: '13 · Cảm ơn & Q&A',
    shortTitle: 'Cảm ơn & Q&A',
    // Split-screen: shift Toa A neatly into right half
    camPos: [2.5, 1.25, 4.7],
    target: [-1.45, 0.25, -0.15],
    fov: 36,
    lighting: 'studio',
    theme: 'dark',
    backdropDim: 0.0,
    accentHex: '#38BDF8',
  },
];

export const AI_LASER_PRESETS: AiLaserPreset[] = [
  {
    id: 'a204',
    prompt: 'Tìm phòng A204 gần nhất',
    roomCode: 'A204',
    roomName: 'Giảng đường A204 · Tầng 2 cánh Đông',
    response:
      'Fast-Path (<15 ms) định vị A204 (Tòa A · Tầng 2). Vào Cổng 2 → Cầu thang CT5 (42m).',
    // Elevated onto the 2nd-floor arcade row of the East wing (y = 0.38)
    targetPos: [1.05, 0.38, 0.16],
    roomBoxSize: [0.58, 0.22, 0.3],
    camPos: [2.2, 0.92, 2.7],
  },
  {
    id: 'a001a',
    prompt: 'Chỉ đường tới Tuyển sinh A001A',
    roomCode: 'A001A',
    roomName: 'Trung tâm Tư vấn Tuyển sinh A001A · Tầng Trệt',
    response:
      'Fast-Path (<15 ms) định vị A001A ngay Sảnh chính Tòa A. Vào thẳng Cổng 1 (18m).',
    targetPos: [0.0, -0.04, 0.34],
    roomBoxSize: [0.48, 0.22, 0.28],
    camPos: [1.35, 0.82, 2.9],
  },
];

export const TECH_PILLARS: TechPillarItem[] = [
  {
    id: 'gltf',
    name: 'glTF-Transform (Draco / Meshopt)',
    category: '01 · NÉN MÔ HÌNH 3D',
    headlineMetric: '449,6 MB → ~4,0 MB',
    detail: 'Gộp lưới & lượng tử hóa 6 tòa CS1 — mở nhanh trên 4G mà giữ nguyên khối kiến trúc.',
    beforeVal: '449,6 MB',
    afterVal: '~4,0 MB',
    reductionBadge: '−99,1%',
  },
  {
    id: 'zustand',
    name: '6 Store Zustand độc lập',
    category: '02 · TÁCH STATE UI / 3D',
    headlineMetric: '0 Re-render Canvas',
    detail: 'Tách thanh tìm kiếm, HUD & modal khỏi vòng lặp Three.js — thao tác UI không làm khựng khung hình.',
  },
  {
    id: 'lazy',
    name: 'Lazy-load 26 phân hệ phụ (ssr: false)',
    category: '03 · TẢI THEO NHU CẦU',
    headlineMetric: '60 fps Ổn định',
    detail: 'Chỉ tải mã AI Co-Pilot, AR Compass hay Digital Twin khi người dùng mở — tải lần đầu dưới 2 giây.',
  },
];

export const PAIN_PINS: Array<{
  id: string;
  position: [number, number, number];
  code: string;
  label: string;
  detail: string;
  tone: 'alert' | 'solution';
}> = [
  {
    id: 'p1',
    position: [-1.55, 0.72, -1.25],
    code: '01 · GPS LỆCH 20–25m',
    label: 'Mất hoàn toàn thông tin tầng',
    detail: 'Ngoài đường ~3m, vào hành lang bê tông nhảy 20–25m.',
    tone: 'alert',
  },
  {
    id: 'p2',
    position: [0.85, 0.75, -1.65],
    code: '02 · BLUETOOTH BEACON',
    label: 'Chi phí & bảo trì cao cho 300 phòng',
    detail: 'Phải gắn hàng trăm thiết bị dọc hành lang & thay pin định kỳ.',
    tone: 'alert',
  },
  {
    id: 'p3',
    position: [-0.35, 1.32, -2.9],
    code: 'MỤC TIÊU BÀI TOÁN',
    label: '100% Phần mềm · 0đ Phần cứng',
    detail: 'Chỉ đường tới đúng cửa phòng ngay trên trình duyệt Web PWA.',
    tone: 'solution',
  },
];

export type HkdnEvidenceGroup = 'pfsense' | 'odoo' | 'field';

export interface HkdnEvidenceItem {
  id: string;
  group: HkdnEvidenceGroup;
  groupLabel: string;
  figureCode: string;
  title: string;
  caption: string;
  src: string;
}

export const HKDN_EVIDENCE_ITEMS: HkdnEvidenceItem[] = [
  {
    id: 'pfsense-3-1',
    group: 'pfsense',
    groupLabel: 'Bảo mật & Hạ tầng mạng',
    figureCode: 'Hình 3.1',
    title: 'Lab VMware, pfSense 2.9.2 & Windows Client',
    caption:
      'Cấu hình và kiểm thử hạ tầng mạng ảo hóa VMware với tường lửa pfSense 2.9.2 (WAN em0 DHCP, LAN em1 192.168.10.1/24) và máy trạm Windows Client.',
    src: '/keynote/hkdn/pfsense-3-1-vmware.jpg',
  },
  {
    id: 'pfsense-3-2',
    group: 'pfsense',
    groupLabel: 'Bảo mật & Hạ tầng mạng',
    figureCode: 'Hình 3.2',
    title: 'Firewall Rules, NAT, Logs & Traffic Graph',
    caption:
      'Cấu hình Firewall Rules theo Schedule, NAT Outbound, Firewall Logs (500 bản ghi), DHCP Leases và biểu đồ lưu lượng Traffic Graph trên pfSense.',
    src: '/keynote/hkdn/pfsense-3-2-firewall-logs.png',
  },
  {
    id: 'odoo-2-1',
    group: 'odoo',
    groupLabel: 'Odoo 20 Enterprise',
    figureCode: 'Hình 2.1',
    title: 'PostgreSQL 17, nhân sự & phân hệ Odoo 20',
    caption:
      'Hạ tầng PostgreSQL 17 (pgAdmin 4), tài khoản nội bộ, 07 hồ sơ nhân sự và hệ sinh thái phân hệ trên Odoo 20 Enterprise (edu-coffeehouse.odoo.com).',
    src: '/keynote/hkdn/odoo-2-1-infra.png',
  },
  {
    id: 'odoo-2-2',
    group: 'odoo',
    groupLabel: 'Odoo 20 Enterprise',
    figureCode: 'Hình 2.2',
    title: 'Danh mục 16 sản phẩm & tồn kho On Hand',
    caption:
      'Danh mục 16 sản phẩm đồ uống, nguyên vật liệu và số lượng tồn kho (On Hand) trên phân hệ Tồn kho Odoo 20 Enterprise.',
    src: '/keynote/hkdn/odoo-2-2-inventory.png',
  },
  {
    id: 'odoo-2-3',
    group: 'odoo',
    groupLabel: 'Odoo 20 Enterprise',
    figureCode: 'Hình 2.3',
    title: '05 đơn mua hàng (tổng 2.222.000 ₫)',
    caption:
      'Quản lý Yêu cầu báo giá và 05 đơn mua hàng (P00002 – P00010, tổng 2.222.000 ₫, đúng hạn 100%) trên phân hệ Mua hàng.',
    src: '/keynote/hkdn/odoo-2-3-purchase.png',
  },
  {
    id: 'odoo-2-4',
    group: 'odoo',
    groupLabel: 'Odoo 20 Enterprise',
    figureCode: 'Hình 2.4',
    title: 'POS lên đơn & Z Report chốt ca 380.000 ₫',
    caption:
      'Giao diện lên đơn bán hàng tại quầy POS (trái) và biên lai chốt ca cuối ngày Z Report 380.000 ₫ ngày 18/11/2026 (phải).',
    src: '/keynote/hkdn/odoo-2-4-pos-zreport.png',
  },
  {
    id: 'odoo-2-5',
    group: 'odoo',
    groupLabel: 'Odoo 20 Enterprise',
    figureCode: 'Hình 2.5',
    title: 'Sơ đồ 10 bàn & 09 đơn POS đã thanh toán',
    caption:
      'Sơ đồ 10 bàn phục vụ (hỗ trợ QR Code), danh sách 09 đơn hàng đã thanh toán và màn hình điều khiển điểm bán POS.',
    src: '/keynote/hkdn/odoo-2-5-tables-orders.png',
  },
  {
    id: 'uth-5-1',
    group: 'field',
    groupLabel: 'Hoạt động thực địa UTH',
    figureCode: 'Hình 5.1',
    title: 'Nghiệp vụ Thư viện UTH (02/11/2026)',
    caption:
      'Quan sát và tiếp nhận hướng dẫn nghiệp vụ phần mềm VMICLIB tại quầy lưu hành Trung tâm Thông tin – Thư viện UTH.',
    src: '/keynote/hkdn/uth-5-1-library.jpg',
  },
  {
    id: 'uth-6-1',
    group: 'field',
    groupLabel: 'Hoạt động thực địa UTH',
    figureCode: 'Hình 6.1',
    title: 'Robot lễ tân OrionStar UTH (06/11/2026)',
    caption:
      'Thao tác kiểm thử khởi động, nhận diện khuôn mặt, cảm ứng và tra cứu thủ tục sinh viên bằng giọng nói trên Robot OrionStar UTH.',
    src: '/keynote/hkdn/uth-6-1-robot-orionstar.jpg',
  },
  {
    id: 'uth-7-1',
    group: 'field',
    groupLabel: 'Hoạt động thực địa UTH',
    figureCode: 'Hình 7.1',
    title: 'Đo tốc độ Wi-Fi CS1 (09/11/2026)',
    caption:
      'Kết quả đo FPT Speedtest (Download 71,0 Mbps, Upload 74,6 Mbps, Ping 8 ms) và cường độ tín hiệu các SSID Wi-Fi tại Dãy C & Dãy F — Cơ sở 1.',
    src: '/keynote/hkdn/uth-7-1-wifi-speedtest.png',
  },
];
