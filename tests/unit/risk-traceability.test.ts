import { describe, it, expect } from 'vitest';
import {
  calculateRiskScore,
  classifySeverity,
  prioritizeRisks,
  filterRisks,
  calculateRiskPortfolioStats,
  validateRiskLevel,
  createRiskDefinition,
} from '../../src/platform/risk/riskEngine';
import { CORE_RISKS } from '../../src/platform/risk/riskData';
import {
  computeTraceabilitySummary,
  findCoverageGaps,
  getRequirementsForTest,
  getTestsForRequirement,
} from '../../src/platform/traceability/traceabilityEngine';
import {
  REQUIREMENTS,
  TEST_CASES,
  TRACEABILITY_MAPPINGS,
} from '../../src/platform/traceability/traceabilityData';

describe('Risk Intelligence Engine', () => {
  describe('calculateRiskScore & validation', () => {
    it('calculates 4 x 5 = 20 exactly', () => {
      expect(calculateRiskScore(4, 5)).toBe(20);
    });

    it('calculates minimum boundary 1 x 1 = 1', () => {
      expect(calculateRiskScore(1, 1)).toBe(1);
    });

    it('calculates maximum boundary 5 x 5 = 25', () => {
      expect(calculateRiskScore(5, 5)).toBe(25);
    });

    it.each([0, -1, 6, 1.5, NaN, '3' as any])('rejects invalid likelihood: %s', (val) => {
      expect(() => validateRiskLevel(val, 'Likelihood')).toThrow(/must be an integer between 1 and 5/);
    });

    it.each([0, 7, -5, 2.2, null as any])('rejects invalid impact: %s', (val) => {
      expect(() => validateRiskLevel(val, 'Impact')).toThrow(/must be an integer between 1 and 5/);
    });
  });

  describe('classifySeverity', () => {
    it('classifies Critical for scores 15 to 25', () => {
      expect(classifySeverity(15)).toBe('CRITICAL');
      expect(classifySeverity(20)).toBe('CRITICAL');
      expect(classifySeverity(25)).toBe('CRITICAL');
    });

    it('classifies High for scores 10 to 14', () => {
      expect(classifySeverity(10)).toBe('HIGH');
      expect(classifySeverity(12)).toBe('HIGH');
      expect(classifySeverity(14)).toBe('HIGH');
    });

    it('classifies Medium for scores 5 to 9', () => {
      expect(classifySeverity(5)).toBe('MEDIUM');
      expect(classifySeverity(8)).toBe('MEDIUM');
      expect(classifySeverity(9)).toBe('MEDIUM');
    });

    it('classifies Low for scores 1 to 4', () => {
      expect(classifySeverity(1)).toBe('LOW');
      expect(classifySeverity(4)).toBe('LOW');
    });

    it.each([0, -1, 26, 100])('rejects out-of-bounds scores: %s', (score) => {
      expect(() => classifySeverity(score)).toThrow(/score must be between 1 and 25/);
    });
  });

  describe('prioritization and filtering', () => {
    it('sorts risks deterministically in descending order of inherent score', () => {
      const sorted = prioritizeRisks(CORE_RISKS, 'inherent', 'desc');
      expect(sorted[0].inherentScore).toBeGreaterThanOrEqual(sorted[1].inherentScore);
      expect(sorted[0].riskId).toBe('R-02'); // R-01 and R-02 both 20, R-02 sorted first deterministically
    });

    it('filters risks by severity', () => {
      const criticals = filterRisks(CORE_RISKS, { severity: 'CRITICAL' });
      expect(criticals.length).toBe(2); // R-01 and R-02
      expect(criticals.every((r) => r.inherentSeverity === 'CRITICAL')).toBe(true);
    });

    it('filters risks by search keyword', () => {
      const matches = filterRisks(CORE_RISKS, { search: 'Floating-Point' });
      expect(matches.length).toBe(1);
      expect(matches[0].riskId).toBe('R-01');
    });

    it('computes portfolio stats accurately', () => {
      const stats = calculateRiskPortfolioStats(CORE_RISKS);
      expect(stats.totalRisks).toBe(9);
      expect(stats.totalInherentScore).toBeGreaterThan(stats.totalResidualScore);
      expect(stats.reductionPercentage).toBeGreaterThan(0);
      expect(stats.countBySeverity.CRITICAL).toBe(2);
      expect(stats.residualCountBySeverity.CRITICAL).toBe(0); // All criticals mitigated to low/medium
    });
  });
});

describe('Traceability Engine', () => {
  it('computes 100% requirement coverage when all requirements are mapped', () => {
    const summary = computeTraceabilitySummary(REQUIREMENTS, CORE_RISKS, TEST_CASES, TRACEABILITY_MAPPINGS);
    expect(summary.totalRequirements).toBe(15);
    expect(summary.coveredRequirements).toBe(15);
    expect(summary.requirementCoveragePercentage).toBe(100);
    expect(summary.gaps.unmappedRequirements).toHaveLength(0);
  });

  it('computes 100% risk coverage when all risks have test links', () => {
    const summary = computeTraceabilitySummary(REQUIREMENTS, CORE_RISKS, TEST_CASES, TRACEABILITY_MAPPINGS);
    expect(summary.totalRisks).toBe(9);
    expect(summary.coveredRisks).toBe(9);
    expect(summary.riskCoveragePercentage).toBe(100);
    expect(summary.gaps.uncoveredRisks).toHaveLength(0);
  });

  it('detects unmapped requirements and unmitigated risks when gaps are introduced', () => {
    const unmappedReq = {
      reqId: 'REQ-99',
      title: 'Phantom Unmapped Req',
      description: 'Test gap',
      category: 'EDGE',
      criticality: 'HIGH' as const,
      targetComponents: ['none'],
    };
    const unmitigatedRisk = createRiskDefinition({
      riskId: 'R-99',
      title: 'Unmitigated Chaos Risk',
      description: 'Gap',
      category: 'FINANCIAL',
      likelihood: 5,
      impact: 5,
      mitigation: 'None',
      residualLikelihood: 5,
      residualImpact: 5,
      relatedRequirementIds: [],
      relatedTestCaseIds: [],
    });

    const gaps = findCoverageGaps(
      [...REQUIREMENTS, unmappedReq],
      [...CORE_RISKS, unmitigatedRisk],
      TEST_CASES,
      TRACEABILITY_MAPPINGS
    );

    expect(gaps.unmappedRequirements).toContain('REQ-99');
    expect(gaps.uncoveredRisks).toContain('R-99');
  });

  it('performs bidirectional lookup between requirements and tests', () => {
    const testsForReq12 = getTestsForRequirement('REQ-12', TRACEABILITY_MAPPINGS);
    expect(testsForReq12).toContain('TC-S01');
    expect(testsForReq12).toContain('TC-MAN02');

    const reqsForTCS01 = getRequirementsForTest('TC-S01', TRACEABILITY_MAPPINGS);
    expect(reqsForTCS01).toContain('REQ-12');
    expect(reqsForTCS01).toContain('REQ-10');
    expect(reqsForTCS01).toContain('REQ-11');
  });
});
