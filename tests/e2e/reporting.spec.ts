import { test, expect } from '@playwright/test';

test.describe('Reporting Engine Platform E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    // Switch to SDET Quality Platform Mode
    await page.getByRole('tab', { name: /SDET Quality Hub/i }).click();
    // Click Reporting Engine in navigation
    await page.getByTestId('nav-reporting').click();
  });

  test('REP-E2E-01: Reporting Hub renders report preview, ID, metadata, and audit table', async ({ page }) => {
    // Verify view header
    await expect(page.getByRole('heading', { name: 'Evidence-Backed Quality Reporting Engine' })).toBeVisible();
    await expect(page.getByText('Schema v2.0.0')).toBeVisible();

    // Verify generated report ID
    const reportIdEl = page.locator('[data-testid="report-id-display"]');
    await expect(reportIdEl).toBeVisible();
    await expect(reportIdEl).toContainText('QER-');

    // Verify preview release decision badge
    const previewDecision = page.locator('[data-testid="report-preview-decision"]');
    await expect(previewDecision).toBeVisible();
    await expect(previewDecision).toContainText('READY WITH WARNINGS');

    // Verify Preview Table renders all 9 audit modules
    const previewTable = page.locator('[data-testid="report-preview-table"]');
    await expect(previewTable).toBeVisible();
    await expect(page.getByText('Build & Asset Compilation')).toBeVisible();
    await expect(page.getByText('Automated Testing Suite')).toBeVisible();
    await expect(page.getByText('Checkout Requirements')).toBeVisible();
    await expect(page.getByText('Risk Assessment & Mitigation')).toBeVisible();
    await expect(page.getByText('Fault Injection & Mutation Testing')).toBeVisible();
    await expect(page.getByText('Accessibility & WCAG Assessment')).toBeVisible();
    await expect(page.getByText('Visual Regression & Viewports')).toBeVisible();
    await expect(page.getByText('Defect Management & Resolution')).toBeVisible();
    await expect(page.getByText('Source Integrity SHA-256 Audit')).toBeVisible();
  });

  test('REP-E2E-02: Triggering JSON download creates download event with reportId.json', async ({ page }) => {
    const downloadPromise = page.waitForEvent('download');
    await page.locator('[data-testid="btn-download-json"]').click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toMatch(/^QER-.*\.json$/);
    await expect(page.locator('[data-testid="download-notice"]')).toBeVisible();
    await expect(page.locator('[data-testid="download-notice"]')).toContainText('.json');
  });

  test('REP-E2E-03: Triggering HTML download creates standalone reportId.html', async ({ page }) => {
    const downloadPromise = page.waitForEvent('download');
    await page.locator('[data-testid="btn-download-html"]').click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toMatch(/^QER-.*\.html$/);
    await expect(page.locator('[data-testid="download-notice"]')).toBeVisible();
    await expect(page.locator('[data-testid="download-notice"]')).toContainText('.html');
  });

  test('REP-E2E-04: Multi-viewport responsive rendering (1440px, 768px, 375px)', async ({ page }) => {
    // Desktop 1440px
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(page.locator('[data-testid="report-id-display"]')).toBeVisible();
    await page.screenshot({ path: 'evidence/runs/desktop_reporting_view.png' });

    // Tablet 768px
    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(page.locator('[data-testid="report-id-display"]')).toBeVisible();
    await page.screenshot({ path: 'evidence/runs/tablet_reporting_view.png' });

    // Mobile 375px
    await page.setViewportSize({ width: 375, height: 812 });
    await expect(page.locator('[data-testid="report-id-display"]')).toBeVisible();
    await page.screenshot({ path: 'evidence/runs/mobile_reporting_view.png' });
  });
});
