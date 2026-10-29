/**
 * MediGuide AI — HomePage
 *
 * Assembles all public homepage sections:
 *  1. HeroSection — Value proposition, CTAs, trust strip, and composite visual mockup
 *  2. FeaturesSection — 6 core healthcare feature cards
 *  3. HowItWorks — 4-step illustrated workflow
 *  4. ResponsibleUse — Clinical safety commitment and non-diagnostic boundaries
 *  5. FaqSection — Accordion answering common questions
 *  6. GetStartedBanner — Closing registration and dashboard call-to-action
 */

import React from 'react';
import HeroSection from '../../components/home/HeroSection';
import AnatomyShowcaseSection from '../../components/home/AnatomyShowcaseSection';
import FeaturesSection from '../../components/home/FeaturesSection';
import HowItWorks from '../../components/home/HowItWorks';
import ResponsibleUse from '../../components/home/ResponsibleUse';
import FaqSection from '../../components/home/FaqSection';
import GetStartedBanner from '../../components/home/GetStartedBanner';

export default function HomePage() {
  return (
    <main id="main-content">
      <HeroSection />
      <AnatomyShowcaseSection />
      <FeaturesSection />
      <HowItWorks />
      <ResponsibleUse />
      <FaqSection />
      <GetStartedBanner />
    </main>
  );
}
