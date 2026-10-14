/**
 * MediGuide AI — Navbar
 *
 * Sticky public navigation header with reactive authentication awareness.
 * Shows login/register links for guests and dashboard/sign-out for authenticated users.
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Stethoscope, Menu, X, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import './Navbar.css';

const NAV_LINKS = [
  { label: 'How it works', href: '/#how-it-works' },
  { label: 'Features', href: '/#features' },
  { label: 'FAQ', href: '/#faq' },
];

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const navRef = useRef(null);
  const toggleRef = useRef(null);
  const location = useLocation();

  const { isAuthenticated, user, logout } = useAuth();

  // Close mobile menu when route changes
  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  // Scrolled state — adds shadow
  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 8);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close on Escape
  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
        toggleRef.current?.focus();
      }
    },
    [isOpen]
  );

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [isOpen]);

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const handleNavLinkClick = () => setIsOpen(false);

  return (
    <header
      ref={navRef}
      className={`navbar${isScrolled ? ' navbar--scrolled' : ''}`}
      role="banner"
    >
      <div className="navbar__inner container">
        {/* ── Brand wordmark ───────────────────────────────────────────── */}
        <Link to="/" className="navbar__brand" aria-label="MediGuide AI — home">
          <span className="navbar__brand-icon" aria-hidden="true">
            <Stethoscope size={20} strokeWidth={2} />
          </span>
          <span className="navbar__brand-name">MediGuide AI</span>
        </Link>

        {/* ── Desktop navigation ───────────────────────────────────────── */}
        <nav className="navbar__nav" aria-label="Main navigation">
          <ul className="navbar__links" role="list">
            {NAV_LINKS.map(({ label, href }) => (
              <li key={href}>
                <a href={href} className="navbar__link">
                  {label}
                </a>
              </li>
            ))}
            {isAuthenticated && (
              <li>
                <Link to="/dashboard" className="navbar__link" style={{ fontWeight: 600 }}>
                  Dashboard
                </Link>
              </li>
            )}
          </ul>
        </nav>

        {/* ── Desktop Actions (Auth-aware) ─────────────────────────────── */}
        <div className="navbar__actions" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {isAuthenticated ? (
            <>
              <Link
                to="/dashboard"
                className="btn btn-secondary btn--sm"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
              >
                <User size={15} />
                <span>{user?.displayName || 'Dashboard'}</span>
              </Link>
              <button
                type="button"
                className="btn btn-text btn--sm"
                onClick={logout}
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-text btn--sm">
                Sign in
              </Link>
              <Link to="/register" className="btn btn-primary btn--sm" id="nav-cta">
                Get started
              </Link>
            </>
          )}
        </div>

        {/* ── Mobile menu toggle ───────────────────────────────────────── */}
        <button
          ref={toggleRef}
          type="button"
          className="navbar__toggle"
          aria-expanded={isOpen}
          aria-controls="mobile-nav"
          aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setIsOpen((prev) => !prev)}
        >
          {isOpen ? (
            <X size={22} strokeWidth={2} aria-hidden="true" />
          ) : (
            <Menu size={22} strokeWidth={2} aria-hidden="true" />
          )}
        </button>
      </div>

      {/* ── Mobile navigation panel ──────────────────────────────────── */}
      <div
        id="mobile-nav"
        className={`navbar__mobile${isOpen ? ' navbar__mobile--open' : ''}`}
        aria-hidden={!isOpen}
        role="navigation"
        aria-label="Mobile navigation"
      >
        <div className="navbar__mobile-inner container">
          <ul className="navbar__mobile-links" role="list">
            {NAV_LINKS.map(({ label, href }) => (
              <li key={href}>
                <a
                  href={href}
                  className="navbar__mobile-link"
                  onClick={handleNavLinkClick}
                  tabIndex={isOpen ? 0 : -1}
                >
                  {label}
                </a>
              </li>
            ))}
            {isAuthenticated && (
              <li>
                <Link
                  to="/dashboard"
                  className="navbar__mobile-link"
                  onClick={handleNavLinkClick}
                  tabIndex={isOpen ? 0 : -1}
                  style={{ fontWeight: 600 }}
                >
                  Dashboard
                </Link>
              </li>
            )}
          </ul>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1rem' }}>
            {isAuthenticated ? (
              <>
                <Link
                  to="/dashboard"
                  className="btn btn-secondary navbar__mobile-cta"
                  onClick={handleNavLinkClick}
                  tabIndex={isOpen ? 0 : -1}
                >
                  My Dashboard ({user?.email})
                </Link>
                <button
                  type="button"
                  className="btn btn-text"
                  onClick={() => {
                    logout();
                    setIsOpen(false);
                  }}
                  tabIndex={isOpen ? 0 : -1}
                  style={{ textAlign: 'center' }}
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="btn btn-secondary navbar__mobile-cta"
                  onClick={handleNavLinkClick}
                  tabIndex={isOpen ? 0 : -1}
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="btn btn-primary navbar__mobile-cta"
                  onClick={handleNavLinkClick}
                  tabIndex={isOpen ? 0 : -1}
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
