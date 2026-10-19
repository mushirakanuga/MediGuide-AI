/**
 * MediGuide AI — HowItWorks
 *
 * Four-step illustrated workflow:
 *  1. Create an account or sign in
 *  2. Upload a supported laboratory report
 *  3. Review and confirm extracted test values
 *  4. Ask AI questions & prepare for doctor appointments
 */

import React from 'react';
import { Link } from 'react-router-dom';
import {
  UserPlus,
  UploadCloud,
  FileSpreadsheet,
  MessageSquareQuote,
  ArrowRight,
  CheckCircle2
} from 'lucide-react';
import './HowItWorks.css';

const STEPS = [
  {
    number: '01',
    icon: UserPlus,
    title: 'Create an account or sign in',
    description:
      'Set up your secure, private profile in under a minute. Your session is protected with encrypted authentication and zero data tracking.',
    badge: 'Quick & Secure',
  },
  {
    number: '02',
    icon: UploadCloud,
    title: 'Upload a supported laboratory report',
    description:
      'Securely upload blood tests, metabolic panels, or pathology summaries in PDF, JPEG, or PNG format with instant client validation.',
    badge: 'Multi-Format Support',
  },
  {
    number: '03',
    icon: FileSpreadsheet,
    title: 'Review and confirm extracted test values',
    description:
      'MediGuide extracts each biomarker, measured value, unit of measurement, and normal reference interval into a clear, structured table.',
    badge: 'Biomarker Extraction',
  },
  {
    number: '04',
    icon: MessageSquareQuote,
    title: 'Ask AI questions & prepare for appointments',
    description:
      'Receive instant plain-language explanations, chat in depth about unfamiliar metrics with Gemini AI, and save tailored questions for your physician.',
    badge: 'Health Literacy Q&A',
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="how-it-works" aria-labelledby="hiw-heading">
      <div className="container">
        {/* Header */}
        <div className="how-it-works__intro">
          <div className="section-label">
            <span aria-hidden="true">◆</span>
            Simple 4-Step Process
          </div>
          <h2 id="hiw-heading" className="section-heading how-it-works__heading">
            How MediGuide AI transforms your lab experience.
          </h2>
          <p className="section-body">
            From dense clinical paperwork to crystal-clear personal health comprehension in four intuitive steps.
          </p>
        </div>

        {/* 4 Steps Grid */}
        <div className="how-it-works__steps-grid">
          {STEPS.map(({ number, icon: Icon, title, description, badge }, index) => (
            <div key={number} className="hiw-step-card">
              <div className="hiw-step-card__top">
                <span className="hiw-step-card__number">{number}</span>
                <span className="hiw-step-card__badge">{badge}</span>
              </div>

              <div className="hiw-step-card__icon-box">
                <Icon size={24} strokeWidth={2.2} />
              </div>

              <h3 className="hiw-step-card__title">{title}</h3>
              <p className="hiw-step-card__desc">{description}</p>

              <div className="hiw-step-card__check">
                <CheckCircle2 size={15} />
                <span>Step {index + 1} of 4</span>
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
