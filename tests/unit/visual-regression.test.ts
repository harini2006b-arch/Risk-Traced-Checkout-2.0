import { describe, it, expect } from 'vitest';
import {
  getPNGDimensions,
  compareRawPixelBuffers,
  comparePNGBuffers,
  evaluateResponsiveOverflow,
  isPathProtectedBaseline,
  getApprovedBaselineRegistry,
  getResponsiveAuditBaseline,
  calculateVisualSummary,
  TARGET_STATES,
  VIEWPORT_DEVICES,
} from '../../src/platform/visualRegression/visualEngine';
import type { ViewportDevice, VisualTargetState } from '../../src/platform/visualRegression/visualTypes';

/**
 * Creates a synthetic minimal valid PNG buffer with specified width and height.
 */
function createSyntheticPNG(width: number, height: number, fillByte: number = 0xAA): Uint8Array {
  // PNG signature (8 bytes) + IHDR chunk (25 bytes: 4 len, 4 type, 13 data, 4 crc) + minimal IEND chunk (12 bytes)
  const buf = new Uint8Array(45);
  // PNG signature
  buf.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  // IHDR length: 13
  buf[8] = 0;
  buf[9] = 0;
  buf[10] = 0;
  buf[11] = 13;
  // IHDR tag
  buf[12] = 0x49; // I
  buf[13] = 0x48; // H
  buf[14] = 0x44; // D
  buf[15] = 0x52; // R
  // Width (offset 16-19)
  buf[16] = (width >>> 24) & 0xff;
  buf[17] = (width >>> 16) & 0xff;
  buf[18] = (width >>> 8) & 0xff;
  buf[19] = width & 0xff;
  // Height (offset 20-23)
  buf[20] = (height >>> 24) & 0xff;
  buf[21] = (height >>> 16) & 0xff;
  buf[22] = (height >>> 8) & 0xff;
  buf[23] = height & 0xff;
  // Bit depth 8, Color type 6 (RGBA), Compression 0, Filter 0, Interlace 0
  buf[24] = 8;
  buf[25] = 6;
  buf[26] = 0;
  buf[27] = 0;
  buf[28] = 0;
  // Synthetic CRC & synthetic trailing payload with fillByte
  for (let i = 29; i < 45; i++) {
    buf[i] = fillByte;
  }
  return buf;
}

