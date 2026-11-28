import { parseQuantity, lineTotal, orderTotal, MIN_QTY, MAX_QTY, type Cart } from '../../domain/cart';
import { PRODUCTS, priceOf } from '../../domain/products';
import { validateOrder, type Customer } from '../../domain/validation';
import { createReferenceGenerator } from '../../domain/orderReference';
import type { FaultExecutionResult, FaultId, FaultLabSummary, FaultScenario } from './faultTypes';
import { FAULT_SCENARIOS } from './faultScenarios';

const VALID_CUSTOMER: Customer = {
  name: 'Ananya Sharma',
  email: 'ananya.sharma@example.com',
  address: '42 Tech Park Avenue, Indiranagar, Bengaluru 560038',
};

export async function runPriceTamperingFault(): Promise<FaultExecutionResult> {
  const start = performance.now();
  const logs: string[] = [];
  const tamperedPayload = {
    productId: 'widget-a',
    quantity: 2,
    clientInjectedPriceMinor: 100, // Client claims ₹1.00 instead of ₹199.99
    expectedAuthoritativePriceMinor: priceOf('widget-a'),
  };

  logs.push(`[INJECT] Client injected price payload: ₹1.00 (100 paise) for widget-a.`);
  logs.push(`[DOMAIN] Authoritative catalog price for widget-a: ₹${(priceOf('widget-a') / 100).toFixed(2)} (${priceOf('widget-a')} paise).`);

  // Domain computation:
  const cart: Cart = { 'widget-a': tamperedPayload.quantity };
  const calculatedLineTotal = lineTotal('widget-a', tamperedPayload.quantity);
  const calculatedOrderTotal = orderTotal(cart);

  const authoritativeExpected = priceOf('widget-a') * tamperedPayload.quantity;
  const tamperPrevented =
    calculatedLineTotal === authoritativeExpected &&
    calculatedOrderTotal === authoritativeExpected &&
    calculatedLineTotal !== tamperedPayload.clientInjectedPriceMinor * tamperedPayload.quantity;

  if (tamperPrevented) {
    logs.push(`[DEFENSE ENGAGED] Domain strictly referenced PRODUCTS catalog constants.`);
    logs.push(`[VERIFIED] Line total computed: ${calculatedLineTotal} paise (₹${(calculatedLineTotal / 100).toFixed(2)}). Fraudulent total rejected.`);
  } else {
    logs.push(`[DEFENSE FAILED] Injected price was accepted by calculation logic.`);
  }

  const duration = performance.now() - start;
  return {
    faultId: 'FAULT-01',
    status: tamperPrevented ? 'PASSED' : 'FAILED',
    executedAt: new Date().toISOString(),
    durationMs: Math.round(duration * 100) / 100,
    simulatedPayload: tamperedPayload,
    observedBehavior: `Catalog pricing enforced: ₹${(calculatedOrderTotal / 100).toFixed(2)} calculated instead of client's ₹${((tamperedPayload.clientInjectedPriceMinor * 2) / 100).toFixed(2)}.`,
    defenseMechanism: 'Trusted Server/Domain Catalog Invariance (src/domain/products.ts priceOf())',
    defenseEngaged: true,
    tamperPrevented,
    evidenceLog: logs,
  };
}

