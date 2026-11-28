import { Risk } from '../risk/riskTypes';
import {
  CoverageGapAnalysis,
  Requirement,
  TestCaseRecord,
  TraceabilityMapping,
  TraceabilitySummary,
} from './traceabilityTypes';

/**
 * Returns all test IDs linked to a specific requirement.
 */
export function getTestsForRequirement(
  reqId: string,
  mappings: TraceabilityMapping[]
): string[] {
  const mapping = mappings.find((m) => m.reqId === reqId);
  return mapping ? [...mapping.testCaseIds] : [];
}

/**
 * Returns all requirement IDs that rely on a specific test case.
 */
export function getRequirementsForTest(
  testId: string,
  mappings: TraceabilityMapping[]
): string[] {
  return mappings
    .filter((m) => m.testCaseIds.includes(testId))
    .map((m) => m.reqId);
}

/**
 * Returns all risk IDs associated with a requirement.
 */
export function getRisksForRequirement(
  reqId: string,
  mappings: TraceabilityMapping[]
): string[] {
  const mapping = mappings.find((m) => m.reqId === reqId);
  return mapping ? [...mapping.riskIds] : [];
}

/**
 * Returns all requirement IDs linked to a risk.
 */
export function getRequirementsForRisk(
  riskId: string,
  mappings: TraceabilityMapping[]
): string[] {
  return mappings
    .filter((m) => m.riskIds.includes(riskId))
    .map((m) => m.reqId);
}

/**
 * Scans requirement, risk, test, and mapping models for any coverage gaps.
 */
export function findCoverageGaps(
  requirements: Requirement[],
  risks: Risk[],
  testCases: TestCaseRecord[],
  mappings: TraceabilityMapping[]
): CoverageGapAnalysis {
  const mappedReqIds = new Set(
    mappings.filter((m) => m.testCaseIds.length > 0).map((m) => m.reqId)
  );
  const unmappedRequirements = requirements
    .filter((r) => !mappedReqIds.has(r.reqId))
    .map((r) => r.reqId);

  const coveredRiskIds = new Set<string>();
  mappings.forEach((m) => {
    if (m.testCaseIds.length > 0) {
      m.riskIds.forEach((rid) => coveredRiskIds.add(rid));
    }
  });
  risks.forEach((r) => {
    if (r.relatedTestCaseIds.length > 0) {
      coveredRiskIds.add(r.riskId);
    }
  });
  const uncoveredRisks = risks
    .filter((r) => !coveredRiskIds.has(r.riskId))
    .map((r) => r.riskId);

  const allMappedTestIds = new Set<string>();
  mappings.forEach((m) => m.testCaseIds.forEach((tid) => allMappedTestIds.add(tid)));
  const orphanTests = testCases
    .filter((t) => !allMappedTestIds.has(t.testId))
    .map((t) => t.testId);

  // Tests marked PASS but missing evidence path
  const testsMissingEvidence = testCases
    .filter((t) => t.status === 'PASS' && (!t.evidencePath || t.evidencePath.trim() === ''))
    .map((t) => t.testId);

  return {
    unmappedRequirements,
    uncoveredRisks,
    orphanTests,
    testsMissingEvidence,
  };
}

/**
 * Computes aggregate traceability coverage statistics.
 */
export function computeTraceabilitySummary(
  requirements: Requirement[],
  risks: Risk[],
  testCases: TestCaseRecord[],
  mappings: TraceabilityMapping[]
): TraceabilitySummary {
  const gaps = findCoverageGaps(requirements, risks, testCases, mappings);

  const totalRequirements = requirements.length;
  const coveredRequirements = totalRequirements - gaps.unmappedRequirements.length;
  const requirementCoveragePercentage =
    totalRequirements > 0
      ? Math.round((coveredRequirements / totalRequirements) * 100)
      : 0;

  const totalRisks = risks.length;
  const coveredRisks = totalRisks - gaps.uncoveredRisks.length;
  const riskCoveragePercentage =
    totalRisks > 0 ? Math.round((coveredRisks / totalRisks) * 100) : 0;

  const totalTests = testCases.length;
  const passingTests = testCases.filter((t) => t.status === 'PASS').length;
  const testPassRatePercentage =
    totalTests > 0 ? Math.round((passingTests / totalTests) * 100) : 0;

  return {
    totalRequirements,
    coveredRequirements,
    requirementCoveragePercentage,
    totalRisks,
    coveredRisks,
    riskCoveragePercentage,
    totalTests,
    passingTests,
    testPassRatePercentage,
    gaps,
  };
}
