# Risk Register — FyndHacks Risk-Traced Checkout

## 1. Risk Assessment Methodology

Risks are evaluated using a standard 5×5 Risk Matrix:
- **Likelihood (L)**: 1 (Rare) to 5 (Almost Certain)
- **Impact (I)**: 1 (Insignificant) to 5 (Catastrophic)
- **Risk Score**: $\text{Score} = L \times I$
- **Priority Bands**:
  - **Critical (15–25)**: Immediate threat to financial integrity or transaction safety. Requires automated blocking controls.
  - **High (10–14)**: Severe impact on user transaction flow, data validity, or revenue.
  - **Medium (5–9)**: Degraded customer experience, data inconsistency, or boundary edge cases.
  - **Low (1–4)**: Minor cosmetic or non-blocking inconvenience.

---

## 2. Risk Matrix Summary Table

| Risk ID | Risk Title & Description | Likelihood (1–5) | Impact (1–5) | Risk Score | Priority | Mitigation Architecture | Linked Test IDs |
|---|---|:---:|:---:|:---:|:---:|---|---|
| **R-01** | **Floating-Point Financial Drift**<br>Standard JS float math (`49.10 * 3 = 147.29999999999998`) causes calculation errors, ledger drift, and customer over/undercharges. | 4 | 5 | **20** | **Critical** | All monetary values are maintained strictly in **integer paise** (`priceMinor`). Floating-point arithmetic is prohibited; currency formatting occurs strictly at the presentation boundary via `Intl.NumberFormat('en-IN')`. | `UNIT-CART-01`<br>`UNIT-CART-02`<br>`TC-M03`<br>`TC-E10` |
| **R-02** | **Duplicate Order Creation (Double-Click Race Condition)**<br>Rapid or impatient clicks on the "Place Order" button trigger concurrent execution threads, creating duplicate orders, charging customers twice, or corrupting state. | 4 | 5 | **20** | **Critical** | 3-layer defensive lock: (1) Synchronous React ref mutex (`lock.current = true`) before asynchronous delay, (2) UI disabled state (`disabled={locked}`), (3) Client idempotency key registry (`completed.current.add(attempt.current)`). | `TC-S01`<br>`TC-MAN02`<br>`STABILITY-100` |
| **R-03** | **Empty Cart Checkout Submission**<br>User submits checkout without selecting any products, creating zero-value phantom orders in the ledger. | 3 | 4 | **12** | **High** | Domain-level validation (`validateOrder`) checks `Object.keys(cart).length === 0` and halts execution, displaying an accessible inline alert banner. | `UNIT-VAL-02`<br>`TC-V01`<br>`TC-MAN01` |
| **R-04** | **Invalid / Malformed Customer Data**<br>Missing shipping address, malformed email addresses, or whitespace-only names bypass submission validation. | 4 | 3 | **12** | **High** | Regex-enforced email validation (`/^[^\s@]+@[^\s@]+\.[^\s@]+$/`) and string trimming (`.trim()`) across all required text fields. Immediate programmatic focus to the first invalid field. | `UNIT-VAL-03`<br>`UNIT-VAL-04`<br>`TC-M02`<br>`TC-E01`<br>`TC-E02`<br>`TC-E03` |
| **R-05** | **Customer Input Loss on Validation Error**<br>Form validation failure clears user-entered text, forcing the customer to retype details, increasing checkout abandonment. | 3 | 3 | **9** | **Medium** | Form state is controlled independently from error state. Validation errors highlight fields and display inline messages without clearing the `customer` state object. | `TC-E04`<br>`TC-E05` |
| **R-06** | **Cart Quantity Manipulation & Boundary Violations**<br>Users input negative quantities, non-integers, strings, or values exceeding operational boundaries (1–99). | 3 | 3 | **9** | **Medium** | Strict domain parser `parseQuantity()` validates regex `^\d+$` and bounds `1 <= q <= 99`. Stepper buttons disable at boundary limits (1 and 99); invalid typed text triggers inline alert and blur-resets to the previous valid integer. | `UNIT-QTY-01`<br>`UNIT-QTY-02`<br>`TC-E09` |
| **R-07** | **Cart State Inconsistency on Removal**<br>Removing items from a multi-product cart fails to recalculate line items or leaves residual prices in order total. | 2 | 4 | **8** | **Medium** | Immutable state deletion (`delete n[id]`) ensures state purity; order totals are derived functions of the cart state rather than independently mutated variables. | `TC-E07`<br>`TC-E08` |
| **R-08** | **Order Reference Collision**<br>Two simultaneous or consecutive orders generate identical order reference codes, breaking audit trails. | 2 | 4 | **8** | **Medium** | Reference generator combines ISO-8601 UTC date tokens (`YYMMDD`), 4-digit sequential session integers (`0001`), and cryptographic hardware entropy (`crypto.getRandomValues(new Uint16Array(1))[0]` mod 1296) formatted in base-36. | `UNIT-REF-01`<br>`UNIT-REF-02`<br>`TC-M01`<br>`TC-S01` |
| **R-09** | **Mobile / Responsive Layout Breakage**<br>Checkout elements overlap, text clips, or horizontal scrolling prevents mobile users from completing payment. | 2 | 4 | **8** | **Medium** | Mobile-first CSS media queries (`max-width: 1023px`, `max-width: 767px`), CSS box-sizing resets, and automated Playwright assertions testing `scrollWidth <= clientWidth` across 1440px, 768px, and 375px. | `E2E-VIS-01`<br>`E2E-VIS-02`<br>`E2E-VIS-03` |

---

## 3. Risk Mitigation Lifecycle & Verification

1. **Static Analysis & Type Safety**: TypeScript strict mode (`tsc --noEmit`) ensures domain types and component props are strictly enforced at build time.
2. **Deterministic Domain Testing**: Vitest runs integer arithmetic assertions to ensure zero floating point drift.
3. **Playwright End-to-End Automation**: Full browser testing against realistic user journeys and rapid race-condition simulation.
4. **Stress & Stability Verification**: 20 consecutive repetitions (100 total runs) across mandatory tests to guarantee zero flakiness in production environments.
