/**
 * MediGuide AI — Professional HowItWorks
 *
 * Three-step clinical workflow:
 *  1. Upload Report
 *  2. Review Extracted Results
 *  3. Understand Your Report & Doctor Prep
 */

import React from 'react';
import { Link } from 'react-router-dom';
import {
  UploadCloud,
  FileSpreadsheet,
  HeartPulse,
  ArrowRight,
  CheckCircle2,
  Layers
} from 'lucide-react';
import './HowItWorks.css';

const STEPS = [
  {
    number: '01',
    icon: UploadCloud,
    title: 'Upload Lab Report',
    description:
      'Securely drag and drop your clinical blood tests, metabolic panels, or pathology summaries in PDF, JPEG, or PNG format with instantaneous client validation.',
    badge: 'Multi-Format Ingestion',
    accentColor: '#3B82F6',
    bgLight: 'rgba(59, 130, 246, 0.12)',
    borderColor: 'rgba(59, 130, 246, 0.28)',
  },
  {
    number: '02',
    icon: FileSpreadsheet,
    title: 'Review Extracted Biomarkers',
    description:
      'MediGuide identifies measured values, physiological units, and laboratory reference intervals into an organized, interactive clinical table.',
    badge: 'Biomarker Extraction',
    accentColor: '#0EA5E9',
    bgLight: 'rgba(14, 165, 233, 0.12)',
    borderColor: 'rgba(14, 165, 233, 0.28)',
  },
  {
    number: '03',
    icon: HeartPulse,
    title: 'Understand & Prepare for Doctor',
    description:
      'Receive plain-language explanations powered by Gemini AI, explore unfamiliar readings, and prepare tailored questions for your physician consultation.',
    badge: 'Patient Health Literacy',
    accentColor: '#10B981',
    bgLight: 'rgba(16, 185, 129, 0.12)',
    borderColor: 'rgba(16, 185, 129, 0.28)',
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="how-it-works" aria-labelledby="hiw-heading">
      <div className="container">
        {/* Header */}
        <div className="how-it-works__intro">
          <div className="section-label">
            <Layers size={14} />
            <span>Structured 3-Step Process</span>
          </div>
          <h2 id="hiw-heading" className="section-heading how-it-works__heading">
            How MediGuide AI simplifies complex lab results.
          </h2>
          <p className="section-body">
            From dense diagnostic paperwork to clear personal health literacy in three simple, patient-centered steps.
          </p>
        </div>

        {/* 3 Steps Grid */}
        <div className="how-it-works__steps-grid">
          {STEPS.map(({ number, icon: Icon, title, description, badge, accentColor, bgLight, borderColor }, index) => (
            <div key={number} className="hiw-step-card">
              <div className="hiw-step-card__top">
                <span className="hiw-step-card__number" style={{ color: accentColor }}>
                  {number}
                </span>
                <span className="hiw-step-card__badge">{badge}</span>
              </div>

              <div
                className="hiw-step-card__icon-box"
                style={{
                  backgroundColor: bgLight,
                  borderColor: borderColor,
                  color: accentColor,
                }}
              >
                <Icon size={24} strokeWidth={2.2} />
              </div>

              <h3 className="hiw-step-card__title">{title}</h3>
              <p className="hiw-step-card__desc">{description}</p>

              <div className="hiw-step-card__check">
                <CheckCircle2 size={15} style={{ color: accentColor }} />
                <span>Phase {index + 1} of 3</span>
              </div>
            </div>
          ))}
        </div>

        {/* How It Works Call to Action */}
        <div className="how-it-works__cta-row">
          <Link to="/how-it-works" className="btn btn-secondary btn--lg">
            <span>View Full Technical & Supported Reports Guide</span>
            <ArrowRight size={18} />
          </Link>
        </div>
      </div>
    </section>
  );
}
