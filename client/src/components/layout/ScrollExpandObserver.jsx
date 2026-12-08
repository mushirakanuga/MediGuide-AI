/**
 * MediGuide AI — ScrollExpandObserver (Performance-Optimized)
 *
 * Uses native IntersectionObserver to expand sections & cards on scroll
 * with zero per-frame DOM queries or scroll-listener overhead.
 */

import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const EXPAND_SELECTORS = [
  '.hero__badge',
  '.hero__heading',
  '.hero__body',
  '.hero__actions',
  '.hero__trust-strip',
  '.hero__visual',
  '.showcase-header',
  '.showcase-workspace-wrapper',
  '.showcase-footer-strip',
  '.features-section__header',
  '.feature-card',
  '.features-section__footer',
  '.how-it-works__intro',
  '.hiw-step-card',
  '.how-it-works__cta-row',
  '.responsible-use__banner',
  '.faq-section__intro',
  '.faq-item',
  '.cta-banner__card',
  '.features-hero__content',
  '.feature-detail__text',
  '.feature-comparison-card',
  '.biomarker-section-header',
  '.biomarker-interactive-card',
  '.chat-demo-card',
  '.dual-card',
  '.security-banner',
  '.features-cta-box',
  '.hiw-hero__content',
  '.hiw-row',
  '.hiw-supported__header',
  '.supported-panel-card',
  '.hiw-media-card',
  '.hiw-cta-box',
  '.not-found__inner',
  '.auth-card',
  '.dashboard-header',
  '.dashboard-advisory-banner',
  '.metric-card',
  '.dashboard-quick-upload-card',
  '.dashboard-section-header',
  '.dashboard-empty-hud',
  '.report-item-card',
  '.admin-header',
  '.admin-stat-card',
  '.admin-panel',
  '.admin-table-container',
  '.admin-diag-card',
].join(', ');

const STAGGER_GRID_PARENTS = new Set([
  'features-grid',
  'how-it-works__steps-grid',
  'faq-list',
  'supported-panels-grid',
  'dual-feature-grid',
  'dashboard-metrics-grid',
  'reports-cards-grid',
  'admin-stats-grid',
  'admin-analytics-grid',
  'admin-diag-grid',
]);

export default function ScrollExpandObserver() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const revealedSet = new WeakSet();
    const observedSet = new WeakSet();

    const revealElement = (el) => {
      if (revealedSet.has(el)) return;
      revealedSet.add(el);
      el.classList.add('is-expanded');

      const delayMs = parseInt(el.dataset.expandDelay || '0', 10);
      window.setTimeout(() => {
        el.classList.add('is-expand-settled');
      }, 600 + delayMs);
    };

    const intersectionObserver = !prefersReducedMotion && 'IntersectionObserver' in window
      ? new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight * 0.96) {
                revealElement(entry.target);
                intersectionObserver.unobserve(entry.target);
              }
            });
          },
          {
            threshold: 0.04,
            rootMargin: '0px 0px -24px 0px',
          }
        )
      : null;

    const scanElements = () => {
      const elements = document.querySelectorAll(EXPAND_SELECTORS);
      const viewportHeight = window.innerHeight || 800;

      elements.forEach((el) => {
        if (observedSet.has(el)) return;
        observedSet.add(el);

        let delay = 0;
        const parent = el.parentElement;
        if (parent && Array.from(parent.classList).some((c) => STAGGER_GRID_PARENTS.has(c))) {
          const idx = Array.prototype.indexOf.call(parent.children, el);
          if (idx > 0) {
            delay = Math.min((idx % 3) * 70, 210);
          }
        }

        el.dataset.expandDelay = String(delay);
        if (delay > 0) {
          el.style.setProperty('--expand-delay', `${delay}ms`);
        }
        el.classList.add('scroll-expand-item');

        if (prefersReducedMotion || !intersectionObserver) {
          revealElement(el);
          return;
        }

        const rect = el.getBoundingClientRect();
        if (rect.top < viewportHeight * 0.94) {
          requestAnimationFrame(() => revealElement(el));
        } else {
          intersectionObserver.observe(el);
        }
      });
    };

    const initFrame = requestAnimationFrame(scanElements);

    // Lightly re-scan only after async route/data renders settle (never on every 60fps tick)
    const timers = [
      window.setTimeout(scanElements, 280),
      window.setTimeout(scanElements, 900),
    ];

    return () => {
      cancelAnimationFrame(initFrame);
      timers.forEach((id) => window.clearTimeout(id));
      intersectionObserver?.disconnect();
    };
  }, [pathname]);

  return null;
}
