import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpRight,
  BrainCircuit,
  Mic,
  SlidersHorizontal,
  Sparkles,
  TrendingDown,
} from 'lucide-react';
import { AnimatedCounter } from '../common/AnimatedCounter';
import { DEMO_WELLS, generateDemoForecast } from '../../data/mockData';
import type { DashboardTab } from '../../types/aquifer';

const REVEAL = {
  hidden: { opacity: 0, y: 28 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] } },
};

export function BeneathStorySection() {
  return (
    <section
      id="story-beneath"
      className="relative overflow-hidden bg-midnight py-28 lg:py-40"
    >
      <div className="mx-auto max-w-[1400px] px-6 lg:px-10">
        <div className="grid gap-14 lg:grid-cols-12 lg:items-center">
          <motion.div
            variants={REVEAL}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
            className="lg:col-span-7"
          >
            <p className="eyebrow mb-5">01 · The hidden world beneath our feet</p>
            <h2 className="font-display text-4xl font-semibold leading-[1.03] tracking-tight text-ice sm:text-6xl lg:text-[4.2rem]">
              Beneath the desert silence moves an{' '}
              <span className="font-serif italic font-normal text-gradient-aquifer">
                invisible ocean.
              </span>
            </h2>
          </motion.div>

          <motion.div
            variants={REVEAL}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
            className="lg:col-span-5"
          >
            <p className="text-lg font-light leading-relaxed text-mist">
              Across Al Dhafra&apos;s vast dune corridors, strategic groundwater reserves lie tens of
              metres below the surface — unseen by satellites alone, vulnerable to over-extraction,
              salinity creep, and subsurface contamination.
            </p>
            <div className="mt-8 grid grid-cols-2 gap-6 border-t border-white/10 pt-6">
              <div>
                <div className="font-display text-3xl font-semibold text-ice">
                  <AnimatedCounter value={10} /> <span className="text-base text-mist">wells</span>
                </div>
                <p className="mt-1 font-mono text-[10px] tracking-[0.16em] text-dim uppercase">
                  Demo Monitoring Grid
                </p>
              </div>
              <div>
                <div className="font-display text-3xl font-semibold text-cyanElectric">
                  <AnimatedCounter value={35.2} decimals={1} />{' '}
                  <span className="text-base text-mist">m bgl</span>
                </div>
                <p className="mt-1 font-mono text-[10px] tracking-[0.16em] text-dim uppercase">
                  Mean Water Table
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

export function WhyMattersSection() {
  const pillars = [
    {
      num: 'I',
      title: 'Water Security',
      text: 'Freshwater lenses like Liwa represent decades of arid equilibrium that cannot be rebuilt overnight.',
    },
    {
      num: 'II',
      title: 'Early Detection',
      text: 'Rising TDS and deepening depth trends often whisper warnings months before a well turns critical.',
    },
    {
      num: 'III',
      title: 'Decisive Prioritization',
      text: 'Explainable screening focuses limited field teams and laboratory sampling where risk truly concentrates.',
    },
  ];

  return (
    <section
      id="story-why"
      className="relative border-t border-white/[0.06] bg-gradient-to-b from-midnight via-ocean/35 to-midnight py-28 lg:py-36"
    >
      <div className="mx-auto max-w-[1400px] px-6 lg:px-10">
        <motion.div
          variants={REVEAL}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.25 }}
          className="max-w-3xl"
        >
          <p className="eyebrow mb-4">02 · Why groundwater intelligence matters</p>
          <h2 className="font-display text-4xl font-semibold leading-[1.06] tracking-tight text-ice sm:text-5xl lg:text-6xl">
            In an arid future, clarity beneath the surface is{' '}
            <span className="text-gradient-aquifer">environmental stewardship.</span>
          </h2>
        </motion.div>

        <div className="mt-16 grid gap-px overflow-hidden rounded-3xl border border-white/10 bg-white/10 md:grid-cols-3">
          {pillars.map((p, idx) => (
            <motion.div
              key={p.num}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.7, delay: idx * 0.1 }}
              className="bg-abyss/95 p-10 transition-colors hover:bg-ocean/70"
            >
              <span className="font-serif italic text-3xl text-cyanElectric/80">{p.num}</span>
              <h3 className="mt-6 font-display text-2xl font-medium text-ice">{p.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-mist">{p.text}</p>
            </motion.div>
          ))}
        </div>

        <motion.p
          variants={REVEAL}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="mt-12 text-center font-serif italic text-2xl text-mist/85 sm:text-3xl"
        >
          &ldquo;Intelligence beneath the surface. Decisions that protect the future.&rdquo;
        </motion.p>
      </div>
    </section>
  );
}

