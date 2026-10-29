/**
 * MediGuide AI — Feedback Floating Button & Global Controller
 *
 * Renders an unobtrusive, futuristic floating action button on all pages.
 * Listens for global 'mediguide:open-feedback' events to trigger modal with context.
 */

import React, { useState, useEffect } from 'react';
import { MessageSquareHeart, Star } from 'lucide-react';
import FeedbackModal from './FeedbackModal';
import './FeedbackFloatingButton.css';

export default function FeedbackFloatingButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [context, setContext] = useState('');
  const [category, setCategory] = useState('general');

  useEffect(() => {
    const handleOpenEvent = (event) => {
      if (event.detail) {
        if (event.detail.context) setContext(event.detail.context);
        if (event.detail.category) setCategory(event.detail.category);
      }
      setIsOpen(true);
    };

    window.addEventListener('mediguide:open-feedback', handleOpenEvent);
    return () => {
      window.removeEventListener('mediguide:open-feedback', handleOpenEvent);
    };
  }, []);

  return (
    <>
      <button
        type="button"
        className="floating-feedback-pill"
        onClick={() => {
          setContext(`Page: ${window.location.pathname}`);
          setCategory('general');
          setIsOpen(true);
        }}
        title="Share your thoughts, suggestions, or report an issue"
        aria-label="Open Feedback Dialog"
      >
        <span className="feedback-pill-icon">
          <MessageSquareHeart size={16} />
        </span>
        <span className="feedback-pill-text">Feedback</span>
      </button>

      <FeedbackModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        initialContext={context}
        initialCategory={category}
      />
    </>
  );
}

