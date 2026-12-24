/**
 * MediGuide AI — Futuristic Medical Command Centre Dashboard
 *
 * Provides authenticated users with:
 *  - Clinical telemetry & responsible educational advisory
 *  - Real data statistics cards: Total Reports, Extracted Biomarkers, AI Explanations Ready
 *  - Prominent glowing drag-and-drop quick-upload panel (supports dual report selection)
 *  - Search & filter capabilities for reports
 *  - Dual Report Mode: upload 2 reports at once or select any 2 past reports to compare
 *  - Floating comparison launcher bar
 *  - Interactive report cards with neon processing status pills & AI Chat entry
 *  - High-tech empty state featuring laboratory diagnostics scanner HUD artwork
 */

import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  FileText,
  MessageSquare,
  ShieldCheck,
  LogOut,
  Info,
  UploadCloud,
  Trash2,
  Sparkles,
  Search,
  Filter,
  Calendar,
  CheckCircle2,
  FileCheck,
  Activity,
  FlaskConical,
  BrainCircuit,
  GitCompare,
  ArrowRight,
  X,
  CheckSquare,
  Square,
  Table2,
  LayoutGrid,
  RefreshCw,
} from 'lucide-react';
import ReportUploadModal from '../../components/reports/ReportUploadModal';
import ReportDetailsModal from '../../components/reports/ReportDetailsModal';
import api from '../../services/api';
import './DashboardPage.css';

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [selectedSecondaryReport, setSelectedSecondaryReport] = useState(null);
  const [initialModalSlot, setInitialModalSlot] = useState('report1');
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [reports, setReports] = useState([]);
  const [loadingReports, setLoadingReports] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'cards'

  // History Comparison Selection (IDs of up to 2 reports)
  const [compareSelection, setCompareSelection] = useState([]);

  const fetchReports = async () => {
    try {
      setLoadingReports(true);
      const res = await api.get('/reports', { params: { limit: 50 } });
      setReports(res.data.reports || []);
    } catch (err) {
      console.error('Failed to fetch user reports:', err);
    } finally {
      setLoadingReports(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  // Upload handler supporting both single and dual report outcomes
  const handleUploadSuccess = (newReport1, newReport2 = null) => {
    if (newReport1 && newReport2) {
      setReports((prev) => [newReport1, newReport2, ...prev]);
      setSelectedReport(newReport1);
      setSelectedSecondaryReport(newReport2);
      setInitialModalSlot('report1');
      setIsDetailsOpen(true);
    } else if (newReport1) {
      setReports((prev) => [newReport1, ...prev]);
      setSelectedReport(newReport1);
      setSelectedSecondaryReport(null);
      setInitialModalSlot('report1');
      setIsDetailsOpen(true);
    }
  };

  const handleReportUpdated = (updatedReport) => {
    setReports((prev) => prev.map((r) => (r._id === updatedReport._id ? updatedReport : r)));
    if (selectedReport?._id === updatedReport._id) {
      setSelectedReport(updatedReport);
    }
    if (selectedSecondaryReport?._id === updatedReport._id) {
      setSelectedSecondaryReport(updatedReport);
    }
  };

  const handleDeleteReport = async (reportId) => {
    if (!window.confirm('Are you sure you want to delete this report? This will remove all associated chat histories.')) {
      return;
    }
    try {
      await api.delete(`/reports/${reportId}`);
      setReports((prev) => prev.filter((r) => r._id !== reportId));
      setCompareSelection((prev) => prev.filter((id) => id !== reportId));
      if (selectedReport?._id === reportId || selectedSecondaryReport?._id === reportId) {
        setIsDetailsOpen(false);
        setSelectedReport(null);
        setSelectedSecondaryReport(null);
      }
    } catch (err) {
      console.error('Failed to delete report:', err);
      alert('Could not delete report.');
    }
  };

  // Toggle selection of a report for comparison from history
  const toggleCompareSelect = (reportId) => {
    setCompareSelection((prev) => {
      if (prev.includes(reportId)) {
        return prev.filter((id) => id !== reportId);
      }
      if (prev.length >= 2) {
        // Replace second report if already two selected
        return [prev[0], reportId];
      }
      return [...prev, reportId];
    });
  };

  // Launch comparison between selected reports
  const handleLaunchHistoricalComparison = () => {
    if (compareSelection.length !== 2) return;
    const rep1 = reports.find((r) => r._id === compareSelection[0]);
    const rep2 = reports.find((r) => r._id === compareSelection[1]);

    if (rep1 && rep2) {
      setSelectedReport(rep1);
      setSelectedSecondaryReport(rep2);
      setInitialModalSlot('compare');
      setIsDetailsOpen(true);
    }
  };

  // Filtered reports
  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      const matchesSearch = (r.originalFilename || '').toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'all' || r.processingStatus === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [reports, searchQuery, statusFilter]);

  const totalBiomarkersCount = useMemo(() => {
    return reports.reduce((acc, r) => acc + (r.extractedData?.values?.length || 0), 0);
  }, [reports]);

  const explanationsCount = useMemo(() => {
    return reports.filter((r) => Boolean(r.educationalExplanation?.content)).length;
  }, [reports]);

  // Selected compare objects for the floating banner
  const selectedCompareReports = useMemo(() => {
    return compareSelection
      .map((id) => reports.find((r) => r._id === id))
      .filter(Boolean);
  }, [compareSelection, reports]);

  return (
    <div className="dashboard-page">
      <div className="container">
        {/* ── Command Centre Header ────────────────────────────────────── */}
        <div className="dashboard-header">
          <div className="dashboard-title-group">
            <div className="dashboard-welcome-tag">
              <span className="dashboard-welcome-dot" />
              <Activity size={13} style={{ color: 'var(--color-primary)' }} />
              <span>Clinical Health Portal</span>
            </div>
            <h1>
              Welcome, <span className="gradient-text">{user?.displayName || user?.email?.split('@')[0]}</span>
            </h1>
            <div className="dashboard-user-meta">
              <span>{user?.email}</span>
              <span className={`role-badge ${user?.role === 'admin' ? 'admin' : ''}`}>
                {user?.role}
              </span>
              <span className="telemetry-badge">
                <span className="telemetry-dot" />
                Ingestion Engine Active
              </span>
            </div>
          </div>

          <div className="dashboard-header-actions">
            {user?.role === 'admin' && (
              <Link to="/admin" className="btn btn-secondary">
                <ShieldCheck size={16} />
                <span>Admin Console</span>
              </Link>
            )}
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setIsUploadOpen(true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <UploadCloud size={16} />
              <span>Upload Medical Report(s)</span>
            </button>
          </div>
        </div>

        {/* ── Responsible Health Literacy Advisory ────────────────────── */}
        <div className="dashboard-advisory-banner">
          <Info size={18} className="advisory-icon" />
          <div className="advisory-text">
            <strong>Clinical Literacy Advisory:</strong> MediGuide AI translates lab reports into accessible explanations and side-by-side comparisons. It does <em>not</em> provide formal diagnoses or prescribing guidance. Always consult your qualified healthcare practitioner.
          </div>
        </div>

        {/* ── Metric Telemetry Cards ──────────────────────────────────── */}
        <div className="dashboard-metrics-grid">
          <div className="metric-card">
            <div className="metric-card__header">
              <span className="metric-card__label">Total Ingested Reports</span>
              <div className="metric-icon-wrap" style={{ color: 'var(--color-primary)' }}>
                <FileText size={18} />
              </div>
            </div>
            <div className="metric-card__value">{reports.length}</div>
            <div className="metric-card__subtext">Patient document vault</div>
          </div>

          <div className="metric-card">
            <div className="metric-card__header">
              <span className="metric-card__label">Extracted Biomarkers</span>
              <div className="metric-icon-wrap" style={{ color: '#6d28d9', background: '#e8d3ff' }}>
                <FlaskConical size={18} />
              </div>
            </div>
            <div className="metric-card__value">{totalBiomarkersCount}</div>
            <div className="metric-card__subtext">Standard clinical measurements</div>
          </div>

          <div className="metric-card">
            <div className="metric-card__header">
              <span className="metric-card__label">AI Explanations Ready</span>
              <div className="metric-icon-wrap" style={{ color: '#1f8449', background: 'rgba(57, 192, 111, 0.14)' }}>
                <BrainCircuit size={18} />
              </div>
            </div>
            <div className="metric-card__value">{explanationsCount}</div>
            <div className="metric-card__subtext">Plain-language translations</div>
          </div>
        </div>

        {/* ── Dual Report Feature Spotlight ───────────────────────────── */}
        <div className="dashboard-quick-upload-card" onClick={() => setIsUploadOpen(true)}>
          <div className="quick-upload-inner">
            <div className="quick-upload-icon-pulse">
              <GitCompare size={28} />
            </div>
            <div className="quick-upload-text">
              <h3>Upload &amp; Compare Two Medical Reports</h3>
              <p>
                Drop or select up to <strong>two lab reports simultaneously</strong>. Inspect each report's independent AI explanations, 3D body twin, and side-by-side biomarker changes over time.
              </p>
            </div>
            <button type="button" className="btn btn-primary quick-upload-action-btn">
              <span>Launch Dual Ingestion</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>

        {/* ── Reports Inventory Section ────────────────────────────────── */}
        <div className="dashboard-section-header">
          <div className="section-title-wrap">
            <h2>Medical Document History</h2>
            <span className="records-count-badge">
              {filteredReports.length} {filteredReports.length === 1 ? 'Record' : 'Records'}
            </span>
          </div>

          {/* Search & Filter Controls */}
          <div className="dashboard-controls-bar">
            <div className="dashboard-search-wrap">
              <Search size={16} className="search-icon" />
              <input
                type="text"
                placeholder="Search by report filename..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="dashboard-search-input"
              />
            </div>

            <div className="dashboard-filter-wrap">
              <Filter size={15} className="filter-icon" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="dashboard-filter-select"
              >
                <option value="all">All Statuses</option>
                <option value="completed">Completed</option>
                <option value="extracted">Extracted</option>
                <option value="uploaded">Uploaded</option>
              </select>
            </div>

            <div className="dashboard-view-toggle" role="group" aria-label="Reports view mode">
              <button
                type="button"
                className={`view-toggle-btn ${viewMode === 'table' ? 'active' : ''}`}
                onClick={() => setViewMode('table')}
                title="Tabular tracking view"
              >
                <Table2 size={15} />
                <span>Table</span>
              </button>
              <button
                type="button"
                className={`view-toggle-btn ${viewMode === 'cards' ? 'active' : ''}`}
                onClick={() => setViewMode('cards')}
                title="Cards view"
              >
                <LayoutGrid size={15} />
                <span>Cards</span>
              </button>
            </div>

            <button
              type="button"
              className="dashboard-refresh-btn"
              onClick={fetchReports}
              disabled={loadingReports}
              title="Refresh reports"
              aria-label="Refresh reports"
            >
              <RefreshCw size={15} className={loadingReports ? 'spin' : ''} />
            </button>
          </div>
        </div>

        {/* ── Reports Grid or Empty State ─────────────────────────────── */}
        <div className="dashboard-reports-container">
          {loadingReports ? (
            <div className="dashboard-loading-state">
              <div className="hud-spinner" />
              <p>Retrieving patient documents from secure vault...</p>
            </div>
          ) : filteredReports.length === 0 ? (
            <div className="dashboard-empty-hud">
              <div className="empty-hud-visual">
                <img
                  src="/images/clinical-clarity-visual.jpg"
                  alt="Digital laboratory biomarker rings and stethoscope"
                  loading="lazy"
                />
              </div>
              <h3>No Medical Documents Registered</h3>
              <p>
                Upload your blood test, metabolic panel, or pathology results to unlock AI explanations, 3D anatomical mapping, and comparative telemetry.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setIsUploadOpen(true)}
              >
                <UploadCloud size={16} />
                <span>Upload First Report</span>
              </button>
            </div>
          ) : viewMode === 'table' ? (
            <div className="reports-table-wrapper">
              <table className="reports-history-table">
                <thead>
                  <tr>
                    <th>Medical Report</th>
                    <th>Uploaded Date</th>
                    <th>Status</th>
                    <th>Biomarkers &amp; AI</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredReports.map((report) => {
                    const valuesCount = report.extractedData?.values?.length || 0;
                    const hasExplanation = Boolean(report.educationalExplanation?.content);
                    const isSelectedForCompare = compareSelection.includes(report._id);
                    const formattedDate = report.createdAt || report.uploadedAt
                      ? new Date(report.createdAt || report.uploadedAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })
                      : 'Recent';

                    return (
                      <tr
                        key={report._id}
                        className={isSelectedForCompare ? 'row-selected-compare' : ''}
                      >
                        <td>
                          <div className="table-report-name-cell">
                            <div className="table-report-icon">
                              <FileCheck size={16} />
                            </div>
                            <div className="table-report-file-meta">
                              <span className="table-report-filename" title={report.originalFilename}>
                                {report.originalFilename}
                              </span>
                              <span className="table-report-size">
                                {(((report.fileStorage?.sizeBytes || 0) / (1024 * 1024)) || 0).toFixed(2)} MB
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="table-date-cell">{formattedDate}</td>
                        <td>
                          <span className={`report-status-tag status-${report.processingStatus || 'uploaded'}`}>
                            {report.processingStatus || 'uploaded'}
                          </span>
                        </td>
                        <td>
                          <div className="table-biomarker-cell">
                            <span className={valuesCount > 0 ? 'text-mint' : 'text-muted'}>
                              {valuesCount > 0 ? `${valuesCount} markers tracked` : 'Ready for extraction'}
                            </span>
                            {hasExplanation && (
                              <span className="report-item-ai-tag">
                                <Sparkles size={11} />
                                <span>AI Ready</span>
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          <div className="table-row-actions">
                            <button
                              type="button"
                              className="btn btn-primary btn--sm"
                              onClick={() => {
                                setSelectedReport(report);
                                setSelectedSecondaryReport(null);
                                setInitialModalSlot('report1');
                                setIsDetailsOpen(true);
                              }}
                            >
                              <Sparkles size={13} />
                              <span>Inspect</span>
                            </button>
                            <button
                              type="button"
                              className={`report-compare-btn ${isSelectedForCompare ? 'is-selected' : ''}`}
                              onClick={() => toggleCompareSelect(report._id)}
                              title={isSelectedForCompare ? 'Deselect from comparison' : 'Select to compare with another report'}
                            >
                              <GitCompare size={13} />
                              <span>{isSelectedForCompare ? 'Selected' : 'Compare'}</span>
                            </button>
                            <button
                              type="button"
                              className="report-delete-btn"
                              onClick={() => handleDeleteReport(report._id)}
                              title="Delete this report"
                              aria-label="Delete this report"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="reports-cards-grid">
              {filteredReports.map((report) => {
                const valuesCount = report.extractedData?.values?.length || 0;
                const hasExplanation = Boolean(report.educationalExplanation?.content);
                const isSelectedForCompare = compareSelection.includes(report._id);
                const formattedDate = report.createdAt
                  ? new Date(report.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })
                  : 'Recent';

                return (
                  <div
                    key={report._id}
                    className={`report-item-card ${isSelectedForCompare ? 'card-selected-compare' : ''}`}
                  >
                    <div className="report-item-card__top">
                      <div className="report-item-icon">
                        <FileCheck size={20} />
                      </div>
                      <span className={`report-status-tag status-${report.processingStatus || 'uploaded'}`}>
                        {report.processingStatus || 'uploaded'}
                      </span>
                    </div>

                    <div className="report-item-card__body">
                      <h4 className="report-item-title" title={report.originalFilename}>
                        {report.originalFilename}
                      </h4>
                      <div className="report-item-meta">
                        <span>
                          <Calendar size={13} style={{ display: 'inline', marginRight: '3px' }} />
                          {formattedDate}
                        </span>
                        <span>•</span>
                        <span>
                          {(((report.fileStorage?.sizeBytes || 0) / (1024 * 1024)) || 0).toFixed(2)} MB
                        </span>
                      </div>

                      <div className="report-item-indicators">
                        {valuesCount > 0 ? (
                          <div className="report-item-biomarkers-count text-mint">
                            <CheckCircle2 size={13} />
                            <span>{valuesCount} biomarkers extracted</span>
                          </div>
                        ) : (
                          <div className="report-item-biomarkers-count text-muted">
                            <span>Ready for AI extraction</span>
                          </div>
                        )}

                        {hasExplanation && (
                          <div className="report-item-ai-tag">
                            <Sparkles size={12} />
                            <span>AI Explanation Ready</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="report-item-card__actions">
                      <button
                        type="button"
                        className="btn btn-primary btn--sm report-action-btn"
                        onClick={() => {
                          setSelectedReport(report);
                          setSelectedSecondaryReport(null);
                          setInitialModalSlot('report1');
                          setIsDetailsOpen(true);
                        }}
                      >
                        <Sparkles size={14} />
                        <span>Inspect &amp; AI Chat</span>
                      </button>

                      {/* Select for comparison toggle */}
                      <button
                        type="button"
                        className={`report-compare-btn ${isSelectedForCompare ? 'is-selected' : ''}`}
                        onClick={() => toggleCompareSelect(report._id)}
                        title={isSelectedForCompare ? 'Deselect from comparison' : 'Select to compare with another report'}
                      >
                        <GitCompare size={13} />
                        <span>{isSelectedForCompare ? 'Selected' : 'Compare'}</span>
                      </button>

                      <button
                        type="button"
                        className="report-delete-btn"
                        onClick={() => handleDeleteReport(report._id)}
                        title="Delete this report"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ── Floating Comparison Launcher Bar (When Reports Selected) ── */}
        {compareSelection.length > 0 && (
          <div className="floating-comparison-dock" role="toolbar" aria-label="Comparison dock">
            <div className="dock-meta-info">
              <div className="dock-icon-badge">
                <GitCompare size={18} />
              </div>
              <div className="dock-text">
                <span className="dock-title">
                  {compareSelection.length === 1
                    ? '1 Report Selected for Comparison'
                    : '2 Reports Ready for Side-by-Side Comparison'}
                </span>
                <span className="dock-subtext">
                  {compareSelection.length === 1
                    ? `Selected: "${selectedCompareReports[0]?.originalFilename}". Select a second report to compare.`
                    : `"${selectedCompareReports[0]?.originalFilename}" vs "${selectedCompareReports[1]?.originalFilename}"`}
                </span>
              </div>
            </div>

            <div className="dock-actions">
              <button
                type="button"
                className="dock-clear-btn"
                onClick={() => setCompareSelection([])}
              >
                <X size={14} />
                <span>Clear</span>
              </button>

              <button
                type="button"
                className="btn btn-primary dock-launch-btn"
                disabled={compareSelection.length !== 2}
                onClick={handleLaunchHistoricalComparison}
              >
                <GitCompare size={15} />
                <span>Compare Selected Reports (2)</span>
              </button>
            </div>
          </div>
        )}

        {/* ── Upload Modal ────────────────────────────────────────────── */}
        <ReportUploadModal
          isOpen={isUploadOpen}
          onClose={() => setIsUploadOpen(false)}
          onUploadSuccess={handleUploadSuccess}
        />

        {/* ── Report Details & AI Chat Modal ──────────────────────────── */}
        <ReportDetailsModal
          isOpen={isDetailsOpen}
          report={selectedReport}
          secondaryReport={selectedSecondaryReport}
          initialSlot={initialModalSlot}
          onClose={() => {
            setIsDetailsOpen(false);
            setSelectedReport(null);
            setSelectedSecondaryReport(null);
            setInitialModalSlot('report1');
          }}
          onReportUpdated={handleReportUpdated}
        />
      </div>
    </div>
  );
}
