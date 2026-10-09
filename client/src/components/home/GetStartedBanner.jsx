/**
 * MediGuide AI — GetStartedBanner
 *
 * Closing anchor section with `id="get-started"`.
 * Provides a reassuring, elegant summary with anchor action.
 */

import { ArrowUp, Sparkles } from 'lucide-react'
import './GetStartedBanner.css'

export default function GetStartedBanner() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <section id="get-started" className="cta-banner" aria-labelledby="cta-heading">
      <div className="container">
        <div className="cta-banner__card">
          <div className="cta-banner__badge">
            <Sparkles size={16} strokeWidth={2} aria-hidden="true" />
            <span>Postgraduate Innovation Project</span>
          </div>
          <h2 id="cta-heading" className="cta-banner__heading">
            Clearer health understanding is just ahead.
          </h2>
          <p className="cta-banner__text">
            MediGuide AI is being developed step-by-step. Stay tuned as we introduce
            secure report ingestion and AI-assisted health breakdowns in upcoming stages.
          </p>
          <div className="cta-banner__actions">
            <button
              type="button"
              className="btn btn-primary--on-dark btn--lg"
              onClick={scrollToTop}
            >
              Back to top
              <ArrowUp size={16} strokeWidth={2.5} aria-hidden="true" />
            </button>
            <a href="#how-it-works" className="btn btn-secondary--on-dark btn--lg">
              Review how it works
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