export function ForecastPreviewSection({ onOpen }: { onOpen: (tab: DashboardTab) => void }) {
  const sample = generateDemoForecast(DEMO_WELLS[0], 12);

  return (
    <section
      id="story-forecast"
      className="relative border-t border-white/[0.06] bg-gradient-to-b from-midnight to-abyss py-28 lg:py-36"
    >
      <div className="mx-auto max-w-[1400px] px-6 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
          <motion.div
            variants={REVEAL}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.25 }}
            className="lg:col-span-5"
          >
            <p className="eyebrow mb-4">05 · Predict what comes next</p>
            <h2 className="font-display text-4xl font-semibold leading-[1.06] tracking-tight text-ice sm:text-5xl">
              Forecast drawdown before it becomes a{' '}
              <span className="text-gradient-aquifer">crisis.</span>
            </h2>
            <p className="mt-5 text-base leading-relaxed text-mist">
              Explore 6-, 12-, and 24-month water-table projections with transparent uncertainty bands.
              Because depth is measured in <strong className="font-medium text-ice">metres below ground level (m bgl)</strong>,
              rising numbers signal a deeper, more depleted aquifer.
            </p>
            <button
              onClick={() => onOpen('forecast')}
              className="mt-8 inline-flex items-center gap-2 rounded-full border border-cyanElectric/40 bg-cyanElectric/10 px-6 py-3 text-xs font-medium tracking-[0.16em] text-cyanElectric uppercase transition hover:bg-cyanElectric/20"
            >
              <TrendingDown className="h-4 w-4" />
              Open Forecasting Lab
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </motion.div>

          <motion.div
            variants={REVEAL}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.25 }}
            className="lg:col-span-7"
          >
            <div className="glass-panel rounded-3xl p-6 sm:p-8">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-[10px] tracking-[0.2em] text-cyanElectric uppercase">
                    Demo Projection · Liwa Crescent Deep 14
                  </span>
                  <h3 className="mt-1 font-display text-lg font-medium text-ice">
                    12-Month Depth Horizon (m bgl)
                  </h3>
                </div>
                <span className="rounded-full border border-amber-300/30 bg-amber-500/10 px-3 py-1 font-mono text-[9px] tracking-[0.16em] text-amber-200 uppercase">
                  Simulated Series
                </span>
              </div>
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={sample} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                    <defs>
                      <linearGradient id="projBand" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.34} />
                        <stop offset="100%" stopColor="#22d3ee" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="histLine" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10b981" stopOpacity={0.28} />
                        <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="month" stroke="#5c778c" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis
                      domain={['dataMin - 1', 'dataMax + 1']}
                      stroke="#5c778c"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      reversed
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'rgba(4, 11, 22, 0.94)',
                        border: '1px solid rgba(34, 211, 238, 0.3)',
                        borderRadius: '12px',
                        fontSize: '12px',
                        color: '#e8f4f8',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="upper"
                      stroke="transparent"
                      fill="url(#projBand)"
                      name="Upper Bound (m bgl)"
                    />
                    <Area
                      type="monotone"
                      dataKey="historical"
                      stroke="#10b981"
                      strokeWidth={2.5}
                      fill="url(#histLine)"
                      name="Historical (Demo)"
                    />
                    <Area
                      type="monotone"
                      dataKey="projected"
                      stroke="#22d3ee"
                      strokeWidth={2.5}
                      strokeDasharray="6 4"
                      fill="transparent"
                      name="Projected (Demo)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <p className="mt-3 font-mono text-[10px] text-dim">
                Y-axis inverted so deeper water tables visually appear lower on the chart.
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

