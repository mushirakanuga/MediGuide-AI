/**
 * MediGuide AI — Protected User Dashboard
 *
 * Demonstrates authenticated user session state, identity details,
 * educational disclaimer, and secure sign-out.
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { FileText, MessageSquare, ShieldCheck, LogOut, Info, ArrowRight, UploadCloud, Trash2, Download, Sparkles } from 'lucide-react';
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

  return (
    <div className="dashboard-page">
      <div className="container">
        {/* ── Dashboard Header ────────────────────────────────────────── */}
        <div className="dashboard-header">
          <div className="dashboard-title-group">
            <h1>Welcome, {user?.displayName || user?.email?.split('@')[0]}</h1>
            <div className="dashboard-user-meta">
              <span>{user?.email}</span>
              <span className={`role-badge ${user?.role === 'admin' ? 'admin' : ''}`}>
                {user?.role}
              </span>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={logout}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <LogOut size={16} />
            Sign out
          </button>
        </div>

        {/* ── Mandatory Educational Disclaimer ────────────────────────── */}
        <div className="dashboard-disclaimer" role="note">
          <Info size={24} style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <div className="dashboard-disclaimer-title">
              Educational Prototype Notice
            </div>
            <div>
              MediGuide AI is designed to help you understand health terminology and lab test reference ranges so you can have more informed conversations with your physician. It does <strong>not</strong> provide medical diagnoses, treatment decisions, or replace consultation with a licensed healthcare professional.
            </div>
          </div>
        </div>

        {/* ── Status Metrics Grid ─────────────────────────────────────── */}
        <div className="dashboard-stats-grid">
          <div className="stat-card">
            <div className="stat-card-header">
              <span className="stat-label">Uploaded Reports</span>
              <div className="stat-icon">
                <FileText size={22} />
              </div>
            </div>
            <div className="stat-value">{reports.length}</div>
            <div className="stat-label">Protected in private object storage</div>
          </div>

          <div className="stat-card">
            <div className="stat-card-header">
              <span className="stat-label">Educational Chats</span>
              <div className="stat-icon">
                <MessageSquare size={22} />
              </div>
            </div>
            <div className="stat-value">0</div>
            <div className="stat-label">User-owned conversation threads</div>
          </div>

          <div className="stat-card">
            <div className="stat-card-header">
              <span className="stat-label">Privacy & Security</span>
              <div className="stat-icon">
                <ShieldCheck size={22} />
              </div>
            </div>
            <div className="stat-value" style={{ fontSize: '1.25rem', color: 'var(--color-primary)' }}>
              Zero-Trust
            </div>
            <div className="stat-label">MongoDB Atlas TLS & Data Minimization</div>
          </div>
        </div>

        {/* ── Educational Action Cards ─────────────────────────────────── */}
        <div className="dashboard-actions">
          <div className="action-card">
            <div>
              <h3>Upload a Medical Report</h3>
              <p>
                Securely upload lab test panels (PDF, JPEG, PNG) to receive plain-language explanations of complex medical terminology.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setIsUploadOpen(true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <UploadCloud size={16} />
              Upload Report
            </button>
          </div>

          <div className="action-card">
            <div>
              <h3>Ask Health Questions</h3>
              <p>
                Have questions about a biological marker, unit of measurement, or reference range? Chat directly with the AI explainer.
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
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
            >
              Start Health Chat
              <ArrowRight size={16} />
            </button>
          </div>
        </div>

        {/* ── User Uploaded Reports Section ───────────────────────────── */}
        <div style={{ marginTop: '2.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Your Medical Reports</h2>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setIsUploadOpen(true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.875rem' }}
            >
              <UploadCloud size={14} />
              Upload New
            </button>
          </div>

          {loadingReports ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-secondary)' }}>
              Loading reports...
            </div>
          ) : reports.length === 0 ? (
            <div style={{ padding: '2.5rem', textAlign: 'center', border: '1px dashed var(--color-border)', borderRadius: '10px' }}>
              <FileText size={36} style={{ color: 'var(--color-text-secondary)', marginBottom: '0.75rem', opacity: 0.6 }} />
              <p style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>No reports uploaded yet</p>
              <p style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', marginBottom: '1rem' }}>
                Upload your first lab result (PDF, JPEG, PNG) to get started.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setIsUploadOpen(true)}
              >
                Upload Document
              </button>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1rem' }}>
              {reports.map((report) => (
                <div
                  key={report._id}
                  style={{
                    padding: '1.25rem',
                    background: 'var(--color-surface, #ffffff)',
                    border: '1px solid var(--color-border, #e2e8f0)',
                    borderRadius: '10px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem' }}>
                      <span style={{ fontWeight: 600, fontSize: '0.95rem', wordBreak: 'break-word' }}>
                        {report.originalFilename}
                      </span>
                      <span
                        style={{
                          fontSize: '0.75rem',
                          padding: '0.2rem 0.5rem',
                          borderRadius: '4px',
                          background: 'rgba(20, 90, 67, 0.1)',
                          color: 'var(--color-primary, #145a43)',
                          fontWeight: 600,
                          textTransform: 'uppercase',
                        }}
                      >
                        {report.processingStatus}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)', marginTop: '0.5rem' }}>
                      Size: {((report.fileStorage?.sizeBytes || 0) / (1024 * 1024)).toFixed(2)} MB • {report.fileStorage?.mimeType}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginTop: '1.25rem' }}>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => {
                        setSelectedReport(report);
                        setIsDetailsOpen(true);
                      }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                        fontSize: '0.85rem',
                        padding: '0.45rem 0.85rem',
                      }}
                    >
                      <Sparkles size={14} />
                      View &amp; AI Chat
                    </button>

                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => handleDeleteReport(report._id)}
                      style={{ padding: '0.45rem 0.65rem', color: '#dc2626' }}
                      title="Delete report"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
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
