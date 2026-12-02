import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { ZodError } from 'zod';

// ============================================================================
// Cấu hình kết nối Gemini qua Vercel AI SDK (@ai-sdk/google)
// Hỗ trợ xoay vòng nhiều API Key + tự động hạ tầng Model Cascade:
//   gemini-3.5-flash-lite -> gemini-3.1-flash-lite -> gemini-flash-lite-latest
// giúp tối ưu hạn mức miễn phí, tốc độ phản hồi cực nhanh và tránh lỗi 429/503.
// ============================================================================

export const DEFAULT_GEMINI_MODEL =
  process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';

export const GEMINI_FALLBACK_MODELS: readonly string[] = Array.from(
  new Set([
    DEFAULT_GEMINI_MODEL,
    'gemini-3.5-flash-lite',
    'gemini-3.1-flash-lite',
    'gemini-flash-lite-latest',
  ])
);

/**
 * Tạo providerOptions tối ưu tắt/giảm thinking token đúng chuẩn cho từng dòng model Gemini:
 * - gemini-2.5-flash: tắt thinking (thinkingBudget: 0) để giảm độ trễ & tiết kiệm token tối đa.
 * - gemini-2.5-flash-lite: mặc định đã tắt thinking, không cần truyền thinkingConfig.
 * - gemini-3-*: dùng thinkingLevel: 'minimal'.
 */
export function buildGeminiThinkingOptions(modelId: string) {
  if (modelId.startsWith('gemini-2.5-flash') && !modelId.includes('lite')) {
    return {
      google: {
        thinkingConfig: {
          thinkingBudget: 0,
        },
      },
    };
  }
  if (modelId.startsWith('gemini-3')) {
    return {
      google: {
        thinkingConfig: {
          thinkingLevel: 'minimal' as const,
        },
      },
    };
  }
  return undefined;
}

const KEY_COOLDOWN_MS = 60_000; // Tạm nghỉ 60s đối với cặp (model, key) vừa chạm rate-limit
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
    lower.includes('404') ||
    lower.includes('quota') ||
    lower.includes('rate limit') ||
    lower.includes('resource_exhausted') ||
    lower.includes('overloaded') ||
    lower.includes('high demand') ||
    lower.includes('unavailable') ||
    lower.includes('no longer available') ||
    lower.includes('not found') ||
    lower.includes('deprecated') ||
    lower.includes('api key') ||
    lower.includes('api_key_invalid') ||
    lower.includes('permission_denied') ||
    lower.includes('billing')
  );
}

/**
 * Sắp xếp thứ tự thử (model, key) thông minh:
 * 1. Ưu tiên model chính với các key khỏe mạnh (Round-Robin).
 * 2. Khi tất cả key của model chính chạm quota, tự động hạ tầng sang model nhẹ hơn (Model Cascade).
 */
function buildOrderedAttempts(
  pool: string[],
  models: readonly string[]
): Array<{ modelId: string; key: string; cacheKey: string }> {
  const now = Date.now();
  const healthy: Array<{ modelId: string; key: string; cacheKey: string }> = [];
  const cooling: Array<{ modelId: string; key: string; cacheKey: string }> = [];

  for (const modelId of models) {
    const modelHealthy: Array<{ modelId: string; key: string; cacheKey: string }> = [];
    for (const key of pool) {
      const cacheKey = `${modelId}:${key}`;
      const until = keyCooldownUntil.get(cacheKey) ?? 0;
      const entry = { modelId, key, cacheKey };
      if (until > now) cooling.push(entry);
      else modelHealthy.push(entry);
    }

    if (modelHealthy.length > 1) {
      const start = roundRobinCursor % modelHealthy.length;
      roundRobinCursor = (roundRobinCursor + 1) % modelHealthy.length;
      healthy.push(...modelHealthy.slice(start), ...modelHealthy.slice(0, start));
    } else {
      healthy.push(...modelHealthy);
    }
  }

  return [...healthy, ...cooling];
}

/**
 * Thực thi tác vụ gọi Gemini với cơ chế xoay vòng Key + tự động hạ tầng Model Cascade.
 * Khi 1 key hết quota (429/RESOURCE_EXHAUSTED), tự chuyển sang key kế tiếp;
 * nếu toàn bộ key hết quota ở gemini-2.5-flash, tự động chuyển sang gemini-2.5-flash-lite.
 */
export async function runWithGeminiKeyRotation<T>(
  request: Request,
  executor: (model: ReturnType<typeof createGeminiModelForKey>, modelId: string) => Promise<T>,
  modelId?: string
): Promise<T> {
  const pool = getGeminiApiKeyPool(request);
  if (pool.length === 0) {
    throw new AiConfigError(
      'Chưa cấu hình GEMINI_API_KEY trên server. Bạn có thể bấm biểu tượng Chìa khóa để nhập API Key cá nhân hoặc cấu hình GEMINI_API_KEYS trong .env / Vercel.'
    );
  }

  const candidateModels = modelId
    ? Array.from(new Set([modelId, ...GEMINI_FALLBACK_MODELS]))
    : GEMINI_FALLBACK_MODELS;
  const attempts = buildOrderedAttempts(pool, candidateModels);
  let lastError: unknown = null;

  for (let i = 0; i < attempts.length; i += 1) {
    const { modelId: activeModelId, key, cacheKey } = attempts[i];
    try {
      const model = createGeminiModelForKey(key, activeModelId);
      const result = await executor(model, activeModelId);
      keyCooldownUntil.delete(cacheKey);
      return result;
    } catch (err: unknown) {
      lastError = err;
      const canRotate = isRotatableProviderError(err) && i < attempts.length - 1;
      if (canRotate) {
        keyCooldownUntil.set(cacheKey, Date.now() + KEY_COOLDOWN_MS);
        console.warn(
          `[Gemini Cascade] ${activeModelId} (#${i + 1}/${attempts.length}) chạm giới hạn/lỗi tạm thời — tự chuyển sang key/model kế tiếp.`
        );
        continue;
      }
      throw err;
    }
  }

  throw lastError ?? new Error('Toàn bộ Gemini API Key & Model trong pool đều đang quá tải.');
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
