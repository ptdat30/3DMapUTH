// ============================================================================
// Lưu trữ an toàn GEMINI_API_KEY cá nhân trên localStorage trình duyệt (BYOK)
// Giúp thành viên nhóm test local mà KHÔNG BAO GIỜ phải commit key lên GitHub.
// ============================================================================

const STORAGE_KEY = 'uth_3dmap_gemini_api_key';

export function getStoredGeminiKey(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(STORAGE_KEY)?.trim() ?? '';
  } catch {
    return '';
  }
}

export function setStoredGeminiKey(apiKey: string): void {
  if (typeof window === 'undefined') return;
  try {
    const trimmed = apiKey.trim();
    if (!trimmed) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, trimmed);
    }
  } catch {
    // Bỏ qua nếu trình duyệt chặn storage
  }
}

export function buildAiJsonHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const key = getStoredGeminiKey();
  if (key) {
    headers['x-gemini-api-key'] = key;
  }
  return headers;
}
