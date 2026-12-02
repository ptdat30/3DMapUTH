import { NextResponse } from 'next/server';
import { DEFAULT_GEMINI_MODEL, getGeminiApiKeyPool } from '@/lib/ai/gemini';
import { DEFAULT_GROQ_MODEL, getGroqApiKeyPool } from '@/lib/ai/groq';

// ============================================================================
// API Route: GET /api/health
// Kiểm tra tình trạng triển khai production, số lượng Groq & Gemini API Key trong pool
// và độ phủ bản đồ 2D/3D (không bao giờ trả về giá trị API Key bí mật).
// ============================================================================

export async function GET(request: Request) {
  const groqPoolSize = getGroqApiKeyPool(request).length;
  const geminiPoolSize = getGeminiApiKeyPool(request).length;
  const totalPoolSize = groqPoolSize + geminiPoolSize;

  return NextResponse.json({
    status: 'ok',
    service: '3DMapUTH',
    region: process.env.VERCEL_REGION ?? 'local',
    ai: {
      configured: totalPoolSize > 0,
      textPrimaryProvider: groqPoolSize > 0 ? 'groq' : geminiPoolSize > 0 ? 'gemini' : 'local',
      groq: {
        configured: groqPoolSize > 0,
        keyPoolSize: groqPoolSize,
        model: DEFAULT_GROQ_MODEL,
      },
      gemini: {
        configured: geminiPoolSize > 0,
        keyPoolSize: geminiPoolSize,
        model: DEFAULT_GEMINI_MODEL,
      },
      keyPoolSize: totalPoolSize,
      model: groqPoolSize > 0 ? DEFAULT_GROQ_MODEL : DEFAULT_GEMINI_MODEL,
      mode:
        groqPoolSize > 0 && geminiPoolSize > 0
          ? 'hybrid-groq-gemini'
          : groqPoolSize > 0
            ? 'groq-rotation'
            : geminiPoolSize > 0
              ? 'gemini-rotation'
              : 'local-fallback',
    },
    coverage: {
      cs1Buildings2D: ['toa_a', 'toa_b', 'toa_c', 'toa_d', 'toa_e', 'toa_f'],
      cs3Buildings2D: ['toa_k'],
      total2DBuildings: 7,
    },
    timestamp: new Date().toISOString(),
  });
}
