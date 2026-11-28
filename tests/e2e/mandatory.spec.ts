import { test, expect } from '@playwright/test';

// Each test gets a fresh browser context; the app has no persistence, so every test starts clean.
test.beforeEach(async ({ page }) => { await page.goto('/'); });

const addA = (page: import('@playwright/test').Page) => page.getByRole('button', { name: 'Add Synthetic Widget A to cart' }).click();

test('TC-M01 successful checkout produces a confirmation', async ({ page }) => {
  await addA(page);
  await page.getByLabel('Full name').fill('Asha Rao');
  await page.getByLabel('Email').fill('asha@example.com');
  await page.getByLabel('Shipping address').fill('12 Test Street, Chennai');
  await page.getByRole('button', { name: 'Place order' }).click();

  await expect(page.getByRole('heading', { name: 'Order confirmed' })).toBeVisible();
  await expect(page.getByTestId('order-reference')).toHaveText(/^ORD-\d{6}-\d{4}-[0-9A-Z]{2}$/);
  await expect(page.getByTestId('confirmation-total')).toHaveText('₹199.99');
});

test('TC-M02 missing required field blocks checkout', async ({ page }) => {
  await addA(page);
  await page.getByLabel('Full name').fill('Asha Rao');
  await page.getByLabel('Shipping address').fill('12 Test Street, Chennai');
  await page.getByRole('button', { name: 'Place order' }).click();

  await expect(page.getByText('Email is required.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Order confirmed' })).toHaveCount(0);
  await expect(page.getByRole('list', { name: 'Cart items' })).toContainText('Synthetic Widget A');
  await expect(page.getByLabel('Full name')).toHaveValue('Asha Rao');
});

test('TC-M03 quantity modification updates the exact total', async ({ page }) => {
  await addA(page);
  await page.getByLabel('Quantity for Synthetic Widget A').fill('3');
  await expect(page.getByTestId('line-total-widget-a')).toHaveText('₹599.97');
  await expect(page.getByTestId('order-total')).toHaveText('₹599.97');

  await page.getByLabel('Quantity for Synthetic Widget A').fill('2');
  await expect(page.getByTestId('order-total')).toHaveText('₹399.98');

  await page.getByRole('button', { name: 'Add Synthetic Cable B to cart' }).click();
  await expect(page.getByTestId('order-total')).toHaveText('₹449.08'); // 399.98 + 49.10
});

test('TC-S01 rapid double-click creates only one order', async ({ page }) => {
  await addA(page);
  await page.getByLabel('Full name').fill('Asha Rao');
  await page.getByLabel('Email').fill('asha@example.com');
  await page.getByLabel('Shipping address').fill('12 Test Street, Chennai');

  const placeOrderBtn = page.getByRole('button', { name: 'Place order' });
  // Dispatch a rapid double click simulating accidental rapid submission
  await placeOrderBtn.dblclick();

  // Exactly one confirmation appears
  await expect(page.getByRole('heading', { name: 'Order confirmed' })).toBeVisible();
  await expect(page.getByTestId('orders-placed')).toHaveText('Orders placed this session: 1');

  // Exactly one order reference exists
  const refLocator = page.getByTestId('order-reference');
  await expect(refLocator).toHaveCount(1);
  const initialRef = await refLocator.textContent();
  expect(initialRef).toMatch(/^ORD-\d{6}-\d{4}-[0-9A-Z]{2}$/);

  // Verify the reference does not change after confirmation
  await expect(refLocator).toHaveText(initialRef!);
});

test('TC-V01 empty cart blocks checkout', async ({ page }) => {
  // Start with empty cart (no products added)
  await page.getByLabel('Full name').fill('Asha Rao');
  await page.getByLabel('Email').fill('asha@example.com');
  await page.getByLabel('Shipping address').fill('12 Test Street, Chennai');
  await page.getByRole('button', { name: 'Place order' }).click();

  // Clear empty-cart validation message is visible
  await expect(page.getByText('Your cart is empty. Add at least one product.')).toBeVisible();
  // No order confirmation appears
  await expect(page.getByRole('heading', { name: 'Order confirmed' })).toHaveCount(0);
});