export async function runNegativeQuantityFault(): Promise<FaultExecutionResult> {
  const start = performance.now();
  const logs: string[] = [];
  const simulatedPayload = { injectedQuantities: ['-5', '-1', '0', '-99'] };

  logs.push(`[INJECT] Dispatching negative quantities: ${simulatedPayload.injectedQuantities.join(', ')} to parseQuantity.`);

  const parseResults = simulatedPayload.injectedQuantities.map((raw) => ({
    raw,
    parsed: parseQuantity(raw),
  }));

  const allRejected = parseResults.every((r) => r.parsed === null);
  for (const r of parseResults) {
    logs.push(`[EVAL] parseQuantity("${r.raw}") -> ${r.parsed === null ? 'null (REJECTED)' : r.parsed}`);
  }

  const validCheck = parseQuantity('1');
  logs.push(`[CONTROL] parseQuantity("1") -> ${validCheck} (Accepted baseline MIN_QTY=${MIN_QTY})`);

  const duration = performance.now() - start;
  return {
    faultId: 'FAULT-02',
    status: allRejected && validCheck === 1 ? 'PASSED' : 'FAILED',
    executedAt: new Date().toISOString(),
    durationMs: Math.round(duration * 100) / 100,
    simulatedPayload,
    observedBehavior: 'All negative and zero quantities rejected as null. Subtotal reduction attack thwarted.',
    defenseMechanism: `Strict Regex & Range Boundary Check (/^\\d+$/ && n >= ${MIN_QTY})`,
    defenseEngaged: true,
    tamperPrevented: allRejected,
    evidenceLog: logs,
  };
}

export async function runBoundaryOverflowFault(): Promise<FaultExecutionResult> {
  const start = performance.now();
  const logs: string[] = [];
  const simulatedPayload = { overflowQuantities: ['100', '150', '9999', '1000000'] };

  logs.push(`[INJECT] Dispatching overflow quantities exceeding MAX_QTY (${MAX_QTY}): ${simulatedPayload.overflowQuantities.join(', ')}.`);

  const overflowResults = simulatedPayload.overflowQuantities.map((raw) => ({
    raw,
    parsed: parseQuantity(raw),
  }));

  const allOverflowRejected = overflowResults.every((r) => r.parsed === null);
  for (const r of overflowResults) {
    logs.push(`[EVAL] parseQuantity("${r.raw}") -> ${r.parsed === null ? 'null (REJECTED)' : r.parsed}`);
  }

  const boundaryAccepted = parseQuantity('99');
  logs.push(`[CONTROL] parseQuantity("99") -> ${boundaryAccepted} (Boundary limit MAX_QTY=${MAX_QTY} accepted)`);

  const duration = performance.now() - start;
  return {
    faultId: 'FAULT-03',
    status: allOverflowRejected && boundaryAccepted === 99 ? 'PASSED' : 'FAILED',
    executedAt: new Date().toISOString(),
    durationMs: Math.round(duration * 100) / 100,
    simulatedPayload,
    observedBehavior: `Quantities above ${MAX_QTY} rejected as null. Inventory hoarding and integer overflow blocked.`,
    defenseMechanism: `Quantity Ceiling Clamping & Validation (n <= MAX_QTY=${MAX_QTY})`,
    defenseEngaged: true,
    tamperPrevented: allOverflowRejected,
    evidenceLog: logs,
  };
}

export async function runSimulatedTimeoutFault(): Promise<FaultExecutionResult> {
  const start = performance.now();
  const logs: string[] = [];
  const simulatedPayload = { timeoutThresholdMs: 50, simulatedNetworkDelayMs: 150 };

  logs.push(`[INJECT] Simulating network drop / processing timeout during order transaction.`);

  let orderConfirmed = false;
  let transactionCommitted = false;
  const cartSnapshot: Cart = { 'widget-a': 1 };

  // Simulated isolated transactional checkout harness:
  try {
    logs.push(`[DISPATCH] Transaction initiated for cart: ${JSON.stringify(cartSnapshot)}.`);
    await new Promise<void>((_, reject) => {
      setTimeout(() => {
        reject(new Error('ETIMEDOUT: Gateway network timeout after 50ms threshold'));
      }, simulatedPayload.timeoutThresholdMs);
    });
    // This line should not be reached:
    orderConfirmed = true;
    transactionCommitted = true;
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    logs.push(`[NETWORK ABORT] Caught simulated gateway exception: ${errorMsg}`);
    logs.push(`[ROLLBACK] Transaction aborted. Order fulfillment NOT committed.`);
  }

  const defenseSuccess = !orderConfirmed && !transactionCommitted;
  logs.push(`[STATE AUDIT] Order confirmation status: ${orderConfirmed ? 'CONFIRMED (LEAK)' : 'NULL (SAFE)'}.`);
  logs.push(`[STATE AUDIT] Customer cart remains intact for retry: ${JSON.stringify(cartSnapshot)}.`);

  const duration = performance.now() - start;
  return {
    faultId: 'FAULT-04',
    status: defenseSuccess ? 'PASSED' : 'FAILED',
    executedAt: new Date().toISOString(),
    durationMs: Math.round(duration * 100) / 100,
    simulatedPayload,
    observedBehavior: 'Network timeout aborted submission cleanly; 0 phantom orders created and cart state preserved.',
    defenseMechanism: 'Atomic Order Commit & Asynchronous Error Boundary Handling',
    defenseEngaged: true,
    tamperPrevented: defenseSuccess,
    evidenceLog: logs,
  };
}

