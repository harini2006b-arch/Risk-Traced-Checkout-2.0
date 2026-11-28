import {
  Risk,
  RiskScoreLevel,
  RiskSeverity,
  SEVERITY_THRESHOLDS,
} from './riskTypes';

/**
 * Validates whether a value is an integer between 1 and 5.
 */
export function validateRiskLevel(value: unknown, fieldName: string): asserts value is RiskScoreLevel {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 5) {
    throw new Error(`Invalid ${fieldName}: value must be an integer between 1 and 5. Received ${String(value)}.`);
  }
}

/**
 * Calculates raw risk score = Likelihood * Impact.
 */
export function calculateRiskScore(likelihood: number, impact: number): number {
  validateRiskLevel(likelihood, 'Likelihood');
  validateRiskLevel(impact, 'Impact');
  return likelihood * impact;
}

/**
 * Classifies a numerical risk score (1–25) into a strict severity level.
 */
export function classifySeverity(score: number): RiskSeverity {
  if (typeof score !== 'number' || isNaN(score) || score < 1 || score > 25) {
    throw new Error(`Invalid risk score for classification: score must be between 1 and 25. Received ${String(score)}.`);
  }

  if (score >= SEVERITY_THRESHOLDS.CRITICAL.minScore) return 'CRITICAL';
  if (score >= SEVERITY_THRESHOLDS.HIGH.minScore) return 'HIGH';
  if (score >= SEVERITY_THRESHOLDS.MEDIUM.minScore) return 'MEDIUM';
  return 'LOW';
}

/**
 * Factory helper to construct a fully calculated and verified Risk object.
 */
export function createRiskDefinition(input: {
  riskId: string;
  title: string;
  description: string;
  category: Risk['category'];
  likelihood: RiskScoreLevel;
  impact: RiskScoreLevel;
  mitigation: string;
  residualLikelihood: RiskScoreLevel;
  residualImpact: RiskScoreLevel;
  relatedRequirementIds: string[];
  relatedTestCaseIds: string[];
  status?: Risk['status'];
}): Risk {
  const inherentScore = calculateRiskScore(input.likelihood, input.impact);
  const inherentSeverity = classifySeverity(inherentScore);

  const residualScore = calculateRiskScore(input.residualLikelihood, input.residualImpact);
  const residualSeverity = classifySeverity(residualScore);

  return {
    ...input,
    inherentScore,
    inherentSeverity,
    residualScore,
    residualSeverity,
    status: input.status ?? 'VERIFIED',
  };
}

/**
 * Sorts risks deterministically by inherent score, residual score, or severity.
 */
export function prioritizeRisks(
  risks: Risk[],
  sortBy: 'inherent' | 'residual' | 'severity' = 'inherent',
  direction: 'asc' | 'desc' = 'desc'
): Risk[] {
  const severityRank: Record<RiskSeverity, number> = {
    CRITICAL: 4,
    HIGH: 3,
    MEDIUM: 2,
    LOW: 1,
  };

  return [...risks].sort((a, b) => {
    let diff = 0;
    if (sortBy === 'inherent') {
      diff = a.inherentScore - b.inherentScore;
    } else if (sortBy === 'residual') {
      diff = a.residualScore - b.residualScore;
    } else if (sortBy === 'severity') {
      diff = severityRank[a.inherentSeverity] - severityRank[b.inherentSeverity];
    }

    if (diff === 0) {
      // Secondary sort by riskId for 100% deterministic ordering
      return direction === 'desc'
        ? b.riskId.localeCompare(a.riskId)
        : a.riskId.localeCompare(b.riskId);
    }

    return direction === 'desc' ? -diff : diff;
  });
}

/**
 * Filters risks by category, severity level, or search keyword.
 */
export function filterRisks(
  risks: Risk[],
  options: {
    category?: Risk['category'] | 'ALL';
    severity?: RiskSeverity | 'ALL';
    search?: string;
  }
): Risk[] {
  return risks.filter((r) => {
    if (options.category && options.category !== 'ALL' && r.category !== options.category) {
      return false;
    }
    if (options.severity && options.severity !== 'ALL' && r.inherentSeverity !== options.severity) {
      return false;
    }
    if (options.search) {
      const q = options.search.toLowerCase().trim();
      const match =
        r.riskId.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.mitigation.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });
}

/**
 * Aggregates high-level statistical metrics across the risk portfolio.
 */
export function calculateRiskPortfolioStats(risks: Risk[]) {
  const totalInherentScore = risks.reduce((sum, r) => sum + r.inherentScore, 0);
  const totalResidualScore = risks.reduce((sum, r) => sum + r.residualScore, 0);

  const reductionPercentage =
    totalInherentScore > 0
      ? Math.round(((totalInherentScore - totalResidualScore) / totalInherentScore) * 100)
      : 0;

  const countBySeverity = {
    CRITICAL: risks.filter((r) => r.inherentSeverity === 'CRITICAL').length,
    HIGH: risks.filter((r) => r.inherentSeverity === 'HIGH').length,
    MEDIUM: risks.filter((r) => r.inherentSeverity === 'MEDIUM').length,
    LOW: risks.filter((r) => r.inherentSeverity === 'LOW').length,
  };

  const residualCountBySeverity = {
    CRITICAL: risks.filter((r) => r.residualSeverity === 'CRITICAL').length,
    HIGH: risks.filter((r) => r.residualSeverity === 'HIGH').length,
    MEDIUM: risks.filter((r) => r.residualSeverity === 'MEDIUM').length,
    LOW: risks.filter((r) => r.residualSeverity === 'LOW').length,
  };

  return {
    totalRisks: risks.length,
    totalInherentScore,
    totalResidualScore,
    reductionPercentage,
    countBySeverity,
    residualCountBySeverity,
  };
}
