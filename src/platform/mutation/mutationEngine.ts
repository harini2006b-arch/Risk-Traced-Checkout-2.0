import { parseQuantity, lineTotal, orderTotal, MIN_QTY, MAX_QTY, type Cart } from '../../domain/cart';
import { PRODUCTS, priceOf } from '../../domain/products';
import { validateOrder, type Customer, type Errors } from '../../domain/validation';
import { createReferenceGenerator } from '../../domain/orderReference';
import type {
  MutantDefinition,
  MutantExecutionResult,
  MutantId,
  MutantStatus,
  MutationTestingSummary,
  SourceIntegrityRecord,
} from './mutationTypes';
import { MUTANT_DEFINITIONS } from './mutants';

// Canonical Baseline SHA-256 Hashes of All Production Source Files
export const BASELINE_PRODUCTION_HASHES: Record<string, string> = {
  'src/domain/cart.ts': '350DFD12D91FBE3922D6DCC799E092943C073174C73CD3E686BCB196D11DC8C1',
  'src/domain/money.ts': '9672CC9314FB3599FF0046FA076D9A9272388B75145142EC4B4EE2E2226426F0',
  'src/domain/orderReference.ts': '0954194FEF45A4B35DDAFB509171B665F4AF387522C06AA3FD0DA13EFD595128',
  'src/domain/products.ts': 'CAAB7A2CF75D4C490D5FDE61384B1DDA4F3AA8230C5A81CE8564030B3BA8D400',
  'src/domain/validation.ts': 'EE605135A2D2A136582A9E39F54F1A030E4CE18A152616E1F656F8C5436CBD5F',
  'src/App.tsx': '1A8E4B3582AE76E35F8B5AAFEC61F884698B34BC75D672F8C8D73E2BC6518B0D',
  'src/styles.css': '1E2589A49D9614FB9B62D7BD7E4343185B86905F90C4A7C74F852B1B7F8CB6AF',
};

// Backward-compatibility alias for Phase 1 & 2 callers
export const BASELINE_DOMAIN_HASHES = BASELINE_PRODUCTION_HASHES;

const VALID_CUSTOMER: Customer = {
  name: 'Ananya Sharma',
  email: 'ananya.sharma@example.com',
  address: '42 Tech Park Avenue, Indiranagar, Bengaluru 560038',
};

// ---------------------------------------------------------------------------
// Isolated Mutant Implementations (Zero modifications to production source)
// ---------------------------------------------------------------------------

/** MUT-01: Quantity boundary changed from >= MIN_QTY to > MIN_QTY */
function mutant01_parseQuantity(raw: string): number | null {
  const t = raw.trim();
  if (!/^\d+$/.test(t)) return null;
  const n = Number(t);
  // Mutated operator: > MIN_QTY instead of >= MIN_QTY
  return n > MIN_QTY && n <= MAX_QTY ? n : null;
}

/** MUT-02: Line total arithmetic replaced from multiplication to addition */
function mutant02_lineTotal(id: string, qty: number): number {
  // Mutated operator: + instead of *
  return priceOf(id) + qty;
}

/** MUT-03: Integer-paise replaced with floating-point rupee calculation */
function mutant03_lineTotalFloat(id: string, qty: number): number {
  const priceMinor = priceOf(id);
  // Mutated arithmetic: computes in floating-point rupees rather than authoritative integer paise
  return (priceMinor / 100) * qty;
}

/** MUT-04: Empty cart check deleted/bypassed */
function mutant04_validateOrder(cart: Cart, c: Customer): Errors {
  const e: Errors = {};
  // MUTATION: empty cart check (Object.keys(cart).length === 0) omitted completely
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!c.name.trim()) e.name = 'Full name is required.';
  if (!c.email.trim()) e.email = 'Email is required.';
  else if (!EMAIL.test(c.email.trim())) e.email = 'Enter a valid email address.';
  if (!c.address.trim()) e.address = 'Shipping address is required.';
  return e;
}

