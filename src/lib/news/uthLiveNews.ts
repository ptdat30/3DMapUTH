import { createHash } from 'node:crypto';
import { readAdminStore } from '@/lib/admin/storage';
import type {
  UthLiveNewsResponse,
  UthNewsCategory,
  UthNewsItem,
  UthNewsSourceKind,
} from '@/types/news';

const CACHE_TTL_MS = 15 * 60 * 1000; // Auto-refresh every 15 minutes from official Portal UTH
const PORTAL_API_BASE = 'https://portal.ut.edu.vn/api/v1';

const PORTAL_CATEGORIES = [
  { id: 368, label: 'Thông báo chung', size: 10, priority: 1 },
  { id: 418, label: 'CTCT - QL Sinh viên', size: 4, priority: 2 },
  { id: 419, label: 'Thông tin đào tạo', size: 4, priority: 3 },
] as const;

interface PortalNotificationDto {
  id: number;
  tieuDe: string;
  ngayHienThi?: string | null;
  hinhDaiDien?: string | null;
}

interface PortalNotificationResponse {
  body?: {
    content?: PortalNotificationDto[];
  };
}

const globalForNewsCache = globalThis as unknown as {
  uthLiveNewsCache?: {
    payload: UthLiveNewsResponse;
    expiresAt: number;
  };
};

const GENERIC_STUB_TITLES = new Set([
  'portal uth',
  'trang chủ uth',
  'đại học giao thông vận tải tp hcm',
  'tuyển sinh uth - đại học giao thông vận tải tp.hcm',
  'phòng đào tạo - trường đại học giao thông vận tải tp. hcm',
]);

function decodeXmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function classifyCategory(text: string): UthNewsCategory {
  const low = text.toLowerCase();
  if (
    low.includes('học bổng') ||
    low.includes('miễn giảm') ||
    low.includes('tiếp sức') ||
    low.includes('tài trợ')
  ) {
    return 'hoc_bong';
  }
  if (
    low.includes('tuyển sinh') ||
    low.includes('xét tuyển') ||
    low.includes('điểm chuẩn') ||
    low.includes('nhập học') ||
    low.includes('thạc sĩ')
  ) {
    return 'tuyen_sinh';
  }
  if (
    low.includes('học phần') ||
    low.includes('lịch thi') ||
    low.includes('học phí') ||
    low.includes('đào tạo') ||
    low.includes('tốt nghiệp') ||
    low.includes('bảo hiểm') ||
    low.includes('bhyt') ||
    low.includes('khám sức khỏe') ||
    low.includes('chứng chỉ') ||
    low.includes('tiếng anh')
  ) {
    return 'hoc_vu';
  }
  if (
    low.includes('hội thảo') ||
    low.includes('ngày hội') ||
    low.includes('cuộc thi') ||
    low.includes('giải') ||
    low.includes('sự kiện') ||
    low.includes('clb') ||
    low.includes('kết nối')
  ) {
    return 'su_kien';
  }
  return 'tin_truong';
}

