import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Factory, ShieldAlert, Sparkles } from 'lucide-react';
import { fetchContamination } from '../../services/api';
import { DataStatusPill } from '../common/DataStatusPill';
import { ErrorState } from '../common/ErrorState';
import { LoadingState } from '../common/LoadingState';
import { cn, getRiskColors } from '../../utils/cn';
import type { WasteSite } from '../../types/aquifer';

export function ContaminationView({ sites: initialSites }: { sites: WasteSite[] }) {
  const [sites, setSites] = useState<WasteSite[]>(initialSites);
  const [loading, setLoading] = useState(true);
  const [isDemo, setIsDemo] = useState(false);
  const [apiError, setApiError] = useState<string | undefined>();

  const loadContamination = useCallback(async () => {
    setLoading(true);
    setApiError(undefined);
    const res = await fetchContamination();
    setSites(res.data ?? []);
    setIsDemo(res.isDemo);
    setApiError(res.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadContamination();
  }, [loadContamination]);

  const sorted = [...sites].sort(
    (a, b) => (b.screeningScore ?? -1) - (a.screeningScore ?? -1),
  );
  const [selectedId, setSelectedId] = useState(sorted[0]?.id ?? '');
  const selected = sorted.find((s) => s.id === selectedId) ?? sorted[0];

  const counts = {
    critical: sites.filter((s) => s.riskLevel === 'critical').length,
    high: sites.filter((s) => s.riskLevel === 'high').length,
    moderate: sites.filter((s) => s.riskLevel === 'moderate').length,
    low: sites.filter((s) => s.riskLevel === 'low').length,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="eyebrow mb-1.5">Contamination Intelligence · Screening Matrix</p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ice">
            Priority Sites & Explainable Indicators
          </h1>
          <p className="mt-1 text-sm text-mist">
            Potential vulnerability screening ranks sites so teams prioritize verification sampling. High salinity alone does not confirm contamination.
          </p>
        </div>
        <DataStatusPill
          isDemo={isDemo}
          error={apiError}
          endpointLabel="GET /contamination"
          onRetry={() => void loadContamination()}
        />
      </div>

      {loading ? (
        <LoadingState label="Loading contamination screening data..." />
      ) : apiError ? (
        <ErrorState
          title="Contamination Screening Unavailable"
          message={apiError}
          onRetry={() => void loadContamination()}
        />
      ) : !selected ? (
        <div className="glass-panel rounded-3xl p-10 text-center">
          <p className="font-display text-lg font-medium text-ice">No Screening Sites Returned</p>
          <p className="mt-2 text-xs text-mist">
            The backend returned an empty waste-site screening list. No sites or scores are invented when none exist.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              { label: 'Critical Priority', count: counts.critical, tone: 'text-rose-300 border-rose-400/25 bg-rose-500/10' },
              { label: 'High Priority', count: counts.high, tone: 'text-amber-300 border-amber-400/25 bg-amber-500/10' },
              { label: 'Moderate Watch', count: counts.moderate, tone: 'text-cyan-200 border-cyan-400/25 bg-cyan-500/10' },
              { label: 'Low Baseline', count: counts.low, tone: 'text-emerald-300 border-emerald-400/25 bg-emerald-500/10' },
            ].map((c) => (
              <div key={c.label} className={`rounded-2xl border p-5 ${c.tone}`}>
                <div className="font-mono text-[10px] tracking-[0.16em] uppercase opacity-80">
                  {c.label}{isDemo ? ' · Demo' : ''}
                </div>
                <div className="mt-2 font-display text-4xl font-semibold tabular-nums">{c.count}</div>
              </div>
            ))}
          </div>

          <div className="grid gap-6 xl:grid-cols-12">
            <div className="space-y-3 xl:col-span-5">
              {sorted.map((site) => {
                const siteColor = getRiskColors(site.riskLevel);
                const active = site.id === selected.id;
                return (
                  <button
                    key={site.id}
                    onClick={() => setSelectedId(site.id)}
                    className={cn(
                      'w-full rounded-2xl border p-4 text-left transition-all',
                      active
                        ? 'border-cyanElectric/55 bg-ocean/70 shadow-[0_12px_32px_-18px_rgba(34,211,238,0.45)]'
                        : 'border-white/[0.08] bg-abyss/55 hover:border-white/20',
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 font-mono text-[10px] text-dim uppercase">
                          <Factory className="h-3 w-3 text-mist" />
                          {site.id} · {site.zone}
                        </div>
                        <h3 className="mt-1 font-display text-base font-medium text-ice">{site.name}</h3>
                        <p className="mt-0.5 text-xs text-mist">{site.type}</p>
                      </div>

                      <div className="text-right shrink-0">
                        <div className={`font-display text-2xl font-semibold tabular-nums ${siteColor.text}`}>
                          {site.screeningScore !== undefined ? site.screeningScore : '—'}
                        </div>
                        <span
                          className={`inline-block rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase ${siteColor.bg} ${siteColor.border} ${siteColor.text}`}
                        >
                          {site.riskLevel ?? 'unclassified'}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="glass-panel rounded-3xl p-6 sm:p-8 xl:col-span-7">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.08] pb-6">
                <div>
                  <div className="inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.2em] text-cyanElectric uppercase">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    {selected.category ? `Category: ${selected.category}` : 'Preliminary Screening Breakdown'}
                  </div>
                  <h2 className="mt-2 font-display text-2xl font-semibold text-ice">{selected.name}</h2>
                  <p className="mt-1 text-sm text-mist">
                    {selected.location || selected.zone} · Nearest well{' '}
                    <span className="font-mono text-ice">{selected.nearestWellId}</span>{' '}
                    ({selected.distanceKm !== undefined ? `${selected.distanceKm} km` : 'distance unavailable'})
                  </p>
                  {selected.contaminants && selected.contaminants.length > 0 && (
                    <div className="mt-3">
                      <div className="mb-1.5 font-mono text-[9px] tracking-[0.16em] text-dim uppercase">
                        Potential / screening contaminants (unconfirmed)
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {selected.contaminants.map((c) => (
                          <span
                            key={c}
                            className="rounded-full border border-amber-400/30 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[10px] text-amber-200"
                          >
                            {c}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {selected.nearbyWells && selected.nearbyWells.length > 0 && (
                    <p className="mt-2 font-mono text-[10px] text-dim">
                      Nearby wells: <span className="text-mist">{selected.nearbyWells.join(', ')}</span>
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <div className="font-mono text-[10px] text-dim uppercase">Screening Score</div>
                  <div className={`font-display text-5xl font-bold tabular-nums ${getRiskColors(selected.riskLevel).text}`}>
                    {selected.screeningScore !== undefined ? selected.screeningScore : '—'}
                    {selected.screeningScore !== undefined && (
                      <span className="text-base font-normal text-dim">/100</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-6 space-y-5">
                {selected.indicators.length > 0 ? (
                  selected.indicators.map((ind) => {
                    const score = ind.score;
                    const barColor =
                      score === undefined
                        ? 'bg-white/15'
                        : score >= 75
                        ? 'bg-gradient-to-r from-amber-400 to-rose-400'
                        : score >= 50
                        ? 'bg-gradient-to-r from-cyanElectric to-amber-300'
                        : 'bg-gradient-to-r from-emeraldGlow to-cyanElectric';
                    return (
                      <div key={ind.label}>
                        <div className="mb-1.5 flex items-center justify-between text-sm">
                          <span className="font-medium text-ice">
                            {ind.label}{' '}
                            <span className="ml-1 font-mono text-[10px] text-dim">
                              weight {ind.weight}
                            </span>
                          </span>
                          <span className="font-mono text-xs text-cyanElectric tabular-nums">
                            {score !== undefined ? `${score}/100` : '—'}
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                          <div
                            className={`h-full rounded-full transition-all duration-700 ${barColor}`}
                            style={{ width: `${score ?? 0}%` }}
                          />
                        </div>
                        <p className="mt-1.5 text-xs text-mist">{ind.note}</p>
                      </div>
                    );
                  })
                ) : (
                  <p className="rounded-xl border border-white/[0.08] bg-midnight/50 p-4 text-xs text-mist">
                    No per-indicator breakdown was returned for this site by the backend.
                  </p>
                )}
              </div>

              {selected.recommendation && (
                <div className="mt-6 rounded-2xl border border-emeraldGlow/25 bg-emerald-500/10 p-5">
                  <div className="mb-1.5 inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.18em] text-emerald-200 uppercase">
                    <Sparkles className="h-3.5 w-3.5" /> Suggested Monitoring Action
                  </div>
                  <p className="text-sm leading-relaxed text-emerald-50">{selected.recommendation}</p>
                </div>
              )}

              {/* Always-visible scientific integrity disclaimer */}
              <div className="mt-5 flex items-start gap-2 rounded-xl border border-amber-300/20 bg-amber-500/10 p-3.5 text-[11px] text-amber-100/90">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                <span>
                  Potential vulnerability screening identifies priority sites for field testing — it does <strong>not</strong> confirm active contamination. Thresholds are unvalidated demonstration criteria.
                </span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
