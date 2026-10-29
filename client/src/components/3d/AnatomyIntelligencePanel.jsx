/**
 * MediGuide AI — Anatomy Intelligence Panel
 *
 * Contextual clinical HUD panel displaying:
 * - Selected anatomical organ/structure profile & Latin terminology
 * - Educational physiological summary
 * - Real-time correlation with patient lab report biomarkers (when available)
 * - Strict medical compliance: never fabricates missing lab results
 * - Quick "Ask AI Assistant" and "Spine Deep-Dive" interactive triggers
 */

import React, { useMemo } from 'react';
import {
  ANATOMICAL_SYSTEMS,
  mapReportToAnatomy,
} from '../../utils/biomarkerAnatomyMap';
import {
  Activity,
  CheckCircle2,
  AlertTriangle,
  Info,
  Sparkles,
  ChevronRight,
  X,
  Layers,
  HeartPulse,
  MessageSquareHeart,
} from 'lucide-react';
import './AnatomyIntelligencePanel.css';

export default function AnatomyIntelligencePanel({
  selectedOrganId = 'heart',
  report = null,
  onClose = null,
  onSwitchToSpine = null,
  onAskAI = null,
}) {
  // Map current report data to anatomy
  const anatomyData = useMemo(() => {
    return mapReportToAnatomy(report);
  }, [report]);

  const organProfile = ANATOMICAL_SYSTEMS[selectedOrganId] || ANATOMICAL_SYSTEMS.heart;
  const organReportData = anatomyData[selectedOrganId] || {
    markers: [],
    hasData: false,
    statusSummary: 'none',
  };

  const hasLabData = organReportData.hasData && organReportData.markers.length > 0;

  const handleAskAI = () => {
    if (onAskAI) {
      onAskAI(organProfile, organReportData.markers);
    }
  };

  return (
    <aside className="anatomy-intel-panel" aria-label={`Anatomical information for ${organProfile.name}`}>
      {/* Panel Top Bar */}
      <div className="intel-panel-header">
        <div className="intel-category-wrap">
          <span className="intel-system-category">{organProfile.category}</span>
          {organProfile.latinName && (
            <span className="intel-latin-name">({organProfile.latinName})</span>
          )}
        </div>
        {onClose && (
          <button
            type="button"
            className="intel-close-btn"
            onClick={onClose}
            aria-label="Close details"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* Organ Title & Status Header */}
      <div className="intel-title-row">
        <div className="intel-title-main">
          <div
            className="intel-organ-dot"
            style={{
              backgroundColor: organProfile.color || '#00f5ff',
              boxShadow: `0 0 10px ${organProfile.color || '#00f5ff'}`,
            }}
          />
          <h3 className="intel-organ-name">{organProfile.name}</h3>
        </div>

        {hasLabData && (
          <span
            className={`intel-status-pill ${
              organReportData.statusSummary === 'attention' ? 'status-attention' : 'status-optimal'
            }`}
          >
            {organReportData.statusSummary === 'attention' ? (
              <>
                <AlertTriangle size={12} /> Review Needed
              </>
            ) : (
              <>
                <CheckCircle2 size={12} /> Biomarkers Optimal
              </>
            )}
          </span>
        )}
      </div>

      {/* Physiological Function Summary */}
      <div className="intel-section-card function-card">
        <div className="section-label">
          <Activity size={13} className="text-cyan" />
          <span>Physiological Function</span>
        </div>
        <p className="intel-body-text">{organProfile.description}</p>
        <p className="intel-secondary-text">{organProfile.functionSummary}</p>
      </div>

      {/* Correlated Report Biomarkers */}
      <div className="intel-section-card biomarkers-card">
        <div className="section-label">
          <HeartPulse size={13} className="text-cyan" />
          <span>Clinical Biomarker Correlates</span>
          {hasLabData && (
            <span className="markers-count-badge">
              {organReportData.markers.length} {organReportData.markers.length === 1 ? 'marker' : 'markers'}
            </span>
          )}
        </div>

        {hasLabData ? (
          <div className="biomarker-items-list">
            {organReportData.markers.map((marker, idx) => (
              <div key={`${marker.label}-${idx}`} className="biomarker-item-row">
                <div className="marker-main-col">
                  <div className="marker-label">{marker.label}</div>
                  <div className="marker-range">Ref: {marker.referenceRange}</div>
                </div>

                <div className="marker-val-col">
                  <div className="marker-value">
                    {marker.value} <span className="marker-unit">{marker.unit}</span>
                  </div>
                  <span
                    className={`marker-badge badge-${
                      marker.status?.type === 'high' || marker.status?.type === 'low'
                        ? 'alert'
                        : marker.status?.type === 'optimal'
                        ? 'optimal'
                        : 'neutral'
                    }`}
                  >
                    {marker.status?.text || 'Recorded'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="no-markers-notice">
            <Info size={16} className="text-muted-cyan" />
            <p>
              {report
                ? 'No matching lab biomarkers for this organ were identified in the currently uploaded document.'
                : 'Upload or select a medical report to correlate extracted lab biomarkers directly with this anatomical structure.'}
            </p>
          </div>
        )}

        {/* Primary Monitored Tests Tags */}
        {organProfile.primaryMarkers && (
          <div className="typical-tests-group">
            <span className="typical-tests-label">Monitored In Blood Work:</span>
            <div className="typical-tags-cloud">
              {organProfile.primaryMarkers.map((m) => (
                <span key={m} className="typical-tag">
                  {m}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Interactive Actions */}
      <div className="intel-actions-group">
        {selectedOrganId === 'spine' && onSwitchToSpine && (
          <button
            type="button"
            className="intel-action-btn spine-launch-btn"
            onClick={onSwitchToSpine}
          >
            <Layers size={15} />
            <span>Open Cinematic 3D Spine Inspection</span>
            <ChevronRight size={14} className="ml-auto" />
          </button>
        )}

        <button
          type="button"
          className="intel-action-btn feedback-launch-btn"
          onClick={() => {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(
                new CustomEvent('mediguide:open-feedback', {
                  detail: {
                    category: '3d_anatomy',
                    context: `3D Anatomical Twin: ${organProfile.name}`,
                  },
                })
              );
            }
          }}
          title="Share your feedback or report an issue with this 3D view"
        >
          <MessageSquareHeart size={15} />
          <span>Feedback on {organProfile.name.split(' ')[0]} 3D View</span>
          <ChevronRight size={14} className="ml-auto" />
        </button>
      </div>

      {/* Strict Medical Compliance Disclaimer */}
      <div className="intel-disclaimer">
        <span>*</span> Visual model is educational only. Biomarkers shown correspond strictly to verified report values. Never replaces clinical evaluation.
      </div>
    </aside>
  );
}

