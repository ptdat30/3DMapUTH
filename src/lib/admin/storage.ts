import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { PrismaClient } from '@prisma/client';
import type {
  AdminStorageBackend,
  AdminStoreSnapshot,
  CampusAnnouncement,
  GpaSubmissionRecord,
  StudentFeedbackRecord,
  TelemetryEventRecord,
} from '@/types/admin';

async function getSafePrisma(): Promise<PrismaClient | null> {
  try {
    const mod = await import('@/lib/prisma');
    return mod.prisma;
  } catch {
    return null;
  }
}

const MAX_TELEMETRY_EVENTS = 5000;
const STORE_KEY = 'uth_admin_ops_v1';

const EMPTY_SNAPSHOT: AdminStoreSnapshot = {
  telemetry: [],
  announcements: [],
  feedback: [],
  roomOverrides: [],
  aiProcedures: [],
  gpaSubmissions: [],
};

// Keep process-wide in-memory cache so reads are instant & work even on read-only serverless FS
const globalForAdminStore = globalThis as unknown as {
  uthAdminCache?: AdminStoreSnapshot;
  uthAdminBackend?: AdminStorageBackend;
  uthAdminPgCheckedAt?: number;
  uthAdminPgReady?: boolean;
  uthAdminPgDiagnostic?: string;
};

const PG_TIMEOUT_MS = 4500; // Allow Neon Serverless Postgres cold-start wakeup (~2-3.5s)
const PG_RETRY_COOLDOWN_MS = 15 * 1000; // Retry quickly (15s) after a cold-start miss

export function detectPostgresEnvVarName(): string | null {
  const candidates = [
    'DATABASE_URL',
    'POSTGRES_PRISMA_URL',
    'POSTGRES_URL',
    'STORAGE_DATABASE_URL',
    'STORAGE_POSTGRES_PRISMA_URL',
    'STORAGE_POSTGRES_URL',
  ] as const;
  for (const key of candidates) {
    if (process.env[key]?.trim()) return key;
  }
  return null;
}

export function getAdminPgDiagnostic(): string | undefined {
  return globalForAdminStore.uthAdminPgDiagnostic;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('DB_TIMEOUT')), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function getLocalFilePath(): string {
  // Vercel serverless filesystem is read-only outside /tmp
  if (process.env.VERCEL === '1') {
    return path.join(tmpdir(), 'uth-3dmap-admin-store.json');
  }
  return path.join(process.cwd(), '.data', 'admin-store.json');
}

function normalizeSnapshot(raw: Partial<AdminStoreSnapshot> | null | undefined): AdminStoreSnapshot {
  return {
    telemetry: Array.isArray(raw?.telemetry) ? raw.telemetry : [],
    announcements: Array.isArray(raw?.announcements) ? raw.announcements : [],
    feedback: Array.isArray(raw?.feedback) ? raw.feedback : [],
    roomOverrides: Array.isArray(raw?.roomOverrides) ? raw.roomOverrides : [],
    aiProcedures: Array.isArray(raw?.aiProcedures) ? raw.aiProcedures : [],
    gpaSubmissions: Array.isArray(raw?.gpaSubmissions) ? raw.gpaSubmissions : [],
  };
}

/**
 * Try PostgreSQL via existing Prisma client using an auto-created JSONB KV table.
 * Capped at 4.5s timeout to let Neon Serverless wake up cleanly while never stalling Vercel.
 */
