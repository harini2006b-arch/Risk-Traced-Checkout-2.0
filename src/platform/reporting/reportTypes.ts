import type { ReleaseDecision, ReleaseReadinessSummary } from '../releaseGate/releaseTypes';
import type { QualityPlatformAnalyticsSummary } from '../analytics/analyticsTypes';

export const REPORT_SCHEMA_VERSION = '2.0.0';

export interface ReportMetadata {
  reportId: string;
  schemaVersion: string;
  title: string;
  projectName: string;
  generatedAt: string;
  environment: string;
  manifestTimestamp: string;
  manifestVerificationStatus: string;
  author: string;
}

export interface MetricWithProvenance {
  id: string;
  name: string;
  numerator?: number;
  denominator?: number;
  percentage?: number;
  unit?: string;
  status: 'PASS' | 'FAIL' | 'WARNING' | 'NOT_RUN' | 'NOT_VERIFIABLE';
  provenance: string;
  details?: string;
}

export interface ExecutiveSummary {
  releaseDecision: ReleaseDecision;
  decisionExplanation: string;
  overallHealth: 'EXCELLENT' | 'GOOD' | 'NEEDS_ATTENTION' | 'CRITICAL';
  keyMetrics: {
    requirementsCoverage: MetricWithProvenance;
    riskMitigationCoverage: MetricWithProvenance;
    faultDefenseRate: MetricWithProvenance;
    mutationScore: MetricWithProvenance;
    automatedA11yRules: MetricWithProvenance;
    visualBaselineMatches: MetricWithProvenance;
    responsiveInvariants: MetricWithProvenance;
    sourceIntegrityStatus: MetricWithProvenance;
  };
  defectSummary: {
    totalRecorded: number;
    openCritical: number;
    openHigh: number;
    failedRetests: number;
    unresolvedCount: number;
    blocksRelease: boolean;
  };
  testExecutionSummary: {
    unitTestsTotal: number;
    unitTestsPassed: number;
    unitTestsFailed: number;
    unitTestsSkipped: number;
    e2eTestsTotal: number;
    e2eTestsPassed: number;
    e2eTestsFailed: number;
    totalAssertionsVerified: number;
    assertionCountLabel: string;
    assertionProvenanceNotice: string;
    provenanceLabel: string;
    lastVerifiedAt: string;
  };
}

export interface ReportSections {
  projectOverview: {
    name: string;
    description: string;
    environment: string;
    author: string;
    generatedAt: string;
  };
  executiveSummary: ExecutiveSummary;
  buildIntegrity: {
    status: 'PASS' | 'FAIL';
    tool: string;
    fileCount: number;
    filesVerified: Array<{ path: string; canonicalSha256: string; status: 'MATCH' | 'MISMATCH' }>;
  };
  unitTestExecution: {
    framework: string;
    total: number;
    passed: number;
    failed: number;
    skipped: number;
    provenance: string;
    lastExecuted: string;
  };
  e2eExecution: {
    framework: string;
    total: number;
    passed: number;
    failed: number;
    skipped: number;
    provenance: string;
    lastExecuted: string;
  };
  mandatoryCheckoutResults: {
    total: number;
    passed: number;
    testCases: Array<{ id: string; name: string; result: 'PASS' | 'FAIL' }>;
  };
  edgeCaseResults: {
    total: number;
    passed: number;
    testCases: Array<{ id: string; name: string; result: 'PASS' | 'FAIL' }>;
  };
  requirementTraceability: {
    total: number;
    covered: number;
    percentage: number;
    requirements: Array<{ id: string; name: string; category: string; status: string }>;
  };
  riskAssessment: {
    total: number;
    mitigated: number;
    percentage: number;
    risks: Array<{ id: string; description: string; score: number; status: string }>;
  };
  faultInjection: {
    total: number;
    defended: number;
    rate: number;
    injectors: Array<{ id: string; name: string; status: string }>;
  };
  mutationTesting: {
    total: number;
    killed: number;
    score: number;
    mutants: Array<{ id: string; name: string; status: string }>;
  };
  accessibilityAssessment: {
    automatedRulesTotal: number;
    automatedRulesPassed: number;
    automatedBlockers: number;
    manualScreenReaderStatus: string;
    disclaimer: string;
  };
  visualRegression: {
    baselinesTotal: number;
    baselinesMatched: number;
    matchRate: number;
    viewports: string[];
  };
  responsiveViewports: {
    viewports: Array<{ name: string; width: number; height: number }>;
    invariantsTotal: number;
    invariantsPassed: number;
    status: string;
  };
  defectRegistry: {
    totalRecorded: number;
    openCritical: number;
    openHigh: number;
    unresolvedCount: number;
    cleanStateInvariant: boolean;
    notice: string;
  };
  releaseGateDecision: {
    decision: ReleaseDecision;
    explanation: string;
    totalCriteria: number;
    passingCriteria: number;
  };
  releaseBlockingIssuesAndWarnings: {
    blockingIssues: string[];
    warnings: string[];
  };
  sevenFileSha256Integrity: Array<{ path: string; canonicalSha256: string; status: 'MATCH' | 'MISMATCH' }>;
  evidenceArtifactReferences: Array<{ name: string; path: string; description: string }>;
  knownLimitationsAndDisclosures: string[];
}

export interface QualityEngineeringReportData {
  metadata: ReportMetadata;
  executiveSummary: ExecutiveSummary;
  sections: ReportSections;
  analyticsSnapshot: QualityPlatformAnalyticsSummary;
  releaseGateSnapshot: ReleaseReadinessSummary;
  knownLimitations: string[];
  evidenceArtifacts: Array<{
    name: string;
    path: string;
    description: string;
  }>;
}

export interface ReportGenerationResult {
  success: boolean;
  data?: QualityEngineeringReportData;
  jsonString?: string;
  htmlString?: string;
  errors?: string[];
}
