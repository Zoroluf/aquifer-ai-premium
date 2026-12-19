import { useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { LandingExperience } from './components/landing/LandingExperience';
import { DashboardLayout } from './components/dashboard/DashboardLayout';
import type { DashboardTab, ViewMode } from './types/aquifer';

export function App() {
  const [view, setView] = useState<ViewMode>('landing');
  const [dashboardTab, setDashboardTab] = useState<DashboardTab>('overview');
  const [openVoiceOnEnter, setOpenVoiceOnEnter] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', reducedMotion);
  }, [reducedMotion]);

  const handleEnterPlatform = (tab: DashboardTab = 'overview', openVoice = false) => {
    setDashboardTab(tab);
    setOpenVoiceOnEnter(openVoice);
    setView('dashboard');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleBackToStory = () => {
    setOpenVoiceOnEnter(false);
    setView('landing');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <MotionConfig reducedMotion={reducedMotion ? 'always' : 'user'}>
      {view === 'landing' ? (
        <LandingExperience
          onEnterPlatform={handleEnterPlatform}
          reducedMotion={reducedMotion}
          onToggleReducedMotion={() => setReducedMotion((v) => !v)}
        />
      ) : (
        <DashboardLayout
          initialTab={dashboardTab}
          initialVoiceOpen={openVoiceOnEnter}
          onBackToStory={handleBackToStory}
        />
      )}
    </MotionConfig>
  );
}

export default App;
