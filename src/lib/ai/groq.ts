import { createGroq } from '@ai-sdk/groq';
import { AiConfigError } from '@/lib/ai/gemini';

// ============================================================================
// Cấu hình kết nối Groq Cloud qua Vercel AI SDK (@ai-sdk/groq)
// Hỗ trợ xoay vòng nhiều API Key + tự động hạ tầng Model Cascade:
//   qwen/qwen3.8-27b -> openai/gpt-oss-120b -> openai/gpt-oss-20b
// Mỗi model đạt 1.000 RPD/key => 2 key = ~6.000 lượt gọi miễn phí/ngày!
// ============================================================================

export const DEFAULT_GROQ_MODEL =
  process.env.GROQ_MODEL?.trim() || 'qwen/qwen3.8-27b';

export const GROQ_FALLBACK_MODELS: readonly string[] = Array.from(
  new Set([
    DEFAULT_GROQ_MODEL,
    'qwen/qwen3.8-27b',
    'openai/gpt-oss-120b',
    'openai/gpt-oss-20b',
  ])
);

const KEY_COOLDOWN_MS = 60_000;
const keyCooldownUntil = new Map<string, number>();
let roundRobinCursor = 0;

function isValidGroqKeyToken(raw: string): boolean {
  const token = raw.trim();
  return (
    token.length > 15 &&
    !token.startsWith('YOUR_') &&
    !token.startsWith('KEY_')
  );
}

function splitKeyList(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(/[\s,;]+/)
    .map((k) => k.trim())
    .filter(isValidGroqKeyToken);
}

/**
 * Thu thập toàn bộ Groq API Key hợp lệ (khử trùng lặp):
 * - Header x-groq-api-key (BYOK)
 * - GROQ_API_KEYS (danh sách nhiều key cách nhau dấu phẩy)
 * - GROQ_API_KEY, GROQ_API_KEY_1..5
 */
export function getGroqApiKeyPool(request?: Request): string[] {
  const candidates: string[] = [
    ...splitKeyList(request?.headers.get('x-groq-api-key') ?? undefined),
    ...splitKeyList(process.env.GROQ_API_KEYS),
    ...splitKeyList(process.env.GROQ_API_KEY),
    ...splitKeyList(process.env.GROQ_API_KEY_1),
    ...splitKeyList(process.env.GROQ_API_KEY_2),
    ...splitKeyList(process.env.GROQ_API_KEY_3),
    ...splitKeyList(process.env.GROQ_API_KEY_4),
    ...splitKeyList(process.env.GROQ_API_KEY_5),
  ];

  return Array.from(new Set(candidates));
}

export function isGroqConfigured(request?: Request): boolean {
  return getGroqApiKeyPool(request).length > 0;
}

export function createGroqModelForKey(
  apiKey: string,
  modelId: string = DEFAULT_GROQ_MODEL
) {
  const groq = createGroq({ apiKey });
  return groq(modelId);
}

/**
 * Cấu hình tối ưu reasoningEffort cho từng dòng model Groq:
 * - qwen/*: tắt reasoning ('none') -> phản hồi tiếng Việt tức thì, 0 lãng phí token.
 * - openai/gpt-oss-*: đặt 'low' để tránh tiêu tốn hết maxOutputTokens cho suy nghĩ nội bộ.
 */
export function buildGroqProviderOptions(modelId: string) {
  if (modelId.startsWith('qwen/')) {
    return {
      groq: {
        reasoningEffort: 'none' as const,
      },
    };
  }
  if (modelId.startsWith('openai/gpt-oss')) {
    return {
      groq: {
        reasoningEffort: 'low' as const,
      },
    };
  }
  return undefined;
}

function isRotatableGroqError(error: unknown): boolean {
  const rawMsg = error instanceof Error ? error.message : String(error);
  const lower = rawMsg.toLowerCase();
  return (
    lower.includes('429') ||
    lower.includes('503') ||
    lower.includes('502') ||
    lower.includes('404') ||
    lower.includes('413') ||
    lower.includes('rate limit') ||
    lower.includes('rate_limit') ||
    lower.includes('tokens per minute') ||
    lower.includes('requests per day') ||
    lower.includes('quota') ||
    lower.includes('overloaded') ||
    lower.includes('unavailable') ||
    lower.includes('decommissioned') ||
    lower.includes('not found') ||
    lower.includes('invalid_api_key') ||
    lower.includes('authentication') ||
    lower.includes('tool_use_failed') ||
    lower.includes('failed_generation')
  );
}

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
      const cacheKey = `groq:${modelId}:${key}`;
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
 * Thực thi tác vụ Groq với cơ chế xoay vòng Key + tự động hạ tầng Model Cascade.
 */
export async function runWithGroqKeyRotation<T>(
  request: Request,
  executor: (model: ReturnType<typeof createGroqModelForKey>, modelId: string) => Promise<T>,
  modelId?: string
): Promise<T> {
  const pool = getGroqApiKeyPool(request);
  if (pool.length === 0) {
    throw new AiConfigError('Chưa cấu hình GROQ_API_KEYS trên server.');
  }

  const candidateModels = modelId
    ? Array.from(new Set([modelId, ...GROQ_FALLBACK_MODELS]))
    : GROQ_FALLBACK_MODELS;
  const attempts = buildOrderedAttempts(pool, candidateModels);
  let lastError: unknown = null;

  for (let i = 0; i < attempts.length; i += 1) {
    const { modelId: activeModelId, key, cacheKey } = attempts[i];
    try {
      const model = createGroqModelForKey(key, activeModelId);
      const result = await executor(model, activeModelId);
      keyCooldownUntil.delete(cacheKey);
      return result;
    } catch (err: unknown) {
      lastError = err;
      const canRotate = isRotatableGroqError(err) && i < attempts.length - 1;
      if (canRotate) {
        keyCooldownUntil.set(cacheKey, Date.now() + KEY_COOLDOWN_MS);
        console.warn(
          `[Groq Cascade] ${activeModelId} (#${i + 1}/${attempts.length}) chạm giới hạn/lỗi tạm thời — tự chuyển sang key/model kế tiếp.`
        );
        continue;
      }
      throw err;
    }
  }

  throw lastError ?? new Error('Toàn bộ Groq API Key & Model trong pool đều đang quá tải.');
}
