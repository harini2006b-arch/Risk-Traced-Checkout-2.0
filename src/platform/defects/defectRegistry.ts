import type {
  AuditLogEntry,
  CreateDefectInput,
  DefectFilterOptions,
  DefectPriority,
  DefectRecord,
  DefectSeverity,
  DefectStatus,
  DefectSummaryStats,
  RetestRecord,
} from './defectTypes';

const STORAGE_KEY = 'risk_traced_defects_v2';

// In-memory defect store initialized strictly to 0 recorded defects
let inMemoryDefects: DefectRecord[] = [];
let defectSequence = 0;
let retestSequence = 0;

/**
 * Validates mandatory inputs for defect creation.
 */
export function validateDefectInput(input: CreateDefectInput): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!input.title || !input.title.trim()) {
    errors.title = 'Defect title is required.';
  } else if (input.title.trim().length < 5) {
    errors.title = 'Title must be at least 5 characters long.';
  }

  if (!input.description || !input.description.trim()) {
    errors.description = 'Defect description is required.';
  }

  const validSeverities: DefectSeverity[] = ['Critical', 'High', 'Medium', 'Low'];
  if (!validSeverities.includes(input.severity)) {
    errors.severity = 'Select a valid severity level (Critical, High, Medium, Low).';
  }

  const validPriorities: DefectPriority[] = ['P0', 'P1', 'P2', 'P3'];
  if (!validPriorities.includes(input.priority)) {
    errors.priority = 'Select a valid priority level (P0, P1, P2, P3).';
  }

  if (!input.expectedResult || !input.expectedResult.trim()) {
    errors.expectedResult = 'Expected result is required.';
  }

  if (!input.actualResult || !input.actualResult.trim()) {
    errors.actualResult = 'Actual observed result is required.';
  }

  if (!input.relatedRequirementId || !input.relatedRequirementId.trim()) {
    errors.relatedRequirementId = 'Associated requirement specification ID is required.';
  }

  if (!input.relatedRiskId || !input.relatedRiskId.trim()) {
    errors.relatedRiskId = 'Associated failure risk ID is required.';
  }

  if (!input.environment || !input.environment.trim()) {
    errors.environment = 'Test execution environment is required.';
  }

  if (!input.viewport || !input.viewport.trim()) {
    errors.viewport = 'Display viewport configuration is required.';
  }

  return errors;
}

/**
 * Generates next sequential defect ID: DEF-001, DEF-002, etc.
 */
function getNextDefectId(): string {
  defectSequence += 1;
  return `DEF-${String(defectSequence).padStart(3, '0')}`;
}

/**
 * Generates next sequential retest ID: RET-001, RET-002, etc.
 */
function getNextRetestId(): string {
  retestSequence += 1;
  return `RET-${String(retestSequence).padStart(3, '0')}`;
}

/**
 * Creates and registers a new defect record after validation.
 */
export function createDefect(input: CreateDefectInput): {
  success: boolean;
  defect?: DefectRecord;
  errors?: Record<string, string>;
} {
  const errors = validateDefectInput(input);
  if (Object.keys(errors).length > 0) {
    return { success: false, errors };
  }

  const timestamp = new Date().toISOString();
  const defectId = getNextDefectId();

  const reproductionSteps = Array.isArray(input.reproductionSteps)
    ? input.reproductionSteps
    : input.reproductionSteps
    ? input.reproductionSteps.split('\n').filter((s) => s.trim().length > 0)
    : [];

  const evidenceReferences = Array.isArray(input.evidenceReferences)
    ? input.evidenceReferences
    : input.evidenceReferences
    ? input.evidenceReferences.split(',').map((s) => s.trim()).filter((s) => s.length > 0)
    : [];

  const author = input.author || 'SDET Test Engineer';

  const initialAudit: AuditLogEntry = {
    timestamp,
    author,
    action: 'DEFECT_CREATED',
    notes: `Defect initially logged with severity ${input.severity} and priority ${input.priority}.`,
  };

  const newDefect: DefectRecord = {
    defectId,
    title: input.title.trim(),
    description: input.description.trim(),
    severity: input.severity,
    priority: input.priority,
    status: 'Open',
    reproductionSteps,
    expectedResult: input.expectedResult.trim(),
    actualResult: input.actualResult.trim(),
    relatedRequirementId: input.relatedRequirementId.trim(),
    relatedRiskId: input.relatedRiskId.trim(),
    environment: input.environment.trim(),
    viewport: input.viewport.trim(),
    evidenceReferences,
    createdAt: timestamp,
    updatedAt: timestamp,
    assignedOwner: input.assignedOwner?.trim() || undefined,
    retests: [],
    auditHistory: [initialAudit],
  };

  inMemoryDefects.push(newDefect);
  persistToLocalStorage();

  return { success: true, defect: newDefect };
}

/**
 * Updates a defect's status with auditable transition history.
 */
export function updateDefectStatus(
  defectId: string,
  newStatus: DefectStatus,
  author: string = 'SDET Test Engineer',
  notes?: string
): { success: boolean; defect?: DefectRecord; error?: string } {
  const defect = inMemoryDefects.find((d) => d.defectId === defectId);
  if (!defect) {
    return { success: false, error: `Defect with ID ${defectId} not found.` };
  }

  if (defect.status === newStatus) {
    return { success: true, defect };
  }

  const previousValue = defect.status;
  const timestamp = new Date().toISOString();

  defect.status = newStatus;
  defect.updatedAt = timestamp;

  defect.auditHistory.push({
    timestamp,
    author,
    action: 'STATUS_UPDATED',
    field: 'status',
    previousValue,
    newValue: newStatus,
    notes: notes || `Status transitioned from ${previousValue} to ${newStatus}.`,
  });

  persistToLocalStorage();
  return { success: true, defect };
}

