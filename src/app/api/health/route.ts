import { NextResponse } from 'next/server';
import { DEFAULT_GEMINI_MODEL, getGeminiApiKeyPool } from '@/lib/ai/gemini';

// ============================================================================
// API Route: GET /api/health
// Kiểm tra tình trạng triển khai production, số lượng Gemini API Key trong pool
// và độ phủ bản đồ 2D/3D (không bao giờ trả về giá trị API Key bí mật).
// ============================================================================

export async function GET(request: Request) {
  const poolSize = getGeminiApiKeyPool(request).length;

  return NextResponse.json({
    status: 'ok',
    service: '3DMapUTH',
    region: process.env.VERCEL_REGION ?? 'local',
    ai: {
      configured: poolSize > 0,
      keyPoolSize: poolSize,
      model: DEFAULT_GEMINI_MODEL,
      mode: poolSize > 0 ? 'gemini-rotation' : 'local-fallback',
    },
    coverage: {
      cs1Buildings2D: ['toa_a', 'toa_b', 'toa_c', 'toa_d', 'toa_e', 'toa_f'],
      cs3Buildings2D: ['toa_k'],
      total2DBuildings: 7,
    },
    timestamp: new Date().toISOString(),
  });
}
