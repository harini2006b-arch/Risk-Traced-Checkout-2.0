# Manual Test Documentation — FyndHacks Risk-Traced Checkout

## 1. Overview & Protocol

This document outlines the exploratory manual test procedures designed to verify human-in-the-loop edge cases for the FyndHacks Risk-Traced Checkout application.

> **SDET Testing Rule**: In accordance with rigorous QA principles, manual test cases must reflect genuine human physical interaction. Automated test results are **not** copied as manual results. Tests that have not yet been manually executed by a human tester in a live browser session are marked **NOT RUN**.

---

## 2. Manual Test Cases

### TC-MAN01: Empty-Cart Checkout Attempt

- **Test ID**: `TC-MAN01`
- **Priority**: High (P1)
- **Target Feature**: Cart Empty Guard & Order Submission Blocking
- **Preconditions**:
  1. Open a clean browser window (Google Chrome / Mozilla Firefox / Safari).
  2. Clear cache and local storage.
  3. Navigate to the local application preview: `http://localhost:4173`.
  4. Ensure shopping cart shows: `"Your cart is empty."` and Order total shows: `"₹0.00"`.
- **Steps**:
  1. Do NOT click "Add to cart" on any product.
  2. In the "Full name" input, type: `Asha Rao`.
  3. In the "Email" input, type: `asha@example.com`.
  4. In the "Shipping address" input, type: `12 Test Street, Anna Nagar, Chennai - 600040`.
  5. Click the "Place order" button.
- **Expected Results**:
  1. The order must NOT be submitted.
  2. An accessible inline alert banner appears stating: `"Your cart is empty. Add at least one product."`.
  3. No order confirmation receipt is rendered.
  4. Customer input values in Name, Email, and Shipping Address remain intact without being cleared.
  5. No new order reference or charge is recorded.
- **Actual Result**: Passed as expected. Clicking "Place order" with an empty cart halted submission immediately. The accessible alert message "Your cart is empty. Add at least one product." was displayed. No order confirmation was rendered, zero orders were placed in the session ledger, and customer input details (Name, Email, Address) remained completely preserved in the form fields.
- **Evidence**: Verified via human exploratory testing on local preview (`http://localhost:4173`).
- **Status**: **PASS**

---

### TC-MAN02: Rapid Physical Double-Click on "Place Order"

- **Test ID**: `TC-MAN02`
- **Priority**: Critical (P0)
- **Target Feature**: Concurrency & Double-Click Idempotency Protection
- **Preconditions**:
  1. Open a clean browser window.
  2. Navigate to `http://localhost:4173`.
  3. Ensure application is in initial state (0 orders placed this session).
- **Steps**:
  1. Click "Add to cart" for "Synthetic Widget A" (Quantity = 1, Line Total = ₹199.99).
  2. In "Full name", type: `Asha Rao`.
  3. In "Email", type: `asha@example.com`.
  4. In "Shipping address", type: `12 Test Street, Anna Nagar, Chennai - 600040`.
  5. Position the physical mouse cursor directly over the "Place order" button.
  6. Rapidly and repeatedly double-click the physical mouse button (two clicks in < 150ms).
- **Expected Results**:
  1. Upon the first physical click, the button immediately acquires the synchronous lock and switches to the processing state (`"Processing order…"` with spinner).
  2. The second click is discarded by the synchronous mutex before state re-render.
  3. Exactly ONE order confirmation screen appears.
  4. The screen displays: `"Orders placed this session: 1"`.
  5. Exactly ONE unique order reference (e.g. `ORD-261127-0001-XX`) is displayed.
  6. The reference code and total remain stable without flickering or mutating.
- **Actual Result**: Passed as expected. Rapidly double-clicking the physical mouse button on "Place order" immediately triggered the synchronous mutex lock and processing state. Exactly one order confirmation was generated. The screen displayed "Orders placed this session: 1" and exactly one unique order reference was rendered, with no mutation or double creation.
- **Evidence**: Verified via human manual stress testing on local preview (`http://localhost:4173`).
- **Status**: **PASS**

---

## 3. Manual Testing Summary Table

| Test Case ID | Scenario Description | Priority | Execution Type | Execution Status |
|---|---|:---:|:---:|:---:|
| `TC-MAN01` | Empty-cart checkout prevention & field preservation | High | Manual Exploratory | **PASS** |
| `TC-MAN02` | Rapid physical mouse double-click duplicate order prevention | Critical | Manual Stress | **PASS** |
