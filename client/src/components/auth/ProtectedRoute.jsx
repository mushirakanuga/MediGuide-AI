/**
 * MediGuide AI — Protected Route Wrapper
 *
 * Guards authenticated views, redirecting unauthorized users to /login
 * while preserving the attempted URL for seamless post-login redirection.
 */

import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Loader2 } from 'lucide-react';

export default function ProtectedRoute({ children, requiredRole }) {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '60vh',
          gap: '1rem',
          color: 'var(--color-text-secondary)',
        }}
        aria-live="polite"
      >
        <Loader2 className="animate-spin" size={36} color="var(--color-primary)" />
        <p style={{ fontSize: '0.95rem', fontWeight: 500 }}>Verifying secure session...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    // Preserve intended destination path in state
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Enforce role-based permission if required
  if (requiredRole && user.role !== requiredRole) {
    return (
      <div className="container" style={{ padding: '4rem 1rem', textAlign: 'center' }}>
        <h2 style={{ color: 'var(--color-error)', marginBottom: '1rem' }}>Access Restricted</h2>
        <p style={{ color: 'var(--color-text-secondary)', marginBottom: '2rem' }}>
          Your account role ({user.role}) does not have permission to access this area.
        </p>
        <a href="/dashboard" className="btn btn-primary">
          Return to Dashboard
        </a>
      </div>
    );
  }

  return children;
}