function formatViDateLabel(rawDate?: string | null): string {
  if (!rawDate) return 'Mới cập nhật';
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return rawDate.slice(0, 24);
  const dd = String(parsed.getDate()).padStart(2, '0');
  const mm = String(parsed.getMonth() + 1).padStart(2, '0');
  const yyyy = parsed.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function isWithinRecentDays(rawDate?: string | null, days = 21): boolean {
  if (!rawDate) return false;
  const ts = Date.parse(rawDate);
  if (!Number.isFinite(ts)) return false;
  return Date.now() - ts <= days * 24 * 3600 * 1000 && ts <= Date.now() + 2 * 24 * 3600 * 1000;
}

function buildPortalSummary(title: string, categoryLabel: string): string {
  const low = title.toLowerCase();
  if (low.includes('bảo hiểm') || low.includes('bhyt')) {
    return `Thông báo quan trọng (${categoryLabel}) về Bảo hiểm Y tế sinh viên. Bấm xem chi tiết trên Portal UTH để nắm rõ hạn đóng và hồ sơ.`;
  }
  if (low.includes('khám sức khỏe')) {
    return `Thông báo (${categoryLabel}) về đăng ký lịch khám sức khỏe sinh viên UTH. Bấm xem chi tiết để theo dõi thời gian và địa điểm.`;
  }
  if (low.includes('chứng chỉ') || low.includes('tiếng anh') || low.includes('tin học')) {
    return `Thông báo (${categoryLabel}) về chuẩn đầu ra / đánh giá năng lực Tiếng Anh & Tin học tại UTH.`;
  }
  if (low.includes('học bổng')) {
    return `Thông báo (${categoryLabel}) về chương trình xét học bổng & hỗ trợ sinh viên UTH.`;
  }
  return `Thông báo chính thức từ mục ${categoryLabel} trên cổng sinh viên portal.ut.edu.vn.`;
}

/**
 * Source 1 (TOP PRIORITY): Official public Portal UTH notifications API
 * Prioritizes categoryId=368 ("Thông báo chung") first, followed by 418 (CTCT-QLSV) & 419 (Đào tạo).
 */
async function fetchOfficialPortalUthNotifications(): Promise<UthNewsItem[]> {
  const results = await Promise.all(
    PORTAL_CATEGORIES.map(async (cat) => {
      try {
        const url = `${PORTAL_API_BASE}/notification?categoryId=${cat.id}&page=1&size=${cat.size}`;
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
        const res = await fetch(url, {
          signal: controller.signal,
          headers: { Accept: 'application/json' },
          cache: 'no-store',
        });
        clearTimeout(timer);
        if (!res.ok) return [] as Array<{ priority: number; item: UthNewsItem }>;

        const json = (await res.json()) as PortalNotificationResponse;
        const rows = Array.isArray(json.body?.content) ? json.body.content : [];

        return rows
          .filter((row) => row && row.id && row.tieuDe)
          .map((row) => {
            const title = row.tieuDe.trim();
            const iso = row.ngayHienThi ?? undefined;
            const item: UthNewsItem = {
              id: `portal_${cat.id}_${row.id}`,
              title,
              summary: buildPortalSummary(title, cat.label),
              url: `https://portal.ut.edu.vn/newfeeds/${cat.id}/${row.id}`,
              sourceName: `${cat.label} · Portal UTH`,
              sourceKind: 'uth_portal',
              category: classifyCategory(title),
              publishedAt: iso,
              publishedLabel: formatViDateLabel(iso),
              isNew: isWithinRecentDays(iso, 21),
              portalCategoryId: cat.id,
            };
            return { priority: cat.priority, item };
          });
      } catch {
        return [] as Array<{ priority: number; item: UthNewsItem }>;
      }
    })
  );

  // Deduplicate keeping highest priority category (368 "Thông báo chung" always wins!)
  const seen = new Set<string>();
  const flat = results.flat().sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    return (b.item.publishedAt ?? '').localeCompare(a.item.publishedAt ?? '');
  });

  const unique: UthNewsItem[] = [];
  for (const entry of flat) {
    const key = entry.item.title.toLowerCase().slice(0, 64);
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(entry.item);
  }

  return unique.slice(0, 14);
}

/**
 * Source 2: Pinned announcements created by UTH Admins in /admin.
 */
async function fetchAdminPinnedNews(): Promise<UthNewsItem[]> {
  try {
    const { data } = await Promise.race([
      readAdminStore(),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('ADMIN_TIMEOUT')), 700)),
    ]);

    return data.announcements
      .filter((a) => a.active)
      .slice(0, 6)
      .map((a) => ({
        id: `admin_${a.id}`,
        title: a.title,
        summary: a.message,
        url: 'https://portal.ut.edu.vn/newfeeds/368',
        sourceName: 'Ban Quản trị UTH',
        sourceKind: 'admin',
        category: a.severity === 'event' ? 'su_kien' : classifyCategory(`${a.title} ${a.message}`),
        publishedAt: a.updatedAt,
        publishedLabel: formatViDateLabel(a.updatedAt),
        buildingCode: a.buildingCode,
        isPinned: true,
      }));
  } catch {
    return [];
  }
}

/**
 * Source 3 (Secondary): Live Vietnamese press & campus event news about UTH (Google News RSS).
 */
