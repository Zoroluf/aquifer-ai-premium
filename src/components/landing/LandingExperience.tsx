import { useEffect, useRef } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { NavigationBar } from '../common/NavigationBar';
import { BrandMark } from '../common/BrandMark';
import { HeroSection } from './HeroSection';
import {
  AssistantPreviewSection,
  BeneathStorySection,
  ForecastPreviewSection,
  PlatformCTASection,
  ScenarioPreviewSection,
  WhyMattersSection,
} from './NarrativeSections';
import { UndergroundSection } from './UndergroundSection';
import { SignalsShowcase } from './SignalsShowcase';
import type { DashboardTab } from '../../types/aquifer';

gsap.registerPlugin(ScrollTrigger);

interface LandingExperienceProps {
  onEnterPlatform: (tab?: DashboardTab, openVoice?: boolean) => void;
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
}

export function LandingExperience({
  onEnterPlatform,
  reducedMotion,
  onToggleReducedMotion,
}: LandingExperienceProps) {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (reducedMotion) return;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const raf = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
      lenisRef.current = null;
      ScrollTrigger.getAll().forEach((t) => t.kill());
    };
  }, [reducedMotion]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (lenisRef.current && !reducedMotion) {
      lenisRef.current.scrollTo(el, { offset: -20 });
    } else {
      el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
    }
  };

  return (
    <div className="relative min-h-screen bg-midnight text-ice">
      <div className="noise-overlay" aria-hidden="true" />
      <NavigationBar
        onEnterPlatform={(tab) => onEnterPlatform(tab)}
        onNavigateSection={scrollToSection}
        reducedMotion={reducedMotion}
        onToggleReducedMotion={onToggleReducedMotion}
      />

      <main>
        <HeroSection
          reducedMotion={reducedMotion}
          onEnterPlatform={(tab) => onEnterPlatform(tab)}
          onDiscoverTech={() => scrollToSection('story-beneath')}
        />
        <BeneathStorySection />
        <WhyMattersSection />
        <UndergroundSection reducedMotion={reducedMotion} />
        <SignalsShowcase reducedMotion={reducedMotion} />
        <ForecastPreviewSection onOpen={(tab) => onEnterPlatform(tab)} />
        <ScenarioPreviewSection onOpen={(tab) => onEnterPlatform(tab)} />
        <AssistantPreviewSection
          reducedMotion={reducedMotion}
          onOpenChat={() => onEnterPlatform('assistant', false)}
          onOpenVoice={() => onEnterPlatform('assistant', true)}
        />
        <PlatformCTASection onEnterPlatform={(tab) => onEnterPlatform(tab)} />
      </main>

      <footer className="border-t border-white/[0.08] bg-midnight py-12">
        <div className="mx-auto flex max-w-[1400px] flex-col items-start justify-between gap-6 px-6 sm:flex-row sm:items-center lg:px-10">
          <BrandMark />
          <p className="text-xs text-dim max-w-md sm:text-center">
            Demonstration environmental intelligence platform built for Al Dhafra, Abu Dhabi, UAE. All metrics shown without a live proxy are clearly labeled synthetic preview data.
          </p>
          <button
            onClick={() => onEnterPlatform('overview')}
            className="font-mono text-[11px] tracking-[0.18em] text-cyanElectric uppercase hover:underline"
          >
            Enter Platform →
          </button>
        </div>
      </footer>
    </div>
  );
}
