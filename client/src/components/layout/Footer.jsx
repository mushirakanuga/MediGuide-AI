/**
 * MediGuide AI — Footer
 *
 * Dark-themed healthcare footer with:
 *  - MediGuide AI brand & description
 *  - Multi-page navigation links (Home, Features, How It Works, About, Dashboard)
 *  - Responsible clinical disclaimer
 *  - Copyright and postgraduate project attribution
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { Stethoscope, ShieldCheck, HeartHandshake, ArrowUpRight } from 'lucide-react';
import './Footer.css';

const CURRENT_YEAR = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="footer" role="contentinfo">
      <div className="footer__main container">
        {/* ── Brand column ───────────────────────────────────────── */}
        <div className="footer__brand">
          <Link to="/" className="footer__logo" aria-label="MediGuide AI">
            <span className="footer__logo-icon" aria-hidden="true">
              <Stethoscope size={20} strokeWidth={2.2} />
            </span>
            <span className="footer__logo-name">MediGuide AI</span>
          </Link>
          <p className="footer__description">
            AI-powered medical report explainer & health literacy assistant.
            Demystifying diagnostic laboratory test results and equipping patients for collaborative physician consultations.
          </p>
          <div className="footer__trust-tags">
            <span className="footer__trust-tag">
              <ShieldCheck size={14} />
              <span>Zero Data Brokering</span>
            </span>
            <span className="footer__trust-tag">
              <HeartHandshake size={14} />
              <span>Educational Literacy</span>
            </span>
          </div>
        </div>

        {/* ── Navigation column ──────────────────────────────────── */}
        <nav className="footer__nav" aria-label="Footer navigation">
          <h2 className="footer__nav-heading">Platform Pages</h2>
          <ul role="list" className="footer__nav-list">
            <li>
              <Link to="/" className="footer__nav-link">Home</Link>
            </li>
            <li>
              <Link to="/features" className="footer__nav-link">Platform Features</Link>
            </li>
            <li>
              <Link to="/how-it-works" className="footer__nav-link">How It Works</Link>
            </li>
          </ul>
        </nav>

        {/* ── Account column ─────────────────────────────────────── */}
        <nav className="footer__nav" aria-label="Account navigation">
          <h2 className="footer__nav-heading">Portal Access</h2>
          <ul role="list" className="footer__nav-list">
            <li>
              <Link to="/login" className="footer__nav-link">Sign In</Link>
            </li>
            <li>
              <Link to="/register" className="footer__nav-link">Create Account</Link>
            </li>
            <li>
              <Link to="/dashboard" className="footer__nav-link">
                <span>My Dashboard</span>
                <ArrowUpRight size={13} style={{ marginLeft: '3px' }} />
              </Link>
            </li>
          </ul>
        </nav>

        {/* ── Notice column ──────────────────────────────────────── */}
        <div className="footer__notice">
          <h2 className="footer__nav-heading">Important Clinical Notice</h2>
          <p className="footer__disclaimer">
            MediGuide AI is strictly an informational and educational tool designed to promote health literacy.
            It does <strong>not</strong> provide clinical medical diagnoses, symptom triage, or treatment recommendations.
            Always review all laboratory results and health questions directly with a licensed medical doctor.
          </p>
        </div>
      </div>

      {/* ── Bottom bar ──────────────────────────────────────────── */}
      <div className="footer__bottom">
        <div className="footer__bottom-inner container">
          <p className="footer__copyright">
            © {CURRENT_YEAR} MediGuide AI. Postgraduate Healthcare Informatics &amp; AI Capstone Presentation.
          </p>
          <div className="footer__privacy-note">
            <span>Built with React 19, Express, MongoDB Atlas &amp; Google Gemini</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
