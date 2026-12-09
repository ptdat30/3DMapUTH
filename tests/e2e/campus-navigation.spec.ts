import { test, expect } from '@playwright/test';
import { CampusPageObject } from '../helpers/CampusPageObject';

test.describe('3DMapUTH Core Navigation & Security E2E Smoke', () => {
  test('Health endpoint responds OK with 7 2D buildings', async ({ request }) => {
    const res = await request.get('/api/health');
    expect(res.ok()).toBeTruthy();
    const json = (await res.json()) as {
      status: string;
      coverage: { total2DBuildings: number };
    };
    expect(json.status).toBe('ok');
    expect(json.coverage.total2DBuildings).toBe(7);
  });

  test('User searches B302 and starts 3D -> 2D Live Navigation simulation cleanly', async ({
    page,
  }) => {
    const campus = new CampusPageObject(page);
    await campus.gotoHome();
    await campus.searchAndSelectRoom('B302', /B302/i);
    await campus.startSimulated3DTo2DNavigation();
  });

  test('Admin portal is gated by authentication screen when logged out', async ({ page }) => {
    const campus = new CampusPageObject(page);
    await campus.gotoAdmin();
    await expect(page.getByRole('button', { name: /Đăng nhập/i })).toBeVisible({
      timeout: 15_000,
    });
  });
});
