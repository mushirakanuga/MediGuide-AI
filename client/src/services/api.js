/**
 * MediGuide AI — Axios API Client
 *
 * Configured with:
 *  - Backend API base URL
 *  - withCredentials: true (enables sending and receiving secure HttpOnly cookies)
 *  - Bearer token fallback interceptor from localStorage
 *  - FormData boundary auto-handling
 *  - Global error handling
 */

import axios from 'axios';

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_BASE_URL ||
    (import.meta.env.PROD ? '/api' : 'http://localhost:5000/api'),
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // MANDATORY: Sends & receives HttpOnly session cookies
  timeout: 60000, // 60s timeout for cold starts & multimodal report processing
});

// Request interceptor: attach bearer token from localStorage and handle FormData boundaries
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('mediguide_token');
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Automatically remove default Content-Type header when sending FormData
    // so the browser sets multipart/form-data with the correct boundary parameter!
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: format error messages while preserving response payload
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
    enhancedError.response = error.response;
    return Promise.reject(enhancedError);
  }
);

export default api;
