import { lazy, Suspense, useState } from 'react';
import { motion } from 'framer-motion';
import { Droplets, Eye, Layers, ShieldAlert } from 'lucide-react';
import { cn } from '../../utils/cn';

const AquiferCutawayCanvas = lazy(() =>
  import('../three/AquiferCutawayCanvas').then((m) => ({ default: m.AquiferCutawayCanvas })),
);

const STRATA = [
  {
    id: 'sand',
    index: '01',
    name: 'Aeolian Dune Sand',
    depth: '0 — 18 m bgl',
    color: 'border-amber-300/35 text-amber-200',
    desc: 'High-permeability surface dunes allowing scarce desert rainfall to percolate downward.',
  },
  {
    id: 'aquitard',
    index: '02',
    name: 'Caliche & Clay Aquitard',
    depth: '18 — 24 m bgl',
    color: 'border-teal-300/35 text-teal-200',
    desc: 'Semi-confining horizon that slows vertical infiltration—unless fractured or bypassed by deep boreholes.',
  },
  {
    id: 'aquifer',
    index: '03',
    name: 'Sandstone Aquifer Lens',
    depth: '24 — 62 m bgl',
    color: 'border-cyanElectric/45 text-cyanElectric',
    desc: 'Strategic saturated zone storing freshwater and brackish reserves moving down the hydraulic gradient.',
  },
  {
    id: 'bedrock',
    index: '04',
    name: 'Impermeable Bedrock',
    depth: '62+ m bgl',
    color: 'border-slate-400/35 text-slate-300',
    desc: 'Dense basement rock bounding the lower edge of the regional groundwater flow system.',
  },
];

