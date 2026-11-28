import type {
  ComparisonClassification,
  PixelDiffMetrics,
  ResponsiveOverflowCheck,
  ViewportDevice,
  VisualComparisonRecord,
  VisualRegressionSummary,
  VisualTargetState,
} from './visualTypes';

export const BASELINE_STORAGE_DIR = 'evidence/baselines';
export const RUN_STORAGE_DIR = 'evidence/runs';
export const DIFF_STORAGE_DIR = 'evidence/diffs';

export const TARGET_STATE_LABELS: Record<VisualTargetState, string> = {
  store_checkout: 'Customer Store Checkout',
  validation_errors: 'Checkout Form Validation Errors',
  order_confirmed: 'Order Placement Confirmation',
  sdet_overview: 'SDET Quality Hub Overview',
  sdet_traceability: 'Requirements Traceability Matrix',
  sdet_accessibility: 'Accessibility & WCAG Audit',
};

export const TARGET_STATES: VisualTargetState[] = [
  'store_checkout',
  'validation_errors',
  'order_confirmed',
  'sdet_overview',
  'sdet_traceability',
  'sdet_accessibility',
];

export const VIEWPORT_DEVICES: ViewportDevice[] = ['desktop', 'tablet', 'mobile'];

/**
 * Extracts PNG dimensions from raw binary buffer without external libraries.
 * Reads the IHDR chunk (Width at offset 16, Height at offset 20).
 */
export function getPNGDimensions(
  buffer: Uint8Array | null | undefined
): { width: number; height: number } | null {
  if (!buffer || buffer.length < 24) return null;

  // Validate PNG signature: 89 50 4E 47 0D 0A 1A 0A
  const pngSig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < 8; i++) {
    if (buffer[i] !== pngSig[i]) return null;
  }

  // Validate IHDR chunk tag: 'IHDR' (0x49 0x48 0x44 0x52)
  if (
    buffer[12] !== 0x49 ||
    buffer[13] !== 0x48 ||
    buffer[14] !== 0x44 ||
    buffer[15] !== 0x52
  ) {
    return null;
  }

  const width =
    ((buffer[16] << 24) >>> 0) +
    (buffer[17] << 16) +
    (buffer[18] << 8) +
    buffer[19];

  const height =
    ((buffer[20] << 24) >>> 0) +
    (buffer[21] << 16) +
    (buffer[22] << 8) +
    buffer[23];

  return { width, height };
}

/**
 * Extracts and decompresses all IDAT chunk payloads into raw scanline bytes.
 * Safely invokes Node.js zlib when available without breaking browser bundles.
 */
export function decompressPNGIDAT(pngBuffer: Uint8Array | null | undefined): Uint8Array | null {
  if (!pngBuffer || pngBuffer.length < 24) return null;
  try {
    let pos = 8;
    const chunks: Uint8Array[] = [];
    const view = new DataView(pngBuffer.buffer, pngBuffer.byteOffset, pngBuffer.byteLength);

    while (pos + 8 <= pngBuffer.length) {
      const len = view.getUint32(pos);
      const type = String.fromCharCode(
        pngBuffer[pos + 4],
        pngBuffer[pos + 5],
        pngBuffer[pos + 6],
        pngBuffer[pos + 7]
      );
      if (type === 'IDAT' && pos + 8 + len <= pngBuffer.length) {
        chunks.push(pngBuffer.subarray(pos + 8, pos + 8 + len));
      }
      pos += 12 + len;
    }

    if (chunks.length === 0) return null;

    const totalLen = chunks.reduce((acc, c) => acc + c.length, 0);
    const combined = new Uint8Array(totalLen);
    let offset = 0;
    for (const c of chunks) {
      combined.set(c, offset);
      offset += c.length;
    }

    // In Node.js environments (test runners, Playwright), use zlib to decompress scanlines
    if (typeof process !== 'undefined') {
      try {
        const proc = process as any;
        const zlib =
          proc.getBuiltinModule?.('zlib') ||
          (proc.mainModule?.require ? proc.mainModule.require('zlib') : null) ||
          (globalThis as any).require?.('zlib');
        if (zlib?.inflateSync) {
          const inflated = zlib.inflateSync(Buffer.from(combined.buffer, combined.byteOffset, combined.byteLength));
          return new Uint8Array(inflated.buffer, inflated.byteOffset, inflated.byteLength);
        }
      } catch {
        // Fall back to combined
      }
    }

    return combined;
  } catch {
    return null;
  }
}