async function fetchUthPressNews(): Promise<UthNewsItem[]> {
  try {
    const query = '"Đại học Giao thông Vận tải TP.HCM" when:150d';
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=vi&gl=VN&ceid=VN:vi`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': '3DMapUTH-NewsBot/1.0' },
      cache: 'no-store',
    });
    clearTimeout(timer);
    if (!res.ok) return [];

    const xml = await res.text();
    const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
    const collected: UthNewsItem[] = [];
    const seen = new Set<string>();
    let match: RegExpExecArray | null;

    while ((match = itemRegex.exec(xml)) !== null) {
      const block = match[1];
      const titleRaw = /<title>([\s\S]*?)<\/title>/i.exec(block)?.[1] ?? '';
      const linkRaw = /<link>([\s\S]*?)<\/link>/i.exec(block)?.[1] ?? '';
      const pubRaw = /<pubDate>([\s\S]*?)<\/pubDate>/i.exec(block)?.[1] ?? '';
      const srcRaw = /<source[^>]*>([\s\S]*?)<\/source>/i.exec(block)?.[1] ?? 'Báo chí';

      const fullTitle = decodeXmlEntities(titleRaw);
      const sourceName = decodeXmlEntities(srcRaw) || 'Báo chí';
      const escapedSrc = sourceName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const cleanTitle = fullTitle
        .replace(new RegExp(`\\s*-\\s*${escapedSrc}$`, 'i'), '')
        .replace(/\s*-\s*$/, '')
        .trim();
      const link = decodeXmlEntities(linkRaw);

      if (!cleanTitle || cleanTitle.length < 12 || !link) continue;
      const lowTitle = cleanTitle.toLowerCase();
      if (GENERIC_STUB_TITLES.has(lowTitle)) continue;

      const normKey = lowTitle.replace(/[^a-z0-9à-ỹ]+/g, ' ').trim().slice(0, 56);
      if (seen.has(normKey)) continue;

      const isUthRelated =
        lowTitle.includes('giao thông vận tải') ||
        lowTitle.includes('uth') ||
        lowTitle.includes('hàng hải') ||
        lowTitle.includes('nguyễn xuân phương') ||
        lowTitle.includes('logistics');
      if (!isUthRelated && collected.length >= 3) continue;

      seen.add(normKey);
      const pubDate = pubRaw ? new Date(pubRaw) : null;
      const isoDate = pubDate && !Number.isNaN(pubDate.getTime()) ? pubDate.toISOString() : undefined;

      const uniqueHash = createHash('sha256')
        .update(`${link}|${cleanTitle}`)
        .digest('hex')
        .slice(0, 16);

      collected.push({
        id: `press_${uniqueHash}`,
        title: cleanTitle,
        summary: `Tin tức cập nhật từ ${sourceName} về hoạt động đào tạo, nghiên cứu và sinh viên Trường ĐH Giao thông Vận tải TP.HCM (UTH).`,
        url: link,
        sourceName,
        sourceKind: 'press' as UthNewsSourceKind,
        category: classifyCategory(cleanTitle),
        publishedAt: isoDate,
        publishedLabel: formatViDateLabel(pubRaw),
      });
    }

    return collected
      .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
      .slice(0, 8);
  } catch {
    return [];
  }
}

export async function getUthLiveNews(options?: {
  forceRefresh?: boolean;
  request?: Request;
}): Promise<UthLiveNewsResponse> {
  const now = Date.now();
  const cached = globalForNewsCache.uthLiveNewsCache;

  if (!options?.forceRefresh && cached && cached.expiresAt > now) {
    const freshAdmin = await fetchAdminPinnedNews();
    const nonAdmin = cached.payload.items.filter((i) => i.sourceKind !== 'admin');
    return {
      ...cached.payload,
      items: [...freshAdmin, ...nonAdmin],
      fromCache: true,
      sourcesStatus: {
        ...cached.payload.sourcesStatus,
        adminCount: freshAdmin.length,
      },
    };
  }

  const [adminItems, portalItems, pressItems] = await Promise.all([
    fetchAdminPinnedNews(),
    fetchOfficialPortalUthNotifications(),
    fetchUthPressNews(),
  ]);

  const combined: UthNewsItem[] = [...adminItems, ...portalItems, ...pressItems];
  const payload: UthLiveNewsResponse = {
    items: combined,
    updatedAt: new Date().toISOString(),
    fromCache: false,
    sourcesStatus: {
      adminCount: adminItems.length,
      portalAiCount: portalItems.length,
      pressRssCount: pressItems.length,
    },
  };

  globalForNewsCache.uthLiveNewsCache = {
    payload,
    expiresAt: now + CACHE_TTL_MS,
  };

  return payload;
}

/**
 * Lightweight non-blocking snippet of the latest cached UTH official notices for AI Spatial Co-Pilot.
 */
export function getCachedLiveNewsPromptContext(): string {
  const cached = globalForNewsCache.uthLiveNewsCache;
  if (!cached || cached.payload.items.length === 0) return '';

  const lines = cached.payload.items.slice(0, 8).map(
    (it) => `- [${it.sourceName} · ${it.publishedLabel}] ${it.title} (${it.url})`
  );
  return `\nTHÔNG BÁO CHUNG & TIN MỚI NHẤT TỪ PORTAL UTH (TỰ ĐỘNG CẬP NHẬT):\n${lines.join('\n')}\n`;
}
