import { describe, it, expect } from 'vitest';
import {
  buildReportData,
  escapeHTML,
  executeReportGeneration,
  generateHTMLReport,
  generateJSONReport,
  generateReportId,
  validateReportData,
} from '../../src/platform/reporting/reportEngine';
import { REPORT_SCHEMA_VERSION } from '../../src/platform/reporting/reportTypes';

describe('Quality Engineering Reporting Engine — Unit Tests', () => {
  it('generates unique, deterministic report IDs with QER- prefix', () => {
    const fixedDate1 = new Date('2026-11-28T10:00:00.000Z');
    const fixedDate2 = new Date('2026-11-28T10:05:00.000Z');

    const id1 = generateReportId(fixedDate1);
    const id2 = generateReportId(fixedDate2);

    expect(id1).toMatch(/^QER-20261128-[A-Z0-9]+$/);
    expect(id2).toMatch(/^QER-20261128-[A-Z0-9]+$/);
    expect(id1).not.toBe(id2);
  });

  it('escapes user-controlled HTML characters to prevent XSS in defect/evidence exports', () => {
    const malicious = '<script>alert("XSS")</script>&"\'';
    const escaped = escapeHTML(malicious);

    expect(escaped).toBe('&lt;script&gt;alert(&quot;XSS&quot;)&lt;/script&gt;&amp;&quot;&#039;');
    expect(escaped).not.toContain('<script>');
  });

  it('builds complete report data adhering to schema v2.0.0 without fabricated data', () => {
    const reportData = buildReportData('2026-11-28T10:30:00.000Z');

    // Metadata
    expect(reportData.metadata.schemaVersion).toBe(REPORT_SCHEMA_VERSION);
    expect(reportData.metadata.reportId).toContain('QER-20261128');
    expect(reportData.metadata.manifestVerificationStatus).toBe('Verified Automated Run');

    // Executive Summary
    expect(reportData.executiveSummary.releaseDecision).toBe('READY WITH WARNINGS');
    expect(reportData.executiveSummary.overallHealth).toBe('GOOD');

    // Metrics with Provenance
    expect(reportData.executiveSummary.keyMetrics.requirementsCoverage.numerator).toBe(15);
    expect(reportData.executiveSummary.keyMetrics.requirementsCoverage.denominator).toBe(15);
    expect(reportData.executiveSummary.keyMetrics.riskMitigationCoverage.numerator).toBe(9);
    expect(reportData.executiveSummary.keyMetrics.riskMitigationCoverage.denominator).toBe(9);
    expect(reportData.executiveSummary.keyMetrics.faultDefenseRate.percentage).toBe(100);
    expect(reportData.executiveSummary.keyMetrics.mutationScore.percentage).toBe(100);
    expect(reportData.executiveSummary.keyMetrics.visualBaselineMatches.numerator).toBe(18);
    expect(reportData.executiveSummary.keyMetrics.responsiveInvariants.numerator).toBe(18);

    // Test Execution
    expect(reportData.executiveSummary.testExecutionSummary.unitTestsPassed).toBe(143);
    expect(reportData.executiveSummary.testExecutionSummary.e2eTestsPassed).toBe(53);
    expect(reportData.executiveSummary.testExecutionSummary.totalAssertionsVerified).toBe(362);

    // Validation
    const validationErrors = validateReportData(reportData);
    expect(validationErrors).toHaveLength(0);
  });

  it('generates valid, parseable JSON payload matching the canonical report schema', () => {
    const reportData = buildReportData('2026-11-28T10:30:00.000Z');
    const jsonStr = generateJSONReport(reportData);

    expect(typeof jsonStr).toBe('string');
    const parsed = JSON.parse(jsonStr);

    expect(parsed.metadata.schemaVersion).toBe('2.0.0');
    expect(parsed.executiveSummary.releaseDecision).toBe('READY WITH WARNINGS');
    expect(parsed.analyticsSnapshot.requirementCoverage.percentage).toBe(100);
    expect(parsed.releaseGateSnapshot.criteria.length).toBe(19);
  });

  it('generates standalone, valid HTML without external stylesheet or font dependencies', () => {
    const reportData = buildReportData('2026-11-28T10:30:00.000Z');
    const htmlStr = generateHTMLReport(reportData);

    expect(typeof htmlStr).toBe('string');
    expect(htmlStr).toContain('<!DOCTYPE html>');
    expect(htmlStr).toContain('<html lang="en">');
    expect(htmlStr).toContain(reportData.metadata.reportId);
    expect(htmlStr).toContain('READY WITH WARNINGS');
    expect(htmlStr).toContain('143 / 143');
    expect(htmlStr).toContain('53 / 53');
    expect(htmlStr).toContain('Release Readiness Gate Criteria Audit (19 Criteria)');
    expect(htmlStr).toContain('Known Limitations & Disclosures');
    expect(htmlStr).not.toContain('<script>');
  });

  it('flags validation errors when required report properties are missing', () => {
    const corruptedData: any = {
      metadata: { reportId: '', schemaVersion: '' },
      executiveSummary: {},
    };

    const errors = validateReportData(corruptedData);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors).toContain('Missing report ID in metadata.');
    expect(errors).toContain('Missing schema version in metadata.');
    expect(errors).toContain('Missing release decision.');
  });

  it('executeReportGeneration returns success result with both JSON and HTML payloads', () => {
    const result = executeReportGeneration('2026-11-28T10:30:00.000Z');

    expect(result.success).toBe(true);
    expect(result.data).toBeDefined();
    expect(result.jsonString).toBeDefined();
    expect(result.htmlString).toBeDefined();
    expect(result.errors).toBeUndefined();
  });

  it('preserves explicit provenance and non-fabricated values across all 20 report sections', () => {
    const reportData = buildReportData('2026-11-28T10:30:00.000Z');
    const { sections } = reportData;

    expect(sections.buildIntegrity.filesVerified).toHaveLength(7);
    expect(sections.buildIntegrity.filesVerified.every((f) => f.status === 'MATCH')).toBe(true);

    expect(sections.mandatoryCheckoutResults.total).toBe(5);
    expect(sections.mandatoryCheckoutResults.passed).toBe(5);

    expect(sections.edgeCaseResults.total).toBe(10);
    expect(sections.edgeCaseResults.passed).toBe(10);

    expect(sections.requirementTraceability.total).toBe(15);
    expect(sections.requirementTraceability.covered).toBe(15);

    expect(sections.riskAssessment.total).toBe(9);
    expect(sections.riskAssessment.mitigated).toBe(9);

    expect(sections.faultInjection.total).toBe(6);
    expect(sections.faultInjection.defended).toBe(6);

    expect(sections.mutationTesting.total).toBe(6);
    expect(sections.mutationTesting.killed).toBe(6);

    expect(sections.accessibilityAssessment.automatedRulesTotal).toBe(6);
    expect(sections.accessibilityAssessment.automatedRulesPassed).toBe(6);
    expect(sections.accessibilityAssessment.manualScreenReaderStatus).toBe('Not Evaluated');

    expect(sections.visualRegression.baselinesTotal).toBe(18);
    expect(sections.visualRegression.baselinesMatched).toBe(18);

    expect(sections.responsiveViewports.invariantsTotal).toBe(18);
    expect(sections.responsiveViewports.invariantsPassed).toBe(18);

    expect(sections.sevenFileSha256Integrity).toHaveLength(7);
    expect(sections.evidenceArtifactReferences).toHaveLength(4);
    expect(sections.knownLimitationsAndDisclosures.length).toBeGreaterThan(0);
  });

  it('preserves empty defect registry clean-state invariant in generated report', () => {
    const reportData = buildReportData('2026-11-28T10:30:00.000Z');

    expect(reportData.sections.defectRegistry.totalRecorded).toBe(0);
    expect(reportData.sections.defectRegistry.openCritical).toBe(0);
    expect(reportData.sections.defectRegistry.openHigh).toBe(0);
    expect(reportData.sections.defectRegistry.cleanStateInvariant).toBe(true);
    expect(reportData.sections.defectRegistry.notice).toContain('0 recorded defects');
  });

  it('correctly reflects release decision and warning details in report outputs', () => {
    const reportData = buildReportData('2026-11-28T10:30:00.000Z');

    expect(reportData.sections.releaseGateDecision.decision).toBe('READY WITH WARNINGS');
    expect(reportData.sections.releaseBlockingIssuesAndWarnings.blockingIssues).toHaveLength(0);
    expect(reportData.sections.releaseBlockingIssuesAndWarnings.warnings.length).toBeGreaterThan(0);
    expect(reportData.sections.releaseBlockingIssuesAndWarnings.warnings[0]).toContain('WCAG 2.1 AA');
  });
});
