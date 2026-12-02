export type AdminStorageBackend = 'postgres' | 'local-file' | 'memory';

export type TelemetryEventType =
  | 'page_view'
  | 'search'
  | 'search_zero_result'
  | 'room_select'
  | 'building_click'
  | 'qr_scan'
  | 'ai_chat'
  | 'ai_where_am_i'
  | 'ai_schedule_scan'
  | 'ai_notice_parse'
  | 'ai_tour'
  | 'ai_gpa_scan'
  | 'open_2d_map'
  | 'twin_toggle'
  | 'campus_switch';

export type DeviceCategory = 'mobile' | 'desktop' | 'pwa';

export interface TelemetryEventRecord {
  id: string;
  eventType: TelemetryEventType;
  campus: 'cs1' | 'cs3';
  sessionId: string;
  device: DeviceCategory;
  query?: string;
  buildingCode?: string;
  roomCode?: string;
  qrCode?: string;
  aiStatus?: 'ok' | 'fallback' | 'error';
  meta?: Record<string, string | number | boolean>;
  isDemo?: boolean;
  createdAt: string; // ISO string
}

export type AnnouncementSeverity = 'info' | 'warning' | 'urgent' | 'event';

export interface CampusAnnouncement {
  id: string;
  title: string;
  message: string;
  severity: AnnouncementSeverity;
  campus: 'all' | 'cs1' | 'cs3';
  buildingCode?: string;
  roomCode?: string;
  active: boolean;
  startsAt?: string;
  endsAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type FeedbackCategory = 'wrong_location' | 'room_facility' | 'map_bug' | 'suggestion';
export type FeedbackStatus = 'new' | 'in_progress' | 'resolved';

export interface StudentFeedbackRecord {
  id: string;
  campus: 'cs1' | 'cs3';
  buildingCode?: string;
  roomCode?: string;
  category: FeedbackCategory;
  message: string;
  contact?: string;
  status: FeedbackStatus;
  adminNote?: string;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type RoomOperationalStatus = 'active' | 'maintenance' | 'closed';

export interface RoomOverrideRecord {
  roomKey: string; // e.g. "cs1:B.302"
  campus: 'cs1' | 'cs3';
  buildingCode: string;
  roomCode: string;
  status: RoomOperationalStatus;
  extraKeywords?: string;
  note?: string;
  updatedAt: string;
}

export interface CustomAiProcedure {
  id: string;
  title: string;
  keywords: string[];
  department: string;
  campus: 'cs1' | 'cs3';
  buildingCode: string;
  roomCode: string;
  suggestedGate?: string;
  officeHours: string;
  requiredDocs: string;
  stepsSummary: string;
  isCustom?: boolean;
  updatedAt: string;
}

export interface GpaSubmissionRecord {
  id: string;
  displayName?: string;
  majorCode: string;
  majorLabel: string;
  cohort?: string;
  gpa4: number;
  gpa10?: number;
  earnedCredits: number;
  totalProgramCredits: number;
  debtCredits: number;
  rankLabel: string;
  source: 'ai_scan' | 'manual';
  verifiedByAi: boolean;
  optInLeaderboard: boolean;
  targetRank?: string;
  createdAt: string;
}

export interface AdminStoreSnapshot {
  telemetry: TelemetryEventRecord[];
  announcements: CampusAnnouncement[];
  feedback: StudentFeedbackRecord[];
  roomOverrides: RoomOverrideRecord[];
  aiProcedures: CustomAiProcedure[];
  gpaSubmissions: GpaSubmissionRecord[];
}

export interface AnalyticsSummaryResponse {
  backend: AdminStorageBackend;
  pgDiagnostic?: string;
  range: '7d' | '30d' | 'all';
  hasDemoData: boolean;
  totals: {
    totalEvents: number;
    pageViews: number;
    uniqueSessions: number;
    searches: number;
    zeroResultSearches: number;
    qrScans: number;
    aiInteractions: number;
    aiFallbackRate: number;
    open2dMaps: number;
    openFeedbackCount: number;
    activeAnnouncementsCount: number;
  };
  dailySeries: Array<{
    date: string;
    label: string;
    views: number;
    searches: number;
    ai: number;
    qr: number;
  }>;
  hourlyDistribution: Array<{
    hour: number;
    count: number;
  }>;
  campusSplit: { cs1: number; cs3: number };
  deviceSplit: { mobile: number; desktop: number; pwa: number };
  topBuildings: Array<{ buildingCode: string; count: number }>;
  topRooms: Array<{ roomCode: string; buildingCode?: string; count: number }>;
  zeroResultQueries: Array<{
    query: string;
    count: number;
    campus: 'cs1' | 'cs3';
    lastSeen: string;
  }>;
  qrStations: Array<{ qrCode: string; count: number; lastScan: string }>;
  aiBreakdown: Array<{ feature: string; label: string; count: number }>;
  recentAiQueries: Array<{
    query: string;
    campus: 'cs1' | 'cs3';
    aiStatus: 'ok' | 'fallback' | 'error';
    createdAt: string;
  }>;
}

export interface PublicCampusState {
  announcements: CampusAnnouncement[];
  roomOverrides: RoomOverrideRecord[];
}
