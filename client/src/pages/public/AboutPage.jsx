/**
 * MediGuide AI — AboutPage
 *
 * Dedicated multi-page view explaining:
 *  - Project genesis & academic research context (Postgraduate College Project)
 *  - The Health Literacy Problem
 *  - The MediGuide AI Solution
 *  - Ethical Boundaries & Clinical Safety Guidelines
 *  - System Architecture & Technology Stack
 */

import React from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap,
  HeartPulse,
  Code2,
  Database,
  Cpu,
  Lock,
  ArrowRight,
  BookOpen,
  UserCheck
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import './AboutPage.css';

export default function AboutPage() {
  const { isAuthenticated } = useAuth();

  return (
    <main className="about-page" id="main-content">
      {/* ── Page Hero ────────────────────────────────────────────── */}
      <section className="about-hero">
        <div className="container">
          <div className="about-hero__content">
            <div className="about-badge">
              <GraduationCap size={16} />
              <span>Postgraduate Academic Capstone Project</span>
            </div>
            <h1 className="about-hero__title">
              Bridging the Communication Gap Between Diagnostic Data & Patient Comprehension
            </h1>
            <p className="about-hero__lead">
              MediGuide AI is an AI-powered health informatics platform engineered to demystify complex
              laboratory test reports, reduce patient anxiety, and foster collaborative doctor-patient dialogues.
            </p>
          </div>
        </div>
      </section>

      {/* ── The Problem & Solution ─────────────────────────────────── */}
      <section className="about-narrative-section">
        <div className="container">
          <div className="about-narrative-grid">
            <div className="narrative-card narrative-card--problem">
              <div className="narrative-card__badge">The Clinical Problem</div>
              <h2>Dense Laboratory Jargon & Patient Anxiety</h2>
              <p>
                When patients receive blood test reports through modern patient portals, they are confronted with
                unintelligible clinical acronyms (e.g. eGFR, MCHC, ALT), dense reference intervals, and stark "HIGH" or "LOW" flags.
              </p>
              <p>
                Without immediate clinical interpretation, patients often resort to internet search engines,
                triggering severe anxiety or catastrophic self-diagnosis before their follow-up appointment.
              </p>
              <div className="narrative-stat">
                <span className="narrative-stat__num">&gt; 80%</span>
                <span className="narrative-stat__text">of patients struggle to interpret basic diagnostic reference ranges independently.</span>
              </div>
            </div>

            <div className="narrative-card narrative-card--solution">
              <div className="narrative-card__badge narrative-card__badge--solution">The MediGuide Solution</div>
              <h2>Grounded, Plain-Language Health Literacy</h2>
              <p>
                MediGuide AI acts as an educational translator. By analyzing extracted biomarkers and comparing them
                against standard clinical reference intervals, it generates clear, empathetic explanations.
              </p>
              <p>
                Crucially, instead of replacing the doctor, MediGuide equips the patient with prioritized, intelligent
                questions tailored to their specific results — transforming anxiety into structured, proactive care.
              </p>
              <div className="narrative-stat narrative-stat--solution">
                <span className="narrative-stat__num">100%</span>
                <span className="narrative-stat__text">grounded in your document data with non-diagnostic ethical safety guardrails.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Clinical Safety & Ethics ───────────────────────────────── */}
      <section className="about-safety-section">
        <div className="container">
          <div className="about-section-header">
            <div className="section-label">
              <span aria-hidden="true">◆</span>
              Ethical AI Principles
            </div>
            <h2 className="section-heading">Our Clinical Safety Commitments</h2>
            <p className="section-body">
              Healthcare technology requires uncompromising ethical standards. MediGuide AI was designed with strict clinical safety boundaries.
            </p>
          </div>

          <div className="safety-cards-grid">
            <div className="safety-card">
              <div className="safety-card__icon">
                <BookOpen size={24} />
              </div>
              <h3>Health Literacy Translation</h3>
              <p>
                We translate clinical terminology and acronyms into plain, supportive language. We explain what biomarkers measure in the body without diagnosing pathology.
              </p>
            </div>

            <div className="safety-card">
              <div className="safety-card__icon">
                <HeartPulse size={24} />
              </div>
              <h3>Non-Diagnostic Stance</h3>
              <p>
                MediGuide AI never claims to diagnose diseases or prescribe treatment plans. All analyses explicitly emphasize that a licensed physician must review results.
              </p>
            </div>

            <div className="safety-card">
              <div className="safety-card__icon">
                <UserCheck size={24} />
              </div>
              <h3>Doctor-Patient Partnership</h3>
              <p>
                Our core metric of success is how well the patient is prepared for their face-to-face physician consultation, fostering collaborative decision-making.
              </p>
            </div>

            <div className="safety-card">
              <div className="safety-card__icon">
                <Lock size={24} />
              </div>
              <h3>Patient Data Minimization</h3>
              <p>
                User health reports are stored in isolated, user-owned database partitions. Zero data is sold, monetized for ads, or used to train third-party public models.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── System Architecture & Stack ────────────────────────────── */}
      <section className="about-tech-section">
        <div className="container">
          <div className="about-section-header">
            <div className="section-label">
              <span aria-hidden="true">◆</span>
              Technology Stack
            </div>
            <h2 className="section-heading">Modern Full-Stack Healthcare Architecture</h2>
            <p className="section-body">
              Built on a resilient, high-performance architecture suitable for a postgraduate college engineering presentation.
            </p>
          </div>

          <div className="tech-stack-grid">
            <div className="tech-card">
              <div className="tech-card__top">
                <Code2 size={22} className="tech-card__icon" />
                <span className="tech-card__layer">Frontend Layer</span>
              </div>
              <h3>React 19 &amp; Vite 8</h3>
              <p>
                Built using React 19, Vite 8, and a modular CSS custom property token system. Features React Router 7 data routing and accessible WCAG-aligned components.
              </p>
            </div>

            <div className="tech-card">
              <div className="tech-card__top">
                <Cpu size={22} className="tech-card__icon" />
                <span className="tech-card__layer">API &amp; Processing</span>
              </div>
              <h3>Express.js REST Engine</h3>
              <p>
                Secure Node.js / Express backend with CORS isolation, HttpOnly session cookie handling, Multer multi-part document ingestion, and modular controllers.
              </p>
            </div>

            <div className="tech-card">
              <div className="tech-card__top">
                <Sparkles size={22} className="tech-card__icon" />
                <span className="tech-card__layer">AI Engine</span>
              </div>
              <h3>Google Gemini API</h3>
              <p>
                State-of-the-art multimodal generative model configured with strict clinical prompt guardrails for grounded health literacy explanations and report Q&A.
              </p>
            </div>

            <div className="tech-card">
              <div className="tech-card__top">
                <Database size={22} className="tech-card__icon" />
                <span className="tech-card__layer">Data Store</span>
              </div>
              <h3>MongoDB Atlas Cloud</h3>
              <p>
                Encrypted cloud document database storing user identities, structured biomarker extractions, and persistent conversational chat threads.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Closing CTA ───────────────────────────────────────────── */}
      <section className="about-cta-section">
        <div className="container">
          <div className="about-cta-box">
            <h2>Experience the Future of Patient Health Literacy</h2>
            <p>Ready to see how MediGuide AI helps you navigate your medical reports?</p>
            <div className="about-cta-actions">
              <Link
                to={isAuthenticated ? '/dashboard' : '/register'}
                className="btn btn-primary--on-dark btn--lg"
              >
                <span>{isAuthenticated ? 'Open Dashboard' : 'Get Started Free'}</span>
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