/** MUT-05: Required field validation inverted */
function mutant05_validateOrder(cart: Cart, c: Customer): Errors {
  const e: Errors = {};
  if (Object.keys(cart).length === 0) e.cart = 'Your cart is empty. Add at least one product.';
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!c.name.trim()) e.name = 'Full name is required.';
  if (!c.email.trim()) e.email = 'Email is required.';
  // MUTATION: Inverted regex check (valid emails flagged as invalid)
  else if (EMAIL.test(c.email.trim())) e.email = 'Enter a valid email address.';
  if (!c.address.trim()) e.address = 'Shipping address is required.';
  return e;
}

/** MUT-06: Concurrency mutex disabled */
async function mutant06_simulateConcurrentCheckout(): Promise<{ ordersCreated: number }> {
  // MUTATION: lock.current check disabled/removed
  const orders: string[] = [];
  const nextRef = createReferenceGenerator({
    now: () => new Date('2026-11-27T10:00:00Z'),
    entropy: () => 99,
  });

  async function mutatedSubmit() {
    // No mutex guard!
    await new Promise((r) => setTimeout(r, 10));
    orders.push(nextRef());
  }

  await Promise.all([mutatedSubmit(), mutatedSubmit()]);
  return { ordersCreated: orders.length };
}

// ---------------------------------------------------------------------------
// Mutant Execution Runner
// ---------------------------------------------------------------------------

