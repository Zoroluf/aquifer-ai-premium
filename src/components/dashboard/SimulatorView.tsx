import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, CloudRain, Droplets, RotateCcw, SlidersHorizontal, Waves } from 'lucide-react';
import { runSimulation } from '../../services/api';
import { DataStatusPill } from '../common/DataStatusPill';
import { ErrorState } from '../common/ErrorState';
import { LoadingState } from '../common/LoadingState';
import { formatNumber, formatSigned } from '../../utils/cn';
import type { SimulationParams, SimulationPayload, WellSite } from '../../types/aquifer';

export function SimulatorView({ wells }: { wells: WellSite[] }) {
  const defaultWellId = wells[0]?.id ?? '';
  const [params, setParams] = useState<SimulationParams>({
    well_id: defaultWellId,
    horizon_days: 90,
    rainfall_change_pct: -20,
    extraction_change_pct: 15,
    demand_change_pct: 0,
    salinity_change_pct: 0,
  });
  const [simulation, setSimulation] = useState<SimulationPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [isDemo, setIsDemo] = useState(false);
  const [apiError, setApiError] = useState<string | undefined>();
  const reqSeqRef = useRef(0);

  const executeSimulation = useCallback(async (nextParams: SimulationParams) => {
    if (!nextParams.well_id) return;
    const seq = ++reqSeqRef.current;
    setLoading(true);
    setApiError(undefined);
    const res = await runSimulation(nextParams);
    if (seq !== reqSeqRef.current) return;
    setSimulation(res.data);
    setIsDemo(res.isDemo);
    setApiError(res.error);
    setLoading(false);
  }, []);

  // Debounce backend simulation calls (300 ms) while dragging sliders
  useEffect(() => {
    if (!params.well_id) return;
    const timer = window.setTimeout(() => {
      void executeSimulation(params);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [params, executeSimulation]);

  if (!defaultWellId) {
    return (
      <ErrorState
        title="No Wells Available"
        message="Scenario simulation requires at least one monitoring well returned by /dashboard."
      />
    );
  }

  const resetParams = () =>
    setParams({
      well_id: defaultWellId,
      horizon_days: 90,
      rainfall_change_pct: 0,
      extraction_change_pct: 0,
      demand_change_pct: 0,
      salinity_change_pct: 0,
    });

  const controls: {
    key: 'rainfall_change_pct' | 'extraction_change_pct' | 'demand_change_pct' | 'salinity_change_pct';
    label: string;
    min: number;
    max: number;
    icon: typeof CloudRain;
    desc: string;
    accent: string;
  }[] = [
    {
      key: 'rainfall_change_pct',
      label: 'Rainfall Change',
      min: -50,
      max: 50,
      icon: CloudRain,
      desc: 'Shifts seasonal winter recharge impulse.',
      accent: 'text-emeraldGlow',
    },
    {
      key: 'extraction_change_pct',
      label: 'Groundwater Extraction',
      min: -40,
      max: 60,
      icon: Droplets,
      desc: 'Adjusts regional pumping pressure on lenses.',
      accent: 'text-cyanElectric',
    },
    {
      key: 'demand_change_pct',
      label: 'Water Demand Change',
      min: -30,
      max: 60,
      icon: SlidersHorizontal,
      desc: 'Models municipal & agricultural demand shifts.',
      accent: 'text-amber-300',
    },
    {
      key: 'salinity_change_pct',
      label: 'Salinity Change',
      min: -20,
      max: 40,
      icon: Waves,
      desc: 'Simulates coastal intrusion / upconing drift.',
      accent: 'text-rose-300',
    },
  ];

  const results = simulation?.series ?? [];
  const depthDiff = simulation?.differenceM;
  const hasSalinitySeries = results.some(
    (r) => r.baselineSalinity !== undefined || r.simulatedSalinity !== undefined,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow mb-1.5">Scenario Modeling · Heuristic Engine</p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ice">
            What-If Simulator
          </h1>
          <p className="mt-1 text-sm text-mist">
            Compare baseline projections against interactive rainfall, extraction, demand, and salinity changes.
          </p>
        </div>

        <button
          onClick={resetParams}
          className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 font-mono text-[10px] tracking-[0.16em] text-mist uppercase transition hover:border-cyanElectric/45 hover:text-cyanElectric"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset Baseline
        </button>
      </div>

      <DataStatusPill
        isDemo={isDemo}
        error={apiError}
        endpointLabel={loading ? 'POST /simulate · Updating...' : 'POST /simulate'}
        onRetry={() => void executeSimulation(params)}
      />

      {/* Explicit Scientific Disclaimer */}
      <div className="flex items-start gap-3 rounded-2xl border border-amber-300/30 bg-amber-500/10 p-4 text-sm text-amber-100">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
        <p>
          <strong className="font-medium text-amber-50">
            {isDemo ? 'SIMULATED Heuristic Model:' : 'Scenario Disclaimer:'}
          </strong>{' '}
          Outputs are simplified illustrative projections — <strong>not</strong> calibrated hydrogeological predictions or expert-validated thresholds. Larger <span className="font-mono">m bgl</span> and positive slope (<span className="font-mono">m/day</span>) mean a deeper water table.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Controls Column */}
        <div className="glass-panel space-y-5 rounded-3xl p-6 xl:col-span-4">
          <h2 className="font-display text-lg font-medium text-ice">Scenario Parameters</h2>

          <div className="grid grid-cols-2 gap-3 border-b border-white/[0.06] pb-4">
            <div>
              <label className="mb-1 block font-mono text-[9px] tracking-[0.16em] text-dim uppercase">
                Well ID
              </label>
              <select
                value={params.well_id}
                onChange={(e) => setParams((p) => ({ ...p, well_id: e.target.value }))}
                aria-label="Select well for simulation"
                className="w-full rounded-xl border border-white/15 bg-midnight/90 px-2.5 py-2 text-xs text-ice outline-none focus:border-cyanElectric"
              >
                {wells.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.id}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-mono text-[9px] tracking-[0.16em] text-dim uppercase">
                Horizon (Days)
              </label>
              <select
                value={params.horizon_days}
                onChange={(e) => setParams((p) => ({ ...p, horizon_days: Number(e.target.value) }))}
                aria-label="Select simulation horizon in days"
                className="w-full rounded-xl border border-white/15 bg-midnight/90 px-2.5 py-2 text-xs text-ice outline-none focus:border-cyanElectric"
              >
                {[30, 90, 180, 365].map((d) => (
                  <option key={d} value={d}>
                    {d} days
                  </option>
                ))}
              </select>
            </div>
          </div>

          {controls.map((c) => {
            const Icon = c.icon;
            const val = params[c.key];
            return (
              <div key={c.key} className="space-y-2 border-b border-white/[0.06] pb-4 last:border-b-0 last:pb-0">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-sm font-medium text-ice">
                    <Icon className={`h-4 w-4 ${c.accent}`} />
                    {c.label}
                  </span>
                  <span className={`font-mono text-sm font-semibold tabular-nums ${c.accent}`}>
                    {val > 0 ? `+${val}%` : `${val}%`}
                  </span>
                </div>
                <input
                  type="range"
                  min={c.min}
                  max={c.max}
                  value={val}
                  onChange={(e) =>
                    setParams((prev) => ({ ...prev, [c.key]: Number(e.target.value) }))
                  }
                  className="aquifer-slider w-full"
                  aria-label={c.label}
                />
                <p className="text-[11px] text-dim">{c.desc}</p>
              </div>
            );
          })}
        </div>

        {/* Comparison Summary & Charts */}
        <div className="space-y-6 xl:col-span-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="glass-panel rounded-2xl p-4">
              <div className="font-mono text-[9px] tracking-[0.14em] text-dim uppercase">
                Baseline Level
              </div>
              <div className="mt-1.5 font-display text-2xl font-semibold text-ice tabular-nums">
                {simulation ? simulation.baselineLevelMBgl.toFixed(2) : '—'}{' '}
                {simulation && <span className="text-xs font-normal text-mist">m bgl</span>}
              </div>
              <div className="mt-1 font-mono text-[10px] text-dim">
                Slope:{' '}
                {simulation?.baselineSlopeMPerDay !== undefined
                  ? formatSigned(simulation.baselineSlopeMPerDay, 4, 'm/day')
                  : '—'}
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-4">
              <div className="font-mono text-[9px] tracking-[0.14em] text-dim uppercase">
                Scenario Level
              </div>
              <div className="mt-1.5 font-display text-2xl font-semibold text-cyanElectric tabular-nums">
                {simulation ? simulation.scenarioLevelMBgl.toFixed(2) : '—'}{' '}
                {simulation && <span className="text-xs font-normal text-mist">m bgl</span>}
              </div>
              <div className="mt-1 font-mono text-[10px] text-dim">
                Slope:{' '}
                {simulation?.scenarioSlopeMPerDay !== undefined
                  ? formatSigned(simulation.scenarioSlopeMPerDay, 4, 'm/day')
                  : '—'}
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-4">
              <div className="font-mono text-[9px] tracking-[0.14em] text-dim uppercase">
                Depth Difference
              </div>
              <div
                className={`mt-1.5 font-display text-2xl font-semibold tabular-nums ${
                  depthDiff === undefined
                    ? 'text-mist'
                    : depthDiff > 0.25
                    ? 'text-rose-300'
                    : depthDiff < -0.1
                    ? 'text-emeraldGlow'
                    : 'text-cyanElectric'
                }`}
              >
                {depthDiff !== undefined ? formatSigned(depthDiff, 2, 'm') : '—'}
              </div>
              <div className="mt-1 font-mono text-[10px] text-dim">
                {depthDiff === undefined
                  ? 'Awaiting result'
                  : depthDiff > 0
                  ? 'Deeper water table'
                  : depthDiff < 0
                  ? 'Shallower water table'
                  : 'No change'}
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-4">
              <div className="font-mono text-[9px] tracking-[0.14em] text-dim uppercase">
                Salinity (TDS mg/L)
              </div>
              <div className="mt-1.5 font-display text-2xl font-semibold text-emeraldGlow tabular-nums">
                {formatNumber(simulation?.scenarioSalinityPpm, 0)}
              </div>
              <div className="mt-1 font-mono text-[10px] text-dim">
                Baseline:{' '}
                {simulation?.baselineSalinityPpm !== undefined
                  ? `${formatNumber(simulation.baselineSalinityPpm, 0)} mg/L`
                  : '—'}
              </div>
            </div>
          </div>

          {apiError ? (
            <ErrorState
              title="Simulation Request Failed"
              message={apiError}
              onRetry={() => void executeSimulation(params)}
            />
          ) : loading && results.length === 0 ? (
            <LoadingState label="Running scenario simulation..." />
          ) : (
            <>
              <div className="glass-panel rounded-3xl p-6">
                <div className="mb-4">
                  <h3 className="font-display text-lg font-medium text-ice">
                    Water-Table Depth: Baseline vs Scenario (m bgl)
                  </h3>
                  <p className="text-xs text-mist">Inverted axis: lower line indicates a deeper water table.</p>
                </div>
                <div className="h-[220px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={results} margin={{ top: 8, right: 12, left: -4, bottom: 0 }}>
                      <CartesianGrid stroke="rgba(148,176,196,0.08)" vertical={false} />
                      <XAxis dataKey="month" stroke="#5c778c" fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis
                        domain={['auto', 'auto']}
                        reversed
                        stroke="#5c778c"
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(v) => `${Number(v).toFixed(1)} m`}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'rgba(4,11,22,0.95)',
                          border: '1px solid rgba(34,211,238,0.28)',
                          borderRadius: '12px',
                          fontSize: '12px',
                          color: '#e8f4f8',
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="baselineDepth"
                        stroke="#94b0c4"
                        strokeWidth={2}
                        strokeDasharray="5 5"
                        dot={false}
                        name="Baseline (m bgl)"
                      />
                      <Line
                        type="monotone"
                        dataKey="simulatedDepth"
                        stroke="#22d3ee"
                        strokeWidth={2.5}
                        dot={{ r: 3, fill: '#22d3ee' }}
                        name="Scenario (m bgl)"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="glass-panel rounded-3xl p-6">
                <div className="mb-4">
                  <h3 className="font-display text-lg font-medium text-ice">
                    Salinity Concentration: Baseline vs Scenario (mg/L TDS)
                  </h3>
                  <p className="text-xs text-mist">Trajectory over {params.horizon_days} days.</p>
                </div>
                {hasSalinitySeries ? (
                  <div className="h-[220px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={results} margin={{ top: 8, right: 12, left: -2, bottom: 0 }}>
                        <CartesianGrid stroke="rgba(148,176,196,0.08)" vertical={false} />
                        <XAxis dataKey="month" stroke="#5c778c" fontSize={11} tickLine={false} axisLine={false} />
                        <YAxis stroke="#5c778c" fontSize={11} tickLine={false} axisLine={false} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: 'rgba(4,11,22,0.95)',
                            border: '1px solid rgba(16,185,129,0.28)',
                            borderRadius: '12px',
                            fontSize: '12px',
                            color: '#e8f4f8',
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="baselineSalinity"
                          stroke="#94b0c4"
                          strokeWidth={2}
                          strokeDasharray="5 5"
                          dot={false}
                          name="Baseline TDS (mg/L)"
                        />
                        <Line
                          type="monotone"
                          dataKey="simulatedSalinity"
                          stroke="#10b981"
                          strokeWidth={2.5}
                          dot={{ r: 3, fill: '#10b981' }}
                          name="Scenario TDS (mg/L)"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="flex h-[160px] items-center justify-center rounded-xl border border-white/[0.06] bg-abyss/40 p-6 text-center text-xs text-mist">
                    No salinity values were returned by this simulation response. Missing salinity stays blank instead of defaulting to 0.
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
