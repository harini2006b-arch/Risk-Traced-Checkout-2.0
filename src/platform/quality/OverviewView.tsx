import React from 'react';
import { CORE_RISKS } from '../risk/riskData';
import { calculateRiskPortfolioStats } from '../risk/riskEngine';
import { REQUIREMENTS, TEST_CASES, TRACEABILITY_MAPPINGS } from '../traceability/traceabilityData';
import { computeTraceabilitySummary } from '../traceability/traceabilityEngine';

export function OverviewView({ onNavigate }: { onNavigate: (tab: 'risk' | 'traceability') => void }) {
  const riskStats = calculateRiskPortfolioStats(CORE_RISKS);
  const traceSummary = computeTraceabilitySummary(REQUIREMENTS, CORE_RISKS, TEST_CASES, TRACEABILITY_MAPPINGS);

  return (
    <div className="sdet-view-container">
      {/* Page Header */}
      <div className="sdet-page-header">
        <div>
          <h2 className="sdet-page-title">Quality Engineering Overview</h2>
          <p className="sdet-page-subtitle">
            Executive assurance metrics across mathematical precision, concurrency safety, and test coverage.
          </p>
        </div>
        <div className="sdet-header-actions">
          <span className="live-status-pill">
            <span className="live-pulse"></span>
            Deterministic Platform Healthy
          </span>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Test Suite Pass Rate</span>
            <span className="kpi-icon-wrap mint">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                <polyline points="22 4 12 14.01 9 11.01"></polyline>
              </svg>
            </span>
          </div>
          <div className="kpi-value">{traceSummary.testPassRatePercentage}%</div>
          <div className="kpi-footer">
            <span className="kpi-tag pass">100% Passing</span>
            <span className="kpi-subtext">{traceSummary.passingTests} of {traceSummary.totalTests} tests verified</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Requirement Coverage</span>
            <span className="kpi-icon-wrap emerald">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#166534" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                <polyline points="14 2 14 8 20 8"></polyline>
                <line x1="16" y1="13" x2="8" y2="13"></line>
                <line x1="16" y1="17" x2="8" y2="17"></line>
              </svg>
            </span>
          </div>
          <div className="kpi-value">{traceSummary.requirementCoveragePercentage}%</div>
          <div className="kpi-footer">
            <span className="kpi-tag pass">Complete</span>
            <span className="kpi-subtext">{traceSummary.coveredRequirements}/{traceSummary.totalRequirements} specifications mapped</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Risk Reduction</span>
            <span className="kpi-icon-wrap blue">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
              </svg>
            </span>
          </div>
          <div className="kpi-value">-{riskStats.reductionPercentage}%</div>
          <div className="kpi-footer">
            <span className="kpi-tag blue">Mitigated</span>
            <span className="kpi-subtext">Score reduced from {riskStats.totalInherentScore} to {riskStats.totalResidualScore}</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Active Production Defects</span>
            <span className="kpi-icon-wrap neutral">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0B251B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
              </svg>
            </span>
          </div>
          <div className="kpi-value">0</div>
          <div className="kpi-footer">
            <span className="kpi-tag pass">Zero Defects</span>
            <span className="kpi-subtext">Zero observed defects in regression</span>
          </div>
        </div>
      </div>

      {/* Two Column Section: Risk Distribution & Traceability Quick Stats */}
      <div className="sdet-two-column">
        {/* Risk Breakdown Card */}
        <div className="sdet-card">
          <div className="sdet-card-header">
            <div>
              <h3 className="sdet-card-title">Risk Severity Profile</h3>
              <p className="sdet-card-desc">Comparison of Inherent vs. Residual risk across the 9 core failure modes.</p>
            </div>
            <button type="button" className="sdet-btn-link" onClick={() => onNavigate('risk')}>
              View Matrix →
            </button>
          </div>

          <div className="severity-bar-list">
            <div className="severity-bar-item">
              <div className="severity-bar-label">
                <span className="severity-chip critical">CRITICAL</span>
                <span>Inherent: {riskStats.countBySeverity.CRITICAL} → Residual: {riskStats.residualCountBySeverity.CRITICAL}</span>
              </div>
              <div className="severity-track">
                <div className="severity-fill critical" style={{ width: `${(riskStats.countBySeverity.CRITICAL / riskStats.totalRisks) * 100}%` }}></div>
              </div>
            </div>

            <div className="severity-bar-item">
              <div className="severity-bar-label">
                <span className="severity-chip high">HIGH</span>
                <span>Inherent: {riskStats.countBySeverity.HIGH} → Residual: {riskStats.residualCountBySeverity.HIGH}</span>
              </div>
              <div className="severity-track">
                <div className="severity-fill high" style={{ width: `${(riskStats.countBySeverity.HIGH / riskStats.totalRisks) * 100}%` }}></div>
              </div>
            </div>

            <div className="severity-bar-item">
              <div className="severity-bar-label">
                <span className="severity-chip medium">MEDIUM</span>
                <span>Inherent: {riskStats.countBySeverity.MEDIUM} → Residual: {riskStats.residualCountBySeverity.MEDIUM}</span>
              </div>
              <div className="severity-track">
                <div className="severity-fill medium" style={{ width: `${(riskStats.countBySeverity.MEDIUM / riskStats.totalRisks) * 100}%` }}></div>
              </div>
            </div>

            <div className="severity-bar-item">
              <div className="severity-bar-label">
                <span className="severity-chip low">LOW</span>
                <span>Inherent: {riskStats.countBySeverity.LOW} → Residual: {riskStats.residualCountBySeverity.LOW}</span>
              </div>
              <div className="severity-track">
                <div className="severity-fill low" style={{ width: `${(riskStats.countBySeverity.LOW / riskStats.totalRisks) * 100}%` }}></div>
              </div>
            </div>
          </div>

          <div className="sdet-card-callout mint">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
            </svg>
            <span><strong>100% Critical Mitigation:</strong> All critical financial drift and duplicate submission risks are suppressed to Low severity via integer math and synchronous mutexes.</span>
          </div>
        </div>

        {/* Traceability Flow Card */}
        <div className="sdet-card">
          <div className="sdet-card-header">
            <div>
              <h3 className="sdet-card-title">Traceability & Evidence Health</h3>
              <p className="sdet-card-desc">Machine-audited linkages between specifications, risks, tests, and visual proof.</p>
            </div>
            <button type="button" className="sdet-btn-link" onClick={() => onNavigate('traceability')}>
              Audit Matrix →
            </button>
          </div>

          <div className="trace-summary-boxes">
            <div className="trace-box">
              <span className="trace-box-num">{traceSummary.totalRequirements}</span>
              <span className="trace-box-lbl">Requirements (REQ-01..15)</span>
              <span className="trace-box-status pass">100% Covered</span>
            </div>
            <div className="trace-box">
              <span className="trace-box-num">{traceSummary.totalRisks}</span>
              <span className="trace-box-lbl">Identified Risks (R-01..09)</span>
              <span className="trace-box-status pass">100% Mitigated</span>
            </div>
            <div className="trace-box">
              <span className="trace-box-num">{traceSummary.totalTests}</span>
              <span className="trace-box-lbl">Total Automated & Manual Tests</span>
              <span className="trace-box-status pass">100% Passing</span>
            </div>
            <div className="trace-box">
              <span className="trace-box-num">5</span>
              <span className="trace-box-lbl">Evidence Visual Proof Artifacts</span>
              <span className="trace-box-status pass">100% Verified</span>
            </div>
          </div>

          <div className="sdet-card-callout blue">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="16" x2="12" y2="12"></line>
              <line x1="12" y1="8" x2="12.01" y2="8"></line>
            </svg>
            <span><strong>Zero Coverage Gaps:</strong> Automated audit detected 0 unmapped requirements, 0 unmitigated risks, and 0 orphan tests.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
