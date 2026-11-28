# Test Execution Report — FyndHacks Risk-Traced Checkout

## 1. Execution Summary & Environment

- **Project Name**: FyndHacks Risk-Traced Checkout
- **Execution Date**: 2026-11-27
- **Test Host**: Windows 11 Pro / x64
- **Runtime**: Node.js v20+, npm v10+, Vite v8.4, TypeScript v5.8+
- **Test Automation Runners**:
  - Vitest v5.1.2 (Unit Tests)
  - Playwright Test v1.65.1 (Cross-Browser End-to-End Automation)
- **Browsers Executed**: Chromium 159 (Automated), WebKit 27.2 (Installed), Firefox 159 (Installed)
- **Local Application URL**: `http://localhost:4173`

---

## 2. Test Execution Metrics Overview

| Test Layer | Total Tests | Passed | Failed | Blocked | Not Run | Pass Rate |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| **Domain Unit Tests** | 18 | 18 | 0 | 0 | 0 | **100%** |
| **Mandatory E2E Tests** | 5 | 5 | 0 | 0 | 0 | **100%** |
| **Edge-Case E2E Tests** | 10 | 10 | 0 | 0 | 0 | **100%** |
| **Responsive & Visual E2E**| 5 | 5 | 0 | 0 | 0 | **100%** |
| **Stability Repeat Runs** | 100 | 100 | 0 | 0 | 0 | **100%** |
| **Manual Exploratory Tests**| 2 | 2 | 0 | 0 | 0 | **100%** |
| **Total Test Executions** | **140** | **140** | **0** | **0** | **0** | **100%** |

---

## 3. Detailed Test Results by Suite

### 3.1 Domain Unit Tests (`vitest run`)
- **Execution Command**: `npm run test:unit`
- **Duration**: 527 ms
- **Result**: **18 passed, 0 failed**

| Test Identifier | Description / Assertion | Status | Execution Time |
|---|---|:---:|:---:|
| `UNIT-CART-01` | 3 x 49.10 is exactly 14730 paise | **PASS** | 4 ms |
| `UNIT-CART-02` | Mixed cart A x2 + B x3 formatted INR is exactly ₹547.28 | **PASS** | 3 ms |
| `UNIT-QTY-01` | `parseQuantity('1')` accepts integer 1 | **PASS** | 1 ms |
| `UNIT-QTY-02` | `parseQuantity('99')` accepts integer 99 | **PASS** | 1 ms |
| `UNIT-QTY-03` | `parseQuantity(' 7 ')` accepts trimmed integer 7 | **PASS** | 1 ms |
| `UNIT-QTY-04` | `parseQuantity('')` rejects empty string | **PASS** | 1 ms |
| `UNIT-QTY-05` | `parseQuantity('0')` rejects zero | **PASS** | 1 ms |
| `UNIT-QTY-06` | `parseQuantity('-1')` rejects negative integer | **PASS** | 1 ms |
| `UNIT-QTY-07` | `parseQuantity('1.5')` rejects floating point | **PASS** | 1 ms |
| `UNIT-QTY-08` | `parseQuantity('100')` rejects quantity > 99 | **PASS** | 1 ms |
| `UNIT-QTY-09` | `parseQuantity('abc')` rejects alphabetical string | **PASS** | 1 ms |
| `UNIT-QTY-10` | `parseQuantity('1e2')` rejects scientific notation | **PASS** | 1 ms |
| `UNIT-VAL-01` | `validateOrder` passes valid cart and customer | **PASS** | 2 ms |
| `UNIT-VAL-02` | `validateOrder` flags empty cart | **PASS** | 1 ms |
| `UNIT-VAL-03` | `validateOrder` flags whitespace-only name | **PASS** | 1 ms |
| `UNIT-VAL-04` | `validateOrder` rejects malformed email address | **PASS** | 1 ms |
| `UNIT-REF-01` | `orderReference` is deterministic with injected clock & entropy | **PASS** | 2 ms |
| `UNIT-REF-02` | `orderReference` matches public pattern `^ORD-\d{6}-\d{4}-[0-9A-Z]{2}$` | **PASS** | 2 ms |

---

### 3.2 Mandatory E2E Test Suite (`tests/e2e/mandatory.spec.ts`)
- **Execution Command**: `npx playwright test tests/e2e/mandatory.spec.ts --project=chromium`
- **Result**: **5 passed, 0 failed**

| Test ID | Test Name & Scenario | Status | Duration | Evidence |
|---|---|:---:|:---:|---|
| **TC-M01** | Successful checkout produces confirmation, valid reference, and total | **PASS** | 3.7 s | `tests/e2e/mandatory.spec.ts` |
| **TC-M02** | Missing required email field blocks checkout & preserves fields | **PASS** | 2.9 s | `tests/e2e/mandatory.spec.ts` |
| **TC-M03** | Quantity modification updates exact total (₹399.98 -> ₹449.08) | **PASS** | 2.7 s | `tests/e2e/mandatory.spec.ts` |
| **TC-S01** | Rapid double-click creates only one order (idempotency & session count = 1) | **PASS** | 3.8 s | `tests/e2e/mandatory.spec.ts` |
| **TC-V01** | Empty cart blocks checkout with clear validation error & zero orders | **PASS** | 2.4 s | `tests/e2e/mandatory.spec.ts` |

