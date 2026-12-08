/**
 * MediGuide AI — 3D Anatomy & Spine Interactive Workspace
 *
 * Master visual hub bringing together:
 * - 3D Human Body Digital Twin with real-time organ lighting and raycasting
 * - Cinematic 33-Vertebra Orthopedic Spine Scan with sequential reveals
 * - Accessible Anatomical Navigator dock
 * - Contextual Biomarker Intelligence Panel
 * - Smooth mode switching between Full Body and Spine
 */

import React, { useState, useCallback, lazy, Suspense } from 'react';
const HumanBody3D = lazy(() => import('./HumanBody3D'));
const SpineViewer3D = lazy(() => import('./SpineViewer3D'));
import AnatomyNavigator from './AnatomyNavigator';
import AnatomyIntelligencePanel from './AnatomyIntelligencePanel';
import {
  User,
  Layers,
  Sparkles,
  Info,
  Maximize2,
  Sliders,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import './AnatomyWorkspace.css';

export default function AnatomyWorkspace({
  report = null,
  initialOrgan = 'heart',
  initialMode = 'body', // 'body' | 'spine'
  onAskAI = null,
  compact = false,
  title = 'Interactive 3D Anatomical Digital Twin',
  subtitle = 'Inspect physiological systems and correlate clinical biomarkers in real-time 3D.',
}) {
  const [viewMode, setViewMode] = useState(initialMode); // 'body' | 'spine'
  const [selectedOrgan, setSelectedOrgan] = useState(initialOrgan);
  const [isPanelOpen, setIsPanelOpen] = useState(true);

  // When user selects organ from navigator or 3D body
  const handleSelectOrgan = useCallback((organId) => {
    setSelectedOrgan(organId);
    setIsPanelOpen(true);
    if (organId === 'spine' && viewMode === 'body') {
      // Allow user to switch to spine or view spine in body
    }
  }, [viewMode]);

  // Switch to dedicated spine mode
  const handleSwitchToSpine = useCallback(() => {
    setViewMode('spine');
    setSelectedOrgan('spine');
  }, []);

  return (
    <div className={`anatomy-workspace-container ${compact ? 'compact-layout' : ''}`}>
      {/* Top Workspace Header & Mode Controls */}
      <div className="workspace-header">
        <div className="workspace-title-block">
          <div className="workspace-badge">
            <span className="badge-pulse-indicator" />
            <span>CLINICAL 3D DIGITAL TWIN</span>
          </div>
          <h2 className="workspace-heading">{title}</h2>
          {subtitle && <p className="workspace-subheading">{subtitle}</p>}
        </div>

        {/* View Mode Switcher: Full Body vs Axial Spine */}
        <div className="workspace-mode-toggle" role="group" aria-label="3D View Mode">
          <button
            type="button"
            className={`mode-btn ${viewMode === 'body' ? 'active' : ''}`}
            onClick={() => setViewMode('body')}
          >
            <User size={15} />
            <span>Full Body 3D</span>
          </button>

          <button
            type="button"
            className={`mode-btn ${viewMode === 'spine' ? 'active' : ''}`}
            onClick={() => setViewMode('spine')}
          >
            <Layers size={15} />
            <span>Cinematic Spine</span>
          </button>
        </div>
      </div>

      {/* Accessible Organ Selector Navigation Dock (Top of Canvas) */}
      {viewMode === 'body' && (
        <div className="workspace-navigator-row">
          <AnatomyNavigator
            selectedOrgan={selectedOrgan}
            onSelectOrgan={handleSelectOrgan}
            report={report}
            layout="horizontal"
          />
        </div>
      )}

      {/* Main 3D Viewport & Intelligence Stage */}
      <div className="workspace-stage">
        {/* 3D Canvas Area */}
        <div className="workspace-canvas-stage">
          <Suspense
            fallback={
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  minHeight: '500px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#e8d3ff',
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  letterSpacing: '0.02em',
                }}
              >
                Loading 3D anatomical viewer…
              </div>
            }
          >
            {viewMode === 'body' ? (
              <HumanBody3D
                selectedOrgan={selectedOrgan}
                onSelectOrgan={handleSelectOrgan}
                report={report}
              />
            ) : (
              <SpineViewer3D
                onSelectVertebra={(vert) => {
                  // Vertebra selected inside spine viewer
                }}
              />
            )}
          </Suspense>

          {/* Floating Action to Toggle Intelligence Panel */}
          <button
            type="button"
            className={`workspace-toggle-panel-btn ${isPanelOpen ? 'panel-is-open' : ''}`}
            onClick={() => setIsPanelOpen(!isPanelOpen)}
            title={isPanelOpen ? 'Hide Clinical Intelligence Panel' : 'Show Clinical Intelligence Panel'}
            aria-label="Toggle Clinical Intelligence Panel"
          >
            <Info size={16} />
            <span>{isPanelOpen ? 'Hide Data Panel' : 'Show Clinical Data'}</span>
          </button>
        </div>

        {/* Docked / Floating Intelligence Panel */}
        {isPanelOpen && (
          <div className="workspace-intel-dock">
            <AnatomyIntelligencePanel
              selectedOrganId={selectedOrgan}
              report={report}
              onClose={() => setIsPanelOpen(false)}
              onSwitchToSpine={handleSwitchToSpine}
              onAskAI={onAskAI}
            />
          </div>
        )}
      </div>
    </div>
  );
}

