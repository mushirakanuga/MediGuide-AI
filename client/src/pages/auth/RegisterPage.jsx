/**
 * MediGuide AI — Registration Page
 *
 * Secure signup form with real-time password criteria verification,
 * duplicate detection, and zero-trust data minimization.
 */

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { UserPlus, Eye, EyeOff, AlertCircle, Check, X, Loader2 } from 'lucide-react';
import './AuthPages.css';

export default function RegisterPage() {
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [errorMessage, setErrorMessage] = useState('');

  const { register, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  // Real-time password criteria checks
  const hasLength = password.length >= 8;
  const hasLetter = /[A-Za-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const passwordsMatch = password.length > 0 && password === confirmPassword;

  const validate = () => {
    const errors = {};
    if (!email.trim()) {
      errors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!hasLength || !hasLetter || !hasNumber) {
      errors.password = 'Password does not meet the security requirements.';
    }

    if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!validate()) return;

    setIsSubmitting(true);
    try {
      await register({
        email: email.trim(),
        password,
        displayName: displayName.trim() || undefined,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setErrorMessage(err.message || 'Registration failed. Please check your details and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-icon-badge" aria-hidden="true">
            <UserPlus size={26} strokeWidth={2.2} />
          </div>
          <h1 className="auth-title">Create your account</h1>
          <p className="auth-subtitle">Join MediGuide AI to explore educational health explanations</p>
        </div>

        {errorMessage && (
          <div className="auth-error-banner" role="alert">
            <AlertCircle size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>{errorMessage}</span>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="register-name">
              Full name <span style={{ color: 'var(--color-text-muted)', fontWeight: 400 }}>(optional)</span>
            </label>
            <input
              id="register-name"
              type="text"
              className="form-input"
              placeholder="e.g. Alex Morgan"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              disabled={isSubmitting}
              maxLength={80}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="register-email">
              Email address
            </label>
            <input
              id="register-email"
              type="email"
              className={`form-input ${fieldErrors.email ? 'has-error' : ''}`}
              placeholder="name@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }));
              }}
              disabled={isSubmitting}
              autoComplete="email"
            />
            {fieldErrors.email && <span className="field-error-text">{fieldErrors.email}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="register-password">
              Password
            </label>
            <div className="form-input-wrapper">
              <input
                id="register-password"
                type={showPassword ? 'text' : 'password'}
                className={`form-input ${fieldErrors.password ? 'has-error' : ''}`}
                placeholder="Create a strong password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: '' }));
                }}
                disabled={isSubmitting}
                autoComplete="new-password"
              />
              <button
                type="button"
                className="form-toggle-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {fieldErrors.password && <span className="field-error-text">{fieldErrors.password}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="register-confirm">
              Confirm password
            </label>
            <input
              id="register-confirm"
              type={showPassword ? 'text' : 'password'}
              className={`form-input ${fieldErrors.confirmPassword ? 'has-error' : ''}`}
              placeholder="Re-enter your password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (fieldErrors.confirmPassword) setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }));
              }}
              disabled={isSubmitting}
              autoComplete="new-password"
            />
            {fieldErrors.confirmPassword && (
              <span className="field-error-text">{fieldErrors.confirmPassword}</span>
            )}
          </div>

          {/* Real-time Password Security Criteria */}
          <div className="password-requirements" aria-live="polite">
            <div className="password-requirements-title">Password must contain:</div>
            <div className={`req-item ${hasLength ? 'valid' : ''}`}>
              {hasLength ? <Check size={14} color="var(--color-success)" /> : <span style={{ width: 14 }}>•</span>}
              <span>At least 8 characters</span>
            </div>
            <div className={`req-item ${hasLetter ? 'valid' : ''}`}>
              {hasLetter ? <Check size={14} color="var(--color-success)" /> : <span style={{ width: 14 }}>•</span>}
              <span>At least one letter</span>
            </div>
            <div className={`req-item ${hasNumber ? 'valid' : ''}`}>
              {hasNumber ? <Check size={14} color="var(--color-success)" /> : <span style={{ width: 14 }}>•</span>}
              <span>At least one number</span>
            </div>
            {confirmPassword.length > 0 && (
              <div className={`req-item ${passwordsMatch ? 'valid' : ''}`}>
                {passwordsMatch ? (
                  <Check size={14} color="var(--color-success)" />
                ) : (
                  <X size={14} color="var(--color-error)" />
                )}
                <span>Passwords match</span>
              </div>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-primary auth-submit-btn"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="animate-spin" size={18} />
                Creating account...
              </>
            ) : (
              'Create account'
            )}
          </button>
        </form>

        <div className="auth-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </div>

        <p className="auth-disclaimer-notice">
          By registering, you acknowledge MediGuide AI is an educational prototype and does not provide medical diagnoses.
        </p>
      </div>
    </div>
  );
}
