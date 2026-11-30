import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { ZodError } from 'zod';

// ============================================================================
// Cấu hình kết nối Gemini 3 Flash qua Vercel AI SDK (@ai-sdk/google)
// Hỗ trợ xoay vòng nhiều API Key (Round-Robin + Cooldown + Tự động Failover)
// khi 1 key chạm giới hạn token / Rate Limit (429 / RESOURCE_EXHAUSTED).
// ============================================================================

export const DEFAULT_GEMINI_MODEL =
  process.env.GEMINI_MODEL?.trim() || 'gemini-3-flash-preview';

const KEY_COOLDOWN_MS = 60_000; // Tạm nghỉ 60s đối với key vừa hết quota / rate-limit
const keyCooldownUntil = new Map<string, number>();
let roundRobinCursor = 0;

function isValidKeyToken(raw: string): boolean {
  const token = raw.trim();
  return (
    token.length > 10 &&
    !token.startsWith('YOUR_') &&
    !token.startsWith('KEY_')
  );
}

function splitKeyList(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(/[\s,;]+/)
    .map((k) => k.trim())
    .filter(isValidKeyToken);
}

/**
 * Thu thập toàn bộ danh sách Gemini API Key hợp lệ (khử trùng lặp):
 * - Header x-gemini-api-key (BYOK của thành viên nhóm)
 * - GEMINI_API_KEYS (danh sách nhiều key phân tách dấu phẩy trong .env / Vercel)
 * - GEMINI_API_KEY, GEMINI_API_KEY_1..5, GOOGLE_GENERATIVE_AI_API_KEY
 */
export function getGeminiApiKeyPool(request?: Request): string[] {
  const candidates: string[] = [
    ...splitKeyList(request?.headers.get('x-gemini-api-key') ?? undefined),
    ...splitKeyList(process.env.GEMINI_API_KEYS),
    ...splitKeyList(process.env.GEMINI_API_KEY),
    ...splitKeyList(process.env.GEMINI_API_KEY_1),
    ...splitKeyList(process.env.GEMINI_API_KEY_2),
    ...splitKeyList(process.env.GEMINI_API_KEY_3),
    ...splitKeyList(process.env.GEMINI_API_KEY_4),
    ...splitKeyList(process.env.GEMINI_API_KEY_5),
    ...splitKeyList(process.env.GOOGLE_GENERATIVE_AI_API_KEY),
  ];

  // Khử trùng lặp giữ nguyên thứ tự
  return Array.from(new Set(candidates));
}

export function getGeminiApiKey(request?: Request): string | null {
  const pool = getGeminiApiKeyPool(request);
  return pool[0] ?? null;
}

export function isGeminiConfigured(request?: Request): boolean {
  return getGeminiApiKeyPool(request).length > 0;
}

export function createGeminiModelForKey(
  apiKey: string,
  modelId: string = DEFAULT_GEMINI_MODEL
) {
  const google = createGoogleGenerativeAI({ apiKey });
  return google(modelId);
}

export function getGeminiModel(modelId: string = DEFAULT_GEMINI_MODEL, request?: Request) {
  const apiKey = getGeminiApiKey(request);
  if (!apiKey) {
    throw new AiConfigError(
      'Chưa cấu hình GEMINI_API_KEY trên server. Bạn có thể bấm biểu tượng Chìa khóa để nhập API Key cá nhân (chỉ lưu trên trình duyệt) hoặc cấu hình GEMINI_API_KEYS trong .env / Vercel.'
    );
  }
  return createGeminiModelForKey(apiKey, modelId);
}

function isRotatableProviderError(error: unknown): boolean {
  const rawMsg = error instanceof Error ? error.message : String(error);
  const lower = rawMsg.toLowerCase();
  return (
    lower.includes('429') ||
    lower.includes('503') ||
    lower.includes('quota') ||
    lower.includes('rate limit') ||
    lower.includes('resource_exhausted') ||
    lower.includes('overloaded') ||
    lower.includes('api key') ||
    lower.includes('api_key_invalid') ||
    lower.includes('permission_denied') ||
    lower.includes('billing')
  );
}

