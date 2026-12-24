/**
 * MediGuide AI — Feedback Modal
 *
 * Provides a comprehensive, accessible user feedback & issue reporting system.
 * Allows patients and visitors to rate features, report 3D visualization glitches,
 * suggest improvements, and evaluate AI clinical accuracy.
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  Star,
  Send,
  Loader2,
  CheckCircle2,
  MessageSquareHeart,
  Sparkles,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import useBodyScrollLock from '../../utils/useBodyScrollLock';
import './FeedbackModal.css';

const CATEGORIES = [
  { id: '3d_anatomy', label: '3D Anatomy & Organs', emoji: '🔬' },
  { id: 'spine_scan', label: 'Orthopedic Spine Scan', emoji: '🦴' },
  { id: 'report_analysis', label: 'Report Extraction', emoji: '📊' },
  { id: 'ai_accuracy', label: 'AI Explanations & Speech', emoji: '🤖' },
  { id: 'feature_request', label: 'Feature Suggestion', emoji: '💡' },
  { id: 'bug_report', label: 'Bug / Issue Report', emoji: '🐞' },
];

const RATING_LABELS = {
  1: 'Needs Improvement',
  2: 'Fair Experience',
  3: 'Good & Helpful',
  4: 'Very Good',
  5: 'Exceptional / Futuristic',
};

export default function FeedbackModal({ isOpen, onClose, initialContext = '', initialCategory = 'general' }) {
  const { user } = useAuth();

  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [category, setCategory] = useState(initialCategory || 'general');
  const [message, setMessage] = useState('');
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [context, setContext] = useState(initialContext || '');

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  // Update fields when initial props change
  useEffect(() => {
    if (initialContext) setContext(initialContext);
    if (initialCategory && initialCategory !== 'general') setCategory(initialCategory);
  }, [initialContext, initialCategory]);

  useEffect(() => {
    if (user) {
      if (user.name && !name) setName(user.name);
      if (user.email && !email) setEmail(user.email);
    }
  }, [user]);

  useBodyScrollLock(isOpen);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!message || message.trim().length < 3) {
      setError('Please enter at least a few words describing your feedback.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      await api.post('/feedback', {
        rating,
        category,
        message: message.trim(),
        name: name.trim() || undefined,
        email: email.trim() || undefined,
        context: context.trim() || (typeof window !== 'undefined' ? window.location.pathname : ''),
      });

      setSubmitted(true);
      setTimeout(() => {
        handleClose();
      }, 2400);
    } catch (err) {
      console.error('Feedback submit error:', err);
      setError(
        err.response?.data?.message ||
          err.message ||
          'Could not submit feedback. Please try again shortly.'
      );
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setMessage('');
    setError('');
    setSubmitted(false);
    setSubmitting(false);
    onClose();
  };

  return (
    <div className="feedback-modal-backdrop" onClick={handleClose}>
      <div
        className="feedback-modal-container"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-labelledby="feedback-title"
        aria-modal="true"
      >
        {/* Header */}
        <div className="feedback-modal-header">
          <div className="feedback-header-title-wrap">
            <div className="feedback-header-icon">
              <MessageSquareHeart size={20} />
            </div>
            <div>
              <h2 id="feedback-title">Share Your Feedback</h2>
              <p className="feedback-header-sub">
                Help us improve the 3D visualization, report explanation, and platform experience.
              </p>
            </div>
          </div>

          <button
            type="button"
            className="feedback-close-btn"
            onClick={handleClose}
            aria-label="Close feedback modal"
          >
            <X size={18} />
          </button>
        </div>

        {submitted ? (
          <div className="feedback-success-state">
            <div className="feedback-success-icon-wrap">
              <CheckCircle2 size={44} />
            </div>
            <h3>Thank You for Your Feedback!</h3>
            <p>
              Your insights have been securely transmitted to the MediGuide medical and engineering team.
            </p>
          </div>
        ) : (
          <form className="feedback-form" onSubmit={handleSubmit}>
            {error && (
              <div className="feedback-error-banner" role="alert">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            {/* Star Rating Section */}
            <div className="feedback-field-group">
              <label className="feedback-label">How would you rate your experience?</label>
              <div className="feedback-stars-row" role="radiogroup" aria-label="Star rating">
                {[1, 2, 3, 4, 5].map((starVal) => {
                  const isFilled = (hoverRating || rating) >= starVal;
                  return (
                    <button
                      key={starVal}
                      type="button"
                      className={`star-btn ${isFilled ? 'filled' : ''}`}
                      onMouseEnter={() => setHoverRating(starVal)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setRating(starVal)}
                      aria-label={`${starVal} star${starVal > 1 ? 's' : ''}`}
                    >
                      <Star size={24} fill={isFilled ? '#bc269b' : 'transparent'} />
                    </button>
                  );
                })}
                <span className="rating-desc-badge">
                  {RATING_LABELS[hoverRating || rating]}
                </span>
              </div>
            </div>

            {/* Category Selector */}
            <div className="feedback-field-group">
              <label className="feedback-label">Feedback Category</label>
              <div className="category-pills-wrap">
                {CATEGORIES.map((cat) => {
                  const isSelected = category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      className={`cat-pill ${isSelected ? 'selected' : ''}`}
                      onClick={() => setCategory(cat.id)}
                    >
                      <span>{cat.emoji}</span>
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Context Notice if prefilled */}
            {context && (
              <div className="feedback-context-pill">
                <span className="context-tag">Context:</span>
                <span className="context-text">{context}</span>
              </div>
            )}

            {/* Feedback Message */}
            <div className="feedback-field-group">
              <div className="label-with-meta">
                <label htmlFor="feedback-message" className="feedback-label">
                  Your Message or Suggestion <span className="text-cyan">*</span>
                </label>
                <span className="char-count">{message.length}/3000</span>
              </div>
              <textarea
                id="feedback-message"
                className="feedback-textarea"
                rows={4}
                maxLength={3000}
                required
                placeholder="What did you think of the 3D human body or report explanation? Report any errors, confusing medical terms, or ideas..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>

            {/* Optional Contact Details */}
            <div className="feedback-row-inputs">
              <div className="feedback-input-col">
                <label htmlFor="feedback-name" className="feedback-sublabel">
                  Your Name (Optional)
                </label>
                <input
                  id="feedback-name"
                  type="text"
                  className="feedback-input"
                  placeholder="e.g. Dr. Jane Doe / Patient"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="feedback-input-col">
                <label htmlFor="feedback-email" className="feedback-sublabel">
                  Email (Optional for follow-up)
                </label>
                <input
                  id="feedback-email"
                  type="email"
                  className="feedback-input"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            {/* Footer Actions */}
            <div className="feedback-footer">
              <button
                type="button"
                className="btn btn-secondary feedback-cancel-btn"
                onClick={handleClose}
                disabled={submitting}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="btn btn-primary feedback-submit-btn"
                disabled={submitting || !message.trim()}
              >
                {submitting ? (
                  <>
                    <Loader2 size={16} className="spin" />
                    <span>Submitting...</span>
                  </>
                ) : (
                  <>
                    <Send size={15} />
                    <span>Send Feedback</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

