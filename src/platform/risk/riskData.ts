import { createRiskDefinition } from './riskEngine';
import { Risk } from './riskTypes';

/**
 * Structured risk definitions for the 9 core checkout failure modes.
 * Inherent scores reflect unprotected vulnerability;
 * Residual scores reflect verified risk reduction under implemented mitigation.
 */
export const CORE_RISKS: Risk[] = [
  createRiskDefinition({
    riskId: 'R-01',
    title: 'Floating-Point Financial Drift',
    description:
      'Standard JavaScript IEEE-754 floating-point arithmetic (e.g. 49.10 * 3 = 147.29999999999998) introduces rounding drift, resulting in inaccurate line item totals and ledger discrepancy.',
    category: 'FINANCIAL',
    likelihood: 4,
    impact: 5,
    mitigation:
      'All product prices, line totals, and order amounts are stored and calculated strictly in integer paise minor units (priceMinor). Currency conversion is deferred purely to UI presentation formatting via Intl.NumberFormat.',
    residualLikelihood: 1,
    residualImpact: 1,
    relatedRequirementIds: ['REQ-02', 'REQ-03', 'REQ-06'],
    relatedTestCaseIds: ['UNIT-CART-01', 'UNIT-CART-02', 'TC-M03', 'TC-E10'],
    status: 'VERIFIED',
  }),

  createRiskDefinition({
    riskId: 'R-02',
    title: 'Duplicate Order Creation (Double-Click Race Condition)',
    description:
      'Rapid or impatient double-clicks on the Place Order button fire concurrent submissions before React re-renders, causing duplicate order records and redundant charges.',
    category: 'CONCURRENCY',
    likelihood: 4,
    impact: 5,
    mitigation:
      'Three-layer defense: (1) Synchronous React ref mutex (lock.current = true) evaluated before asynchronous dispatch, (2) UI status disabling (disabled={locked}), (3) Client-side idempotency registry (completed.current.add(attempt.current)).',
    residualLikelihood: 1,
    residualImpact: 2,
    relatedRequirementIds: ['REQ-12'],
    relatedTestCaseIds: ['TC-S01', 'TC-MAN02'],
    status: 'VERIFIED',
  }),

  createRiskDefinition({
    riskId: 'R-03',
    title: 'Empty Cart Checkout Submission',
    description:
      'Customer attempts to submit an order with zero items in their cart, creating phantom zero-value orders on the transaction ledger.',
    category: 'VALIDATION',
    likelihood: 3,
    impact: 4,
    mitigation:
      'Domain validator validateOrder checks Object.keys(cart).length === 0, immediately halting checkout progression and displaying an accessible alert banner.',
    residualLikelihood: 1,
    residualImpact: 2,
    relatedRequirementIds: ['REQ-08'],
    relatedTestCaseIds: ['UNIT-VAL-02', 'TC-V01', 'TC-MAN01'],
    status: 'VERIFIED',
  }),

  createRiskDefinition({
    riskId: 'R-04',
    title: 'Invalid / Malformed Customer Data',
    description:
      'Customers submit empty addresses, malformed emails, or whitespace-only names, leading to undeliverable shipments and incomplete ledger records.',
    category: 'VALIDATION',
    likelihood: 4,
    impact: 3,
    mitigation:
      'Trimmed string validation (.trim()) on name and address, combined with standard RFC-compliant regex email verification (/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/). Programmatic focus redirects to the first invalid field.',
    residualLikelihood: 1,
    residualImpact: 2,
    relatedRequirementIds: ['REQ-07'],
    relatedTestCaseIds: ['UNIT-VAL-03', 'UNIT-VAL-04', 'TC-M02', 'TC-E01', 'TC-E02', 'TC-E03'],
    status: 'VERIFIED',
  }),

  createRiskDefinition({
    riskId: 'R-05',
    title: 'Customer Input Loss on Validation Error',
    description:
      'Encountering a validation error clears user-entered text, forcing customers to retype full shipping details and increasing cart abandonment.',
    category: 'USER_EXPERIENCE',
    likelihood: 3,
    impact: 3,
    mitigation:
      'Form state (customer) is decoupled from submission validation error state (errors). Inputs retain existing values when validation failures trigger.',
    residualLikelihood: 1,
    residualImpact: 1,
    relatedRequirementIds: ['REQ-09'],
    relatedTestCaseIds: ['TC-E04', 'TC-E05'],
    status: 'VERIFIED',
  }),

  createRiskDefinition({
    riskId: 'R-06',
    title: 'Cart Quantity Manipulation & Boundary Violations',
    description:
      'Users enter non-integer values, negative quantities, zeroes, or quantities exceeding system limits (> 99), corrupting cart totals.',
    category: 'DATA_INTEGRITY',
    likelihood: 3,
    impact: 3,
    mitigation:
      'parseQuantity validates exact integer regex ^\\d+$ and boundary range 1 <= q <= 99. Stepper buttons disable at bounds (1 and 99); invalid input prompts an inline warning and auto-reverts to previous valid quantity on blur.',
    residualLikelihood: 1,
    residualImpact: 2,
    relatedRequirementIds: ['REQ-05'],
    relatedTestCaseIds: ['UNIT-QTY-01', 'UNIT-QTY-02', 'TC-E09'],
    status: 'VERIFIED',
  }),

  createRiskDefinition({
    riskId: 'R-07',
    title: 'Cart State Inconsistency on Removal',
    description:
      'Removing products from a multi-item cart leaves stale quantities or fails to recalculate the aggregate order total.',
    category: 'DATA_INTEGRITY',
    likelihood: 2,
    impact: 4,
    mitigation:
      'Cart item removal creates an immutable state clone without the deleted key (delete n[id]). Order totals and line totals are derived pure functions rather than independently mutated variables.',
    residualLikelihood: 1,
    residualImpact: 1,
    relatedRequirementIds: ['REQ-04'],
    relatedTestCaseIds: ['TC-E07', 'TC-E08'],
    status: 'VERIFIED',
  }),

  createRiskDefinition({
    riskId: 'R-08',
    title: 'Order Reference Collision',
    description:
      'Simultaneous orders generate identical reference strings, breaking audit trails and financial reconciliation.',
    category: 'CONCURRENCY',
    likelihood: 2,
    impact: 4,
    mitigation:
      'createReferenceGenerator combines UTC date tokens (YYMMDD), a sequential 4-digit session counter (0001), and 16 bits of hardware cryptographic entropy (crypto.getRandomValues(new Uint16Array(1))[0]) formatted in base-36.',
    residualLikelihood: 1,
    residualImpact: 1,
    relatedRequirementIds: ['REQ-10'],
    relatedTestCaseIds: ['UNIT-REF-01', 'UNIT-REF-02', 'TC-M01', 'TC-S01'],
    status: 'VERIFIED',
  }),

  createRiskDefinition({
    riskId: 'R-09',
    title: 'Mobile / Responsive Layout Breakage',
    description:
      'Checkout components overlap, text clips, or horizontal scrolling prevents mobile users from completing payment.',
    category: 'COMPATIBILITY',
    likelihood: 2,
    impact: 4,
    mitigation:
      'Fluid CSS grid and flexbox layout with mobile-first media queries (1024px, 768px, 375px), automated scrollWidth <= clientWidth verification, and box-sizing resets.',
    residualLikelihood: 1,
    residualImpact: 1,
    relatedRequirementIds: ['REQ-13', 'REQ-14', 'REQ-15'],
    relatedTestCaseIds: ['E2E-VIS-01', 'E2E-VIS-02', 'E2E-VIS-03'],
    status: 'VERIFIED',
  }),
];