/**
 * Sắp xếp thứ tự thử key thông minh:
 * 1. Ưu tiên các key khỏe mạnh (không trong thời gian cooldown), xoay vòng Round-Robin.
 * 2. Xếp các key đang cooldown ra cuối danh sách (vẫn thử lại nếu tất cả đều cooldown).
 */
function buildOrderedKeyAttemptList(pool: string[]): string[] {
  if (pool.length <= 1) return pool;

  const now = Date.now();
  const healthy: string[] = [];
  const cooling: string[] = [];

  for (const key of pool) {
    const until = keyCooldownUntil.get(key) ?? 0;
    if (until > now) {
      cooling.push(key);
    } else {
      healthy.push(key);
    }
  }

  if (healthy.length > 1) {
    const start = roundRobinCursor % healthy.length;
    roundRobinCursor = (roundRobinCursor + 1) % healthy.length;
    const rotated = [...healthy.slice(start), ...healthy.slice(0, start)];
    return [...rotated, ...cooling];
  }

  return [...healthy, ...cooling];
}

/**
 * Thực thi tác vụ gọi Gemini với cơ chế xoay vòng & tự động chuyển key (Failover).
 * Khi 1 key hết token/quota (429/RESOURCE_EXHAUSTED) hoặc lỗi tạm thời,
 * hệ thống đánh dấu cooldown 60s cho key đó và lập tức thử key kế tiếp.
 */
export async function runWithGeminiKeyRotation<T>(
  request: Request,
  executor: (model: ReturnType<typeof createGeminiModelForKey>) => Promise<T>,
  modelId: string = DEFAULT_GEMINI_MODEL
): Promise<T> {
  const pool = getGeminiApiKeyPool(request);
  if (pool.length === 0) {
    throw new AiConfigError(
      'Chưa cấu hình GEMINI_API_KEY trên server. Bạn có thể bấm biểu tượng Chìa khóa để nhập API Key cá nhân hoặc cấu hình GEMINI_API_KEYS trong .env / Vercel.'
    );
  }

  const orderedKeys = buildOrderedKeyAttemptList(pool);
  let lastError: unknown = null;

  for (let i = 0; i < orderedKeys.length; i += 1) {
    const key = orderedKeys[i];
    try {
      const model = createGeminiModelForKey(key, modelId);
      const result = await executor(model);
      // Thành công -> xóa cooldown nếu có
      keyCooldownUntil.delete(key);
      return result;
    } catch (err: unknown) {
      lastError = err;
      const canRotate = isRotatableProviderError(err) && i < orderedKeys.length - 1;
      if (canRotate) {
        keyCooldownUntil.set(key, Date.now() + KEY_COOLDOWN_MS);
        console.warn(
          `[Gemini Rotation] Key #${i + 1}/${orderedKeys.length} chạm giới hạn/lỗi tạm thời — tự động chuyển sang key kế tiếp.`
        );
        continue;
      }
      throw err;
    }
  }

  throw lastError ?? new Error('Toàn bộ Gemini API Key trong pool đều đang quá tải.');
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

  if (
    lower.includes('429') ||
    lower.includes('quota') ||
    lower.includes('rate limit') ||
    lower.includes('resource_exhausted')
  ) {
    return {
      status: 429,
      body: {
        code: 'RATE_LIMIT',
        error:
          'Tất cả các API Key Gemini hiện đang chạm giới hạn lượt gọi (Rate Limit). Vui lòng thử lại sau ít giây.',
        details: rawMsg,
      },
    };
  }

  if (
    lower.includes('api key') ||
    lower.includes('api_key_invalid') ||
    lower.includes('permission_denied')
  ) {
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
