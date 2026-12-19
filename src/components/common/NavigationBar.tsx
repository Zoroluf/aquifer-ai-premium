import { useEffect, useState } from 'react';
import { ArrowUpRight, Menu, X, Waves } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { cn } from '../../utils/cn';
import type { DashboardTab } from '../../types/aquifer';

interface NavigationBarProps {
  onEnterPlatform: (tab?: DashboardTab) => void;
  onNavigateSection: (id: string) => void;
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
}

const NAV_LINKS = [
  { label: 'Beneath', id: 'story-beneath' },
  { label: 'Visualization', id: 'story-cutaway' },
  { label: 'Signals', id: 'story-signals' },
  { label: 'Forecast', id: 'story-forecast' },
  { label: 'Intelligence', id: 'story-assistant' },
];

export function NavigationBar({
  onEnterPlatform,
  onNavigateSection,
  reducedMotion,
  onToggleReducedMotion,
}: NavigationBarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-all duration-500',
        scrolled
          ? 'border-b border-white/[0.08] bg-midnight/75 backdrop-blur-xl py-3'
          : 'bg-transparent py-5',
      )}
    >
      <div className="mx-auto flex max-w-[1400px] items-center justify-between px-6 lg:px-10">
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-cyanElectric/60 rounded-lg"
          aria-label="AQUIFER AI Home"
        >
          <BrandMark />
        </button>

        <nav className="hidden lg:flex items-center gap-8" aria-label="Primary story sections">
          {NAV_LINKS.map((link) => (
            <button
              key={link.id}
              onClick={() => onNavigateSection(link.id)}
              className="text-xs font-medium tracking-[0.16em] text-mist/85 uppercase transition-colors hover:text-cyanElectric focus:outline-none focus-visible:text-cyanElectric"
            >
              {link.label}
            </button>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-4">
          <button
            onClick={onToggleReducedMotion}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[10px] tracking-[0.14em] uppercase transition',
              reducedMotion
                ? 'border-cyanElectric/40 bg-cyanElectric/10 text-cyanElectric'
                : 'border-white/10 text-mist/75 hover:border-white/25 hover:text-ice',
            )}
            aria-pressed={reducedMotion}
            title="Toggle reduced motion"
          >
            <Waves className="h-3 w-3" />
            {reducedMotion ? 'Motion: Reduced' : 'Motion: Full'}
          </button>

          <button
            onClick={() => onEnterPlatform('overview')}
            className="group inline-flex items-center gap-2 rounded-full border border-cyanElectric/35 bg-gradient-to-r from-emeraldGlow/20 via-turquoise/20 to-cyanElectric/20 px-5 py-2 text-xs font-medium tracking-[0.14em] text-ice uppercase transition-all hover:border-cyanElectric/70 hover:shadow-[0_0_30px_rgba(34,211,238,0.28)]"
          >
            <span>Enter Platform</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-cyanElectric transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </button>
        </div>

        <button
          onClick={() => setMobileOpen((v) => !v)}
          className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-abyss/80 text-ice"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-white/10 bg-abyss/95 backdrop-blur-2xl px-6 py-6">
          <div className="flex flex-col gap-4">
            {NAV_LINKS.map((link) => (
              <button
                key={link.id}
                onClick={() => {
                  setMobileOpen(false);
                  onNavigateSection(link.id);
                }}
                className="text-left text-sm tracking-[0.16em] text-mist uppercase py-1 hover:text-cyanElectric"
              >
                {link.label}
              </button>
            ))}
            <div className="my-2 h-px bg-white/10" />
            <button
              onClick={onToggleReducedMotion}
              className="text-left font-mono text-xs tracking-[0.14em] text-mist uppercase py-1"
              aria-pressed={reducedMotion}
            >
              Motion Preference: {reducedMotion ? 'Reduced' : 'Full'}
            </button>
            <button
              onClick={() => {
                setMobileOpen(false);
                onEnterPlatform('overview');
              }}
              className="mt-2 inline-flex items-center justify-center gap-2 rounded-full border border-cyanElectric/45 bg-cyanElectric/15 px-5 py-3 text-xs font-medium tracking-[0.16em] text-ice uppercase"
            >
              Enter Intelligence Platform
              <ArrowUpRight className="h-4 w-4 text-cyanElectric" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
