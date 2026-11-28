import { test, expect } from '@playwright/test';

test.describe('Defect Management & Quality Analytics Platform E2E', () => {
  test.beforeEach(async ({ page }) => {
    // Clear localStorage to ensure deterministic clean state starting at 0 recorded defects
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.clear();
    });
    await page.reload();
  });

  test('DEF-E2E-01: Defect Hub initial clean state displays 0 recorded defects with scope notice', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    // Navigate to SDET Quality Hub -> Defect Management
    await page.getByRole('tab', { name: /SDET Quality Hub/i }).click();
    await page.getByRole('button', { name: /Defect Management/i }).click();

    // Verify view header and notice
    await expect(page.getByRole('heading', { name: 'Defect Management & Audit Hub' })).toBeVisible();
    await expect(page.getByText(/Active Session Defect Registry Policy:/i)).toBeVisible();
    await expect(
      page.getByText(/Zero recorded defects reflects that no defects are currently registered in this session/i)
    ).toBeVisible();

    // Verify empty state indicator
    await expect(page.getByText('0 Recorded Defects')).toBeVisible();
    await expect(page.getByText(/No defect incidents have been registered in this active platform session/i)).toBeVisible();

    // Take empty state screenshot
    await page.screenshot({ path: 'evidence/defect-management-empty.png', fullPage: true });
  });

  test('DEF-E2E-02: Modal form validation and defect incident registration lifecycle', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    await page.getByRole('tab', { name: /SDET Quality Hub/i }).click();
    await page.getByRole('button', { name: /Defect Management/i }).click();

    // Click "+ Register Defect Incident" button to open modal
    await page.getByTestId('open-create-defect-btn').click();
    await expect(page.getByRole('heading', { name: 'Register New Defect Incident' })).toBeVisible();

    // Try submitting with empty fields to verify mandatory field validation
    await page.getByTestId('submit-defect-btn').click();
    await expect(page.getByText('Defect title is required.')).toBeVisible();
    await expect(page.getByText('Defect description is required.')).toBeVisible();
    await expect(page.getByText('Expected result is required.')).toBeVisible();
    await expect(page.getByText('Actual observed result is required.')).toBeVisible();

    // Fill valid defect payload
    await page.locator('#field-def-title').fill('Checkout button active state fails contrast requirement');
    await page.locator('#field-def-desc').fill('Button text contrast drops below 4.5:1 when focused in custom high-contrast mode.');
    await page.locator('#field-def-sev').selectOption('High');
    await page.locator('#field-def-pri').selectOption('P1');
    await page.locator('#field-def-req').selectOption('REQ-05');
    await page.locator('#field-def-risk').selectOption('R-05');
    await page.locator('#field-def-steps').fill('1. Navigate to Store Checkout\n2. Focus Place Order button\n3. Measure computed styles');
    await page.locator('#field-def-exp').fill('Contrast ratio must strictly exceed 4.5:1');
    await page.locator('#field-def-act').fill('Measured contrast ratio is 3.9:1 under inverted profile');
    await page.locator('#field-def-evidence').fill('evidence/runs/a11y-contrast-violation.png');

    // Submit valid defect
    await page.getByTestId('submit-defect-btn').click();

    // Modal should close and new defect DEF-001 should be visible in the table
    await expect(page.getByRole('heading', { name: 'Register New Defect Incident' })).not.toBeVisible();
    await expect(page.getByRole('cell', { name: 'DEF-001' })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Checkout button active state fails contrast requirement' })).toBeVisible();

    // Verify detail drawer renders the selected defect
    await expect(page.getByTestId('defect-detail-card')).toBeVisible();
    await expect(page.getByTestId('defect-detail-card').getByRole('heading', { name: 'Checkout button active state fails contrast requirement' })).toBeVisible();
    await expect(page.getByTestId('defect-detail-card').getByText('REQ-05')).toBeVisible();
    await expect(page.getByTestId('defect-detail-card').getByText('R-05')).toBeVisible();

    // Verify initial audit log entry
    await expect(page.getByText(/DEFECT_CREATED/i)).toBeVisible();
    await expect(page.getByText(/Defect initially logged with severity High and priority P1/i)).toBeVisible();

    // Take screenshot of defect view with active incident
    await page.screenshot({ path: 'evidence/defect-management-desktop.png', fullPage: true });
  });

  test('DEF-E2E-03: Defect status update and retest execution logger with auto-closure', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    await page.getByRole('tab', { name: /SDET Quality Hub/i }).click();
    await page.getByRole('button', { name: /Defect Management/i }).click();

    // Register a defect first
    await page.getByTestId('open-create-defect-btn').click();
    await page.locator('#field-def-title').fill('Missing aria-live attribute on order confirmation message');
    await page.locator('#field-def-desc').fill('Screen reader fails to vocalize order confirmation dynamically upon submit.');
    await page.locator('#field-def-sev').selectOption('Medium');
    await page.locator('#field-def-pri').selectOption('P2');
    await page.locator('#field-def-exp').fill('Confirmation container has role="status" and aria-live="polite"');
    await page.locator('#field-def-act').fill('No aria-live attribute present on confirmation card');
    await page.getByTestId('submit-defect-btn').click();

    await expect(page.getByRole('cell', { name: 'DEF-001' })).toBeVisible();

    // Update status to "Fixed" via lifecycle button
    await page.getByTestId('status-btn-fixed').click();

    // Audit trail should log status update
    await expect(page.getByText('STATUS_UPDATED')).toBeVisible();
    await expect(page.getByText(/Status transitioned from Open to Fixed/i)).toBeVisible();

    // Log Retest Execution with PASSED outcome
    await page.getByPlaceholder('Retest execution notes and evidence...').fill('Verified with NVDA screen reader. Live region vocalized immediately on order submit.');
    await page.getByRole('button', { name: 'Submit Retest Result' }).click();

    // Defect status should automatically transition to "Closed"
    await expect(page.getByText('RETEST_EXECUTED')).toBeVisible();
    await expect(page.getByText(/Retest RET-001 outcome: PASSED. Status updated to Closed/i)).toBeVisible();
    await expect(page.getByTestId('defect-detail-card').locator('.sdet-status-badge').getByText('Closed')).toBeVisible();
  });

  test('DEF-E2E-04: Multi-criteria search and filter verification', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    await page.getByRole('tab', { name: /SDET Quality Hub/i }).click();
    await page.getByRole('button', { name: /Defect Management/i }).click();

    // Create Defect A (Critical / P0)
    await page.getByTestId('open-create-defect-btn').click();
    await page.locator('#field-def-title').fill('Critical concurrency race condition in payment mutex');
    await page.locator('#field-def-desc').fill('Rapid double clicks can bypass frontend guard in unthrottled sessions.');
    await page.locator('#field-def-sev').selectOption('Critical');
    await page.locator('#field-def-pri').selectOption('P0');
    await page.locator('#field-def-exp').fill('Mutex blocks second invocation.');
    await page.locator('#field-def-act').fill('Two requests emitted.');
    await page.getByTestId('submit-defect-btn').click();

    // Create Defect B (Low / P3)
    await page.getByTestId('open-create-defect-btn').click();
    await page.locator('#field-def-title').fill('Minor cosmetic margin misalignment on tablet footer');
    await page.locator('#field-def-desc').fill('Footer margin is 12px instead of 16px specification.');
    await page.locator('#field-def-sev').selectOption('Low');
    await page.locator('#field-def-pri').selectOption('P3');
    await page.locator('#field-def-exp').fill('Margin is 16px.');
    await page.locator('#field-def-act').fill('Margin is 12px.');
    await page.getByTestId('submit-defect-btn').click();

    // Both should initially be listed
    await expect(page.getByRole('cell', { name: 'DEF-001' })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'DEF-002' })).toBeVisible();

    // Filter by Severity: Critical
    await page.locator('#filter-severity').selectOption('Critical');
    await expect(page.getByRole('cell', { name: 'DEF-001' })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'DEF-002' })).not.toBeVisible();

    // Reset Severity to ALL, filter by Priority: P3
    await page.locator('#filter-severity').selectOption('ALL');
    await page.locator('#filter-priority').selectOption('P3');
    await expect(page.getByRole('cell', { name: 'DEF-001' })).not.toBeVisible();
    await expect(page.getByRole('cell', { name: 'DEF-002' })).toBeVisible();

    // Search keyword "concurrency"
    await page.locator('#filter-priority').selectOption('ALL');
    await page.locator('#defect-search-input').fill('concurrency');
    await expect(page.getByRole('cell', { name: 'DEF-001' })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'DEF-002' })).not.toBeVisible();
  });

  test('DEF-E2E-05: Quality Analytics view renders full metrics across Desktop, Tablet, and Mobile', async ({ page }) => {
    // 1. Desktop (1440x900)
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    await page.getByRole('tab', { name: /SDET Quality Hub/i }).click();
    await page.getByRole('button', { name: /Quality Analytics/i }).click();

    // Verify analytics header & disclaimer
    await expect(page.getByRole('heading', { name: 'Quality Engineering Centralized Analytics' })).toBeVisible();
    await expect(page.getByText(/Historical Integrity Policy:/i)).toBeVisible();
    await expect(page.getByText(/Single Active Session — No Historical Trend Available/i)).toBeVisible();

    // Verify executive KPI cards with explicit numerators and denominators
    await expect(page.getByText('15 / 15')).toBeVisible(); // Requirement Coverage
    await expect(page.getByText('9 / 9')).toBeVisible(); // Risk Mitigation Coverage
    await expect(page.getByText('6 / 6').first()).toBeVisible(); // Fault Defense Rate / Mutation Score

    // Verify Test Execution breakdown card with explicit provenance
    await expect(page.getByRole('heading', { name: 'Automated Test Execution Breakdown' })).toBeVisible();
    await expect(page.getByText('Verified Snapshot')).toBeVisible();
    await expect(page.getByText(/Last Verified Test Run:/i)).toBeVisible();
    await expect(page.getByText(/143 \/ 143 Passed|140 \/ 140 Passed|133 \/ 133 Passed|115 \/ 115 Passed/)).toBeVisible();
    await expect(page.getByText(/53 \/ 53 Passed|49 \/ 49 Passed|44 \/ 44 Passed/)).toBeVisible();
    await expect(page.getByText('Recorded Baseline Assertion Count: 362')).toBeVisible();

    // Verify Inclusive Design & Visual Invariants card
    await expect(page.getByRole('heading', { name: 'Inclusive Design & Visual Invariants' })).toBeVisible();
    await expect(page.getByText('6 / 6 (100%)')).toBeVisible();
    await expect(page.getByText('Not Evaluated', { exact: true })).toBeVisible();
    await expect(page.getByText('18 / 18 (100% Match)')).toBeVisible();
    await expect(page.getByText('18 / 18 Passed')).toBeVisible();

    // Desktop screenshot
    await page.screenshot({ path: 'evidence/quality-analytics-desktop.png', fullPage: true });

    // 2. Tablet (768x1024)
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(300);
    await page.screenshot({ path: 'evidence/quality-analytics-tablet.png', fullPage: true });

    // 3. Mobile (375x667)
    await page.setViewportSize({ width: 375, height: 667 });
    await page.waitForTimeout(300);
    await page.screenshot({ path: 'evidence/quality-analytics-mobile.png', fullPage: true });

    // Verify mobile layout has no horizontal overflow
    const bodyScrollWidth = await page.evaluate(() => document.body.scrollWidth);
    const bodyClientWidth = await page.evaluate(() => document.documentElement.clientWidth);
    expect(bodyScrollWidth).toBeLessThanOrEqual(bodyClientWidth);
  });

  test('DEF-E2E-06: Multi-viewport evidence capture for Defect Management view', async ({ page }) => {
    // 1. Tablet (768x1024)
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/');
    await page.getByRole('tab', { name: /SDET Quality Hub/i }).click();
    await page.getByRole('button', { name: /Defect Management/i }).click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: 'evidence/defect-management-tablet.png', fullPage: true });

    // 2. Mobile (375x667)
    await page.setViewportSize({ width: 375, height: 667 });
    await page.waitForTimeout(300);
    await page.screenshot({ path: 'evidence/defect-management-mobile.png', fullPage: true });

    // Verify mobile layout has no horizontal overflow
    const bodyScrollWidth = await page.evaluate(() => document.body.scrollWidth);
    const bodyClientWidth = await page.evaluate(() => document.documentElement.clientWidth);
    expect(bodyScrollWidth).toBeLessThanOrEqual(bodyClientWidth);
  });
});
