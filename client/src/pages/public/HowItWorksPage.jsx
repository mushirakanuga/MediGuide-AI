/**
 * MediGuide AI — HowItWorksPage
 *
 * Dedicated multi-page guide:
 *  - 4-step illustrated workflow
 *  - Technical pipeline overview (document ingestion -> biomarker extraction -> LLM grounding)
 *  - Supported laboratory panels guide (CBC, CMP, Lipid, Thyroid, HbA1c, etc.)
 *  - Supported file formats (PDF, JPEG, PNG)
 */

import React from 'react';
import { Link } from 'react-router-dom';
import {
  UserPlus,
  UploadCloud,
  FileSpreadsheet,
  MessageSquareQuote,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  FileCheck2,
  Layers,
  Sparkles
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import './HowItWorksPage.css';

const SUPPORTED_REPORTS = [
  {
    name: 'Complete Blood Count (CBC)',
    badge: 'Hematology',
    commonMarkers: 'Hemoglobin, Hematocrit, White Blood Cells, Platelets, MCV, MCH',
    purpose: 'Evaluates general health, detects anemia, and monitors immune activation.',
  },
  {
    name: 'Comprehensive Metabolic Panel (CMP)',
    badge: 'Biochemistry',
    commonMarkers: 'Glucose, Calcium, Albumin, Total Protein, Electrolytes (Na, K, Cl), BUN, Creatinine',
    purpose: 'Assesses kidney filtration, liver enzyme integrity, and fluid/electrolyte balance.',
  },
  {
    name: 'Lipid Cardiovascular Panel',
    badge: 'Cardiovascular',
    commonMarkers: 'Total Cholesterol, HDL, LDL, VLDL, Triglycerides',
    purpose: 'Evaluates blood fats and long-term cardiovascular health risk factors.',
  },
  {
    name: 'Thyroid Panel (TSH / Free T4)',
    badge: 'Endocrinology',
    commonMarkers: 'TSH, Free Thyroxine (FT4), Free Triiodothyronine (FT3)',
    purpose: 'Evaluates metabolism, thyroid overactivity (hyper) or underactivity (hypo).',
  },
  {
    name: 'Glycated Hemoglobin (HbA1c)',
    badge: 'Metabolic',
    commonMarkers: 'HbA1c Percentage, Estimated Average Glucose (eAG)',
    purpose: 'Reflects average blood sugar control over the past 2 to 3 months.',
  },
  {
    name: 'Liver Function Tests (LFT)',
    badge: 'Hepatic',
    commonMarkers: 'ALT, AST, Alkaline Phosphatase (ALP), Bilirubin, Albumin',
    purpose: 'Screens for liver inflammation, cellular damage, or biliary obstruction.',
  },
];

export default function HowItWorksPage() {
  const { isAuthenticated } = useAuth();

  return (
    <main className="hiw-page" id="main-content">
      {/* ── Page Hero ────────────────────────────────────────────── */}
      <section className="hiw-hero">
        <div className="container">
          <div className="hiw-hero__content">
            <div className="section-label">
              <span aria-hidden="true">◆</span>
              Workflow Architecture
            </div>
            <h1 className="hiw-hero__title">
              How MediGuide AI Works: From Raw Lab Paperwork to Clear Understanding
            </h1>
            <p className="hiw-hero__lead">
              A transparent, privacy-first technical pipeline designed to turn confusing medical test values
              into plain-language clarity without diagnostic speculation.
            </p>
          </div>
        </div>
      </section>

      {/* ── 4 Detailed Steps ──────────────────────────────────────── */}
      <section className="hiw-steps-section">
        <div className="container">
          <div className="hiw-step-rows">
            {/* Step 1 */}
            <div className="hiw-row">
              <div className="hiw-row__num">01</div>
              <div className="hiw-row__content">
                <div className="hiw-row__badge">
                  <UserPlus size={15} />
                  <span>Account Setup</span>
                </div>
                <h2 className="hiw-row__title">Create an Account or Sign In</h2>
                <p className="hiw-row__desc">
                  Start by registering a private, secure MediGuide account. Authentication is secured using
                  cryptographic session cookies and user-isolated database records on MongoDB Atlas.
                </p>
                <div className="hiw-row__points">
                  <div className="hiw-point">
                    <CheckCircle2 size={16} className="hiw-point-icon" />
                    <span>No commercial advertising or data tracking</span>
                  </div>
                  <div className="hiw-point">
                    <CheckCircle2 size={16} className="hiw-point-icon" />
                    <span>Private session storage with instant sign-out capability</span>
                  </div>
                </div>
              </div>
              <div className="hiw-row__visual">
                <div className="hiw-card-preview">
                  <div className="hiw-card-preview__header">
                    <ShieldCheck size={20} style={{ color: 'var(--color-primary)' }} />
                    <span>Zero-Trust Privacy</span>
                  </div>
                  <p className="hiw-card-preview__text">
                    Your records are tied strictly to your authenticated session. No other users or outside search engines can index or view your medical documents.
                  </p>
                </div>
              </div>
            </div>

            {/* Step 2 */}
            <div className="hiw-row">
              <div className="hiw-row__num">02</div>
              <div className="hiw-row__content">
                <div className="hiw-row__badge">
                  <UploadCloud size={15} />
                  <span>Secure Ingestion</span>
                </div>
                <h2 className="hiw-row__title">Upload a Supported Laboratory Report</h2>
                <p className="hiw-row__desc">
                  Upload your test panel in PDF format or as a high-resolution photo/scan (PNG, JPEG).
                  Our system verifies file integrity, validates document headers, and stores the file in protected storage.
                </p>
                <div className="hiw-row__points">
                  <div className="hiw-point">
                    <CheckCircle2 size={16} className="hiw-point-icon" />
                    <span>Supports PDF and high-res mobile photo scans</span>
                  </div>
                  <div className="hiw-point">
                    <CheckCircle2 size={16} className="hiw-point-icon" />
                    <span>Automatic size and format validation (up to 10MB)</span>
                  </div>
                </div>
              </div>
              <div className="hiw-row__visual">
                <div className="hiw-card-preview">
                  <div className="hiw-card-preview__header">
                    <FileCheck2 size={20} style={{ color: 'var(--color-primary)' }} />
                    <span>Accepted Formats</span>
                  </div>
                  <div className="hiw-format-tags">
                    <span className="hiw-format-tag">PDF Documents</span>
                    <span className="hiw-format-tag">PNG Images</span>
                    <span className="hiw-format-tag">JPEG Photos</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Step 3 */}
            <div className="hiw-row">
              <div className="hiw-row__num">03</div>
              <div className="hiw-row__content">
                <div className="hiw-row__badge">
                  <FileSpreadsheet size={15} />
                  <span>Extraction & Parsing</span>
                </div>
                <h2 className="hiw-row__title">Review and Confirm Extracted Test Values</h2>
                <p className="hiw-row__desc">
                  MediGuide AI processes the text and numerical data, extracting each biomarker name, measured value,
                  unit of measurement, and normal reference range into a clean, searchable dashboard table.
                </p>
                <div className="hiw-row__points">
                  <div className="hiw-point">
                    <CheckCircle2 size={16} className="hiw-point-icon" />
                    <span>Identifies reference intervals (e.g. 13.8–17.2 g/dL)</span>
                  </div>
                  <div className="hiw-point">
                    <CheckCircle2 size={16} className="hiw-point-icon" />
                    <span>Color-coded visual tags: Normal, Below Range, Above Range</span>
                  </div>
                </div>
              </div>
              <div className="hiw-row__visual">
                <div className="hiw-card-preview">
                  <div className="hiw-card-preview__header">
                    <Layers size={20} style={{ color: 'var(--color-primary)' }} />
                    <span>Structured Biomarker Table</span>
                  </div>
                  <p className="hiw-card-preview__text">
                    Instead of a cluttered 4-page paper printout, your results are presented as an interactive grid with clear status flags.
                  </p>
                </div>
              </div>
            </div>

            {/* Step 4 */}
            <div className="hiw-row">
              <div className="hiw-row__num">04</div>
              <div className="hiw-row__content">
                <div className="hiw-row__badge">
                  <MessageSquareQuote size={15} />
                  <span>AI Health Explainer</span>
                </div>
                <h2 className="hiw-row__title">Ask AI Questions & Prepare for Doctor Appointments</h2>
                <p className="hiw-row__desc">
                  Receive a plain-language summary of what your readings suggest, ask custom health literacy questions
                  powered by Google Gemini, and generate prioritized questions to bring to your physician.
                </p>
                <div className="hiw-row__points">
                  <div className="hiw-point">
                    <CheckCircle2 size={16} className="hiw-point-icon" />
                    <span>Plain-language summaries written for patients</span>
                  </div>
                  <div className="hiw-point">
                    <CheckCircle2 size={16} className="hiw-point-icon" />
                    <span>AI chat grounded exclusively in your uploaded test data</span>
                  </div>
                  <div className="hiw-point">
                    <CheckCircle2 size={16} className="hiw-point-icon" />
                    <span>Custom doctor question suggestions for productive clinic visits</span>
                  </div>
                </div>
              </div>
              <div className="hiw-row__visual">
                <div className="hiw-card-preview">
                  <div className="hiw-card-preview__header">
                    <Sparkles size={20} style={{ color: 'var(--color-primary)' }} />
                    <span>Doctor Preparation</span>
                  </div>
                  <p className="hiw-card-preview__text">
                    "Is my low hemoglobin something we should retest in 3 months?" MediGuide generates customized questions so you never leave the doctor's office with unanswered doubts.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Supported Laboratory Panels ───────────────────────────── */}
      <section className="hiw-supported-section">
        <div className="container">
          <div className="hiw-supported__header">
            <div className="section-label">
              <span aria-hidden="true">◆</span>
              Diagnostic Scope
            </div>
            <h2 className="section-heading">Supported Diagnostic Laboratory Reports</h2>
            <p className="section-body">
              MediGuide AI is designed to understand common routine diagnostic blood panels, metabolic tests, and health screens.
            </p>
          </div>

          <div className="supported-panels-grid">
            {SUPPORTED_REPORTS.map((panel, idx) => (
              <div key={idx} className="supported-panel-card">
                <div className="supported-panel-card__top">
                  <span className="supported-panel-card__badge">{panel.badge}</span>
                </div>
                <h3 className="supported-panel-card__title">{panel.name}</h3>
                <p className="supported-panel-card__purpose">{panel.purpose}</p>
                <div className="supported-panel-card__markers">
                  <strong>Common Markers:</strong> {panel.commonMarkers}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Visual Media Break ────────────────────────────────────── */}
      <section className="hiw-media-section">
        <div className="container">
          <div className="hiw-media-card">
            <div className="hiw-media-img-wrap">
              <img
                src="/images/doctor-consultation.jpg"
                alt="Doctor explaining laboratory test results to patient"
                className="hiw-media-img"
                loading="lazy"
              />
            </div>
            <div className="hiw-media-text">
              <div className="section-label">
                <span aria-hidden="true">◆</span>
                Clinical Perspective
              </div>
              <h2>Empowering Collaborative Care</h2>
              <p>
                Physicians routinely report that appointments are more efficient and productive when patients understand their baseline lab numbers.
                MediGuide AI does not replace your physician — it makes your consultation significantly more meaningful.
              </p>
              <div className="hiw-media-quote">
                "An informed patient is an empowered partner in their own healthcare journey."
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Closing CTA ───────────────────────────────────────────── */}
      <section className="hiw-cta-section">
        <div className="container">
          <div className="hiw-cta-box">
            <h2>Ready to see your lab report in a new light?</h2>
            <p>Upload your report now and receive plain-language explanations in seconds.</p>
            <div className="hiw-cta-actions">
              <Link
                to={isAuthenticated ? '/dashboard' : '/register'}
                className="btn btn-primary--on-dark btn--lg"
              >
                <span>{isAuthenticated ? 'Upload in Dashboard' : 'Get Started Free'}</span>
                <ArrowRight size={18} />
              </Link>
              <Link to="/features" className="btn btn-secondary--on-dark btn--lg">
                <span>Explore Features</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