/**
 * Records an execution retest outcome for an existing defect.
 */
export function recordRetest(
  defectId: string,
  retestInput: {
    tester: string;
    outcome: 'PASSED' | 'FAILED';
    environment: string;
    viewport: string;
    notes: string;
    evidenceRef?: string;
  }
): { success: boolean; defect?: DefectRecord; error?: string } {
  const defect = inMemoryDefects.find((d) => d.defectId === defectId);
  if (!defect) {
    return { success: false, error: `Defect with ID ${defectId} not found.` };
  }

  const timestamp = new Date().toISOString();
  const retestId = getNextRetestId();

  const record: RetestRecord = {
    retestId,
    executedAt: timestamp,
    tester: retestInput.tester.trim() || 'SDET Automated Verification',
    outcome: retestInput.outcome,
    environment: retestInput.environment.trim(),
    viewport: retestInput.viewport.trim(),
    notes: retestInput.notes.trim(),
    evidenceRef: retestInput.evidenceRef?.trim(),
  };

  defect.retests.push(record);
  defect.updatedAt = timestamp;

  // Auto-transition status based on verification outcome
  const previousStatus = defect.status;
  const newStatus: DefectStatus = retestInput.outcome === 'PASSED' ? 'Closed' : 'Reopened';
  defect.status = newStatus;

  defect.auditHistory.push({
    timestamp,
    author: record.tester,
    action: 'RETEST_EXECUTED',
    field: 'status',
    previousValue: previousStatus,
    newValue: newStatus,
    notes: `Retest ${retestId} outcome: ${record.outcome}. Status updated to ${newStatus}. ${record.notes}`,
  });

  persistToLocalStorage();
  return { success: true, defect };
}

/**
 * Filters defects by severity, priority, status, and multi-field keyword search.
 */
export function filterDefects(
  defects: DefectRecord[],
  filters: DefectFilterOptions
): DefectRecord[] {
  return defects.filter((d) => {
    if (filters.severity && filters.severity !== 'ALL' && d.severity !== filters.severity) {
      return false;
    }
    if (filters.priority && filters.priority !== 'ALL' && d.priority !== filters.priority) {
      return false;
    }
    if (filters.status && filters.status !== 'ALL' && d.status !== filters.status) {
      return false;
    }
    if (filters.searchQuery && filters.searchQuery.trim().length > 0) {
      const q = filters.searchQuery.trim().toLowerCase();
      const match =
        d.defectId.toLowerCase().includes(q) ||
        d.title.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q) ||
        d.relatedRequirementId.toLowerCase().includes(q) ||
        d.relatedRiskId.toLowerCase().includes(q) ||
        (d.assignedOwner && d.assignedOwner.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });
}

/**
 * Computes defect lifecycle and distribution statistics with explicit counts.
 */
export function computeDefectSummaryStats(defects: DefectRecord[]): DefectSummaryStats {
  const bySeverity: Record<DefectSeverity, number> = {
    Critical: 0,
    High: 0,
    Medium: 0,
    Low: 0,
  };

  const byPriority: Record<DefectPriority, number> = {
    P0: 0,
    P1: 0,
    P2: 0,
    P3: 0,
  };

  let openCount = 0;
  let inProgressCount = 0;
  let fixedCount = 0;
  let retestCount = 0;
  let closedCount = 0;
  let reopenedCount = 0;

  for (const d of defects) {
    if (bySeverity[d.severity] !== undefined) bySeverity[d.severity]++;
    if (byPriority[d.priority] !== undefined) byPriority[d.priority]++;

    switch (d.status) {
      case 'Open':
        openCount++;
        break;
      case 'In Progress':
        inProgressCount++;
        break;
      case 'Fixed':
        fixedCount++;
        break;
      case 'Retest':
        retestCount++;
        break;
      case 'Closed':
        closedCount++;
        break;
      case 'Reopened':
        reopenedCount++;
        break;
    }
  }

  const activeDefectsCount = openCount + inProgressCount + retestCount + reopenedCount;

  return {
    totalRecordedDefects: defects.length,
    openCount,
    inProgressCount,
    fixedCount,
    retestCount,
    closedCount,
    reopenedCount,
    bySeverity,
    byPriority,
    activeDefectsCount,
  };
}

/**
 * Retrieves all registered defects from active storage.
 */
export function getAllDefects(): DefectRecord[] {
  loadFromLocalStorage();
  return [...inMemoryDefects];
}

/**
 * Retrieves single defect record by ID.
 */
export function getDefectById(defectId: string): DefectRecord | undefined {
  return inMemoryDefects.find((d) => d.defectId === defectId);
}

/**
 * Resets defect registry to pure 0 recorded defect state (used for test teardown).
 */
export function resetDefectRegistry(): void {
  inMemoryDefects = [];
  defectSequence = 0;
  retestSequence = 0;
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore in non-browser
    }
  }
}

/**
 * Browser local storage persistence helpers.
 */
function persistToLocalStorage(): void {
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(inMemoryDefects));
    } catch {
      // Storage quota or sandboxed failure ignored
    }
  }
}

function loadFromLocalStorage(): void {
  if (typeof localStorage !== 'undefined' && inMemoryDefects.length === 0) {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed) && parsed.length > 0) {
          inMemoryDefects = parsed;
          let maxDefId = 0;
          for (const d of inMemoryDefects) {
            const num = parseInt(d.defectId.replace('DEF-', ''), 10);
            if (!isNaN(num) && num > maxDefId) maxDefId = num;
          }
          defectSequence = maxDefId;
        }
      }
    } catch {
      // Fallback to empty
    }
  }
}
