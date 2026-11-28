export type RiskScoreLevel = 1 | 2 | 3 | 4 | 5;

export type RiskSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export type RiskCategory =
  | 'FINANCIAL'
  | 'CONCURRENCY'
  | 'DATA_INTEGRITY'
  | 'VALIDATION'
  | 'USER_EXPERIENCE'
  | 'COMPATIBILITY';

export type RiskStatus = 'IDENTIFIED' | 'ANALYZED' | 'MITIGATED' | 'VERIFIED';

export interface Risk {
  riskId: string;
  title: string;
  description: string;
  category: RiskCategory;
  likelihood: RiskScoreLevel;
  impact: RiskScoreLevel;
  inherentScore: number;
  inherentSeverity: RiskSeverity;
  mitigation: string;
  residualLikelihood: RiskScoreLevel;
  residualImpact: RiskScoreLevel;
  residualScore: number;
  residualSeverity: RiskSeverity;
  relatedRequirementIds: string[];
  relatedTestCaseIds: string[];
  status: RiskStatus;
}

export interface RiskSeverityConfig {
  severity: RiskSeverity;
  minScore: number;
  maxScore: number;
  label: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  description: string;
}

export const SEVERITY_THRESHOLDS: Record<RiskSeverity, RiskSeverityConfig> = {
  CRITICAL: {
    severity: 'CRITICAL',
    minScore: 15,
    maxScore: 25,
    label: 'Critical',
    badgeBg: '#FEE2E2',
    badgeText: '#991B1B',
    badgeBorder: '#FCA5A5',
    description: 'Catastrophic failure; immediate financial or state corruption threat requiring automated blocking controls.',
  },
  HIGH: {
    severity: 'HIGH',
    minScore: 10,
    maxScore: 14,
    label: 'High',
    badgeBg: '#FEF3C7',
    badgeText: '#92400E',
    badgeBorder: '#FCD34D',
    description: 'Severe impact on checkout completion, order integrity, or customer revenue.',
  },
  MEDIUM: {
    severity: 'MEDIUM',
    minScore: 5,
    maxScore: 9,
    label: 'Medium',
    badgeBg: '#DBEAFE',
    badgeText: '#1E40AF',
    badgeBorder: '#93C5FD',
    description: 'Degraded customer experience, edge-case validation failure, or boundary anomaly.',
  },
  LOW: {
    severity: 'LOW',
    minScore: 1,
    maxScore: 4,
    label: 'Low',
    badgeBg: '#D1FAE5',
    badgeText: '#065F46',
    badgeBorder: '#6EE7B7',
    description: 'Minor non-blocking inconvenience or secondary UI alignment edge case.',
  },
};