describe('Visual Regression Engine — Specification & Pixel Comparison', () => {
  describe('PNG Header Parsing & Dimension Extraction', () => {
    it('extracts exact width and height from valid PNG IHDR header', () => {
      const png1440 = createSyntheticPNG(1440, 900);
      const dims = getPNGDimensions(png1440);
      expect(dims).not.toBeNull();
      expect(dims?.width).toBe(1440);
      expect(dims?.height).toBe(900);

      const png768 = createSyntheticPNG(768, 1024);
      expect(getPNGDimensions(png768)).toEqual({ width: 768, height: 1024 });

      const png375 = createSyntheticPNG(375, 667);
      expect(getPNGDimensions(png375)).toEqual({ width: 375, height: 667 });
    });

    it('rejects corrupt headers, incomplete buffers, or non-PNG streams', () => {
      expect(getPNGDimensions(null)).toBeNull();
      expect(getPNGDimensions(undefined)).toBeNull();
      expect(getPNGDimensions(new Uint8Array([1, 2, 3]))).toBeNull();

      // Corrupted signature
      const corrupt = createSyntheticPNG(100, 100);
      corrupt[0] = 0x00;
      expect(getPNGDimensions(corrupt)).toBeNull();
    });
  });

  describe('Pixel-Level Comparison & Diff Metrics', () => {
    it('detects identical raw pixel buffers with zero diff and MATCH classification', () => {
      const width = 10;
      const height = 10;
      const totalPixels = width * height;
      const baseline = new Uint8Array(totalPixels * 4).fill(255);
      const actual = new Uint8Array(totalPixels * 4).fill(255);

      const result = compareRawPixelBuffers(baseline, actual, width, height, 0.05);

      expect(result.classification).toBe('MATCH');
      expect(result.metrics.totalPixels).toBe(100);
      expect(result.metrics.changedPixels).toBe(0);
      expect(result.metrics.changedPercentage).toBe(0.0);
    });

    it('detects a single changed pixel and computes exact percentage', () => {
      const width = 10;
      const height = 10;
      const totalPixels = width * height;
      const baseline = new Uint8Array(totalPixels * 4).fill(255);
      const actual = new Uint8Array(totalPixels * 4).fill(255);

      // Mutate pixel at index 0 (RGBA = 0, 0, 0, 255)
      actual[0] = 0;
      actual[1] = 0;
      actual[2] = 0;

      const result = compareRawPixelBuffers(baseline, actual, width, height, 0.05);

      expect(result.classification).toBe('CHANGED');
      expect(result.metrics.changedPixels).toBe(1);
      // 1 / 100 = 1.00%
      expect(result.metrics.changedPercentage).toBe(1.0);
      expect(result.diffMask?.[0]).toBe(1);
      expect(result.diffMask?.[1]).toBe(0);
    });

    it('classifies small changes within tolerance threshold as MATCH', () => {
      const width = 100;
      const height = 100;
      const totalPixels = width * height; // 10,000 pixels
      const baseline = new Uint8Array(totalPixels * 4).fill(200);
      const actual = new Uint8Array(totalPixels * 4).fill(200);

      // Mutate 2 pixels out of 10,000 (0.02% diff)
      actual[0] = 50;
      actual[4] = 50;

      const result = compareRawPixelBuffers(baseline, actual, width, height, 0.05);

      // 0.02% <= 0.05% tolerance => MATCH
      expect(result.metrics.changedPixels).toBe(2);
      expect(result.metrics.changedPercentage).toBe(0.02);
      expect(result.classification).toBe('MATCH');
    });

    it('classifies dimension mismatch when buffers differ in geometry', () => {
      const pngA = createSyntheticPNG(1440, 900);
      const pngB = createSyntheticPNG(768, 1024);

      const result = comparePNGBuffers(pngA, pngB, 0.05);

      expect(result.classification).toBe('DIMENSION_MISMATCH');
      expect(result.metrics.baselineDimensions).toEqual({ width: 1440, height: 900 });
      expect(result.metrics.actualDimensions).toEqual({ width: 768, height: 1024 });
    });

    it('classifies missing baseline as BASELINE_MISSING (never passes)', () => {
      const pngActual = createSyntheticPNG(1440, 900);
      const result = comparePNGBuffers(null, pngActual, 0.05);

      expect(result.classification).toBe('BASELINE_MISSING');
      expect(result.metrics.baselineDimensions).toBeNull();
      expect(result.metrics.changedPercentage).toBe(100.0);
    });
  });

  describe('Baseline Immutability & Write-Protection', () => {
    it('identifies baseline storage directories as protected', () => {
      expect(isPathProtectedBaseline('evidence/baselines/store_checkout-desktop.png')).toBe(true);
      expect(isPathProtectedBaseline('evidence\\baselines\\order_confirmed-mobile.png')).toBe(true);
      expect(isPathProtectedBaseline('evidence/baselines/any.png')).toBe(true);
    });

    it('permits write output in runs and diffs directories while keeping baselines protected', () => {
      expect(isPathProtectedBaseline('evidence/runs/store_checkout-desktop.png')).toBe(false);
      expect(isPathProtectedBaseline('evidence/diffs/store_checkout-desktop.png')).toBe(false);
    });

    it('verifies all pre-populated baseline registry records are marked as protected', () => {
      const registry = getApprovedBaselineRegistry();
      expect(registry.length).toBe(18); // 6 states * 3 devices
      for (const rec of registry) {
        expect(rec.isBaselineProtected).toBe(true);
        expect(rec.baselineImagePath.startsWith('evidence/baselines')).toBe(true);
        expect(rec.actualImagePath.startsWith('evidence/runs')).toBe(true);
      }
    });
  });

  describe('Responsive Layout & Viewport Invariant Audit', () => {
    it('passes responsive audit when scrollWidth <= clientWidth without control clipping', () => {
      const check = evaluateResponsiveOverflow('desktop', 'store_checkout', 1440, 1440, false, false);
      expect(check.status).toBe('PASSED');
      expect(check.hasHorizontalOverflow).toBe(false);
      expect(check.controlsClipped).toBe(false);
    });

    it('fails responsive audit when horizontal overflow occurs (scrollWidth > clientWidth)', () => {
      const check = evaluateResponsiveOverflow('mobile', 'store_checkout', 375, 410, false, false);
      expect(check.status).toBe('FAILED');
      expect(check.hasHorizontalOverflow).toBe(true);
    });

    it('fails responsive audit if interactive controls are clipped even if scrollWidth matches', () => {
      const check = evaluateResponsiveOverflow('tablet', 'store_checkout', 768, 768, true, false);
      expect(check.status).toBe('FAILED');
      expect(check.controlsClipped).toBe(true);
    });

    it('verifies standard responsive baseline audit produces 18 passed checks across all viewports', () => {
      const checks = getResponsiveAuditBaseline();
      expect(checks.length).toBe(18);
      for (const chk of checks) {
        expect(chk.status).toBe('PASSED');
        expect(chk.hasHorizontalOverflow).toBe(false);
      }
    });
  });

  describe('Executive Summary Aggregation', () => {
    it('correctly aggregates match counts, mismatches, and tolerance thresholds', () => {
      const registry = getApprovedBaselineRegistry();
      const responsiveChecks = getResponsiveAuditBaseline();
      const summary = calculateVisualSummary(registry, responsiveChecks);

      expect(summary.totalComparisons).toBe(18);
      expect(summary.matchesCount).toBe(18);
      expect(summary.changedCount).toBe(0);
      expect(summary.dimensionMismatchesCount).toBe(0);
      expect(summary.missingBaselinesCount).toBe(0);
      expect(summary.toleranceThresholdPercentage).toBe(0.05);
      expect(summary.responsiveChecks.length).toBe(18);
    });
  });
});
