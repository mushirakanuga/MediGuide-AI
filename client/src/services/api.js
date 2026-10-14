/**
 * MediGuide AI — Axios API Client
 *
 * Configured with:
 *  - Backend API base URL
 *  - withCredentials: true (enables sending and receiving secure HttpOnly cookies)
 *  - Bearer token fallback interceptor from localStorage
 *  - Global error handling
 */

import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // MANDATORY: Sends & receives HttpOnly session cookies
  timeout: 15000,
});

// Request interceptor: attach bearer token from localStorage as fallback
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('mediguide_token');
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: handle 401s and format error messages
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Extract server message or network fallback
    const message =
      error.response?.data?.message ||
      error.message ||
      'An unexpected error occurred. Please try again.';

    const enhancedError = new Error(message);
    enhancedError.status = error.response?.status;
    enhancedError.data = error.response?.data;
    return Promise.reject(enhancedError);
  }
);

export default api;
