export type WCAGLevel = 'A' | 'AA' | 'AAA';

export type A11yRuleId =
  | 'A11Y-01' // Color Contrast
  | 'A11Y-02' // Keyboard Navigation & Sequence
  | 'A11Y-03' // Visible Focus Indicators
  | 'A11Y-04' // Accessible Names & Labels
  | 'A11Y-05' // Error Announcements & Alerts
  | 'A11Y-06'; // Form Input Association

export type A11yCheckStatus = 'PASSED' | 'FAILED' | 'WARNING';

export interface ContrastCompliance {
  ratio: number;
  normalTextAA: boolean; // >= 4.5:1
  normalTextAAA: boolean; // >= 7.0:1
  largeTextAA: boolean; // >= 3.0:1 (>=18pt or bold >=14pt)
  largeTextAAA: boolean; // >= 4.5:1
  uiComponentAA: boolean; // >= 3.0:1
}

export interface ColorContrastPair {
  label: string;
  foregroundHex: string;
  backgroundHex: string;
  usageContext: string;
  isLargeOrBoldText: boolean;
  compliance: ContrastCompliance;
}

export interface KeyboardSequenceStep {
  stepIndex: number;
  elementDescription: string;
  selector: string;
  role: string;
  accessibleName: string;
  expectedActionOnEnter: string;
}

export interface A11yCheckResult {
  ruleId: A11yRuleId;
  title: string;
  wcagCriterion: string;
  wcagLevel: WCAGLevel;
  status: A11yCheckStatus;
  targetComponent: string;
  evaluatedTelemetry: string;
  automatedVsManualScope: string;
  evidenceLog: string[];
}

export interface A11yAuditSummary {
  totalRulesEvaluated: number;
  passedCount: number;
  failedCount: number;
  warningCount: number;
  automatedComplianceRate: number;
  auditTimestamp: string;
  disclaimer: string;
  contrastPairs: ColorContrastPair[];
  keyboardSteps: KeyboardSequenceStep[];
  ruleResults: A11yCheckResult[];
}
