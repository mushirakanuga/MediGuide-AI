/**
 * MediGuide AI — Admin Dashboard Page
 *
 * Comprehensive administrative console providing:
 *  - High-level platform health & KPI telemetry
 *  - User directory management & role governance
 *  - Medical reports audit & content moderation
 *  - Real-time Gemini AI & database system diagnostics
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  Users,
  FileText,
  MessageSquare,
  Sparkles,
  Server,
  RefreshCw,
  Search,
  Filter,
  Trash2,
  CheckCircle,
  AlertTriangle,
  X,
  Database,
  Cpu,
  Clock,
  Activity,
  ArrowRight,
  MessageSquareHeart,
  Star,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import adminService from '../../services/adminService';
import './AdminDashboardPage.css';

export default function AdminDashboardPage() {
  const { user: currentAdmin } = useAuth();

  // Navigation State
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'users' | 'reports' | 'feedback' | 'diagnostics'

  // Data States
  const [stats, setStats] = useState(null);
  const [usersData, setUsersData] = useState({ users: [], pagination: { total: 0, page: 1, pages: 1 } });
  const [reportsData, setReportsData] = useState({ reports: [], pagination: { total: 0, page: 1, pages: 1 } });
  const [healthData, setHealthData] = useState(null);

  // Feedback States
  const [feedbackData, setFeedbackData] = useState({
    feedbacks: [],
    pagination: { total: 0, page: 1, pages: 1 },
    metrics: { averageRating: 0, totalSubmissions: 0 },
  });
  const [feedbackCategoryFilter, setFeedbackCategoryFilter] = useState('');
  const [feedbackRatingFilter, setFeedbackRatingFilter] = useState('');
  const [feedbackSearch, setFeedbackSearch] = useState('');
  const [feedbackPage, setFeedbackPage] = useState(1);

  // Loading & Filter States
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [alert, setAlert] = useState(null); // { type: 'success' | 'error', message: string }

  // Users Filters
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');
  const [usersPage, setUsersPage] = useState(1);

  // Reports Filters
  const [reportSearch, setReportSearch] = useState('');
  const [reportStatusFilter, setReportStatusFilter] = useState('');
  const [reportsPage, setReportsPage] = useState(1);

  // Modal Dialog States
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    type: null, // 'deleteFeedback' | 'deleteUser' | 'deleteReport'
    data: null,
  });

  // ── Data Fetching ────────────────────────────────────────────────────────────

  const fetchStats = useCallback(async () => {
    try {
      const data = await adminService.getStats();
      setStats(data);
    } catch (err) {
      console.error('Failed to load stats:', err);
    }
  }, []);

  const fetchUsers = useCallback(async () => {
    try {
      const data = await adminService.getUsers({
        page: usersPage,
        limit: 15,
        search: userSearch,
        role: userRoleFilter,
      });
      if (data) setUsersData(data);
    } catch (err) {
      console.error('Failed to load users:', err);
    }
  }, [usersPage, userSearch, userRoleFilter]);

  const fetchReports = useCallback(async () => {
    try {
      const data = await adminService.getReports({
        page: reportsPage,
        limit: 15,
        search: reportSearch,
        status: reportStatusFilter,
      });
      if (data) setReportsData(data);
    } catch (err) {
      console.error('Failed to load reports:', err);
    }
  }, [reportsPage, reportSearch, reportStatusFilter]);

  const fetchHealth = useCallback(async () => {
    try {
      const data = await adminService.getSystemHealth();
      setHealthData(data);
    } catch (err) {
      console.error('Failed to load system health:', err);
    }
  }, []);

  const fetchFeedback = useCallback(async () => {
    try {
      const data = await adminService.getFeedback({
        page: feedbackPage,
        limit: 15,
        category: feedbackCategoryFilter,
        rating: feedbackRatingFilter,
      });
      if (data) setFeedbackData(data);
    } catch (err) {
      console.error('Failed to load feedback:', err);
    }
  }, [feedbackPage, feedbackCategoryFilter, feedbackRatingFilter]);

  const refreshAll = async () => {
    setRefreshing(true);
    await Promise.all([fetchStats(), fetchUsers(), fetchReports(), fetchHealth(), fetchFeedback()]);
    setRefreshing(false);
  };

  useEffect(() => {
    setLoading(true);
    Promise.all([fetchStats(), fetchUsers(), fetchReports(), fetchHealth(), fetchFeedback()]).finally(() => {
      setLoading(false);
    });
  }, [fetchStats, fetchUsers, fetchReports, fetchHealth, fetchFeedback]);

  const showAlert = (message, type = 'success') => {
    setAlert({ message, type });
    setTimeout(() => setAlert(null), 5000);
  };

  // ── Actions ──────────────────────────────────────────────────────────────────

  const handleDeleteFeedback = async (feedback) => {
    try {
      await adminService.deleteFeedback(feedback._id);
      showAlert('Feedback record successfully removed.');
      fetchFeedback();
    } catch (err) {
      showAlert(err.message || 'Failed to delete feedback record.', 'error');
    } finally {
      setConfirmModal({ isOpen: false, type: null, data: null });
    }
  };

  const handleDeleteUser = async (targetUser) => {
    try {
      await adminService.deleteUser(targetUser._id);
      showAlert(`User account for ${targetUser.email} has been permanently deleted.`);
      fetchUsers();
      fetchStats();
      fetchReports();
    } catch (err) {
      showAlert(err.message || 'Failed to delete user account.', 'error');
    } finally {
      setConfirmModal({ isOpen: false, type: null, data: null });
    }
  };

  const handleDeleteReport = async (report) => {
    try {
      await adminService.deleteReport(report._id);
      showAlert(`Report "${report.originalFilename}" has been permanently removed.`);
      fetchReports();
      fetchStats();
    } catch (err) {
      showAlert(err.message || 'Failed to delete report.', 'error');
    } finally {
      setConfirmModal({ isOpen: false, type: null, data: null });
    }
  };

  return (
    <div className="admin-page">
      <div className="container">
        {/* ── Top Header ──────────────────────────────────────────────────────── */}
        <header className="admin-header">
          <div className="admin-header__content">
            <div className="admin-header__title-group">
              <span className="admin-header__badge">
                <ShieldCheck size={14} />
                Administrator Portal
              </span>
              <h1 className="admin-header__title">Platform Governance</h1>
              <p className="admin-header__subtitle">
                Inspect AI operations, manage user accounts, review clinical reports audit logs, and monitor system health.
              </p>
            </div>

            <div className="admin-header__actions">
              <button
                type="button"
                className="admin-header__btn"
                onClick={refreshAll}
                disabled={refreshing}
                title="Refresh platform statistics"
              >
                <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
                <span>{refreshing ? 'Refreshing...' : 'Sync Telemetry'}</span>
              </button>
            </div>
          </div>
        </header>

        {/* ── Alerts Banner ───────────────────────────────────────────────────── */}
        {alert && (
          <div className={`admin-alert admin-alert--${alert.type}`} role="alert">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {alert.type === 'success' ? <CheckCircle size={18} /> : <AlertTriangle size={18} />}
              <span>{alert.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setAlert(null)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit' }}
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* ── Tabs Navigation ─────────────────────────────────────────────────── */}
        <nav className="admin-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'overview'}
            className={`admin-tab${activeTab === 'overview' ? ' admin-tab--active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            <Activity size={18} />
            Overview & Analytics
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'users'}
            className={`admin-tab${activeTab === 'users' ? ' admin-tab--active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            <Users size={18} />
            User Governance
            <span className="admin-tab__pill">{stats?.users?.total ?? usersData.pagination.total}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'reports'}
            className={`admin-tab${activeTab === 'reports' ? ' admin-tab--active' : ''}`}
            onClick={() => setActiveTab('reports')}
          >
            <FileText size={18} />
            Reports Audit
            <span className="admin-tab__pill">{stats?.reports?.total ?? reportsData.pagination.total}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'feedback'}
            className={`admin-tab${activeTab === 'feedback' ? ' admin-tab--active' : ''}`}
            onClick={() => setActiveTab('feedback')}
          >
            <MessageSquareHeart size={18} />
            Patient Feedback
            <span className="admin-tab__pill">{feedbackData.pagination?.total || 0}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'diagnostics'}
            className={`admin-tab${activeTab === 'diagnostics' ? ' admin-tab--active' : ''}`}
            onClick={() => setActiveTab('diagnostics')}
          >
            <Server size={18} />
            System & AI Health
          </button>
        </nav>

        {/* ══════════════════════════════════════════════════════════════════════
            TAB 1: OVERVIEW & ANALYTICS
        ══════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'overview' && (
          <section aria-label="Platform Overview">
            {/* KPI Cards Grid */}
            <div className="admin-stats-grid">
              <div className="admin-stat-card">
                <div className="admin-stat-card__icon admin-stat-card__icon--emerald">
                  <Users size={24} />
                </div>
                <div className="admin-stat-card__body">
                  <span className="admin-stat-card__label">Total Users</span>
                  <span className="admin-stat-card__value">{stats?.users?.total ?? 0}</span>
                  <span className="admin-stat-card__meta">
                    {stats?.users?.admins ?? 0} Admins · {stats?.users?.regular ?? 0} Patients
                  </span>
                </div>
              </div>

              <div className="admin-stat-card">
                <div className="admin-stat-card__icon admin-stat-card__icon--blue">
                  <FileText size={24} />
                </div>
                <div className="admin-stat-card__body">
                  <span className="admin-stat-card__label">Reports Analyzed</span>
                  <span className="admin-stat-card__value">{stats?.reports?.total ?? 0}</span>
                  <span className="admin-stat-card__meta">
                    {stats?.reports?.completionRate ?? 100}% AI success rate
                  </span>
                </div>
              </div>

              <div className="admin-stat-card">
                <div className="admin-stat-card__icon admin-stat-card__icon--purple">
                  <MessageSquare size={24} />
                </div>
                <div className="admin-stat-card__body">
                  <span className="admin-stat-card__label">Conversations</span>
                  <span className="admin-stat-card__value">{stats?.chats?.totalSessions ?? 0}</span>
                  <span className="admin-stat-card__meta">
                    {stats?.chats?.totalMessages ?? 0} total messages
                  </span>
                </div>
              </div>

              <div className="admin-stat-card">
                <div className="admin-stat-card__icon admin-stat-card__icon--rose">
                  <MessageSquareHeart size={24} />
                </div>
                <div className="admin-stat-card__body">
                  <span className="admin-stat-card__label">Patient Feedback</span>
                  <span className="admin-stat-card__value">
                    ⭐ {feedbackData.metrics?.averageRating ? feedbackData.metrics.averageRating.toFixed(1) : '5.0'}
                  </span>
                  <span className="admin-stat-card__meta">
                    {feedbackData.pagination?.total || 0} reviews recorded
                  </span>
                </div>
              </div>

              <div className="admin-stat-card">
                <div className="admin-stat-card__icon admin-stat-card__icon--amber">
                  <Sparkles size={24} />
                </div>
                <div className="admin-stat-card__body">
                  <span className="admin-stat-card__label">AI Engine</span>
                  <span className="admin-stat-card__value" style={{ fontSize: '1.25rem', marginTop: '4px' }}>
                    {stats?.aiService?.model || 'gemini-3.5-flash-lite'}
                  </span>
                  <span className="admin-stat-card__meta">
                    Status: <strong style={{ color: stats?.aiService?.status === 'operational' ? 'var(--color-success-text)' : 'var(--color-warning-text)' }}>
                      {stats?.aiService?.status === 'operational' ? 'Operational' : 'Key Unconfigured'}
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Visual Analytics */}
            <div className="admin-analytics-grid">
              {/* Reports Pipeline Breakdown */}
              <div className="admin-panel">
                <div className="admin-panel__header">
                  <h2 className="admin-panel__title">
                    <FileText size={18} color="var(--color-primary)" />
                    Report Processing Pipeline
                  </h2>
                  <span className="admin-badge admin-badge--completed">
                    {stats?.reports?.completionRate ?? 100}% Completed
                  </span>
                </div>

                <div className="admin-progress-item">
                  <div className="admin-progress-item__header">
                    <span>Completed & Analyzed</span>
                    <strong>{stats?.reports?.byStatus?.completed ?? 0}</strong>
                  </div>
                  <div className="admin-progress-bar">
                    <div
                      className="admin-progress-bar__fill admin-progress-bar__fill--success"
                      style={{
                        width: `${stats?.reports?.total ? ((stats.reports.byStatus.completed / stats.reports.total) * 100) : 0}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="admin-progress-item">
                  <div className="admin-progress-item__header">
                    <span>Uploaded / Queued</span>
                    <strong>{stats?.reports?.byStatus?.uploaded ?? 0}</strong>
                  </div>
                  <div className="admin-progress-bar">
                    <div
                      className="admin-progress-bar__fill admin-progress-bar__fill--info"
                      style={{
                        width: `${stats?.reports?.total ? ((stats.reports.byStatus.uploaded / stats.reports.total) * 100) : 0}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="admin-progress-item">
                  <div className="admin-progress-item__header">
                    <span>In AI Processing</span>
                    <strong>{stats?.reports?.byStatus?.processing ?? 0}</strong>
                  </div>
                  <div className="admin-progress-bar">
                    <div
                      className="admin-progress-bar__fill admin-progress-bar__fill--warning"
                      style={{
                        width: `${stats?.reports?.total ? ((stats.reports.byStatus.processing / stats.reports.total) * 100) : 0}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="admin-progress-item">
                  <div className="admin-progress-item__header">
                    <span>Extraction Failures</span>
                    <strong>{stats?.reports?.byStatus?.failed ?? 0}</strong>
                  </div>
                  <div className="admin-progress-bar">
                    <div
                      className="admin-progress-bar__fill admin-progress-bar__fill--error"
                      style={{
                        width: `${stats?.reports?.total ? ((stats.reports.byStatus.failed / stats.reports.total) * 100) : 0}%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* System Architecture Overview */}
              <div className="admin-panel">
                <div className="admin-panel__header">
                  <h2 className="admin-panel__title">
                    <Database size={18} color="var(--color-primary)" />
                    System Telemetry
                  </h2>
                  <span className={`admin-badge ${stats?.system?.databaseConnected ? 'admin-badge--completed' : 'admin-badge--processing'}`}>
                    {stats?.system?.databaseConnected ? 'MongoDB Live' : 'Dev Memory Store'}
                  </span>
                </div>

                <div className="admin-diag-list">
                  <div className="admin-diag-row">
                    <span className="admin-diag-label">Runtime Mode:</span>
                    <span className="admin-diag-val">{stats?.system?.mode || 'development'}</span>
                  </div>
                  <div className="admin-diag-row">
                    <span className="admin-diag-label">Process Uptime:</span>
                    <span className="admin-diag-val">
                      {Math.floor((stats?.system?.uptimeSeconds || 0) / 60)} minutes
                    </span>
                  </div>
                  <div className="admin-diag-row">
                    <span className="admin-diag-label">Heap Memory Used:</span>
                    <span className="admin-diag-val">{stats?.system?.memoryUsed || '0 MB'}</span>
                  </div>
                  <div className="admin-diag-row">
                    <span className="admin-diag-label">Node.js Version:</span>
                    <span className="admin-diag-val">{stats?.system?.nodeVersion || 'N/A'}</span>
                  </div>
                  <div className="admin-diag-row">
                    <span className="admin-diag-label">New Accounts (Last 7d):</span>
                    <span className="admin-diag-val">{stats?.users?.newLast7Days ?? 0}</span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ══════════════════════════════════════════════════════════════════════
            TAB 2: USER GOVERNANCE
        ══════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'users' && (
          <section aria-label="User Governance">
            {/* Toolbar */}
            <div className="admin-toolbar">
              <div className="admin-search-box">
                <Search size={16} color="var(--color-text-muted)" />
                <input
                  type="text"
                  placeholder="Search user email or display name..."
                  value={userSearch}
                  onChange={(e) => {
                    setUserSearch(e.target.value);
                    setUsersPage(1);
                  }}
                />
                {userSearch && (
                  <button
                    type="button"
                    onClick={() => setUserSearch('')}
                    style={{ background: 'none', border: 'none', cursor: 'pointer' }}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              <div className="admin-filter-group">
                <Filter size={16} color="var(--color-text-muted)" />
                <select
                  className="admin-select"
                  value={userRoleFilter}
                  onChange={(e) => {
                    setUserRoleFilter(e.target.value);
                    setUsersPage(1);
                  }}
                  aria-label="Filter by user role"
                >
                  <option value="">All Roles</option>
                  <option value="admin">Administrators</option>
                  <option value="user">Regular Users</option>
                </select>
              </div>
            </div>

            {/* Users Table */}
            <div className="admin-table-container">
              <div className="admin-table-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>User Account</th>
                      <th>Role</th>
                      <th>Provider</th>
                      <th>Reports</th>
                      <th>Chats</th>
                      <th>Joined Date</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usersData.users.length === 0 ? (
                      <tr>
                        <td colSpan="7" style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-muted)' }}>
                          No users found matching your filters.
                        </td>
                      </tr>
                    ) : (
                      usersData.users.map((u) => {
                        const isSelf = u._id === currentAdmin?.userId;
                        return (
                          <tr key={u._id}>
                            <td>
                              <div className="admin-user-cell">
                                <div className="admin-user-avatar">
                                  {u.displayName?.[0]?.toUpperCase() || u.email[0].toUpperCase()}
                                </div>
                                <div className="admin-user-details">
                                  <span className="admin-user-name">
                                    {u.displayName || 'Unnamed User'}
                                    {isSelf && (
                                      <span
                                        style={{
                                          marginLeft: '6px',
                                          fontSize: '0.7rem',
                                          padding: '1px 6px',
                                          borderRadius: '4px',
                                          background: 'rgba(59, 130, 246, 0.12)',
                                          color: 'var(--color-primary)',
                                          border: '1px solid rgba(59, 130, 246, 0.25)',
                                          fontWeight: '600',
                                        }}
                                      >
                                        You
                                      </span>
                                    )}
                                  </span>
                                  <span className="admin-user-email">{u.email}</span>
                                </div>
                              </div>
                            </td>
                            <td>
                              <span className={`admin-badge admin-badge--${u.role}`}>
                                {u.role === 'admin' ? <ShieldCheck size={12} /> : <Users size={12} />}
                                {u.role}
                              </span>
                            </td>
                            <td>
                              <span style={{ textTransform: 'capitalize', fontSize: '0.85rem' }}>
                                {u.authProvider}
                              </span>
                            </td>
                            <td>
                              <strong>{u.reportCount ?? 0}</strong>
                            </td>
                            <td>
                              <strong>{u.chatCount ?? 0}</strong>
                            </td>
                            <td>
                              {new Date(u.createdAt).toLocaleDateString(undefined, {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                              })}
                            </td>
                            <td style={{ textAlign: 'right' }}>
                              <div style={{ display: 'inline-flex', gap: '8px' }}>
                                <button
                                  type="button"
                                  className="admin-action-btn admin-action-btn--danger"
                                  disabled={isSelf}
                                  title={isSelf ? 'Cannot delete own account' : 'Delete user account'}
                                  onClick={() =>
                                    setConfirmModal({
                                      isOpen: true,
                                      type: 'deleteUser',
                                      data: u,
                                    })
                                  }
                                >
                                  <Trash2 size={13} />
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {usersData.pagination.pages > 1 && (
                <div className="admin-pagination">
                  <span>
                    Showing page {usersData.pagination.page} of {usersData.pagination.pages} ({usersData.pagination.total} users)
                  </span>
                  <div className="admin-pagination__buttons">
                    <button
                      type="button"
                      className="btn btn-secondary btn--sm"
                      disabled={usersPage <= 1}
                      onClick={() => setUsersPage((p) => Math.max(1, p - 1))}
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn--sm"
                      disabled={usersPage >= usersData.pagination.pages}
                      onClick={() => setUsersPage((p) => p + 1)}
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* ══════════════════════════════════════════════════════════════════════
            TAB 3: REPORTS AUDIT & CONTENT MODERATION
        ══════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'reports' && (
          <section aria-label="Reports Audit">
            {/* Toolbar */}
            <div className="admin-toolbar">
              <div className="admin-search-box">
                <Search size={16} color="var(--color-text-muted)" />
                <input
                  type="text"
                  placeholder="Search by file name or document..."
                  value={reportSearch}
                  onChange={(e) => {
                    setReportSearch(e.target.value);
                    setReportsPage(1);
                  }}
                />
                {reportSearch && (
                  <button
                    type="button"
                    onClick={() => setReportSearch('')}
                    style={{ background: 'none', border: 'none', cursor: 'pointer' }}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              <div className="admin-filter-group">
                <Filter size={16} color="var(--color-text-muted)" />
                <select
                  className="admin-select"
                  value={reportStatusFilter}
                  onChange={(e) => {
                    setReportStatusFilter(e.target.value);
                    setReportsPage(1);
                  }}
                  aria-label="Filter by processing status"
                >
                  <option value="">All Statuses</option>
                  <option value="completed">Completed</option>
                  <option value="uploaded">Uploaded</option>
                  <option value="processing">Processing</option>
                  <option value="failed">Failed</option>
                </select>
              </div>
            </div>

            {/* Reports Table */}
            <div className="admin-table-container">
              <div className="admin-table-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Document</th>
                      <th>Owner</th>
                      <th>Status</th>
                      <th>File Size</th>
                      <th>Biomarkers Extracted</th>
                      <th>Uploaded At</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportsData.reports.length === 0 ? (
                      <tr>
                        <td colSpan="7" style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-muted)' }}>
                          No clinical reports found matching your criteria.
                        </td>
                      </tr>
                    ) : (
                      reportsData.reports.map((r) => (
                        <tr key={r._id}>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <FileText size={18} color="var(--color-primary)" />
                              <span style={{ fontWeight: 600 }}>{r.originalFilename}</span>
                            </div>
                          </td>
                          <td>
                            <div className="admin-user-details">
                              <span style={{ fontWeight: 500 }}>{r.owner?.displayName || 'User'}</span>
                              <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                                {r.owner?.email || 'N/A'}
                              </span>
                            </div>
                          </td>
                          <td>
                            <span className={`admin-badge admin-badge--${r.processingStatus}`}>
                              {r.processingStatus}
                            </span>
                          </td>
                          <td>{r.formattedSize || '—'}</td>
                          <td>
                            <span style={{ fontWeight: 600 }}>
                              {r.valuesCount} measurements / {r.findingsCount} findings
                            </span>
                          </td>
                          <td>
                            {new Date(r.uploadedAt).toLocaleDateString(undefined, {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <button
                              type="button"
                              className="admin-action-btn admin-action-btn--danger"
                              title="Delete report and associated chat logs"
                              onClick={() =>
                                setConfirmModal({
                                  isOpen: true,
                                  type: 'deleteReport',
                                  data: r,
                                })
                              }
                            >
                              <Trash2 size={13} />
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {reportsData.pagination.pages > 1 && (
                <div className="admin-pagination">
                  <span>
                    Showing page {reportsData.pagination.page} of {reportsData.pagination.pages} ({reportsData.pagination.total} reports)
                  </span>
                  <div className="admin-pagination__buttons">
                    <button
                      type="button"
                      className="btn btn-secondary btn--sm"
                      disabled={reportsPage <= 1}
                      onClick={() => setReportsPage((p) => Math.max(1, p - 1))}
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn--sm"
                      disabled={reportsPage >= reportsData.pagination.pages}
                      onClick={() => setReportsPage((p) => p + 1)}
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* ══════════════════════════════════════════════════════════════════════
            TAB: PATIENT & VISITOR FEEDBACK
        ══════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'feedback' && (
          <section aria-label="Patient Feedback Management">
            {/* Filter Toolbar */}
            <div className="admin-toolbar">
              <div className="admin-search-box">
                <Search size={16} color="var(--color-text-muted)" />
                <input
                  type="text"
                  placeholder="Filter feedback message, user name, or email..."
                  value={feedbackSearch}
                  onChange={(e) => setFeedbackSearch(e.target.value)}
                  className="admin-search-input"
                  aria-label="Search feedback"
                />
                {feedbackSearch && (
                  <button
                    type="button"
                    onClick={() => setFeedbackSearch('')}
                    style={{ background: 'none', border: 'none', cursor: 'pointer' }}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              <div className="admin-filter-group">
                <Filter size={16} color="var(--color-text-muted)" />
                <select
                  className="admin-select"
                  value={feedbackCategoryFilter}
                  onChange={(e) => {
                    setFeedbackCategoryFilter(e.target.value);
                    setFeedbackPage(1);
                  }}
                  aria-label="Filter by feedback category"
                >
                  <option value="">All Categories</option>
                  <option value="3d_anatomy">🔬 3D Anatomy &amp; Organs</option>
                  <option value="spine_scan">🦴 Orthopedic Spine Scan</option>
                  <option value="report_analysis">📊 Report Extraction</option>
                  <option value="ai_accuracy">🤖 AI Explanations &amp; Speech</option>
                  <option value="feature_request">💡 Feature Suggestions</option>
                  <option value="bug_report">🐞 Bug / Issue Reports</option>
                  <option value="general">✨ General Experience</option>
                </select>
              </div>

              <div className="admin-filter-group">
                <Star size={16} color="var(--color-primary)" />
                <select
                  className="admin-select"
                  value={feedbackRatingFilter}
                  onChange={(e) => {
                    setFeedbackRatingFilter(e.target.value);
                    setFeedbackPage(1);
                  }}
                  aria-label="Filter by star rating"
                >
                  <option value="">All Ratings</option>
                  <option value="5">⭐⭐⭐⭐⭐ 5 Stars</option>
                  <option value="4">⭐⭐⭐⭐ 4 Stars</option>
                  <option value="3">⭐⭐⭐ 3 Stars</option>
                  <option value="2">⭐⭐ 2 Stars</option>
                  <option value="1">⭐ 1 Star</option>
                </select>
              </div>
            </div>

            {/* Summary Metrics Banner */}
            <div className="admin-feedback-metrics-strip">
              <div className="metric-pill">
                <span className="metric-label">Average Patient Rating:</span>
                <span className="metric-val text-cyan">
                  ⭐ {feedbackData.metrics?.averageRating ? feedbackData.metrics.averageRating.toFixed(2) : '5.00'} / 5.0
                </span>
              </div>
              <div className="metric-pill">
                <span className="metric-label">Total Submissions:</span>
                <span className="metric-val">{feedbackData.pagination?.total || 0}</span>
              </div>
            </div>

            {/* Feedback Table */}
            <div className="admin-table-container">
              <div className="admin-table-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th style={{ width: '180px' }}>User / Patient</th>
                      <th style={{ width: '130px' }}>Rating</th>
                      <th style={{ width: '160px' }}>Category</th>
                      <th>Feedback Message</th>
                      <th style={{ width: '180px' }}>Context &amp; Source</th>
                      <th style={{ width: '120px' }}>Date</th>
                      <th style={{ textAlign: 'right', width: '90px' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {feedbackData.feedbacks
                      .filter((fb) => {
                        if (!feedbackSearch) return true;
                        const term = feedbackSearch.toLowerCase();
                        return (
                          (fb.name || '').toLowerCase().includes(term) ||
                          (fb.email || '').toLowerCase().includes(term) ||
                          (fb.message || '').toLowerCase().includes(term) ||
                          (fb.context || '').toLowerCase().includes(term)
                        );
                      })
                      .map((fb) => (
                        <tr key={fb._id}>
                          <td>
                            <div className="admin-user-cell">
                              <div className="admin-user-avatar feedback-avatar">
                                {fb.name?.[0]?.toUpperCase() || fb.email?.[0]?.toUpperCase() || 'P'}
                              </div>
                              <div className="admin-user-details">
                                <span className="admin-user-name">{fb.name || 'Anonymous Patient'}</span>
                                <span className="admin-user-email">{fb.email || 'Guest Visitor'}</span>
                              </div>
                            </div>
                          </td>
                          <td>
                            <div className="admin-stars-display" title={`${fb.rating} of 5 stars`}>
                              {[...Array(5)].map((_, i) => (
                                <Star
                                  key={i}
                                  size={13}
                                  fill={i < fb.rating ? '#bc269b' : 'transparent'}
                                  color={i < fb.rating ? '#bc269b' : '#c9c5d6'}
                                />
                              ))}
                              <span className="stars-num-tag">{fb.rating}.0</span>
                            </div>
                          </td>
                          <td>
                            <span className={`admin-badge badge-category-${fb.category || 'general'}`}>
                              {fb.category === '3d_anatomy'
                                ? '🔬 3D Anatomy'
                                : fb.category === 'spine_scan'
                                ? '🦴 Spine Scan'
                                : fb.category === 'report_analysis'
                                ? '📊 Report Analysis'
                                : fb.category === 'ai_accuracy'
                                ? '🤖 AI Explanations'
                                : fb.category === 'feature_request'
                                ? '💡 Suggestion'
                                : fb.category === 'bug_report'
                                ? '🐞 Bug Report'
                                : '✨ General'}
                            </span>
                          </td>
                          <td>
                            <div className="admin-feedback-msg-cell">
                              <p className="admin-feedback-msg-text">{fb.message}</p>
                            </div>
                          </td>
                          <td>
                            {fb.context ? (
                              <span className="admin-context-tag" title={fb.context}>
                                {fb.context}
                              </span>
                            ) : (
                              <span style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>—</span>
                            )}
                          </td>
                          <td style={{ fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                            {new Date(fb.createdAt).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <button
                              type="button"
                              className="admin-action-btn admin-action-btn--danger"
                              title="Delete this feedback record"
                              onClick={() =>
                                setConfirmModal({
                                  isOpen: true,
                                  type: 'deleteFeedback',
                                  data: fb,
                                })
                              }
                            >
                              <Trash2 size={13} />
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    {feedbackData.feedbacks.length === 0 && (
                      <tr>
                        <td colSpan="7" style={{ textAlign: 'center', padding: '3.5rem', color: 'var(--color-text-muted)' }}>
                          No patient feedback submissions recorded yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Feedback Pagination */}
              {feedbackData.pagination.pages > 1 && (
                <div className="admin-pagination">
                  <span>
                    Showing page {feedbackData.pagination.page} of {feedbackData.pagination.pages} ({feedbackData.pagination.total} submissions)
                  </span>
                  <div className="admin-pagination__buttons">
                    <button
                      type="button"
                      className="btn btn-secondary btn--sm"
                      disabled={feedbackPage <= 1}
                      onClick={() => setFeedbackPage((p) => Math.max(1, p - 1))}
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn--sm"
                      disabled={feedbackPage >= feedbackData.pagination.pages}
                      onClick={() => setFeedbackPage((p) => p + 1)}
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* ══════════════════════════════════════════════════════════════════════
            TAB 4: SYSTEM & AI HEALTH
        ══════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'diagnostics' && (
          <section aria-label="System Diagnostics">
            <div className="admin-diag-grid">
              {/* Server Engine */}
              <div className="admin-diag-card">
                <h2 className="admin-diag-card__title">
                  <Cpu size={18} color="var(--color-primary)" />
                  API Server Runtime
                </h2>
                <div className="admin-diag-list">
                  <div className="admin-diag-row">
                    <span className="admin-diag-label">Server Status:</span>
                    <span className="admin-diag-val" style={{ color: 'var(--color-success)' }}>
                      ● Online & Healthy
                    </span>
                  </div>
                  <div className="admin-diag-row">
                    <span className="admin-diag-label">Environment:</span>
                    <span className="admin-diag-val">{healthData?.server?.environment || 'development'}</span>
                  </div>
                  <div className="admin-diag-row">
                    <span className="admin-diag-label">Node Runtime:</span>
                    <span className="admin-diag-val">{healthData?.server?.nodeVersion || 'N/A'}</span>
                  </div>
                  <div className="admin-diag-row">
                    <span className="admin-diag-label">Architecture:</span>
                    <span className="admin-diag-val">
                      {healthData?.server?.platform} ({healthData?.server?.architecture})
                    </span>
                  </div>
                  <div className="admin-diag-row">
                    <span className="admin-diag-label">Uptime:</span>
                    <span className="admin-diag-val">{healthData?.server?.uptimeFormatted || '0 min'}</span>
                  </div>
                </div>
              </div>

              {/* Database Layer */}
              <div className="admin-diag-card">
                <h2 className="admin-diag-card__title">
                  <Database size={18} color="var(--color-primary)" />
                  MongoDB Storage Layer
                </h2>
                <div className="admin-diag-list">
                  <div className="admin-diag-row">
                    <span className="admin-diag-label">Driver:</span>
                    <span className="admin-diag-val">{healthData?.database?.driver || 'Mongoose'}</span>
                  </div>
                  <div className="admin-diag-row">
                    <span className="admin-diag-label">Connection State:</span>
                    <span
                      className="admin-diag-val"
                      style={{
                        color: healthData?.database?.connected ? 'var(--color-success-text)' : 'var(--color-warning-text)',
                      }}
                    >
                      {healthData?.database?.connected ? 'Connected' : 'In-Memory Fallback'}
                    </span>
                  </div>
                  <div className="admin-diag-row">
                    <span className="admin-diag-label">Database Host:</span>
                    <span className="admin-diag-val">{healthData?.database?.host || 'localhost'}</span>
                  </div>
                  <div className="admin-diag-row">
                    <span className="admin-diag-label">Database Name:</span>
                    <span className="admin-diag-val">{healthData?.database?.name || 'mediguide'}</span>
                  </div>
                </div>
              </div>

              {/* Gemini AI Engine */}
              <div className="admin-diag-card">
                <h2 className="admin-diag-card__title">
                  <Sparkles size={18} color="var(--color-primary)" />
                  Google Gemini Integration
                </h2>
                <div className="admin-diag-list">
                  <div className="admin-diag-row">
                    <span className="admin-diag-label">SDK:</span>
                    <span className="admin-diag-val">{healthData?.aiEngine?.sdk || '@google/genai'}</span>
                  </div>
                  <div className="admin-diag-row">
                    <span className="admin-diag-label">Configured Model:</span>
                    <span className="admin-diag-val">
                      {healthData?.aiEngine?.configuredModel || 'gemini-3.5-flash-lite'}
                    </span>
                  </div>
                  <div className="admin-diag-row">
                    <span className="admin-diag-label">API Key Configured:</span>
                    <span
                      className="admin-diag-val"
                      style={{
                        color: healthData?.aiEngine?.apiKeyPresent ? 'var(--color-success-text)' : 'var(--color-error-text)',
                      }}
                    >
                      {healthData?.aiEngine?.apiKeyPresent ? 'Configured & Verified' : 'Missing in .env'}
                    </span>
                  </div>
                  <div className="admin-diag-row">
                    <span className="admin-diag-label">Rate Limiter:</span>
                    <span className="admin-diag-val">Active (Adaptive Backoff)</span>
                  </div>
                </div>
              </div>

              {/* Server Memory Profile */}
              <div className="admin-diag-card">
                <h2 className="admin-diag-card__title">
                  <Clock size={18} color="var(--color-primary)" />
                  Memory & Resource Profile
                </h2>
                <div className="admin-diag-list">
                  <div className="admin-diag-row">
                    <span className="admin-diag-label">Heap Memory Used:</span>
                    <span className="admin-diag-val">{healthData?.memory?.heapUsed || '0 MB'}</span>
                  </div>
                  <div className="admin-diag-row">
                    <span className="admin-diag-label">Heap Total:</span>
                    <span className="admin-diag-val">{healthData?.memory?.heapTotal || '0 MB'}</span>
                  </div>
                  <div className="admin-diag-row">
                    <span className="admin-diag-label">Resident Set (RSS):</span>
                    <span className="admin-diag-val">{healthData?.memory?.rss || '0 MB'}</span>
                  </div>
                  <div className="admin-diag-row">
                    <span className="admin-diag-label">Diagnostic Timestamp:</span>
                    <span className="admin-diag-val" style={{ fontSize: '0.75rem' }}>
                      {new Date(healthData?.timestamp || Date.now()).toLocaleTimeString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ── Confirmation Modal ──────────────────────────────────────────────── */}
        {confirmModal.isOpen && (
          <div className="admin-modal-overlay" onClick={() => setConfirmModal({ isOpen: false, type: null, data: null })}>
            <div className="admin-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
              {confirmModal.type === 'deleteFeedback' && (
                <>
                  <div className="admin-modal__icon-wrap admin-modal__icon-wrap--danger">
                    <Trash2 size={24} />
                  </div>
                  <h3 className="admin-modal__title">Delete Feedback Record</h3>
                  <p className="admin-modal__text">
                    Are you sure you want to permanently delete this feedback submission from{' '}
                    <strong>{confirmModal.data?.name || confirmModal.data?.email || 'Anonymous Patient'}</strong>?
                    This action cannot be undone.
                  </p>
                  <div className="admin-modal__actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn--sm"
                      onClick={() => setConfirmModal({ isOpen: false, type: null, data: null })}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn--sm"
                      style={{ backgroundColor: 'var(--color-error)', borderColor: 'var(--color-error)' }}
                      onClick={() => handleDeleteFeedback(confirmModal.data)}
                    >
                      Delete Feedback
                    </button>
                  </div>
                </>
              )}

              {confirmModal.type === 'deleteUser' && (
                <>
                  <div className="admin-modal__icon-wrap admin-modal__icon-wrap--danger">
                    <Trash2 size={24} />
                  </div>
                  <h3 className="admin-modal__title">Delete User Account</h3>
                  <p className="admin-modal__text">
                    Are you sure you want to permanently delete the account for{' '}
                    <strong>{confirmModal.data?.email}</strong>? All associated clinical reports,
                    extracted measurements, and chat conversations will be immediately purged. This action cannot be undone.
                  </p>
                  <div className="admin-modal__actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn--sm"
                      onClick={() => setConfirmModal({ isOpen: false, type: null, data: null })}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn--sm"
                      style={{ backgroundColor: 'var(--color-error)', borderColor: 'var(--color-error)' }}
                      onClick={() => handleDeleteUser(confirmModal.data)}
                    >
                      Delete User Permanently
                    </button>
                  </div>
                </>
              )}

              {confirmModal.type === 'deleteReport' && (
                <>
                  <div className="admin-modal__icon-wrap admin-modal__icon-wrap--danger">
                    <Trash2 size={24} />
                  </div>
                  <h3 className="admin-modal__title">Delete Clinical Report</h3>
                  <p className="admin-modal__text">
                    Are you sure you want to delete report{' '}
                    <strong>"{confirmModal.data?.originalFilename}"</strong> belonging to{' '}
                    <strong>{confirmModal.data?.owner?.email}</strong>? All AI extracted values and grounded chat dialogues tied to this document will be erased.
                  </p>
                  <div className="admin-modal__actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn--sm"
                      onClick={() => setConfirmModal({ isOpen: false, type: null, data: null })}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn--sm"
                      style={{ backgroundColor: 'var(--color-error)', borderColor: 'var(--color-error)' }}
                      onClick={() => handleDeleteReport(confirmModal.data)}
                    >
                      Delete Report
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
