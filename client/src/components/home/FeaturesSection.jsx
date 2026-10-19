/**
 * MediGuide AI — FeaturesSection
 *
 * Displays the 6 core healthcare feature cards:
 *  1. AI-Powered Lab Report Explanations
 *  2. Easy-to-Understand Test Results
 *  3. Ask Questions About Your Report
 *  4. Report History and Management
 *  5. Personalized Appointment Preparation
 *  6. Secure Account-Based Access
 */

import React from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  BarChart3,
  MessageSquareHeart,
  FolderKanban,
  ClipboardList,
  ShieldCheck,
  ArrowRight
} from 'lucide-react';
import './FeaturesSection.css';

const FEATURE_CARDS = [
  {
    id: 'ai-explanations',
    icon: Sparkles,
    badge: 'AI Intelligence',
    title: 'AI-Powered Lab Report Explanations',
    description:
      'Translates dense clinical terminology, complex abbreviations, and numerical measurements into plain, supportive explanations you can actually comprehend.',
    highlight: 'Contextual clarity without medical jargon or anxiety.',
  },
  {
    id: 'test-results',
    icon: BarChart3,
    badge: 'Visual Clarity',
    title: 'Easy-to-Understand Test Results',
    description:
      'Instantly see where your biomarkers fall with clean reference-range indicators. Quickly recognize normal, low, and high readings with color-coded status pills.',
    highlight: 'Clear visual status indicators for every biomarker.',
  },
  {
    id: 'ask-questions',
    icon: MessageSquareHeart,
    badge: 'Interactive Q&A',
    title: 'Ask Questions About Your Report',
    description:
      'Have questions about a specific biological marker or unit? Chat with our Google Gemini-powered health assistant grounded strictly in your uploaded lab data.',
    highlight: 'Grounded conversation focused on health literacy.',
  },
  {
    id: 'report-history',
    icon: FolderKanban,
    badge: 'Organization',
    title: 'Report History and Management',
    description:
      'Keep all your diagnostic documents in one organized, secure digital timeline. Filter and review your previous panels without digging through scattered paperwork.',
    highlight: 'A structured, private archive for all your lab work.',
  },
  {
    id: 'appointment-prep',
    icon: ClipboardList,
    badge: 'Doctor Consultation',
    title: 'Personalized Appointment Preparation',
    description:
      'Convert lab anxiety into productive consultations. Automatically generate prioritized questions tailored to your specific lab results before meeting your doctor.',
    highlight: 'Arrive at your appointment confident and prepared.',
  },
  {
    id: 'secure-access',
    icon: ShieldCheck,
    badge: 'Privacy & Security',
    title: 'Secure Account-Based Access',
    description:
      'Your health documents are protected by isolated user-partitioned storage, encrypted transport, and strict privacy principles. Your data is never sold.',
    highlight: 'Zero-trust architecture with complete user control.',
  },
];

export default function FeaturesSection() {
  return (
    <section id="features" className="features-section" aria-labelledby="features-heading">
      <div className="container">
        {/* Header */}
        <div className="features-section__header">
          <div className="section-label">
            <span aria-hidden="true">◆</span>
            Core Capabilities
          </div>
          <h2 id="features-heading" className="section-heading">
            Everything you need to navigate diagnostic health data.
          </h2>
          <p className="section-body features-section__intro">
            MediGuide AI bridges the gap between laboratory technology and patient comprehension,
            empowering you with clarity, context, and consultation readiness.
          </p>
        </div>

        {/* 6 Cards Grid */}
        <div className="features-grid">
          {FEATURE_CARDS.map(({ id, icon: Icon, badge, title, description, highlight }) => (
            <article key={id} className="feature-card">
              <div className="feature-card__top">
                <div className="feature-card__icon-wrap" aria-hidden="true">
                  <Icon size={22} strokeWidth={2.2} />
                </div>
                <span className="feature-card__badge">{badge}</span>
              </div>

              <h3 className="feature-card__title">{title}</h3>
              <p className="feature-card__desc">{description}</p>

              <div className="feature-card__highlight">
                <span className="feature-card__highlight-dot" aria-hidden="true" />
                <span>{highlight}</span>
              </div>
            </article>
          ))}
        </div>

        {/* Explore all features link */}
        <div className="features-section__footer">
          <Link to="/features" className="btn btn-secondary btn--lg">
            <span>Explore In-Depth Feature Breakdown</span>
            <ArrowRight size={18} />
          </Link>
        </div>
      </div>
    </section>
  );
}