---

### 3.3 High-Value Edge-Case Suite (`tests/e2e/edge-cases.spec.ts`)
- **Execution Command**: `npx playwright test tests/e2e/edge-cases.spec.ts --project=chromium`
- **Result**: **10 passed, 0 failed**

| Test ID | Edge-Case Scenario | Status | Duration | Verification Point |
|---|---|:---:|:---:|---|
| **TC-E01** | Whitespace-only name ('     ') triggers validation and blocks order | **PASS** | 3.1 s | `Full name is required.` visible |
| **TC-E02** | Invalid email ('not-an-email') triggers error and blocks order | **PASS** | 3.3 s | `Enter a valid email address.` visible |
| **TC-E03** | Missing shipping address blocks order with inline alert | **PASS** | 3.2 s | `Shipping address is required.` visible |
| **TC-E04** | Customer inputs preserved after validation failure | **PASS** | 3.2 s | Form field values retained |
| **TC-E05** | Recovering from validation failure allows successful checkout | **PASS** | 5.1 s | Fix email -> Order placed successfully |
| **TC-E06** | Adding same product repeatedly increments quantity correctly | **PASS** | 2.9 s | Qty 1 -> 2 -> 3; total ₹599.97 |
| **TC-E07** | Removing a product updates cart line items and order total | **PASS** | 3.0 s | Item removed; total updated |
| **TC-E08** | Removing the last cart item restores empty cart state | **PASS** | 2.6 s | Empty cart text; total ₹0.00 |
| **TC-E09** | Quantity boundaries (min 1, max 99) and invalid input blur recovery | **PASS** | 1.4 s | Stepper disabled at bounds; blur reset |
| **TC-E10** | Exact mixed-cart paise total calculation (A x2 + B x3 = ₹547.28) | **PASS** | 3.2 s | Line items & total exact ₹547.28 |

---

### 3.4 Responsive Viewport & Visual Evidence (`tests/e2e/screenshots.spec.ts`)
- **Execution Command**: `npx playwright test tests/e2e/screenshots.spec.ts --project=chromium`
- **Result**: **5 passed, 0 failed**

| Test ID | Viewport / Scenario | Status | Assertion Checked | Generated Evidence Path |
|---|---|:---:|---|---|
| **E2E-VIS-01** | Desktop Layout (1440 × 900) | **PASS** | `scrollWidth <= clientWidth` (No horizontal scroll) | `evidence/desktop-1440px.png` |
| **E2E-VIS-02** | Tablet Layout (768 × 1024) | **PASS** | `scrollWidth <= clientWidth` (Single column adaptive) | `evidence/tablet-768px.png` |
| **E2E-VIS-03** | Mobile Layout (375 × 667) | **PASS** | `scrollWidth <= clientWidth` (No clipped components) | `evidence/mobile-375px.png` |
| **E2E-VIS-04** | Validation Error Screen | **PASS** | Inline error icons & alerts rendered | `evidence/validation-errors.png` |
| **E2E-VIS-05** | Order Confirmation Receipt | **PASS** | Reference code, itemized ledger rendered | `evidence/confirmation-screen.png` |

---

### 3.5 Automated Flakiness & Stability Suite (20x Repetition)
- **Execution Command**: `npm run test:e2e:stability`
- **Scope**: `tests/e2e/mandatory.spec.ts` repeated 20 times across 8 parallel workers.
- **Total Iterations**: **100 executions** (20 × 5 mandatory tests).
- **Result**: **100 passed, 0 failed** (Duration: 1.2 minutes).
- **Flakiness Metric**: **0.0% flakiness rate**.

---

### 3.6 Manual Exploratory Results (`docs/manual-tests.md`)

| Test ID | Scenario Description | Status | Note |
|---|---|:---:|---|
| **TC-MAN01** | Empty-cart checkout attempt | **PASS** | Verified in human session: blocked submission, alert shown, fields preserved |
| **TC-MAN02** | Rapid physical mouse double-click | **PASS** | Verified in human session: single order confirmation, session count = 1, stable reference |

---

## 4. Test Implementation Adjustments & Defect Log

### Test Implementation Adjustment (Playwright Actionability Handling)
- **Observation**: During initial automation of `TC-S01`, executing `Promise.all([btn.click(), btn.click()])` resulted in Playwright's second synthetic click waiting on actionability checks because the button was set to `disabled={locked}` by the application's mutex lock on the first click.
- **Engineering Resolution**: Migrated the test action to `await placeOrderBtn.dblclick()`, which dispatches native browser mouse events in rapid succession (< 100ms) before the DOM state lock disables further interaction.
- **Classification**: Test implementation adjustment. This is **not** a product defect; the application correctly locked and disabled the button upon receiving the first click.

### Product Defect Status
- **Zero Product Defects**: No functional or calculation defects were found. All domain calculations, validations, and mutex protections behaved in accordance with specifications.
