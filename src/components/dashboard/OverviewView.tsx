import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  CloudRain,
  Droplets,
  ShieldAlert,
  Waves,
} from 'lucide-react';
import { AnimatedCounter } from '../common/AnimatedCounter';
import { DataStatusPill } from '../common/DataStatusPill';
import { formatNumber, formatSigned, getRiskColors } from '../../utils/cn';
import type { DashboardPayload, DashboardTab } from '../../types/aquifer';

interface OverviewViewProps {
  data: DashboardPayload;
  apiError?: string;
  onRetry?: () => void;
  onNavigateTab: (tab: DashboardTab) => void;
}

export function OverviewView({ data, apiError, onRetry, onNavigateTab }: OverviewViewProps) {
  const { metrics, rainfallTrend, alerts, wells, isDemo } = data;

  const hasSalinitySeries = rainfallTrend.some((r) => r.avgSalinityPpm !== undefined);
  const hasRainfallSeries = rainfallTrend.some((r) => r.rainfallMm !== undefined);

  const kpis = [
    {
      label: 'Monitoring Wells',
      value: metrics.totalWells,
      suffix: '',
      sub:
        metrics.watchWells !== undefined
          ? `${metrics.watchWells} on watch / stressed`
          : 'Total stations reported',
      icon: Droplets,
      accent: 'text-cyanElectric',
      iconBg: 'bg-cyanElectric/10 border-cyanElectric/25',
    },
    {
      label: 'Critical Wells',
      value: metrics.criticalWells,
      suffix: '',
      sub: 'Require priority screening review',
      icon: AlertTriangle,
      accent: 'text-rose-300',
      iconBg: 'bg-rose-500/10 border-rose-400/25',
    },
    {
      label: 'Screening Sites',
      value: metrics.screeningSites,
      suffix: '',
      sub: 'Waste & brine perimeter',
      icon: ShieldAlert,
      accent: 'text-amber-300',
      iconBg: 'bg-amber-500/10 border-amber-400/25',
    },
    {
      label: 'Mean Salinity (TDS)',
      value: metrics.avgSalinityPpm,
      suffix: ' mg/L',
      sub:
        metrics.avgDepthMBgl !== undefined
          ? `Avg depth ${metrics.avgDepthMBgl.toFixed(1)} m bgl`
          : 'Depth unavailable in summary',
      icon: Waves,
      accent: 'text-emeraldGlow',
      iconBg: 'bg-emerald-500/10 border-emerald-400/25',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header summary */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow mb-1.5">Regional Intelligence · Overview</p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ice">
            {data.region}
          </h1>
          <div className="mt-2">
            <DataStatusPill
              isDemo={isDemo}
              error={apiError}
              endpointLabel="GET /dashboard"
              onRetry={onRetry}
            />
          </div>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px] text-mist">
          <CloudRain className="h-4 w-4 text-cyanElectric" />
          Annual rainfall:{' '}
          <span className="text-ice">
            {metrics.annualRainfallMm !== undefined ? `${metrics.annualRainfallMm} mm` : '—'}
          </span>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="glass-panel rounded-2xl p-5 transition-colors hover:border-cyanElectric/35"
            >
              <div className="flex items-start justify-between">
                <span className="font-mono text-[10px] tracking-[0.18em] text-mist uppercase">
                  {kpi.label}
                </span>
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl border ${kpi.iconBg} ${kpi.accent}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className={`mt-4 font-display text-4xl font-semibold ${kpi.accent}`}>
                <AnimatedCounter value={kpi.value} suffix={kpi.suffix} />
              </div>
              <p className="mt-1.5 text-xs text-dim">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Salinity & Depth Trend */}
        <div className="glass-panel rounded-2xl p-6 xl:col-span-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-medium text-ice">
                Salinity & Water-Table Dynamics
              </h2>
              <p className="text-xs text-mist">
                {isDemo
                  ? 'Monthly SIMULATED TDS concentration across Al Dhafra demo zones'
                  : 'TDS concentration series reported by the backend (mg/L)'}
              </p>
            </div>
            <span className="rounded-full border border-white/10 bg-midnight/60 px-3 py-1 font-mono text-[10px] text-cyanElectric uppercase">
              {isDemo ? 'Simulated Series' : 'Backend Series'}
            </span>
          </div>
          {hasSalinitySeries ? (
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={rainfallTrend} margin={{ top: 8, right: 8, left: -6, bottom: 0 }}>
                  <defs>
                    <linearGradient id="tdsFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#14b8a6" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#14b8a6" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(148,176,196,0.08)" vertical={false} />
                  <XAxis dataKey="month" stroke="#5c778c" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis
                    domain={['auto', 'auto']}
                    stroke="#5c778c"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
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
                  <Area
                    type="monotone"
                    dataKey="avgSalinityPpm"
                    stroke="#22d3ee"
                    strokeWidth={2.5}
                    fill="url(#tdsFill)"
                    name="Avg TDS (mg/L)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-[260px] items-center justify-center rounded-xl border border-white/[0.06] bg-abyss/40 p-6 text-center text-xs text-mist">
              No monthly salinity time series was returned by <span className="font-mono text-cyanElectric mx-1">/dashboard</span>. Select a well in Forecasting Lab or inspect Salinity via AI Assistant.
            </div>
          )}
        </div>

        {/* Rainfall Trends */}
        <div className="glass-panel rounded-2xl p-6 xl:col-span-5">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-medium text-ice">Rainfall Trends</h2>
              <p className="text-xs text-mist">
                {isDemo ? 'Precipitation (mm) — SIMULATED demo baseline' : 'Precipitation (mm) from backend'}
              </p>
            </div>
            <CloudRain className="h-5 w-5 text-cyanElectric/80" />
          </div>
          {hasRainfallSeries ? (
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={rainfallTrend} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="rgba(148,176,196,0.08)" vertical={false} />
                  <XAxis dataKey="month" stroke="#5c778c" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#5c778c" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(4,11,22,0.95)',
                      border: '1px solid rgba(16,185,129,0.3)',
                      borderRadius: '12px',
                      fontSize: '12px',
                      color: '#e8f4f8',
                    }}
                  />
                  <Bar
                    dataKey="rainfallMm"
                    fill="#10b981"
                    radius={[6, 6, 0, 0]}
                    name="Rainfall (mm)"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-[260px] items-center justify-center rounded-xl border border-white/[0.06] bg-abyss/40 p-6 text-center text-xs text-mist">
              No monthly rainfall records were returned in this dashboard summary.
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Well Status Snapshot + Latest Alerts */}
      <div className="grid gap-6 xl:grid-cols-12">
        <div className="glass-panel rounded-2xl p-6 xl:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-medium text-ice">Priority Monitoring Wells</h2>
              <p className="text-[11px] text-dim">
                Positive trend (+m/yr) means deepening water table; larger m bgl = deeper level.
              </p>
            </div>
            <button
              onClick={() => onNavigateTab('map')}
              className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.16em] text-cyanElectric uppercase hover:underline"
            >
              View on Map <ArrowRight className="h-3 w-3" />
            </button>
          </div>
          {wells.length === 0 ? (
            <p className="rounded-xl border border-white/[0.06] bg-abyss/40 p-6 text-center text-xs text-mist">
              No well records returned by the dashboard endpoint.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/[0.08] font-mono text-[10px] tracking-[0.16em] text-dim uppercase">
                    <th className="pb-3 pr-4 font-normal">Station</th>
                    <th className="pb-3 pr-4 font-normal">Depth (m bgl)</th>
                    <th className="pb-3 pr-4 font-normal">TDS (mg/L)</th>
                    <th className="pb-3 pr-4 font-normal">Trend</th>
                    <th className="pb-3 font-normal text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {wells.slice(0, 6).map((well) => {
                    const rc = getRiskColors(well.riskLevel);
                    return (
                      <tr key={well.id} className="transition-colors hover:bg-white/[0.02]">
                        <td className="py-3 pr-4">
                          <div className="font-medium text-ice">{well.name}</div>
                          <div className="font-mono text-[10px] text-dim">
                            {well.id} · {well.zone}
                          </div>
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-ice tabular-nums">
                          {formatNumber(well.depthMBgl, 1)}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-mist tabular-nums">
                          {formatNumber(well.salinityPpm, 0)}
                        </td>
                        <td className="py-3 pr-4 font-mono text-[11px] text-mist tabular-nums">
                          {formatSigned(well.annualChangeM, 2, 'm/yr')}
                        </td>
                        <td className="py-3 text-right">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase ${rc.bg} ${rc.border} ${rc.text}`}
                          >
                            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: rc.dot }} />
                            {well.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Latest Alerts */}
        <div className="glass-panel rounded-2xl p-6 xl:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-medium text-ice">Latest Alerts</h2>
            <button
              onClick={() => onNavigateTab('reports')}
              className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.16em] text-cyanElectric uppercase hover:underline"
            >
              Alerts & Reports <ArrowRight className="h-3 w-3" />
            </button>
          </div>
          {alerts.length === 0 ? (
            <div className="rounded-xl border border-white/[0.06] bg-abyss/40 p-6 text-center text-xs text-mist">
              No active alerts in the dashboard summary. Open <strong className="text-ice">Alerts & Reports</strong> to query persistent alert storage directly.
            </div>
          ) : (
            <div className="space-y-3">
              {alerts.map((alert) => {
                const color =
                  alert.severity === 'critical'
                    ? 'border-rose-400/30 bg-rose-500/10 text-rose-200'
                    : alert.severity === 'warning'
                    ? 'border-amber-400/30 bg-amber-500/10 text-amber-200'
                    : 'border-cyanElectric/25 bg-cyanElectric/10 text-cyan-100';
                return (
                  <div
                    key={alert.id}
                    className="rounded-xl border border-white/[0.08] bg-abyss/60 p-4 transition-colors hover:border-white/20"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className={`rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase ${color}`}>
                        {alert.severity}
                        {isDemo ? ' · Simulated' : ''}
                      </span>
                      <span className="font-mono text-[10px] text-dim">{alert.metric}</span>
                    </div>
                    <h3 className="mt-2 font-medium text-sm text-ice">{alert.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-mist">{alert.summary}</p>
                    <div className="mt-2 font-mono text-[10px] text-dim">
                      {alert.zone} · {alert.timestamp}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
