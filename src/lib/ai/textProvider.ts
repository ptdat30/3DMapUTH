import {
  buildGeminiThinkingOptions,
  createGeminiModelForKey,
  isGeminiConfigured,
  runWithGeminiKeyRotation,
} from '@/lib/ai/gemini';
import {
  buildGroqProviderOptions,
  createGroqModelForKey,
  isGroqConfigured,
  runWithGroqKeyRotation,
} from '@/lib/ai/groq';

export type TextAiProviderName = 'groq' | 'gemini';
export type TextAiModel =
  | ReturnType<typeof createGroqModelForKey>
  | ReturnType<typeof createGeminiModelForKey>;

export interface TextAiInvocationContext {
  model: TextAiModel;
  provider: TextAiProviderName;
  modelId: string;
  providerOptions:
    | ReturnType<typeof buildGroqProviderOptions>
    | ReturnType<typeof buildGeminiThinkingOptions>;
  recommendedMaxOutputTokens: number;
}

export function isAnyTextAiConfigured(request?: Request): boolean {
  return isGroqConfigured(request) || isGeminiConfigured(request);
}

/**
 * Bộ điều phối Multi-Provider cho các tác vụ Text / Tool-Calling / JSON:
 * - Ưu tiên Groq Cloud (tốc độ ~0.3s, hạn mức miễn phí lớn 6.000+ RPD across keys & models)
 *   để dành toàn bộ quota Gemini cho các tác vụ Thị giác (Quét ảnh, TKB, Bản vẽ 2D).
 * - Nếu người dùng chủ động nhập BYOK header `x-gemini-api-key` thì tôn trọng chạy Gemini trước.
 * - Nếu provider chính chạm giới hạn hoặc lỗi, tự động chuyển mượt sang provider dự phòng.
 */
export async function runWithTextAiFallback<T>(
  request: Request,
  executor: (ctx: TextAiInvocationContext) => Promise<T>
): Promise<{ result: T; provider: TextAiProviderName; modelId: string }> {
  const hasExplicitGeminiByok = Boolean(request.headers.get('x-gemini-api-key')?.trim());
  const hasGroq = isGroqConfigured(request);
  const hasGemini = isGeminiConfigured(request);

  const runGroq = async (): Promise<{ result: T; provider: TextAiProviderName; modelId: string }> => {
    let usedModelId = '';
    const result = await runWithGroqKeyRotation(request, (model, modelId) => {
      usedModelId = modelId;
      const isReasoningModel = modelId.startsWith('openai/gpt-oss');
      return executor({
        model,
        provider: 'groq',
        modelId,
        providerOptions: buildGroqProviderOptions(modelId),
        recommendedMaxOutputTokens: isReasoningModel ? 700 : 450,
      });
    });
    return { result, provider: 'groq', modelId: usedModelId };
  };

  const runGemini = async (): Promise<{ result: T; provider: TextAiProviderName; modelId: string }> => {
    let usedModelId = '';
    const result = await runWithGeminiKeyRotation(request, (model, modelId) => {
      usedModelId = modelId;
      return executor({
        model,
        provider: 'gemini',
        modelId,
        providerOptions: buildGeminiThinkingOptions(modelId),
        recommendedMaxOutputTokens: 450,
      });
    });
    return { result, provider: 'gemini', modelId: usedModelId };
  };

  const order: TextAiProviderName[] =
    hasExplicitGeminiByok || !hasGroq
      ? [
          ...(hasGemini ? (['gemini'] as const) : []),
          ...(hasGroq ? (['groq'] as const) : []),
        ]
      : [
          'groq',
          ...(hasGemini ? (['gemini'] as const) : []),
        ];

  let lastError: unknown = null;
  for (let i = 0; i < order.length; i += 1) {
    const provider = order[i];
    try {
      return provider === 'groq' ? await runGroq() : await runGemini();
    } catch (err: unknown) {
      lastError = err;
      if (i < order.length - 1) {
        console.warn(
          `[Text AI Failover] ${provider.toUpperCase()} không khả dụng — tự động chuyển sang ${order[i + 1].toUpperCase()}.`
        );
        continue;
      }
      throw err;
    }
  }

  throw lastError ?? new Error('Chưa cấu hình GROQ_API_KEYS hoặc GEMINI_API_KEY.');
}
