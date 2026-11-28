import { describe, it, expect } from 'vitest';
import {
  calculateRelativeLuminance,
  calculateContrastRatio,
  evaluateContrastCompliance,
  getCanonicalContrastPairs,
  runAutomatedAccessibilityAudit,
  CANONICAL_KEYBOARD_SEQUENCE,
} from '../../src/platform/accessibility/a11yEngine';

describe('Accessibility Engine — WCAG 2.1 Luminance & Contrast Mathematics', () => {
  it('computes correct relative luminance for pure boundary colors', () => {
    expect(calculateRelativeLuminance('#000000')).toBe(0);
    expect(calculateRelativeLuminance('#FFFFFF')).toBeCloseTo(1.0, 4);
  });

  it('computes exact contrast ratios for baseline extremes', () => {
    // Black on White = 21:1
    expect(calculateContrastRatio('#000000', '#FFFFFF')).toBe(21);
    // Identical colors = 1:1
    expect(calculateContrastRatio('#FFFFFF', '#FFFFFF')).toBe(1);
    expect(calculateContrastRatio('#059669', '#059669')).toBe(1);
  });

  it('validates canonical brand primary text against card surface (#0B251B on #FFFFFF)', () => {
    const ratio = calculateContrastRatio('#0B251B', '#FFFFFF');
    expect(ratio).toBeGreaterThanOrEqual(15.0); // 16.22:1
    const compliance = evaluateContrastCompliance('#0B251B', '#FFFFFF', false);
    expect(compliance.normalTextAA).toBe(true);
    expect(compliance.normalTextAAA).toBe(true);
  });

  it('validates brand text against canvas background (#0B251B on #F8FAF9)', () => {
    const ratio = calculateContrastRatio('#0B251B', '#F8FAF9');
    expect(ratio).toBeGreaterThanOrEqual(14.5); // 15.47:1
    const compliance = evaluateContrastCompliance('#0B251B', '#F8FAF9', false);
    expect(compliance.normalTextAA).toBe(true);
    expect(compliance.normalTextAAA).toBe(true);
  });

  it('validates forest green heading accent (#166534 on #FFFFFF)', () => {
    const ratio = calculateContrastRatio('#166534', '#FFFFFF');
    expect(ratio).toBeGreaterThanOrEqual(7.0); // 7.13:1
    const compliance = evaluateContrastCompliance('#166534', '#FFFFFF', false);
    expect(compliance.normalTextAA).toBe(true);
    expect(compliance.normalTextAAA).toBe(true);
  });

  it('validates primary button text on emerald (#FFFFFF on #047857) meets normal text AA (>= 4.5:1)', () => {
    const ratio = calculateContrastRatio('#FFFFFF', '#047857');
    expect(ratio).toBeGreaterThanOrEqual(4.5); // 5.48:1
    const compliance = evaluateContrastCompliance('#FFFFFF', '#047857', false);
    // Exceeds 4.5:1 normal text threshold (16px semibold)
    expect(compliance.normalTextAA).toBe(true);
    expect(compliance.largeTextAA).toBe(true);
    expect(compliance.uiComponentAA).toBe(true);
  });

  it('validates error text on card (#DC2626 on #FFFFFF)', () => {
    const ratio = calculateContrastRatio('#DC2626', '#FFFFFF');
    expect(ratio).toBeGreaterThanOrEqual(4.5); // 4.83:1
    const compliance = evaluateContrastCompliance('#DC2626', '#FFFFFF', false);
    expect(compliance.normalTextAA).toBe(true);
  });

  it('returns exactly 6 canonical color contrast pairs', () => {
    const pairs = getCanonicalContrastPairs();
    expect(pairs).toHaveLength(6);
    expect(pairs.every((p) => p.compliance.ratio >= 3.0)).toBe(true);
  });
});

describe('Accessibility Engine — Automated Audit Suite & Scope Distinction', () => {
  it('executes automated a11y audit across exactly 6 machine-evaluable criteria', () => {
    const audit = runAutomatedAccessibilityAudit();
    expect(audit.totalRulesEvaluated).toBe(6);
    expect(audit.passedCount).toBe(6);
    expect(audit.failedCount).toBe(0);
    expect(audit.automatedComplianceRate).toBe(100.0);
  });

  it('verifies every rule specifies clear automated vs manual scope distinction', () => {
    const audit = runAutomatedAccessibilityAudit();
    for (const rule of audit.ruleResults) {
      expect(rule.ruleId).toMatch(/^A11Y-0[1-6]$/);
      expect(rule.wcagCriterion.length).toBeGreaterThan(10);
      expect(rule.automatedVsManualScope.length).toBeGreaterThan(20);
      expect(rule.evidenceLog.length).toBeGreaterThan(0);
    }
  });

  it('explicitly includes mandatory disclaimer that automated checks do not equal full certification', () => {
    const audit = runAutomatedAccessibilityAudit();
    expect(audit.disclaimer).toContain('NOTICE:');
    expect(audit.disclaimer).toContain('human evaluation');
    expect(audit.disclaimer).toContain('screen reader');
  });

  it('defines an 11-step sequential non-trapping keyboard tab sequence', () => {
    expect(CANONICAL_KEYBOARD_SEQUENCE).toHaveLength(11);
    const indices = CANONICAL_KEYBOARD_SEQUENCE.map((s) => s.stepIndex);
    expect(indices).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  });
});
