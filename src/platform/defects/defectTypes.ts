export type DefectSeverity = 'Critical' | 'High' | 'Medium' | 'Low';
export type DefectPriority = 'P0' | 'P1' | 'P2' | 'P3';
export type DefectStatus = 'Open' | 'In Progress' | 'Fixed' | 'Retest' | 'Closed' | 'Reopened';

export interface AuditLogEntry {
  timestamp: string;
  author: string;
  action: string;
  field?: string;
  previousValue?: string;
  newValue?: string;
  notes?: string;
}

export interface RetestRecord {
  retestId: string;
  executedAt: string;
  tester: string;
  outcome: 'PASSED' | 'FAILED';
  environment: string;
  viewport: string;
  notes: string;
  evidenceRef?: string;
}

export interface DefectRecord {
  defectId: string; // DEF-001, DEF-002, ...
  title: string;
  description: string;
  severity: DefectSeverity;
  priority: DefectPriority;
  status: DefectStatus;
  reproductionSteps: string[];
  expectedResult: string;
  actualResult: string;
  relatedRequirementId: string;
  relatedRiskId: string;
  environment: string;
  viewport: string; // e.g. Desktop 1440px, Tablet 768px, Mobile 375px
  evidenceReferences: string[];
  createdAt: string;
  updatedAt: string;
  assignedOwner?: string;
  retests: RetestRecord[];
  auditHistory: AuditLogEntry[];
}

export interface CreateDefectInput {
  title: string;
  description: string;
  severity: DefectSeverity;
  priority: DefectPriority;
  reproductionSteps?: string[] | string;
  expectedResult: string;
  actualResult: string;
  relatedRequirementId: string;
  relatedRiskId: string;
  environment: string;
  viewport: string;
  evidenceReferences?: string[] | string;
  assignedOwner?: string;
  author?: string;
}

export interface DefectFilterOptions {
  severity?: DefectSeverity | 'ALL';
  priority?: DefectPriority | 'ALL';
  status?: DefectStatus | 'ALL';
  searchQuery?: string;
}

export interface DefectSummaryStats {
  totalRecordedDefects: number;
  openCount: number;
  inProgressCount: number;
  fixedCount: number;
  retestCount: number;
  closedCount: number;
  reopenedCount: number;
  bySeverity: Record<DefectSeverity, number>;
  byPriority: Record<DefectPriority, number>;
  activeDefectsCount: number; // Open + In Progress + Retest + Reopened
}
