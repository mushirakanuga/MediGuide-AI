/**
 * MediGuide AI — Authentication Context & State Provider
 *
 * Provides reactive user identity state, automatic session restoration via
 * HttpOnly cookies on page load, and login/register/logout methods with reconnection resilience.
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  // Check authenticated session on application mount with retry resilience
  const checkAuth = useCallback(async (retryCount = 0) => {
    try {
      setLoading(true);
      const res = await api.get('/auth/me');
      if (res.data?.user) {
        setUser(res.data.user);
      }
    } catch (err) {
      if (err.status === 401) {
        // Explicitly unauthenticated (invalid or expired token)
        setUser(null);
        localStorage.removeItem('mediguide_token');
      } else if (retryCount < 1 && localStorage.getItem('mediguide_token')) {
        // If server had a transient database reconnect or network latency, retry once after 1200ms
        setTimeout(() => {
          checkAuth(retryCount + 1);
        }, 1200);
        return;
      } else {
        console.warn('Session verification warning (transient server hiccup):', err.message);
      }
    } finally {
      if (retryCount >= 0) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  /**
   * Log in user
   * @param {string} email
   * @param {string} password
   */
  const login = async (email, password) => {
    setAuthError(null);
    try {
      const res = await api.post('/auth/login', { email, password });
      const { user: userData, token } = res.data;

      if (token) {
        localStorage.setItem('mediguide_token', token);
      }
      setUser(userData);
      return userData;
    } catch (err) {
      setAuthError(err.message);
      throw err;
    }
  };

  /**
   * Register new user account
   * @param {Object} data
   * @param {string} data.email
   * @param {string} data.password
   * @param {string} [data.displayName]
   */
  const register = async ({ email, password, displayName }) => {
    setAuthError(null);
    try {
      const res = await api.post('/auth/register', { email, password, displayName });
      const { user: userData, token } = res.data;

      if (token) {
        localStorage.setItem('mediguide_token', token);
      }
      setUser(userData);
      return userData;
    } catch (err) {
      setAuthError(err.message);
      throw err;
    }
  };

  /**
   * Log out user
   */
  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (err) {
      console.warn('Logout server notification warning:', err.message);
    } finally {
      setUser(null);
      localStorage.removeItem('mediguide_token');
    }
  };

  const clearError = () => setAuthError(null);

  const value = {
    user,
    loading,
    authError,
    isAuthenticated: Boolean(user),
    isAdmin: user?.role === 'admin',
    login,
    register,
    logout,
    checkAuth,
    clearError,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

/**
 * Custom hook to access authentication context
 */
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
