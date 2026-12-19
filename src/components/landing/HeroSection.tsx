import { lazy, Suspense } from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowUpRight, Sparkles } from 'lucide-react';
import { EarthFallback } from '../three/EarthFallback';
import type { DashboardTab } from '../../types/aquifer';

const EarthHeroCanvas = lazy(() =>
  import('../three/EarthHeroCanvas').then((m) => ({ default: m.EarthHeroCanvas })),
);

interface HeroSectionProps {
  reducedMotion: boolean;
  onEnterPlatform: (tab?: DashboardTab) => void;
  onDiscoverTech: () => void;
}

export function HeroSection({
  reducedMotion,
  onEnterPlatform,
  onDiscoverTech,
}: HeroSectionProps) {
  return (
    <section
      id="hero"
      className="relative flex min-h-screen w-full items-center overflow-hidden bg-midnight pt-20"
    >
      {/* Full-screen 3D Earth canvas background */}
      <div className="pointer-events-auto absolute inset-0 z-0">
        <Suspense fallback={<EarthFallback />}>
          <EarthHeroCanvas reducedMotion={reducedMotion} />
        </Suspense>
      </div>

      {/* Atmospheric cinematic vignettes & depth gradients */}
      <div
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background:
            'radial-gradient(ellipse at 72% 48%, rgba(20, 184, 166, 0.14) 0%, transparent 52%), linear-gradient(90deg, rgba(2, 6, 13, 0.96) 0%, rgba(2, 6, 13, 0.8) 38%, rgba(2, 6, 13, 0.18) 72%, rgba(2, 6, 13, 0.55) 100%)',
        }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-40"
        style={{
          background: 'linear-gradient(180deg, transparent 0%, rgba(2, 6, 13, 1) 100%)',
        }}
      />

      {/* Left-aligned editorial hero content */}
      <div className="relative z-10 mx-auto w-full max-w-[1400px] px-6 py-16 pb-24 lg:px-10 lg:pb-28">
        <div className="max-w-2xl">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="mb-7 inline-flex items-center gap-2.5 rounded-full border border-cyanElectric/25 bg-abyss/70 px-4 py-1.5 backdrop-blur-md"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyanElectric opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-cyanElectric" />
            </span>
            <span className="font-mono text-[10px] tracking-[0.24em] text-teal-200 uppercase">
              Al Dhafra · Abu Dhabi · UAE · Groundwater Intelligence
            </span>
          </motion.div>

          {/* Main Masked Editorial Title */}
          <div className="overflow-hidden">
            <motion.h1
              initial={{ y: '105%', opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.95, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="font-display text-[clamp(4rem,10vw,8.25rem)] font-bold leading-[0.88] tracking-[-0.04em] text-ice"
            >
              AQUIFER
            </motion.h1>
          </div>
          <div className="overflow-hidden">
            <motion.div
              initial={{ y: '105%', opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.95, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="flex items-baseline gap-5"
            >
              <span className="font-display text-[clamp(4rem,10vw,8.25rem)] font-bold leading-[0.9] tracking-[-0.04em] text-gradient-aquifer">
                AI
              </span>
              <span className="hidden sm:inline-block font-serif italic text-2xl md:text-3xl text-mist/85">
                subsurface earth intelligence
              </span>
            </motion.div>
          </div>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.36, ease: [0.22, 1, 0.36, 1] }}
            className="mt-7 font-mono text-xs sm:text-sm tracking-[0.28em] text-cyanElectric uppercase"
          >
            Understanding what lies beneath.
          </motion.p>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.46, ease: [0.22, 1, 0.36, 1] }}
            className="mt-5 max-w-lg text-base sm:text-lg font-light leading-relaxed text-mist"
          >
            An intelligent environmental monitoring platform transforming groundwater signals into actionable insights.
          </motion.p>

          {/* Primary CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.58, ease: [0.22, 1, 0.36, 1] }}
            className="mt-10 flex flex-wrap items-center gap-4"
          >
            <button
              onClick={() => onEnterPlatform('overview')}
              className="group relative inline-flex items-center gap-3 overflow-hidden rounded-full bg-ice px-7 py-3.5 text-xs font-semibold tracking-[0.16em] text-midnight uppercase transition-all duration-300 hover:scale-[1.02] hover:shadow-[0_0_40px_rgba(34,211,238,0.45)]"
            >
              <span className="relative z-10">Explore the Intelligence</span>
              <ArrowUpRight className="relative z-10 h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              <span className="absolute inset-0 bg-gradient-to-r from-emerald-200 via-cyan-200 to-teal-200 opacity-0 transition-opacity group-hover:opacity-100" />
            </button>

            <button
              onClick={onDiscoverTech}
              className="group inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-abyss/50 px-7 py-3.5 text-xs font-medium tracking-[0.16em] text-ice uppercase backdrop-blur-md transition-all hover:border-cyanElectric/55 hover:bg-ocean/70"
            >
              <Sparkles className="h-3.5 w-3.5 text-cyanElectric" />
              <span>Discover the Technology</span>
            </button>
          </motion.div>

          {/* Subtle aerospace coordinate telemetry bar */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1.1, delay: 0.82 }}
            className="mt-14 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-white/10 pt-5 font-mono text-[10px] tracking-[0.2em] text-mist/70 uppercase"
          >
            <div>
              <span className="text-cyanElectric">LAT</span> 23.656° N
            </div>
            <div>
              <span className="text-cyanElectric">LNG</span> 53.704° E
            </div>
            <div>
              <span className="text-emeraldGlow">MODE</span> Demo Intelligence Preview
            </div>
          </motion.div>
        </div>
      </div>

      {/* Scroll cue */}
      <motion.button
        onClick={onDiscoverTech}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.1, duration: 0.8 }}
        className="group absolute bottom-7 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-2 text-mist/70 transition-colors hover:text-cyanElectric lg:flex"
        aria-label="Scroll to explore story"
      >
        <span className="font-mono text-[9px] tracking-[0.28em] uppercase">Scroll to descend</span>
        <div className="flex h-9 w-5 items-start justify-center rounded-full border border-white/20 p-1">
          <motion.div
            animate={reducedMotion ? undefined : { y: [0, 12, 0], opacity: [1, 0.3, 1] }}
            transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
            className="h-2 w-1 rounded-full bg-cyanElectric"
          />
        </div>
        <ArrowDown className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100" />
      </motion.button>
    </section>
  );
}
