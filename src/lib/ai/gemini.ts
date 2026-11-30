import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { ZodError } from 'zod';

// ============================================================================
// Cấu hình kết nối Gemini 2.5 Flash qua Vercel AI SDK (@ai-sdk/google)
// Hỗ trợ đọc GEMINI_API_KEY hoặc GOOGLE_GENERATIVE_AI_API_KEY từ .env
// ============================================================================

export const DEFAULT_GEMINI_MODEL =
  process.env.GEMINI_MODEL?.trim() || 'gemini-3-flash-preview';

export function getGeminiApiKey(request?: Request): string | null {
  const envKey =
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() ||
    '';
  if (envKey && envKey !== 'YOUR_GEMINI_API_KEY') {
    return envKey;
  }

  const headerKey = request?.headers.get('x-gemini-api-key')?.trim() || '';
  if (headerKey && headerKey !== 'YOUR_GEMINI_API_KEY') {
    return headerKey;
  }

  return null;
}

export function isGeminiConfigured(request?: Request): boolean {
  return getGeminiApiKey(request) !== null;
}

export function getGeminiModel(modelId: string = DEFAULT_GEMINI_MODEL, request?: Request) {
  const apiKey = getGeminiApiKey(request);
  if (!apiKey) {
    throw new AiConfigError(
      'Chưa cấu hình GEMINI_API_KEY trên server. Bạn có thể bấm biểu tượng Chìa khóa để nhập API Key cá nhân (chỉ lưu trên trình duyệt) hoặc cấu hình GEMINI_API_KEY trong .env / Vercel.'
    );
  }
  const google = createGoogleGenerativeAI({ apiKey });
  return google(modelId);
}

export class AiConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AiConfigError';
  }
}

export interface AiRouteErrorPayload {
  error: string;
  code: 'MISSING_API_KEY' | 'VALIDATION_ERROR' | 'RATE_LIMIT' | 'AI_PROVIDER_ERROR';
  details?: string;
}

/**
 * Chuyển đổi mọi lỗi phát sinh trong API Route AI thành HTTP response chuẩn tiếng Việt,
 * đảm bảo ứng dụng không bao giờ crash khi thiếu API key hoặc vượt hạn mức.
 */
export function resolveAiRouteError(error: unknown): {
  status: number;
  body: AiRouteErrorPayload;
} {
  if (error instanceof AiConfigError) {
    return {
      status: 503,
      body: {
        code: 'MISSING_API_KEY',
        error: error.message,
      },
    };
  }

  if (error instanceof ZodError) {
    const firstIssue = error.issues[0];
    return {
      status: 400,
      body: {
        code: 'VALIDATION_ERROR',
        error: 'Dữ liệu đầu vào không hợp lệ.',
        details: firstIssue ? `${firstIssue.path.join('.')}: ${firstIssue.message}` : undefined,
      },
    };
  }

  const rawMsg = error instanceof Error ? error.message : String(error);
  const lower = rawMsg.toLowerCase();

  if (lower.includes('429') || lower.includes('quota') || lower.includes('rate limit') || lower.includes('resource_exhausted')) {
    return {
      status: 429,
      body: {
        code: 'RATE_LIMIT',
        error: 'Hệ thống AI Gemini đang chạm giới hạn lượt gọi (Rate Limit). Vui lòng thử lại sau ít giây.',
        details: rawMsg,
      },
    };
  }

  if (lower.includes('api key') || lower.includes('api_key_invalid') || lower.includes('permission_denied')) {
    return {
      status: 503,
      body: {
        code: 'MISSING_API_KEY',
        error: 'GEMINI_API_KEY không hợp lệ hoặc đã hết hạn. Vui lòng kiểm tra lại cấu hình .env.',
        details: rawMsg,
      },
    };
  }

  return {
    status: 500,
    body: {
      code: 'AI_PROVIDER_ERROR',
      error: 'Không thể kết nối tới trợ lý AI lúc này. Vui lòng thử lại sau.',
      details: rawMsg,
    },
  };
}
