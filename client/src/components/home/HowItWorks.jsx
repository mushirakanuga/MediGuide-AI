/**
 * MediGuide AI — HowItWorks
 *
 * Three-step numbered workflow explanation.
 * Framed honestly as the "intended workflow" since the full
 * upload and analysis features are not yet implemented.
 */

import { FileText, Eye, ClipboardList } from 'lucide-react'
import './HowItWorks.css'

const STEPS = [
  {
    number: '01',
    icon: FileText,
    title: 'Add a supported report',
    body: 'Upload a health report in PDF or image format. MediGuide supports common report types including blood tests, imaging summaries, and pathology results.',
    note: 'File upload feature — coming in a future release',
  },
  {
    number: '02',
    icon: Eye,
    title: 'Review plain-language explanations',
    body: 'Each section of your report is accompanied by a clear, plain-language explanation of what it means — written to be helpful, not alarmist.',
    note: 'AI explanations — coming in a future release',
  },
  {
    number: '03',
    icon: ClipboardList,
    title: 'Save notes and prepare questions',
    body: 'Add your own observations to each report and build a focused list of questions to raise with your healthcare professional at your next visit.',
    note: 'Notes and questions — coming in a future release',
  },
]

export default function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="how-it-works"
      aria-labelledby="hiw-heading"
    >
      <div className="container">
        <div className="how-it-works__intro">
          <p className="section-label">
            <span aria-hidden="true">◆</span>
            Intended workflow
          </p>
          <h2 id="hiw-heading" className="section-heading how-it-works__heading">
            How it will work.
          </h2>
          <p className="section-body">
            This is the planned experience. Feature availability will be updated
            as each capability is released.
          </p>
        </div>

        <ol className="how-it-works__steps" role="list">
          {STEPS.map(({ number, icon: Icon, title, body, note }) => (
            <li key={number} className="hiw-step">
              <div className="hiw-step__number" aria-hidden="true">{number}</div>
              <div className="hiw-step__icon-wrap" aria-hidden="true">
                <Icon size={22} strokeWidth={2} />
              </div>
              <h3 className="hiw-step__title">{title}</h3>
              <p className="hiw-step__body">{body}</p>
              <p className="hiw-step__note">
                <span className="sr-only">Status: </span>
                {note}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
