# Comprehensive Quality Engineering Test Plan — FyndHacks Risk-Traced Checkout

## 1. Executive Summary & Objective

The objective of this Test Plan is to provide an end-to-end Quality Engineering framework for the **FyndHacks Risk-Traced Checkout** application. This document establishes the scope, strategy, environments, automation suites, manual procedures, and acceptance criteria required to certify that the checkout application is mathematically precise, resilient against race conditions, accessible, and responsive across modern viewport resolutions.

---

## 2. Scope of Testing

### In-Scope
- **Financial & Monetary Accuracy**: Integer-paise calculations, INR currency representation, line item calculations, order total summaries, and zero floating-point drift.
- **Product Catalog & Cart Management**: Adding Synthetic Widget A and Synthetic Cable B, modifying quantities via stepper buttons (`−` / `+`) and keyboard input, boundary conditions (1 to 99), item removal, and empty-cart state transitions.
- **Form Validation & State Preservation**: Mandatory field checks (Full Name, Email, Shipping Address), whitespace-only detection, email RFC format verification, inline alert indicators, focus management, and customer state persistence upon validation failure.
- **Concurrency & Concurrency Protection**: Prevention of duplicate order submissions on rapid/impatient clicking via synchronous mutex locking, UI status disabling, and client-side idempotency keys.
- **Order Confirmation & Ledger Generation**: Cryptographically seeded unique reference generation (`ORD-YYMMDD-XXXX-YY`), itemized order summaries, total amounts paid, and session order counters.
- **Cross-Browser & Multi-Viewport Automation**: Chromium, Firefox, WebKit execution across desktop (1440px), tablet (768px), and mobile (375px) viewports with zero horizontal overflow.
- **Manual Exploratory Testing**: Controlled manual verification of empty cart blocking and physical rapid double-clicks.

### Out-of-Scope
- Remote backend APIs, payment gateway integrations (Razorpay, Stripe), and external database persistence.
- User authentication, multi-tenant accounts, or persistent cross-session shopping histories.
- Server-side distributed transaction locks (the system explicitly operates client-side).

---

## 3. Test Environments & Tooling

| Component | Specification / Tool | Purpose |
|---|---|---|
| **OS Runtime** | Windows 11 Pro / x64 | Execution Host Environment |
| **Node.js** | v20+ / npm v10+ | Runtime and Package Management |
| **Build Tooling** | Vite 8.4, TypeScript 5.8+ | Bundler & Static Type Checker |
| **Unit Test Framework**| Vitest 5.1 | Domain Calculation & Validation Unit Tests |
| **E2E Automation** | Playwright Test 1.65 | Multi-Browser End-to-End Automation |
| **Target Browsers** | Chromium 159, Firefox 159, WebKit 27.2 | Cross-Browser Compatibility Matrix |
| **Local Preview Server**| Vite Preview (`localhost:4173`) | Production-like Static Preview Server |

---

## 4. Quality Strategy & Testing Levels

```
                     ┌────────────────────────┐
                     │   Manual Verification  │  TC-MAN01, TC-MAN02
                     ├────────────────────────┤
                     │   End-to-End Tests     │  TC-M01..M03, TC-S01, TC-V01
                     │   (Multi-Browser)      │  TC-E01..E10, Responsive Visuals
                     ├────────────────────────┤
                     │   Domain Unit Tests    │  18 Tests (Paise Math,
                     │   (Vitest Runner)      │  Validation, Quantities, RefGen)
                     ├────────────────────────┤
                     │   Static Type Safety   │  TypeScript Strict Mode
                     └────────────────────────┘
```

1. **Layer 1: Static Type Checking**: Compiles with zero diagnostics (`tsc --noEmit`).
2. **Layer 2: Domain Unit Tests**: Pure unit tests isolated from the DOM, testing integer-paise math, regex validators, quantity limits, and reference generators.
3. **Layer 3: Playwright E2E Automation**: Browser automation running headless against the compiled production bundle (`npm run build && npm run preview`).
   - Accessible locators: `getByRole`, `getByLabel`, `getByTestId`.
   - Web-first assertions: `toBeVisible()`, `toHaveText()`, `toHaveValue()`.
   - Stability testing: 20x parallel execution to eliminate flakiness.
4. **Layer 4: Manual Test Procedures**: Step-by-step procedures to verify human-in-the-loop edge behaviors.

---

## 5. Entry & Exit Criteria

### Entry Criteria
1. Code compiles without TypeScript errors (`npm run build`).
2. All 18 domain unit tests pass with zero errors (`npm run test:unit`).
3. Playwright browser binaries (Chromium, Firefox, WebKit) are installed and accessible.
4. Local web server port `4173` is available.

### Exit Criteria
1. 100% of Mandatory E2E tests (`TC-M01`, `TC-M02`, `TC-M03`, `TC-S01`, `TC-V01`) pass.
2. 100% of Edge-Case tests (`TC-E01` through `TC-E10`) pass.
3. 20x repetition stability run achieves 100/100 passes with zero flaky failures.
4. Visual responsiveness tests confirm `scrollWidth <= clientWidth` on 1440px, 768px, and 375px.
5. Evidence screenshots exist in `evidence/`.
6. Traceability matrix maps 100% of hackathon requirements to test cases.

---

## 6. Functional & Boundary Test Suites

### 6.1 Monetary Calculations
- Line total = `priceMinor * quantity`.
- Order total = $\sum (\text{line totals})$.
- Verified against floating-point trap cases (e.g. `₹49.10 * 3 = ₹147.30`).

### 6.2 Cart Boundaries
- Lower bound: Minimum quantity = 1. Decrease button is disabled.
- Upper bound: Maximum quantity = 99. Increase button is disabled.
- Non-integer handling: `parseQuantity` rejects floats, negative values, and non-numeric characters.

### 6.3 Input Validation & Recovery
- Mandatory field enforcement (Name, Email, Address).
- Whitespace-only name (`'   '`) rejected.
- Invalid email format (`'not-an-email'`) rejected.
- Form values preserved upon submission failure.
- Immediate recovery and successful checkout upon field correction.

### 6.4 Concurrency & Duplicate Prevention
- Rapid double-clicks handled via synchronous mutex lock and idempotency tracking.
- Guarantees exactly one order placed per checkout submission.

---

## 7. Accessibility (a11y) Verification

- **Form Labels**: All form inputs are associated with explicit HTML `<label>` elements and matching `id` attributes.
- **ARIA Attributes**: `aria-invalid`, `aria-describedby`, and `role="alert"` for real-time error messages; `role="status"` for processing states.
- **Keyboard Navigation**: Tab indexing follows logical visual order; stepper inputs accept keyboard entries.
- **Contrast Ratios**: Emerald Green `#059669` and dark text `#172B24` against `#F8FAFC` background meet WCAG 2.1 AA standards for readability.

---

## 8. Known Limitations & Assumptions

- **Client-Side Lifecycle**: State is retained strictly in-memory within the active browser session. Hard page refreshes reset the cart and customer details.
- **Simulated Latency**: Network communication is simulated with a 500ms delay (`PROCESSING_MS`) to test race conditions without requiring external infrastructure.
