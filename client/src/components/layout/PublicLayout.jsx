/**
 * MediGuide AI — PublicLayout
 *
 * Shared shell for all public-facing pages.
 * Renders: Navbar → page content (via Outlet) → Footer
 *
 * The <main> element wraps the Outlet so assistive technologies
 * can identify the page's primary content region.
 */

import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'
import Footer from './Footer'

export default function PublicLayout() {
  return (
    <>
      <Navbar />
      <main id="main-content" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
    </>
  )
}
