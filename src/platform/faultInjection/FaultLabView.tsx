import React, { useState } from 'react';
import { FAULT_SCENARIOS } from './faultScenarios';
import {
  runFaultScenario,
  runAllFaultScenarios,
  calculateFaultLabSummary,
} from './faultEngine';
import type { FaultExecutionResult, FaultId } from './faultTypes';

export const FaultLabView: React.FC = () => {
  const [results, setResults] = useState<Record<FaultId, FaultExecutionResult | null>>({
    'FAULT-01': null,
    'FAULT-02': null,
    'FAULT-03': null,
    'FAULT-04': null,
    'FAULT-05': null,
    'FAULT-06': null,
  });

  const [runningId, setRunningId] = useState<FaultId | 'ALL' | null>(null);
  const [selectedLogsId, setSelectedLogsId] = useState<FaultId | null>(null);

  const summary = calculateFaultLabSummary(results);

  async function handleRunSingle(id: FaultId) {
    setRunningId(id);
    try {
      const res = await runFaultScenario(id);
      setResults((prev) => ({ ...prev, [id]: res }));
    } finally {
      setRunningId(null);
    }
  }

  async function handleRunAll() {
    setRunningId('ALL');
    try {
      const allRes = await runAllFaultScenarios();
      setResults(allRes);
    } finally {
      setRunningId(null);
    }
  }

  function handleResetAll() {
    setResults({
      'FAULT-01': null,
      'FAULT-02': null,
      'FAULT-03': null,
      'FAULT-04': null,
      'FAULT-05': null,
      'FAULT-06': null,
    });
    setSelectedLogsId(null);
  }

  return (
    <div className="sdet-content">
      {/* View Header */}
      <div className="view-header">
        <div>
          <span className="badge-subhead">Resilience Testing</span>
          <h2 className="view-title">Controlled Fault Injection Lab</h2>
          <p className="view-subtitle">
            Simulate adversarial payloads and network anomalies in an isolated sandbox to verify application defenses without altering customer checkout logic.
          </p>
        </div>
        <div className="actions-cluster">
          <button
            type="button"
            className="btn-secondary"
            onClick={handleResetAll}
            disabled={runningId !== null}
          >
            Reset All
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={handleRunAll}
            disabled={runningId !== null}
          >
            {runningId === 'ALL' ? 'Running All Defenses...' : '▶ Run All Fault Scenarios'}
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-title">Total Scenarios</span>
            <span className="kpi-badge neutral">Active Sandbox</span>
          </div>
          <div className="kpi-value">{summary.totalScenarios}</div>
          <div className="kpi-subtext">Isolated test vectors configured</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-title">Defenses Verified</span>
            <span className="kpi-badge success">Safe</span>
          </div>
          <div className="kpi-value emerald">{summary.passedCount}</div>
          <div className="kpi-subtext">Adversarial attacks prevented</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-title">Breaches Detected</span>
            <span className="kpi-badge danger">Alert</span>
          </div>
          <div className="kpi-value danger">{summary.failedCount}</div>
          <div className="kpi-subtext">Unmitigated failure modes</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-title">Defense Success Rate</span>
            <span className="kpi-badge success">Live Score</span>
          </div>
          <div className="kpi-value">{summary.defenseSuccessRate}%</div>
          <div className="kpi-subtext">
            {summary.notRunCount > 0 ? `${summary.notRunCount} pending execution` : '100% of scenarios executed'}
          </div>
        </div>
      </div>

      {/* Fault Scenarios Grid */}
      <div className="panel-card mt-6">
        <div className="panel-header">
          <div>
            <h3 className="panel-title">Active Fault Injection Harness</h3>
            <p className="panel-subtitle">
              Inspect each fault scenario, its targeted domain boundary, and real-time defense telemetry.
            </p>
          </div>
        </div>

        <div className="fault-grid">
          {FAULT_SCENARIOS.map((sc) => {
            const res = results[sc.faultId];
            const isRunning = runningId === sc.faultId || runningId === 'ALL';
            const status = res ? res.status : 'NOT_RUN';

            return (
              <div key={sc.faultId} className={`fault-card status-${status.toLowerCase()}`}>
                <div className="fault-card-header">
                  <div className="fault-identity">
                    <span className="fault-id-tag">{sc.faultId}</span>
                    <span className="fault-category-tag">{sc.category}</span>
                  </div>
                  <span className={`status-pill ${status.toLowerCase()}`}>
                    {status === 'PASSED' && '✓ DEFENSE VERIFIED'}
                    {status === 'FAILED' && '✕ VULNERABLE'}
                    {status === 'NOT_RUN' && '○ NOT EXECUTED'}
                  </span>
                </div>

                <h4 className="fault-title">{sc.title}</h4>
                <p className="fault-desc">{sc.description}</p>

                <div className="fault-meta-box">
                  <div className="meta-row">
                    <span className="meta-label">Target Component:</span>
                    <span className="meta-value font-mono">{sc.targetComponent}</span>
                  </div>
                  <div className="meta-row">
                    <span className="meta-label">Related Requirement:</span>
                    <span className="badge-ref">{sc.relatedRequirementId}</span>
                    <span className="meta-label ml-2">Related Risk:</span>
                    <span className="badge-ref">{sc.relatedRiskId}</span>
                  </div>
                </div>

                <div className="behavior-comparison">
                  <div className="behavior-col expected">
                    <span className="behavior-heading">Expected Invariant</span>
                    <p className="behavior-text">{sc.expectedBehavior}</p>
                  </div>
                  <div className="behavior-col observed">
                    <span className="behavior-heading">Observed Telemetry</span>
                    <p className="behavior-text font-mono">
                      {res ? res.observedBehavior : 'Pending scenario trigger.'}
                    </p>
                  </div>
                </div>

                {res && (
                  <div className="defense-indicator">
                    <span className="defense-shield">🛡️</span>
                    <div className="defense-text">
                      <strong>Defense:</strong> {res.defenseMechanism} ({res.durationMs}ms)
                    </div>
                  </div>
                )}

                <div className="fault-card-footer">
                  <button
                    type="button"
                    className="btn-link"
                    disabled={!res}
                    onClick={() => setSelectedLogsId(selectedLogsId === sc.faultId ? null : sc.faultId)}
                  >
                    {selectedLogsId === sc.faultId ? 'Hide Evidence Logs ▴' : 'View Audit Logs ▾'}
                  </button>
                  <button
                    type="button"
                    className="btn-trigger"
                    disabled={isRunning}
                    onClick={() => handleRunSingle(sc.faultId)}
                  >
                    {isRunning ? 'Injecting...' : '▶ Run Test'}
                  </button>
                </div>

                {selectedLogsId === sc.faultId && res && (
                  <div className="logs-console">
                    <div className="logs-console-header">
                      <span>Execution Audit Trace ({res.executedAt})</span>
                      <span className="font-mono">{res.durationMs}ms</span>
                    </div>
                    <pre className="logs-pre">
                      {res.evidenceLog.join('\n')}
                    </pre>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
