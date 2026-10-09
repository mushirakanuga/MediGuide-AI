/**
 * MediGuide AI — HomePage
 *
 * Assembles all public homepage sections:
 *  1. HeroSection — value proposition & sample report card
 *  2. ValueSection — 3 clear benefits in editorial asymmetric layout
 *  3. HowItWorks — 3-step transparent roadmap
 *  4. FeatureSpotlight — core capabilities
 *  5. ResponsibleUse — clinical boundaries and patient safety
 *  6. FaqSection — accordion with common questions
 *  7. GetStartedBanner — anchor #get-started section
 */

import HeroSection from '../../components/home/HeroSection'
import ValueSection from '../../components/home/ValueSection'
import HowItWorks from '../../components/home/HowItWorks'
import FeatureSpotlight from '../../components/home/FeatureSpotlight'
import ResponsibleUse from '../../components/home/ResponsibleUse'
import FaqSection from '../../components/home/FaqSection'
import GetStartedBanner from '../../components/home/GetStartedBanner'

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <ValueSection />
      <HowItWorks />
      <FeatureSpotlight />
      <ResponsibleUse />
      <FaqSection />
      <GetStartedBanner />
    </>
  )
}