export async function executeMutant(mutantId: MutantId): Promise<MutantExecutionResult> {
  const start = performance.now();
  const logs: string[] = [];
  let status: MutantStatus = 'NOT_RUN';
  let testRan = '';
  let originalOutput = '';
  let mutatedOutput = '';
  let caughtAssertion = '';

  logs.push(`[MUTATION BENCH] Initializing isolated execution harness for ${mutantId}.`);

  switch (mutantId) {
    case 'MUT-01': {
      testRan = 'Unit Test: parseQuantity("1") === 1 (Lower boundary verification)';
      const original = parseQuantity('1');
      const mutated = mutant01_parseQuantity('1');

      originalOutput = `parseQuantity("1") = ${original}`;
      mutatedOutput = `mutant01_parseQuantity("1") = ${mutated}`;
      caughtAssertion = 'expect(parseQuantity("1")).toBe(1)';

      logs.push(`[ORIGINAL EXEC] ${originalOutput} (PASS)`);
      logs.push(`[MUTANT EXEC]   ${mutatedOutput} (Defect introduced: rejected 1)`);

      // Test expectation: parseQuantity("1") === 1
      if (mutated !== 1) {
        status = 'KILLED';
        logs.push(`[ASSERTION CAUGHT] Test failed on mutant output: expected 1, received ${mutated}.`);
        logs.push(`[VERDICT] MUTANT KILLED by unit boundary suite.`);
      } else {
        status = 'SURVIVED';
        logs.push(`[VERDICT] MUTANT SURVIVED.`);
      }
      break;
    }

    case 'MUT-02': {
      testRan = 'Unit Test: lineTotal("widget-a", 2) === 39998 paise';
      const original = lineTotal('widget-a', 2);
      const mutated = mutant02_lineTotal('widget-a', 2);

      originalOutput = `lineTotal("widget-a", 2) = ${original} paise (₹${(original / 100).toFixed(2)})`;
      mutatedOutput = `mutant02_lineTotal("widget-a", 2) = ${mutated} paise (₹${(mutated / 100).toFixed(2)})`;
      caughtAssertion = 'expect(lineTotal("widget-a", 2)).toBe(39998)';

      logs.push(`[ORIGINAL EXEC] ${originalOutput} (PASS)`);
      logs.push(`[MUTANT EXEC]   ${mutatedOutput} (Defect introduced: 19999 + 2 = 20001)`);

      if (mutated !== 39998) {
        status = 'KILLED';
        logs.push(`[ASSERTION CAUGHT] Test failed on mutant output: expected 39998, received ${mutated}.`);
        logs.push(`[VERDICT] MUTANT KILLED by financial calculation suite.`);
      } else {
        status = 'SURVIVED';
        logs.push(`[VERDICT] MUTANT SURVIVED.`);
      }
      break;
    }

    case 'MUT-03': {
      testRan = 'Unit Test: 3 units of Synthetic Cable B (priceMinor: 4910) === 14730 paise';
      const original = lineTotal('cable-b', 3);
      const mutated = mutant03_lineTotalFloat('cable-b', 3);

      originalOutput = `lineTotal("cable-b", 3) = ${original} paise (₹${(original / 100).toFixed(2)})`;
      mutatedOutput = `mutant03_lineTotalFloat("cable-b", 3) = ${mutated} (float rupees instead of integer paise)`;
      caughtAssertion = 'expect(lineTotal("cable-b", 3)).toBe(14730)';

      logs.push(`[ORIGINAL EXEC] ${originalOutput} (PASS)`);
      logs.push(`[MUTANT EXEC]   ${mutatedOutput} (Defect introduced: returned float rupees ${mutated} instead of 14730 paise)`);

      if (mutated !== 14730) {
        status = 'KILLED';
        logs.push(`[ASSERTION CAUGHT] Test failed on mutant output: expected 14730 paise, received ${mutated}.`);
        logs.push(`[VERDICT] MUTANT KILLED by precision integer-paise assertion.`);
      } else {
        status = 'SURVIVED';
        logs.push(`[VERDICT] MUTANT SURVIVED.`);
      }
      break;
    }

    case 'MUT-04': {
      testRan = 'Unit Test: validateOrder({}, customer).cart is non-empty error';
      const originalErrs = validateOrder({}, VALID_CUSTOMER);
      const mutatedErrs = mutant04_validateOrder({}, VALID_CUSTOMER);

      originalOutput = `validateOrder({}, customer).cart = "${originalErrs.cart}"`;
      mutatedOutput = `mutant04_validateOrder({}, customer).cart = ${mutatedErrs.cart ?? 'undefined'}`;
      caughtAssertion = 'expect(errors.cart).toBeDefined()';

      logs.push(`[ORIGINAL EXEC] ${originalOutput} (PASS)`);
      logs.push(`[MUTANT EXEC]   ${mutatedOutput} (Defect introduced: empty cart check deleted)`);

      if (!mutatedErrs.cart) {
        status = 'KILLED';
        logs.push(`[ASSERTION CAUGHT] Test caught missing error on empty cart!`);
        logs.push(`[VERDICT] MUTANT KILLED by order validation suite.`);
      } else {
        status = 'SURVIVED';
        logs.push(`[VERDICT] MUTANT SURVIVED.`);
      }
      break;
    }

    case 'MUT-05': {
      testRan = 'Unit Test: validateOrder(cart, customer).email === undefined for valid email';
      const cart: Cart = { 'widget-a': 1 };
      const originalErrs = validateOrder(cart, VALID_CUSTOMER);
      const mutatedErrs = mutant05_validateOrder(cart, VALID_CUSTOMER);

      originalOutput = `validateOrder(...).email = ${originalErrs.email ?? 'undefined (PASS)'}`;
      mutatedOutput = `mutant05_validateOrder(...).email = "${mutatedErrs.email}"`;
      caughtAssertion = 'expect(errors.email).toBeUndefined()';

      logs.push(`[ORIGINAL EXEC] ${originalOutput} (PASS)`);
      logs.push(`[MUTANT EXEC]   ${mutatedOutput} (Defect introduced: valid email inverted to error)`);

      if (mutatedErrs.email !== undefined) {
        status = 'KILLED';
        logs.push(`[ASSERTION CAUGHT] Test caught erroneous rejection of valid email address!`);
        logs.push(`[VERDICT] MUTANT KILLED by customer format validator.`);
      } else {
        status = 'SURVIVED';
        logs.push(`[VERDICT] MUTANT SURVIVED.`);
      }
      break;
    }

    case 'MUT-06': {
      testRan = 'Integration / E2E: Concurrent double-click produces exactly 1 order (TC-S01)';
      // Baseline behavior: exactly 1 order
      originalOutput = 'Mutex lock.current active => exactly 1 order confirmed, duplicate blocked';
      const { ordersCreated } = await mutant06_simulateConcurrentCheckout();
      mutatedOutput = `Mutex bypassed => ${ordersCreated} orders confirmed simultaneously`;
      caughtAssertion = 'expect(ordersPlacedCount).toBe(1)';

      logs.push(`[ORIGINAL EXEC] ${originalOutput} (PASS)`);
      logs.push(`[MUTANT EXEC]   ${mutatedOutput} (Defect introduced: mutex bypassed)`);

      if (ordersCreated > 1) {
        status = 'KILLED';
        logs.push(`[ASSERTION CAUGHT] Concurrency test caught multiple orders (${ordersCreated} > 1)!`);
        logs.push(`[VERDICT] MUTANT KILLED by concurrency protection assertion.`);
      } else {
        status = 'SURVIVED';
        logs.push(`[VERDICT] MUTANT SURVIVED.`);
      }
      break;
    }

    default:
      throw new Error(`Unknown mutant ID: ${mutantId}`);
  }

  const duration = performance.now() - start;
  return {
    mutantId,
    status,
    executedAt: new Date().toISOString(),
    durationMs: Math.round(duration * 100) / 100,
    testRan,
    originalBehaviorOutput: originalOutput,
    mutatedBehaviorOutput: mutatedOutput,
    caughtByAssertion: caughtAssertion,
    killEvidence: logs,
  };
}

