import { useCallback, useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Info, TrendingDown } from 'lucide-react';
import { fetchForecast } from '../../services/api';
import { DataStatusPill } from '../common/DataStatusPill';
import { LoadingState } from '../common/LoadingState';
import { cn, getRiskColors } from '../../utils/cn';
import type { ForecastPayload, WellSite } from '../../types/aquifer';

const HORIZON_OPTIONS = [15, 30, 90, 180] as const;

export function ForecastView({ wells }: { wells: WellSite[] }) {
  const [selectedWellId, setSelectedWellId] = useState(wells[0]?.id ?? '');
  const [horizonDays, setHorizonDays] = useState<number>(15);
  const [forecast, setForecast] = useState<ForecastPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [isDemo, setIsDemo] = useState(true);
  const [apiError, setApiError] = useState<string | undefined>();

  const activeWell = wells.find((w) => w.id === selectedWellId) ?? wells[0];

  const loadForecast = useCallback(async () => {
    if (!activeWell) return;
    setLoading(true);
    const res = await fetchForecast(activeWell, horizonDays);
    setForecast(res.data);
    setIsDemo(res.isDemo);
    setApiError(res.error);
    setLoading(false);
  }, [activeWell, horizonDays]);

  useEffect(() => {
    void loadForecast();
  }, [loadForecast]);

  const series = forecast?.series ?? [];
  const projectedVal = forecast?.projectedLevelMBgl;
  const projectedDelta =
    projectedVal !== undefined && activeWell
      ? Number((projectedVal - activeWell.depthMBgl).toFixed(2))
      : 0;
  const rc = getRiskColors(activeWell.riskLevel);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="eyebrow mb-1.5">Forecasting Lab · Time-Series Projection</p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ice">
            Groundwater-Level Forecasting
          </h1>
          <p className="mt-1 text-sm text-mist">
            Select a station and forecast horizon (default 15 days) to inspect projected depth, slope, and bounds.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedWellId}
            onChange={(e) => setSelectedWellId(e.target.value)}
            aria-label="Select monitoring well"
            className="rounded-xl border border-white/15 bg-abyss/90 px-4 py-2.5 text-sm text-ice outline-none focus:border-cyanElectric"
          >
            {wells.map((w) => (
              <option key={w.id} value={w.id}>
                {w.id} — {w.name}
              </option>
            ))}
          </select>

          <div className="flex rounded-xl border border-white/15 bg-abyss/80 p-1">
            {HORIZON_OPTIONS.map((d) => (
              <button
                key={d}
                onClick={() => setHorizonDays(d)}
                className={cn(
                  'rounded-lg px-3 py-1.5 font-mono text-xs transition',
                  horizonDays === d
                    ? 'bg-cyanElectric/20 text-cyanElectric border border-cyanElectric/40'
                    : 'text-mist hover:text-ice border border-transparent',
                )}
              >
                {d}D
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <DataStatusPill
          isDemo={isDemo}
          error={apiError}
          endpointLabel="GET /forecast"
          onRetry={() => void loadForecast()}
        />
        {forecast?.dataStatus && (
          <span className="rounded-full border border-amber-300/30 bg-amber-500/10 px-3 py-1 font-mono text-[10px] tracking-[0.14em] text-amber-200 uppercase">
            data_status: {forecast.dataStatus}
          </span>
        )}
      </div>

      {/* Explanatory callout on m_bgl */}
      <div className="flex items-start gap-3 rounded-2xl border border-cyanElectric/25 bg-cyanElectric/10 p-4 text-sm text-cyan-100">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyanElectric" />
        <p>
          <strong className="font-medium text-ice">Reading m_bgl Values:</strong> Groundwater depth is measured in{' '}
          <span className="font-mono text-cyanElectric">metres below ground level (m bgl)</span>. A{' '}
          <strong>larger m bgl number means a deeper groundwater level</strong>. The chart Y-axis is inverted so deeper tables slope visually downward. All measurements and forecasts shown here are <strong>SIMULATED</strong>.
        </p>
      </div>

      {/* Metrics Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass-panel rounded-2xl p-5">
          <div className="font-mono text-[10px] tracking-[0.16em] text-mist uppercase">
            Current Depth
          </div>
          <div className="mt-2 font-display text-3xl font-semibold text-ice tabular-nums">
            {activeWell.depthMBgl.toFixed(2)}{' '}
            <span className="text-sm font-normal text-mist">m bgl</span>
          </div>
          <div className="mt-1 text-xs text-dim">{activeWell.formation}</div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="font-mono text-[10px] tracking-[0.16em] text-mist uppercase">
            Projected (+{forecast?.horizonDays ?? horizonDays}d)
          </div>
          <div className="mt-2 font-display text-3xl font-semibold text-cyanElectric tabular-nums">
            {projectedVal !== undefined ? projectedVal.toFixed(2) : '—'}{' '}
            <span className="text-sm font-normal text-mist">m bgl</span>
          </div>
          <div className="mt-1 text-xs text-mist">
            {forecast?.targetDate ? `Target: ${forecast.targetDate} · ` : ''}
            {projectedDelta >= 0 ? `+${projectedDelta} m deeper` : `${projectedDelta} m shallower`}
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="font-mono text-[10px] tracking-[0.16em] text-mist uppercase">
            Bounds (Lower – Upper)
          </div>
          <div className="mt-2 font-display text-2xl font-semibold text-ice tabular-nums">
            {forecast?.lowerMBgl !== undefined ? forecast.lowerMBgl.toFixed(2) : '—'} –{' '}
            {forecast?.upperMBgl !== undefined ? forecast.upperMBgl.toFixed(2) : '—'}
          </div>
          <div className="mt-1 text-xs text-dim">
            Slope:{' '}
            <span className="font-mono text-mist">
              {forecast?.slopeMPerDay !== undefined
                ? `${forecast.slopeMPerDay.toFixed(4)} m/day`
                : '—'}
            </span>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="font-mono text-[10px] tracking-[0.16em] text-mist uppercase">
            Station Status
          </div>
          <div className="mt-3">
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-xs uppercase ${rc.bg} ${rc.border} ${rc.text}`}
            >
              <TrendingDown className="h-3.5 w-3.5" />
              {activeWell.riskLevel}
            </span>
          </div>
          <div className="mt-2 text-xs text-dim">
            TDS: {activeWell.salinityPpm.toLocaleString()} ppm (SIMULATED)
          </div>
        </div>
      </div>

      {/* Main Forecast Chart */}
      <div className="glass-panel rounded-3xl p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-medium text-ice">
              {activeWell.name} — Historical & {horizonDays}-Day Forecast
            </h2>
            <p className="text-xs text-mist">
              Simulated projection series with lower/upper m bgl envelope.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-mono text-[10px] text-mist">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 bg-emeraldGlow" /> Historical
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 border-t-2 border-dashed border-cyanElectric" /> Projected
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-4 rounded-sm bg-cyanElectric/25" /> Lower / Upper Band
            </span>
          </div>
        </div>

        {loading ? (
          <LoadingState label="Computing forecast envelope..." />
        ) : (
          <div className="h-[360px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ top: 14, right: 16, left: -6, bottom: 8 }}>
                <defs>
                  <linearGradient id="confUpper" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#22d3ee" stopOpacity={0.04} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(148,176,196,0.08)" vertical={false} />
                <XAxis dataKey="month" stroke="#5c778c" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis
                  domain={['dataMin - 1.2', 'dataMax + 1.2']}
                  reversed
                  stroke="#5c778c"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `${v}m`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(4,11,22,0.95)',
                    border: '1px solid rgba(34,211,238,0.3)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#e8f4f8',
                  }}
                />
                <ReferenceLine x="Dec" stroke="rgba(232,244,248,0.22)" strokeDasharray="3 3" />
                <Area
                  type="monotone"
                  dataKey="upper"
                  stroke="rgba(34,211,238,0.3)"
                  fill="url(#confUpper)"
                  name="upper_m_bgl"
                />
                <Area
                  type="monotone"
                  dataKey="lower"
                  stroke="rgba(34,211,238,0.3)"
                  fill="#040b16"
                  fillOpacity={0.75}
                  name="lower_m_bgl"
                />
                <Line
                  type="monotone"
                  dataKey="historical"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#10b981' }}
                  name="Historical (SIMULATED)"
                />
                <Line
                  type="monotone"
                  dataKey="projected"
                  stroke="#22d3ee"
                  strokeWidth={2.5}
                  strokeDasharray="6 4"
                  dot={false}
                  name="projected_level_m_bgl"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
