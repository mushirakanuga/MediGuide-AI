/**
 * MediGuide AI — Navbar
 *
 * Sticky, responsive navigation header with:
 *  - MediGuide AI brand & healthcare stethoscope icon
 *  - Multi-page navigation (Home, Features, How It Works, About)
 *  - Reactive authentication state (Dashboard / User menu vs Sign in / Get started)
 *  - Mobile drawer with accessible toggle and escape/outside-click listeners
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Stethoscope, Menu, X, User, LayoutDashboard, LogOut, Sparkles, ShieldCheck, MessageSquareHeart } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import './Navbar.css';

const NAV_LINKS = [
  { label: 'Home', path: '/' },
  { label: 'Features', path: '/features' },
  { label: 'How It Works', path: '/how-it-works' },
];

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const navRef = useRef(null);
  const toggleRef = useRef(null);
  const location = useLocation();

  const { isAuthenticated, isAdmin, user, logout } = useAuth();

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
            <Stethoscope size={20} strokeWidth={2.2} />
          </span>
          <div className="navbar__brand-text">
            <span className="navbar__brand-name">MediGuide AI</span>
            <span className="navbar__brand-tag">Clinical Intelligence</span>
          </div>
        </Link>

        {/* ── Desktop navigation ───────────────────────────────────────── */}
        <nav className="navbar__nav" aria-label="Main navigation">
          <ul className="navbar__links" role="list">
            {NAV_LINKS.map(({ label, path }) => (
              <li key={path}>
                <NavLink
                  to={path}
                  end={path === '/'}
                  className={({ isActive }) =>
                    `navbar__link${isActive ? ' navbar__link--active' : ''}`
                  }
                >
                  {label}
                </NavLink>
              </li>
            ))}
            {isAuthenticated && (
              <li>
                <NavLink
                  to="/dashboard"
                  className={({ isActive }) =>
                    `navbar__link navbar__link--dashboard${isActive ? ' navbar__link--active' : ''}`
                  }
                >
                  <LayoutDashboard size={15} style={{ marginRight: '4px' }} />
                  Dashboard
                </NavLink>
              </li>
            )}
            {isAdmin && (
              <li>
                <NavLink
                  to="/admin"
                  className={({ isActive }) =>
                    `navbar__link navbar__link--admin${isActive ? ' navbar__link--active' : ''}`
                  }
                >
                  <ShieldCheck size={15} style={{ marginRight: '4px' }} />
                  Admin
                </NavLink>
              </li>
            )}
          </ul>
        </nav>

        {/* ── Desktop Actions (Auth-aware) ─────────────────────────────── */}
        <div className="navbar__actions">
          <button
            type="button"
            className="navbar__feedback-btn"
            onClick={() => {
              window.dispatchEvent(
                new CustomEvent('mediguide:open-feedback', {
                  detail: { context: `Header Nav on ${location.pathname}` },
                })
              );
            }}
            title="Share Feedback or Suggestions"
          >
            <MessageSquareHeart size={14} />
            <span>Feedback</span>
          </button>

          {isAuthenticated ? (
            <div className="navbar__user-actions">
              <Link
                to="/dashboard"
                className="btn btn-secondary btn--sm navbar__user-badge"
              >
                <div className="navbar__avatar">
                  <User size={14} />
                </div>
                <span>{user?.displayName || user?.email?.split('@')[0] || 'Dashboard'}</span>
              </Link>
              <button
                type="button"
                className="btn btn-text btn--sm navbar__signout-btn"
                onClick={logout}
                title="Sign out of account"
              >
                <LogOut size={15} />
                <span>Sign out</span>
              </button>
            </div>
          ) : (
            <div className="navbar__guest-actions">
              <Link to="/login" className="btn btn-text btn--sm">
                Sign in
              </Link>
              <Link to="/register" className="btn btn-primary btn--sm" id="nav-cta">
                <Sparkles size={14} style={{ marginRight: '4px' }} />
                Get started
              </Link>
            </div>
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
            {NAV_LINKS.map(({ label, path }) => (
              <li key={path}>
                <NavLink
                  to={path}
                  end={path === '/'}
                  className={({ isActive }) =>
                    `navbar__mobile-link${isActive ? ' navbar__mobile-link--active' : ''}`
                  }
                  onClick={handleNavLinkClick}
                  tabIndex={isOpen ? 0 : -1}
                >
                  {label}
                </NavLink>
              </li>
            ))}
            {isAuthenticated && (
              <li>
                <NavLink
                  to="/dashboard"
                  className={({ isActive }) =>
                    `navbar__mobile-link${isActive ? ' navbar__mobile-link--active' : ''}`
                  }
                  onClick={handleNavLinkClick}
                  tabIndex={isOpen ? 0 : -1}
                >
                  Dashboard
                </NavLink>
              </li>
            )}
            {isAdmin && (
              <li>
                <NavLink
                  to="/admin"
                  className={({ isActive }) =>
                    `navbar__mobile-link${isActive ? ' navbar__mobile-link--active' : ''}`
                  }
                  onClick={handleNavLinkClick}
                  tabIndex={isOpen ? 0 : -1}
                >
                  <ShieldCheck size={16} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                  Admin Portal
                </NavLink>
              </li>
            )}
          </ul>

          <div className="navbar__mobile-actions">
            {isAuthenticated ? (
              <>
                <Link
                  to="/dashboard"
                  className="btn btn-primary navbar__mobile-cta"
                  onClick={handleNavLinkClick}
                  tabIndex={isOpen ? 0 : -1}
                >
                  <LayoutDashboard size={16} />
                  My Dashboard ({user?.email})
                </Link>
                <button
                  type="button"
                  className="btn btn-secondary navbar__mobile-cta"
                  onClick={() => {
                    logout();
                    setIsOpen(false);
                  }}
                  tabIndex={isOpen ? 0 : -1}
                >
                  <LogOut size={16} />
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
                  <Sparkles size={16} />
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
