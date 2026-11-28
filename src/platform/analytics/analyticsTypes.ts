export interface QualityAnalyticsKPI {
  id: string;
  label: string;
  numerator: number;
  denominator: number;
  percentage: number;
  unit: string;
  status: 'EXCELLENT' | 'GOOD' | 'NEEDS_ATTENTION' | 'CRITICAL';
  provenance: string;
}

export interface TestExecutionBreakdown {
  provenanceType: 'VERIFIED_SNAPSHOT' | 'LIVE_EXECUTION';
  provenanceLabel: 'Verified Snapshot' | 'Live Execution';
  liveStatusLabel: string;
  lastVerifiedAt: string;
  unitTestsTotal: number;
  unitTestsPassed: number;
  unitTestsFailed: number;
  unitTestsNotRun: number;
  unitTestSource: string;
  unitTestStatus: string;
  e2eTestsTotal: number;
  e2eTestsPassed: number;
  e2eTestsFailed: number;
  e2eTestsNotRun: number;
  e2eTestSource: string;
  e2eTestStatus: string;
  combinedTotal: number;
  combinedPassed: number;
  combinedFailed: number;
  combinedPassRatePercentage: number;
  assertionCountType: 'RECORDED_BASELINE' | 'DYNAMIC_EXTRACTED';
  assertionCountLabel: string;
  totalAssertionsVerified: number;
  assertionProvenanceNotice: string;
}

export interface QualityPlatformAnalyticsSummary {
  sessionStatus: 'ACTIVE_VERIFIED';
  historicalTrendStatus: 'Single Active Session — No Historical Trend Available';
  calculatedAt: string;
  requirementCoverage: QualityAnalyticsKPI;
  riskCoverage: QualityAnalyticsKPI;
  faultDefenseRate: QualityAnalyticsKPI;
  mutationScore: QualityAnalyticsKPI;
  automatedA11yRules: QualityAnalyticsKPI;
  manualA11yStatus: 'Not Evaluated';
  visualRegressionRate: QualityAnalyticsKPI;
  responsiveInvariantRate: QualityAnalyticsKPI;
  testExecution: TestExecutionBreakdown;
  defectMetrics: {
    totalRecorded: number;
    openCount: number;
    inProgressCount: number;
    fixedCount: number;
    retestCount: number;
    closedCount: number;
    reopenedCount: number;
    criticalP0Count: number;
    activeCount: number;
  };
  evidenceIndicators: {
    sourceIntegrityEvidence: boolean;
    faultEvidenceCount: number;
    mutationEvidenceCount: number;
    a11yEvidenceCount: number;
    visualBaselineEvidenceCount: number;
    visualDiffEvidenceCount: number;
  };
}
