/**
 * MediGuide AI — Axios API Client
 *
 * A reusable Axios instance pre-configured with:
 *  - The backend base URL (from VITE_API_BASE_URL environment variable)
 *  - JSON content-type header
 *  - A reasonable timeout
 *
 * Usage in components:
 *   import api from '../services/api'
 *   const response = await api.get('/health')
 *
 * IMPORTANT: VITE_ variables are bundled into the frontend build.
 * They are visible to anyone who inspects the page source.
 * Never store secrets, tokens, or credentials here.
 *
 * The homepage does not issue any API requests.
 * This instance is ready for authenticated pages in later steps.
 */

import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
})

/*
 * Request interceptor (placeholder for future auth headers)
 * In Step 3 (authentication), add the JWT token here:
 *
 * api.interceptors.request.use((config) => {
 *   const token = ... // read from secure storage
 *   if (token) config.headers.Authorization = `Bearer ${token}`
 *   return config
 * })
 */

/*
 * Response interceptor (placeholder for error handling)
 * In Step 3+, handle 401 Unauthorized globally here.
 */

export default api