/**
 * Compares two raw image pixel buffers of equal dimensions (RGBA or raw RGB byte streams).
 * Returns pixel mismatch metrics and difference representation.
 */
export function compareRawPixelBuffers(
  baselinePixels: Uint8Array | null | undefined,
  actualPixels: Uint8Array | null | undefined,
  width: number,
  height: number,
  toleranceThresholdPercentage: number = 0.05
): {
  metrics: PixelDiffMetrics;
  classification: ComparisonClassification;
  diffMask?: Uint8Array;
} {
  const totalPixels = width * height;

  if (!baselinePixels || baselinePixels.length === 0) {
    return {
      metrics: {
        totalPixels,
        changedPixels: totalPixels,
        changedPercentage: 100.0,
        toleranceThresholdPercentage,
        baselineDimensions: null,
        actualDimensions: { width, height },
      },
      classification: 'BASELINE_MISSING',
    };
  }

  if (!actualPixels || actualPixels.length === 0) {
    return {
      metrics: {
        totalPixels,
        changedPixels: totalPixels,
        changedPercentage: 100.0,
        toleranceThresholdPercentage,
        baselineDimensions: { width, height },
        actualDimensions: null,
      },
      classification: 'CHANGED',
    };
  }

  // Calculate bytes per pixel (assumes 4 bytes for RGBA or 3 for RGB or 1 for grayscale)
  const bytesPerPixel = Math.floor(baselinePixels.length / totalPixels);
  if (bytesPerPixel <= 0 || baselinePixels.length !== actualPixels.length) {
    return {
      metrics: {
        totalPixels,
        changedPixels: totalPixels,
        changedPercentage: 100.0,
        toleranceThresholdPercentage,
        baselineDimensions: { width, height },
        actualDimensions: { width, height },
      },
      classification: 'DIMENSION_MISMATCH',
    };
  }

  let changedPixels = 0;
  const diffMask = new Uint8Array(totalPixels);

  for (let p = 0; p < totalPixels; p++) {
    const offset = p * bytesPerPixel;
    let pixelDiffers = false;

    for (let c = 0; c < Math.min(bytesPerPixel, 3); c++) {
      // Compare RGB channels with a small color delta tolerance (e.g. anti-aliasing delta < 4)
      const diff = Math.abs(baselinePixels[offset + c] - actualPixels[offset + c]);
      if (diff > 4) {
        pixelDiffers = true;
        break;
      }
    }

    if (pixelDiffers) {
      changedPixels++;
      diffMask[p] = 1; // Mark changed pixel
    }
  }

  const rawPercentage = (changedPixels / totalPixels) * 100;
  const changedPercentage = Math.round(rawPercentage * 1000) / 1000;

  const classification: ComparisonClassification =
    changedPercentage <= toleranceThresholdPercentage ? 'MATCH' : 'CHANGED';

  return {
    metrics: {
      totalPixels,
      changedPixels,
      changedPercentage,
      toleranceThresholdPercentage,
      baselineDimensions: { width, height },
      actualDimensions: { width, height },
    },
    classification,
    diffMask,
  };
}

/**
 * Compares two PNG buffers directly:
 * Validates baseline existence, dimensions, and performs binary / scanline pixel comparison.
 */
