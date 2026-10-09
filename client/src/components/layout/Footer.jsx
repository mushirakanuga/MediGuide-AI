/**
 * MediGuide AI — Footer
 *
 * Dark-themed footer with:
 *  - Brand name and short description
 *  - Navigation links (same-page anchors only — no dead links)
 *  - Medical information disclaimer
 *  - Copyright notice
 *
 * Not included (as per brief): fake social links, contact info,
 * office addresses, placeholder legal policy links.
 */

import { Stethoscope } from 'lucide-react'
import './Footer.css'

const CURRENT_YEAR = new Date().getFullYear()

export default function Footer() {
  return (
    <footer className="footer" role="contentinfo">
      <div className="footer__main container">

        {/* ── Brand column ───────────────────────────────────────── */}
        <div className="footer__brand">
          <div className="footer__logo" aria-label="MediGuide AI">
            <span className="footer__logo-icon" aria-hidden="true">
              <Stethoscope size={18} strokeWidth={2} />
            </span>
            <span className="footer__logo-name">MediGuide AI</span>
          </div>
          <p className="footer__description">
            A tool designed to help you understand health information, organize
            your medical reports, and prepare better questions for your care team.
          </p>
        </div>

        {/* ── Navigation column ──────────────────────────────────── */}
        <nav className="footer__nav" aria-label="Footer navigation">
          <h2 className="footer__nav-heading">Explore</h2>
          <ul role="list" className="footer__nav-list">
            <li>
              <a href="/#how-it-works" className="footer__nav-link">How it works</a>
            </li>
            <li>
              <a href="/#features" className="footer__nav-link">Features</a>
            </li>
            <li>
              <a href="/#faq" className="footer__nav-link">FAQ</a>
            </li>
            <li>
              <a href="/#get-started" className="footer__nav-link">Get started</a>
            </li>
          </ul>
        </nav>

        {/* ── Notice column ──────────────────────────────────────── */}
        <div className="footer__notice">
          <h2 className="footer__nav-heading">Important notice</h2>
          <p className="footer__disclaimer">
            MediGuide AI is an informational tool only. It does not provide
            medical diagnoses, clinical advice, or treatment recommendations.
            Always consult a qualified healthcare professional for guidance
            about your health.
          </p>
        </div>

      </div>

      {/* ── Bottom bar ──────────────────────────────────────────── */}
      <div className="footer__bottom">
        <div className="footer__bottom-inner container">
          <p className="footer__copyright">
            © {CURRENT_YEAR} MediGuide AI. Postgraduate project — not a commercial medical service.
          </p>
        </div>
      </div>
    </footer>
  )
}
