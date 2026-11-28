import type { ReleaseCategory } from './releaseTypes';

export const CATEGORY_LABELS: Record<ReleaseCategory, string> = {
  BUILD_INTEGRITY: '1. Build Integrity',
  AUTOMATED_TESTING: '2. Automated Testing Suite',
  CHECKOUT_REQUIREMENTS: '3. Original Checkout Requirements (15/15)',
  RISK_TRACEABILITY: '4. Risk & Traceability Engine',
  FAULT_MUTATION: '5. Fault Injection & Mutation Testing Bench',
  ACCESSIBILITY: '6. Accessibility & WCAG Automated Scope',
  VISUAL_RESPONSIVE: '7. Visual Regression & Multi-Viewport Baselines',
  DEFECT_MANAGEMENT: '8. Defect Management & Resolution',
  SOURCE_INTEGRITY: '9. Source Integrity & SHA-256 Audit',
};

export interface CriterionRuleDefinition {
  id: string;
  category: ReleaseCategory;
  name: string;
  description: string;
  classification: 'BLOCKING' | 'NON_BLOCKING';
  evidenceSource: string;
}

export const RELEASE_CRITERIA_DEFINITIONS: CriterionRuleDefinition[] = [
  // 1. Build Integrity
  {
    id: 'CRIT-BLD-01',
    category: 'BUILD_INTEGRITY',
    name: 'Production Build Compilation',
    description: 'Vite and TypeScript production build compilation status and asset generation.',
    classification: 'BLOCKING',
    evidenceSource: 'dist/ build outputs & TypeScript compiler execution',
  },

  // 2. Automated Testing
  {
    id: 'CRIT-TST-01',
    category: 'AUTOMATED_TESTING',
    name: 'Test Execution Manifest Availability',
    description: 'Presence, structure, and integrity of testExecutionManifest.json.',
    classification: 'BLOCKING',
    evidenceSource: 'src/platform/analytics/testExecutionManifest.json',
  },
  {
    id: 'CRIT-TST-02',
    category: 'AUTOMATED_TESTING',
    name: 'Vitest Unit Test Suite Execution',
    description: 'Unit test suite must be fully executed with 0 failures and 0 skipped tests.',
    classification: 'BLOCKING',
    evidenceSource: 'testExecutionManifest.json (unitTests)',
  },
  {
    id: 'CRIT-TST-03',
    category: 'AUTOMATED_TESTING',
    name: 'Playwright E2E Suite Execution',
    description: 'Multi-viewport E2E suite must be fully executed with 0 failures.',
    classification: 'BLOCKING',
    evidenceSource: 'testExecutionManifest.json (e2eTests)',
  },
  {
    id: 'CRIT-TST-04',
    category: 'AUTOMATED_TESTING',
    name: 'Test Manifest Currency & Provenance',
    description: 'Validates that manifest timestamp is recent (< 24h) and provenance is verified.',
    classification: 'NON_BLOCKING',
    evidenceSource: 'testExecutionManifest.json (generatedAt & provenance)',
  },

  // 3. Checkout Requirements
  {
    id: 'CRIT-REQ-01',
    category: 'CHECKOUT_REQUIREMENTS',
    name: 'Mandatory Checkout Tests (TC-M01..M03, TC-S01, TC-V01)',
    description: 'All 5 core mandatory checkout tests verified in test runner results.',
    classification: 'BLOCKING',
    evidenceSource: 'tests/e2e/mandatory.spec.ts & test-results/results.json',
  },
  {
    id: 'CRIT-REQ-02',
    category: 'CHECKOUT_REQUIREMENTS',
    name: 'Defensive Edge Case Suite (TC-E01..TC-E10)',
    description: 'All 10 defensive edge case scenarios verified in test runner results.',
    classification: 'BLOCKING',
    evidenceSource: 'tests/e2e/edge-cases.spec.ts & test-results/results.json',
  },

  // 4. Risk & Traceability
  {
    id: 'CRIT-RSK-01',
    category: 'RISK_TRACEABILITY',
    name: 'Requirement Test Coverage (100%)',
    description: 'Every functional requirement mapped bi-directionally to verified test cases.',
    classification: 'BLOCKING',
    evidenceSource: 'src/platform/traceability/traceabilityData.ts',
  },
  {
    id: 'CRIT-RSK-02',
    category: 'RISK_TRACEABILITY',
    name: 'Risk Mitigation Coverage (100%)',
    description: 'All 9 architectural risks analyzed and status marked VERIFIED with defense strategies.',
    classification: 'BLOCKING',
    evidenceSource: 'src/platform/risk/riskData.ts',
  },

  // 5. Fault & Mutation
  {
    id: 'CRIT-FLT-01',
    category: 'FAULT_MUTATION',
    name: 'Fault Defense Invariants (6/6)',
    description: 'Simulated fault injection scenarios successfully defended by client protections.',
    classification: 'BLOCKING',
    evidenceSource: 'src/platform/faultInjection/faultScenarios.ts',
  },
  {
    id: 'CRIT-FLT-02',
    category: 'FAULT_MUTATION',
    name: 'Mutation Kill Rate (100% Denominator)',
    description: 'All mutants killed with 0 surviving mutants and isolated execution.',
    classification: 'BLOCKING',
    evidenceSource: 'src/platform/mutation/mutants.ts & tests/unit/mutation-testing.test.ts',
  },

  // 6. Accessibility
  {
    id: 'CRIT-A11-01',
    category: 'ACCESSIBILITY',
    name: 'Automated WCAG 2.1 AA Rule Suite (6/6 Passed)',
    description: 'Automated accessibility rules execute with 0 violations.',
    classification: 'BLOCKING',
    evidenceSource: 'src/platform/accessibility/a11yEngine.ts',
  },
  {
    id: 'CRIT-A11-02',
    category: 'ACCESSIBILITY',
    name: 'Manual Accessibility Assessment Disclosure',
    description: 'Manual screen-reader and human assistive evaluation is Not Evaluated (Warning, not certified).',
    classification: 'NON_BLOCKING',
    evidenceSource: 'src/platform/accessibility/AccessibilityView.tsx',
  },

  // 7. Visual & Responsive
  {
    id: 'CRIT-VIS-01',
    category: 'VISUAL_RESPONSIVE',
    name: 'Approved Visual Baselines Comparison (18/18)',
    description: 'All 18 approved baseline screenshots match with 0 changed or missing baselines.',
    classification: 'BLOCKING',
    evidenceSource: 'src/platform/visualRegression/visualEngine.ts',
  },
  {
    id: 'CRIT-VIS-02',
    category: 'VISUAL_RESPONSIVE',
    name: 'Multi-Viewport Responsive Invariants (18/18)',
    description: 'Zero viewport overflow or horizontal scroll clipping across 1440px, 768px, 375px.',
    classification: 'BLOCKING',
    evidenceSource: 'src/platform/visualRegression/visualEngine.ts (Responsive Audit)',
  },

  // 8. Defect Management
  {
    id: 'CRIT-DEF-01',
    category: 'DEFECT_MANAGEMENT',
    name: 'Zero Open Critical Defects',
    description: 'Release is strictly BLOCKED if any Critical defect is Open, In Progress, or Reopened.',
    classification: 'BLOCKING',
    evidenceSource: 'src/platform/defects/defectRegistry.ts',
  },
  {
    id: 'CRIT-DEF-02',
    category: 'DEFECT_MANAGEMENT',
    name: 'Open High Defects Disclosure',
    description: 'High-severity defects produce a prominent non-blocking warning requiring triage sign-off.',
    classification: 'NON_BLOCKING',
    evidenceSource: 'src/platform/defects/defectRegistry.ts',
  },
  {
    id: 'CRIT-DEF-03',
    category: 'DEFECT_MANAGEMENT',
    name: 'Zero Failed Retests',
    description: 'Any defect with a failed retest blocks release until re-addressed.',
    classification: 'BLOCKING',
    evidenceSource: 'src/platform/defects/defectRegistry.ts',
  },

  // 9. Source Integrity
  {
    id: 'CRIT-SRC-01',
    category: 'SOURCE_INTEGRITY',
    name: 'Production Source SHA-256 Baseline Integrity',
    description: 'All 7 production source files match canonical baseline SHA-256 hashes byte-for-byte.',
    classification: 'BLOCKING',
    evidenceSource: 'src/platform/mutation/mutationEngine.ts (BASELINE_PRODUCTION_HASHES)',
  },
];