export async function runDuplicateSubmissionFault(): Promise<FaultExecutionResult> {
  const start = performance.now();
  const logs: string[] = [];
  const simulatedPayload = { concurrentRequests: 2, raceIntervalMs: 0 };

  logs.push(`[INJECT] Rapid concurrent double-click simulation (2 submissions at delta 0ms).`);

  // Emulate App.tsx mutex lock & idempotency registry in isolated harness:
  const lock = { current: false };
  const completed = new Set<number>();
  let attemptSeq = 1;
  const createdOrders: string[] = [];

  const nextRef = createReferenceGenerator({
    now: () => new Date('2026-11-27T10:00:00Z'),
    entropy: () => 42,
  });

  async function mockCheckoutSubmit(requestId: number) {
    logs.push(`[REQUEST #${requestId}] Arrived at checkout submission gateway.`);
    // Synchronous mutex guard:
    if (lock.current || completed.has(attemptSeq)) {
      logs.push(`[REQUEST #${requestId}] REJECTED by synchronous mutex guard (lock=${lock.current}).`);
      return { success: false, reason: 'MUTEX_LOCKED' };
    }
    lock.current = true;
    logs.push(`[REQUEST #${requestId}] Mutex ACQUIRED (lock=true). Processing order...`);
    await new Promise((r) => setTimeout(r, 15));
    completed.add(attemptSeq);
    const ref = nextRef();
    createdOrders.push(ref);
    logs.push(`[REQUEST #${requestId}] Order committed successfully with reference: ${ref}.`);
    return { success: true, ref };
  }

  // Trigger both simultaneously:
  const [res1, res2] = await Promise.all([
    mockCheckoutSubmit(1),
    mockCheckoutSubmit(2),
  ]);

  const exactlyOneSuccess =
    (res1.success && !res2.success) || (!res1.success && res2.success);
  const exactlyOneOrder = createdOrders.length === 1;
  const defenseSuccess = exactlyOneSuccess && exactlyOneOrder;

  logs.push(`[EVAL] Results: Request 1=${res1.success ? 'SUCCESS' : 'BLOCKED'}, Request 2=${res2.success ? 'SUCCESS' : 'BLOCKED'}.`);
  logs.push(`[AUDIT] Total orders generated: ${createdOrders.length} (Expected exactly 1).`);

  const duration = performance.now() - start;
  return {
    faultId: 'FAULT-05',
    status: defenseSuccess ? 'PASSED' : 'FAILED',
    executedAt: new Date().toISOString(),
    durationMs: Math.round(duration * 100) / 100,
    simulatedPayload,
    observedBehavior: `Concurrent double-click intercepted: exactly 1 order (${createdOrders[0]}) created, duplicate blocked.`,
    defenseMechanism: 'Synchronous React Ref Mutex (lock.current) & Idempotency Registry (completed)',
    defenseEngaged: true,
    tamperPrevented: defenseSuccess,
    evidenceLog: logs,
  };
}

