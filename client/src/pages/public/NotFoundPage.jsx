/**
 * MediGuide AI — NotFoundPage (404)
 *
 * Polished fallback route for nonexistent URLs, rendered within PublicLayout.
 */

import { Link } from 'react-router-dom'
import { FileQuestion, ArrowLeft } from 'lucide-react'
import './NotFoundPage.css'

export default function NotFoundPage() {
  return (
    <section className="not-found" aria-labelledby="not-found-heading">
      <div className="container not-found__inner">
        <div className="not-found__icon-wrap" aria-hidden="true">
          <FileQuestion size={48} strokeWidth={1.5} />
        </div>
        <p className="section-label">Page Not Found</p>
        <h1 id="not-found-heading" className="section-heading not-found__heading">
          We couldn't find that page.
        </h1>
        <p className="section-body not-found__body">
          The link you followed may have changed or the page is still under development.
        </p>
        <Link to="/" className="btn btn-primary btn--lg not-found__btn">
          <ArrowLeft size={18} strokeWidth={2} aria-hidden="true" />
          Return to home
        </Link>
      </div>
    </section>
  )
}
