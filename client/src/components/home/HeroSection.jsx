/**
 * MediGuide AI — Professional Clinical Intelligence HeroSection
 *
 * Futuristic, interactive medical hero featuring:
 * - Direct 3D Human Body Digital Twin & Cinematic Spine exploration
 * - Interactive organ illumination & clinical biomarker mapping
 * - Patient health literacy value proposition & physician consultation readiness
 * - Quick mode toggle between 3D Digital Twin and Structured Lab Panel
 */

import React, { useState } from 'react';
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
  FileCheck,
  Activity,
  Stethoscope,
  Layers,
  FileSpreadsheet,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import AnatomyWorkspace from '../3d/AnatomyWorkspace';
import './HeroSection.css';

// Sample verified clinical panel to demonstrate biomarker correlation
const SAMPLE_HERO_REPORT = {
  originalFilename: 'Sample_Comprehensive_Metabolic_Panel.pdf',
  extractedData: {
    values: [
      { label: 'Hemoglobin (HGB)', value: '13.2', unit: 'g/dL', referenceRange: '13.8–17.2' },
      { label: 'Fasting Blood Glucose', value: '92', unit: 'mg/dL', referenceRange: '70–99' },
      { label: 'Total Serum Cholesterol', value: '188', unit: 'mg/dL', referenceRange: '< 200' },
      { label: 'Serum Creatinine', value: '1.05', unit: 'mg/dL', referenceRange: '0.74–1.35' },
      { label: 'Alanine Aminotransferase (ALT)', value: '28', unit: 'U/L', referenceRange: '7–56' },
      { label: 'Serum Calcium', value: '9.4', unit: 'mg/dL', referenceRange: '8.6–10.2' },
      { label: 'Platelet Count', value: '245', unit: 'K/uL', referenceRange: '150–450' },
    ],
  },
};

