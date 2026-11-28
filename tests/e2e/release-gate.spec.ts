import { test, expect } from '@playwright/test';

test.describe('Release Readiness Gate Platform E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    // Switch to SDET Quality Platform Mode
    await page.getByRole('tab', { name: /SDET Quality Hub/i }).click();
    // Click Release Gate in navigation
    await page.getByTestId('nav-release-gate').click();
  });

  test('REL-E2E-01: Release Gate view renders decision banner, metrics, and categories', async ({ page }) => {
    // Verify Decision Badge
    const decisionBadge = page.locator('[data-testid="release-decision-badge"]');
    await expect(decisionBadge).toBeVisible();
    await expect(decisionBadge).toContainText('READY WITH WARNINGS');

    // Verify Explanation Banner
    const explanationBanner = page.locator('[data-testid="release-explanation-banner"]');
    await expect(explanationBanner).toBeVisible();
    await expect(explanationBanner).toContainText('Release Decision: READY WITH WARNINGS');

    // Verify Metric Cards
    await expect(page.locator('[data-testid="metric-blocking-issues"]')).toHaveText('0');
    await expect(page.locator('[data-testid="metric-warnings"]')).toHaveText('1');
    await expect(page.locator('[data-testid="metric-passed-criteria"]')).toContainText('18');
    await expect(page.locator('[data-testid="metric-not-evaluated"]')).toHaveText('0');
    await expect(page.locator('[data-testid="metric-defect-impact"]')).toHaveText('NO BLOCKING DEFECTS');
  });

  test('REL-E2E-02: Category assessment renders all 9 categories with status badges', async ({ page }) => {
    await expect(page.locator('text=1. Build Integrity')).toBeVisible();
    await expect(page.locator('text=2. Automated Testing Suite')).toBeVisible();
    await expect(page.locator('text=3. Original Checkout Requirements (15/15)')).toBeVisible();
    await expect(page.locator('text=4. Risk & Traceability Engine')).toBeVisible();
    await expect(page.locator('text=5. Fault Injection & Mutation Testing Bench')).toBeVisible();
    await expect(page.locator('text=6. Accessibility & WCAG Automated Scope')).toBeVisible();
    await expect(page.locator('text=7. Visual Regression & Multi-Viewport Baselines')).toBeVisible();
    await expect(page.locator('text=8. Defect Management & Resolution')).toBeVisible();
    await expect(page.locator('text=9. Source Integrity & SHA-256 Audit')).toBeVisible();
  });

  test('REL-E2E-03: Filtering evidence criteria by category and result', async ({ page }) => {
    const categoryFilter = page.locator('[data-testid="filter-category"]');
    const resultFilter = page.locator('[data-testid="filter-result"]');

    // Filter by ACCESSIBILITY
    await categoryFilter.selectOption('ACCESSIBILITY');
    await expect(page.locator('[data-testid="criterion-row-CRIT-A11-01"]')).toBeVisible();
    await expect(page.locator('[data-testid="criterion-row-CRIT-A11-02"]')).toBeVisible();
    await expect(page.locator('[data-testid="criterion-row-CRIT-BLD-01"]')).not.toBeVisible();

    // Filter by result WARNING
    await resultFilter.selectOption('WARNING');
    await expect(page.locator('[data-testid="criterion-row-CRIT-A11-02"]')).toBeVisible();
    await expect(page.locator('[data-testid="criterion-row-CRIT-A11-01"]')).not.toBeVisible();

    // Reset filters
    await categoryFilter.selectOption('ALL');
    await resultFilter.selectOption('ALL');
    await expect(page.locator('[data-testid="criterion-row-CRIT-BLD-01"]')).toBeVisible();
  });

  test('REL-E2E-04: Evidence modal opens and displays verified source justification', async ({ page }) => {
    // Inspect source integrity criterion
    const inspectSrcBtn = page.locator('[data-testid="btn-inspect-CRIT-SRC-01"]');
    await inspectSrcBtn.scrollIntoViewIfNeeded();
    await inspectSrcBtn.click();

    // Verify modal content
    const modal = page.locator('[data-testid="evidence-modal"]');
    await expect(modal).toBeVisible();
    await expect(modal).toContainText('CRIT-SRC-01 • BLOCKING');
    await expect(modal).toContainText('Production Source SHA-256 Baseline Integrity');
    await expect(modal).toContainText('canonical SHA-256 baseline');
    await expect(modal).toContainText('BASELINE_PRODUCTION_HASHES');

    // Close modal
    await page.locator('[data-testid="btn-close-modal"]').click();
    await expect(modal).not.toBeVisible();
  });

  test('REL-E2E-05: Multi-viewport responsive rendering (1440px, 768px, 375px)', async ({ page }) => {
    // Desktop 1440px
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(page.locator('[data-testid="release-decision-badge"]')).toBeVisible();
    await page.screenshot({ path: 'evidence/runs/desktop_release_gate.png' });

    // Tablet 768px
    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(page.locator('[data-testid="release-decision-badge"]')).toBeVisible();
    await page.screenshot({ path: 'evidence/runs/tablet_release_gate.png' });

    // Mobile 375px
    await page.setViewportSize({ width: 375, height: 812 });
    await expect(page.locator('[data-testid="release-decision-badge"]')).toBeVisible();
    await page.screenshot({ path: 'evidence/runs/mobile_release_gate.png' });
  });
});
