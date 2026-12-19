import { useCallback, useEffect, useState } from 'react';
import { Bell, Check, Download, FileText, Printer, RefreshCw } from 'lucide-react';
import { fetchAlerts, fetchReports } from '../../services/api';
import { DataStatusPill } from '../common/DataStatusPill';
import { ErrorState } from '../common/ErrorState';
import { LoadingState } from '../common/LoadingState';
import { cn } from '../../utils/cn';
import type { AlertItem, ReportPayload, ReportSummary } from '../../types/aquifer';

interface ReportsAlertsViewProps {
  alerts: AlertItem[];
  reports: ReportSummary[];
}

export function ReportsAlertsView({ alerts: initialAlerts }: ReportsAlertsViewProps) {
  const [alerts, setAlerts] = useState<AlertItem[]>(initialAlerts);
  const [alertCount, setAlertCount] = useState<number>(initialAlerts.length);
  const [reportData, setReportData] = useState<ReportPayload | null>(null);
  const [alertsMeta, setAlertsMeta] = useState<{ isDemo: boolean; error?: string }>({ isDemo: false });
  const [reportsMeta, setReportsMeta] = useState<{ isDemo: boolean; error?: string }>({ isDemo: false });
  const [loading, setLoading] = useState(true);
  const [refreshingAlerts, setRefreshingAlerts] = useState(false);
  const [filter, setFilter] = useState<'all' | 'critical' | 'warning' | 'info'>('all');

  const loadAlerts = useCallback(async (isManual = false) => {
    if (isManual) setRefreshingAlerts(true);
    const res = await fetchAlerts();
    if (res.data) {
      setAlerts(res.data.alerts);
      setAlertCount(res.data.count);
    } else {
      setAlerts([]);
      setAlertCount(0);
    }
    setAlertsMeta({ isDemo: res.isDemo, error: res.error });
    if (isManual) setRefreshingAlerts(false);
  }, []);

  const loadReports = useCallback(async () => {
    const res = await fetchReports();
    setReportData(res.data);
    setReportsMeta({ isDemo: res.isDemo, error: res.error });
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    await Promise.all([loadAlerts(false), loadReports()]);
    setLoading(false);
  }, [loadAlerts, loadReports]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const filteredAlerts = alerts.filter((a) => filter === 'all' || a.severity === filter);
  const reportsList = reportData?.reports ?? [];

  const toggleAck = (id: string) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, acknowledged: !a.acknowledged } : a)),
    );
  };

  const exportReportJson = (report: ReportSummary) => {
    const blob = new Blob([JSON.stringify({ simulated: reportsMeta.isDemo, report }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${report.id}-aquifer-ai.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportAlertsCsv = () => {
    const header = 'ID,Severity,Zone,Well,Title,Metric,Timestamp,AcknowledgedLocal,Simulated\n';
    const rows = alerts
      .map(
        (a) =>
          `"${a.id}","${a.severity}","${a.zone}","${a.wellId ?? ''}","${a.title.replace(/"/g, '""')}","${a.metric}","${a.timestamp}",${a.acknowledged},${alertsMeta.isDemo}`,
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'aquifer-ai-alerts.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow mb-1.5">Operations · Reports & Alerts</p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ice">
            Environmental Alerts & Briefings
          </h1>
          <p className="mt-1 text-sm text-mist">
            Persistent alerts and summary briefings. Dashboard screening flags are not automatically verified active alerts.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={exportAlertsCsv}
            disabled={alerts.length === 0}
            className="inline-flex items-center gap-2 rounded-full border border-cyanElectric/40 bg-cyanElectric/10 px-4 py-2 font-mono text-[10px] tracking-[0.14em] text-cyanElectric uppercase transition hover:bg-cyanElectric/20 disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" /> Export Alerts CSV
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 font-mono text-[10px] tracking-[0.14em] text-mist uppercase transition hover:text-ice"
          >
            <Printer className="h-3.5 w-3.5" /> Print Summary
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <DataStatusPill
          isDemo={alertsMeta.isDemo}
          error={alertsMeta.error}
          endpointLabel="GET /alerts"
          onRetry={() => void loadAlerts(true)}
        />
        <DataStatusPill
          isDemo={reportsMeta.isDemo}
          error={reportsMeta.error}
          endpointLabel="GET /report"
          onRetry={() => void loadReports()}
        />
      </div>

      {loading ? (
        <LoadingState label="Loading reports and alerts..." />
      ) : (
        <>
          {/* Alerts Section */}
          <section className="glass-panel rounded-3xl p-6">
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-3">
                <Bell className="h-4.5 w-4.5 text-cyanElectric" />
                <h2 className="font-display text-xl font-medium text-ice">
                  Alerts <span className="font-mono text-sm text-cyanElectric">({alertCount})</span>
                </h2>
                <button
                  onClick={() => void loadAlerts(true)}
                  disabled={refreshingAlerts}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1 font-mono text-[10px] uppercase text-mist transition hover:border-cyanElectric/45 hover:text-cyanElectric disabled:opacity-50"
                  aria-label="Refresh alerts"
                >
                  <RefreshCw className={cn('h-3 w-3', refreshingAlerts && 'animate-spin')} />
                  Refresh
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {(['all', 'critical', 'warning', 'info'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    onClick={() => setFilter(lvl)}
                    className={cn(
                      'rounded-full border px-3 py-1 font-mono text-[10px] uppercase transition',
                      filter === lvl
                        ? 'border-cyanElectric/50 bg-cyanElectric/15 text-cyanElectric'
                        : 'border-white/10 text-mist hover:text-ice',
                    )}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            {alertsMeta.error ? (
              <ErrorState
                title="Alerts Endpoint Unavailable"
                message={alertsMeta.error}
                onRetry={() => void loadAlerts(true)}
              />
            ) : filteredAlerts.length === 0 ? (
              <div className="rounded-2xl border border-white/[0.08] bg-abyss/50 p-8 text-center">
                <p className="font-display text-base font-medium text-ice">No active alerts</p>
                <p className="mt-1 text-xs text-mist">
                  {alerts.length === 0
                    ? alertsMeta.isDemo
                      ? 'No alerts in the current demonstration list.'
                      : 'The alerts endpoint returned an empty list. No alerts are fabricated when none exist.'
                    : `No alerts match the "${filter}" severity filter.`}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredAlerts.map((alert) => {
                  const sevStyle =
                    alert.severity === 'critical'
                      ? 'border-rose-400/35 bg-rose-500/10 text-rose-200'
                      : alert.severity === 'warning'
                      ? 'border-amber-400/35 bg-amber-500/10 text-amber-200'
                      : 'border-cyanElectric/30 bg-cyanElectric/10 text-cyan-100';

                  return (
                    <div
                      key={alert.id}
                      className={cn(
                        'flex flex-col gap-4 rounded-2xl border p-5 transition sm:flex-row sm:items-center sm:justify-between',
                        alert.acknowledged
                          ? 'border-white/[0.06] bg-midnight/40 opacity-65'
                          : 'border-white/10 bg-abyss/70',
                      )}
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`rounded-full border px-2.5 py-0.5 font-mono text-[9px] uppercase ${sevStyle}`}>
                            {alert.severity}
                            {alertsMeta.isDemo ? ' · Simulated' : ''}
                          </span>
                          <span className="font-mono text-[10px] text-cyanElectric">{alert.metric}</span>
                          <span className="font-mono text-[10px] text-dim">{alert.timestamp}</span>
                        </div>
                        <h3 className="font-display text-base font-medium text-ice">{alert.title}</h3>
                        <p className="text-xs leading-relaxed text-mist max-w-2xl">{alert.summary}</p>
                      </div>

                      <button
                        onClick={() => toggleAck(alert.id)}
                        title="Local browser preview toggle (does not update backend storage)"
                        className={cn(
                          'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border px-4 py-2 font-mono text-[10px] tracking-[0.14em] uppercase transition',
                          alert.acknowledged
                            ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200'
                            : 'border-white/20 text-ice hover:border-cyanElectric/50 hover:text-cyanElectric',
                        )}
                      >
                        <Check className="h-3.5 w-3.5" />
                        {alert.acknowledged ? 'Ack (Local)' : 'Ack (Local)'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Report Briefing Card — NEVER shows fake demo report on live HTTP 500 */}
          {reportsMeta.error ? (
            <ErrorState
              title="Report Briefing Unavailable"
              message={reportsMeta.error}
              onRetry={() => void loadReports()}
            />
          ) : reportData ? (
            <section className="glass-panel rounded-3xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 font-display text-xl font-medium text-ice">
                  <FileText className="h-4.5 w-4.5 text-emeraldGlow" /> Report Briefing Summary
                </h2>
                <span className="rounded-full border border-white/15 bg-abyss/80 px-3 py-1 font-mono text-[10px] text-cyanElectric uppercase">
                  Delivery: {reportData.deliveryStatus}
                </span>
              </div>

              {reportData.summary && (
                <p className="text-sm leading-relaxed text-mist">{reportData.summary}</p>
              )}

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-white/[0.08] bg-abyss/60 p-4">
                  <div className="font-mono text-[9px] tracking-[0.16em] text-dim uppercase">
                    Open Alerts
                  </div>
                  <div className="mt-1 font-display text-3xl font-semibold text-ice tabular-nums">
                    {reportData.openAlertCount !== undefined ? reportData.openAlertCount : '—'}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/[0.08] bg-abyss/60 p-4">
                  <div className="font-mono text-[9px] tracking-[0.16em] text-dim uppercase">
                    Severity Counts
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5 font-mono text-[10px] text-mist">
                    {Object.keys(reportData.severityCounts).length > 0 ? (
                      Object.entries(reportData.severityCounts).map(([k, v]) => (
                        <span key={k} className="rounded bg-white/[0.06] px-2 py-0.5">
                          {k}: {v}
                        </span>
                      ))
                    ) : (
                      <span>—</span>
                    )}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/[0.08] bg-abyss/60 p-4">
                  <div className="font-mono text-[9px] tracking-[0.16em] text-dim uppercase">
                    Wells of Concern
                  </div>
                  <div className="mt-1.5 text-xs text-ice">
                    {reportData.wellsOfConcern.length > 0
                      ? reportData.wellsOfConcern.join(', ')
                      : 'None reported'}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/[0.08] bg-abyss/60 p-4">
                  <div className="font-mono text-[9px] tracking-[0.16em] text-dim uppercase">
                    Rainfall
                  </div>
                  <div className="mt-1.5 text-xs text-mist">
                    {reportData.rainfallSummary || 'No rainfall summary returned'}
                  </div>
                </div>
              </div>
            </section>
          ) : null}

          {!reportsMeta.error && reportsList.length > 0 && (
            <section>
              <h2 className="mb-4 flex items-center gap-2 font-display text-xl font-medium text-ice">
                <FileText className="h-4.5 w-4.5 text-emeraldGlow" /> Monitoring Reports
              </h2>
              <div className="grid gap-5 lg:grid-cols-2">
                {reportsList.map((report) => (
                  <article key={report.id} className="glass-panel flex flex-col justify-between rounded-3xl p-6">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] tracking-[0.16em] text-cyanElectric uppercase">
                          {report.category}
                        </span>
                        <span
                          className={cn(
                            'rounded-full border px-2.5 py-0.5 font-mono text-[9px] uppercase',
                            report.status === 'Ready'
                              ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200'
                              : 'border-amber-400/30 bg-amber-500/10 text-amber-200',
                          )}
                        >
                          {report.status}
                        </span>
                      </div>
                      <h3 className="mt-3 font-display text-xl font-medium text-ice">{report.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-mist">{report.summary}</p>
                      <ul className="mt-4 space-y-1.5 border-t border-white/[0.08] pt-4 text-xs text-mist">
                        {report.highlights.map((h) => (
                          <li key={h} className="flex items-start gap-2">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyanElectric" />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t border-white/[0.08] pt-4">
                      <div className="font-mono text-[10px] text-dim">
                        {report.period}{report.pages !== undefined ? ` · ${report.pages} pages` : ''}
                      </div>
                      <button
                        onClick={() => exportReportJson(report)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 font-mono text-[10px] tracking-[0.14em] text-ice uppercase transition hover:border-cyanElectric/50 hover:text-cyanElectric"
                      >
                        <Download className="h-3.5 w-3.5" /> Export JSON
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
