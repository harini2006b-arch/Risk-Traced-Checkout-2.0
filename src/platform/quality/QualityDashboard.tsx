import React, { useState } from 'react';
import { OverviewView } from './OverviewView';
import { RiskMatrixView } from './RiskMatrixView';
import { TraceabilityView } from '../traceability/TraceabilityView';
import { FaultLabView } from '../faultInjection/FaultLabView';
import { MutationBenchView } from '../mutation/MutationBenchView';
import { AccessibilityView } from '../accessibility/AccessibilityView';
import { VisualRegressionView } from '../visualRegression/VisualRegressionView';
import { DefectManagementView } from '../defects/DefectManagementView';
import { AnalyticsView } from '../analytics/AnalyticsView';
import { ReleaseGateView } from '../releaseGate/ReleaseGateView';
import { ReportGeneratorView } from '../reporting/ReportGeneratorView';

export type QualityDashboardTab =
  | 'overview'
  | 'risk'
  | 'traceability'
  | 'faults'
  | 'mutations'
  | 'accessibility'
  | 'visual'
  | 'defects'
  | 'analytics'
  | 'release-gate'
  | 'reporting';

export function QualityDashboard({ onSwitchToStore }: { onSwitchToStore: () => void }) {
  const [activeTab, setActiveTab] = useState<QualityDashboardTab>('overview');

  return (
    <div className="sdet-platform-layout">
      {/* Sidebar Navigation */}
      <aside className="sdet-sidebar" aria-label="SDET Platform Navigation">
        <div className="sdet-sidebar-header">
          <div className="sdet-brand-wrap">
            <div className="sdet-brand-icon">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                <path d="M9 12l2 2 4-4"></path>
              </svg>
            </div>
            <div className="sdet-brand-text">
              <span className="sdet-brand-name">RiskTraced</span>
              <span className="sdet-brand-tag">SDET Platform 2.0</span>
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="sdet-sidebar-nav">
          <button
            type="button"
            className={`sdet-nav-item ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="3" width="7" height="7"></rect>
              <rect x="14" y="3" width="7" height="7"></rect>
              <rect x="14" y="14" width="7" height="7"></rect>
              <rect x="3" y="14" width="7" height="7"></rect>
            </svg>
            <span>Executive Overview</span>
          </button>

          <button
            type="button"
            className={`sdet-nav-item ${activeTab === 'risk' ? 'active' : ''}`}
            onClick={() => setActiveTab('risk')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10"></circle>
              <polygon points="12 8 8 12 12 16 16 12 12 8"></polygon>
            </svg>
            <span>Risk Intelligence (5×5)</span>
          </button>

          <button
            type="button"
            className={`sdet-nav-item ${activeTab === 'traceability' ? 'active' : ''}`}
            onClick={() => setActiveTab('traceability')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
            </svg>
            <span>Traceability Engine</span>
          </button>

          <button
            type="button"
            className={`sdet-nav-item ${activeTab === 'faults' ? 'active' : ''}`}
            onClick={() => setActiveTab('faults')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
            </svg>
            <span>Fault Injection Lab</span>
          </button>

          <button
            type="button"
            className={`sdet-nav-item ${activeTab === 'mutations' ? 'active' : ''}`}
            onClick={() => setActiveTab('mutations')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
              <polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline>
              <line x1="12" y1="22.08" x2="12" y2="12"></line>
            </svg>
            <span>Mutation Testing</span>
          </button>

          <button
            type="button"
            className={`sdet-nav-item ${activeTab === 'accessibility' ? 'active' : ''}`}
            onClick={() => setActiveTab('accessibility')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10"></circle>
              <path d="M12 8v8"></path>
              <path d="M8 12h8"></path>
            </svg>
            <span>Accessibility & WCAG</span>
          </button>

          <button
            type="button"
            className={`sdet-nav-item ${activeTab === 'visual' ? 'active' : ''}`}
            onClick={() => setActiveTab('visual')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
              <line x1="8" y1="21" x2="16" y2="21"></line>
              <line x1="12" y1="17" x2="12" y2="21"></line>
            </svg>
            <span>Visual Regression</span>
          </button>

          <button
            type="button"
            className={`sdet-nav-item ${activeTab === 'defects' ? 'active' : ''}`}
            onClick={() => setActiveTab('defects')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
            <span>Defect Management</span>
          </button>

          <button
            type="button"
            className={`sdet-nav-item ${activeTab === 'analytics' ? 'active' : ''}`}
            onClick={() => setActiveTab('analytics')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="18" y1="20" x2="18" y2="10"></line>
              <line x1="12" y1="20" x2="12" y2="4"></line>
              <line x1="6" y1="20" x2="6" y2="14"></line>
            </svg>
            <span>Quality Analytics</span>
          </button>

          <button
            type="button"
            data-testid="nav-release-gate"
            className={`sdet-nav-item ${activeTab === 'release-gate' ? 'active' : ''}`}
            onClick={() => setActiveTab('release-gate')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
              <polyline points="9 12 11 14 15 10"></polyline>
            </svg>
            <span>Release Gate</span>
          </button>

          <button
            type="button"
            data-testid="nav-reporting"
            className={`sdet-nav-item ${activeTab === 'reporting' ? 'active' : ''}`}
            onClick={() => setActiveTab('reporting')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
              <line x1="16" y1="13" x2="8" y2="13"></line>
              <line x1="16" y1="17" x2="8" y2="17"></line>
              <polyline points="10 9 9 9 8 9"></polyline>
            </svg>
            <span>Reporting Engine</span>
          </button>
        </nav>

        {/* Quick Switch to Store Checkout */}
        <div className="sdet-sidebar-footer">
          <button type="button" className="sdet-switch-store-btn" onClick={onSwitchToStore}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <path d="M16 10a4 4 0 0 1-8 0"></path>
            </svg>
            <span>Switch to Store Checkout</span>
          </button>
          <div className="sdet-version-tag">Risk-Traced Platform v2.0</div>
        </div>
      </aside>

      {/* Main SDET Content Canvas */}
      <main className="sdet-main-canvas" tabIndex={-1}>
        {activeTab === 'overview' && (
          <OverviewView onNavigate={(tab) => setActiveTab(tab)} />
        )}
        {activeTab === 'risk' && <RiskMatrixView />}
        {activeTab === 'traceability' && <TraceabilityView />}
        {activeTab === 'faults' && <FaultLabView />}
        {activeTab === 'mutations' && <MutationBenchView />}
        {activeTab === 'accessibility' && <AccessibilityView />}
        {activeTab === 'visual' && <VisualRegressionView />}
        {activeTab === 'defects' && <DefectManagementView />}
        {activeTab === 'analytics' && <AnalyticsView />}
        {activeTab === 'release-gate' && <ReleaseGateView />}
        {activeTab === 'reporting' && <ReportGeneratorView />}
      </main>
    </div>
  );
}
