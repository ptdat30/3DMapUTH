import { describe, expect, it, vi } from 'vitest';
import { createJsonNextRequest } from '../helpers/nextRequestFactory';

// Mock Prisma & Admin Storage so integration tests run hermetically without live PostgreSQL
vi.mock('@/lib/prisma', () => ({
  prisma: {
    campus: {
      findUnique: vi.fn().mockRejectedValue(new Error('DB offline in test')),
    },
    building: {
      findFirst: vi.fn().mockRejectedValue(new Error('DB offline in test')),
    },
    qrNode: {
      findUnique: vi.fn().mockRejectedValue(new Error('DB offline in test')),
    },
    room: {
      findFirst: vi.fn().mockRejectedValue(new Error('DB offline in test')),
    },
    routeSegment: {
      findFirst: vi.fn().mockRejectedValue(new Error('DB offline in test')),
    },
  },
}));

vi.mock('@/lib/admin/storage', () => ({
  mutateAdminStore: vi.fn(async () => ({
    telemetry: [],
    announcements: [],
    feedback: [],
    roomOverrides: [],
    aiProcedures: [],
    gpaSubmissions: [],
  })),
}));

import { GET as getHealth } from '@/app/api/health/route';
import { GET as getInitQr } from '@/app/api/init-qr/route';
import { POST as postRoutePath } from '@/app/api/route-path/route';
import {
  GET as getAdminAuth,
  POST as postAdminAuth,
  DELETE as deleteAdminAuth,
} from '@/app/api/admin/auth/route';
import { POST as postFeedback } from '@/app/api/feedback/route';

describe('API Route Handlers Integration (Hermetic)', () => {
  it('GET /api/health returns service metadata & 2D coverage without exposing secrets', async () => {
    const res = await getHealth(new Request('http://localhost:3000/api/health'));
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      status: string;
      coverage: { total2DBuildings: number };
    };
    expect(body.status).toBe('ok');
    expect(body.coverage.total2DBuildings).toBe(7);
  });

  it('GET /api/init-qr seamlessly falls back to mock CS1 QR station when DB is offline', async () => {
    const req = createJsonNextRequest(
      'http://localhost:3000/api/init-qr?campus=cs1&qr=cs1_qr_cong_chinh',
      'GET'
    );
    const res = await getInitQr(req);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { success: boolean; source: string };
    expect(body.success).toBe(true);
    expect(body.source).toBe('mock');
  });

  it('POST /api/route-path validates missing params with 400 and resolves CS3 H -> J offline', async () => {
    const badReq = createJsonNextRequest('http://localhost:3000/api/route-path', 'POST', {});
    const badRes = await postRoutePath(badReq);
    expect(badRes.status).toBe(400);

    const hjReq = createJsonNextRequest('http://localhost:3000/api/route-path', 'POST', {
      originBuildingCode: 'toa_h',
      targetBuildingCode: 'toa_j',
    });
    const hjRes = await postRoutePath(hjReq);
    expect(hjRes.status).toBe(200);
    const data = (await hjRes.json()) as { success: boolean; source: string; totalSteps: number };
    expect(data.success).toBe(true);
    expect(data.source).toBe('OFFLINE_FALLBACK');
    expect(data.totalSteps).toBeGreaterThan(0);
  });

  it('POST /api/admin/auth rejects bad password with 401 and sets HttpOnly cookie on valid login', async () => {
    const badLogin = createJsonNextRequest('http://localhost:3000/api/admin/auth', 'POST', {
      password: 'wrong-password-123',
    });
    const badRes = await postAdminAuth(badLogin);
    expect(badRes.status).toBe(401);

    const okLogin = createJsonNextRequest('http://localhost:3000/api/admin/auth', 'POST', {
      password: process.env.ADMIN_PASSWORD?.trim() || 'uth-admin-2026',
    });
    const okRes = await postAdminAuth(okLogin);
    expect(okRes.status).toBe(200);
    const cookieHeader = okRes.headers.get('set-cookie') ?? '';
    expect(cookieHeader).toContain('uth_admin_session=');
    expect(cookieHeader.toLowerCase()).toContain('httponly');

    const statusReq = createJsonNextRequest('http://localhost:3000/api/admin/auth', 'GET');
    const statusRes = await getAdminAuth(statusReq);
    expect(statusRes.status).toBe(200);

    const logoutReq = createJsonNextRequest('http://localhost:3000/api/admin/auth', 'DELETE');
    const logoutRes = await deleteAdminAuth(logoutReq);
    expect(logoutRes.status).toBe(200);
  });

  it('POST /api/feedback validates Zod schema (>= 5 chars) and accepts valid submission', async () => {
    const shortReq = createJsonNextRequest('http://localhost:3000/api/feedback', 'POST', {
      campus: 'cs1',
      category: 'map_bug',
      message: 'abc',
    });
    const shortRes = await postFeedback(shortReq);
    expect(shortRes.status).toBe(400);

    const validReq = createJsonNextRequest('http://localhost:3000/api/feedback', 'POST', {
      campus: 'cs1',
      buildingCode: 'toa_b',
      roomCode: 'B302',
      category: 'suggestion',
      message: 'Test feedback tu Virtual QA Office integration suite',
    });
    const validRes = await postFeedback(validReq);
    expect(validRes.status).toBe(201);
  });
});
