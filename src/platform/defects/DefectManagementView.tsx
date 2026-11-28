import React, { useState } from 'react';
import type {
  CreateDefectInput,
  DefectFilterOptions,
  DefectPriority,
  DefectRecord,
  DefectSeverity,
  DefectStatus,
} from './defectTypes';
import {
  computeDefectSummaryStats,
  createDefect,
  filterDefects,
  getAllDefects,
  recordRetest,
  updateDefectStatus,
} from './defectRegistry';
import { REQUIREMENTS } from '../traceability/traceabilityData';
import { CORE_RISKS } from '../risk/riskData';

export function DefectManagementView() {
  const [defects, setDefects] = useState<DefectRecord[]>(() => getAllDefects());
  const [filters, setFilters] = useState<DefectFilterOptions>({
    severity: 'ALL',
    priority: 'ALL',
    status: 'ALL',
    searchQuery: '',
  });
  const [selectedDefectId, setSelectedDefectId] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Creation Form State
  const [formInput, setFormInput] = useState<CreateDefectInput>({
    title: '',
    description: '',
    severity: 'High',
    priority: 'P1',
    reproductionSteps: '',
    expectedResult: '',
    actualResult: '',
    relatedRequirementId: 'REQ-01',
    relatedRiskId: 'R-01',
    environment: 'Chromium / Windows 11',
    viewport: 'Desktop 1440px',
    evidenceReferences: '',
    assignedOwner: '',
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Retest Form State
  const [retestOutcome, setRetestOutcome] = useState<'PASSED' | 'FAILED'>('PASSED');
  const [retestNotes, setRetestNotes] = useState('');
  const [statusUpdateNotes, setStatusUpdateNotes] = useState('');

  const stats = computeDefectSummaryStats(defects);
  const filteredDefects = filterDefects(defects, filters);
  const selectedDefect = defects.find((d) => d.defectId === selectedDefectId) || filteredDefects[0];

  function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    const res = createDefect(formInput);
    if (res.success && res.defect) {
      const updated = getAllDefects();
      setDefects(updated);
      setSelectedDefectId(res.defect.defectId);
      setIsCreateModalOpen(false);
      setFormInput({
        title: '',
        description: '',
        severity: 'High',
        priority: 'P1',
        reproductionSteps: '',
        expectedResult: '',
        actualResult: '',
        relatedRequirementId: 'REQ-01',
        relatedRiskId: 'R-01',
        environment: 'Chromium / Windows 11',
        viewport: 'Desktop 1440px',
        evidenceReferences: '',
        assignedOwner: '',
      });
      setFormErrors({});
    } else if (res.errors) {
      setFormErrors(res.errors);
    }
  }

  function handleStatusChange(defectId: string, newStatus: DefectStatus) {
    const res = updateDefectStatus(defectId, newStatus, 'SDET Engineer', statusUpdateNotes);
    if (res.success) {
      setDefects(getAllDefects());
      setStatusUpdateNotes('');
    }
  }

  function handleRetestSubmit(defectId: string) {
    if (!retestNotes.trim()) return;
    const res = recordRetest(defectId, {
      tester: 'SDET Automated Verification',
      outcome: retestOutcome,
      environment: 'Chromium / Windows 11',
      viewport: selectedDefect?.viewport || 'Desktop 1440px',
      notes: retestNotes,
      evidenceRef: `evidence/runs/${defectId.toLowerCase()}-retest.png`,
    });
    if (res.success) {
      setDefects(getAllDefects());
      setRetestNotes('');
    }
  }

  return (
    <div className="sdet-defects-container">
      {/* Platform Header */}
      <div className="sdet-header-bar">
        <div>
          <h1 className="sdet-page-title">Defect Management & Audit Hub</h1>
          <p className="sdet-page-subtitle">
            Auditable incident lifecycle tracking linked to requirements specifications, risk models,
            and verification retest evidence.
          </p>
        </div>
        <div className="sdet-header-actions">
          <button
            type="button"
            className="sdet-btn-primary"
            onClick={() => setIsCreateModalOpen(true)}
            data-testid="open-create-defect-btn"
          >
            + Register Defect Incident
          </button>
        </div>
      </div>

      {/* Mandatory Scope & Limitation Disclaimer Callout */}
      <div
        className="sdet-card sdet-notice-card"
        style={{ marginBottom: '1.5rem', background: '#FFFFFF', border: '1px solid #D1FAE5' }}
      >
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
          <div style={{ color: '#047857', marginTop: '0.15rem' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
          </div>
          <div style={{ fontSize: '0.85rem', color: '#166534', lineHeight: 1.5 }}>
            <strong>Active Session Defect Registry Policy:</strong> Zero recorded defects reflects that
            no defects are currently registered in this session. This does not claim or prove that zero
            latent defects exist in the application codebase. Registered defects persist deterministically
            in active browser storage and include complete audit trails and retest logs.
          </div>
        </div>
      </div>

      {/* Summary KPI Cards Grid */}
      <div className="sdet-kpi-grid">
        <div className="sdet-card sdet-kpi-card">
          <div className="sdet-kpi-header">
            <span className="sdet-kpi-label">Recorded Incidents</span>
            <span className="sdet-kpi-badge neutral">Active Store</span>
          </div>
          <div className="sdet-kpi-value">{stats.totalRecordedDefects} Recorded</div>
          <div className="sdet-kpi-subtext">Total defect records logged in active session</div>
        </div>

        <div className="sdet-card sdet-kpi-card">
          <div className="sdet-kpi-header">
            <span className="sdet-kpi-label">Active / Open</span>
            <span className={`sdet-kpi-badge ${stats.activeDefectsCount === 0 ? 'success' : 'danger'}`}>
              {stats.activeDefectsCount} Open
            </span>
          </div>
          <div className="sdet-kpi-value" style={{ color: stats.activeDefectsCount > 0 ? '#DC2626' : '#047857' }}>
            {stats.activeDefectsCount} Active
          </div>
          <div className="sdet-kpi-subtext">Requires engineering triage or retest</div>
        </div>

        <div className="sdet-card sdet-kpi-card">
          <div className="sdet-kpi-header">
            <span className="sdet-kpi-label">Resolved / Closed</span>
            <span className="sdet-kpi-badge success">Verified</span>
          </div>
          <div className="sdet-kpi-value" style={{ color: '#047857' }}>
            {stats.closedCount + stats.fixedCount} Resolved
          </div>
          <div className="sdet-kpi-subtext">Verified with passing retest execution</div>
        </div>

        <div className="sdet-card sdet-kpi-card">
          <div className="sdet-kpi-header">
            <span className="sdet-kpi-label">High Severity (P0/P1)</span>
            <span className={`sdet-kpi-badge ${stats.byPriority.P0 + stats.byPriority.P1 === 0 ? 'success' : 'warning'}`}>
              {stats.byPriority.P0 + stats.byPriority.P1} High
            </span>
          </div>
          <div className="sdet-kpi-value">
            {stats.bySeverity.Critical + stats.bySeverity.High} Critical/High
          </div>
          <div className="sdet-kpi-subtext">Financial, concurrency, or blocker risks</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="sdet-card" style={{ marginBottom: '1.5rem', padding: '1rem 1.25rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center', justifyContent: 'space-between' }}>
          {/* Keyword Search */}
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flex: '1 1 240px' }}>
            <label htmlFor="defect-search-input" className="sr-only">
              Search defects
            </label>
            <input
              id="defect-search-input"
              type="text"
              className="sdet-input"
              placeholder="Search by ID, title, requirement, or risk..."
              value={filters.searchQuery || ''}
              onChange={(e) => setFilters({ ...filters, searchQuery: e.target.value })}
              style={{ width: '100%', fontSize: '0.85rem' }}
            />
          </div>

          {/* Filters */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
            {/* Severity Filter */}
            <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
              <label htmlFor="filter-severity" style={{ fontSize: '0.8rem', fontWeight: 600, color: '#0B251B' }}>
                Severity:
              </label>
              <select
                id="filter-severity"
                className="sdet-input"
                style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem' }}
                value={filters.severity || 'ALL'}
                onChange={(e) => setFilters({ ...filters, severity: e.target.value as DefectSeverity | 'ALL' })}
              >
                <option value="ALL">All Severities</option>
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>

            {/* Priority Filter */}
            <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
              <label htmlFor="filter-priority" style={{ fontSize: '0.8rem', fontWeight: 600, color: '#0B251B' }}>
                Priority:
              </label>
              <select
                id="filter-priority"
                className="sdet-input"
                style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem' }}
                value={filters.priority || 'ALL'}
                onChange={(e) => setFilters({ ...filters, priority: e.target.value as DefectPriority | 'ALL' })}
              >
                <option value="ALL">All Priorities</option>
                <option value="P0">P0 (Blocker)</option>
                <option value="P1">P1 (High)</option>
                <option value="P2">P2 (Medium)</option>
                <option value="P3">P3 (Low)</option>
              </select>
            </div>

            {/* Status Filter */}
            <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
              <label htmlFor="filter-status" style={{ fontSize: '0.8rem', fontWeight: 600, color: '#0B251B' }}>
                Status:
              </label>
              <select
                id="filter-status"
                className="sdet-input"
                style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem' }}
                value={filters.status || 'ALL'}
                onChange={(e) => setFilters({ ...filters, status: e.target.value as DefectStatus | 'ALL' })}
              >
                <option value="ALL">All Statuses</option>
                <option value="Open">Open</option>
                <option value="In Progress">In Progress</option>
                <option value="Fixed">Fixed</option>
                <option value="Retest">Retest</option>
                <option value="Closed">Closed</option>
                <option value="Reopened">Reopened</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Empty State Presentation */}
      {defects.length === 0 ? (
        <div className="sdet-card" style={{ padding: '3.5rem 2rem', textAlign: 'center' }} data-testid="empty-defect-registry">
          <div style={{ display: 'inline-flex', padding: '1rem', background: '#D1FAE5', borderRadius: '50%', color: '#047857', marginBottom: '1rem' }}>
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
              <polyline points="22 4 12 14.01 9 11.01"></polyline>
            </svg>
          </div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#0B251B', margin: '0 0 0.5rem' }}>
            0 Recorded Defects
          </h2>
          <p style={{ fontSize: '0.875rem', color: '#64748B', maxWidth: '560px', margin: '0 auto 1.5rem', lineHeight: 1.5 }}>
            No defect incidents have been registered in this active platform session. Zero recorded defects does
            not imply zero actual or latent defects in the application. When a test failure or regression is
            observed, click the button below to register a tracked defect record.
          </p>
          <button
            type="button"
            className="sdet-btn-primary"
            onClick={() => setIsCreateModalOpen(true)}
            data-testid="empty-state-register-btn"
          >
            + Register First Defect Incident
          </button>
        </div>
      ) : (
        /* Defect Management Two-Column Layout */
        <div className="sdet-defects-split-grid">
          {/* Left Column: Defects List Table */}
          <div className="sdet-card" style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ fontSize: '1rem', fontWeight: 600, color: '#0B251B', margin: 0 }}>
                Incident Registry ({filteredDefects.length} of {defects.length})
              </h2>
            </div>

            <div className="sdet-table-wrapper">
              <table className="sdet-table" aria-label="Registered Defects Table">
                <thead>
                  <tr>
                    <th>Defect ID</th>
                    <th>Title</th>
                    <th>Severity</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Requirement</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDefects.map((d) => {
                    const isSelected = d.defectId === selectedDefect?.defectId;
                    return (
                      <tr
                        key={d.defectId}
                        style={{
                          background: isSelected ? 'rgba(4, 120, 87, 0.05)' : undefined,
                          cursor: 'pointer',
                        }}
                        onClick={() => setSelectedDefectId(d.defectId)}
                      >
                        <td>
                          <code>{d.defectId}</code>
                        </td>
                        <td style={{ fontWeight: 500, maxWidth: '200px' }}>
                          <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {d.title}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`sdet-tag ${
                              d.severity === 'Critical'
                                ? 'danger'
                                : d.severity === 'High'
                                ? 'warning'
                                : 'neutral'
                            }`}
                          >
                            {d.severity}
                          </span>
                        </td>
                        <td>
                          <span className="sdet-tag neutral">{d.priority}</span>
                        </td>
                        <td>
                          <span
                            className={`sdet-status-badge ${
                              d.status === 'Closed' || d.status === 'Fixed'
                                ? 'success'
                                : d.status === 'Open' || d.status === 'Reopened'
                                ? 'danger'
                                : 'warning'
                            }`}
                          >
                            {d.status}
                          </span>
                        </td>
                        <td>
                          <code>{d.relatedRequirementId}</code>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="sdet-btn-secondary"
                            style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem' }}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedDefectId(d.defectId);
                            }}
                          >
                            {isSelected ? 'Viewing' : 'Inspect'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right Column: Selected Defect Detail & Lifecycle Inspector */}
          {selectedDefect && (
            <div className="sdet-card" style={{ padding: '1.25rem' }} data-testid="defect-detail-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.75rem', marginBottom: '1rem' }}>
                <div>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#047857' }}>
                    <code>{selectedDefect.defectId}</code> &bull; Logged on {new Date(selectedDefect.createdAt).toLocaleDateString()}
                  </span>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: '#0B251B', margin: '0.25rem 0' }}>
                    {selectedDefect.title}
                  </h3>
                </div>
                <span className={`sdet-status-badge ${selectedDefect.status === 'Closed' ? 'success' : 'danger'}`}>
                  {selectedDefect.status}
                </span>
              </div>

              {/* Description & Details */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.85rem', marginBottom: '1rem' }}>
                <div>
                  <strong style={{ color: '#0B251B' }}>Description:</strong>
                  <p style={{ margin: '0.25rem 0 0', color: '#334155', lineHeight: 1.5 }}>
                    {selectedDefect.description}
                  </p>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.5rem', background: '#F8FAF9', padding: '0.75rem', borderRadius: 6, border: '1px solid #E2E8F0' }}>
                  <div>
                    <span style={{ color: '#64748B', display: 'block', fontSize: '0.75rem' }}>Related Requirement</span>
                    <strong>{selectedDefect.relatedRequirementId}</strong>
                  </div>
                  <div>
                    <span style={{ color: '#64748B', display: 'block', fontSize: '0.75rem' }}>Associated Risk</span>
                    <strong>{selectedDefect.relatedRiskId}</strong>
                  </div>
                  <div>
                    <span style={{ color: '#64748B', display: 'block', fontSize: '0.75rem' }}>Environment</span>
                    <span>{selectedDefect.environment}</span>
                  </div>
                  <div>
                    <span style={{ color: '#64748B', display: 'block', fontSize: '0.75rem' }}>Viewport</span>
                    <span>{selectedDefect.viewport}</span>
                  </div>
                </div>

                <div>
                  <strong style={{ color: '#0B251B' }}>Expected Result:</strong>
                  <div style={{ background: '#F0FDF4', color: '#166534', padding: '0.4rem 0.6rem', borderRadius: 4, marginTop: '0.2rem' }}>
                    {selectedDefect.expectedResult}
                  </div>
                </div>

                <div>
                  <strong style={{ color: '#0B251B' }}>Actual Result:</strong>
                  <div style={{ background: '#FEF2F2', color: '#991B1B', padding: '0.4rem 0.6rem', borderRadius: 4, marginTop: '0.2rem' }}>
                    {selectedDefect.actualResult}
                  </div>
                </div>

                {selectedDefect.reproductionSteps.length > 0 && (
                  <div>
                    <strong style={{ color: '#0B251B' }}>Reproduction Steps:</strong>
                    <ol style={{ margin: '0.25rem 0 0', paddingLeft: '1.25rem', color: '#334155' }}>
                      {selectedDefect.reproductionSteps.map((s, idx) => (
                        <li key={idx} style={{ marginBottom: '0.15rem' }}>{s}</li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>

              {/* Status Transition Control */}
              <div style={{ borderTop: '1px solid #E2E8F0', paddingTop: '0.75rem', marginBottom: '1rem' }}>
                <h4 style={{ fontSize: '0.85rem', fontWeight: 600, color: '#0B251B', margin: '0 0 0.5rem' }}>
                  Update Defect Lifecycle Status
                </h4>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {(['Open', 'In Progress', 'Fixed', 'Retest', 'Closed', 'Reopened'] as DefectStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      className={`sdet-filter-btn ${selectedDefect.status === st ? 'active' : ''}`}
                      onClick={() => handleStatusChange(selectedDefect.defectId, st)}
                      data-testid={`status-btn-${st.toLowerCase().replace(' ', '-')}`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {/* Retest Form */}
              <div style={{ borderTop: '1px solid #E2E8F0', paddingTop: '0.75rem', marginBottom: '1rem' }}>
                <h4 style={{ fontSize: '0.85rem', fontWeight: 600, color: '#0B251B', margin: '0 0 0.5rem' }}>
                  Record Automated / Manual Retest
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>Outcome:</span>
                    <button
                      type="button"
                      className={`sdet-filter-btn ${retestOutcome === 'PASSED' ? 'active' : ''}`}
                      onClick={() => setRetestOutcome('PASSED')}
                    >
                      PASSED (Auto-Closes)
                    </button>
                    <button
                      type="button"
                      className={`sdet-filter-btn ${retestOutcome === 'FAILED' ? 'active' : ''}`}
                      onClick={() => setRetestOutcome('FAILED')}
                    >
                      FAILED (Auto-Reopens)
                    </button>
                  </div>
                  <input
                    type="text"
                    className="sdet-input"
                    placeholder="Retest execution notes and evidence..."
                    value={retestNotes}
                    onChange={(e) => setRetestNotes(e.target.value)}
                    style={{ fontSize: '0.8rem' }}
                  />
                  <button
                    type="button"
                    className="sdet-btn-secondary"
                    style={{ alignSelf: 'flex-start', fontSize: '0.75rem' }}
                    onClick={() => handleRetestSubmit(selectedDefect.defectId)}
                    disabled={!retestNotes.trim()}
                  >
                    Submit Retest Result
                  </button>
                </div>
              </div>

              {/* Auditable Change History Table */}
              <div style={{ borderTop: '1px solid #E2E8F0', paddingTop: '0.75rem' }}>
                <h4 style={{ fontSize: '0.85rem', fontWeight: 600, color: '#0B251B', margin: '0 0 0.5rem' }}>
                  Auditable Change & Retest Log ({selectedDefect.auditHistory.length} events)
                </h4>
                <div style={{ maxHeight: '160px', overflowY: 'auto', fontSize: '0.75rem' }}>
                  {selectedDefect.auditHistory.map((item, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: '0.35rem 0.5rem',
                        borderBottom: '1px solid #F1F5F9',
                        color: '#475569',
                      }}
                    >
                      <span style={{ fontWeight: 600, color: '#0B251B' }}>{item.action}</span> &bull;{' '}
                      <span>{new Date(item.timestamp).toLocaleTimeString()} by {item.author}</span>
                      <div style={{ color: '#64748B', marginTop: '0.1rem' }}>{item.notes}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Defect Registration Modal */}
      {isCreateModalOpen && (
        <div
          className="sdet-modal-overlay"
          role="dialog"
          aria-labelledby="modal-defect-title"
          aria-modal="true"
        >
          <div className="sdet-modal-card" style={{ maxWidth: '640px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.75rem' }}>
              <h2 id="modal-defect-title" style={{ fontSize: '1.1rem', fontWeight: 600, color: '#0B251B', margin: 0 }}>
                Register New Defect Incident
              </h2>
              <button
                type="button"
                className="sdet-filter-btn"
                onClick={() => setIsCreateModalOpen(false)}
                aria-label="Close dialog"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label htmlFor="field-def-title" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.2rem' }}>
                  Defect Title *
                </label>
                <input
                  id="field-def-title"
                  type="text"
                  className="sdet-input"
                  style={{ width: '100%' }}
                  placeholder="e.g., Integer overflow in mixed-quantity line total"
                  value={formInput.title}
                  onChange={(e) => setFormInput({ ...formInput, title: e.target.value })}
                />
                {formErrors.title && <span style={{ color: '#DC2626', fontSize: '0.75rem' }}>{formErrors.title}</span>}
              </div>

              <div>
                <label htmlFor="field-def-desc" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.2rem' }}>
                  Description *
                </label>
                <textarea
                  id="field-def-desc"
                  className="sdet-input"
                  rows={2}
                  style={{ width: '100%' }}
                  placeholder="Comprehensive technical summary of the observed defect..."
                  value={formInput.description}
                  onChange={(e) => setFormInput({ ...formInput, description: e.target.value })}
                />
                {formErrors.description && <span style={{ color: '#DC2626', fontSize: '0.75rem' }}>{formErrors.description}</span>}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.75rem' }}>
                <div>
                  <label htmlFor="field-def-sev" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.2rem' }}>
                    Severity Level *
                  </label>
                  <select
                    id="field-def-sev"
                    className="sdet-input"
                    style={{ width: '100%' }}
                    value={formInput.severity}
                    onChange={(e) => setFormInput({ ...formInput, severity: e.target.value as DefectSeverity })}
                  >
                    <option value="Critical">Critical (System Blocker / Data Loss)</option>
                    <option value="High">High (Major Functional Disruption)</option>
                    <option value="Medium">Medium (Moderate Non-Blocking Defect)</option>
                    <option value="Low">Low (Cosmetic / Minor Invariant Drift)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="field-def-pri" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.2rem' }}>
                    Engineering Priority *
                  </label>
                  <select
                    id="field-def-pri"
                    className="sdet-input"
                    style={{ width: '100%' }}
                    value={formInput.priority}
                    onChange={(e) => setFormInput({ ...formInput, priority: e.target.value as DefectPriority })}
                  >
                    <option value="P0">P0 (Immediate Blocker)</option>
                    <option value="P1">P1 (Sprint Commitment)</option>
                    <option value="P2">P2 (Standard Backlog)</option>
                    <option value="P3">P3 (Opportunistic / Polish)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.75rem' }}>
                <div>
                  <label htmlFor="field-def-req" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.2rem' }}>
                    Related Requirement *
                  </label>
                  <select
                    id="field-def-req"
                    className="sdet-input"
                    style={{ width: '100%' }}
                    value={formInput.relatedRequirementId}
                    onChange={(e) => setFormInput({ ...formInput, relatedRequirementId: e.target.value })}
                  >
                    {REQUIREMENTS.map((r) => (
                      <option key={r.reqId} value={r.reqId}>
                        {r.reqId}: {r.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="field-def-risk" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.2rem' }}>
                    Associated Failure Risk *
                  </label>
                  <select
                    id="field-def-risk"
                    className="sdet-input"
                    style={{ width: '100%' }}
                    value={formInput.relatedRiskId}
                    onChange={(e) => setFormInput({ ...formInput, relatedRiskId: e.target.value })}
                  >
                    {CORE_RISKS.map((rk) => (
                      <option key={rk.riskId} value={rk.riskId}>
                        {rk.riskId}: {rk.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="field-def-steps" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.2rem' }}>
                  Reproduction Steps (one per line)
                </label>
                <textarea
                  id="field-def-steps"
                  className="sdet-input"
                  rows={2}
                  style={{ width: '100%' }}
                  placeholder="1. Navigate to Store Checkout&#10;2. Add 2 units of Widget A&#10;3. Click Place Order"
                  value={
                    Array.isArray(formInput.reproductionSteps)
                      ? formInput.reproductionSteps.join('\n')
                      : formInput.reproductionSteps
                  }
                  onChange={(e) => setFormInput({ ...formInput, reproductionSteps: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.75rem' }}>
                <div>
                  <label htmlFor="field-def-exp" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.2rem' }}>
                    Expected Result *
                  </label>
                  <input
                    id="field-def-exp"
                    type="text"
                    className="sdet-input"
                    style={{ width: '100%' }}
                    placeholder="e.g. Line item should sum accurately"
                    value={formInput.expectedResult}
                    onChange={(e) => setFormInput({ ...formInput, expectedResult: e.target.value })}
                  />
                  {formErrors.expectedResult && <span style={{ color: '#DC2626', fontSize: '0.75rem' }}>{formErrors.expectedResult}</span>}
                </div>

                <div>
                  <label htmlFor="field-def-act" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.2rem' }}>
                    Actual Observed Result *
                  </label>
                  <input
                    id="field-def-act"
                    type="text"
                    className="sdet-input"
                    style={{ width: '100%' }}
                    placeholder="e.g. Calculation drifted by 0.01 paise"
                    value={formInput.actualResult}
                    onChange={(e) => setFormInput({ ...formInput, actualResult: e.target.value })}
                  />
                  {formErrors.actualResult && <span style={{ color: '#DC2626', fontSize: '0.75rem' }}>{formErrors.actualResult}</span>}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.75rem' }}>
                <div>
                  <label htmlFor="field-def-env" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.2rem' }}>
                    Environment *
                  </label>
                  <input
                    id="field-def-env"
                    type="text"
                    className="sdet-input"
                    style={{ width: '100%' }}
                    value={formInput.environment}
                    onChange={(e) => setFormInput({ ...formInput, environment: e.target.value })}
                  />
                </div>

                <div>
                  <label htmlFor="field-def-vp" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.2rem' }}>
                    Viewport Configuration *
                  </label>
                  <select
                    id="field-def-vp"
                    className="sdet-input"
                    style={{ width: '100%' }}
                    value={formInput.viewport}
                    onChange={(e) => setFormInput({ ...formInput, viewport: e.target.value })}
                  >
                    <option value="Desktop 1440px">Desktop (1440 × 900)</option>
                    <option value="Tablet 768px">Tablet (768 × 1024)</option>
                    <option value="Mobile 375px">Mobile (375 × 667)</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="field-def-evidence" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.2rem' }}>
                  Evidence References (comma-separated file paths)
                </label>
                <input
                  id="field-def-evidence"
                  type="text"
                  className="sdet-input"
                  style={{ width: '100%' }}
                  placeholder="e.g. evidence/runs/defect-01.png, logs/trace.log"
                  value={
                    Array.isArray(formInput.evidenceReferences)
                      ? formInput.evidenceReferences.join(', ')
                      : formInput.evidenceReferences || ''
                  }
                  onChange={(e) => setFormInput({ ...formInput, evidenceReferences: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem', borderTop: '1px solid #E2E8F0', paddingTop: '0.75rem' }}>
                <button
                  type="button"
                  className="sdet-btn-secondary"
                  onClick={() => setIsCreateModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="sdet-btn-primary"
                  data-testid="submit-defect-btn"
                >
                  Confirm & Register Defect
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
