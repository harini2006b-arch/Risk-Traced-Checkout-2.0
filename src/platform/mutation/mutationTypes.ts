export type MutantId =
  | 'MUT-01'
  | 'MUT-02'
  | 'MUT-03'
  | 'MUT-04'
  | 'MUT-05'
  | 'MUT-06';

export type MutantStatus = 'KILLED' | 'SURVIVED' | 'INVALID' | 'EQUIVALENT' | 'NOT_RUN';

export type MutationOperator =
  | 'BOUNDARY_CONDITION_REPLACEMENT'
  | 'ARITHMETIC_OPERATOR_MUTATION'
  | 'FLOATING_POINT_DRIFT_INJECTION'
  | 'STATEMENT_DELETION'
  | 'LOGICAL_CONDITION_INVERSION'
  | 'CONCURRENCY_MUTEX_BYPASS';

export interface MutantDefinition {
  mutantId: MutantId;
  title: string;
  targetFile: string;
  targetFunction: string;
  operator: MutationOperator;
  relatedRequirementId: string;
  relatedRiskId: string;
  originalCodeSnippet: string;
  mutatedCodeSnippet: string;
  intendedFailureMode: string;
  killingTestReference: string;
}

export interface MutantExecutionResult {
  mutantId: MutantId;
  status: MutantStatus;
  executedAt: string;
  durationMs: number;
  testRan: string;
  originalBehaviorOutput: string;
  mutatedBehaviorOutput: string;
  caughtByAssertion: string;
  killEvidence: string[];
}

export interface SourceIntegrityRecord {
  filePath: string;
  expectedSha256: string;
  verifiedSha256: string;
  isIntact: boolean;
}

export interface MutationTestingSummary {
  totalMutants: number;
  killedCount: number;
  survivedCount: number;
  invalidCount: number;
  equivalentCount: number;
  notRunCount: number;
  mutationScore: number; // Killed / (Killed + Survived) * 100
  effectiveDenominator: number; // Killed + Survived
  sourceIntegrityVerified: boolean;
  integrityRecords: SourceIntegrityRecord[];
  lastRunTimestamp: string | null;
}
