/**
 * MediGuide AI — Anatomy Navigator Dock
 *
 * Accessible, keyboard-navigable and touch-friendly organ selector.
 * Allows users on mobile, touch screens, and assistive devices to effortlessly
 * select any anatomical system with live biomarker status indicators.
 */

import React, { useMemo } from 'react';
import {
  ANATOMICAL_SYSTEMS,
  mapReportToAnatomy,
} from '../../utils/biomarkerAnatomyMap';
import {
  Brain,
  Shield,
  Layers,
  Heart,
  Wind,
  Activity,
  Flame,
  CircleDot,
  Droplets,
  Zap,
  Box,
  Bone,
} from 'lucide-react';
import './AnatomyNavigator.css';

// Organ icon mappings
const ORGAN_ICONS = {
  brain: Brain,
  skull: Shield,
  spine: Layers,
  heart: Heart,
  lungs: Wind,
  liver: Activity,
  stomach: Flame,
  pancreas: CircleDot,
  kidneys: Droplets,
  intestines: Zap,
  pelvis: Box,
  bones_muscles: Bone,
};

export default function AnatomyNavigator({
  selectedOrgan = 'heart',
  onSelectOrgan = () => {},
  report = null,
  layout = 'horizontal', // 'horizontal' | 'vertical' | 'grid'
}) {
  const anatomyData = useMemo(() => {
    return mapReportToAnatomy(report);
  }, [report]);

  const systems = Object.values(ANATOMICAL_SYSTEMS);

  return (
    <nav
      className={`anatomy-navigator layout-${layout}`}
      aria-label="Anatomical System Navigator"
      role="tablist"
    >
      <div className="navigator-scroller">
        {systems.map((system) => {
          const isSelected = selectedOrgan === system.id;
          const organData = anatomyData[system.id];
          const hasData = organData?.hasData;
          const hasAttention = organData?.statusSummary === 'attention';
          const IconComponent = ORGAN_ICONS[system.id] || Activity;

          return (
            <button
              key={system.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              tabIndex={isSelected ? 0 : -1}
              className={`nav-organ-pill ${isSelected ? 'selected' : ''} ${
                hasData ? 'has-report-data' : ''
              }`}
              onClick={() => onSelectOrgan(system.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectOrgan(system.id);
                }
              }}
              title={`${system.name} — ${system.category}`}
            >
              <span
                className="organ-pill-icon-wrap"
                style={{
                  color: isSelected ? '#ffffff' : system.color || '#bc269b',
                  backgroundColor: isSelected
                    ? system.color || '#bc269b'
                    : 'rgba(255, 255, 255, 0.05)',
                }}
              >
                <IconComponent size={14} />
              </span>

              <span className="organ-pill-label">{system.name.split(' ')[0]}</span>

              {/* Status Indicator Dot if Report Data Exists */}
              {hasData && (
                <span
                  className={`organ-pill-status-dot ${
                    hasAttention ? 'status-attention' : 'status-optimal'
                  }`}
                  title={hasAttention ? 'Biomarker attention required' : 'Biomarkers optimal'}
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

