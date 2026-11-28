import { test, expect } from '@playwright/test';

test.describe('SDET Quality Platform 2.0 — Visual & Functional Verification', () => {
  test('Fault Injection Lab & Mutation Testing Bench live execution & screenshot capture', async ({
    page,
  }) => {
    // 1. Load application
    await page.goto('/');

    // 2. Switch to SDET Quality Hub
    const sdetTabBtn = page.getByRole('tab', { name: /SDET Quality Hub/i });
    await expect(sdetTabBtn).toBeVisible();
    await sdetTabBtn.click();

    // Verify SDET sidebar is active
    await expect(page.getByText('SDET Platform 2.0')).toBeVisible();

    // 3. Navigate to Fault Injection Lab
    const faultLabNavBtn = page.getByRole('button', { name: /Fault Injection Lab/i });
    await expect(faultLabNavBtn).toBeVisible();
    await faultLabNavBtn.click();

    // Verify Fault Lab View
    await expect(page.getByRole('heading', { name: 'Controlled Fault Injection Lab' })).toBeVisible();

    // 4. Trigger all fault defenses
    const runAllFaultsBtn = page.getByRole('button', { name: /Run All Fault Scenarios/i });
    await runAllFaultsBtn.click();

    // Wait for all 6 scenarios to complete
    await expect(page.getByText('6', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('100%', { exact: true })).toBeVisible();

    // Open first scenario's evidence log to show audit trail
    const firstScenarioLogsBtn = page.getByRole('button', { name: /View Audit Logs/i }).first();
    await firstScenarioLogsBtn.click();
    await expect(page.getByText('Execution Audit Trace').first()).toBeVisible();

    // Capture Fault Lab full page screenshot
    await page.screenshot({
      path: 'evidence/fault-injection-lab.png',
      fullPage: true,
    });

    // 5. Navigate to Mutation Testing Bench
    const mutationNavBtn = page.getByRole('button', { name: /Mutation Testing/i });
    await mutationNavBtn.click();

    // Verify Mutation Bench View
    await expect(page.getByRole('heading', { name: 'Deterministic Mutation Testing Bench' })).toBeVisible();

    // 6. Trigger Mutation Battery execution
    const runMutationBatteryBtn = page.getByRole('button', { name: /Run Mutation Battery/i });
    await runMutationBatteryBtn.click();

    // Wait for 100% mutation score
    await expect(page.getByText('100%').first()).toBeVisible();
    await expect(page.getByText('6 killed / 6 evaluated valid mutants')).toBeVisible();

    // Open first mutant's execution trace
    const firstMutantTraceBtn = page.getByRole('button', { name: /View Execution Trace/i }).first();
    await firstMutantTraceBtn.click();
    await expect(page.getByText('Mutation Runner Telemetry').first()).toBeVisible();

    // Capture Mutation Testing Bench full page screenshot
    await page.screenshot({
      path: 'evidence/mutation-testing-bench.png',
      fullPage: true,
    });
  });
});
