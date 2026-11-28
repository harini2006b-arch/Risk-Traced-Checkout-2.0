import { describe, it, expect, beforeEach } from 'vitest';
import {
  createDefect,
  updateDefectStatus,
  recordRetest,
  filterDefects,
  computeDefectSummaryStats,
  getAllDefects,
  getDefectById,
  resetDefectRegistry,
  validateDefectInput,
} from '../../src/platform/defects/defectRegistry';
import type { CreateDefectInput, DefectRecord } from '../../src/platform/defects/defectTypes';
import { computeQualityPlatformAnalytics } from '../../src/platform/analytics/analyticsEngine';

describe('Defect Management Registry & Quality Analytics Engine', () => {
  beforeEach(() => {
    resetDefectRegistry();
  });

  describe('Initial Clean State Invariant', () => {
    it('initializes with strictly 0 recorded defects', () => {
      const defects = getAllDefects();
      expect(defects).toHaveLength(0);

      const stats = computeDefectSummaryStats(defects);
      expect(stats.totalRecordedDefects).toBe(0);
      expect(stats.activeDefectsCount).toBe(0);
      expect(stats.openCount).toBe(0);
      expect(stats.closedCount).toBe(0);
      expect(stats.bySeverity.Critical).toBe(0);
      expect(stats.byPriority.P0).toBe(0);
    });
  });

  describe('Defect Validation Engine', () => {
    it('rejects input with missing mandatory fields', () => {
      const invalidInput: Partial<CreateDefectInput> = {
        title: '',
        description: '',
      };
      const errors = validateDefectInput(invalidInput as CreateDefectInput);

      expect(errors.title).toBeDefined();
      expect(errors.description).toBeDefined();
      expect(errors.severity).toBeDefined();
      expect(errors.priority).toBeDefined();
      expect(errors.expectedResult).toBeDefined();
      expect(errors.actualResult).toBeDefined();
      expect(errors.relatedRequirementId).toBeDefined();
      expect(errors.relatedRiskId).toBeDefined();
      expect(errors.environment).toBeDefined();
      expect(errors.viewport).toBeDefined();
    });

    it('rejects title shorter than 5 characters', () => {
      const errors = validateDefectInput({
        title: 'Bug',
        description: 'Valid description text here',
        severity: 'High',
        priority: 'P1',
        expectedResult: 'Expected something',
        actualResult: 'Actual something',
        relatedRequirementId: 'REQ-01',
        relatedRiskId: 'RSK-01',
        environment: 'Chrome 122',
        viewport: '1440x900',
      });
      expect(errors.title).toContain('at least 5 characters');
    });

    it('prevents defect creation when validation fails', () => {
      const result = createDefect({
        title: '',
        description: '',
        severity: 'Critical',
        priority: 'P0',
        expectedResult: '',
        actualResult: '',
        relatedRequirementId: '',
        relatedRiskId: '',
        environment: '',
        viewport: '',
      });

      expect(result.success).toBe(false);
      expect(result.defect).toBeUndefined();
      expect(result.errors).toBeDefined();
      expect(getAllDefects()).toHaveLength(0);
    });
  });

  describe('Defect Creation & ID Generation', () => {
    const validDefectPayload: CreateDefectInput = {
      title: 'Checkout total rounding error on boundary quantities',
      description: 'When quantity is 99, rounding inconsistency observed in subtotal.',
      severity: 'High',
      priority: 'P1',
      expectedResult: 'Total is strictly integer paise calculated without floating drift.',
      actualResult: 'Subtotal calculation shows 1 paisa discrepancy in edge case.',
      relatedRequirementId: 'REQ-01',
      relatedRiskId: 'RSK-01',
      environment: 'Chromium E2E Sandbox',
      viewport: '1440x900',
      reproductionSteps: '1. Add item\n2. Set qty to 99\n3. Observe line total',
      evidenceReferences: 'evidence/calc-err.png',
      assignedOwner: 'SDET Automation Lead',
    };

    it('creates a defect with sequential ID format DEF-001, DEF-002', () => {
      const first = createDefect(validDefectPayload);
      expect(first.success).toBe(true);
      expect(first.defect?.defectId).toBe('DEF-001');
      expect(first.defect?.status).toBe('Open');
      expect(first.defect?.auditHistory).toHaveLength(1);
      expect(first.defect?.auditHistory[0].action).toBe('DEFECT_CREATED');

      const second = createDefect({
        ...validDefectPayload,
        title: 'Secondary defect item in checkout cart',
      });
      expect(second.success).toBe(true);
      expect(second.defect?.defectId).toBe('DEF-002');

      const all = getAllDefects();
      expect(all).toHaveLength(2);
      expect(all[0].defectId).toBe('DEF-001');
      expect(all[1].defectId).toBe('DEF-002');
    });

    it('parses newline-separated reproduction steps into an array', () => {
      const result = createDefect(validDefectPayload);
      expect(result.defect?.reproductionSteps).toEqual([
        '1. Add item',
        '2. Set qty to 99',
        '3. Observe line total',
      ]);
    });
  });

  describe('Defect Lifecycle & Status Transitions', () => {
    it('transitions through full status lifecycle with auditable log entries', () => {
      const created = createDefect({
        title: 'Order button disabled state flicker',
        description: 'Button briefly flickers before disabled lock engages.',
        severity: 'Medium',
        priority: 'P2',
        expectedResult: 'Button maintains solid disabled styling during mutex lock.',
        actualResult: 'Brief visual flicker on initial click.',
        relatedRequirementId: 'REQ-04',
        relatedRiskId: 'RSK-04',
        environment: 'Mobile 375px',
        viewport: '375x667',
      });
      const id = created.defect!.defectId;

      const progressUpdate = updateDefectStatus(id, 'In Progress', 'Dev Lead', 'Investigating mutex trigger.');
      expect(progressUpdate.success).toBe(true);
      expect(progressUpdate.defect?.status).toBe('In Progress');

      const fixedUpdate = updateDefectStatus(id, 'Fixed', 'Senior SDET', 'Resolved debounce timing.');
      expect(fixedUpdate.success).toBe(true);
      expect(fixedUpdate.defect?.status).toBe('Fixed');

      const defect = getDefectById(id);
      expect(defect?.status).toBe('Fixed');
      expect(defect?.auditHistory).toHaveLength(3);
      expect(defect?.auditHistory[1].action).toBe('STATUS_UPDATED');
      expect(defect?.auditHistory[1].previousValue).toBe('Open');
      expect(defect?.auditHistory[1].newValue).toBe('In Progress');
      expect(defect?.auditHistory[2].previousValue).toBe('In Progress');
      expect(defect?.auditHistory[2].newValue).toBe('Fixed');
    });

    it('returns error when updating non-existent defect ID', () => {
      const result = updateDefectStatus('DEF-999', 'Closed');
      expect(result.success).toBe(false);
      expect(result.error).toContain('DEF-999 not found');
    });
  });

  describe('Retest Execution Logger', () => {
    it('records PASSED retest and automatically transitions defect to Closed', () => {
      const created = createDefect({
        title: 'Form validation error message truncated on 375px',
        description: 'Validation message wraps awkwardly on mobile viewports.',
        severity: 'Low',
        priority: 'P3',
        expectedResult: 'Clean word wrapping without horizontal overflow.',
        actualResult: 'Text clips right container border.',
        relatedRequirementId: 'REQ-03',
        relatedRiskId: 'RSK-03',
        environment: 'iPhone SE (375x667)',
        viewport: '375x667',
      });
      const id = created.defect!.defectId;

      const retest = recordRetest(id, {
        tester: 'SDET Automation Suite',
        outcome: 'PASSED',
        environment: 'Mobile Safari 375px',
        viewport: '375x667',
        notes: 'Verified text wrap across 5 iterations. 0px overflow observed.',
        evidenceRef: 'evidence/retest-def-001.png',
      });

      expect(retest.success).toBe(true);
      expect(retest.defect?.status).toBe('Closed');
      expect(retest.defect?.retests).toHaveLength(1);
      expect(retest.defect?.retests[0].retestId).toBe('RET-001');
      expect(retest.defect?.retests[0].outcome).toBe('PASSED');
      expect(retest.defect?.auditHistory[retest.defect.auditHistory.length - 1]?.action).toBe('RETEST_EXECUTED');
      expect(retest.defect?.auditHistory[retest.defect.auditHistory.length - 1]?.newValue).toBe('Closed');
    });

    it('records FAILED retest and automatically transitions defect to Reopened', () => {
      const created = createDefect({
        title: 'Email regex allows trailing whitespace',
        description: 'Trailing spaces not trimmed before validation check.',
        severity: 'Medium',
        priority: 'P2',
        expectedResult: 'Trailing spaces trimmed before validation.',
        actualResult: 'Validation error triggered when valid email has trailing space.',
        relatedRequirementId: 'REQ-03',
        relatedRiskId: 'RSK-03',
        environment: 'Desktop Chrome 1440px',
        viewport: '1440x900',
      });
      const id = created.defect!.defectId;
      updateDefectStatus(id, 'Fixed');

      const retest = recordRetest(id, {
        tester: 'QA Specialist',
        outcome: 'FAILED',
        environment: 'Desktop Chrome 1440px',
        viewport: '1440x900',
        notes: 'Whitespace still causing false positive error on copy-pasted emails.',
      });

      expect(retest.success).toBe(true);
      expect(retest.defect?.status).toBe('Reopened');
      expect(retest.defect?.retests[0].outcome).toBe('FAILED');
      expect(retest.defect?.auditHistory[retest.defect.auditHistory.length - 1]?.newValue).toBe('Reopened');
    });
  });

  describe('Defect Search & Multi-Criteria Filtering', () => {
    beforeEach(() => {
      createDefect({
        title: 'Boundary parsing defect in Cart',
        description: 'Cart allows zero quantity under specific state injection.',
        severity: 'Critical',
        priority: 'P0',
        expectedResult: 'Rejects 0 quantity.',
        actualResult: 'Accepted 0 quantity.',
        relatedRequirementId: 'REQ-01',
        relatedRiskId: 'RSK-01',
        environment: 'Sandbox',
        viewport: '1440x900',
        assignedOwner: 'Alex Dev',
      });
      createDefect({
        title: 'Contrast violation on discount banner',
        description: 'Banner contrast is 3.8:1 instead of 4.5:1 required by AA.',
        severity: 'Medium',
        priority: 'P2',
        expectedResult: 'Contrast >= 4.5:1.',
        actualResult: 'Contrast 3.8:1.',
        relatedRequirementId: 'REQ-05',
        relatedRiskId: 'RSK-05',
        environment: 'Desktop',
        viewport: '1440x900',
        assignedOwner: 'Sam Designer',
      });
    });

    it('filters defects by severity', () => {
      const all = getAllDefects();
      const criticals = filterDefects(all, { severity: 'Critical' });
      expect(criticals).toHaveLength(1);
      expect(criticals[0].title).toContain('Boundary parsing');

      const lows = filterDefects(all, { severity: 'Low' });
      expect(lows).toHaveLength(0);
    });

    it('filters defects by priority', () => {
      const all = getAllDefects();
      const p0 = filterDefects(all, { priority: 'P0' });
      expect(p0).toHaveLength(1);

      const p3 = filterDefects(all, { priority: 'P3' });
      expect(p3).toHaveLength(0);
    });

    it('searches defects by keyword across title, requirement, and assigned owner', () => {
      const all = getAllDefects();
      const queryCart = filterDefects(all, { searchQuery: 'Cart' });
      expect(queryCart).toHaveLength(1);

      const queryReq = filterDefects(all, { searchQuery: 'REQ-05' });
      expect(queryReq).toHaveLength(1);

      const queryOwner = filterDefects(all, { searchQuery: 'Sam Designer' });
      expect(queryOwner).toHaveLength(1);
    });
  });

  describe('Quality Platform Analytics Engine', () => {
    it('computes metrics with explicit numerators and denominators', () => {
      const analytics = computeQualityPlatformAnalytics();

      expect(analytics.sessionStatus).toBe('ACTIVE_VERIFIED');
      expect(analytics.historicalTrendStatus).toBe(
        'Single Active Session — No Historical Trend Available'
      );

      // Requirement Coverage (15/15 = 100%)
      expect(analytics.requirementCoverage.numerator).toBe(15);
      expect(analytics.requirementCoverage.denominator).toBe(15);
      expect(analytics.requirementCoverage.percentage).toBe(100);

      // Risk Coverage (9/9 = 100%)
      expect(analytics.riskCoverage.numerator).toBe(9);
      expect(analytics.riskCoverage.denominator).toBe(9);
      expect(analytics.riskCoverage.percentage).toBe(100);

      // Fault Defense Rate (6/6 = 100%)
      expect(analytics.faultDefenseRate.numerator).toBe(6);
      expect(analytics.faultDefenseRate.denominator).toBe(6);
      expect(analytics.faultDefenseRate.percentage).toBe(100);

      // Mutation Score: Formula Killed / (Killed + Survived)
      expect(analytics.mutationScore.numerator).toBe(6);
      expect(analytics.mutationScore.denominator).toBe(6);
      expect(analytics.mutationScore.percentage).toBe(100);

      // Automated Accessibility
      expect(analytics.automatedA11yRules.numerator).toBe(6);
      expect(analytics.automatedA11yRules.denominator).toBe(6);
      expect(analytics.manualA11yStatus).toBe('Not Evaluated');

      // Visual Baselines & Responsive
      expect(analytics.visualRegressionRate.numerator).toBe(18);
      expect(analytics.visualRegressionRate.denominator).toBe(18);
      expect(analytics.responsiveInvariantRate.numerator).toBe(18);
      expect(analytics.responsiveInvariantRate.denominator).toBe(18);

      // Test execution counts are strictly separated from assertions and backed by verified telemetry
      expect(analytics.testExecution.provenanceType).toBe('VERIFIED_SNAPSHOT');
      expect(analytics.testExecution.provenanceLabel).toBe('Verified Snapshot');
      expect(analytics.testExecution.liveStatusLabel).toContain('Live Execution Data Unavailable');
      expect(analytics.testExecution.unitTestsTotal).toBe(143);
      expect(analytics.testExecution.unitTestsPassed).toBe(143);
      expect(analytics.testExecution.e2eTestsTotal).toBe(53);
      expect(analytics.testExecution.e2eTestsPassed).toBe(53);
      expect(analytics.testExecution.combinedTotal).toBe(196);
      expect(analytics.testExecution.combinedPassed).toBe(196);
      expect(analytics.testExecution.assertionCountLabel).toBe('Recorded Baseline Assertion Count');
      expect(analytics.testExecution.totalAssertionsVerified).toBe(362);
      expect(analytics.testExecution.assertionProvenanceNotice).toContain('recorded from verified test audit baseline');

      // Initial defect count should reflect clean state (0 defects)
      expect(analytics.defectMetrics.totalRecorded).toBe(0);
      expect(analytics.defectMetrics.activeCount).toBe(0);
      expect(analytics.defectMetrics.openCount).toBe(0);
    });

    it('dynamically reflects logged defects in analytics summary', () => {
      createDefect({
        title: 'Transient DOM detach during rapid quantity click',
        description: 'Observed in high concurrency stress run.',
        severity: 'Critical',
        priority: 'P0',
        expectedResult: 'Element stays attached.',
        actualResult: 'Element briefly detaches.',
        relatedRequirementId: 'REQ-01',
        relatedRiskId: 'RSK-01',
        environment: 'Chrome E2E',
        viewport: '1440x900',
      });

      const analytics = computeQualityPlatformAnalytics();
      expect(analytics.defectMetrics.totalRecorded).toBe(1);
      expect(analytics.defectMetrics.activeCount).toBe(1);
      expect(analytics.defectMetrics.openCount).toBe(1);
      expect(analytics.defectMetrics.criticalP0Count).toBe(2); // Critical (1) + P0 (1)
    });
  });
});