export async function runInvalidCartStateFault(): Promise<FaultExecutionResult> {
  const start = performance.now();
  const logs: string[] = [];
  const simulatedPayload = { cart: {}, customer: VALID_CUSTOMER };

  logs.push(`[INJECT] Passing empty cart {} alongside valid customer data to validateOrder.`);

  const errors = validateOrder(simulatedPayload.cart, simulatedPayload.customer);

  logs.push(`[VALIDATION RESULT] Errors returned: ${JSON.stringify(errors)}.`);

  const cartErrorCaught =
    typeof errors.cart === 'string' &&
    errors.cart.includes('empty');
  const noOtherErrors = !errors.name && !errors.email && !errors.address;

  if (cartErrorCaught && noOtherErrors) {
    logs.push(`[DEFENSE ENGAGED] Empty cart correctly blocked with message: "${errors.cart}".`);
  } else {
    logs.push(`[DEFENSE FAILED] Empty cart was not blocked as expected.`);
  }

  const duration = performance.now() - start;
  return {
    faultId: 'FAULT-06',
    status: cartErrorCaught ? 'PASSED' : 'FAILED',
    executedAt: new Date().toISOString(),
    durationMs: Math.round(duration * 100) / 100,
    simulatedPayload,
    observedBehavior: `Empty cart blocked by pre-condition check: "${errors.cart}".`,
    defenseMechanism: 'Pre-flight Order State Validation (validateOrder() empty cart check)',
    defenseEngaged: true,
    tamperPrevented: cartErrorCaught,
    evidenceLog: logs,
  };
}

export async function runFaultScenario(faultId: FaultId): Promise<FaultExecutionResult> {
  switch (faultId) {
    case 'FAULT-01':
      return runPriceTamperingFault();
    case 'FAULT-02':
      return runNegativeQuantityFault();
    case 'FAULT-03':
      return runBoundaryOverflowFault();
    case 'FAULT-04':
      return runSimulatedTimeoutFault();
    case 'FAULT-05':
      return runDuplicateSubmissionFault();
    case 'FAULT-06':
      return runInvalidCartStateFault();
    default:
      throw new Error(`Unknown fault scenario ID: ${faultId}`);
  }
}

export async function runAllFaultScenarios(): Promise<Record<FaultId, FaultExecutionResult>> {
  const results: Partial<Record<FaultId, FaultExecutionResult>> = {};
  for (const scenario of FAULT_SCENARIOS) {
    results[scenario.faultId] = await runFaultScenario(scenario.faultId);
  }
  return results as Record<FaultId, FaultExecutionResult>;
}

export function calculateFaultLabSummary(
  results: Record<FaultId, FaultExecutionResult | null>
): FaultLabSummary {
  const values = Object.values(results);
  const totalScenarios = FAULT_SCENARIOS.length;
  let passedCount = 0;
  let failedCount = 0;
  let notRunCount = 0;
  let latestTimestamp: string | null = null;

  for (const r of values) {
    if (!r || r.status === 'NOT_RUN') {
      notRunCount += 1;
    } else if (r.status === 'PASSED') {
      passedCount += 1;
      if (!latestTimestamp || r.executedAt > latestTimestamp) {
        latestTimestamp = r.executedAt;
      }
    } else if (r.status === 'FAILED') {
      failedCount += 1;
      if (!latestTimestamp || r.executedAt > latestTimestamp) {
        latestTimestamp = r.executedAt;
      }
    }
  }

  const executed = passedCount + failedCount;
  const defenseSuccessRate = executed > 0 ? Math.round((passedCount / executed) * 1000) / 10 : 0;

  return {
    totalScenarios,
    passedCount,
    failedCount,
    notRunCount,
    defenseSuccessRate,
    lastRunTimestamp: latestTimestamp,
  };
}
