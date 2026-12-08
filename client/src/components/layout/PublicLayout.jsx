/**
 * MediGuide AI — PublicLayout
 *
 * Shared shell for all public-facing pages.
 * Renders: Navbar → page content (via Outlet) → Footer → Global Feedback Controller
 *
 * The <main> element wraps the Outlet so assistive technologies
 * can identify the page's primary content region.
 */

import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import FeedbackFloatingButton from '../feedback/FeedbackFloatingButton';
import ScrollExpandObserver from './ScrollExpandObserver';

export default function PublicLayout() {
  return (
    <>
      <ScrollExpandObserver />
      <Navbar />
      <main id="main-content" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
      <FeedbackFloatingButton />
    </>
  );
}
