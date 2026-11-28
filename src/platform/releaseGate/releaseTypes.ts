/**
 * Core domain types for Risk-Traced Checkout 2.0 Release Readiness Gate.
 */

export type ReleaseDecision = 'READY' | 'READY WITH WARNINGS' | 'BLOCKED' | 'NOT EVALUATED';

export type CriterionResult = 'PASS' | 'FAIL' | 'WARNING' | 'NOT RUN' | 'NOT VERIFIABLE';

export type CriterionClassification = 'BLOCKING' | 'NON_BLOCKING';

export type ReleaseCategory =
  | 'BUILD_INTEGRITY'
  | 'AUTOMATED_TESTING'
  | 'CHECKOUT_REQUIREMENTS'
  | 'RISK_TRACEABILITY'
  | 'FAULT_MUTATION'
  | 'ACCESSIBILITY'
  | 'VISUAL_RESPONSIVE'
  | 'DEFECT_MANAGEMENT'
  | 'SOURCE_INTEGRITY';

export interface ReleaseCriterion {
  id: string;
  category: ReleaseCategory;
  name: string;
  description: string;
  classification: CriterionClassification;
  result: CriterionResult;
  evidenceSource: string;
  lastVerifiedAt?: string;
  reason: string;
  details?: Record<string, unknown>;
}

export interface CategorySummary {
  category: ReleaseCategory;
  categoryLabel: string;
  totalCriteria: number;
  passedCount: number;
  failedCount: number;
  warningCount: number;
  notRunCount: number;
  notVerifiableCount: number;
  status: 'PASS' | 'FAIL' | 'WARNING' | 'NOT_EVALUATED';
}

export interface ReleaseReadinessSummary {
  decision: ReleaseDecision;
  decisionTimestamp: string;
  explanation: string;
  blockingIssuesCount: number;
  warningCount: number;
  passedCriteriaCount: number;
  failedCriteriaCount: number;
  notEvaluatedCriteriaCount: number;
  totalCriteriaCount: number;
  categories: CategorySummary[];
  criteria: ReleaseCriterion[];
  defectReleaseImpact: {
    openCriticalCount: number;
    openHighCount: number;
    unresolvedCount: number;
    reopenedCount: number;
    failedRetestCount: number;
    blocksRelease: boolean;
    explanation: string;
  };
}

export interface ReleaseEvaluationInputs {
  /** Simulated or override inputs for deterministic testing */
  buildStatusOverride?: 'SUCCESS' | 'FAILED';
  testManifestOverride?: unknown;
  sourceHashesOverride?: Record<string, string>;
  defectsOverride?: unknown[];
  visualBaselinesOverride?: unknown[];
  responsiveBaselinesOverride?: unknown[];
  mutantsOverride?: unknown[];
  faultsOverride?: unknown[];
  a11yOverride?: unknown[];
  currentTime?: string;
}
