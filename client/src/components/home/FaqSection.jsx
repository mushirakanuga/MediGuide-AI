/**
 * MediGuide AI — FaqSection
 *
 * Accessible accordion FAQ answering practical questions about
 * privacy, accuracy, supported formats, and clinical boundaries.
 */

import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import './FaqSection.css'

const FAQS = [
  {
    question: 'Can MediGuide AI replace my physician or doctor?',
    answer:
      'No. MediGuide AI is designed strictly as an educational and explanatory aid. It helps you understand the meaning of lab values and terminology, but it cannot make medical diagnoses or prescribe treatments.',
  },
  {
    question: 'How does MediGuide AI explain lab values?',
    answer:
      'When reports are processed, MediGuide compares numerical results against typical clinical reference intervals and translates medical abbreviations into plain English, highlighting areas worth discussing with your doctor.',
  },
  {
    question: 'What types of documents will be supported?',
    answer:
      'The platform is being engineered to support standard PDF and clear image scans of common diagnostic tests, including Complete Blood Count (CBC), Metabolic Panels (CMP/BMP), Lipid Panels, and Thyroid Panels.',
  },
  {
    question: 'Is my health information private and protected?',
    answer:
      'Yes. Your privacy is paramount. User records will be securely partitioned, documents are encrypted at rest, and no patient health data will be sold or utilized for third-party commercial advertising.',
  },
]

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState(0)

  const toggleAccordion = (index) => {
    setOpenIndex(openIndex === index ? -1 : index)
  }

  return (
    <section id="faq" className="faq-section" aria-labelledby="faq-heading">
      <div className="container">
        <div className="faq-section__intro">
          <p className="section-label">
            <span aria-hidden="true">◆</span>
            Common Questions
          </p>
          <h2 id="faq-heading" className="section-heading faq-section__heading">
            Frequently asked questions.
          </h2>
          <p className="section-body">
            Clear answers regarding privacy, data handling, and our medical philosophy.
          </p>
        </div>

        <div className="faq-list" role="region" aria-label="Frequently Asked Questions">
          {FAQS.map(({ question, answer }, index) => {
            const isOpen = openIndex === index
            const btnId = `faq-btn-${index}`
            const panelId = `faq-panel-${index}`

            return (
              <div key={question} className={`faq-item${isOpen ? ' faq-item--open' : ''}`}>
                <button
                  type="button"
                  id={btnId}
                  className="faq-item__trigger"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggleAccordion(index)}
                >
                  <span className="faq-item__question">{question}</span>
                  <span className={`faq-item__icon${isOpen ? ' faq-item__icon--rotated' : ''}`} aria-hidden="true">
                    <ChevronDown size={20} strokeWidth={2.5} />
                  </span>
                </button>
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={btnId}
                  className="faq-item__panel"
                  hidden={!isOpen}
                >
                  <div className="faq-item__answer">
                    <p>{answer}</p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