async function ensurePostgresTable(): Promise<boolean> {
  const envKey = detectPostgresEnvVarName();
  if (!envKey) {
    globalForAdminStore.uthAdminPgCheckedAt = Date.now();
    globalForAdminStore.uthAdminPgReady = false;
    globalForAdminStore.uthAdminPgDiagnostic = 'Chưa tìm thấy biến môi trường DATABASE_URL / POSTGRES_URL trên server';
    return false;
  }

  const lastChecked = globalForAdminStore.uthAdminPgCheckedAt ?? 0;
  if (globalForAdminStore.uthAdminPgReady === true) {
    return true;
  }
  if (lastChecked > 0 && Date.now() - lastChecked < PG_RETRY_COOLDOWN_MS) {
    return false;
  }

  try {
    const prisma = await getSafePrisma();
    if (!prisma) throw new Error('PrismaClient chưa được khởi tạo');
    await withTimeout(
      prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS admin_ops_store (
          key TEXT PRIMARY KEY,
          payload JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `),
      PG_TIMEOUT_MS
    );
    globalForAdminStore.uthAdminPgCheckedAt = Date.now();
    globalForAdminStore.uthAdminPgReady = true;
    globalForAdminStore.uthAdminPgDiagnostic = `Đã kết nối qua ${envKey}`;
    return true;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const shortReason = msg.includes('DB_TIMEOUT')
      ? `Quá thời gian chờ 4.5s khi gọi ${envKey} (DB đang ngủ hoặc bị chặn mạng)`
      : `Lỗi kết nối qua ${envKey}: ${msg.replace(/postgres(ql)?:\/\/[^\s]+/gi, '[REDACTED]').slice(0, 140)}`;
    globalForAdminStore.uthAdminPgCheckedAt = Date.now();
    globalForAdminStore.uthAdminPgReady = false;
    globalForAdminStore.uthAdminPgDiagnostic = shortReason;
    return false;
  }
}

async function readFromPostgres(): Promise<AdminStoreSnapshot | null> {
  const ready = await ensurePostgresTable();
  if (!ready) return null;

  try {
    const prisma = await getSafePrisma();
    if (!prisma) return null;
    const rows = await withTimeout(
      prisma.$queryRawUnsafe<Array<{ payload: AdminStoreSnapshot }>>(
        `SELECT payload FROM admin_ops_store WHERE key = $1 LIMIT 1`,
        STORE_KEY
      ),
      PG_TIMEOUT_MS
    );
    globalForAdminStore.uthAdminBackend = 'postgres';
    if (!rows.length) return { ...EMPTY_SNAPSHOT };
    return normalizeSnapshot(rows[0].payload);
  } catch {
    globalForAdminStore.uthAdminPgCheckedAt = Date.now();
    globalForAdminStore.uthAdminPgReady = false;
    return null;
  }
}

async function writeToPostgres(snapshot: AdminStoreSnapshot): Promise<boolean> {
  const ready = await ensurePostgresTable();
  if (!ready) return false;

  try {
    const prisma = await getSafePrisma();
    if (!prisma) return false;
    await withTimeout(
      prisma.$executeRawUnsafe(
        `
        INSERT INTO admin_ops_store (key, payload, updated_at)
        VALUES ($1, $2::jsonb, NOW())
        ON CONFLICT (key)
        DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW();
        `,
        STORE_KEY,
        JSON.stringify(snapshot)
      ),
      PG_TIMEOUT_MS
    );
    globalForAdminStore.uthAdminBackend = 'postgres';
    return true;
  } catch {
    globalForAdminStore.uthAdminPgCheckedAt = Date.now();
    globalForAdminStore.uthAdminPgReady = false;
    return false;
  }
}

async function readFromFile(): Promise<AdminStoreSnapshot | null> {
  try {
    const filePath = getLocalFilePath();
    const raw = await readFile(filePath, 'utf8');
    globalForAdminStore.uthAdminBackend = 'local-file';
    return normalizeSnapshot(JSON.parse(raw) as Partial<AdminStoreSnapshot>);
  } catch {
    return null;
  }
}

async function writeToFile(snapshot: AdminStoreSnapshot): Promise<boolean> {
  try {
    const filePath = getLocalFilePath();
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, JSON.stringify(snapshot, null, 2), 'utf8');
    globalForAdminStore.uthAdminBackend = 'local-file';
    return true;
  } catch {
    return false;
  }
}

export async function readAdminStore(): Promise<{
  data: AdminStoreSnapshot;
  backend: AdminStorageBackend;
}> {
  const pgData = await readFromPostgres();
  if (pgData) {
    globalForAdminStore.uthAdminCache = pgData;
    return { data: pgData, backend: 'postgres' };
  }

  const fileData = await readFromFile();
  if (fileData) {
    globalForAdminStore.uthAdminCache = fileData;
    return { data: fileData, backend: 'local-file' };
  }

  if (!globalForAdminStore.uthAdminCache) {
    globalForAdminStore.uthAdminCache = { ...EMPTY_SNAPSHOT };
  }
  const backend = globalForAdminStore.uthAdminBackend ?? 'memory';
  return { data: globalForAdminStore.uthAdminCache, backend };
}

export async function writeAdminStore(snapshot: AdminStoreSnapshot): Promise<AdminStorageBackend> {
  const trimmed: AdminStoreSnapshot = {
    ...snapshot,
    telemetry: snapshot.telemetry.slice(-MAX_TELEMETRY_EVENTS),
  };

  globalForAdminStore.uthAdminCache = trimmed;

  const pgOk = await writeToPostgres(trimmed);
  if (pgOk) return 'postgres';

  const fileOk = await writeToFile(trimmed);
  if (fileOk) return 'local-file';

  globalForAdminStore.uthAdminBackend = 'memory';
  return 'memory';
}

export async function mutateAdminStore<T>(
  mutator: (draft: AdminStoreSnapshot) => T
): Promise<{ result: T; backend: AdminStorageBackend }> {
  const { data } = await readAdminStore();
  const clone: AdminStoreSnapshot = {
    telemetry: [...data.telemetry],
    announcements: [...data.announcements],
    feedback: [...data.feedback],
    roomOverrides: [...data.roomOverrides],
    aiProcedures: [...data.aiProcedures],
    gpaSubmissions: [...data.gpaSubmissions],
  };
  const result = mutator(clone);
  const backend = await writeAdminStore(clone);
  return { result, backend };
}

export async function recordTelemetryEvent(
  input: Omit<TelemetryEventRecord, 'id' | 'createdAt'>
): Promise<void> {
  try {
    await mutateAdminStore((draft) => {
      draft.telemetry.push({
        ...input,
        id: randomUUID(),
        createdAt: new Date().toISOString(),
      });
    });
  } catch {
    // Telemetry must never break user-facing requests
  }
}

export function buildDemoSeedData(): {
  telemetry: TelemetryEventRecord[];
  announcements: CampusAnnouncement[];
  feedback: StudentFeedbackRecord[];
} {
  const now = Date.now();
  const hourMs = 3600 * 1000;
  const dayMs = 24 * hourMs;

  const telemetry: TelemetryEventRecord[] = [];
  const devices: Array<'mobile' | 'desktop' | 'pwa'> = ['mobile', 'mobile', 'mobile', 'pwa', 'desktop'];
  const buildings = ['toa_b', 'toa_a', 'toa_f', 'toa_d', 'toa_c', 'toa_e'];
  const rooms = [
    { roomCode: 'B302', buildingCode: 'toa_b' },
    { roomCode: 'A001A', buildingCode: 'toa_a' },
    { roomCode: 'F.001', buildingCode: 'toa_f' },
    { roomCode: 'D.401', buildingCode: 'toa_d' },
    { roomCode: 'E.002', buildingCode: 'toa_e' },
    { roomCode: 'C204', buildingCode: 'toa_c' },
    { roomCode: 'B105', buildingCode: 'toa_b' },
  ];
  const zeroQueries = [
    'phòng y tế cs1',
    'nhà xe sinh viên',
    'b408 lab iot',
    'hội trường lớn tầng 3',
    'quầy photo tài liệu',
  ];
  const aiQueries = [
    { query: 'Xin giấy xác nhận sinh viên ở phòng nào?', status: 'ok' as const },
    { query: 'Đường đi tới căn tin tòa F', status: 'ok' as const },
    { query: 'Thư viện tầng mấy mở cửa mấy giờ?', status: 'ok' as const },
    { query: 'Phòng thi B302 nằm cánh nào?', status: 'ok' as const },
    { query: 'Nộp học phí trực tiếp ở đâu?', status: 'fallback' as const },
  ];

  // Generate 7 days of realistic campus traffic peaking at 7-9h, 12-14h, 17h
  const peakHours = [7, 7, 8, 8, 9, 10, 12, 13, 13, 14, 15, 17, 18];
  for (let d = 6; d >= 0; d--) {
    const baseDay = now - d * dayMs;
    const sessionsCount = 14 + ((6 - d) % 4) * 5;
    for (let s = 0; s < sessionsCount; s++) {
      const hour = peakHours[(s + d * 3) % peakHours.length];
      const ts = new Date(baseDay);
      ts.setHours(hour, (s * 7) % 60, 0, 0);
      if (ts.getTime() > now) continue;

      const iso = ts.toISOString();
      const sessionId = `demo-sess-${d}-${s}`;
      const campus = s % 5 === 0 ? 'cs3' : 'cs1';
      const device = devices[(s + d) % devices.length];

      telemetry.push({
        id: `demo-pv-${d}-${s}`,
        eventType: 'page_view',
        campus,
        sessionId,
        device,
        isDemo: true,
        createdAt: iso,
      });

      if (s % 2 === 0) {
        const picked = rooms[(s + d) % rooms.length];
        telemetry.push({
          id: `demo-srch-${d}-${s}`,
          eventType: 'search',
          campus: 'cs1',
          sessionId,
          device,
          query: picked.roomCode,
          roomCode: picked.roomCode,
          buildingCode: picked.buildingCode,
          isDemo: true,
          createdAt: iso,
        });
        telemetry.push({
          id: `demo-rsel-${d}-${s}`,
          eventType: 'room_select',
          campus: 'cs1',
          sessionId,
          device,
          roomCode: picked.roomCode,
          buildingCode: picked.buildingCode,
          isDemo: true,
          createdAt: iso,
        });
      }

      if (s % 3 === 0) {
        const b = buildings[(s + d) % buildings.length];
        telemetry.push({
          id: `demo-bclk-${d}-${s}`,
          eventType: 'building_click',
          campus: 'cs1',
          sessionId,
          device,
          buildingCode: b,
          isDemo: true,
          createdAt: iso,
        });
      }

      if (s % 4 === 0) {
        telemetry.push({
          id: `demo-qr-${d}-${s}`,
          eventType: 'qr_scan',
          campus: 'cs1',
          sessionId,
          device: 'mobile',
          qrCode: s % 8 === 0 ? 'cs1_qr_2' : 'cs1_qr_1',
          isDemo: true,
          createdAt: iso,
        });
      }

      if (s % 3 === 1) {
        const aiSample = aiQueries[(s + d) % aiQueries.length];
        telemetry.push({
          id: `demo-ai-${d}-${s}`,
          eventType: 'ai_chat',
          campus,
          sessionId,
          device,
          query: aiSample.query,
          aiStatus: aiSample.status,
          isDemo: true,
          createdAt: iso,
        });
      }

      if (s % 7 === 0) {
        telemetry.push({
          id: `demo-ai2-${d}-${s}`,
          eventType: (s + d) % 2 === 0 ? 'ai_schedule_scan' : 'ai_where_am_i',
          campus: 'cs1',
          sessionId,
          device: 'mobile',
          isDemo: true,
          createdAt: iso,
        });
      }

      if (s % 6 === 0) {
        telemetry.push({
          id: `demo-2d-${d}-${s}`,
          eventType: 'open_2d_map',
          campus: 'cs1',
          sessionId,
          device,
          buildingCode: buildings[(s + d) % buildings.length],
          isDemo: true,
          createdAt: iso,
        });
      }

      if (s % 9 === 0) {
        telemetry.push({
          id: `demo-zero-${d}-${s}`,
          eventType: 'search_zero_result',
          campus: 'cs1',
          sessionId,
          device,
          query: zeroQueries[(s + d) % zeroQueries.length],
          isDemo: true,
          createdAt: iso,
        });
      }
    }
  }

  const nowIso = new Date(now).toISOString();
  const announcements: CampusAnnouncement[] = [
    {
      id: 'demo-ann-1',
      title: 'Ngày hội Việc làm & Kết nối Doanh nghiệp UTH',
      message: 'Diễn ra từ 07:30 – 16:00 tại Sân trung tâm & Sảnh Tòa A (CS1). Sinh viên mang theo CV để phỏng vấn trực tiếp.',
      severity: 'event',
      campus: 'cs1',
      buildingCode: 'toa_a',
      active: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const feedback: StudentFeedbackRecord[] = [
    {
      id: 'demo-fb-1',
      campus: 'cs1',
      buildingCode: 'toa_b',
      roomCode: 'B302',
      category: 'room_facility',
      message: 'Máy chiếu phòng B302 hơi mờ ở góc trái, nhờ kỹ thuật kiểm tra giúp ạ.',
      status: 'new',
      isDemo: true,
      createdAt: new Date(now - 3 * hourMs).toISOString(),
      updatedAt: new Date(now - 3 * hourMs).toISOString(),
    },
    {
      id: 'demo-fb-2',
      campus: 'cs1',
      buildingCode: 'toa_d',
      roomCode: 'D.401',
      category: 'suggestion',
      message: 'Nên bổ sung thêm từ khóa "phòng tự học máy lạnh" trỏ tới Thư viện D.401 cho tân sinh viên dễ tìm.',
      status: 'in_progress',
      adminNote: 'Đang cập nhật trong mục Quản lý Phòng CMS.',
      isDemo: true,
      createdAt: new Date(now - 18 * hourMs).toISOString(),
      updatedAt: new Date(now - 6 * hourMs).toISOString(),
    },
    {
      id: 'demo-fb-3',
      campus: 'cs1',
      buildingCode: 'toa_f',
      roomCode: 'F.001',
      category: 'wrong_location',
      message: 'Lối vào Căn tin đi từ Cổng 2 gần hơn Cổng 1 rất nhiều.',
      status: 'resolved',
      adminNote: 'Đã cập nhật cổng đề xuất mặc định là Cổng 2.',
      isDemo: true,
      createdAt: new Date(now - 42 * hourMs).toISOString(),
      updatedAt: new Date(now - 24 * hourMs).toISOString(),
    },
  ];

  return { telemetry, announcements, feedback };
}

const MAX_GPA_SUBMISSIONS = 2000;

export async function listGpaSubmissions(): Promise<{
  submissions: GpaSubmissionRecord[];
  backend: AdminStorageBackend;
}> {
  const { data, backend } = await readAdminStore();
  return { submissions: data.gpaSubmissions, backend };
}

export async function addGpaSubmission(
  input: Omit<GpaSubmissionRecord, 'id' | 'createdAt'>
): Promise<GpaSubmissionRecord> {
  const { data } = await readAdminStore();
  const record: GpaSubmissionRecord = {
    ...input,
    id: `gpa_${randomUUID().slice(0, 12)}`,
    createdAt: new Date().toISOString(),
  };

  const nextList = [record, ...data.gpaSubmissions];
  const trimmed = nextList.length > MAX_GPA_SUBMISSIONS ? nextList.slice(0, MAX_GPA_SUBMISSIONS) : nextList;

  await writeAdminStore({
    ...data,
    gpaSubmissions: trimmed,
  });

  return record;
}

export async function updateGpaSubmissionVisibility(
  id: string,
  optInLeaderboard: boolean
): Promise<GpaSubmissionRecord | null> {
  const { data } = await readAdminStore();
  let updated: GpaSubmissionRecord | null = null;
  const nextList = data.gpaSubmissions.map((item) => {
    if (item.id !== id) return item;
    updated = { ...item, optInLeaderboard };
    return updated;
  });
  if (!updated) return null;

  await writeAdminStore({
    ...data,
    gpaSubmissions: nextList,
  });
  return updated;
}

export async function deleteGpaSubmission(id: string): Promise<boolean> {
  const { data } = await readAdminStore();
  const filtered = data.gpaSubmissions.filter((item) => item.id !== id);
  if (filtered.length === data.gpaSubmissions.length) return false;

  await writeAdminStore({
    ...data,
    gpaSubmissions: filtered,
  });
  return true;
}
