import { test, expect } from '@playwright/test';

test.describe('WCAG 2.1 AA Accessibility & Keyboard Verification', () => {
  test('A11Y-E2E-01: Physical keyboard navigation and linear Tab sequence', async ({ page }) => {
    await page.goto('/');

    // Start tabbing from page top
    await page.keyboard.press('Tab');
    // First focusable element should be the Store Checkout tab button
    const storeTab = page.getByRole('tab', { name: /Store Checkout/i });
    await expect(storeTab).toBeFocused();

    // Tab to SDET Quality Hub tab button
    await page.keyboard.press('Tab');
    const sdetTab = page.getByRole('tab', { name: /SDET Quality Hub/i });
    await expect(sdetTab).toBeFocused();

    // Tab to first product "Add Synthetic Widget A to cart" button
    await page.keyboard.press('Tab');
    const addWidgetBtn = page.getByRole('button', { name: 'Add Synthetic Widget A to cart' });
    await expect(addWidgetBtn).toBeFocused();

    // Press Space twice to add 2 units of Widget A (so quantity > MIN_QTY and decrease button will be enabled in cart)
    await page.keyboard.press('Space');
    await page.keyboard.press('Space');

    // Tab to second product button
    await page.keyboard.press('Tab');
    const addCableBtn = page.getByRole('button', { name: 'Add Synthetic Cable B to cart' });
    await expect(addCableBtn).toBeFocused();

    // Tab into customer information form fields (preceding the cart aside in DOM order)
    await page.keyboard.press('Tab');
    const nameInput = page.getByLabel('Full name');
    await expect(nameInput).toBeFocused();
    await page.keyboard.type('Priya Raman');

    await page.keyboard.press('Tab');
    const emailInput = page.getByLabel('Email');
    await expect(emailInput).toBeFocused();
    await page.keyboard.type('priya.raman@example.com');

    await page.keyboard.press('Tab');
    const addressInput = page.getByLabel('Shipping address');
    await expect(addressInput).toBeFocused();
    await page.keyboard.type('102 Innovation Drive, Whitefield, Bengaluru 560066');

    // Tab to Place Order button
    await page.keyboard.press('Tab');
    const submitBtn = page.getByRole('button', { name: 'Place order' });
    await expect(submitBtn).toBeFocused();

    // Tab into cart controls located in the right sidebar aside
    await page.keyboard.press('Tab');
    const decreaseBtn = page.getByRole('button', { name: /Decrease Synthetic Widget A/i });
    await expect(decreaseBtn).toBeFocused();

    await page.keyboard.press('Tab');
    const qtyInput = page.getByRole('textbox', { name: /Quantity for Synthetic Widget A/i });
    await expect(qtyInput).toBeFocused();

    await page.keyboard.press('Tab');
    const increaseBtn = page.getByRole('button', { name: /Increase Synthetic Widget A/i });
    await expect(increaseBtn).toBeFocused();

    await page.keyboard.press('Tab');
    const removeBtn = page.getByRole('button', { name: /Remove Synthetic Widget A/i });
    await expect(removeBtn).toBeFocused();

    // Capture desktop keyboard focus evidence
    await page.screenshot({ path: 'evidence/a11y-desktop-focus.png', fullPage: true });
  });

  test('A11Y-E2E-02: Form validation errors announce via role="alert" and aria-describedby', async ({
    page,
  }) => {
    await page.goto('/');

    // Add product so cart is populated
    await page.getByRole('button', { name: 'Add Synthetic Widget A to cart' }).click();

    // Submit with empty customer fields to trigger validation
    await page.getByRole('button', { name: 'Place order' }).click();

    // Verify error messages declare role="alert" for immediate screen reader announcement
    const alerts = page.getByRole('alert');
    const alertCount = await alerts.count();
    expect(alertCount).toBeGreaterThanOrEqual(1);

    // Verify aria-invalid is set on invalid inputs
    const nameInput = page.getByLabel('Full name');
    await expect(nameInput).toHaveAttribute('aria-invalid', 'true');
    await expect(nameInput).toHaveAttribute('aria-describedby', 'err-name');

    const emailInput = page.getByLabel('Email');
    await expect(emailInput).toHaveAttribute('aria-invalid', 'true');
    await expect(emailInput).toHaveAttribute('aria-describedby', 'err-email');

    const addressInput = page.getByLabel('Shipping address');
    await expect(addressInput).toHaveAttribute('aria-invalid', 'true');
    await expect(addressInput).toHaveAttribute('aria-describedby', 'err-address');
  });

  test('A11Y-E2E-03: Multi-viewport focus ring verification (Tablet & Mobile)', async ({
    page,
  }) => {
    // 1. Tablet Viewport (768px)
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/');
    const nameInputTablet = page.getByLabel('Full name');
    await nameInputTablet.focus();
    await expect(nameInputTablet).toBeFocused();
    await page.screenshot({ path: 'evidence/a11y-tablet-focus.png', fullPage: true });

    // 2. Mobile Viewport (375px)
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');
    const nameInputMobile = page.getByLabel('Full name');
    await nameInputMobile.focus();
    await expect(nameInputMobile).toBeFocused();
    await page.screenshot({ path: 'evidence/a11y-mobile-focus.png', fullPage: true });
  });

  test('A11Y-E2E-04: SDET Quality Hub Accessibility view renders and evaluates live', async ({
    page,
  }) => {
    await page.goto('/');

    // Navigate to SDET Quality Hub
    await page.getByRole('tab', { name: /SDET Quality Hub/i }).click();

    // Click Accessibility & WCAG navigation tab
    const a11yNavBtn = page.getByRole('button', { name: /Accessibility & WCAG/i });
    await expect(a11yNavBtn).toBeVisible();
    await a11yNavBtn.click();

    // Verify header and disclaimer callout
    await expect(page.getByRole('heading', { name: 'Accessibility & Inclusive Design Engine' })).toBeVisible();
    await expect(page.getByRole('note', { name: /Accessibility Audit Scope Notice/i })).toBeVisible();

    // Verify accurate KPI metrics and no misleading certification claims
    await expect(page.getByText('Automated Rules Passed')).toBeVisible();
    await expect(page.getByText('6/6')).toBeVisible();
    await expect(page.getByText('Not Evaluated')).toBeVisible();
    await expect(page.getByText('Zero Blockers')).toBeVisible();

    // Switch to Color Contrast Matrix sub-tab
    await page.getByRole('button', { name: /Color Contrast Matrix/i }).click();
    await expect(page.getByText('Brand Primary Text on Card Surface')).toBeVisible();
    await expect(page.getByText('16.22:1')).toBeVisible();

    // Switch to Keyboard Sequence sub-tab
    await page.getByRole('button', { name: /Keyboard Tab Sequence/i }).click();
    await expect(page.getByText('Platform View Mode Switcher')).toBeVisible();
    await expect(page.getByText('Step 11')).toBeVisible();
  });
});
