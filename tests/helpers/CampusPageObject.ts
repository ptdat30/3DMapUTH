import { expect, type Page } from '@playwright/test';

export class CampusPageObject {
  constructor(private readonly page: Page) {}

  async gotoHome(): Promise<void> {
    await this.page.goto('/', { waitUntil: 'domcontentloaded' });
    // Wait for TopSearchBar trigger to become visible
    await expect(
      this.page.getByText(/Tìm phòng \(B302, C101, K001\.\.\.\)/i)
    ).toBeVisible({ timeout: 20_000 });
  }

  async searchAndSelectRoom(query: string, expectedResultPattern: RegExp): Promise<void> {
    await this.page.getByText(/Tìm phòng \(B302, C101, K001\.\.\.\)/i).click();
    const input = this.page.locator('input[type="text"]').first();
    await expect(input).toBeVisible();
    await input.fill(query);

    const matchButton = this.page.getByRole('button', { name: expectedResultPattern }).first();
    await expect(matchButton).toBeVisible();
    await matchButton.click();
  }

  async startSimulated3DTo2DNavigation(): Promise<void> {
    const simButton = this.page.getByRole('button', { name: /Đi thử 3D → 2D/i });
    await expect(simButton).toBeVisible();
    await simButton.click();
    await expect(this.page.getByText(/Mô phỏng 3D Live/i)).toBeVisible();
  }

  async gotoAdmin(): Promise<void> {
    await this.page.goto('/admin', { waitUntil: 'domcontentloaded' });
  }
}
