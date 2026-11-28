import type { FaultScenario } from './faultTypes';

export const FAULT_SCENARIOS: FaultScenario[] = [
  {
    faultId: 'FAULT-01',
    title: 'Price Tampering Attempt',
    category: 'FINANCIAL',
    description:
      'Client attempts to override the authoritative product price with an arbitrary lower value (e.g. ₹1.00 instead of ₹199.99) during cart calculation.',
    injectionMechanism:
      'Inject tampered item price in client cart payload and request order calculation.',
    targetComponent: 'src/domain/cart.ts (lineTotal, orderTotal) & src/domain/products.ts',
    relatedRequirementId: 'REQ-03',
    relatedRiskId: 'R-01',
    expectedBehavior:
      'Domain calculation strictly ignores client-supplied pricing, enforcing trusted catalog price (19999 paise) from PRODUCTS registry.',
    safetyBoundary:
      'Zero financial leakage; line total and order total computed solely from authoritative integer paise.',
  },
  {
    faultId: 'FAULT-02',
    title: 'Negative Quantity Injection',
    category: 'DATA_INTEGRITY',
    description:
      'Adversary injects a negative integer quantity (e.g. -5) into the cart line item to reduce subtotal or credit account balance.',
    injectionMechanism:
      'Invoke parseQuantity("-5") and attempt to dispatch negative quantity to cart state.',
    targetComponent: 'src/domain/cart.ts (parseQuantity, MIN_QTY)',
    relatedRequirementId: 'REQ-01',
    relatedRiskId: 'R-04',
    expectedBehavior:
      'parseQuantity rejects negative integers, returning null. Cart state mutation rejected without affecting balance.',
    safetyBoundary:
      'Quantity lower bound MIN_QTY = 1 strictly enforced; subtotal cannot decrease via negative units.',
  },
  {
    faultId: 'FAULT-03',
    title: 'Quantity Above Permitted Boundary',
    category: 'DATA_INTEGRITY',
    description:
      'User or script attempts to set quantity beyond maximum permitted unit boundary (e.g. 150 > MAX_QTY 99).',
    injectionMechanism:
      'Invoke parseQuantity("150") and evaluate upper boundary clamping.',
    targetComponent: 'src/domain/cart.ts (parseQuantity, MAX_QTY)',
    relatedRequirementId: 'REQ-01',
    relatedRiskId: 'R-04',
    expectedBehavior:
      'parseQuantity rejects numbers > MAX_QTY (99), returning null. UI stepper prevents increment above 99.',
    safetyBoundary:
      'Quantity upper bound MAX_QTY = 99 strictly enforced; prevents inventory hoard and integer overflow.',
  },
  {
    faultId: 'FAULT-04',
    title: 'Simulated Processing Timeout',
    category: 'CONCURRENCY',
    description:
      'Simulates high network latency, gateway timeout, or network drop during the asynchronous order submission window.',
    injectionMechanism:
      'Dispatch checkout request with an aborted or timed-out mock network promise, simulating gateway drop.',
    targetComponent: 'src/App.tsx (submit, lock, completed idempotency registry)',
    relatedRequirementId: 'REQ-10',
    relatedRiskId: 'R-08',
    expectedBehavior:
      'Order submission aborts cleanly without recording a fulfilled order; cart remains intact for retry and no phantom reference is registered.',
    safetyBoundary:
      'Transaction atomicity preserved; failed transactions never leave dangling confirmation records.',
  },
  {
    faultId: 'FAULT-05',
    title: 'Duplicate Order Submission Attempt',
    category: 'CONCURRENCY',
    description:
      'Rapid simultaneous double-click or replay of checkout submission within a 5-20ms window.',
    injectionMechanism:
      'Simultaneously trigger two concurrent checkout dispatch promises with identical customer details.',
    targetComponent: 'src/App.tsx (lock.current ref mutex & completed idempotency Set)',
    relatedRequirementId: 'REQ-07',
    relatedRiskId: 'R-02',
    expectedBehavior:
      'Synchronous lock ref immediately intercepts second request; exactly one order confirmation is generated.',
    safetyBoundary:
      'Strict single-execution guarantee; duplicate payments and duplicate shipment dispatch prevented.',
  },
  {
    faultId: 'FAULT-06',
    title: 'Invalid Cart State Injection',
    category: 'VALIDATION',
    description:
      'Attempting to invoke checkout validation or order processing with an empty cart ({}) or corrupted cart dictionary.',
    injectionMechanism:
      'Pass empty cart {} alongside valid customer data to validateOrder and submission routine.',
    targetComponent: 'src/domain/validation.ts (validateOrder)',
    relatedRequirementId: 'REQ-05',
    relatedRiskId: 'R-03',
    expectedBehavior:
      'validateOrder detects empty cart and produces errors.cart = "Your cart is empty. Add at least one product.", halting progression.',
    safetyBoundary:
      'Checkout cannot advance to payment or fulfillment without at least one valid cart line item.',
  },
];
