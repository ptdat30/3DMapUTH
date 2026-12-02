import type {
  AdminStorageBackend,
  AdminStoreSnapshot,
  AnalyticsSummaryResponse,
  TelemetryEventRecord,
} from '@/types/admin';

const AI_FEATURE_LABELS: Record<string, string> = {
  ai_chat: 'Chat AI Co-Pilot',
  ai_where_am_i: 'Định vị bằng Ảnh',
  ai_schedule_scan: 'Quét TKB',
  ai_notice_parse: 'Đọc tin báo phòng',
  ai_tour: 'Tour 3D tự động',
  ai_gpa_scan: 'Quét Bảng điểm GPA',
};

const VN_OFFSET_MS = 7 * 3600 * 1000; // Asia/Ho_Chi_Minh (UTC+7)

function toVnShiftedDate(input: Date | number): Date {
  const ms = typeof input === 'number' ? input : input.getTime();
  return new Date(ms + VN_OFFSET_MS);
}

function formatShortDateVn(input: Date | number): string {
  const vn = toVnShiftedDate(input);
  const dd = String(vn.getUTCDate()).padStart(2, '0');
  const mm = String(vn.getUTCMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}`;
}

function toDateKeyVn(input: Date | number): string {
  const vn = toVnShiftedDate(input);
  const yyyy = vn.getUTCFullYear();
  const mm = String(vn.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(vn.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function buildAnalyticsSummary(
  store: AdminStoreSnapshot,
  backend: AdminStorageBackend,
  range: '7d' | '30d' | 'all'
): AnalyticsSummaryResponse {
  const now = Date.now();
  const cutoffMs =
    range === '7d'
      ? now - 7 * 24 * 3600 * 1000
      : range === '30d'
        ? now - 30 * 24 * 3600 * 1000
        : 0;

  const events = store.telemetry.filter((e) => {
    if (!cutoffMs) return true;
    const t = Date.parse(e.createdAt);
    return Number.isFinite(t) && t >= cutoffMs;
  });

  const sessions = new Set<string>();
  let pageViews = 0;
  let searches = 0;
  let zeroResultSearches = 0;
  let qrScans = 0;
  let aiInteractions = 0;
  let aiChatTotal = 0;
  let aiChatFallback = 0;
  let open2dMaps = 0;

  const campusSplit = { cs1: 0, cs3: 0 };
  const deviceSplit = { mobile: 0, desktop: 0, pwa: 0 };
  const hourly = Array.from({ length: 24 }, (_, hour) => ({ hour, count: 0 }));

  const buildingCounts = new Map<string, number>();
  const roomCounts = new Map<string, { roomCode: string; buildingCode?: string; count: number }>();
  const zeroQueryMap = new Map<
    string,
    { query: string; count: number; campus: 'cs1' | 'cs3'; lastSeen: string }
  >();
  const qrMap = new Map<string, { qrCode: string; count: number; lastScan: string }>();
  const aiFeatureMap = new Map<string, number>();
  const recentAiQueries: AnalyticsSummaryResponse['recentAiQueries'] = [];

  // Build daily buckets (last 7 or 14 days for readability)
  const bucketDays = range === '30d' ? 14 : 7;
  const dailyMap = new Map<
    string,
    { date: string; label: string; views: number; searches: number; ai: number; qr: number }
  >();
  for (let i = bucketDays - 1; i >= 0; i--) {
    const dayMs = now - i * 24 * 3600 * 1000;
    const key = toDateKeyVn(dayMs);
    dailyMap.set(key, {
      date: key,
      label: formatShortDateVn(dayMs),
      views: 0,
      searches: 0,
      ai: 0,
      qr: 0,
    });
  }

  for (const ev of events) {
    sessions.add(ev.sessionId);
    campusSplit[ev.campus === 'cs3' ? 'cs3' : 'cs1'] += 1;
    if (ev.device === 'pwa') deviceSplit.pwa += 1;
    else if (ev.device === 'desktop') deviceSplit.desktop += 1;
    else deviceSplit.mobile += 1;

    const dt = new Date(ev.createdAt);
    if (!Number.isNaN(dt.getTime())) {
      const vnDate = toVnShiftedDate(dt);
      hourly[vnDate.getUTCHours()].count += 1;
      const dayBucket = dailyMap.get(toDateKeyVn(dt));
      if (dayBucket) {
        if (ev.eventType === 'page_view') dayBucket.views += 1;
        if (ev.eventType === 'search' || ev.eventType === 'search_zero_result') dayBucket.searches += 1;
        if (ev.eventType.startsWith('ai_')) dayBucket.ai += 1;
        if (ev.eventType === 'qr_scan') dayBucket.qr += 1;
      }
    }

    switch (ev.eventType) {
      case 'page_view':
        pageViews += 1;
        break;
      case 'search':
        searches += 1;
        break;
      case 'search_zero_result': {
        searches += 1;
        zeroResultSearches += 1;
        const q = (ev.query ?? '').trim().toLowerCase();
        if (q) {
          const prev = zeroQueryMap.get(q);
          if (prev) {
            prev.count += 1;
            if (ev.createdAt > prev.lastSeen) prev.lastSeen = ev.createdAt;
          } else {
            zeroQueryMap.set(q, {
              query: ev.query!.trim(),
              count: 1,
              campus: ev.campus,
              lastSeen: ev.createdAt,
            });
          }
        }
        break;
      }
      case 'room_select': {
        if (ev.roomCode) {
          const key = `${ev.buildingCode ?? ''}:${ev.roomCode.toUpperCase()}`;
          const prev = roomCounts.get(key);
          if (prev) prev.count += 1;
          else {
            roomCounts.set(key, {
              roomCode: ev.roomCode.toUpperCase(),
              buildingCode: ev.buildingCode,
              count: 1,
            });
          }
        }
        if (ev.buildingCode) {
          buildingCounts.set(ev.buildingCode, (buildingCounts.get(ev.buildingCode) ?? 0) + 1);
        }
        break;
      }
      case 'building_click':
        if (ev.buildingCode) {
          buildingCounts.set(ev.buildingCode, (buildingCounts.get(ev.buildingCode) ?? 0) + 1);
        }
        break;
      case 'open_2d_map':
        open2dMaps += 1;
        if (ev.buildingCode) {
          buildingCounts.set(ev.buildingCode, (buildingCounts.get(ev.buildingCode) ?? 0) + 1);
        }
        break;
      case 'qr_scan': {
        qrScans += 1;
        const code = ev.qrCode || 'unknown';
        const prev = qrMap.get(code);
        if (prev) {
          prev.count += 1;
          if (ev.createdAt > prev.lastScan) prev.lastScan = ev.createdAt;
        } else {
          qrMap.set(code, { qrCode: code, count: 1, lastScan: ev.createdAt });
        }
        break;
      }
      case 'ai_chat':
      case 'ai_where_am_i':
      case 'ai_schedule_scan':
      case 'ai_notice_parse':
      case 'ai_tour':
      case 'ai_gpa_scan':
        aiInteractions += 1;
        aiFeatureMap.set(ev.eventType, (aiFeatureMap.get(ev.eventType) ?? 0) + 1);
        if (ev.eventType === 'ai_chat') {
          aiChatTotal += 1;
          if (ev.aiStatus === 'fallback' || ev.aiStatus === 'error') {
            aiChatFallback += 1;
          }
          if (ev.query) {
            recentAiQueries.push({
              query: ev.query,
              campus: ev.campus,
              aiStatus: ev.aiStatus ?? 'ok',
              createdAt: ev.createdAt,
            });
          }
        }
        break;
      default:
        break;
    }
  }

  const hasDemoData =
    store.telemetry.some((e) => e.isDemo) || store.feedback.some((f) => f.isDemo);

  const openFeedbackCount = store.feedback.filter((f) => f.status !== 'resolved').length;
  const activeAnnouncementsCount = store.announcements.filter((a) => a.active).length;

  return {
    backend,
    range,
    hasDemoData,
    totals: {
      totalEvents: events.length,
      pageViews,
      uniqueSessions: sessions.size,
      searches,
      zeroResultSearches,
      qrScans,
      aiInteractions,
      aiFallbackRate: aiChatTotal > 0 ? Math.round((aiChatFallback / aiChatTotal) * 100) : 0,
      open2dMaps,
      openFeedbackCount,
      activeAnnouncementsCount,
    },
    dailySeries: Array.from(dailyMap.values()),
    hourlyDistribution: hourly,
    campusSplit,
    deviceSplit,
    topBuildings: Array.from(buildingCounts.entries())
      .map(([buildingCode, count]) => ({ buildingCode, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8),
    topRooms: Array.from(roomCounts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 10),
    zeroResultQueries: Array.from(zeroQueryMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 15),
    qrStations: Array.from(qrMap.values()).sort((a, b) => b.count - a.count),
    aiBreakdown: Object.entries(AI_FEATURE_LABELS).map(([feature, label]) => ({
      feature,
      label,
      count: aiFeatureMap.get(feature) ?? 0,
    })),
    recentAiQueries: recentAiQueries
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 12),
  };
}

export function telemetryToCsv(events: TelemetryEventRecord[]): string {
  const headers = [
    'id',
    'createdAt',
    'eventType',
    'campus',
    'device',
    'sessionId',
    'buildingCode',
    'roomCode',
    'qrCode',
    'query',
    'aiStatus',
    'isDemo',
  ];
  const escape = (val: unknown): string => {
    const str = val === undefined || val === null ? '' : String(val);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const lines = [headers.join(',')];
  for (const ev of events) {
    lines.push(
      [
        ev.id,
        ev.createdAt,
        ev.eventType,
        ev.campus,
        ev.device,
        ev.sessionId,
        ev.buildingCode,
        ev.roomCode,
        ev.qrCode,
        ev.query,
        ev.aiStatus,
        ev.isDemo ? 'true' : 'false',
      ]
        .map(escape)
        .join(',')
    );
  }
  return '\uFEFF' + lines.join('\n'); // UTF-8 BOM for clean Excel Vietnamese rendering
}
