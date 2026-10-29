/**
 * MediGuide AI — Medical Scanner HUD
 *
 * Cinematic high-tech medical scanning HUD overlay.
 * Features:
 * - Sweeping laser scan beam with glowing particle trails
 * - Live ECG pulse telemetry animation
 * - OCR & biomarker parsing telemetry status updates
 * - Holographic corner crosshairs and coordinate grid
 */

import React, { useState, useEffect } from 'react';
import {
  Activity,
  Cpu,
  Layers,
  Sparkles,
  ShieldCheck,
  Search,
} from 'lucide-react';
import './MedicalScannerHUD.css';

const SCAN_PHASES = [
  { label: 'CALIBRATING OPTICAL SENSORS', sub: 'Initializing high-fidelity biomedical OCR' },
  { label: 'EXTRACTING BIOMARKER ARRAYS', sub: 'Isolating reference intervals & lab analytes' },
  { label: 'CROSS-REFERENCING CLINICAL ATLAS', sub: 'Mapping biomarkers to 3D anatomical systems' },
  { label: 'GEMINI MEDICAL AI SYNTHESIS', sub: 'Generating personalized lay-language explanations' },
  { label: 'DIGITAL TWIN TELEMETRY READY', sub: 'Assembling interactive anatomical correlations' },
];

export default function MedicalScannerHUD({
  fileName = 'Medical_Report.pdf',
  fileType = 'application/pdf',
  progress = 68,
  statusMessage = 'Analyzing clinical markers with MediGuide AI...',
}) {
  const [currentPhaseIndex, setCurrentPhaseIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentPhaseIndex((prev) => (prev + 1) % SCAN_PHASES.length);
    }, 2400);
    return () => clearInterval(interval);
  }, []);

  const phase = SCAN_PHASES[currentPhaseIndex];

  return (
    <div className="medical-scanner-hud-container" role="status" aria-live="polite">
      {/* Background Holographic Grid */}
      <div className="scanner-hud-grid" />

      {/* Sweeping Laser Scan Line */}
      <div className="scanner-laser-beam">
        <div className="laser-beam-line" />
        <div className="laser-beam-glow" />
      </div>

      {/* Corner Bracket Reticles */}
      <div className="hud-corner hud-top-left" />
      <div className="hud-corner hud-top-right" />
      <div className="hud-corner hud-bottom-left" />
      <div className="hud-corner hud-bottom-right" />

      {/* Main Scanner Centerpiece */}
      <div className="scanner-hud-content">
        {/* Animated ECG Pulse Waveform */}
        <div className="scanner-ecg-pulse-wrapper">
          <svg
            className="scanner-ecg-svg"
            viewBox="0 0 500 60"
            preserveAspectRatio="none"
          >
            <path
              className="ecg-base-line"
              d="M 0 30 L 120 30 L 130 15 L 140 45 L 150 10 L 160 50 L 170 30 L 250 30 L 260 20 L 270 40 L 280 30 L 370 30 L 380 12 L 390 48 L 400 30 L 500 30"
            />
            <path
              className="ecg-glow-line"
              d="M 0 30 L 120 30 L 130 15 L 140 45 L 150 10 L 160 50 L 170 30 L 250 30 L 260 20 L 270 40 L 280 30 L 370 30 L 380 12 L 390 48 L 400 30 L 500 30"
            />
          </svg>
        </div>

        {/* File and Status Readout */}
        <div className="scanner-target-badge">
          <Search size={14} className="text-cyan animate-pulse" />
          <span className="scanner-filename">{fileName}</span>
          <span className="scanner-file-tag">{fileType.includes('pdf') ? 'PDF' : 'IMAGE'}</span>
        </div>

        {/* Phase Telemetry */}
        <div className="scanner-phase-block">
          <div className="phase-title-row">
            <span className="phase-ping-dot" />
            <span className="phase-title">{phase.label}</span>
          </div>
          <p className="phase-sub">{phase.sub}</p>
        </div>

        {/* High-tech Progress Bar */}
        <div className="scanner-progress-row">
          <div className="scanner-progress-track">
            <div
              className="scanner-progress-bar"
              style={{ width: `${Math.max(15, Math.min(progress, 100))}%` }}
            />
          </div>
          <span className="scanner-progress-val">{Math.round(progress)}%</span>
        </div>

        {/* Security & System Watermark */}
        <div className="scanner-footer-meta">
          <div className="meta-item">
            <ShieldCheck size={13} className="text-emerald" />
            <span>HIPAA-COMPLIANT AES-256 VAULT</span>
          </div>
          <div className="meta-item">
            <Cpu size={13} className="text-cyan" />
            <span>GEMINI CLINICAL REASONING</span>
          </div>
        </div>
      </div>
    </div>
  );
}

