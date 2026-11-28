import React, { useState, useMemo } from 'react';
import { evaluateReleaseReadiness } from './releaseEngine';
import type {
  CriterionResult,
  ReleaseCategory,
  ReleaseCriterion,
  ReleaseDecision,
} from './releaseTypes';

export function ReleaseGateView() {
  const [selectedCategory, setSelectedCategory] = useState<ReleaseCategory | 'ALL'>('ALL');
  const [selectedResult, setSelectedResult] = useState<CriterionResult | 'ALL'>('ALL');
  const [inspectedCriterion, setInspectedCriterion] = useState<ReleaseCriterion | null>(null);

  // Evaluate live release readiness
  const summary = useMemo(() => evaluateReleaseReadiness(), []);

  // Filtered criteria
  const filteredCriteria = useMemo(() => {
    return summary.criteria.filter((c) => {
      const matchCat = selectedCategory === 'ALL' || c.category === selectedCategory;
      const matchRes = selectedResult === 'ALL' || c.result === selectedResult;
      return matchCat && matchRes;
    });
  }, [summary.criteria, selectedCategory, selectedResult]);

  // Decision badge styling
  const getDecisionBadgeStyle = (decision: ReleaseDecision) => {
    switch (decision) {
      case 'READY':
        return {
          bg: '#D1FAE5',
          text: '#047857',
          border: '#A7F3D0',
          icon: '✓',
          badgeClass: 'decision-ready',
        };
      case 'READY WITH WARNINGS':
        return {
          bg: '#FEF3C7',
          text: '#B45309',
          border: '#FDE68A',
          icon: '⚠',
          badgeClass: 'decision-warning',
        };
      case 'BLOCKED':
        return {
          bg: '#FEE2E2',
          text: '#B91C1C',
          border: '#FECACA',
          icon: '✕',
          badgeClass: 'decision-blocked',
        };
      case 'NOT EVALUATED':
      default:
        return {
          bg: '#F3F4F6',
          text: '#4B5563',
          border: '#E5E7EB',
          icon: '?',
          badgeClass: 'decision-not-evaluated',
        };
    }
  };

  const getResultBadgeStyle = (result: CriterionResult) => {
    switch (result) {
      case 'PASS':
        return { bg: '#D1FAE5', text: '#047857', border: '#A7F3D0' };
      case 'FAIL':
        return { bg: '#FEE2E2', text: '#B91C1C', border: '#FECACA' };
      case 'WARNING':
        return { bg: '#FEF3C7', text: '#B45309', border: '#FDE68A' };
      case 'NOT RUN':
      case 'NOT VERIFIABLE':
      default:
        return { bg: '#F3F4F6', text: '#4B5563', border: '#E5E7EB' };
    }
  };

  const decisionStyle = getDecisionBadgeStyle(summary.decision);

  return (
    <div className="sdet-view-container release-gate-container" style={{ padding: '24px 32px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '6px' }}>
            <h1 style={{ fontSize: '24px', fontWeight: 700, color: '#0B251B', margin: 0 }}>
              Release Readiness Gate
            </h1>
            <span
              data-testid="release-decision-badge"
              className={decisionStyle.badgeClass}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 14px',
                borderRadius: '9999px',
                fontSize: '13px',
                fontWeight: 700,
                letterSpacing: '0.02em',
                backgroundColor: decisionStyle.bg,
                color: decisionStyle.text,
                border: `1px solid ${decisionStyle.border}`,
              }}
            >
              <span>{decisionStyle.icon}</span>
              <span>{summary.decision}</span>
            </span>
          </div>
          <p style={{ fontSize: '14px', color: '#4B5563', margin: 0 }}>
            Automated, evidence-driven evaluation across 9 release criteria categories. No arbitrary percentages.
          </p>
        </div>

        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '11px', color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Decision Generated
          </div>
          <div style={{ fontSize: '13px', fontWeight: 600, color: '#0B251B' }}>
            {new Date(summary.decisionTimestamp).toLocaleString()}
          </div>
        </div>
      </div>

      {/* Decision Banner */}
      <div
        data-testid="release-explanation-banner"
        style={{
          backgroundColor: decisionStyle.bg,
          border: `1px solid ${decisionStyle.border}`,
          borderRadius: '12px',
          padding: '18px 24px',
          marginBottom: '28px',
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
        }}
      >
        <div
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            backgroundColor: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '20px',
            fontWeight: 800,
            color: decisionStyle.text,
            flexShrink: 0,
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
          }}
        >
          {decisionStyle.icon}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: '15px', fontWeight: 700, color: decisionStyle.text, marginBottom: '2px' }}>
            Release Decision: {summary.decision}
          </div>
          <div style={{ fontSize: '13px', color: '#374151', lineHeight: 1.5 }}>
            {summary.explanation}
          </div>
        </div>
      </div>

      {/* Top Level Metric Summary Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '16px',
          marginBottom: '32px',
        }}
      >
        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E6ECE8',
            borderRadius: '12px',
            padding: '18px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
          }}
        >
          <div style={{ fontSize: '12px', fontWeight: 600, color: '#6B7280', marginBottom: '6px' }}>
            Blocking Failures
          </div>
          <div
            data-testid="metric-blocking-issues"
            style={{
              fontSize: '28px',
              fontWeight: 800,
              color: summary.blockingIssuesCount > 0 ? '#B91C1C' : '#047857',
            }}
          >
            {summary.blockingIssuesCount}
          </div>
          <div style={{ fontSize: '12px', color: '#9CA3AF', marginTop: '4px' }}>
            {summary.blockingIssuesCount > 0 ? 'Blocks deployment' : 'Zero blocking issues'}
          </div>
        </div>

        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E6ECE8',
            borderRadius: '12px',
            padding: '18px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
          }}
        >
          <div style={{ fontSize: '12px', fontWeight: 600, color: '#6B7280', marginBottom: '6px' }}>
            Active Warnings
          </div>
          <div
            data-testid="metric-warnings"
            style={{
              fontSize: '28px',
              fontWeight: 800,
              color: summary.warningCount > 0 ? '#B45309' : '#047857',
            }}
          >
            {summary.warningCount}
          </div>
          <div style={{ fontSize: '12px', color: '#9CA3AF', marginTop: '4px' }}>
            Non-blocking disclosures
          </div>
        </div>

        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E6ECE8',
            borderRadius: '12px',
            padding: '18px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
          }}
        >
          <div style={{ fontSize: '12px', fontWeight: 600, color: '#6B7280', marginBottom: '6px' }}>
            Criteria Passed
          </div>
          <div
            data-testid="metric-passed-criteria"
            style={{ fontSize: '28px', fontWeight: 800, color: '#047857' }}
          >
            {summary.passedCriteriaCount} <span style={{ fontSize: '16px', fontWeight: 500, color: '#6B7280' }}>/ {summary.totalCriteriaCount}</span>
          </div>
          <div style={{ fontSize: '12px', color: '#9CA3AF', marginTop: '4px' }}>
            Passing verification checks
          </div>
        </div>

        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E6ECE8',
            borderRadius: '12px',
            padding: '18px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
          }}
        >
          <div style={{ fontSize: '12px', fontWeight: 600, color: '#6B7280', marginBottom: '6px' }}>
            Not Evaluated
          </div>
          <div
            data-testid="metric-not-evaluated"
            style={{
              fontSize: '28px',
              fontWeight: 800,
              color: summary.notEvaluatedCriteriaCount > 0 ? '#6B7280' : '#047857',
            }}
          >
            {summary.notEvaluatedCriteriaCount}
          </div>
          <div style={{ fontSize: '12px', color: '#9CA3AF', marginTop: '4px' }}>
            Unverified or skipped
          </div>
        </div>

        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E6ECE8',
            borderRadius: '12px',
            padding: '18px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
          }}
        >
          <div style={{ fontSize: '12px', fontWeight: 600, color: '#6B7280', marginBottom: '6px' }}>
            Defect Release Impact
          </div>
          <div
            data-testid="metric-defect-impact"
            style={{
              fontSize: '18px',
              fontWeight: 700,
              color: summary.defectReleaseImpact.blocksRelease ? '#B91C1C' : '#047857',
              marginTop: '4px',
            }}
          >
            {summary.defectReleaseImpact.blocksRelease ? 'BLOCKS RELEASE' : 'NO BLOCKING DEFECTS'}
          </div>
          <div style={{ fontSize: '12px', color: '#6B7280', marginTop: '6px', lineHeight: 1.3 }}>
            Crit: {summary.defectReleaseImpact.openCriticalCount} | High: {summary.defectReleaseImpact.openHighCount} | Retest: {summary.defectReleaseImpact.failedRetestCount}
          </div>
        </div>
      </div>

      {/* Category-Wise Assessment Overview */}
      <div style={{ marginBottom: '32px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#0B251B', marginBottom: '16px' }}>
          Category-Wise Release Readiness Assessment
        </h2>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '16px',
          }}
        >
          {summary.categories.map((cat) => {
            const isCatFail = cat.status === 'FAIL';
            const isCatWarn = cat.status === 'WARNING';
            const isCatNotEval = cat.status === 'NOT_EVALUATED';

            const statusBg = isCatFail ? '#FEE2E2' : isCatWarn ? '#FEF3C7' : isCatNotEval ? '#F3F4F6' : '#D1FAE5';
            const statusColor = isCatFail ? '#B91C1C' : isCatWarn ? '#B45309' : isCatNotEval ? '#4B5563' : '#047857';

            return (
              <div
                key={cat.category}
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E6ECE8',
                  borderRadius: '10px',
                  padding: '16px 20px',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.02)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <span style={{ fontSize: '14px', fontWeight: 700, color: '#0B251B' }}>
                    {cat.categoryLabel}
                  </span>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      padding: '3px 8px',
                      borderRadius: '6px',
                      backgroundColor: statusBg,
                      color: statusColor,
                    }}
                  >
                    {cat.status}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '14px', fontSize: '12px', color: '#4B5563' }}>
                  <span>Passed: <strong>{cat.passedCount}</strong></span>
                  {cat.failedCount > 0 && <span style={{ color: '#B91C1C' }}>Failed: <strong>{cat.failedCount}</strong></span>}
                  {cat.warningCount > 0 && <span style={{ color: '#B45309' }}>Warnings: <strong>{cat.warningCount}</strong></span>}
                  {cat.notRunCount + cat.notVerifiableCount > 0 && (
                    <span>Not Evaluated: <strong>{cat.notRunCount + cat.notVerifiableCount}</strong></span>
                  )}
                  <span style={{ marginLeft: 'auto', color: '#9CA3AF' }}>Total: {cat.totalCriteria}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Evidence Inspector Section */}
      <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E6ECE8', borderRadius: '12px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#0B251B', margin: 0 }}>
              Release Evidence Inspector
            </h2>
            <p style={{ fontSize: '13px', color: '#6B7280', margin: '4px 0 0 0' }}>
              Inspect underlying evidence, verified execution timestamps, and blocking criteria justifications.
            </p>
          </div>

          {/* Filters */}
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <select
              data-testid="filter-category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as any)}
              style={{
                fontSize: '13px',
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid #D1D5DB',
                backgroundColor: '#FFFFFF',
                color: '#374151',
                outline: 'none',
              }}
            >
              <option value="ALL">All Categories</option>
              <option value="BUILD_INTEGRITY">Build Integrity</option>
              <option value="AUTOMATED_TESTING">Automated Testing</option>
              <option value="CHECKOUT_REQUIREMENTS">Checkout Requirements</option>
              <option value="RISK_TRACEABILITY">Risk & Traceability</option>
              <option value="FAULT_MUTATION">Fault & Mutation</option>
              <option value="ACCESSIBILITY">Accessibility</option>
              <option value="VISUAL_RESPONSIVE">Visual & Responsive</option>
              <option value="DEFECT_MANAGEMENT">Defect Management</option>
              <option value="SOURCE_INTEGRITY">Source Integrity</option>
            </select>

            <select
              data-testid="filter-result"
              value={selectedResult}
              onChange={(e) => setSelectedResult(e.target.value as any)}
              style={{
                fontSize: '13px',
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid #D1D5DB',
                backgroundColor: '#FFFFFF',
                color: '#374151',
                outline: 'none',
              }}
            >
              <option value="ALL">All Results</option>
              <option value="PASS">PASS</option>
              <option value="FAIL">FAIL</option>
              <option value="WARNING">WARNING</option>
              <option value="NOT RUN">NOT RUN</option>
              <option value="NOT VERIFIABLE">NOT VERIFIABLE</option>
            </select>
          </div>
        </div>

        {/* Evidence Table */}
        <div style={{ overflowX: 'auto' }}>
          <table data-testid="release-evidence-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
            <thead>
              <tr style={{ backgroundColor: '#F8FAF9', borderBottom: '2px solid #E6ECE8', color: '#166534' }}>
                <th style={{ padding: '12px 14px', fontWeight: 600 }}>Criterion ID</th>
                <th style={{ padding: '12px 14px', fontWeight: 600 }}>Criterion Name & Description</th>
                <th style={{ padding: '12px 14px', fontWeight: 600 }}>Type</th>
                <th style={{ padding: '12px 14px', fontWeight: 600 }}>Result</th>
                <th style={{ padding: '12px 14px', fontWeight: 600 }}>Evidence Source</th>
                <th style={{ padding: '12px 14px', fontWeight: 600, textAlign: 'center' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredCriteria.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: '#6B7280' }}>
                    No release criteria match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredCriteria.map((c) => {
                  const badge = getResultBadgeStyle(c.result);
                  const isBlocking = c.classification === 'BLOCKING';

                  return (
                    <tr
                      key={c.id}
                      data-testid={`criterion-row-${c.id}`}
                      style={{ borderBottom: '1px solid #E6ECE8', transition: 'background-color 0.15s ease' }}
                    >
                      <td style={{ padding: '12px 14px', fontFamily: 'monospace', fontWeight: 600, color: '#0B251B' }}>
                        {c.id}
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ fontWeight: 600, color: '#0B251B', marginBottom: '2px' }}>{c.name}</div>
                        <div style={{ fontSize: '12px', color: '#6B7280' }}>{c.description}</div>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: '4px',
                            backgroundColor: isBlocking ? '#FEE2E2' : '#F3F4F6',
                            color: isBlocking ? '#B91C1C' : '#4B5563',
                          }}
                        >
                          {c.classification}
                        </span>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <span
                          data-testid={`badge-result-${c.id}`}
                          style={{
                            display: 'inline-block',
                            fontSize: '11px',
                            fontWeight: 700,
                            padding: '3px 8px',
                            borderRadius: '4px',
                            backgroundColor: badge.bg,
                            color: badge.text,
                            border: `1px solid ${badge.border}`,
                          }}
                        >
                          {c.result}
                        </span>
                      </td>
                      <td style={{ padding: '12px 14px', fontSize: '12px', color: '#4B5563', fontFamily: 'monospace' }}>
                        {c.evidenceSource}
                      </td>
                      <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                        <button
                          type="button"
                          data-testid={`btn-inspect-${c.id}`}
                          onClick={() => setInspectedCriterion(c)}
                          style={{
                            fontSize: '12px',
                            fontWeight: 600,
                            color: '#047857',
                            backgroundColor: '#D1FAE5',
                            border: '1px solid #A7F3D0',
                            borderRadius: '6px',
                            padding: '4px 10px',
                            cursor: 'pointer',
                          }}
                        >
                          Inspect Evidence
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Evidence Inspector */}
      {inspectedCriterion && (
        <div
          data-testid="evidence-modal"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(11, 37, 27, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px',
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '14px',
              maxWidth: '650px',
              width: '100%',
              padding: '28px',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '18px' }}>
              <div>
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase' }}>
                  {inspectedCriterion.id} • {inspectedCriterion.classification}
                </span>
                <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#0B251B', margin: '4px 0 0 0' }}>
                  {inspectedCriterion.name}
                </h3>
              </div>
              <button
                type="button"
                data-testid="btn-close-modal"
                onClick={() => setInspectedCriterion(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '20px',
                  color: '#6B7280',
                  cursor: 'pointer',
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <div style={{ fontSize: '12px', fontWeight: 600, color: '#6B7280', marginBottom: '4px' }}>Result Justification</div>
              <div
                style={{
                  fontSize: '13px',
                  lineHeight: 1.5,
                  padding: '12px 14px',
                  borderRadius: '8px',
                  backgroundColor: inspectedCriterion.result === 'PASS' ? '#F0FDF4' : inspectedCriterion.result === 'FAIL' ? '#FEF2F2' : '#FFFBEB',
                  color: inspectedCriterion.result === 'PASS' ? '#166534' : inspectedCriterion.result === 'FAIL' ? '#991B1B' : '#92400E',
                  border: `1px solid ${inspectedCriterion.result === 'PASS' ? '#BBF7D0' : inspectedCriterion.result === 'FAIL' ? '#FECACA' : '#FDE68A'}`,
                }}
              >
                {inspectedCriterion.reason}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
              <div>
                <div style={{ fontSize: '12px', fontWeight: 600, color: '#6B7280' }}>Evidence Source</div>
                <div style={{ fontSize: '13px', color: '#1F2937', fontFamily: 'monospace', wordBreak: 'break-all', marginTop: '2px' }}>
                  {inspectedCriterion.evidenceSource}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '12px', fontWeight: 600, color: '#6B7280' }}>Last Verified Timestamp</div>
                <div style={{ fontSize: '13px', color: '#1F2937', marginTop: '2px' }}>
                  {inspectedCriterion.lastVerifiedAt ? new Date(inspectedCriterion.lastVerifiedAt).toLocaleString() : 'N/A'}
                </div>
              </div>
            </div>

            <div style={{ textAlign: 'right' }}>
              <button
                type="button"
                onClick={() => setInspectedCriterion(null)}
                style={{
                  backgroundColor: '#047857',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '8px 18px',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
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
