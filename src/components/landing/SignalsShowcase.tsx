import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Activity, Droplet, Gauge, Radio, ShieldCheck, Waves } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

const SIGNALS = [
  {
    code: 'SIG · 01',
    icon: Droplet,
    title: 'Hydraulic Depth',
    metric: '35.2 m bgl',
    subtitle: 'Mean depth across Al Dhafra demo grid',
    body: 'Continuous tracking of depth below ground level reveals seasonal drawdown before critical pumping thresholds are breached.',
    accent: 'text-cyanElectric',
    border: 'border-cyanElectric/25',
  },
  {
    code: 'SIG · 02',
    icon: Waves,
    title: 'Salinity & TDS',
    metric: '3,932 mg/L',
    subtitle: 'Coast-to-interior mineralization gradient',
    body: 'Monitoring electrical conductivity distinguishes natural coastal sabkha salinity from rapid upconing or brine intrusion.',
    accent: 'text-emeraldGlow',
    border: 'border-emeraldGlow/25',
  },
  {
    code: 'SIG · 03',
    icon: ShieldCheck,
    title: 'Contamination Screening',
    metric: '6 sites',
    subtitle: 'Explainable multi-factor proximity rank',
    body: 'Combines distance to shallow tables, down-gradient well alignment, and TDS anomalies to focus scarce lab-sampling budgets.',
    accent: 'text-rose-300',
    border: 'border-rose-400/25',
  },
  {
    code: 'SIG · 04',
    icon: Activity,
    title: 'Recharge Pulse',
    metric: '56.0 mm/yr',
    subtitle: 'Arid rainfall response telemetry',
    body: 'Correlates rare winter rainfall events with shallow aquifer recovery windows across western dune basins.',
    accent: 'text-teal-300',
    border: 'border-teal-300/25',
  },
  {
    code: 'SIG · 05',
    icon: Gauge,
    title: 'Extraction Stress',
    metric: '+0.72 m/yr',
    subtitle: 'Annualized drawdown velocity (demo)',
    body: 'Surfaces wells where demand outpaces natural recharge, guiding sustainable allocation and strategic reserve protection.',
    accent: 'text-amber-300',
    border: 'border-amber-300/25',
  },
];

export function SignalsShowcase({ reducedMotion }: { reducedMotion: boolean }) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reducedMotion || !sectionRef.current || !trackRef.current) return;
    if (window.innerWidth < 1024) return;

    const ctx = gsap.context(() => {
      const track = trackRef.current!;
      const distance = Math.max(0, track.scrollWidth - window.innerWidth + 140);

      gsap.to(track, {
        x: -distance,
        ease: 'none',
        scrollTrigger: {
          trigger: sectionRef.current,
          pin: true,
          scrub: 0.9,
          start: 'top top',
          end: () => `+=${distance + 200}`,
          invalidateOnRefresh: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      id="story-signals"
      ref={sectionRef}
      className="relative overflow-hidden border-t border-white/[0.06] bg-midnight py-24 lg:flex lg:min-h-screen lg:flex-col lg:justify-center"
    >
      {/* Subtle atmospheric glow */}
      <div
        className="pointer-events-none absolute right-0 top-1/3 h-[500px] w-[500px] rounded-full opacity-20 blur-[120px]"
        style={{ background: 'radial-gradient(circle, #14b8a6 0%, transparent 70%)' }}
      />

      <div className="mx-auto mb-12 w-full max-w-[1400px] px-6 lg:px-10">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="eyebrow mb-3">04 · Understand the signals</p>
            <h2 className="font-display text-4xl font-semibold tracking-tight text-ice sm:text-5xl">
              Every well whispers a <span className="font-serif italic font-normal text-teal-200">subsurface story.</span>
            </h2>
          </div>
          <div className="inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.2em] text-mist uppercase">
            <Radio className="h-3.5 w-3.5 text-cyanElectric animate-pulse" />
            Monitoring & Salinity Intelligence · Demo Metrics
          </div>
        </div>
      </div>

      {/* Horizontal storytelling track */}
      <div
        ref={trackRef}
        className="flex flex-col gap-5 px-6 lg:flex-row lg:gap-7 lg:pl-[max(2.5rem,calc((100vw-1400px)/2+2.5rem))] lg:pr-24"
      >
        {SIGNALS.map((item) => {
          const Icon = item.icon;
          return (
            <article
              key={item.code}
              className={`glass-panel group relative flex shrink-0 flex-col justify-between rounded-3xl border ${item.border} p-8 lg:w-[390px] lg:min-h-[380px] transition-colors hover:border-cyanElectric/50`}
            >
              <div>
                <div className="mb-8 flex items-center justify-between">
                  <span className="font-mono text-[10px] tracking-[0.24em] text-mist/80 uppercase">
                    {item.code}
                  </span>
                  <div className={`flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-abyss/80 ${item.accent}`}>
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                </div>

                <h3 className="font-display text-2xl font-medium text-ice">{item.title}</h3>
                <div className={`mt-3 font-display text-4xl font-semibold tabular-nums ${item.accent}`}>
                  {item.metric}
                </div>
                <p className="mt-1 font-mono text-[10px] tracking-[0.14em] text-dim uppercase">
                  {item.subtitle}
                </p>
              </div>

              <p className="mt-8 border-t border-white/[0.08] pt-5 text-sm leading-relaxed text-mist">
                {item.body}
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
