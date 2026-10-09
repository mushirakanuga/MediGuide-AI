/**
 * MediGuide AI — FeatureSpotlight
 *
 * Deep dive into core features:
 *  1. Medical Term Simplifier
 *  2. Doctor Appointment Question Prep
 *  3. Organized Health Records
 */

import { BookOpen, HelpCircle, ShieldCheck } from 'lucide-react'
import './FeatureSpotlight.css'

const FEATURES = [
  {
    tag: 'Terminology',
    title: 'De-mystifying medical jargon',
    description:
      'Lab reports use complex clinical acronyms and Latin terms. MediGuide breaks each term down into easy-to-digest context with standard reference ranges.',
    icon: BookOpen,
    highlight: 'Plain-language translations without diagnostic alarms.',
  },
  {
    tag: 'Consultation Prep',
    title: 'Informed questions for your doctor',
    description:
      'Appointments are often short and stressful. MediGuide automatically suggests prioritized questions based on your specific lab flags to make your visit count.',
    icon: HelpCircle,
    highlight: 'Turn lab anxiety into actionable conversations.',
  },
  {
    tag: 'Privacy First',
    title: 'Controlled personal records',
    description:
      'Keep your historical reports organized in a secure digital timeline so you can review trends and comparative changes over time.',
    icon: ShieldCheck,
    highlight: 'Private, structured, and under your control.',
  },
]

export default function FeatureSpotlight() {
  return (
    <section className="features-spotlight" aria-labelledby="spotlight-heading">
      <div className="container">
        <div className="features-spotlight__intro">
          <p className="section-label">
            <span aria-hidden="true">◆</span>
            Feature Spotlight
          </p>
          <h2 id="spotlight-heading" className="section-heading features-spotlight__heading">
            Thoughtfully engineered for patient peace of mind.
          </h2>
          <p className="section-body">
            Designed to bridge the communication gap between complex diagnostic output and patient understanding.
          </p>
        </div>

        <div className="features-spotlight__grid">
          {FEATURES.map(({ tag, title, description, icon: Icon, highlight }) => (
            <article key={title} className="spotlight-card">
              <div className="spotlight-card__header">
                <span className="spotlight-card__badge">{tag}</span>
                <div className="spotlight-card__icon" aria-hidden="true">
                  <Icon size={20} strokeWidth={2} />
                </div>
              </div>
              <h3 className="spotlight-card__title">{title}</h3>
              <p className="spotlight-card__desc">{description}</p>
              <div className="spotlight-card__highlight">
                <span className="spotlight-card__highlight-dot" aria-hidden="true" />
                <span>{highlight}</span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