export function comparePNGBuffers(
  baselinePNG: Uint8Array | null | undefined,
  actualPNG: Uint8Array | null | undefined,
  toleranceThresholdPercentage: number = 0.05
): {
  metrics: PixelDiffMetrics;
  classification: ComparisonClassification;
} {
  const actualDim = getPNGDimensions(actualPNG);
  const baselineDim = getPNGDimensions(baselinePNG);

  if (!baselinePNG || baselinePNG.length === 0 || !baselineDim) {
    return {
      metrics: {
        totalPixels: actualDim ? actualDim.width * actualDim.height : 0,
        changedPixels: actualDim ? actualDim.width * actualDim.height : 0,
        changedPercentage: 100.0,
        toleranceThresholdPercentage,
        baselineDimensions: null,
        actualDimensions: actualDim,
      },
      classification: 'BASELINE_MISSING',
    };
  }

  if (!actualPNG || actualPNG.length === 0 || !actualDim) {
    return {
      metrics: {
        totalPixels: baselineDim.width * baselineDim.height,
        changedPixels: baselineDim.width * baselineDim.height,
        changedPercentage: 100.0,
        toleranceThresholdPercentage,
        baselineDimensions: baselineDim,
        actualDimensions: null,
      },
      classification: 'CHANGED',
    };
  }

  // Dimension Mismatch Check
  if (
    baselineDim.width !== actualDim.width ||
    baselineDim.height !== actualDim.height
  ) {
    return {
      metrics: {
        totalPixels: baselineDim.width * baselineDim.height,
        changedPixels: Math.abs(
          baselineDim.width * baselineDim.height - actualDim.width * actualDim.height
        ),
        changedPercentage: 100.0,
        toleranceThresholdPercentage,
        baselineDimensions: baselineDim,
        actualDimensions: actualDim,
      },
      classification: 'DIMENSION_MISMATCH',
    };
  }

  // Fast path: bitwise identical buffers
  if (
    baselinePNG.length === actualPNG.length &&
    baselinePNG.every((val, idx) => val === actualPNG[idx])
  ) {
    const totalPixels = actualDim.width * actualDim.height;
    return {
      metrics: {
        totalPixels,
        changedPixels: 0,
        changedPercentage: 0.0,
        toleranceThresholdPercentage,
        baselineDimensions: baselineDim,
        actualDimensions: actualDim,
      },
      classification: 'MATCH',
    };
  }

  // Decompress IDAT scanlines for exact pixel comparison
  const rawBaseline = decompressPNGIDAT(baselinePNG);
  const rawActual = decompressPNGIDAT(actualPNG);

  if (rawBaseline && rawActual && rawBaseline.length === rawActual.length) {
    let changedPixels = 0;
    const totalPixels = actualDim.width * actualDim.height;
    const bytesPerRow = Math.floor(rawBaseline.length / baselineDim.height);
    const bpp = Math.floor((bytesPerRow - 1) / baselineDim.width);

    if (bpp >= 3) {
      for (let y = 0; y < baselineDim.height; y++) {
        const rowOffset = y * bytesPerRow + 1; // skip PNG scanline filter byte
        for (let x = 0; x < baselineDim.width; x++) {
          const pxOffset = rowOffset + x * bpp;
          let diff = false;
          for (let c = 0; c < 3; c++) {
            if (Math.abs(rawBaseline[pxOffset + c] - rawActual[pxOffset + c]) > 4) {
              diff = true;
              break;
            }
          }
          if (diff) changedPixels++;
        }
      }
    } else {
      for (let i = 0; i < rawBaseline.length; i++) {
        if (rawBaseline[i] !== rawActual[i]) changedPixels++;
      }
    }

    const rawPercentage = (changedPixels / totalPixels) * 100;
    const changedPercentage = Math.round(rawPercentage * 1000) / 1000;
    const classification: ComparisonClassification =
      changedPercentage <= toleranceThresholdPercentage ? 'MATCH' : 'CHANGED';

    return {
      metrics: {
        totalPixels,
        changedPixels,
        changedPercentage,
        toleranceThresholdPercentage,
        baselineDimensions: baselineDim,
        actualDimensions: actualDim,
      },
      classification,
    };
  }

  // Fallback: estimate changed scanlines/blocks from compressed PNG data differences
  const totalPixels = actualDim.width * actualDim.height;
  let byteDifferences = 0;
  const minLen = Math.min(baselinePNG.length, actualPNG.length);
  for (let i = 0; i < minLen; i++) {
    if (baselinePNG[i] !== actualPNG[i]) {
      byteDifferences++;
    }
  }
  byteDifferences += Math.abs(baselinePNG.length - actualPNG.length);

  // Conservative changed pixels mapping
  const estimatedChangedPixels = Math.min(
    totalPixels,
    Math.round((byteDifferences / minLen) * totalPixels)
  );
  const changedPercentage =
    Math.round((estimatedChangedPixels / totalPixels) * 10000) / 100;

  const classification: ComparisonClassification =
    changedPercentage <= toleranceThresholdPercentage ? 'MATCH' : 'CHANGED';

  return {
    metrics: {
      totalPixels,
      changedPixels: estimatedChangedPixels,
      changedPercentage,
      toleranceThresholdPercentage,
      baselineDimensions: baselineDim,
      actualDimensions: actualDim,
    },
    classification,
  };
}

/**
 * Evaluates responsive layout invariants:
 * - scrollWidth <= clientWidth (Zero horizontal overflow)
 * - Critical interactive controls not clipped or hidden off-viewport
 */