export function ScenarioPreviewSection({ onOpen }: { onOpen: (tab: DashboardTab) => void }) {
  const [extract, setExtract] = useState(15);
  const [rain, setRain] = useState(0);
  const impactM = ((extract * 0.045) - (rain * 0.028)).toFixed(2);
  const numImpact = Number(impactM);

  return (
    <section
      id="story-scenario"
      className="relative border-t border-white/[0.06] bg-abyss py-28 lg:py-36"
    >
      <div className="mx-auto max-w-[1400px] px-6 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
          <motion.div
            variants={REVEAL}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.25 }}
            className="order-2 lg:order-1 lg:col-span-6"
          >
            <div className="glass-panel rounded-3xl p-8">
              <div className="mb-6 flex items-center justify-between">
                <span className="font-mono text-[10px] tracking-[0.2em] text-teal-200 uppercase">
                  Interactive Heuristic Teaser
                </span>
                <span className="rounded-full border border-amber-300/30 bg-amber-500/10 px-2.5 py-1 font-mono text-[9px] text-amber-200 uppercase">
                  Demo Only
                </span>
              </div>

              <div className="space-y-6">
                <div>
                  <div className="mb-2 flex justify-between font-mono text-xs">
                    <span className="text-mist">Extraction Change</span>
                    <span className="text-cyanElectric tabular-nums">
                      {extract >= 0 ? `+${extract}%` : `${extract}%`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-40}
                    max={60}
                    value={extract}
                    onChange={(e) => setExtract(Number(e.target.value))}
                    className="aquifer-slider w-full"
                    aria-label="Extraction change preview"
                  />
                </div>

                <div>
                  <div className="mb-2 flex justify-between font-mono text-xs">
                    <span className="text-mist">Rainfall Change</span>
                    <span className="text-emeraldGlow tabular-nums">
                      {rain >= 0 ? `+${rain}%` : `${rain}%`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-50}
                    max={50}
                    value={rain}
                    onChange={(e) => setRain(Number(e.target.value))}
                    className="aquifer-slider w-full"
                    aria-label="Rainfall change preview"
                  />
                </div>
              </div>

              <div className="mt-8 flex items-end justify-between border-t border-white/10 pt-6">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.18em] text-dim uppercase">
                    Illustrative 12-Month Depth Shift
                  </p>
                  <p className="mt-1 text-xs text-mist">
                    {numImpact > 0 ? 'Water table drops deeper' : 'Water table stabilizes / rises'}
                  </p>
                </div>
                <div
                  className={`font-display text-4xl font-semibold tabular-nums ${
                    numImpact > 0.35
                      ? 'text-rose-300'
                      : numImpact < -0.1
                      ? 'text-emeraldGlow'
                      : 'text-cyanElectric'
                  }`}
                >
                  {numImpact >= 0 ? `+${impactM}` : impactM} <span className="text-sm font-normal text-mist">m</span>
                </div>
              </div>
            </div>
          </motion.div>

          <motion.div
            variants={REVEAL}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.25 }}
            className="order-1 lg:order-2 lg:col-span-6 lg:pl-8"
          >
            <p className="eyebrow mb-4">06 · Explore possible futures</p>
            <h2 className="font-display text-4xl font-semibold leading-[1.06] tracking-tight text-ice sm:text-5xl">
              Simulate policy shifts <span className="font-serif italic font-normal text-teal-200">before</span> they touch the ground.
            </h2>
            <p className="mt-5 text-base leading-relaxed text-mist">
              Test rainfall anomalies, extraction limits, demand trajectories, and salinity drift in
              seconds. Compare baseline against simulated pathways to support resilient decision-making.
            </p>
            <button
              onClick={() => onOpen('simulator')}
              className="mt-8 inline-flex items-center gap-2 rounded-full border border-emeraldGlow/40 bg-emeraldGlow/10 px-6 py-3 text-xs font-medium tracking-[0.16em] text-emerald-200 uppercase transition hover:bg-emeraldGlow/20"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Launch What-If Simulator
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

