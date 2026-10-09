/**
 * MediGuide AI — HeroSection
 *
 * Two-column hero layout:
 *  Left  — headline, supporting copy, primary CTA
 *  Right — sample report preview card (clearly labeled as demonstration)
 *
 * CTAs are same-page anchors. "Upload" and "Create account" are NOT
 * included because those flows don't exist yet.
 *
 * The sample report card shows realistic-looking but entirely synthetic
 * CBC blood test data. It is clearly labeled "Demonstration content".
 */

import { ArrowDown, FlaskConical, MessageSquare, Lightbulb } from 'lucide-react'
import './HeroSection.css'

export default function HeroSection() {
  return (
    <section className="hero" aria-labelledby="hero-heading">
      <div className="hero__inner container">

        {/* ── Left: copy ──────────────────────────────────────────── */}
        <div className="hero__copy">
          <p className="section-label hero__eyebrow" aria-label="Category: Health information tool">
            <span aria-hidden="true">◆</span>
            Health information tool
          </p>

          <h1 id="hero-heading" className="hero__heading">
            Make sense of your<br />
            <span className="hero__heading-accent">health reports.</span>
          </h1>

          <p className="hero__body section-body">
            Turn complex medical language into clearer explanations.
            Keep your reports organized and prepare better questions
            for your next appointment.
          </p>

          <div className="hero__actions">
            <a
              href="#how-it-works"
              id="hero-cta-primary"
              className="btn btn-primary btn--lg"
            >
              Explore the experience
              <ArrowDown size={16} strokeWidth={2.5} aria-hidden="true" />
            </a>
          </div>

          <p className="hero__note">
            An informational tool. Not a substitute for professional medical advice.
          </p>
        </div>

        {/* ── Right: sample report card ───────────────────────────── */}
        <div className="hero__visual" aria-hidden="true">
          {/* aria-hidden: this is a decorative product preview, not real data */}
          <div className="report-card">

            {/* Header */}
            <div className="report-card__header">
              <div className="report-card__header-left">
                <span className="report-card__icon">
                  <FlaskConical size={18} strokeWidth={2} />
                </span>
                <div>
                  <div className="report-card__title">Complete Blood Count (CBC)</div>
                  <div className="report-card__subtitle">Blood test · October 2024</div>
                </div>
              </div>
              <span className="demo-badge">Sample</span>
            </div>

            {/* Results rows */}
            <div className="report-card__results">

              <div className="report-card__result">
                <div className="report-card__result-left">
                  <span className="report-card__result-name">Hemoglobin (HGB)</span>
                  <span className="report-card__result-value">13.8 g/dL</span>
                </div>
                <div className="report-card__result-right">
                  <span className="report-card__range">Ref 14.0–18.0</span>
                  <span className="report-card__status report-card__status--low">
                    ↓ Below range
                  </span>
                </div>
              </div>

              <div className="report-card__result">
                <div className="report-card__result-left">
                  <span className="report-card__result-name">White Blood Cells</span>
                  <span className="report-card__result-value">7.2 K/µL</span>
                </div>
                <div className="report-card__result-right">
                  <span className="report-card__range">Ref 4.5–11.0</span>
                  <span className="report-card__status report-card__status--normal">
                    ✓ Normal
                  </span>
                </div>
              </div>

              <div className="report-card__result">
                <div className="report-card__result-left">
                  <span className="report-card__result-name">Platelets</span>
                  <span className="report-card__result-value">245 K/µL</span>
                </div>
                <div className="report-card__result-right">
                  <span className="report-card__range">Ref 150–400</span>
                  <span className="report-card__status report-card__status--normal">
                    ✓ Normal
                  </span>
                </div>
              </div>
            </div>

            {/* AI explanation panel */}
            <div className="report-card__explanation">
              <div className="report-card__explanation-header">
                <MessageSquare size={14} strokeWidth={2} aria-hidden="true" />
                Plain-language explanation
              </div>
              <p className="report-card__explanation-text">
                Your hemoglobin is slightly below the typical range. This can sometimes
                be associated with mild anemia and is worth mentioning at your next visit.
              </p>
              <div className="report-card__suggestion">
                <Lightbulb size={13} strokeWidth={2} aria-hidden="true" />
                <div>
                  <span className="report-card__suggestion-label">Suggested question</span>
                  <span className="report-card__suggestion-text">
                    "Is my hemoglobin level something we should monitor?"
                  </span>
                </div>
              </div>
            </div>

            {/* Disclaimer row */}
            <div className="report-card__footer">
              Demonstration content · Not real patient data
            </div>
          </div>
        </div>

      </div>
    </section>
  )
}
