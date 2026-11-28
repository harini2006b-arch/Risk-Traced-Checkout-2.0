import type { RiskCategory } from '../risk/riskTypes';

export type FaultStatus = 'NOT_RUN' | 'PASSED' | 'FAILED';

export type FaultId =
  | 'FAULT-01'
  | 'FAULT-02'
  | 'FAULT-03'
  | 'FAULT-04'
  | 'FAULT-05'
  | 'FAULT-06';

export interface FaultScenario {
  faultId: FaultId;
  title: string;
  category: RiskCategory;
  description: string;
  injectionMechanism: string;
  targetComponent: string;
  relatedRequirementId: string;
  relatedRiskId: string;
  expectedBehavior: string;
  safetyBoundary: string;
}

export interface FaultExecutionResult {
  faultId: FaultId;
  status: FaultStatus;
  executedAt: string;
  durationMs: number;
  simulatedPayload: Record<string, unknown>;
  observedBehavior: string;
  defenseMechanism: string;
  defenseEngaged: boolean;
  tamperPrevented: boolean;
  evidenceLog: string[];
}

export interface FaultLabSummary {
  totalScenarios: number;
  passedCount: number;
  failedCount: number;
  notRunCount: number;
  defenseSuccessRate: number;
  lastRunTimestamp: string | null;
}
