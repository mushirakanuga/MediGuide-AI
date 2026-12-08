/**
 * MediGuide AI — FeaturesPage
 *
 * Dedicated multi-page view providing deep dives into all 6 core features:
 * 1. AI-Powered Lab Report Explanations
 * 2. Easy-to-Understand Test Results (with interactive biomarker demo)
 * 3. Ask Questions About Your Report (interactive AI chat preview)
 * 4. Report History and Management
 * 5. Personalized Appointment Preparation
 * 6. Secure Account-Based Access
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  BarChart3,
  MessageSquareHeart,
  FolderKanban,
  ClipboardList,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ArrowRight,
  FlaskConical,
  Lock,
  Search,
  Activity,
  Layers,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import AnatomyWorkspace from '../../components/3d/AnatomyWorkspace';
import './FeaturesPage.css';

const SAMPLE_PANELS = {
  cbc: {
    name: 'Complete Blood Count (CBC)',
    description: 'Measures cellular components of blood to evaluate overall health, anemia, and immune response.',
    biomarkers: [
      { label: 'Hemoglobin (HGB)', value: '13.2', unit: 'g/dL', ref: '13.8–17.2', status: 'low', note: 'Slightly below range. Common with mild iron deficiency.' },
      { label: 'White Blood Cells (WBC)', value: '6.8', unit: 'K/µL', ref: '4.5–11.0', status: 'normal', note: 'Optimal range. Supports normal immune defense.' },
      { label: 'Platelets (PLT)', value: '260', unit: 'K/µL', ref: '150–450', status: 'normal', note: 'Healthy clotting cell concentration.' },
      { label: 'Hematocrit (HCT)', value: '39.8', unit: '%', ref: '40.7–50.3', status: 'low', note: 'Proportion of red blood cells to total volume.' },
    ],
  },
  cmp: {
    name: 'Comprehensive Metabolic Panel (CMP)',
    description: 'Assesses kidney function, liver health, electrolyte balance, and blood sugar levels.',
    biomarkers: [
      { label: 'Fasting Glucose', value: '94', unit: 'mg/dL', ref: '70–99', status: 'normal', note: 'Healthy blood sugar regulation.' },
      { label: 'Serum Creatinine', value: '0.92', unit: 'mg/dL', ref: '0.74–1.35', status: 'normal', note: 'Primary kidney filtration indicator.' },
      { label: 'eGFR', value: '> 90', unit: 'mL/min', ref: '> 60', status: 'normal', note: 'Excellent estimated glomerular filtration rate.' },
      { label: 'ALT (Alanine Aminotransferase)', value: '28', unit: 'U/L', ref: '7–56', status: 'normal', note: 'Normal liver enzyme activity.' },
    ],
  },
  lipid: {
    name: 'Lipid Cardiovascular Panel',
    description: 'Evaluates fats and cholesterol levels linked to cardiovascular and metabolic health.',
    biomarkers: [
      { label: 'Total Cholesterol', value: '188', unit: 'mg/dL', ref: '< 200', status: 'normal', note: 'Desirable overall cholesterol level.' },
      { label: 'HDL ("Good") Cholesterol', value: '54', unit: 'mg/dL', ref: '> 40', status: 'normal', note: 'Protective lipid carrier in bloodstream.' },
      { label: 'LDL ("Bad") Cholesterol', value: '108', unit: 'mg/dL', ref: '< 100', status: 'high', note: 'Borderline elevated. Discuss dietary modifications.' },
      { label: 'Triglycerides', value: '130', unit: 'mg/dL', ref: '< 150', status: 'normal', note: 'Healthy circulating fat measurements.' },
    ],
  },
  thyroid: {
    name: 'Thyroid Function (TSH & T4)',
    description: 'Monitors hormones produced by pituitary and thyroid glands governing energy metabolism.',
    biomarkers: [
      { label: 'TSH (Thyroid Stimulating)', value: '2.14', unit: 'mIU/L', ref: '0.40–4.00', status: 'normal', note: 'Balanced endocrine signal from pituitary.' },
      { label: 'Free T4 (Thyroxine)', value: '1.25', unit: 'ng/dL', ref: '0.80–1.80', status: 'normal', note: 'Active hormone governing metabolic velocity.' },
    ],
  },
};

export default function FeaturesPage() {
  const { isAuthenticated } = useAuth();
  const [selectedPanelKey, setSelectedPanelKey] = useState('cbc');

  const selectedPanel = SAMPLE_PANELS[selectedPanelKey];

  return (
    <main className="features-page" id="main-content">
      {/* ── Page Hero ────────────────────────────────────────────── */}
      <section className="features-hero">
        <div className="container">
          <div className="features-hero__content">
            <div className="section-label">
              <span aria-hidden="true">◆</span>
              Platform Architecture
            </div>
            <h1 className="features-hero__title">
              Intelligent Healthcare Features Designed for Patient Clarity
            </h1>
            <p className="features-hero__lead">
              MediGuide AI combines medical natural language processing, laboratory reference range mapping,
              and grounded Gemini AI to transform confusing diagnostic outputs into empowering knowledge.
            </p>
          </div>
        </div>
      </section>

      {/* ── Feature 00: 3D Anatomical Digital Twin & Spine Scan ───── */}
      <section className="feature-detail-section" style={{ borderBottom: '1px solid var(--color-muted-line)' }}>
        <div className="container">
          <div className="feature-detail__text" style={{ maxWidth: '800px', margin: '0 auto 2rem', textAlign: 'center' }}>
            <div className="feature-detail__badge" style={{ margin: '0 auto 0.75rem' }}>
              <Activity size={16} style={{ color: 'var(--color-primary)' }} />
              <span>Flagship Innovation · Real-Time 3D Digital Twin</span>
            </div>
            <h2 className="feature-detail__title">Interactive 3D Body &amp; Cinematic Spine</h2>
            <p className="feature-detail__desc" style={{ marginInline: 'auto' }}>
              Experience your health data mapped onto a realistic 3D human body. Hover and select 12 anatomical organ systems, inspect physiological functions, or launch a sequential 33-vertebra orthopedic spine scan from C1 down to the coccyx.
            </p>
          </div>

          <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
            <AnatomyWorkspace
              report={{
                originalFilename: 'Clinical_Biomarker_Map.pdf',
                extractedData: {
                  values: [
                    { label: 'Hemoglobin (HGB)', value: '13.2', unit: 'g/dL', referenceRange: '13.8–17.2' },
                    { label: 'Fasting Blood Glucose', value: '92', unit: 'mg/dL', referenceRange: '70–99' },
                    { label: 'Total Serum Cholesterol', value: '188', unit: 'mg/dL', referenceRange: '< 200' },
                    { label: 'Serum Creatinine', value: '1.05', unit: 'mg/dL', referenceRange: '0.74–1.35' },
                    { label: 'Alanine Aminotransferase (ALT)', value: '28', unit: 'U/L', referenceRange: '7–56' },
                    { label: 'Serum Calcium', value: '9.4', unit: 'mg/dL', referenceRange: '8.6–10.2' },
                    { label: '25-OH Vitamin D', value: '38', unit: 'ng/mL', referenceRange: '30–100' },
                  ],
                },
              }}
              title="Interactive Platform Showcase • 3D Anatomy Workspace"
              subtitle="Hover over organs or switch to the Cinematic Spine scanner."
            />
          </div>
        </div>
      </section>

      {/* ── Feature 1: AI Explanations Deep Dive ──────────────────── */}
      <section className="feature-detail-section">
        <div className="container">
          <div className="feature-detail-grid">
            <div className="feature-detail__text">
              <div className="feature-detail__badge">
                <Sparkles size={16} />
                <span>Feature 01 · Natural Language Translation</span>
              </div>
              <h2 className="feature-detail__title">AI-Powered Lab Report Explanations</h2>
              <p className="feature-detail__desc">
                Laboratory reports are written by pathologists for physicians, filled with Latin clinical nomenclature,
                obscure measurement units, and confusing shorthand. MediGuide AI breaks down each test metric into
                conversational prose that clearly explains what was tested and why it matters.
              </p>

              <ul className="feature-bullet-list">
                <li>
                  <CheckCircle2 size={18} className="feature-bullet-icon" />
                  <span>Translates acronyms (e.g., eGFR, MPV, ALT, MCH) into human terms</span>
                </li>
                <li>
                  <CheckCircle2 size={18} className="feature-bullet-icon" />
                  <span>Provides physiological context without inducing panic or health anxiety</span>
                </li>
                <li>
                  <CheckCircle2 size={18} className="feature-bullet-icon" />
                  <span>Explicit non-diagnostic framing preserves doctor-patient trust</span>
                </li>
              </ul>
            </div>

            {/* Before / After Comparison Card */}
            <div className="feature-comparison-card">
              <div className="comparison-box comparison-box--raw">
                <div className="comparison-box__header">
                  <span className="comparison-box__tag">Original Medical Report Raw Output</span>
                </div>
                <div className="comparison-box__body raw-code">
                  <code>
                    CBC WITH DIFF: HGB 13.2 g/dL (L) [13.8 - 17.2]; WBC 6.8 K/uL; PLT 260 K/uL; MCV 81.2 fL; MCH 26.8 pg (L).
                    NOTE: HYPOCHROMIA PRESENT SLIGHT.
                  </code>
                </div>
              </div>

              <div className="comparison-box comparison-box--explained">
                <div className="comparison-box__header">
                  <Sparkles size={16} />
                  <span className="comparison-box__tag">MediGuide AI Plain-Language Translation</span>
                </div>
                <div className="comparison-box__body">
                  <p>
                    <strong>Hemoglobin</strong> is the protein in red blood cells that carries oxygen from your lungs throughout your body. Your value of 13.2 g/dL is just slightly below the standard 13.8–17.2 g/dL reference range.
                  </p>
                  <p className="comparison-box__sub">
                    This slight variation is very common and frequently reflects temporary dietary factors or mild iron depletion. It is an ideal topic to mention at your regular checkup.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Feature 2: Interactive Biomarker Explorer ──────────────── */}
      <section className="feature-detail-section feature-detail-section--alt">
        <div className="container">
          <div className="biomarker-section-header">
            <div className="feature-detail__badge">
              <BarChart3 size={16} />
              <span>Feature 02 · Visual Reference Intervals</span>
            </div>
            <h2 className="feature-detail__title">Easy-to-Understand Test Results</h2>
            <p className="feature-detail__desc" style={{ maxWidth: '640px', margin: '0 auto' }}>
              Numerical readings are meaningless without benchmark intervals. Explore how MediGuide automatically visualizes and contextualizes standard panels.
            </p>

            {/* Interactive Panel Selector */}
            <div className="panel-tab-bar">
              {Object.entries(SAMPLE_PANELS).map(([key, panel]) => (
                <button
                  key={key}
                  type="button"
                  className={`panel-tab-btn ${selectedPanelKey === key ? 'active' : ''}`}
                  onClick={() => setSelectedPanelKey(key)}
                >
                  <FlaskConical size={16} />
                  <span>{panel.name.split('(')[0].trim()}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Biomarker Table Showcase */}
          <div className="biomarker-interactive-card">
            <div className="biomarker-card__header">
              <div>
                <h3 className="biomarker-card__name">{selectedPanel.name}</h3>
                <p className="biomarker-card__desc">{selectedPanel.description}</p>
              </div>
              <span className="demo-badge">Interactive Sample</span>
            </div>

            <div className="biomarker-table-wrapper">
              <table className="biomarker-table">
                <thead>
                  <tr>
                    <th>Biomarker</th>
                    <th>Measured Reading</th>
                    <th>Standard Reference Range</th>
                    <th>Status</th>
                    <th>Educational Clinical Context</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedPanel.biomarkers.map((item, idx) => (
                    <tr key={idx}>
                      <td className="biomarker-cell-name">{item.label}</td>
                      <td className="biomarker-cell-val">
                        <strong>{item.value}</strong> <span className="unit-label">{item.unit}</span>
                      </td>
                      <td className="biomarker-cell-ref">{item.ref}</td>
                      <td>
                        <span className={`status-pill status-pill--${item.status}`}>
                          {item.status === 'normal' && '✓ Normal'}
                          {item.status === 'low' && '↓ Below Range'}
                          {item.status === 'high' && '↑ Above Range'}
                        </span>
                      </td>
                      <td className="biomarker-cell-note">{item.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* ── Feature 3: Grounded Health Q&A (Gemini AI) ─────────────── */}
      <section className="feature-detail-section">
        <div className="container">
          <div className="feature-detail-grid">
            <div className="feature-detail__text">
              <div className="feature-detail__badge">
                <MessageSquareHeart size={16} />
                <span>Feature 03 · Gemini AI Health Chat</span>
              </div>
              <h2 className="feature-detail__title">Ask Questions About Your Report</h2>
              <p className="feature-detail__desc">
                When you receive a 5-page lab document, you inevitably have follow-up questions. MediGuide AI provides an interactive, contextual chat interface powered by Google Gemini that answers your questions grounded specifically in the tests you just uploaded.
              </p>

              <div className="feature-qa-highlights">
                <div className="qa-highlight-item">
                  <div className="qa-highlight-icon">
                    <Search size={18} />
                  </div>
                  <div>
                    <h4>Grounded in Your Values</h4>
                    <p>The AI explainer references the exact numerical readings from your document, never generic textbook regurgitation.</p>
                  </div>
                </div>

                <div className="qa-highlight-item">
                  <div className="qa-highlight-icon">
                    <AlertCircle size={18} />
                  </div>
                  <div>
                    <h4>Clinically Guardrailed</h4>
                    <p>The model adheres to strict safety directives, actively discouraging self-diagnosis and recommending professional consultation.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Chat Simulation Card */}
            <div className="chat-demo-card">
              <div className="chat-demo__header">
                <div className="chat-demo__avatar">
                  <Sparkles size={16} />
                </div>
                <div>
                  <div className="chat-demo__title">MediGuide AI Assistant</div>
                  <div className="chat-demo__status">Grounded in your CBC Report</div>
                </div>
              </div>

              <div className="chat-demo__messages">
                <div className="chat-demo-bubble chat-demo-bubble--user">
                  <p>Why is my hemoglobin flagged as slightly below range, and does it mean I am anemic?</p>
                </div>

                <div className="chat-demo-bubble chat-demo-bubble--assistant">
                  <p>
                    Your hemoglobin reading is <strong>13.2 g/dL</strong>, which is just 0.6 units below the standard male laboratory reference range (13.8–17.2 g/dL).
                  </p>
                  <p>
                    While mild reductions can correlate with mild iron-deficiency anemia, it cannot be diagnosed from a single marker alone. Clinical diagnosis requires your physician to consider other markers like Ferritin and your personal medical history.
                  </p>
                  <div className="chat-demo-tip">
                    <HelpCircle size={14} />
                    <span>Ask your doctor: "Should we check iron stores (ferritin) to evaluate this hemoglobin level?"</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Feature 4 & 5: History & Appointment Prep ──────────────── */}
      <section className="feature-detail-section feature-detail-section--alt">
        <div className="container">
          <div className="dual-feature-grid">
            {/* Feature 4: Report History */}
            <div className="dual-card">
              <div className="dual-card__image-wrap">
                <img
                  src="/images/lab-testing.jpg"
                  alt="Medical laboratory diagnostics"
                  className="dual-card__img"
                  loading="lazy"
                />
                <div className="dual-card__badge">
                  <FolderKanban size={15} />
                  <span>Report Management</span>
                </div>
              </div>
              <div className="dual-card__body">
                <h3 className="dual-card__title">Report History and Management</h3>
                <p className="dual-card__desc">
                  Patients often accumulate tests across different clinics and hospital portals. MediGuide keeps your reports cataloged in a private, organized personal timeline.
                </p>
                <ul className="dual-card__list">
                  <li>Organize multiple PDF and image files in one account</li>
                  <li>Track dates, processing statuses, and historical biomarkers</li>
                  <li>Secure instant deletion whenever you choose</li>
                </ul>
              </div>
            </div>

            {/* Feature 5: Doctor Prep */}
            <div className="dual-card">
              <div className="dual-card__image-wrap">
                <img
                  src="/images/doctor-consultation.jpg"
                  alt="Doctor consultation discussion"
                  className="dual-card__img"
                  loading="lazy"
                />
                <div className="dual-card__badge">
                  <ClipboardList size={15} />
                  <span>Consultation Ready</span>
                </div>
              </div>
              <div className="dual-card__body">
                <h3 className="dual-card__title">Personalized Appointment Preparation</h3>
                <p className="dual-card__desc">
                  Medical consultations are typically brief, making it difficult to remember what to ask. MediGuide generates prioritized, non-alarmist discussion points customized to your test results.
                </p>
                <ul className="dual-card__list">
                  <li>Formulate precise, educated questions for your clinician</li>
                  <li>Focus your appointment on meaningful lifestyle & diagnostic next steps</li>
                  <li>Overcome white-coat syndrome with organized written notes</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Feature 6: Secure Account-Based Access ─────────────────── */}
      <section className="feature-detail-section">
        <div className="container">
          <div className="security-banner">
            <div className="security-banner__content">
              <div className="security-banner__icon">
                <Lock size={32} />
              </div>
              <h2 className="security-banner__title">Secure Account-Based Access & Data Privacy</h2>
              <p className="security-banner__desc">
                Health information is deeply personal. MediGuide AI uses user-partitioned storage,
                encrypted MongoDB Atlas databases, and secure HttpOnly cookie session management.
                No patient data is ever sold, indexed by search engines, or used for advertising.
              </p>
              <div className="security-pills">
                <div className="security-pill">
                  <ShieldCheck size={16} />
                  <span>MongoDB Atlas TLS Encryption</span>
                </div>
                <div className="security-pill">
                  <ShieldCheck size={16} />
                  <span>HttpOnly Secure Cookies</span>
                </div>
                <div className="security-pill">
                  <ShieldCheck size={16} />
                  <span>Complete User Data Ownership</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Closing CTA ───────────────────────────────────────────── */}
      <section className="features-cta-section">
        <div className="container">
          <div className="features-cta-box">
            <h2>Ready to experience effortless lab report comprehension?</h2>
            <p>Upload your lab test to see our explanation engine and health Q&A in action.</p>
            <div className="features-cta-actions">
              <Link
                to={isAuthenticated ? '/dashboard' : '/register'}
                className="btn btn-primary--on-dark btn--lg"
              >
                <span>{isAuthenticated ? 'Go to Dashboard' : 'Get Started Free'}</span>
                <ArrowRight size={18} />
              </Link>
              <Link to="/how-it-works" className="btn btn-secondary--on-dark btn--lg">
                <span>View How It Works</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
