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
    chapter: '02 · Bài toán thực tế',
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
    id: 3,
    chapter: '03 · Mục tiêu & Phạm vi',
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
    id: 4,
    chapter: '04 · So sánh giải pháp',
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
    id: 5,
    chapter: '05 · Kiến trúc hệ thống',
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
    id: 6,
    chapter: '06 · Tối ưu hiệu năng',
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
    id: 7,
    chapter: '07 · Dẫn đường 3D → 2D',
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
    id: 8,
    chapter: '08 · Trợ lý AI',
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
    id: 9,
    chapter: '09 · Demo trực tiếp',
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
    id: 10,
    chapter: '10 · Kiểm thử & Hiệu năng',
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
    id: 11,
    chapter: '11 · Kết luận & Hướng phát triển',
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
    id: 12,
    chapter: '12 · Cảm ơn & Q&A',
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
