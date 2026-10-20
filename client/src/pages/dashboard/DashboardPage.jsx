/**
 * MediGuide AI — Protected User Dashboard
 *
 * Provides authenticated users with:
 *  - Clinical prototype disclaimer & responsible boundaries
 *  - Metric overview (Reports uploaded, health discussions, zero-trust security)
 *  - Search & filter capabilities for reports
 *  - Interactive report management (Upload, View & AI Chat, Delete)
 *  - Seamless integration with ReportUploadModal & ReportDetailsModal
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
  ArrowRight,
  UploadCloud,
  Trash2,
  Sparkles,
  Search,
  Filter,
  Calendar,
  CheckCircle2,
  FileCheck
} from 'lucide-react';
import ReportUploadModal from '../../components/reports/ReportUploadModal';
import ReportDetailsModal from '../../components/reports/ReportDetailsModal';
import api from '../../services/api';
import './DashboardPage.css';

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [reports, setReports] = useState([]);
  const [loadingReports, setLoadingReports] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const fetchReports = async () => {
    try {
      setLoadingReports(true);
      const res = await api.get('/reports');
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

  const handleUploadSuccess = (newReport) => {
    setReports((prev) => [newReport, ...prev]);
    // Automatically open details for newly uploaded report
    if (newReport) {
      setSelectedReport(newReport);
      setIsDetailsOpen(true);
    }
  };

  const handleReportUpdated = (updatedReport) => {
    setReports((prev) => prev.map((r) => (r._id === updatedReport._id ? updatedReport : r)));
    setSelectedReport(updatedReport);
  };

  const handleDeleteReport = async (reportId) => {
    if (!window.confirm('Are you sure you want to delete this report? This will remove all associated chat histories.')) {
      return;
    }
    try {
      await api.delete(`/reports/${reportId}`);
      setReports((prev) => prev.filter((r) => r._id !== reportId));
      if (selectedReport?._id === reportId) {
        setIsDetailsOpen(false);
        setSelectedReport(null);
      }
    } catch (err) {
      console.error('Failed to delete report:', err);
      alert('Could not delete report.');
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

  return (
    <div className="dashboard-page">
      <div className="container">
        {/* ── Dashboard Header ────────────────────────────────────────── */}
        <div className="dashboard-header">
          <div className="dashboard-title-group">
            <div className="dashboard-welcome-tag">
              <span className="dashboard-welcome-dot" />
              <span>Personal Health Portal</span>
            </div>
            <h1>Welcome, {user?.displayName || user?.email?.split('@')[0]}</h1>
            <div className="dashboard-user-meta">
              <span>{user?.email}</span>
              <span className={`role-badge ${user?.role === 'admin' ? 'admin' : ''}`}>
                {user?.role}
              </span>
            </div>
          </div>

          <div className="dashboard-header-actions">
            {user?.role === 'admin' && (
              <Link
                to="/admin"
                className="btn"
                style={{
                  backgroundColor: '#7c3aed',
                  color: '#ffffff',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                <ShieldCheck size={16} />
                <span>Admin Portal</span>
              </Link>
            )}
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setIsUploadOpen(true)}
            >
              <UploadCloud size={16} />
              <span>Upload Report</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={logout}
              title="Sign out of account"
            >
              <LogOut size={16} />
              <span>Sign out</span>
            </button>
          </div>
        </div>

        {/* ── Mandatory Educational Disclaimer ────────────────────────── */}
        <div className="dashboard-disclaimer" role="note">
          <Info size={22} className="dashboard-disclaimer-icon" />
          <div>
            <div className="dashboard-disclaimer-title">
              Educational Health Literacy Platform
            </div>
            <div className="dashboard-disclaimer-text">
              MediGuide AI is designed to help you understand medical terminology and lab reference intervals so you can hold informed, confident conversations with your physician. It does <strong>not</strong> provide clinical medical diagnoses, symptom evaluations, or treatment decisions.
            </div>
          </div>
        </div>

        {/* ── Status Metrics Grid ─────────────────────────────────────── */}
        <div className="dashboard-stats-grid">
          <div className="stat-card">
            <div className="stat-card-header">
              <span className="stat-label">Uploaded Reports</span>
              <div className="stat-icon">
                <FileText size={20} />
              </div>
            </div>
            <div className="stat-value">{reports.length}</div>
            <div className="stat-meta">Protected in user-owned private storage</div>
          </div>

          <div className="stat-card">
            <div className="stat-card-header">
              <span className="stat-label">Extracted Biomarkers</span>
              <div className="stat-icon">
                <Sparkles size={20} />
              </div>
            </div>
            <div className="stat-value">{totalBiomarkersCount}</div>
            <div className="stat-meta">Numerical values mapped to clinical intervals</div>
          </div>

          <div className="stat-card">
            <div className="stat-card-header">
              <span className="stat-label">Privacy &amp; Security</span>
              <div className="stat-icon">
                <ShieldCheck size={20} />
              </div>
            </div>
            <div className="stat-value stat-value--highlight">
              Active
            </div>
            <div className="stat-meta">MongoDB Atlas TLS &amp; zero data sharing</div>
          </div>
        </div>

        {/* ── Quick Action Cards ───────────────────────────────────────── */}
        <div className="dashboard-actions">
          <div className="action-card">
            <div>
              <h3>Upload a Diagnostic Lab Report</h3>
              <p>
                Upload your Complete Blood Count, Metabolic Panel, Lipid Panel, or Thyroid results (PDF, JPEG, PNG) to receive instant plain-language explanations.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setIsUploadOpen(true)}
            >
              <UploadCloud size={16} />
              <span>Upload Document</span>
            </button>
          </div>

          <div className="action-card">
            <div>
              <h3>Ask Questions About Your Reports</h3>
              <p>
                Have questions about specific biomarkers, units, or reference intervals? Open a report to chat directly with our Google Gemini-grounded health assistant.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                if (reports.length > 0) {
                  setSelectedReport(reports[0]);
                  setIsDetailsOpen(true);
                } else {
                  setIsUploadOpen(true);
                }
              }}
            >
              <span>{reports.length > 0 ? 'Open Latest Report Chat' : 'Upload to Start Chat'}</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </div>

        {/* ── User Uploaded Reports Section ───────────────────────────── */}
        <div className="reports-section">
          <div className="reports-section__header">
            <div>
              <h2>Your Medical Reports</h2>
              <p className="reports-section__subtitle">
                Manage, review biomarker breakdowns, and ask AI questions about your test results.
              </p>
            </div>

            <div className="reports-controls">
              {/* Search box */}
              <div className="reports-search">
                <Search size={16} className="reports-search__icon" />
                <input
                  type="text"
                  placeholder="Search by filename..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="reports-search__input"
                />
              </div>

              {/* Status Filter */}
              <div className="reports-filter">
                <Filter size={15} className="reports-filter__icon" />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="reports-filter__select"
                >
                  <option value="all">All Statuses</option>
                  <option value="extracted">Extracted</option>
                  <option value="uploaded">Uploaded</option>
                  <option value="failed">Failed</option>
                </select>
              </div>

              <button
                type="button"
                className="btn btn-primary btn--sm"
                onClick={() => setIsUploadOpen(true)}
              >
                <UploadCloud size={14} />
                <span>Upload New</span>
              </button>
            </div>
          </div>

          {loadingReports ? (
            <div className="reports-loading-state">
              <div className="reports-spinner" />
              <p>Loading your medical reports...</p>
            </div>
          ) : reports.length === 0 ? (
            <div className="reports-empty-state">
              <div className="empty-state-icon-box">
                <FileText size={38} />
              </div>
              <h3>No medical reports uploaded yet</h3>
              <p>
                Upload your first laboratory report (PDF, PNG, JPEG) to unlock plain-language biomarker explanations and AI health chat.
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
          ) : filteredReports.length === 0 ? (
            <div className="reports-empty-state">
              <h3>No reports matching "{searchQuery}"</h3>
              <p>Try adjusting your search query or status filter.</p>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                }}
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="reports-cards-grid">
              {filteredReports.map((report) => {
                const valuesCount = report.extractedData?.values?.length || 0;
                const formattedDate = report.createdAt
                  ? new Date(report.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })
                  : 'Recent';

                return (
                  <div key={report._id} className="report-item-card">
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
                          {((report.fileStorage?.sizeBytes || 0) / (1024 * 1024)).toFixed(2)} MB
                        </span>
                      </div>

                      {valuesCount > 0 ? (
                        <div className="report-item-biomarkers-count">
                          <CheckCircle2 size={13} className="text-success" />
                          <span>{valuesCount} biomarkers extracted</span>
                        </div>
                      ) : (
                        <div className="report-item-biomarkers-count text-muted">
                          <span>Ready for AI extraction</span>
                        </div>
                      )}
                    </div>

                    <div className="report-item-card__actions">
                      <button
                        type="button"
                        className="btn btn-primary btn--sm report-action-btn"
                        onClick={() => {
                          setSelectedReport(report);
                          setIsDetailsOpen(true);
                        }}
                      >
                        <Sparkles size={14} />
                        <span>View &amp; AI Chat</span>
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
          onClose={() => {
            setIsDetailsOpen(false);
            setSelectedReport(null);
          }}
          onReportUpdated={handleReportUpdated}
        />
      </div>
    </div>
  );
}
