import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

const addA = (page: import('@playwright/test').Page) =>
  page.getByRole('button', { name: 'Add Synthetic Widget A to cart' }).click();

const addB = (page: import('@playwright/test').Page) =>
  page.getByRole('button', { name: 'Add Synthetic Cable B to cart' }).click();

test.describe('Edge Cases & Defensive Validation Verification', () => {
  test('TC-E01 whitespace-only customer name triggers validation and blocks checkout', async ({ page }) => {
    await addA(page);
    await page.getByLabel('Full name').fill('     ');
    await page.getByLabel('Email').fill('asha@example.com');
    await page.getByLabel('Shipping address').fill('12 Test Street, Chennai');
    await page.getByRole('button', { name: 'Place order' }).click();

    await expect(page.getByText('Full name is required.')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Order confirmed' })).toHaveCount(0);
  });

  test('TC-E02 invalid email format triggers inline error and blocks checkout', async ({ page }) => {
    await addA(page);
    await page.getByLabel('Full name').fill('Asha Rao');
    await page.getByLabel('Email').fill('not-an-email');
    await page.getByLabel('Shipping address').fill('12 Test Street, Chennai');
    await page.getByRole('button', { name: 'Place order' }).click();

    await expect(page.getByText('Enter a valid email address.')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Order confirmed' })).toHaveCount(0);
  });

  test('TC-E03 missing shipping address blocks checkout with inline alert', async ({ page }) => {
    await addA(page);
    await page.getByLabel('Full name').fill('Asha Rao');
    await page.getByLabel('Email').fill('asha@example.com');
    // Leaving address empty
    await page.getByRole('button', { name: 'Place order' }).click();

    await expect(page.getByText('Shipping address is required.')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Order confirmed' })).toHaveCount(0);
  });

  test('TC-E04 customer inputs are preserved after validation failure', async ({ page }) => {
    await addA(page);
    const testName = 'Priya Sundaram';
    const testAddress = 'Suite 404, IT Express Highway, Bengaluru - 560001';

    await page.getByLabel('Full name').fill(testName);
    await page.getByLabel('Shipping address').fill(testAddress);
    // Intentionally omit email
    await page.getByRole('button', { name: 'Place order' }).click();

    // Verify error is shown but user-typed values remain intact in fields
    await expect(page.getByText('Email is required.')).toBeVisible();
    await expect(page.getByLabel('Full name')).toHaveValue(testName);
    await expect(page.getByLabel('Shipping address')).toHaveValue(testAddress);
  });

  test('TC-E05 recovering from validation failure allows successful checkout', async ({ page }) => {
    await addA(page);
    await page.getByLabel('Full name').fill('Asha Rao');
    await page.getByLabel('Email').fill('bad-email');
    await page.getByLabel('Shipping address').fill('12 Test Street, Chennai');
    await page.getByRole('button', { name: 'Place order' }).click();

    await expect(page.getByText('Enter a valid email address.')).toBeVisible();

    // Correct the field and re-submit
    await page.getByLabel('Email').fill('asha.rao@example.com');
    await page.getByRole('button', { name: 'Place order' }).click();

    await expect(page.getByRole('heading', { name: 'Order confirmed' })).toBeVisible();
    await expect(page.getByTestId('order-reference')).toBeVisible();
  });

  test('TC-E06 adding the same product repeatedly increments quantity correctly', async ({ page }) => {
    await addA(page);
    await expect(page.getByLabel('Quantity for Synthetic Widget A')).toHaveValue('1');
    await expect(page.getByTestId('line-total-widget-a')).toHaveText('₹199.99');

    await addA(page);
    await expect(page.getByLabel('Quantity for Synthetic Widget A')).toHaveValue('2');
    await expect(page.getByTestId('line-total-widget-a')).toHaveText('₹399.98');

    await addA(page);
    await expect(page.getByLabel('Quantity for Synthetic Widget A')).toHaveValue('3');
    await expect(page.getByTestId('line-total-widget-a')).toHaveText('₹599.97');
  });

  test('TC-E07 removing a product updates cart line items and order total', async ({ page }) => {
    await addA(page); // 199.99
    await addB(page); // 49.10
    await expect(page.getByTestId('order-total')).toHaveText('₹249.09');

    // Remove Widget A
    await page.getByRole('button', { name: 'Remove Synthetic Widget A' }).click();

    // Cart items should no longer contain Widget A, but Cable B remains
    const cartItems = page.getByRole('list', { name: 'Cart items' });
    await expect(cartItems).not.toContainText('Synthetic Widget A');
    await expect(cartItems).toContainText('Synthetic Cable B');
    await expect(page.getByTestId('order-total')).toHaveText('₹49.10');
  });

  test('TC-E08 removing the last cart item restores the empty cart state', async ({ page }) => {
    await addA(page);
    await expect(page.getByRole('list', { name: 'Cart items' })).toBeVisible();

    // Remove the only item
    await page.getByRole('button', { name: 'Remove Synthetic Widget A' }).click();

    // Cart list disappears, empty cart message appears, total is ₹0.00
    await expect(page.getByText('Your cart is empty.')).toBeVisible();
    await expect(page.getByTestId('order-total')).toHaveText('₹0.00');
  });

  test('TC-E09 quantity boundaries (min 1, max 99) and invalid input recovery', async ({ page }) => {
    await addA(page);
    const decBtn = page.getByRole('button', { name: 'Decrease Synthetic Widget A' });
    const incBtn = page.getByRole('button', { name: 'Increase Synthetic Widget A' });
    const qtyInput = page.getByLabel('Quantity for Synthetic Widget A');

    // At qty = 1, Decrease button must be disabled
    await expect(decBtn).toBeDisabled();

    // Fill boundary max 99
    await qtyInput.fill('99');
    await expect(incBtn).toBeDisabled();
    await expect(page.getByTestId('order-total')).toHaveText('₹19,799.01'); // 199.99 * 99 = 19799.01

    // Type invalid value (e.g. 0 or 150)
    await qtyInput.fill('0');
    await expect(page.getByRole('alert')).toContainText('Enter a whole number from 1 to 99.');

    // On blur, resets back to valid previous quantity (99)
    await qtyInput.blur();
    await expect(qtyInput).toHaveValue('99');
  });

  test('TC-E10 exact mixed-cart paise total calculation (A x2 + B x3 = ₹547.28)', async ({ page }) => {
    await addA(page);
    await page.getByLabel('Quantity for Synthetic Widget A').fill('2'); // 199.99 * 2 = 399.98
    await addB(page);
    await page.getByLabel('Quantity for Synthetic Cable B').fill('3'); // 49.10 * 3 = 147.30

    // 399.98 + 147.30 = 547.28 exactly
    await expect(page.getByTestId('line-total-widget-a')).toHaveText('₹399.98');
    await expect(page.getByTestId('line-total-cable-b')).toHaveText('₹147.30');
    await expect(page.getByTestId('order-total')).toHaveText('₹547.28');

    // Complete order to verify confirmation receipt reflects exact total
    await page.getByLabel('Full name').fill('Kavita Raman');
    await page.getByLabel('Email').fill('kavita@example.com');
    await page.getByLabel('Shipping address').fill('88 Green Valley, Hyderabad');
    await page.getByRole('button', { name: 'Place order' }).click();

    await expect(page.getByRole('heading', { name: 'Order confirmed' })).toBeVisible();
    await expect(page.getByTestId('confirmation-total')).toHaveText('₹547.28');
  });
});
