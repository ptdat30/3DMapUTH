export interface KeynoteSlideSpec {
  id: number;
  chapter: string;
  shortTitle: string;
  camPos: [number, number, number];
  target: [number, number, number];
  fov: number;
  lighting: 'night' | 'alert' | 'scan' | 'dawn';
  backdropDim: number;
}

export interface AiLaserPreset {
  id: string;
  prompt: string;
  roomCode: string;
  roomName: string;
  response: string;
  targetPos: [number, number, number];
  camPos: [number, number, number];
}

export interface TechStackNode {
  id: string;
  name: string;
  category: string;
  reason: string;
}

export const KEYNOTE_SLIDES: KeynoteSlideSpec[] = [
  {
    id: 1,
    chapter: '01 · HERO ESTABLISHING',
    shortTitle: '3DMapUTH · Hero 3D',
    camPos: [4.8, 2.15, 5.45],
    target: [0, 0.25, 0],
    fov: 35,
    lighting: 'night',
    backdropDim: 0.08,
  },
  {
    id: 2,
    chapter: '02 · PAIN POINTS',
    shortTitle: 'Đặt vấn đề · Wireframe',
    camPos: [-4.5, 2.45, 4.9],
    target: [0, 0.35, 0],
    fov: 36,
    lighting: 'alert',
    backdropDim: 0.16,
  },
  {
    id: 3,
    chapter: '03 · SCAN & SOLIDIFY',
    shortTitle: 'Mục tiêu & Phạm vi',
    camPos: [0.4, 6.2, 6.6],
    target: [0, 0.1, 0],
    fov: 38,
    lighting: 'scan',
    backdropDim: 0.12,
  },
  {
    id: 4,
    chapter: '04 · BENCHMARK',
    shortTitle: 'So sánh giải pháp',
    camPos: [-5.8, 2.3, 5.2],
    target: [-1.4, 0.2, 0],
    fov: 36,
    lighting: 'night',
    backdropDim: 0.45,
  },
  {
    id: 5,
    chapter: '05 · 3D NODE GRAPH',
    shortTitle: 'Kiến trúc hệ thống',
    camPos: [0.0, 2.8, 6.8],
    target: [0, 0.45, 0],
    fov: 38,
    lighting: 'scan',
    backdropDim: 0.14,
  },
  {
    id: 6,
    chapter: '06 · TECH ORBITAL',
    shortTitle: 'Công nghệ sử dụng',
    camPos: [5.4, 2.9, 5.1],
    target: [0, 0.3, 0],
    fov: 36,
    lighting: 'night',
    backdropDim: 0.42,
  },
  {
    id: 7,
    chapter: '07 · 3D → 2D MORPH',
    shortTitle: 'Dẫn đường 3D → 2D',
    camPos: [2.25, 1.95, 3.65],
    target: [0.0, 0.1, 0.35],
    fov: 34,
    lighting: 'scan',
    backdropDim: 0.08,
  },
  {
    id: 8,
    chapter: '08 · SPATIAL AI LASER',
    shortTitle: 'Trợ lý AI không gian',
    camPos: [3.6, 2.6, 4.3],
    target: [0.2, 0.45, 0.1],
    fov: 35,
    lighting: 'night',
    backdropDim: 0.1,
  },
  {
    id: 9,
    chapter: '09 · LIVE DEMO',
    shortTitle: 'Demo sản phẩm trực tiếp',
    camPos: [0, 3.4, 7.6],
    target: [0, 0.2, 0],
    fov: 36,
    lighting: 'night',
    backdropDim: 0.62,
  },
  {
    id: 10,
    chapter: '10 · TELEMETRY HUD',
    shortTitle: 'Kiểm thử & Hiệu năng',
    camPos: [-4.6, 2.2, 5.2],
    target: [0.4, 0.35, 0],
    fov: 35,
    lighting: 'scan',
    backdropDim: 0.28,
  },
  {
    id: 11,
    chapter: '11 · GOLDEN DAWN',
    shortTitle: 'Kết luận & Lộ trình',
    camPos: [4.9, 2.35, 5.0],
    target: [0, 0.2, 0],
    fov: 35,
    lighting: 'dawn',
    backdropDim: 0.18,
  },
  {
    id: 12,
    chapter: '12 · Q&A · LIVE QR',
    shortTitle: 'Cảm ơn & Trải nghiệm',
    camPos: [5.4, 2.4, 5.9],
    target: [-0.45, 0.25, 0],
    fov: 36,
    lighting: 'night',
    backdropDim: 0.22,
  },
];

