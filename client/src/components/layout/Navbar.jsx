/**
 * MediGuide AI — Navbar
 *
 * Sticky public navigation header.
 *
 * Features:
 *  - Brand wordmark with icon
 *  - Desktop anchor links (scroll to page sections)
 *  - Single primary CTA
 *  - Mobile hamburger menu with disclosure pattern
 *  - Escape-to-close and outside-click-to-close
 *  - Correct aria-expanded semantics
 *  - Scrolled shadow state via scroll listener
 *  - No dead links — all links are section anchors on the homepage
 */

import { useState, useEffect, useRef, useCallback } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Stethoscope, Menu, X } from 'lucide-react'
import './Navbar.css'

// Navigation links — all are same-page section anchors in Stage 1.
// Replace with <Link to="/page"> when those pages are implemented.
const NAV_LINKS = [
  { label: 'How it works', href: '/#how-it-works' },
  { label: 'Features',     href: '/#features'     },
  { label: 'FAQ',          href: '/#faq'           },
]

export default function Navbar() {
  const [isOpen,     setIsOpen]     = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)
  const navRef    = useRef(null)
  const toggleRef = useRef(null)
  const location  = useLocation()

  // Close mobile menu when route changes
  useEffect(() => {
    setIsOpen(false)
  }, [location.pathname])

  // Scrolled state — adds shadow
  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 8)
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Close on Escape
  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Escape' && isOpen) {
      setIsOpen(false)
      toggleRef.current?.focus()
    }
  }, [isOpen])

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return
    const handleOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('touchstart', handleOutside, { passive: true })
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('touchstart', handleOutside)
    }
  }, [isOpen])

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [isOpen])

  const handleNavLinkClick = () => setIsOpen(false)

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
          </ul>
        </nav>

        {/* ── Desktop CTA ──────────────────────────────────────────────── */}
        <div className="navbar__actions">
          <a
            href="/#get-started"
            className="btn btn-primary btn--sm"
            id="nav-cta"
          >
            Get started
          </a>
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
          {isOpen
            ? <X size={22} strokeWidth={2} aria-hidden="true" />
            : <Menu size={22} strokeWidth={2} aria-hidden="true" />
          }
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
          </ul>
          <a
            href="/#get-started"
            className="btn btn-primary navbar__mobile-cta"
            onClick={handleNavLinkClick}
            tabIndex={isOpen ? 0 : -1}
          >
            Get started
          </a>
        </div>
      </div>
    </header>
  )
}
