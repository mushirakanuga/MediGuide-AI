/**
 * MediGuide AI — ResponsibleUse
 *
 * Prominent medical disclaimer and responsible usage boundaries section.
 * Emphasizes that MediGuide is an informational assistant, not a clinical doctor.
 */

import { AlertTriangle, UserCheck, ShieldAlert, HeartPulse } from 'lucide-react'
import './ResponsibleUse.css'

const PRINCIPLES = [
  {
    icon: UserCheck,
    title: 'Complement, Never Replace',
    description:
      'MediGuide AI is designed to augment your health literacy, not replace professional clinical evaluation, diagnosis, or treatment.',
  },
  {
    icon: ShieldAlert,
    title: 'Not for Medical Emergencies',
    description:
      'If you are experiencing severe symptoms or an acute medical crisis, call emergency services immediately or visit an emergency department.',
  },
  {
    icon: HeartPulse,
    title: 'Verify with Your Physician',
    description:
      'Reference values and clinical interpretations vary between testing laboratories. Always review your actual results directly with your physician.',
  },
]

export default function ResponsibleUse() {
  return (
    <section className="responsible-use" aria-labelledby="responsible-heading">
      <div className="container">
        <div className="responsible-use__banner">
          <div className="responsible-use__top">
            <div className="responsible-use__header">
              <div className="responsible-use__tag">
                <AlertTriangle size={16} strokeWidth={2.5} aria-hidden="true" />
                <span>Safety & Responsible Use</span>
              </div>
              <h2 id="responsible-heading" className="section-heading responsible-use__heading">
                Our clinical safety commitment.
              </h2>
              <p className="responsible-use__subtext">
                We uphold strict safety and ethical boundaries to ensure health technology remains helpful and never misleading.
              </p>
            </div>

            <div className="responsible-use__media">
              <img
                src="/images/hero-doctor.jpg"
                alt="Physician reviewing digital laboratory biomarker trends"
                className="responsible-use__img"
                loading="lazy"
              />
            </div>
          </div>

          <div className="responsible-use__grid">
            {PRINCIPLES.map(({ icon: Icon, title, description }) => (
              <div key={title} className="responsible-card">
                <div className="responsible-card__icon" aria-hidden="true">
                  <Icon size={20} strokeWidth={2} />
                </div>
                <h3 className="responsible-card__title">{title}</h3>
                <p className="responsible-card__desc">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