export const AI_LASER_PRESETS: AiLaserPreset[] = [
  {
    id: 'a204',
    prompt: 'Tìm phòng A204 gần nhất',
    roomCode: 'A204',
    roomName: 'Phòng Giảng đường A204 · Tầng 2 cánh Đông',
    response:
      'Đã định vị A204 (Tòa A · Tầng 2). Gợi ý đi Cổng 2 → Cầu thang CT5 (42m · ~1 phút).',
    targetPos: [1.18, 0.42, 0.34],
    camPos: [2.85, 2.05, 3.35],
  },
  {
    id: 'a001a',
    prompt: 'Chỉ đường tới Tuyển sinh A001A',
    roomCode: 'A001A',
    roomName: 'Trung tâm Tư vấn Tuyển sinh A001A · Tầng Trệt',
    response:
      'Đã khóa mục tiêu A001A ngay Sảnh chính Tòa A. Vào thẳng Cổng 1 (18m · ~25 giây).',
    targetPos: [-0.08, 0.28, 0.56],
    camPos: [1.65, 1.75, 3.3],
  },
];

export const TECH_STACK_ORBITAL: TechStackNode[] = [
  {
    id: 'nextjs',
    name: 'Next.js 16 + React 19',
    category: 'CORE FRAMEWORK',
    reason: 'Lazy-load 26 phân hệ nặng (ssr: false) & 22 Serverless API siêu nhanh.',
  },
  {
    id: 'threejs',
    name: 'Three.js + R3F + Drei',
    category: '3D ENGINE',
    reason: 'Kết xuất 23 mô hình .glb ở 60fps với selective Bloom & ACESFilmic.',
  },
  {
    id: 'gltf',
    name: 'glTF-Transform (Draco)',
    category: '3D PIPELINE',
    reason: 'Nén 6 tòa CS1 từ 449.6 MB xuống chỉ còn ~4.0 MB (-99.1% payload).',
  },
  {
    id: 'zustand',
    name: '6 Atomic Zustand Stores',
    category: 'STATE ENGINE',
    reason: 'Cách ly hoàn toàn UI tìm kiếm/HUD khỏi vòng lặp render WebGL.',
  },
  {
    id: 'ai',
    name: 'Groq + Gemini 6-Key Pool',
    category: 'HYBRID AI',
    reason: '0-Token Fast-Path (<15ms), Tool Calling Swarm & OCR chống rate-limit.',
  },
  {
    id: 'prisma',
    name: 'Aiven PostgreSQL + Prisma',
    category: 'SPATIAL DB',
    reason: '7 thực thể ghép tuyến 2 chặng O(Q+R) kèm Auto-Fallback 0ms downtime.',
  },
];

export const PAIN_PINS: Array<{
  id: string;
  position: [number, number, number];
  code: string;
  label: string;
  detail: string;
}> = [
  {
    id: 'p1',
    position: [-1.85, 0.62, 0.95],
    code: '01 · GPS ±25m',
    label: 'Suy giảm tín hiệu hành lang',
    detail: 'Mất hoàn toàn thông tin tầng khi vào tòa nhà.',
  },
  {
    id: 'p2',
    position: [0.45, 1.35, -0.55],
    code: '02 · 11 Tòa / 300 Phòng',
    label: 'Cấu trúc nhiều cánh chữ L',
    detail: 'Tân sinh viên dễ mất 10–15 phút tìm đúng lớp.',
  },
  {
    id: 'p3',
    position: [1.95, 0.65, 0.7],
    code: '03 · Cổng sai cánh',
    label: 'Bản đồ tĩnh không chọn cổng',
    detail: 'Google Maps chỉ ghim 1 tâm thay vì 12 cổng CS1.',
  },
];