export default function HeroSection() {
  const { isAuthenticated } = useAuth();
  const [visualMode, setVisualMode] = useState('3d'); // '3d' | 'panel'

  return (
    <section className="hero" aria-labelledby="hero-heading">
      {/* Subtle, soft ambient architectural lighting */}
      <div className="hero__ambient hero__ambient--primary" aria-hidden="true" />
      <div className="hero__ambient hero__ambient--secondary" aria-hidden="true" />

      <div className="hero__inner container">
        {/* ── Left: Copy & Actions ───────────────────────────────────── */}
        <div className="hero__copy">
          <div className="hero__badge">
            <span className="hero__badge-dot" aria-hidden="true" />
            <Sparkles size={14} className="hero__badge-icon text-cyan" />
            <span>Interactive 3D Medical Digital Twin</span>
          </div>

          <h1 id="hero-heading" className="hero__heading">
            Understand Your Lab Reports.{' '}
            <span className="gradient-text">Visualized in 3D Anatomy.</span>
          </h1>

          <p className="hero__body">
            Upload diagnostic blood tests, metabolic panels, or pathology documents. MediGuide correlates complex clinical biomarkers directly onto a futuristic 3D human body and spine, translating medical jargon into clear, reassuring insights.
          </p>

          <div className="hero__actions">
            <Link
              to={isAuthenticated ? '/dashboard' : '/register'}
              id="hero-cta-primary"
              className="btn btn-primary btn--lg hero__btn-primary"
            >
              <span>Analyze My Report</span>
              <ArrowRight size={18} strokeWidth={2.4} aria-hidden="true" />
            </Link>

            <Link
              to="/features"
              id="hero-cta-secondary"
              className="btn btn-secondary btn--lg hero__btn-secondary"
            >
              <Activity size={17} style={{ color: 'var(--color-primary)' }} />
              <span>Explore 3D Features</span>
            </Link>
          </div>

          {/* Genuine clinical trust & privacy indicators */}
          <div className="hero__trust-strip">
            <div className="hero__trust-item">
              <Lock size={15} className="hero__trust-icon" />
              <span>Zero-Knowledge Privacy</span>
            </div>
            <div className="hero__trust-item">
              <ShieldCheck size={15} className="hero__trust-icon" />
              <span>Grounded in Gemini AI</span>
            </div>
            <div className="hero__trust-item">
              <HeartPulse size={15} className="hero__trust-icon" />
              <span>Physician Consultation Prep</span>
            </div>
          </div>

          <p className="hero__note">
            Built as a postgraduate health literacy platform. Designed strictly for patient comprehension and doctor dialogue preparation. Non-diagnostic.
          </p>
        </div>

        {/* ── Right: Realistic Clinical & 3D Interactive Workspace ───── */}
        <div className="hero__visual" aria-label="Interactive 3D Anatomy & Clinical Workspace">
          {/* Mode switch pills */}
          <div className="hero__visual-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={visualMode === '3d'}
              className={`hero__visual-tab ${visualMode === '3d' ? 'active' : ''}`}
              onClick={() => setVisualMode('3d')}
            >
              <User size={14} />
              <span>Interactive 3D Digital Twin</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={visualMode === 'panel'}
              className={`hero__visual-tab ${visualMode === 'panel' ? 'active' : ''}`}
              onClick={() => setVisualMode('panel')}
            >
              <FlaskConical size={14} />
              <span>Diagnostic Panel Table</span>
            </button>
          </div>

          {visualMode === '3d' ? (
            <div className="hero__3d-wrapper">
              <AnatomyWorkspace
                report={SAMPLE_HERO_REPORT}
                initialOrgan="heart"
                initialMode="body"
                compact={true}
                title="Live 3D Patient Digital Twin"
                subtitle="Click any illuminated organ or switch to Cinematic Spine."
              />
            </div>
          ) : (
            <div className="hero__workspace-card">
              {/* Workspace Header */}
              <div className="workspace-header">
                <div className="workspace-header__meta">
                  <div className="workspace-icon-box">
                    <FlaskConical size={18} />
                  </div>
                  <div>
                    <div className="workspace-title">Diagnostic Panel Breakdown</div>
                    <div className="workspace-subtitle">Comprehensive Metabolic & CBC Analysis</div>
                  </div>
                </div>
                <div className="workspace-tag">
                  <span className="workspace-live-dot" />
                  <span>Verified Ingestion</span>
                </div>
              </div>

              {/* Quick Metrics Bar */}
              <div className="workspace-stats">
                <div className="workspace-stat-item">
                  <span className="stat-label">Extracted Biomarkers</span>
                  <span className="stat-value">14 Tested</span>
                </div>
                <div className="workspace-stat-item">
                  <span className="stat-label">Optimal Reference</span>
                  <span className="stat-value stat-value--optimal">12 Within Range</span>
                </div>
                <div className="workspace-stat-item">
                  <span className="stat-label">Doctor Review</span>
                  <span className="stat-value stat-value--attention">2 For Discussion</span>
                </div>
              </div>

              {/* Structured Biomarker Rows */}
              <div className="workspace-biomarkers">
                {/* Row 1: Borderline low */}
                <div className="biomarker-row biomarker-row--attention">
                  <div className="biomarker-info">
                    <span className="biomarker-name">Hemoglobin (HGB)</span>
                    <span className="biomarker-sub">Oxygen transport capacity • Heart & Lungs</span>
                  </div>
                  <div className="biomarker-value-group">
                    <span className="biomarker-reading">13.2 <span className="unit">g/dL</span></span>
                    <span className="biomarker-ref">Ref: 13.8–17.2</span>
                  </div>
                  <span className="status-badge status-badge--low">
                    ↓ Mild Low
                  </span>
                </div>

                {/* Row 2: Optimal */}
                <div className="biomarker-row">
                  <div className="biomarker-info">
                    <span className="biomarker-name">Fasting Blood Glucose</span>
                    <span className="biomarker-sub">Metabolic regulation • Pancreas</span>
                  </div>
                  <div className="biomarker-value-group">
                    <span className="biomarker-reading">92 <span className="unit">mg/dL</span></span>
                    <span className="biomarker-ref">Ref: 70–99</span>
                  </div>
                  <span className="status-badge status-badge--normal">
                    ✓ Optimal
                  </span>
                </div>

                {/* Row 3: Optimal */}
                <div className="biomarker-row">
                  <div className="biomarker-info">
                    <span className="biomarker-name">Total Serum Cholesterol</span>
                    <span className="biomarker-sub">Lipid profile • Cardiovascular Heart</span>
                  </div>
                  <div className="biomarker-value-group">
                    <span className="biomarker-reading">188 <span className="unit">mg/dL</span></span>
                    <span className="biomarker-ref">Ref: &lt; 200</span>
                  </div>
                  <span className="status-badge status-badge--normal">
                    ✓ Desirable
                  </span>
                </div>

                {/* Row 4: Optimal */}
                <div className="biomarker-row">
                  <div className="biomarker-info">
                    <span className="biomarker-name">Serum Creatinine</span>
                    <span className="biomarker-sub">Renal clearance rate • Kidneys</span>
                  </div>
                  <div className="biomarker-value-group">
                    <span className="biomarker-reading">1.05 <span className="unit">mg/dL</span></span>
                    <span className="biomarker-ref">Ref: 0.74–1.35</span>
                  </div>
                  <span className="status-badge status-badge--normal">
                    ✓ Optimal
                  </span>
                </div>
              </div>

              {/* Doctor Consultation Insight Drawer */}
              <div className="workspace-consultation-card">
                <div className="consultation-header">
                  <div className="consultation-icon">
                    <Lightbulb size={15} />
                  </div>
                  <span className="consultation-title">Physician Consultation Talking Point</span>
                </div>
                <p className="consultation-body">
                  "Hemoglobin is mildly below standard reference interval. Ask your doctor: <em>'Could dietary iron, hydration, or ferritin testing help clarify this reading?'</em>"
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
