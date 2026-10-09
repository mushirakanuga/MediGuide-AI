/**
 * MediGuide AI — ValueSection
 *
 * Presents three distinct benefits using an editorial two-column layout:
 * heading on the left, benefit list on the right.
 *
 * Deliberately NOT a 3-card grid — the asymmetric layout creates
 * more visual interest and avoids the generic SaaS pattern.
 */

import { Search, FolderOpen, MessageCircle } from 'lucide-react'
import './ValueSection.css'

const BENEFITS = [
  {
    id: 'understand',
    icon: Search,
    title: 'Understand unfamiliar terms',
    body: 'Medical reports are written for clinicians, not patients. MediGuide translates complex terminology into plain language so you can actually understand what your results mean.',
  },
  {
    id: 'organize',
    icon: FolderOpen,
    title: 'Keep your reports organized',
    body: 'Instead of hunting through email attachments and paper folders, keep all your health documents in one structured place — organized by date and type.',
  },
  {
    id: 'questions',
    icon: MessageCircle,
    title: 'Prepare better questions',
    body: 'Walk into your next appointment better prepared. Save notes alongside each report and build a focused list of questions for your healthcare professional.',
  },
]

export default function ValueSection() {
  return (
    <section
      id="features"
      className="value-section"
      aria-labelledby="value-heading"
    >
      <div className="value-section__inner container">

        {/* ── Left: heading ────────────────────────────────────────── */}
        <div className="value-section__header">
          <p className="section-label">
            <span aria-hidden="true">◆</span>
            Why MediGuide AI
          </p>
          <h2 id="value-heading" className="section-heading value-section__heading">
            Clarity that supports better conversations.
          </h2>
          <p className="section-body value-section__intro">
            Health information should be accessible to the people it concerns most.
            MediGuide AI is built around three practical goals.
          </p>
        </div>

        {/* ── Right: benefit list ──────────────────────────────────── */}
        <ul className="value-section__list" role="list">
          {BENEFITS.map(({ id, icon: Icon, title, body }) => (
            <li key={id} className="value-benefit">
              <div className="value-benefit__icon" aria-hidden="true">
                <Icon size={20} strokeWidth={2} />
              </div>
              <div className="value-benefit__content">
                <h3 className="value-benefit__title">{title}</h3>
                <p className="value-benefit__body">{body}</p>
              </div>
            </li>
          ))}
        </ul>

      </div>
    </section>
  )
}
