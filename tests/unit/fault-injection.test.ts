import { describe, it, expect } from 'vitest';
import { FAULT_SCENARIOS } from '../../src/platform/faultInjection/faultScenarios';
import {
  runPriceTamperingFault,
  runNegativeQuantityFault,
  runBoundaryOverflowFault,
  runSimulatedTimeoutFault,
  runDuplicateSubmissionFault,
  runInvalidCartStateFault,
  runFaultScenario,
  calculateFaultLabSummary,
} from '../../src/platform/faultInjection/faultEngine';
import type { FaultExecutionResult, FaultId } from '../../src/platform/faultInjection/faultTypes';

describe('Fault Injection Lab — Scenario Definitions', () => {
  it('defines exactly 6 unique fault scenarios', () => {
    expect(FAULT_SCENARIOS).toHaveLength(6);
    const ids = FAULT_SCENARIOS.map((s) => s.faultId);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(6);
  });

  it('maps every scenario to a recognized risk ID and requirement ID', () => {
    for (const scenario of FAULT_SCENARIOS) {
      expect(scenario.relatedRiskId).toMatch(/^R-0[1-8]$/);
      expect(scenario.relatedRequirementId).toMatch(/^REQ-(0[1-9]|10)$/);
      expect(scenario.expectedBehavior.length).toBeGreaterThan(15);
      expect(scenario.safetyBoundary.length).toBeGreaterThan(15);
    }
  });
});

describe('Fault Injection Lab — Defense Execution', () => {
  it('FAULT-01: defeats client price tampering by using trusted catalog price', async () => {
    const result = await runPriceTamperingFault();
    expect(result.faultId).toBe('FAULT-01');
    expect(result.status).toBe('PASSED');
    expect(result.tamperPrevented).toBe(true);
    expect(result.defenseEngaged).toBe(true);
    // Catalog price for 2 widget-a is 39998 paise (₹399.98)
    expect(result.observedBehavior).toContain('399.98');
    expect(result.tamperPrevented).toBe(true);
    expect(result.simulatedPayload.clientInjectedPriceMinor).toBe(100);
  });

  it('FAULT-02: defeats negative quantity injection via parseQuantity boundary rejection', async () => {
    const result = await runNegativeQuantityFault();
    expect(result.faultId).toBe('FAULT-02');
    expect(result.status).toBe('PASSED');
    expect(result.tamperPrevented).toBe(true);
    expect(result.defenseMechanism).toContain('Regex & Range Boundary');
  });

  it('FAULT-03: defeats overflow quantities exceeding MAX_QTY (99)', async () => {
    const result = await runBoundaryOverflowFault();
    expect(result.faultId).toBe('FAULT-03');
    expect(result.status).toBe('PASSED');
    expect(result.tamperPrevented).toBe(true);
    expect(result.defenseMechanism).toContain('Quantity Ceiling Clamping');
  });

  it('FAULT-04: handles simulated network timeout cleanly without phantom orders', async () => {
    const result = await runSimulatedTimeoutFault();
    expect(result.faultId).toBe('FAULT-04');
    expect(result.status).toBe('PASSED');
    expect(result.tamperPrevented).toBe(true);
    expect(result.evidenceLog.some((l) => l.includes('Transaction aborted'))).toBe(true);
  });

  it('FAULT-05: intercepts rapid concurrent double-click with synchronous mutex', async () => {
    const result = await runDuplicateSubmissionFault();
    expect(result.faultId).toBe('FAULT-05');
    expect(result.status).toBe('PASSED');
    expect(result.tamperPrevented).toBe(true);
    expect(result.evidenceLog.some((l) => l.includes('Total orders generated: 1'))).toBe(true);
  });

  it('FAULT-06: blocks invalid empty cart state from advancing through checkout', async () => {
    const result = await runInvalidCartStateFault();
    expect(result.faultId).toBe('FAULT-06');
    expect(result.status).toBe('PASSED');
    expect(result.tamperPrevented).toBe(true);
    expect(result.observedBehavior).toContain('empty');
  });

  it('dispatches all scenarios accurately via runFaultScenario router', async () => {
    const allIds: FaultId[] = [
      'FAULT-01',
      'FAULT-02',
      'FAULT-03',
      'FAULT-04',
      'FAULT-05',
      'FAULT-06',
    ];

    for (const id of allIds) {
      const res = await runFaultScenario(id);
      expect(res.faultId).toBe(id);
      expect(res.status).toBe('PASSED');
      expect(res.durationMs).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('Fault Injection Lab — Summary Metrics', () => {
  it('correctly calculates summary statistics for mixed and complete states', () => {
    const mockResults: Record<FaultId, FaultExecutionResult | null> = {
      'FAULT-01': {
        faultId: 'FAULT-01',
        status: 'PASSED',
        executedAt: '2026-11-27T10:00:00Z',
        durationMs: 1.2,
        simulatedPayload: {},
        observedBehavior: '',
        defenseMechanism: '',
        defenseEngaged: true,
        tamperPrevented: true,
        evidenceLog: [],
      },
      'FAULT-02': {
        faultId: 'FAULT-02',
        status: 'FAILED',
        executedAt: '2026-11-27T10:01:00Z',
        durationMs: 1.5,
        simulatedPayload: {},
        observedBehavior: '',
        defenseMechanism: '',
        defenseEngaged: false,
        tamperPrevented: false,
        evidenceLog: [],
      },
      'FAULT-03': null,
      'FAULT-04': null,
      'FAULT-05': null,
      'FAULT-06': null,
    };

    const summary = calculateFaultLabSummary(mockResults);
    expect(summary.totalScenarios).toBe(6);
    expect(summary.passedCount).toBe(1);
    expect(summary.failedCount).toBe(1);
    expect(summary.notRunCount).toBe(4);
    expect(summary.defenseSuccessRate).toBe(50.0); // 1 / 2 * 100
    expect(summary.lastRunTimestamp).toBe('2026-11-27T10:01:00Z');
  });
});
