import React, { useState } from 'react';
import { CORE_RISKS } from '../risk/riskData';
import { filterRisks, prioritizeRisks, classifySeverity } from '../risk/riskEngine';
import { Risk, RiskSeverity } from '../risk/riskTypes';

export function RiskMatrixView() {
  const [matrixMode, setMatrixMode] = useState<'inherent' | 'residual'>('inherent');
  const [severityFilter, setSeverityFilter] = useState<RiskSeverity | 'ALL'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<Risk['category'] | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRisk, setSelectedRisk] = useState<Risk | null>(null);

  const filteredRisks = prioritizeRisks(
    filterRisks(CORE_RISKS, {
      severity: severityFilter,
      category: categoryFilter,
      search: searchQuery,
    }),
    'inherent',
    'desc'
  );

  // 5x5 Matrix Grid (Likelihood: 5 down to 1; Impact: 1 to 5)
  const likelihoods = [5, 4, 3, 2, 1] as const;
  const impacts = [1, 2, 3, 4, 5] as const;

  const getCellRisks = (l: number, i: number) => {
    return CORE_RISKS.filter((r) => {
      const targetL = matrixMode === 'inherent' ? r.likelihood : r.residualLikelihood;
      const targetI = matrixMode === 'inherent' ? r.impact : r.residualImpact;
      return targetL === l && targetI === i;
    });
  };

  const getCellSeverityClass = (l: number, i: number): { className: string; label: string } => {
    const score = l * i;
    const sev = classifySeverity(score);
    return {
      className: sev.toLowerCase(),
      label: sev,
    };
  };

  return (
    <div className="sdet-view-container">
      {/* Header */}
      <div className="sdet-page-header">
        <div>
          <h2 className="sdet-page-title">Risk Intelligence Engine</h2>
          <p className="sdet-page-subtitle">
            5×5 Probability-Impact matrix with inherent vs. residual scoring and mitigation tracing.
          </p>
        </div>
        <div className="matrix-mode-toggle">
          <button
            type="button"
            className={`toggle-btn ${matrixMode === 'inherent' ? 'active' : ''}`}
            onClick={() => setMatrixMode('inherent')}
          >
            Inherent Risk Matrix
          </button>
          <button
            type="button"
            className={`toggle-btn ${matrixMode === 'residual' ? 'active' : ''}`}
            onClick={() => setMatrixMode('residual')}
          >
            Residual Risk (Post-Mitigation)
          </button>
        </div>
      </div>

      {/* 5x5 Heatmap Matrix Card */}
      <div className="sdet-card matrix-card">
        <div className="sdet-card-header">
          <div>
            <h3 className="sdet-card-title">
              {matrixMode === 'inherent' ? 'Inherent Risk Heatmap' : 'Residual Risk Heatmap (Verified After Mitigations)'}
            </h3>
            <p className="sdet-card-desc">
              Scores are calculated deterministically as <code>Likelihood (1–5) × Impact (1–5)</code>.
            </p>
          </div>
          <div className="matrix-legend">
            <span className="legend-chip critical">
              <span className="dot"></span>
              <strong>CRITICAL</strong> (15–25)
            </span>
            <span className="legend-chip high">
              <span className="dot"></span>
              <strong>HIGH</strong> (10–14)
            </span>
            <span className="legend-chip medium">
              <span className="dot"></span>
              <strong>MEDIUM</strong> (5–9)
            </span>
            <span className="legend-chip low">
              <span className="dot"></span>
              <strong>LOW</strong> (1–4)
            </span>
          </div>
        </div>

        <div className="matrix-wrapper">
          <div className="matrix-y-axis-label">
            <span>LIKELIHOOD (PROBABILITY)</span>
          </div>
          <div className="matrix-grid-container">
            <div className="matrix-grid">
              {likelihoods.map((l) => (
                <div key={`row-${l}`} className="matrix-row">
                  <div className="matrix-row-header">L{l}</div>
                  {impacts.map((i) => {
                    const cellRisks = getCellRisks(l, i);
                    const { className, label } = getCellSeverityClass(l, i);
                    return (
                      <div
                        key={`cell-${l}-${i}`}
                        className={`matrix-cell ${className} ${cellRisks.length > 0 ? 'has-risks' : ''}`}
                        title={`Likelihood: ${l}, Impact: ${i} (Score: ${l * i}) - ${label}`}
                      >
                        <div className="matrix-cell-score">{l * i}</div>
                        <div className="matrix-cell-label">{label}</div>
                        {cellRisks.length > 0 && (
                          <div className="matrix-cell-pills">
                            {cellRisks.map((r) => (
                              <button
                                key={r.riskId}
                                type="button"
                                className="matrix-risk-pill"
                                onClick={() => setSelectedRisk(r)}
                              >
                                {r.riskId}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="matrix-x-axis">
              <div className="matrix-axis-spacer"></div>
              {impacts.map((i) => (
                <div key={`impact-${i}`} className="matrix-col-header">
                  I{i}
                </div>
              ))}
            </div>
            <div className="matrix-x-axis-label">IMPACT (SEVERITY)</div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="table-controls-card">
        <div className="search-wrap">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input
            type="text"
            className="search-input"
            placeholder="Search risks by ID, title, description, or mitigation…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="filter-chips">
          {(['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as const).map((sev) => (
            <button
              key={sev}
              type="button"
              className={`filter-btn ${severityFilter === sev ? 'active' : ''} ${sev.toLowerCase()}`}
              onClick={() => setSeverityFilter(sev)}
            >
              {sev === 'ALL' ? 'All Severities' : sev}
            </button>
          ))}
        </div>

        <div className="category-select-wrap">
          <select
            className="category-select"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as any)}
          >
            <option value="ALL">All Categories</option>
            <option value="FINANCIAL">Financial Calculation</option>
            <option value="CONCURRENCY">Concurrency & Double-Click</option>
            <option value="VALIDATION">Validation & Empty Cart</option>
            <option value="DATA_INTEGRITY">Data Integrity</option>
            <option value="USER_EXPERIENCE">User Experience</option>
            <option value="COMPATIBILITY">Compatibility / Viewport</option>
          </select>
        </div>
      </div>

      {/* Detailed Risk Register Table */}
      <div className="sdet-card table-card">
        <div className="table-header-row">
          <h3 className="sdet-card-title">Risk Register ({filteredRisks.length} Items)</h3>
          <span className="table-counter">Showing {filteredRisks.length} of {CORE_RISKS.length} defined risks</span>
        </div>

        <div className="table-responsive">
          <table className="sdet-table">
            <thead>
              <tr>
                <th>Risk ID</th>
                <th>Title & Category</th>
                <th>Inherent Risk</th>
                <th>Mitigation Architecture</th>
                <th>Residual Risk</th>
                <th>Verified Tests</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredRisks.map((r) => (
                <tr key={r.riskId}>
                  <td>
                    <span className="risk-id-badge">{r.riskId}</span>
                  </td>
                  <td>
                    <div className="risk-title-cell">
                      <strong className="risk-title">{r.title}</strong>
                      <span className="risk-category-tag">{r.category}</span>
                    </div>
                  </td>
                  <td>
                    <div className="score-cell">
                      <span className={`severity-chip ${r.inherentSeverity.toLowerCase()}`}>
                        {r.inherentSeverity} ({r.inherentScore})
                      </span>
                      <span className="score-formula">L{r.likelihood} × I{r.impact}</span>
                    </div>
                  </td>
                  <td>
                    <div className="mitigation-summary-cell" title={r.mitigation}>
                      {r.mitigation}
                    </div>
                  </td>
                  <td>
                    <div className="score-cell">
                      <span className={`severity-chip ${r.residualSeverity.toLowerCase()}`}>
                        {r.residualSeverity} ({r.residualScore})
                      </span>
                      <span className="score-formula">L{r.residualLikelihood} × I{r.residualImpact}</span>
                    </div>
                  </td>
                  <td>
                    <div className="test-tags-wrap">
                      {r.relatedTestCaseIds.map((tid) => (
                        <span key={tid} className="test-id-pill">
                          {tid}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn-inspect"
                      onClick={() => setSelectedRisk(r)}
                    >
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Risk Detail Modal Drawer */}
      {selectedRisk && (
        <div className="sdet-modal-overlay" onClick={() => setSelectedRisk(null)}>
          <div className="sdet-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title-wrap">
                <span className="risk-id-badge large">{selectedRisk.riskId}</span>
                <h3 className="modal-title">{selectedRisk.title}</h3>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setSelectedRisk(null)}
                aria-label="Close details"
              >
                ✕
              </button>
            </div>

            <div className="modal-body">
              <div className="modal-section">
                <h4 className="modal-section-title">Failure Mode Description</h4>
                <p className="modal-text">{selectedRisk.description}</p>
              </div>

              <div className="modal-scores-row">
                <div className="score-card">
                  <span className="score-card-lbl">Inherent Vulnerability</span>
                  <div className="score-card-val">
                    <span className={`severity-chip ${selectedRisk.inherentSeverity.toLowerCase()}`}>
                      {selectedRisk.inherentSeverity} ({selectedRisk.inherentScore})
                    </span>
                  </div>
                  <span className="score-card-calc">Likelihood: {selectedRisk.likelihood}/5 • Impact: {selectedRisk.impact}/5</span>
                </div>

                <div className="score-arrow">→</div>

                <div className="score-card">
                  <span className="score-card-lbl">Residual Risk After Mitigation</span>
                  <div className="score-card-val">
                    <span className={`severity-chip ${selectedRisk.residualSeverity.toLowerCase()}`}>
                      {selectedRisk.residualSeverity} ({selectedRisk.residualScore})
                    </span>
                  </div>
                  <span className="score-card-calc">Residual Likelihood: {selectedRisk.residualLikelihood}/5 • Residual Impact: {selectedRisk.residualImpact}/5</span>
                </div>
              </div>

              <div className="modal-section">
                <h4 className="modal-section-title">Mitigation Implementation</h4>
                <div className="modal-callout mint">
                  <p className="modal-text">{selectedRisk.mitigation}</p>
                </div>
              </div>

              <div className="modal-section">
                <h4 className="modal-section-title">Linked Specifications & Automated Tests</h4>
                <div className="links-row">
                  <div>
                    <span className="sub-lbl">Requirements:</span>
                    <div className="tags-flex">
                      {selectedRisk.relatedRequirementIds.map((req) => (
                        <span key={req} className="req-pill">{req}</span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="sub-lbl">Automated Test Suites:</span>
                    <div className="tags-flex">
                      {selectedRisk.relatedTestCaseIds.map((test) => (
                        <span key={test} className="test-id-pill">{test}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn-primary-small"
                onClick={() => setSelectedRisk(null)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
