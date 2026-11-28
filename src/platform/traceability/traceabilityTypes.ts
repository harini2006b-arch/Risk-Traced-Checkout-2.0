export type RequirementCriticality = 'CRITICAL' | 'HIGH' | 'MEDIUM';

export type TestType = 'UNIT' | 'E2E' | 'VISUAL' | 'MANUAL';

export type TestExecutionStatus = 'PASS' | 'FAIL' | 'BLOCKED' | 'NOT_RUN';

export interface Requirement {
  reqId: string;
  title: string;
  description: string;
  category: string;
  criticality: RequirementCriticality;
  targetComponents: string[];
}

export interface TestCaseRecord {
  testId: string;
  title: string;
  type: TestType;
  suite: string;
  status: TestExecutionStatus;
  executionDurationMs?: number;
  evidencePath?: string;
}

export interface TraceabilityMapping {
  reqId: string;
  riskIds: string[];
  testCaseIds: string[];
  evidencePaths: string[];
}

export interface CoverageGapAnalysis {
  unmappedRequirements: string[];
  uncoveredRisks: string[];
  orphanTests: string[];
  testsMissingEvidence: string[];
}

export interface TraceabilitySummary {
  totalRequirements: number;
  coveredRequirements: number;
  requirementCoveragePercentage: number;
  totalRisks: number;
  coveredRisks: number;
  riskCoveragePercentage: number;
  totalTests: number;
  passingTests: number;
  testPassRatePercentage: number;
  gaps: CoverageGapAnalysis;
}
