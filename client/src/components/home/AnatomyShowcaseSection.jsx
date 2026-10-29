/**
 * MediGuide AI — Cinematic 3D Anatomy Showcase Section
 *
 * Dedicated homepage section showcasing:
 * - 3D Human Body Digital Twin with selectable glowing organs
 * - Cinematic 33-vertebra spine scanning reveal
 * - Real-world biomarker scenario presets
 * - Direct transition to patient report upload
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Layers,
  Sparkles,
  Heart,
  Droplets,
  ShieldCheck,
  ArrowRight,
  FlaskConical,
  Eye,
  CheckCircle2,
} from 'lucide-react';
import AnatomyWorkspace from '../3d/AnatomyWorkspace';
import { useAuth } from '../../context/AuthContext';
import './AnatomyShowcaseSection.css';

// Preset clinical report scenarios for interactive demonstration
const DEMO_SCENARIOS = {
  metabolic: {
    id: 'metabolic',
    title: 'Metabolic & Lipid Panel',
    icon: Heart,
    report: {
      originalFilename: 'Demo_Cardiometabolic_Profile.pdf',
      extractedData: {
        values: [
          { label: 'Total Serum Cholesterol', value: '215', unit: 'mg/dL', referenceRange: '< 200' },
          { label: 'Triglycerides', value: '165', unit: 'mg/dL', referenceRange: '< 150' },
          { label: 'HDL Cholesterol', value: '44', unit: 'mg/dL', referenceRange: '> 40' },
          { label: 'LDL Cholesterol', value: '138', unit: 'mg/dL', referenceRange: '< 100' },
          { label: 'Fasting Blood Glucose', value: '104', unit: 'mg/dL', referenceRange: '70–99' },
          { label: 'Hemoglobin A1c (HbA1c)', value: '5.8', unit: '%', referenceRange: '< 5.7' },
          { label: 'Serum Creatinine', value: '0.98', unit: 'mg/dL', referenceRange: '0.74–1.35' },
          { label: 'Alanine Aminotransferase (ALT)', value: '32', unit: 'U/L', referenceRange: '7–56' },
        ],
      },
    },
    defaultOrgan: 'heart',
    defaultMode: 'body',
  },

  orthopedic: {
    id: 'orthopedic',
    title: 'Axial Spine & Bone Profile',
    icon: Layers,
    report: {
      originalFilename: 'Demo_Orthopedic_Bone_Metabolism.pdf',
      extractedData: {
        values: [
          { label: 'Serum Calcium', value: '9.3', unit: 'mg/dL', referenceRange: '8.6–10.2' },
          { label: '25-Hydroxy Vitamin D', value: '22', unit: 'ng/mL', referenceRange: '30–100' },
          { label: 'Alkaline Phosphatase (ALP)', value: '88', unit: 'U/L', referenceRange: '44–147' },
          { label: 'C-Reactive Protein (CRP)', value: '1.8', unit: 'mg/L', referenceRange: '< 3.0' },
          { label: 'Phosphorus', value: '3.4', unit: 'mg/dL', referenceRange: '2.5–4.5' },
        ],
      },
    },
    defaultOrgan: 'spine',
    defaultMode: 'spine',
  },

  renal_hepatic: {
    id: 'renal_hepatic',
    title: 'Hepatic & Renal Panel',
    icon: Droplets,
    report: {
      originalFilename: 'Demo_Comprehensive_Liver_Kidney.pdf',
      extractedData: {
        values: [
          { label: 'Serum Creatinine', value: '1.42', unit: 'mg/dL', referenceRange: '0.74–1.35' },
          { label: 'Blood Urea Nitrogen (BUN)', value: '26', unit: 'mg/dL', referenceRange: '7–20' },
          { label: 'eGFR', value: '54', unit: 'mL/min', referenceRange: '> 60' },
          { label: 'Alanine Aminotransferase (ALT)', value: '62', unit: 'U/L', referenceRange: '7–56' },
          { label: 'Aspartate Aminotransferase (AST)', value: '48', unit: 'U/L', referenceRange: '8–48' },
          { label: 'Total Bilirubin', value: '0.8', unit: 'mg/dL', referenceRange: '0.2–1.2' },
        ],
      },
    },
    defaultOrgan: 'kidneys',
    defaultMode: 'body',
  },
};

export default function AnatomyShowcaseSection() {
  const { isAuthenticated } = useAuth();
  const [activeScenarioKey, setActiveScenarioKey] = useState('metabolic');

  const currentScenario = DEMO_SCENARIOS[activeScenarioKey];

  return (
    <section className="anatomy-showcase-section" aria-labelledby="showcase-heading">
      <div className="container">
        {/* Section Header */}
        <div className="showcase-header">
          <div className="showcase-tag">
            <Sparkles size={14} className="text-cyan" />
            <span>CLINICAL 3D ANATOMICAL ENGINE</span>
          </div>

          <h2 id="showcase-heading" className="showcase-title">
            Cinematic 3D Digital Twin &amp;{' '}
            <span className="gradient-text">Sequential Spine Scan</span>
          </h2>

          <p className="showcase-subtitle">
            Explore how complex clinical blood work maps directly to human physiology.
            Select an organ to inspect educational telemetry, or trigger the 33-vertebra orthopedic spine scanner.
          </p>

          {/* Scenario Selector Pills */}
          <div className="scenario-switcher-row" role="tablist" aria-label="Demo clinical scenarios">
            {Object.values(DEMO_SCENARIOS).map((scenario) => {
              const Icon = scenario.icon;
              const isSelected = activeScenarioKey === scenario.id;
              return (
                <button
                  key={scenario.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`scenario-btn ${isSelected ? 'active' : ''}`}
                  onClick={() => setActiveScenarioKey(scenario.id)}
                >
                  <Icon size={16} />
                  <span>{scenario.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Master Interactive Workspace */}
        <div className="showcase-workspace-wrapper">
          <AnatomyWorkspace
            key={currentScenario.id}
            report={currentScenario.report}
            initialOrgan={currentScenario.defaultOrgan}
            initialMode={currentScenario.defaultMode}
            title={`${currentScenario.title} • 3D Telemetry`}
            subtitle="Rotate, zoom, and select anatomical structures to inspect correlated biomarkers."
          />
        </div>

        {/* Value Proposition Strip */}
        <div className="showcase-footer-strip">
          <div className="showcase-strip-info">
            <ShieldCheck size={20} className="text-cyan" />
            <div>
              <div className="strip-title">Have your own lab test report?</div>
              <div className="strip-sub">
                Upload your document to generate an instant personalized 3D anatomical breakdown.
              </div>
            </div>
          </div>

          <Link
            to={isAuthenticated ? '/dashboard' : '/register'}
            className="btn btn-primary showcase-cta-btn"
          >
            <span>Analyze My Report in 3D</span>
            <ArrowRight size={17} />
          </Link>
        </div>
      </div>
    </section>
  );
}