export function AssistantPreviewSection({
  onOpenChat,
  onOpenVoice,
  reducedMotion,
}: {
  onOpenChat: () => void;
  onOpenVoice: () => void;
  reducedMotion: boolean;
}) {
  return (
    <section
      id="story-assistant"
      className="relative overflow-hidden border-t border-white/[0.06] bg-midnight py-28 lg:py-40"
    >
      <div className="mx-auto max-w-[1400px] px-6 lg:px-10">
        <div className="grid gap-14 lg:grid-cols-12 lg:items-center">
          <motion.div
            variants={REVEAL}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.25 }}
            className="lg:col-span-6"
          >
            <p className="eyebrow mb-4">07 · Meet your AI environmental assistant</p>
            <h2 className="font-display text-4xl font-semibold leading-[1.05] tracking-tight text-ice sm:text-5xl lg:text-6xl">
              Speak directly to the{' '}
              <span className="text-gradient-aquifer">data beneath.</span>
            </h2>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-mist">
              Ask natural-language questions about Al Dhafra wells, salinity anomalies, or priority
              screening sites — by typing or through a dedicated hands-free voice interface using
              native browser speech recognition and synthesis.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <button
                onClick={onOpenChat}
                className="inline-flex items-center gap-2.5 rounded-full bg-ice px-6 py-3 text-xs font-semibold tracking-[0.16em] text-midnight uppercase transition hover:shadow-[0_0_32px_rgba(34,211,238,0.4)]"
              >
                <BrainCircuit className="h-4 w-4" />
                Open AI Assistant
              </button>
              <button
                onClick={onOpenVoice}
                className="inline-flex items-center gap-2.5 rounded-full border border-cyanElectric/45 bg-cyanElectric/10 px-6 py-3 text-xs font-medium tracking-[0.16em] text-cyanElectric uppercase transition hover:bg-cyanElectric/20"
              >
                <Mic className="h-4 w-4" />
                Try Voice Mode
              </button>
            </div>
          </motion.div>

          {/* Animated AI Orb Visual */}
          <div className="flex items-center justify-center lg:col-span-6">
            <div className="relative flex h-[340px] w-[340px] items-center justify-center sm:h-[400px] sm:w-[400px]">
              {/* Orbital rings */}
              <motion.div
                animate={reducedMotion ? undefined : { rotate: 360 }}
                transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-0 rounded-full border border-cyanElectric/15"
              >
                <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-cyanElectric shadow-[0_0_14px_#22d3ee]" />
              </motion.div>
              <motion.div
                animate={reducedMotion ? undefined : { rotate: -360 }}
                transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-8 rounded-full border border-emeraldGlow/20"
              />
              {/* Pulsing aura */}
              <motion.div
                animate={reducedMotion ? undefined : { scale: [1, 1.12, 1], opacity: [0.4, 0.72, 0.4] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute h-56 w-56 rounded-full bg-gradient-to-tr from-emeraldGlow/35 via-turquoise/35 to-cyanElectric/40 blur-3xl"
              />
              {/* Core sphere */}
              <div className="relative flex h-44 w-44 items-center justify-center rounded-full border border-white/25 bg-[radial-gradient(circle_at_30%_30%,rgba(110,231,183,0.9),rgba(20,184,166,0.55)_38%,rgba(6,21,38,0.92)_78%)] shadow-[0_0_80px_rgba(34,211,238,0.45),inset_0_0_30px_rgba(255,255,255,0.2)]">
                <Sparkles className="h-10 w-10 text-ice/90" />
              </div>
              {/* Floating sample prompt pill */}
              <div className="glass-panel absolute -bottom-2 rounded-full px-5 py-2 font-mono text-[11px] text-teal-100">
                &ldquo;Which wells need priority monitoring?&rdquo;
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function PlatformCTASection({ onEnterPlatform }: { onEnterPlatform: (tab?: DashboardTab) => void }) {
  return (
    <section
      id="story-enter"
      className="relative overflow-hidden border-t border-white/[0.06] bg-gradient-to-b from-midnight via-ocean/50 to-midnight py-32 lg:py-44"
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 60%, rgba(34, 211, 238, 0.16) 0%, transparent 62%)',
        }}
      />
      <div className="relative mx-auto max-w-4xl px-6 text-center">
        <p className="eyebrow mb-5">08 · Enter the AQUIFER intelligence platform</p>
        <h2 className="font-display text-5xl font-bold leading-[1.0] tracking-tight text-ice sm:text-6xl lg:text-7xl">
          Every drop deserves <br />
          <span className="text-gradient-aquifer">foresight.</span>
        </h2>
        <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-mist sm:text-lg">
          Explore the interactive Al Dhafra map, forecasting lab, contamination screening matrix,
          what-if simulator, AI assistant, and voice interface.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <button
            onClick={() => onEnterPlatform('overview')}
            className="group inline-flex items-center gap-3 rounded-full bg-ice px-9 py-4 text-xs font-semibold tracking-[0.18em] text-midnight uppercase transition-all hover:scale-[1.03] hover:shadow-[0_0_50px_rgba(34,211,238,0.5)]"
          >
            Launch AQUIFER AI Dashboard
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </button>
          <button
            onClick={() => onEnterPlatform('map')}
            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-abyss/60 px-7 py-4 text-xs font-medium tracking-[0.16em] text-ice uppercase backdrop-blur-md transition hover:border-cyanElectric/50"
          >
            Inspect Al Dhafra Map
          </button>
        </div>

        <p className="mt-10 font-mono text-[10px] tracking-[0.2em] text-dim uppercase">
          AQUIFER AI · Hackathon Demonstration Edition · Clearly Labeled Synthetic Data
        </p>
      </div>
    </section>
  );
}
