import { useCallback, useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Info, TrendingDown } from 'lucide-react';
import { fetchForecast } from '../../services/api';
import { DataStatusPill } from '../common/DataStatusPill';
import { ErrorState } from '../common/ErrorState';
import { LoadingState } from '../common/LoadingState';
import { cn, formatNumber, formatSigned, getRiskColors } from '../../utils/cn';
import type { ForecastPayload, WellSite } from '../../types/aquifer';

const HORIZON_OPTIONS = [15, 30, 90, 180] as const;

export function ForecastView({ wells }: { wells: WellSite[] }) {
  const [selectedWellId, setSelectedWellId] = useState(wells[0]?.id ?? '');
  const [horizonDays, setHorizonDays] = useState<number>(15);
  const [forecast, setForecast] = useState<ForecastPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [isDemo, setIsDemo] = useState(false);
  const [apiError, setApiError] = useState<string | undefined>();

  const activeWell = wells.find((w) => w.id === selectedWellId) ?? wells[0];

  const loadForecast = useCallback(async () => {
    if (!activeWell) return;
    setLoading(true);
    setForecast(null);
    setApiError(undefined);
    const res = await fetchForecast(activeWell, horizonDays);
    setForecast(res.data);
    setIsDemo(res.isDemo);
    setApiError(res.error);
    setLoading(false);
  }, [activeWell, horizonDays]);

  useEffect(() => {
    void loadForecast();
  }, [loadForecast]);

  if (!activeWell) {
    return (
      <ErrorState
        title="No Wells Available"
        message="Forecasting requires at least one monitoring well returned by /dashboard."
      />
    );
  }

  const series = forecast?.series ?? [];
  const projectedVal = forecast?.projectedLevelMBgl;
  const currentDepth = activeWell.depthMBgl;
  const projectedDelta =
    projectedVal !== undefined && currentDepth !== undefined
      ? Number((projectedVal - currentDepth).toFixed(2))
      : undefined;
  const rc = getRiskColors(activeWell.riskLevel);
  const displayHorizon = forecast?.horizonDays ?? horizonDays;
  const isSimulatedStatus = isDemo || /simulat/i.test(forecast?.dataStatus || '');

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
          <span
            className={cn(
              'rounded-full border px-3 py-1 font-mono text-[10px] tracking-[0.14em] uppercase',
              isSimulatedStatus
                ? 'border-amber-300/30 bg-amber-500/10 text-amber-200'
                : forecast.insufficientData
                ? 'border-white/20 bg-white/[0.06] text-mist'
                : 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200',
            )}
          >
            data_status: {forecast.dataStatus}
          </span>
        )}
      </div>

      {/* Explanatory callout on m bgl & slope */}
      <div className="flex items-start gap-3 rounded-2xl border border-cyanElectric/25 bg-cyanElectric/10 p-4 text-sm text-cyan-100">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyanElectric" />
        <p>
          <strong className="font-medium text-ice">Reading Units:</strong> Water depth is measured in{' '}
          <span className="font-mono text-cyanElectric">metres below ground level (m bgl)</span>. A{' '}
          <strong>larger m bgl number means a deeper groundwater level</strong>, and a{' '}
          <strong>positive slope (m/day)</strong> indicates deepening over time. The Y-axis is inverted so deeper tables slope downward.
        </p>
      </div>

      {/* Metrics Strip (never shows fake 0.00 when missing) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass-panel rounded-2xl p-5">
          <div className="font-mono text-[10px] tracking-[0.16em] text-mist uppercase">
            Current Depth
          </div>
          <div className="mt-2 font-display text-3xl font-semibold text-ice tabular-nums">
            {currentDepth !== undefined ? currentDepth.toFixed(2) : '—'}{' '}
            {currentDepth !== undefined && <span className="text-sm font-normal text-mist">m bgl</span>}
          </div>
          <div className="mt-1 text-xs text-dim">{activeWell.formation}</div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="font-mono text-[10px] tracking-[0.16em] text-mist uppercase">
            Projected (+{displayHorizon}d)
          </div>
          <div className="mt-2 font-display text-3xl font-semibold text-cyanElectric tabular-nums">
            {projectedVal !== undefined ? projectedVal.toFixed(2) : '—'}{' '}
            {projectedVal !== undefined && <span className="text-sm font-normal text-mist">m bgl</span>}
          </div>
          <div className="mt-1 text-xs text-mist">
            {forecast?.targetDate ? `Target: ${forecast.targetDate}` : ''}
            {forecast?.targetDate && projectedDelta !== undefined ? ' · ' : ''}
            {projectedDelta === undefined
              ? 'Delta unavailable'
              : projectedDelta > 0
              ? `+${projectedDelta.toFixed(2)} m deeper`
              : projectedDelta < 0
              ? `${projectedDelta.toFixed(2)} m shallower`
              : 'No change'}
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
                ? formatSigned(forecast.slopeMPerDay, 4, 'm/day')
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
              {activeWell.riskLevel ?? activeWell.status}
            </span>
          </div>
          <div className="mt-2 text-xs text-dim">
            TDS: {activeWell.salinityPpm !== undefined ? `${formatNumber(activeWell.salinityPpm)} mg/L` : '—'}
            {isSimulatedStatus ? ' (SIMULATED)' : ''}
          </div>
        </div>
      </div>

      {/* Main Forecast Chart / Honest Error or Insufficient-Data State */}
      <div className="glass-panel rounded-3xl p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-medium text-ice">
              {activeWell.name} — Historical & {displayHorizon}-Day Forecast
            </h2>
            <p className="text-xs text-mist">
              {isSimulatedStatus
                ? 'Simulated projection series with lower/upper m bgl envelope.'
                : 'Forecast series returned by the live backend with lower/upper m bgl bounds.'}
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
          <LoadingState label="Loading forecast series..." />
        ) : apiError ? (
          <ErrorState
            title="Live Forecast Unavailable"
            message={apiError}
            onRetry={() => void loadForecast()}
          />
        ) : forecast?.insufficientData || series.length === 0 ? (
          <div className="rounded-2xl border border-white/[0.08] bg-abyss/50 p-10 text-center">
            <p className="font-display text-lg font-medium text-ice">Insufficient Forecast Data</p>
            <p className="mx-auto mt-2 max-w-md text-xs text-mist">
              {forecast?.message ||
                'No projected values or historical time series were available for this well and horizon. No zero or fabricated values are plotted.'}
            </p>
          </div>
        ) : (
          <div className="h-[360px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ top: 14, right: 16, left: -2, bottom: 8 }}>
                <defs>
                  <linearGradient id="confUpper" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#22d3ee" stopOpacity={0.04} />
                  </linearGradient>
                </defs>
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
                    border: '1px solid rgba(34,211,238,0.3)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#e8f4f8',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="upper"
                  stroke="rgba(34,211,238,0.3)"
                  fill="url(#confUpper)"
                  name="Upper bound (m bgl)"
                />
                <Area
                  type="monotone"
                  dataKey="lower"
                  stroke="rgba(34,211,238,0.3)"
                  fill="#040b16"
                  fillOpacity={0.75}
                  name="Lower bound (m bgl)"
                />
                <Line
                  type="monotone"
                  dataKey="historical"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#10b981' }}
                  name="Historical (m bgl)"
                />
                <Line
                  type="monotone"
                  dataKey="projected"
                  stroke="#22d3ee"
                  strokeWidth={2.5}
                  strokeDasharray="6 4"
                  dot={false}
                  name="Projected (m bgl)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
