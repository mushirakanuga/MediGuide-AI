/**
 * MediGuide AI — HeroSection
 *
 * Modern healthcare SaaS hero:
 *  Left  — Headline, plain-language value proposition, CTAs, honest privacy/trust indicators
 *  Right — Interactive medical report mockup card combined with doctor imagery
 */

import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  FlaskConical,
  MessageSquare,
  Lightbulb,
  ShieldCheck,
  Lock,
  HeartPulse,
  Sparkles,
  CheckCircle2,
  FileCheck
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import './HeroSection.css';

export default function HeroSection() {
  const { isAuthenticated } = useAuth();

  return (
    <section className="hero" aria-labelledby="hero-heading">
      <div className="hero__inner container">
        {/* ── Left: Copy & Actions ───────────────────────────────────── */}
        <div className="hero__copy">
          <div className="hero__badge">
            <span className="hero__badge-dot" aria-hidden="true" />
            <span>AI-Powered Medical Report Explainer & Health Assistant</span>
          </div>

          <h1 id="hero-heading" className="hero__heading">
            Understand Your Health Reports with <span className="hero__heading-accent">Confidence</span>
          </h1>

          <p className="hero__body section-body">
            MediGuide AI translates complex laboratory results and diagnostic metrics into clear,
            plain-language explanations. Organize your clinical history, grasp your biomarkers,
            and prepare meaningful questions for your doctor.
          </p>

          <div className="hero__actions">
            <Link
              to={isAuthenticated ? '/dashboard' : '/register'}
              id="hero-cta-primary"
              className="btn btn-primary btn--lg hero__btn-primary"
            >
              <span>Analyze Your Report</span>
              <ArrowRight size={18} strokeWidth={2.2} aria-hidden="true" />
            </Link>

            <Link
              to="/features"
              id="hero-cta-secondary"
              className="btn btn-secondary btn--lg hero__btn-secondary"
            >
              <span>Explore Features</span>
            </Link>
          </div>

          {/* Honest trust & privacy indicators */}
          <div className="hero__trust-strip">
            <div className="hero__trust-item">
              <Lock size={15} className="hero__trust-icon" />
              <span>User-Owned Private Data</span>
            </div>
            <div className="hero__trust-item">
              <ShieldCheck size={15} className="hero__trust-icon" />
              <span>Zero Commercial Data Selling</span>
            </div>
            <div className="hero__trust-item">
              <HeartPulse size={15} className="hero__trust-icon" />
              <span>Educational & Non-Diagnostic</span>
            </div>
          </div>

          <p className="hero__note">
            Built as an advanced postgraduate healthcare informatics project. Designed for health literacy, not emergency medical diagnosis.
          </p>
        </div>

        {/* ── Right: Healthcare Dashboard Mockup & Imagery ───────────── */}
        <div className="hero__visual" aria-hidden="true">
          <div className="hero__visual-container">
            {/* Background ambient decorative card */}
            <div className="hero__image-card">
              <img
                src="/images/hero-doctor.jpg"
                alt="Doctor reviewing digital health report"
                className="hero__doctor-img"
                loading="eager"
              />
              <div className="hero__image-badge">
                <CheckCircle2 size={16} />
                <span>Clinical Report Review</span>
              </div>
            </div>

            {/* Overlapping Report Mockup Card */}
            <div className="report-card">
              {/* Header */}
              <div className="report-card__header">
                <div className="report-card__header-left">
                  <span className="report-card__icon">
                    <FlaskConical size={18} strokeWidth={2} />
                  </span>
                  <div>
                    <div className="report-card__title">Complete Blood Count (CBC)</div>
                    <div className="report-card__subtitle">Diagnostic Laboratory Panel</div>
                  </div>
                </div>
                <span className="demo-badge">Live Preview</span>
              </div>

              {/* Biomarker Results */}
              <div className="report-card__results">
                <div className="report-card__result">
                  <div className="report-card__result-left">
                    <span className="report-card__result-name">Hemoglobin (HGB)</span>
                    <span className="report-card__result-value">13.2 g/dL</span>
                  </div>
                  <div className="report-card__result-right">
                    <span className="report-card__range">Ref 13.8–17.2</span>
                    <span className="report-card__status report-card__status--low">
                      ↓ Slightly Below
                    </span>
                  </div>
                </div>

                <div className="report-card__result">
                  <div className="report-card__result-left">
                    <span className="report-card__result-name">White Blood Cells (WBC)</span>
                    <span className="report-card__result-value">6.8 K/µL</span>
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
                    <span className="report-card__result-name">Fasting Glucose</span>
                    <span className="report-card__result-value">92 mg/dL</span>
                  </div>
                  <div className="report-card__result-right">
                    <span className="report-card__range">Ref 70–99</span>
                    <span className="report-card__status report-card__status--normal">
                      ✓ Optimal
                    </span>
                  </div>
                </div>
              </div>

              {/* Gemini Plain-Language Explanation */}
              <div className="report-card__explanation">
                <div className="report-card__explanation-header">
                  <Sparkles size={14} strokeWidth={2} aria-hidden="true" />
                  <span>MediGuide Plain-Language Explanation</span>
                </div>
                <p className="report-card__explanation-text">
                  Your hemoglobin is slightly below typical reference intervals, which can sometimes be linked to mild iron deficiency or everyday dietary factors.
                </p>
                <div className="report-card__suggestion">
                  <Lightbulb size={14} strokeWidth={2} aria-hidden="true" />
                  <div>
                    <span className="report-card__suggestion-label">Suggested Doctor Question</span>
                    <span className="report-card__suggestion-text">
                      "Could my recent mild fatigue be connected to this hemoglobin reading?"
                    </span>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="report-card__footer">
                <FileCheck size={13} style={{ marginRight: '4px' }} />
                <span>Interactive prototype preview · Grounded in clinical reference intervals</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