export function UndergroundSection({ reducedMotion }: { reducedMotion: boolean }) {
  const [waterLevelPct, setWaterLevelPct] = useState(64);
  const [showPlume, setShowPlume] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [activeLayer, setActiveLayer] = useState<string | null>('aquifer');

  // Convert slider % into illustrative metres below ground level (higher m bgl = deeper)
  const depthMBgl = (52 - (waterLevelPct / 100) * 32).toFixed(1);

  return (
    <section
      id="story-cutaway"
      className="relative border-t border-white/[0.06] bg-gradient-to-b from-midnight via-abyss to-midnight py-28 lg:py-36"
    >
      <div className="mx-auto max-w-[1400px] px-6 lg:px-10">
        {/* Section Header */}
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end mb-14">
          <div className="lg:col-span-7">
            <p className="eyebrow mb-4">03 · See what lies beneath</p>
            <h2 className="font-display text-4xl font-semibold leading-[1.04] tracking-tight text-ice sm:text-5xl lg:text-6xl">
              An interactive window into the{' '}
              <span className="text-gradient-aquifer">living aquifer.</span>
            </h2>
          </div>
          <div className="lg:col-span-5">
            <p className="text-base leading-relaxed text-mist">
              Drag to orbit the geological cross-section. Adjust the water table, inspect how a
              waste-site screening plume travels down-gradient, and hover layers to explore Al Dhafra&apos;s
              subsurface structure.
            </p>
          </div>
        </div>

        {/* Main Cutaway Layout */}
        <div className="grid gap-8 lg:grid-cols-12">
          {/* 3D Canvas Stage */}
          <div className="lg:col-span-8">
            <div className="glass-panel relative h-[460px] sm:h-[540px] w-full overflow-hidden rounded-3xl">
              {/* Top telemetry overlay */}
              <div className="pointer-events-none absolute left-5 top-5 z-10 flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-cyanElectric/30 bg-midnight/75 px-3 py-1 font-mono text-[10px] tracking-[0.18em] text-cyanElectric uppercase backdrop-blur-md">
                  Interactive 3D Cross-Section
                </span>
                <span className="rounded-full border border-white/10 bg-midnight/75 px-3 py-1 font-mono text-[10px] tracking-[0.16em] text-mist uppercase backdrop-blur-md">
                  Conceptual Illustration
                </span>
              </div>

              {/* Depth readout badge */}
              <div className="pointer-events-none absolute right-5 top-5 z-10 rounded-2xl border border-white/10 bg-midnight/80 px-4 py-2.5 text-right backdrop-blur-md">
                <div className="font-mono text-[9px] tracking-[0.2em] text-mist uppercase">
                  Water Table Depth
                </div>
                <div className="font-display text-2xl font-semibold text-cyanElectric tabular-nums">
                  {depthMBgl} <span className="text-xs font-normal text-mist">m bgl</span>
                </div>
              </div>

              <Suspense
                fallback={
                  <div className="flex h-full items-center justify-center font-mono text-xs tracking-[0.2em] text-mist uppercase">
                    Initializing subterranean model...
                  </div>
                }
              >
                <AquiferCutawayCanvas
                  waterLevelPct={waterLevelPct}
                  showPlume={showPlume}
                  showLabels={showLabels}
                  reducedMotion={reducedMotion}
                  activeLayer={activeLayer}
                />
              </Suspense>

              {/* Bottom Interactive Control Bar */}
              <div className="absolute inset-x-4 bottom-4 z-10 flex flex-col gap-3 rounded-2xl border border-white/10 bg-midnight/80 p-4 backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
                <div className="flex-1 sm:max-w-xs">
                  <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] tracking-[0.16em] uppercase">
                    <span className="inline-flex items-center gap-1.5 text-mist">
                      <Droplets className="h-3.5 w-3.5 text-cyanElectric" />
                      Water Table Level
                    </span>
                    <span className="text-cyanElectric tabular-nums">{waterLevelPct}%</span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={92}
                    value={waterLevelPct}
                    onChange={(e) => setWaterLevelPct(Number(e.target.value))}
                    className="aquifer-slider w-full"
                    aria-label="Adjust conceptual water table level"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setShowPlume((v) => !v)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-[10px] tracking-[0.14em] uppercase transition',
                      showPlume
                        ? 'border-rose-400/50 bg-rose-500/15 text-rose-200'
                        : 'border-white/15 text-mist hover:text-ice',
                    )}
                    aria-pressed={showPlume}
                  >
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Plume {showPlume ? 'On' : 'Off'}
                  </button>
                  <button
                    onClick={() => setShowLabels((v) => !v)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-[10px] tracking-[0.14em] uppercase transition',
                      showLabels
                        ? 'border-cyanElectric/45 bg-cyanElectric/15 text-cyanElectric'
                        : 'border-white/15 text-mist hover:text-ice',
                    )}
                    aria-pressed={showLabels}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Labels {showLabels ? 'On' : 'Off'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Strata Explorer Cards */}
          <div className="flex flex-col justify-between gap-3 lg:col-span-4">
            <div className="mb-1 flex items-center gap-2 font-mono text-[10px] tracking-[0.2em] text-mist uppercase">
              <Layers className="h-3.5 w-3.5 text-cyanElectric" />
              Hover or tap layer to highlight
            </div>

            {STRATA.map((layer) => {
              const isActive = activeLayer === layer.id;
              return (
                <motion.button
                  key={layer.id}
                  onMouseEnter={() => setActiveLayer(layer.id)}
                  onFocus={() => setActiveLayer(layer.id)}
                  onClick={() => setActiveLayer(layer.id)}
                  whileHover={{ x: 4 }}
                  className={cn(
                    'w-full rounded-2xl border p-5 text-left transition-all duration-300',
                    isActive
                      ? 'border-cyanElectric/45 bg-ocean/70 shadow-[0_10px_40px_-20px_rgba(34,211,238,0.45)]'
                      : 'border-white/[0.08] bg-abyss/45 hover:border-white/20',
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs text-cyanElectric">{layer.index}</span>
                      <h3 className="font-display text-base font-medium text-ice">{layer.name}</h3>
                    </div>
                    <span className="font-mono text-[10px] tracking-wider text-mist/80">
                      {layer.depth}
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-mist/90">{layer.desc}</p>
                </motion.button>
              );
            })}

            <p className="mt-2 text-[11px] leading-relaxed text-dim">
              Note: Depth in <span className="font-mono text-mist">metres below ground level (m bgl)</span> increases as the water table drops deeper underground.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