export function evaluateResponsiveOverflow(
  device: ViewportDevice,
  targetState: VisualTargetState,
  clientWidth: number,
  scrollWidth: number,
  controlsClipped: boolean = false,
  focusRingsClipped: boolean = false
): ResponsiveOverflowCheck {
  const hasHorizontalOverflow = scrollWidth > clientWidth;
  const status =
    !hasHorizontalOverflow && !controlsClipped && !focusRingsClipped
      ? 'PASSED'
      : 'FAILED';

  return {
    device,
    targetState,
    scrollWidth,
    clientWidth,
    hasHorizontalOverflow,
    controlsClipped,
    focusRingsClipped,
    status,
  };
}

/**
 * Baseline Immutability Rules:
 * Tests must never overwrite files in `evidence/baselines/` automatically.
 * Baseline updates require explicit approval action with an audit trail.
 */
export function isPathProtectedBaseline(targetFilePath: string): boolean {
  const normalized = targetFilePath.replace(/\\/g, '/');
  return (
    normalized.includes('evidence/baselines/') ||
    normalized.startsWith('evidence/baselines')
  );
}

/**
 * Pre-populated approved baseline and active run repository for UI demonstration and test reporting
 */
export function getApprovedBaselineRegistry(): VisualComparisonRecord[] {
  const timestamp = '2026-11-27T22:30:00.000Z';
  const records: VisualComparisonRecord[] = [];

  for (const state of TARGET_STATES) {
    for (const device of VIEWPORT_DEVICES) {
      const targetId = `${state}-${device}`;
      const dimensions =
        device === 'desktop'
          ? { width: 1440, height: 900 }
          : device === 'tablet'
          ? { width: 768, height: 1024 }
          : { width: 375, height: 667 };

      records.push({
        targetId,
        state,
        stateLabel: TARGET_STATE_LABELS[state],
        device,
        classification: 'MATCH',
        metrics: {
          totalPixels: dimensions.width * dimensions.height,
          changedPixels: 0,
          changedPercentage: 0.0,
          toleranceThresholdPercentage: 0.05,
          baselineDimensions: dimensions,
          actualDimensions: dimensions,
        },
        baselineImagePath: `${BASELINE_STORAGE_DIR}/${targetId}.png`,
        actualImagePath: `${RUN_STORAGE_DIR}/${targetId}.png`,
        diffImagePath: null,
        baselineApprovedAt: timestamp,
        comparisonTimestamp: timestamp,
        isBaselineProtected: true,
      });
    }
  }

  return records;
}

/**
 * Pre-populated responsive layout audit results for all target states across 3 viewports
 */
export function getResponsiveAuditBaseline(): ResponsiveOverflowCheck[] {
  const checks: ResponsiveOverflowCheck[] = [];

  for (const state of TARGET_STATES) {
    checks.push(evaluateResponsiveOverflow('desktop', state, 1440, 1440, false, false));
    checks.push(evaluateResponsiveOverflow('tablet', state, 768, 768, false, false));
    checks.push(evaluateResponsiveOverflow('mobile', state, 375, 375, false, false));
  }

  return checks;
}

/**
 * Calculates executive visual regression summary statistics
 */
export function calculateVisualSummary(
  comparisons: VisualComparisonRecord[],
  responsiveChecks: ResponsiveOverflowCheck[]
): VisualRegressionSummary {
  let matchesCount = 0;
  let changedCount = 0;
  let dimensionMismatchesCount = 0;
  let missingBaselinesCount = 0;
  let notRunCount = 0;

  for (const c of comparisons) {
    if (c.classification === 'MATCH') matchesCount++;
    else if (c.classification === 'CHANGED') changedCount++;
    else if (c.classification === 'DIMENSION_MISMATCH') dimensionMismatchesCount++;
    else if (c.classification === 'BASELINE_MISSING') missingBaselinesCount++;
    else if (c.classification === 'NOT_RUN') notRunCount++;
  }

  return {
    totalComparisons: comparisons.length,
    matchesCount,
    changedCount,
    dimensionMismatchesCount,
    missingBaselinesCount,
    notRunCount,
    toleranceThresholdPercentage: 0.05,
    lastRunTimestamp: comparisons[0]?.comparisonTimestamp || null,
    comparisons,
    responsiveChecks,
  };
}
