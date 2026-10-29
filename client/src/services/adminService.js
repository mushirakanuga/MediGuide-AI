/**
 * MediGuide AI — Admin Service API Client
 *
 * Provides typed methods for platform administrators to interact with
 * administrative telemetry, user directories, role assignment, and report audits.
 */

import api from './api';

export const adminService = {
  /**
   * Fetch aggregated platform metrics, report breakdowns, and AI status
   * @returns {Promise<Object>}
   */
  async getStats() {
    const response = await api.get('/admin/stats');
    return response.data?.data;
  },

  /**
   * Fetch paginated list of users
   * @param {Object} [params]
   * @param {number} [params.page=1]
   * @param {number} [params.limit=20]
   * @param {string} [params.search]
   * @param {string} [params.role]
   * @returns {Promise<{ users: Array, pagination: Object }>}
   */
  async getUsers(params = {}) {
    const response = await api.get('/admin/users', { params });
    return response.data?.data;
  },

  /**
   * Promote or demote user account role
   * @param {string} userId
   * @param {'user'|'admin'} role
   * @returns {Promise<Object>}
   */
  async updateUserRole(userId, role) {
    const response = await api.patch(`/admin/users/${userId}/role`, { role });
    return response.data;
  },

  /**
   * Delete user account and cascade delete their reports/conversations
   * @param {string} userId
   * @returns {Promise<Object>}
   */
  async deleteUser(userId) {
    const response = await api.delete(`/admin/users/${userId}`);
    return response.data;
  },

  /**
   * Fetch platform-wide medical reports audit log
   * @param {Object} [params]
   * @param {number} [params.page=1]
   * @param {number} [params.limit=20]
   * @param {string} [params.search]
   * @param {string} [params.status]
   * @returns {Promise<{ reports: Array, pagination: Object }>}
   */
  async getReports(params = {}) {
    const response = await api.get('/admin/reports', { params });
    return response.data?.data;
  },

  /**
   * Delete/moderate a medical report from the platform
   * @param {string} reportId
   * @returns {Promise<Object>}
   */
  async deleteReport(reportId) {
    const response = await api.delete(`/admin/reports/${reportId}`);
    return response.data;
  },

  /**
   * Fetch system health diagnostics, database state, and AI engine telemetry
   * @returns {Promise<Object>}
   */
  async getSystemHealth() {
    const response = await api.get('/admin/health');
    return response.data?.data;
  },

  /**
   * Fetch all user feedback submissions with filters & pagination
   * @param {Object} [params]
   * @returns {Promise<{ feedbacks: Array, pagination: Object, metrics: Object }>}
   */
  async getFeedback(params = {}) {
    const response = await api.get('/feedback', { params });
    return response.data?.data;
  },

  /**
   * Delete a feedback submission
   * @param {string} feedbackId
   * @returns {Promise<Object>}
   */
  async deleteFeedback(feedbackId) {
    const response = await api.delete(`/feedback/${feedbackId}`);
    return response.data;
  },
};

export default adminService;