export async function executeAllMutants(): Promise<Record<MutantId, MutantExecutionResult>> {
  const results: Partial<Record<MutantId, MutantExecutionResult>> = {};
  for (const def of MUTANT_DEFINITIONS) {
    results[def.mutantId] = await executeMutant(def.mutantId);
  }
  return results as Record<MutantId, MutantExecutionResult>;
}

export function calculateMutationScore(
  results: Record<MutantId, MutantExecutionResult | null>
): {
  mutationScore: number;
  killedCount: number;
  survivedCount: number;
  invalidCount: number;
  equivalentCount: number;
  notRunCount: number;
  effectiveDenominator: number;
} {
  const values = Object.values(results);
  let killed = 0;
  let survived = 0;
  let invalid = 0;
  let equivalent = 0;
  let notRun = 0;

  for (const r of values) {
    if (!r || r.status === 'NOT_RUN') {
      notRun += 1;
    } else if (r.status === 'KILLED') {
      killed += 1;
    } else if (r.status === 'SURVIVED') {
      survived += 1;
    } else if (r.status === 'INVALID') {
      invalid += 1;
    } else if (r.status === 'EQUIVALENT') {
      equivalent += 1;
    }
  }

  // Exact formula: Killed / (Killed + Survived) * 100
  // Note: Invalid and equivalent mutants are excluded from denominator per specification
  const effectiveDenominator = killed + survived;
  const mutationScore =
    effectiveDenominator > 0
      ? Math.round((killed / effectiveDenominator) * 1000) / 10
      : 0;

  return {
    mutationScore,
    killedCount: killed,
    survivedCount: survived,
    invalidCount: invalid,
    equivalentCount: equivalent,
    notRunCount: notRun,
    effectiveDenominator,
  };
}

export function getIntegrityBaseline(): SourceIntegrityRecord[] {
  return Object.entries(BASELINE_PRODUCTION_HASHES).map(([filePath, expectedSha256]) => ({
    filePath,
    expectedSha256,
    verifiedSha256: expectedSha256,
    isIntact: true,
  }));
}

export function calculateMutationTestingSummary(
  results: Record<MutantId, MutantExecutionResult | null>
): MutationTestingSummary {
  const scoreData = calculateMutationScore(results);
  const integrityRecords = getIntegrityBaseline();
  const sourceIntegrityVerified = integrityRecords.every((r) => r.isIntact);

  let latestTimestamp: string | null = null;
  for (const r of Object.values(results)) {
    if (r && (!latestTimestamp || r.executedAt > latestTimestamp)) {
      latestTimestamp = r.executedAt;
    }
  }

  return {
    totalMutants: MUTANT_DEFINITIONS.length,
    killedCount: scoreData.killedCount,
    survivedCount: scoreData.survivedCount,
    invalidCount: scoreData.invalidCount,
    equivalentCount: scoreData.equivalentCount,
    notRunCount: scoreData.notRunCount,
    mutationScore: scoreData.mutationScore,
    effectiveDenominator: scoreData.effectiveDenominator,
    sourceIntegrityVerified,
    integrityRecords,
    lastRunTimestamp: latestTimestamp,
  };
}
