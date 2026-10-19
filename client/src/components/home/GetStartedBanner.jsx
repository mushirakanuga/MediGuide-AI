/**
 * MediGuide AI — GetStartedBanner
 *
 * Closing call-to-action banner:
 * Invites users to register, upload a report, or explore features.
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight, ShieldCheck, HeartHandshake } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import './GetStartedBanner.css';

export default function GetStartedBanner() {
  const { isAuthenticated } = useAuth();

  return (
    <section id="get-started" className="cta-banner" aria-labelledby="cta-heading">
      <div className="container">
        <div className="cta-banner__card">
          <div className="cta-banner__badge">
            <Sparkles size={16} strokeWidth={2} aria-hidden="true" />
            <span>Health Literacy & Innovation</span>
          </div>

          <h2 id="cta-heading" className="cta-banner__heading">
            Clearer health understanding starts today.
          </h2>

          <p className="cta-banner__text">
            Upload your laboratory report securely to uncover plain-language interpretations,
            identify reference ranges, and enter your next healthcare consultation fully prepared.
          </p>

          <div className="cta-banner__actions">
            <Link
              to={isAuthenticated ? '/dashboard' : '/register'}
              className="btn btn-primary--on-dark btn--lg"
            >
              <span>{isAuthenticated ? 'Open Your Dashboard' : 'Analyze Your Report Now'}</span>
              <ArrowRight size={18} strokeWidth={2.2} aria-hidden="true" />
            </Link>

            <Link
              to="/how-it-works"
              className="btn btn-secondary--on-dark btn--lg"
            >
              <span>Explore How It Works</span>
            </Link>
          </div>

          <div className="cta-banner__features">
            <div className="cta-feature-item">
              <ShieldCheck size={16} />
              <span>Free Educational Access</span>
            </div>
            <div className="cta-feature-item">
              <HeartHandshake size={16} />
              <span>Patient-Centered Privacy</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
