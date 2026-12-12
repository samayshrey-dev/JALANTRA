import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useChennaiStoryData } from '../hooks/useChennaiStoryData';
import { usePreferences } from '../context/PreferencesContext';
import { isReducedMotionPreferred } from '../motion/motionTokens';
import LandingNav from '../components/landing/LandingNav';
import HeroSection from '../components/landing/HeroSection';
import BigPictureSection from '../components/landing/BigPictureSection';
import FourChallengesSection from '../components/landing/FourChallengesSection';
import StoryChaptersSection from '../components/landing/StoryChaptersSection';
import ExploreMapSection from '../components/landing/ExploreMapSection';
import HowItWorksSection from '../components/landing/HowItWorksSection';
import DataComparisonSection from '../components/landing/DataComparisonSection';
import ChennaiGlanceSection from '../components/landing/ChennaiGlanceSection';
import SourcesAndAboutSection from '../components/landing/SourcesAndAboutSection';
import FinalCtaSection from '../components/landing/FinalCtaSection';

if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
  gsap.registerPlugin(ScrollTrigger);
}

export default function LandingPage() {
  let prefReduced = false;
  try {
    const prefCtx = usePreferences();
    prefReduced = Boolean(prefCtx?.prefs?.reducedMotion);
  } catch {
    prefReduced = false;
  }
  const reducedMotion = isReducedMotionPreferred(prefReduced);

  const story = useChennaiStoryData({ preloadGis: false });
  const mainRef = useRef(null);
  const [readingProgressPct, setReadingProgressPct] = useState(6);

  useEffect(() => {
    const root = mainRef.current;
    if (!root || reducedMotion || typeof ScrollTrigger === 'undefined') return undefined;

    let lastStep = 6;
    const trigger = ScrollTrigger.create({
      trigger: root,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        const nextPct = Math.max(6, Math.round(self.progress * 100));
        if (Math.abs(nextPct - lastStep) >= 3 || nextPct === 100) {
          lastStep = nextPct;
          setReadingProgressPct(nextPct);
        }
      },
    });

    return () => trigger.kill();
  }, [reducedMotion]);

  const scrollToSection = useCallback(
    (sectionId) => {
      const target = document.getElementById(sectionId);
      target?.scrollIntoView?.({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    },
    [reducedMotion]
  );

  return (
    <div className="min-h-screen bg-[#071725] text-white">
      <LandingNav
        onScrollToSection={scrollToSection}
        readingProgressPct={readingProgressPct}
      />

      <main ref={mainRef}>
        <HeroSection
          reducedMotion={reducedMotion}
          onExploreChennai={() => scrollToSection('explore-map')}
          onDiscover={() => scrollToSection('story-city')}
        />

        <BigPictureSection
          onSelectTheme={scrollToSection}
          reducedMotion={reducedMotion}
        />

        <FourChallengesSection story={story} />

        <StoryChaptersSection story={story} reducedMotion={reducedMotion} />

        <ExploreMapSection story={story} />

        <DataComparisonSection story={story} />

        <HowItWorksSection />

        <ChennaiGlanceSection story={story} />

        <SourcesAndAboutSection story={story} />

        <FinalCtaSection onExploreChennai={() => scrollToSection('explore-map')} />
      </main>
    </div>
  );
}
