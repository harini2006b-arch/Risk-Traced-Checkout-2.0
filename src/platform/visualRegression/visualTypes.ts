export type ViewportDevice = 'desktop' | 'tablet' | 'mobile';

export interface ViewportConfig {
  device: ViewportDevice;
  label: string;
  width: number;
  height: number;
}

export const VIEWPORT_CONFIGS: Record<ViewportDevice, ViewportConfig> = {
  desktop: { device: 'desktop', label: 'Desktop (1440px)', width: 1440, height: 900 },
  tablet: { device: 'tablet', label: 'Tablet (768px)', width: 768, height: 1024 },
  mobile: { device: 'mobile', label: 'Mobile (375px)', width: 375, height: 667 },
};

export type VisualTargetState =
  | 'store_checkout'
  | 'validation_errors'
  | 'order_confirmed'
  | 'sdet_overview'
  | 'sdet_traceability'
  | 'sdet_accessibility';

export type ComparisonClassification =
  | 'MATCH'
  | 'CHANGED'
  | 'DIMENSION_MISMATCH'
  | 'BASELINE_MISSING'
  | 'NOT_RUN';

export interface PixelDiffMetrics {
  totalPixels: number;
  changedPixels: number;
  changedPercentage: number;
  toleranceThresholdPercentage: number;
  baselineDimensions: { width: number; height: number } | null;
  actualDimensions: { width: number; height: number } | null;
}

export interface VisualComparisonRecord {
  targetId: string;
  state: VisualTargetState;
  stateLabel: string;
  device: ViewportDevice;
  classification: ComparisonClassification;
  metrics: PixelDiffMetrics;
  baselineImagePath: string;
  actualImagePath: string;
  diffImagePath: string | null;
  baselineApprovedAt: string | null;
  comparisonTimestamp: string;
  isBaselineProtected: boolean;
}

export interface ResponsiveOverflowCheck {
  device: ViewportDevice;
  targetState: VisualTargetState;
  scrollWidth: number;
  clientWidth: number;
  hasHorizontalOverflow: boolean;
  controlsClipped: boolean;
  focusRingsClipped: boolean;
  status: 'PASSED' | 'FAILED';
}

export interface VisualRegressionSummary {
  totalComparisons: number;
  matchesCount: number;
  changedCount: number;
  dimensionMismatchesCount: number;
  missingBaselinesCount: number;
  notRunCount: number;
  toleranceThresholdPercentage: number;
  lastRunTimestamp: string | null;
  comparisons: VisualComparisonRecord[];
  responsiveChecks: ResponsiveOverflowCheck[];
}
