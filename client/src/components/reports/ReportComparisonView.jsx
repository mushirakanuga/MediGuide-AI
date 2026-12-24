/**
 * MediGuide AI — Medical Report Comparison View
 *
 * Provides a futuristic, high-contrast cyber-medical interface for comparing two
 * clinical lab reports:
 * - Chronology badge (Earlier Baseline vs Follow-up, or neutral labels)
 * - Summary metric telemetry cards (Matched, Shifted, Unique)
 * - "Changes Between Reports" highlight section with strict neutral non-diagnostic phrasing
 * - Comprehensive side-by-side comparison table
 * - Filterable by: All, Matched, Differences Detected, Report 1 Only, Report 2 Only
 * - Switch to report-grounded chat triggers
 */

import React, { useState, useMemo } from 'react';
import {
  GitCompare,
  Calendar,
  Activity,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  Equal,
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  Layers,
  FileText,
  Filter,
  Sparkles,
  ShieldCheck,
  SplitSquareVertical,
  Table as TableIcon,
} from 'lucide-react';
import { compareReports } from '../../utils/reportComparison';
import './ReportComparisonView.css';

export default function ReportComparisonView({
  report1,
  report2,
  onSelectReport = null, // callback (reportIndex: 1 | 2, tab?: string)
  onAskComparisonQuery = null,
}) {
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'matched' | 'changed' | 'rep1' | 'rep2'
  const [layoutMode, setLayoutMode] = useState('table'); // 'table' | 'split'

  const comparison = useMemo(() => {
    return compareReports(report1, report2);
  }, [report1, report2]);

  const rows = comparison.rows || [];

  // Filter rows
  const filteredRows = useMemo(() => {
    return rows.filter((row) => {
      if (filterMode === 'all') return true;
      if (filterMode === 'matched') return row.status === 'matched';
      if (filterMode === 'changed') {
        return row.status === 'matched' && (row.changeType === 'increased' || row.changeType === 'decreased');
      }
      if (filterMode === 'rep1') return row.status === 'only_report1';
      if (filterMode === 'rep2') return row.status === 'only_report2';
      return true;
    });
  }, [rows, filterMode]);

  // Changed rows for the "Changes Between Reports" spotlight section
  const changedRows = useMemo(() => {
    return rows.filter(
      (r) => r.status === 'matched' && (r.changeType === 'increased' || r.changeType === 'decreased')
    );
  }, [rows]);

  if (!comparison.success) {
    return (
      <div className="comparison-error-card">
        <AlertCircle size={24} className="text-amber" />
        <p>{comparison.error || 'Failed to compare reports.'}</p>
      </div>
    );
  }

  const { chronology, summary, report1Metadata, report2Metadata } = comparison;

  const formatDate = (dateVal) => {
    if (!dateVal) return 'Date Unspecified';
    try {
      const d = new Date(dateVal);
      if (isNaN(d.getTime())) return 'Date Unspecified';
      return d.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return 'Date Unspecified';
    }
  };

  return (
    <div className="report-comparison-view">
      {/* ── Chronology & Metadata Header ──────────────────────────── */}
      <div className="comparison-meta-header">
        <div className="comparison-report-card r1-card">
          <div className="comp-card-badge">
            <FileText size={14} />
            <span>{chronology.isReport1Earlier && chronology.hasChronology ? 'BASELINE (EARLIER)' : 'REPORT 1'}</span>
          </div>
          <h4 className="comp-report-title" title={report1Metadata.name}>
            {report1Metadata.name}
          </h4>
          <div className="comp-report-date">
            <Calendar size={13} />
            <span>{formatDate(report1Metadata.date)}</span>
            <span className="comp-dot-divider">•</span>
            <span>{report1Metadata.biomarkersCount} tests</span>
          </div>
          {onSelectReport && (
            <button
              type="button"
              className="comp-open-report-btn"
              onClick={() => onSelectReport(1)}
            >
              <span>View Full Report 1</span>
              <ArrowRight size={13} />
            </button>
          )}
        </div>

        <div className="comparison-flow-indicator">
          <div className="flow-badge">
            <GitCompare size={18} />
            <span>DUAL COMPARISON</span>
          </div>
          <div className="flow-chronology-tag">
            {chronology.hasChronology ? (
              <span className="tag-chronological">
                Chronological Timeline Detected
              </span>
            ) : (
              <span className="tag-neutral">Direct Side-by-Side Evaluation</span>
            )}
          </div>
        </div>

        <div className="comparison-report-card r2-card">
          <div className="comp-card-badge">
            <FileText size={14} />
            <span>{!chronology.isReport1Earlier && chronology.hasChronology ? 'BASELINE (EARLIER)' : 'REPORT 2'}</span>
          </div>
          <h4 className="comp-report-title" title={report2Metadata.name}>
            {report2Metadata.name}
          </h4>
          <div className="comp-report-date">
            <Calendar size={13} />
            <span>{formatDate(report2Metadata.date)}</span>
            <span className="comp-dot-divider">•</span>
            <span>{report2Metadata.biomarkersCount} tests</span>
          </div>
          {onSelectReport && (
            <button
              type="button"
              className="comp-open-report-btn"
              onClick={() => onSelectReport(2)}
            >
              <span>View Full Report 2</span>
              <ArrowRight size={13} />
            </button>
          )}
        </div>
      </div>

      {/* ── Summary Telemetry Cards ───────────────────────────────── */}
      <div className="comparison-summary-grid">
        <div className="comp-stat-card">
          <div className="comp-stat-header">
            <Layers size={16} className="text-cyan" />
            <span>Total Unique Tests</span>
          </div>
          <div className="comp-stat-value">{summary.totalTestsCount}</div>
          <div className="comp-stat-note">Across both documents</div>
        </div>

        <div className="comp-stat-card">
          <div className="comp-stat-header">
            <CheckCircle2 size={16} className="text-teal" />
            <span>Comparable Biomarkers</span>
          </div>
          <div className="comp-stat-value text-teal">{summary.matchedCount}</div>
          <div className="comp-stat-note">Matched by normalized clinical test identity</div>
        </div>

        <div className="comp-stat-card">
          <div className="comp-stat-header">
            <TrendingUp size={16} className="text-amber" />
            <span>Higher In {chronology.hasChronology ? 'Follow-Up' : 'Report 2'}</span>
          </div>
          <div className="comp-stat-value text-amber">{summary.increasedCount}</div>
          <div className="comp-stat-note">Numerical increases recorded</div>
        </div>

        <div className="comp-stat-card">
          <div className="comp-stat-header">
            <TrendingDown size={16} className="text-blue" />
            <span>Lower In {chronology.hasChronology ? 'Follow-Up' : 'Report 2'}</span>
          </div>
          <div className="comp-stat-value text-blue">{summary.decreasedCount}</div>
          <div className="comp-stat-note">Numerical reductions recorded</div>
        </div>

        <div className="comp-stat-card">
          <div className="comp-stat-header">
            <Equal size={16} className="text-muted" />
            <span>Unchanged</span>
          </div>
          <div className="comp-stat-value text-muted">{summary.unchangedCount}</div>
          <div className="comp-stat-note">Identical numerical readings</div>
        </div>
      </div>

      {/* ── Section: Changes Between Reports (Delta Highlights) ─────── */}
      {changedRows.length > 0 && (
        <div className="comparison-section changes-highlight-section">
          <div className="section-title-row">
            <div className="section-title-wrap">
              <Activity size={18} className="text-cyan" />
              <h3>Changes Between Reports</h3>
              <span className="count-pill">{changedRows.length} Differences</span>
            </div>
            <div className="neutral-clinical-disclaimer">
              <ShieldCheck size={14} />
              <span>Non-diagnostic: Directional shifts reflect numerical changes, not clinical improvement or deterioration.</span>
            </div>
          </div>

          <div className="changes-card-grid">
            {changedRows.map((item) => {
              const val1 = item.item1.value;
              const val2 = item.item2.value;
              const unit = item.item1.unit || item.item2.unit || '';
              const deltaPrefix = (item.delta || 0) > 0 ? '+' : '';

              return (
                <div key={item.key} className="change-delta-card">
                  <div className="change-delta-header">
                    <span className="change-test-name">{item.testName}</span>
                    <span
                      className={`change-status-pill ${
                        item.changeType === 'increased' ? 'pill-increased' : 'pill-decreased'
                      }`}
                    >
                      {item.changeType === 'increased' ? (
                        <>
                          <TrendingUp size={12} />
                          <span>Higher</span>
                        </>
                      ) : (
                        <>
                          <TrendingDown size={12} />
                          <span>Lower</span>
                        </>
                      )}
                    </span>
                  </div>

                  <div className="change-values-flow">
                    <div className="flow-side">
                      <span className="flow-label">Report 1</span>
                      <span className="flow-val">
                        {val1} <span className="unit">{unit}</span>
                      </span>
                      <span className="flow-ref">Ref: {item.item1.referenceRange}</span>
                    </div>

                    <div className="flow-arrow-wrap">
                      <ArrowRight size={16} />
                      <span className="flow-delta-badge">
                        {deltaPrefix}{item.delta} {unit}
                        {item.percentChange !== null && (
                          <span className="flow-percent">({deltaPrefix}{item.percentChange}%)</span>
                        )}
                      </span>
                    </div>

                    <div className="flow-side">
                      <span className="flow-label">Report 2</span>
                      <span className="flow-val">
                        {val2} <span className="unit">{unit}</span>
                      </span>
                      <span className="flow-ref">Ref: {item.item2.referenceRange}</span>
                    </div>
                  </div>

                  <div className="change-clinical-note">
                    <p>{item.comparisonNote}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Section: Full Comparison Table ────────────────────────── */}
      <div className="comparison-section full-table-section">
        <div className="table-controls-bar">
          <div className="filter-pill-group" role="group" aria-label="Filter Comparison Tests">
            <button
              type="button"
              className={`filter-btn ${filterMode === 'all' ? 'active' : ''}`}
              onClick={() => setFilterMode('all')}
            >
              All Tests ({rows.length})
            </button>
            <button
              type="button"
              className={`filter-btn ${filterMode === 'matched' ? 'active' : ''}`}
              onClick={() => setFilterMode('matched')}
            >
              Matched ({summary.matchedCount})
            </button>
            {changedRows.length > 0 && (
              <button
                type="button"
                className={`filter-btn ${filterMode === 'changed' ? 'active' : ''}`}
                onClick={() => setFilterMode('changed')}
              >
                Changed ({changedRows.length})
              </button>
            )}
            {summary.onlyReport1Count > 0 && (
              <button
                type="button"
                className={`filter-btn ${filterMode === 'rep1' ? 'active' : ''}`}
                onClick={() => setFilterMode('rep1')}
              >
                Only Report 1 ({summary.onlyReport1Count})
              </button>
            )}
            {summary.onlyReport2Count > 0 && (
              <button
                type="button"
                className={`filter-btn ${filterMode === 'rep2' ? 'active' : ''}`}
                onClick={() => setFilterMode('rep2')}
              >
                Only Report 2 ({summary.onlyReport2Count})
              </button>
            )}
          </div>

          <div className="view-mode-toggle" role="group" aria-label="Display View">
            <button
              type="button"
              className={`view-mode-btn ${layoutMode === 'table' ? 'active' : ''}`}
              onClick={() => setLayoutMode('table')}
              title="Table View"
            >
              <TableIcon size={14} />
              <span>Table</span>
            </button>
            <button
              type="button"
              className={`view-mode-btn ${layoutMode === 'split' ? 'active' : ''}`}
              onClick={() => setLayoutMode('split')}
              title="Side-by-Side Card View"
            >
              <SplitSquareVertical size={14} />
              <span>Cards</span>
            </button>
          </div>
        </div>

        {layoutMode === 'table' ? (
          <div className="comp-table-wrapper">
            <table className="comparison-table">
              <thead>
                <tr>
                  <th className="th-test">Biomarker / Test Name</th>
                  <th className="th-rep1">Report 1 Reading</th>
                  <th className="th-rep1-ref">Report 1 Range</th>
                  <th className="th-rep2">Report 2 Reading</th>
                  <th className="th-rep2-ref">Report 2 Range</th>
                  <th className="th-delta">Delta / Shift</th>
                  <th className="th-notes">Comparison Clinical Notes</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((row) => {
                  const isMatched = row.status === 'matched';
                  const isChanged = isMatched && (row.changeType === 'increased' || row.changeType === 'decreased');

                  return (
                    <tr
                      key={row.key}
                      className={`comp-row ${isChanged ? 'row-changed' : ''} ${
                        !isMatched ? 'row-asymmetric' : ''
                      }`}
                    >
                      <td className="cell-test">
                        <div className="test-name-cell">
                          <strong>{row.testName}</strong>
                          {row.status === 'only_report1' && (
                            <span className="asymmetric-badge rep1">Report 1 Only</span>
                          )}
                          {row.status === 'only_report2' && (
                            <span className="asymmetric-badge rep2">Report 2 Only</span>
                          )}
                        </div>
                      </td>

                      {/* Report 1 Reading */}
                      <td className="cell-val">
                        {row.item1.value ? (
                          <span className="val-text">
                            <strong>{row.item1.value}</strong>{' '}
                            <span className="unit-text">{row.item1.unit}</span>
                          </span>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>

                      {/* Report 1 Range */}
                      <td className="cell-ref">
                        <span className="ref-text">{row.item1.referenceRange || '—'}</span>
                      </td>

                      {/* Report 2 Reading */}
                      <td className="cell-val">
                        {row.item2.value ? (
                          <span className="val-text">
                            <strong>{row.item2.value}</strong>{' '}
                            <span className="unit-text">{row.item2.unit}</span>
                          </span>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>

                      {/* Report 2 Range */}
                      <td className="cell-ref">
                        <span className="ref-text">{row.item2.referenceRange || '—'}</span>
                      </td>

                      {/* Delta */}
                      <td className="cell-delta">
                        {isMatched ? (
                          row.delta !== null ? (
                            <span
                              className={`delta-badge ${
                                row.changeType === 'increased'
                                  ? 'badge-up'
                                  : row.changeType === 'decreased'
                                  ? 'badge-down'
                                  : 'badge-equal'
                              }`}
                            >
                              {row.delta > 0 && '+'}
                              {row.delta} {row.item1.unit || ''}
                            </span>
                          ) : (
                            <span className="delta-badge badge-neutral">
                              {row.changeType === 'incompatible_units' ? 'Units differ' : 'Recorded'}
                            </span>
                          )
                        ) : (
                          <span className="text-muted">Not applicable</span>
                        )}
                      </td>

                      {/* Notes */}
                      <td className="cell-notes">
                        <span className="notes-text">{row.comparisonNote}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          /* Split Cards Layout */
          <div className="comp-split-cards-grid">
            {filteredRows.map((row) => (
              <div key={row.key} className="comp-split-card">
                <div className="split-card-header">
                  <h4>{row.testName}</h4>
                  {row.status === 'matched' && row.delta !== null && (
                    <span
                      className={`delta-pill ${
                        row.changeType === 'increased'
                          ? 'up'
                          : row.changeType === 'decreased'
                          ? 'down'
                          : 'equal'
                      }`}
                    >
                      {row.delta > 0 && '+'}
                      {row.delta} {row.item1.unit || ''}
                    </span>
                  )}
                </div>

                <div className="split-card-body">
                  <div className="split-side r1">
                    <span className="side-label">Report 1</span>
                    <div className="side-val">
                      {row.item1.value}{' '}
                      <span className="unit">{row.item1.unit}</span>
                    </div>
                    <div className="side-range">Ref: {row.item1.referenceRange || '—'}</div>
                  </div>

                  <div className="split-divider-line" />

                  <div className="split-side r2">
                    <span className="side-label">Report 2</span>
                    <div className="side-val">
                      {row.item2.value}{' '}
                      <span className="unit">{row.item2.unit}</span>
                    </div>
                    <div className="side-range">Ref: {row.item2.referenceRange || '—'}</div>
                  </div>
                </div>

                <div className="split-card-footer">
                  <p>{row.comparisonNote}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Comparative AI Chat Launch Banner ─────────────────────── */}
      <div className="comp-ai-guidance-banner">
        <div className="guidance-icon-wrap">
          <Sparkles size={22} className="text-cyan" />
        </div>
        <div className="guidance-content">
          <h4>Have questions about differences between these reports?</h4>
          <p>
            You can ask the Gemini Assistant grounded questions regarding either Report 1 or Report 2.
            Select a report above to ask focused questions about specific findings.
          </p>
          <div className="guidance-actions">
            {onSelectReport && (
              <>
                <button
                  type="button"
                  className="guidance-btn"
                  onClick={() => onSelectReport(1, 'chat')}
                >
                  <Sparkles size={13} />
                  <span>Ask AI About Report 1</span>
                </button>
                <button
                  type="button"
                  className="guidance-btn"
                  onClick={() => onSelectReport(2, 'chat')}
                >
                  <Sparkles size={13} />
                  <span>Ask AI About Report 2</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

