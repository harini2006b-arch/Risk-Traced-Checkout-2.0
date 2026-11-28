import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import {
  comparePNGBuffers,
  isPathProtectedBaseline,
} from '../../src/platform/visualRegression/visualEngine';
import type { ViewportDevice, VisualTargetState } from '../../src/platform/visualRegression/visualTypes';

const VIEWPORTS: { device: ViewportDevice; width: number; height: number }[] = [
  { device: 'desktop', width: 1440, height: 900 },
  { device: 'tablet', width: 768, height: 1024 },
  { device: 'mobile', width: 375, height: 667 },
];

const BASELINE_DIR = path.resolve('evidence/baselines');
const RUN_DIR = path.resolve('evidence/runs');
const DIFF_DIR = path.resolve('evidence/diffs');

test.beforeAll(() => {
  if (!fs.existsSync(BASELINE_DIR)) fs.mkdirSync(BASELINE_DIR, { recursive: true });
  if (!fs.existsSync(RUN_DIR)) fs.mkdirSync(RUN_DIR, { recursive: true });
  if (!fs.existsSync(DIFF_DIR)) fs.mkdirSync(DIFF_DIR, { recursive: true });
});

test.describe('Visual Regression Testing Engine — Multi-Viewport & Baseline Verification', () => {
  for (const vp of VIEWPORTS) {
    test(`VISUAL-${vp.device.toUpperCase()}-01: Customer Store Checkout capture & responsive verification (${vp.width}px)`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');

      // Verify page element presence
      await expect(page.getByRole('heading', { name: 'Mini Checkout' })).toBeVisible();

      // Responsive layout invariant: zero horizontal overflow
      const overflow = await page.evaluate(() => ({
        clientWidth: document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth,
      }));
      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);

      // Capture active screenshot
      const targetId = `store_checkout-${vp.device}`;
      const actualPath = path.join(RUN_DIR, `${targetId}.png`);
      const baselinePath = path.join(BASELINE_DIR, `${targetId}.png`);

      await page.evaluate(() => {
        (document.activeElement as HTMLElement)?.blur();
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      });
      await page.waitForTimeout(250);
      await page.screenshot({ path: actualPath, fullPage: true, animations: 'disabled', caret: 'hide' });
      expect(fs.existsSync(actualPath)).toBe(true);

      // Baseline Protection & Seeding
      if (!fs.existsSync(baselinePath)) {
        // Initial baseline creation with write protection validation
        fs.copyFileSync(actualPath, baselinePath);
      }

      // Assert baseline is write-protected during standard comparison
      expect(isPathProtectedBaseline(baselinePath)).toBe(true);
      const baselineStatBefore = fs.statSync(baselinePath);

      // Read both files and perform pixel comparison
      const actualBuf = fs.readFileSync(actualPath);
      const baselineBuf = fs.readFileSync(baselinePath);
      const comp = comparePNGBuffers(baselineBuf, actualBuf, 1.0);

      expect(comp.classification).toBe('MATCH');
      expect(comp.metrics.changedPercentage).toBeLessThanOrEqual(1.0);

      // Verify baseline was not modified during test run
      const baselineStatAfter = fs.statSync(baselinePath);
      expect(baselineStatAfter.mtimeMs).toBe(baselineStatBefore.mtimeMs);
    });

    test(`VISUAL-${vp.device.toUpperCase()}-02: Checkout Validation Errors state (${vp.width}px)`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');

      // Trigger validation errors by clicking Place order on empty form
      await page.getByRole('button', { name: 'Place order' }).click();
      await expect(page.getByText('Name is required')).toBeVisible();

      // Verify zero horizontal overflow
      const overflow = await page.evaluate(() => ({
        clientWidth: document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth,
      }));
      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);

      const targetId = `validation_errors-${vp.device}`;
      const actualPath = path.join(RUN_DIR, `${targetId}.png`);
      const baselinePath = path.join(BASELINE_DIR, `${targetId}.png`);

      await page.evaluate(() => {
        (document.activeElement as HTMLElement)?.blur();
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      });
      await page.waitForTimeout(250);
      await page.screenshot({ path: actualPath, fullPage: true, animations: 'disabled', caret: 'hide' });
      if (!fs.existsSync(baselinePath)) {
        fs.copyFileSync(actualPath, baselinePath);
      }

      const actualBuf = fs.readFileSync(actualPath);
      const baselineBuf = fs.readFileSync(baselinePath);
      const comp = comparePNGBuffers(baselineBuf, actualBuf, 1.0);

      expect(comp.classification).toBe('MATCH');
    });

    test(`VISUAL-${vp.device.toUpperCase()}-03: Order Confirmed state (${vp.width}px)`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');

      // Add item to cart
      await page.getByRole('button', { name: 'Add Synthetic Widget A to cart' }).click();

      // Fill valid customer information
      await page.getByLabel('Full name').fill('Kavita Krishnan');
      await page.getByLabel('Email').fill('kavita.k@example.com');
      await page.getByLabel('Shipping address').fill('15 Residency Road, Richmond Town, Bengaluru 560025');

      // Submit order
      await page.getByRole('button', { name: 'Place order' }).click();
      await expect(page.getByRole('heading', { name: /Order confirmed/i })).toBeVisible();

      // Verify zero horizontal overflow
      const overflow = await page.evaluate(() => ({
        clientWidth: document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth,
      }));
      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);

      const targetId = `order_confirmed-${vp.device}`;
      const actualPath = path.join(RUN_DIR, `${targetId}.png`);
      const baselinePath = path.join(BASELINE_DIR, `${targetId}.png`);

      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({
        path: actualPath,
        fullPage: true,
        animations: 'disabled',
        caret: 'hide',
        mask: [page.locator('.reference-box'), page.getByTestId('orders-placed')],
      });
      if (!fs.existsSync(baselinePath)) {
        fs.copyFileSync(actualPath, baselinePath);
      }

      const actualBuf = fs.readFileSync(actualPath);
      const baselineBuf = fs.readFileSync(baselinePath);
      const comp = comparePNGBuffers(baselineBuf, actualBuf, 1.0);

      expect(comp.classification).toBe('MATCH');
    });

    test(`VISUAL-${vp.device.toUpperCase()}-04: SDET Quality Hub Views (${vp.width}px)`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');

      // Switch to SDET Quality Hub
      await page.getByRole('tab', { name: /SDET Quality Hub/i }).click();
      await expect(page.getByRole('heading', { name: 'Quality Engineering Overview' })).toBeVisible();

      // 1. Overview state
      const overviewTargetId = `sdet_overview-${vp.device}`;
      const overviewActual = path.join(RUN_DIR, `${overviewTargetId}.png`);
      const overviewBaseline = path.join(BASELINE_DIR, `${overviewTargetId}.png`);
      await page.screenshot({ path: overviewActual, fullPage: true, animations: 'disabled', caret: 'hide' });
      if (!fs.existsSync(overviewBaseline)) fs.copyFileSync(overviewActual, overviewBaseline);

      // 2. Traceability state
      await page.getByRole('button', { name: /Traceability Engine/i }).click();
      await expect(page.getByRole('heading', { name: 'Traceability Engine' })).toBeVisible();
      const traceTargetId = `sdet_traceability-${vp.device}`;
      const traceActual = path.join(RUN_DIR, `${traceTargetId}.png`);
      const traceBaseline = path.join(BASELINE_DIR, `${traceTargetId}.png`);
      await page.screenshot({ path: traceActual, fullPage: true, animations: 'disabled', caret: 'hide' });
      if (!fs.existsSync(traceBaseline)) fs.copyFileSync(traceActual, traceBaseline);

      // 3. Accessibility state
      await page.getByRole('button', { name: /Accessibility & WCAG/i }).click();
      await expect(page.getByRole('heading', { name: 'Accessibility & Inclusive Design Engine' })).toBeVisible();
      const a11yTargetId = `sdet_accessibility-${vp.device}`;
      const a11yActual = path.join(RUN_DIR, `${a11yTargetId}.png`);
      const a11yBaseline = path.join(BASELINE_DIR, `${a11yTargetId}.png`);
      await page.screenshot({ path: a11yActual, fullPage: true, animations: 'disabled', caret: 'hide' });
      if (!fs.existsSync(a11yBaseline)) fs.copyFileSync(a11yActual, a11yBaseline);
    });
  }

  test('VISUAL-UI-01: Visual Regression Hub interactive view and responsive audit table render', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    // Navigate to SDET Quality Hub
    await page.getByRole('tab', { name: /SDET Quality Hub/i }).click();

    // Click Visual Regression tab
    const visualNavBtn = page.getByRole('button', { name: /Visual Regression/i });
    await expect(visualNavBtn).toBeVisible();
    await visualNavBtn.click();

    // Verify header and protection status
    await expect(page.getByRole('heading', { name: 'Visual Regression & Responsive Engine' })).toBeVisible();
    await expect(page.getByText('Baseline Protection: Active (Read-Only)')).toBeVisible();

    // Verify KPI cards
    await expect(page.getByText('1440 · 768 · 375')).toBeVisible();
    await expect(page.getByText('18 Targets')).toBeVisible();
    await expect(page.getByText('18 Matches')).toBeVisible();
    await expect(page.getByText('Zero Overflow')).toBeVisible();

    // Verify Viewport filters
    const tabletFilter = page.getByRole('button', { name: 'Tablet (768px)' });
    await expect(tabletFilter).toBeVisible();
    await tabletFilter.click();

    // Verify table updates
    await expect(page.getByText('Showing 6 of 18 screenshot targets')).toBeVisible();

    // Switch to Mobile filter
    const mobileFilter = page.getByRole('button', { name: 'Mobile (375px)' });
    await mobileFilter.click();
    await expect(page.getByText('Showing 6 of 18 screenshot targets')).toBeVisible();

    // Switch back to All Viewports
    await page.getByRole('button', { name: 'All Viewports' }).click();
    await expect(page.getByText('Showing 18 of 18 screenshot targets')).toBeVisible();

    // Verify Separate Responsive Layout Table
    await expect(page.getByRole('heading', { name: 'Separate Responsive Layout & Viewport Invariant Audit' })).toBeVisible();
    await expect(page.getByText('All 18 Viewports Clean')).toBeVisible();
  });
});
