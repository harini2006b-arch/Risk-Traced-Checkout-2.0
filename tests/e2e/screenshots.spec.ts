import { test, expect } from '@playwright/test';

test.describe('Responsive Visual Verification & Evidence Capture', () => {
  test('Desktop (1440px) layout rendering', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    // Verify no horizontal overflow
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);

    // Add product to cart to populate cart UI
    await page.getByRole('button', { name: 'Add Synthetic Widget A to cart' }).click();
    await page.screenshot({ path: 'evidence/desktop-1440px.png', fullPage: true });
  });

  test('Tablet (768px) layout rendering', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/');

    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);

    await page.getByRole('button', { name: 'Add Synthetic Widget A to cart' }).click();
    await page.screenshot({ path: 'evidence/tablet-768px.png', fullPage: true });
  });

  test('Mobile (375px) layout rendering', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');

    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);

    await page.getByRole('button', { name: 'Add Synthetic Widget A to cart' }).click();
    await page.screenshot({ path: 'evidence/mobile-375px.png', fullPage: true });
  });

  test('Confirmation screen evidence capture', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Add Synthetic Widget A to cart' }).click();
    await page.getByRole('button', { name: 'Add Synthetic Cable B to cart' }).click();
    await page.getByLabel('Full name').fill('Asha Rao');
    await page.getByLabel('Email').fill('asha.rao@example.com');
    await page.getByLabel('Shipping address').fill('42 Cyber Heights, Tech Corridor, Bengaluru - 560100');
    await page.getByRole('button', { name: 'Place order' }).click();

    await expect(page.getByRole('heading', { name: 'Order confirmed' })).toBeVisible();
    await page.screenshot({ path: 'evidence/confirmation-screen.png', fullPage: true });
  });

  test('Validation error screen evidence capture', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    // Trigger validation with empty cart & blank fields
    await page.getByRole('button', { name: 'Place order' }).click();
    await expect(page.getByText('Full name is required.')).toBeVisible();
    await page.screenshot({ path: 'evidence/validation-errors.png', fullPage: true });
  });
});
