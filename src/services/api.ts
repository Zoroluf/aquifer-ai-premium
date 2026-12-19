import {
  DEMO_ALERTS,
  DEMO_DASHBOARD,
  DEMO_REPORTS,
  DEMO_WASTE_SITES,
  DEMO_WELLS,
  DEMO_ZONES,
  generateDemoForecast,
  generateDemoSimulation,
  generateLocalAssistantReply,
} from '../data/mockData';
import type {
  AlertItem,
  AlertsResponsePayload,
  AquiferZone,
  DashboardPayload,
  ForecastPayload,
  ForecastPoint,
  GeoJsonFeature,
  GeoJsonFeatureCollection,
  MapDataPayload,
  RainfallPoint,
  ReportPayload,
  ReportSummary,
  RiskLevel,
  SimulationParams,
  SimulationPayload,
  WasteSite,
  WellSite,
} from '../types/aquifer';
import { getChatSessionId, getVoiceSessionId } from '../utils/session';

/**
 * AQUIFER AI Backend Integration Service Layer
 *
 * Connects directly to the n8n production webhooks for hackathon demo use,
 * authenticating with the X-AQUIFER-API-KEY header read from VITE_N8N_API_KEY.
 *
 * NOTE: Any VITE_* variable is embedded into the public browser bundle by Vite.
 * Rotate the n8n API key after the hackathon demo or move it behind a backend proxy.
 *
 *   GET  /dashboard     (?well_id=...)
 *   GET  /forecast      (?well_id=...&horizon_days=15)
 *   POST /simulate      ({ well_id, horizon_days, rainfall_change_pct, extraction_change_pct, demand_change_pct, salinity_change_pct })
 *   GET  /contamination (?site_id=...)
 *   GET  /map           (GeoJSON FeatureCollection)
 *   POST /chat          ({ message, session_id, language: "auto", channel: "website" })
 *   POST /voice         ({ message, session_id, language: "auto" })  — never requests audio generation
 *   GET  /report
 *   GET  /alerts
 */

export const API_ENDPOINTS = {
  dashboard: '/dashboard',
  forecast: '/forecast',
  simulate: '/simulate',
  contamination: '/contamination',
  map: '/map',
  chat: '/chat',
  report: '/report',
  alerts: '/alerts',
  voice: '/voice',
} as const;

const DEFAULT_N8N_BASE_URL = 'https://mohammadrehanh.app.n8n.cloud/webhook/aquifer/api';

const USE_LIVE_API = import.meta.env.VITE_USE_LIVE_API === 'true';
const API_BASE = (import.meta.env.VITE_API_BASE_URL || DEFAULT_N8N_BASE_URL).replace(/\/$/, '');
const N8N_API_KEY = (import.meta.env.VITE_N8N_API_KEY || '').trim();

const DEFAULT_TIMEOUT_MS = 12_000;
const AI_TIMEOUT_MS = 30_000;

export interface ApiResult<T> {
  data: T;
  isDemo: boolean;
  error?: string;
}

// ---------------------------------------------------------------------------
// Safe runtime validators & normalizers
// ---------------------------------------------------------------------------

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toString(value: unknown, fallback = ''): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return fallback;
}

function toNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function toOptionalNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

function toRiskLevel(value: unknown): RiskLevel {
  const s = toString(value).toLowerCase();
  if (s === 'critical' || s === 'high' || s === 'moderate' || s === 'low') return s;
  if (s === 'medium') return 'moderate';
  return 'moderate';
}

function toWellStatus(value: unknown, risk: RiskLevel): WellSite['status'] {
  const s = toString(value).toLowerCase();
  if (s === 'critical' || s === 'watch' || s === 'nominal') return s;
  if (risk === 'critical') return 'critical';
  if (risk === 'high') return 'watch';
  return 'nominal';
}

function toAlertSeverity(value: unknown): AlertItem['severity'] {
  const s = toString(value).toLowerCase();
  if (s === 'critical' || s === 'high') return 'critical';
  if (s === 'warning' || s === 'moderate' || s === 'medium') return 'warning';
  return 'info';
}

function toSalinityTrend(value: unknown): WellSite['salinityTrend'] {
  const s = toString(value).toLowerCase();
  if (s === 'rising' || s === 'declining' || s === 'stable') return s;
  return 'stable';
}

function toSeverityCounts(raw: unknown): Record<string, number> {
  if (!isRecord(raw)) return {};
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw)) {
    out[k] = toNumber(v, 0);
  }
  return out;
}

function normalizeWell(raw: unknown, idx: number): WellSite | null {
  if (!isRecord(raw)) return null;
  const lat = toNumber(raw.lat ?? raw.latitude, NaN);
  const lng = toNumber(raw.lng ?? raw.lon ?? raw.longitude, NaN);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const riskLevel = toRiskLevel(
    raw.riskLevel ?? raw.risk_level ?? raw.severity ?? raw.risk ?? raw.status,
  );
  const seriesRaw = Array.isArray(raw.series) ? raw.series : [];
  const series = seriesRaw
    .filter(isRecord)
    .map((pt, i) => ({
      date: toString(pt.date ?? pt.target_date ?? pt.month, `T${i + 1}`),
      levelMBgl: toNumber(pt.level_m_bgl ?? pt.levelMBgl ?? pt.depth ?? pt.value, 0),
      salinityPpm: toOptionalNumber(pt.salinity_ppm ?? pt.salinityPpm ?? pt.tds),
    }));

  return {
    id: toString(raw.well_id ?? raw.id ?? raw.wellId, `WELL-${idx + 1}`),
    name: toString(raw.name ?? raw.well_name, `Monitoring Well ${idx + 1}`),
    zone: toString(raw.zone ?? raw.basin, 'Al Dhafra'),
    lat,
    lng,
    depthMBgl: toNumber(raw.level_m_bgl ?? raw.depthMBgl ?? raw.depth_m_bgl ?? raw.depth, 0),
    annualChangeM: toNumber(raw.annualChangeM ?? raw.annual_change_m ?? raw.trend_m_yr, 0),
    salinityPpm: toNumber(raw.salinityPpm ?? raw.salinity_ppm ?? raw.tds_ppm ?? raw.tds, 0),
    salinityTrend: toSalinityTrend(raw.salinityTrend ?? raw.salinity_trend),
    ph: toNumber(raw.ph, 7.4),
    tempC: toNumber(raw.tempC ?? raw.temp_c ?? raw.temperature, 30),
    status: toWellStatus(raw.status ?? raw.severity, riskLevel),
    riskLevel,
    lastUpdated: toString(raw.lastUpdated ?? raw.last_updated ?? raw.updated_at, 'SIMULATED / Live proxy'),
    formation: toString(raw.formation ?? raw.aquifer, 'Regional Aquifer'),
    yieldLps: toNumber(raw.yieldLps ?? raw.yield_lps, 0),
    dataStatus: toString(raw.data_status ?? raw.dataStatus, 'SIMULATED'),
    series: series.length ? series : undefined,
    extraction:
      typeof raw.extraction === 'number' || typeof raw.extraction === 'string'
        ? raw.extraction
        : undefined,
  };
}

function normalizeWasteSite(raw: unknown, idx: number): WasteSite | null {
  if (!isRecord(raw)) return null;
  const locStr =
    typeof raw.location === 'string'
      ? raw.location
      : isRecord(raw.location)
      ? toString(raw.location.name ?? raw.location.label)
      : undefined;
  const lat = toNumber(
    raw.lat ?? raw.latitude ?? (isRecord(raw.location) ? raw.location.lat : undefined),
    0,
  );
  const lng = toNumber(
    raw.lng ?? raw.lon ?? raw.longitude ?? (isRecord(raw.location) ? raw.location.lng ?? raw.location.lon : undefined),
    0,
  );
  const indicatorsRaw = Array.isArray(raw.indicators) ? raw.indicators : [];
  const indicators = indicatorsRaw
    .filter(isRecord)
    .map((ind) => ({
      label: toString(ind.label ?? ind.name, 'Indicator'),
      score: Math.max(0, Math.min(100, toNumber(ind.score, 0))),
      weight: toString(ind.weight, '—'),
      note: toString(ind.note ?? ind.description, ''),
    }));

  const contaminantsRaw = Array.isArray(raw.contaminants)
    ? raw.contaminants
    : typeof raw.contaminants === 'string' && raw.contaminants.trim()
    ? raw.contaminants.split(',').map((c) => c.trim())
    : [];
  const contaminants = contaminantsRaw.map((c) => toString(c)).filter(Boolean);

  const nearbyRaw = Array.isArray(raw.nearby_wells ?? raw.nearbyWells)
    ? ((raw.nearby_wells ?? raw.nearbyWells) as unknown[])
    : [];
  const nearbyWells = nearbyRaw
    .map((item) => {
      if (typeof item === 'string') return item;
      if (isRecord(item)) return toString(item.well_id ?? item.id ?? item.name);
      return '';
    })
    .filter(Boolean);

  const category = toString(raw.category ?? raw.risk_category ?? raw.riskLevel ?? raw.risk_level, '');
  const riskLevel = toRiskLevel(category || raw.risk);

  return {
    id: toString(raw.site_id ?? raw.id ?? raw.siteId, `SITE-${idx + 1}`),
    name: toString(raw.name ?? raw.site_name, `Screening Site ${idx + 1}`),
    type: toString(raw.type ?? category, 'Screening Site'),
    zone: toString(raw.zone ?? raw.region ?? locStr, 'Al Dhafra'),
    location: locStr || toString(raw.zone, 'Al Dhafra'),
    lat,
    lng,
    screeningScore: Math.max(
      0,
      Math.min(100, toNumber(raw.score ?? raw.screeningScore ?? raw.screening_score, 0)),
    ),
    category: category || riskLevel,
    riskLevel,
    nearestWellId: toString(
      raw.nearestWellId ?? raw.nearest_well_id ?? nearbyWells[0],
      '—',
    ),
    distanceKm: toNumber(raw.nearest_well_km ?? raw.distanceKm ?? raw.distance_km, 0),
    contaminants: contaminants.length ? contaminants : undefined,
    nearbyWells: nearbyWells.length ? nearbyWells : undefined,
    indicators,
    recommendation: toString(raw.recommendation ?? raw.action, ''),
  };
}

function normalizeZone(raw: unknown, idx: number): AquiferZone | null {
  if (!isRecord(raw)) return null;
  const polyRaw = Array.isArray(raw.polygon) ? raw.polygon : [];
  const polygon: [number, number][] = [];
  for (const pt of polyRaw) {
    if (Array.isArray(pt) && pt.length >= 2) {
      const a = toNumber(pt[0], NaN);
      const b = toNumber(pt[1], NaN);
      if (Number.isFinite(a) && Number.isFinite(b)) polygon.push([a, b]);
    }
  }
  if (polygon.length < 3) return null;
  const statusStr = toString(raw.status).toLowerCase();
  const status: AquiferZone['status'] =
    statusStr === 'protected' || statusStr === 'stressed' || statusStr === 'monitoring'
      ? statusStr
      : 'monitoring';
  return {
    id: toString(raw.id, `zone-${idx + 1}`),
    name: toString(raw.name, `Aquifer Zone ${idx + 1}`),
    polygon,
    status,
    avgDepthMBgl: toNumber(raw.avgDepthMBgl ?? raw.avg_depth_m_bgl, 0),
    avgSalinityPpm: toNumber(raw.avgSalinityPpm ?? raw.avg_salinity_ppm, 0),
    areaKm2: toNumber(raw.areaKm2 ?? raw.area_km2, 0),
    description: toString(raw.description, ''),
  };
}

function normalizeRainfallPoint(raw: unknown, idx: number): RainfallPoint | null {
  if (!isRecord(raw)) return null;
  return {
    month: toString(raw.month ?? raw.date ?? raw.label, `M${idx + 1}`),
    rainfallMm: toNumber(raw.rainfallMm ?? raw.rainfall_mm ?? raw.rainfall, 0),
    rechargeIndex: toNumber(raw.rechargeIndex ?? raw.recharge_index, 0),
    avgDepthMBgl: toNumber(raw.avgDepthMBgl ?? raw.avg_depth_m_bgl ?? raw.depth, 0),
    avgSalinityPpm: toNumber(raw.avgSalinityPpm ?? raw.avg_salinity_ppm ?? raw.salinity, 0),
  };
}

function normalizeAlert(raw: unknown, idx: number): AlertItem | null {
  if (!isRecord(raw)) return null;
  return {
    id: toString(raw.id ?? raw.alert_id, `ALT-${idx + 1}`),
    title: toString(raw.title ?? raw.message, 'Environmental Alert'),
    zone: toString(raw.zone ?? raw.region, 'Al Dhafra'),
    wellId: raw.wellId || raw.well_id ? toString(raw.wellId ?? raw.well_id) : undefined,
    severity: toAlertSeverity(raw.severity ?? raw.level),
    timestamp: toString(raw.timestamp ?? raw.created_at, 'Recent'),
    summary: toString(raw.summary ?? raw.description ?? raw.details, ''),
    metric: toString(raw.metric ?? raw.value, '—'),
    acknowledged: Boolean(raw.acknowledged),
  };
}

function normalizeReportSummary(raw: unknown, idx: number): ReportSummary | null {
  if (!isRecord(raw)) return null;
  const highlightsRaw = Array.isArray(raw.highlights) ? raw.highlights : [];
  const statusStr = toString(raw.status).toLowerCase();
  return {
    id: toString(raw.id ?? raw.report_id, `RPT-${idx + 1}`),
    title: toString(raw.title ?? raw.name, `Monitoring Report ${idx + 1}`),
    period: toString(raw.period ?? raw.date_range, 'Current Period'),
    category: toString(raw.category ?? raw.type, 'Monthly Assessment'),
    status: statusStr === 'draft' ? 'Draft' : 'Ready',
    pages: Math.max(1, toNumber(raw.pages, 1)),
    generatedAt: toString(raw.generatedAt ?? raw.generated_at ?? raw.created_at, 'Recent'),
    summary: toString(raw.summary ?? raw.description, ''),
    highlights: highlightsRaw.map((h) => toString(h)).filter(Boolean),
  };
}

function normalizeDashboard(raw: unknown): DashboardPayload {
  if (!isRecord(raw)) {
    throw new Error('Invalid dashboard response format.');
  }

  const wells = Array.isArray(raw.wells)
    ? raw.wells.map(normalizeWell).filter((w): w is WellSite => w !== null)
    : [];
  const wasteSites = Array.isArray(raw.wasteSites ?? raw.waste_sites)
    ? ((raw.wasteSites ?? raw.waste_sites) as unknown[])
        .map(normalizeWasteSite)
        .filter((s): s is WasteSite => s !== null)
    : [];
  const zones = Array.isArray(raw.zones)
    ? raw.zones.map(normalizeZone).filter((z): z is AquiferZone => z !== null)
    : [];
  const rainfallSource = Array.isArray(raw.rainfall)
    ? raw.rainfall
    : Array.isArray(raw.rainfallTrend ?? raw.rainfall_trend)
    ? ((raw.rainfallTrend ?? raw.rainfall_trend) as unknown[])
    : [];
  const rainfallTrend = rainfallSource
    .map(normalizeRainfallPoint)
    .filter((r): r is RainfallPoint => r !== null);
  const alerts = Array.isArray(raw.alerts)
    ? raw.alerts.map(normalizeAlert).filter((a): a is AlertItem => a !== null)
    : [];
  const reports = Array.isArray(raw.reports)
    ? raw.reports.map(normalizeReportSummary).filter((r): r is ReportSummary => r !== null)
    : [];

  const sev = toSeverityCounts(raw.severity_counts ?? raw.severityCounts);
  const m = isRecord(raw.metrics) ? raw.metrics : isRecord(raw.kpis) ? raw.kpis : {};

  const metrics = {
    totalWells: toNumber(raw.well_count ?? m.totalWells ?? m.total_wells, wells.length),
    criticalWells: toNumber(
      sev.critical ?? sev.Critical ?? m.criticalWells ?? m.critical_wells,
      wells.filter((w) => w.status === 'critical').length,
    ),
    watchWells: toNumber(
      sev.watch ?? sev.high ?? sev.moderate ?? m.watchWells ?? m.watch_wells,
      wells.filter((w) => w.status === 'watch').length,
    ),
    screeningSites: toNumber(m.screeningSites ?? m.screening_sites, wasteSites.length),
    avgDepthMBgl: toNumber(
      m.avgDepthMBgl ?? m.avg_depth_m_bgl,
      wells.length
        ? Number((wells.reduce((s, w) => s + w.depthMBgl, 0) / wells.length).toFixed(1))
        : 0,
    ),
    avgSalinityPpm: Math.round(
      toNumber(
        m.avgSalinityPpm ?? m.avg_salinity_ppm,
        wells.length
          ? wells.reduce((s, w) => s + w.salinityPpm, 0) / wells.length
          : 0,
      ),
    ),
    annualRainfallMm: toNumber(
      m.annualRainfallMm ?? m.annual_rainfall_mm,
      Number(rainfallTrend.reduce((s, r) => s + r.rainfallMm, 0).toFixed(1)),
    ),
    activeAlerts: toNumber(
      raw.open_alert_count ?? m.activeAlerts ?? m.active_alerts,
      alerts.filter((a) => !a.acknowledged).length,
    ),
  };

  if (wells.length === 0 && raw.well_count === undefined && !isRecord(raw.severity_counts)) {
    throw new Error('Dashboard payload did not contain wells or well_count.');
  }

  return {
    isDemo: false,
    lastSynced: toString(raw.generated_at ?? raw.lastSynced ?? raw.last_synced, new Date().toISOString()),
    region: toString(raw.region, 'Al Dhafra, Abu Dhabi, UAE'),
    severityCounts: Object.keys(sev).length ? sev : undefined,
    metrics,
    wells,
    wasteSites,
    zones,
    rainfallTrend,
    alerts,
    reports,
  };
}

function isGeoJsonFeatureCollection(value: unknown): value is GeoJsonFeatureCollection {
  return isRecord(value) && value.type === 'FeatureCollection' && Array.isArray(value.features);
}

function extractGeoJsonFeatures(raw: GeoJsonFeatureCollection): MapDataPayload {
  const wells: WellSite[] = [];
  const wasteSites: WasteSite[] = [];
  const zones: AquiferZone[] = [];

  raw.features.forEach((feat: GeoJsonFeature, idx: number) => {
    if (!isRecord(feat) || !isRecord(feat.geometry)) return;
    const props = isRecord(feat.properties) ? feat.properties : {};
    const geomType = toString(feat.geometry.type);
    const kind = toString(
      props.featureType ?? props.feature_type ?? props.kind ?? props.layer ?? props.type,
    ).toLowerCase();

    if (
      geomType === 'Point' &&
      Array.isArray(feat.geometry.coordinates) &&
      feat.geometry.coordinates.length >= 2
    ) {
      const lng = toNumber(feat.geometry.coordinates[0], NaN);
      const lat = toNumber(feat.geometry.coordinates[1], NaN);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

      if (
        kind.includes('waste') ||
        kind.includes('landfill') ||
        kind.includes('brine') ||
        kind.includes('screening') ||
        kind.includes('contamination')
      ) {
        const ws = normalizeWasteSite({ ...props, id: props.id ?? feat.id, lat, lng }, idx);
        if (ws) wasteSites.push(ws);
      } else {
        const w = normalizeWell({ ...props, id: props.id ?? feat.id, lat, lng }, idx);
        if (w) wells.push(w);
      }
    } else if (geomType === 'Polygon' && Array.isArray(feat.geometry.coordinates)) {
      const outerRing = feat.geometry.coordinates[0];
      if (Array.isArray(outerRing)) {
        const polygon: [number, number][] = [];
        for (const coord of outerRing) {
          if (Array.isArray(coord) && coord.length >= 2) {
            const lng = toNumber(coord[0], NaN);
            const lat = toNumber(coord[1], NaN);
            if (Number.isFinite(lat) && Number.isFinite(lng)) polygon.push([lat, lng]);
          }
        }
        const z = normalizeZone({ ...props, id: props.id ?? feat.id, polygon }, idx);
        if (z) zones.push(z);
      }
    } else if (geomType === 'MultiPolygon' && Array.isArray(feat.geometry.coordinates)) {
      const firstPoly = feat.geometry.coordinates[0];
      if (Array.isArray(firstPoly) && Array.isArray(firstPoly[0])) {
        const polygon: [number, number][] = [];
        for (const coord of firstPoly[0]) {
          if (Array.isArray(coord) && coord.length >= 2) {
            const lng = toNumber(coord[0], NaN);
            const lat = toNumber(coord[1], NaN);
            if (Number.isFinite(lat) && Number.isFinite(lng)) polygon.push([lat, lng]);
          }
        }
        const z = normalizeZone({ ...props, id: props.id ?? feat.id, polygon }, idx);
        if (z) zones.push(z);
      }
    }
  });

  return { wells, wasteSites, zones, geoJson: raw };
}

function normalizeMapData(raw: unknown): MapDataPayload {
  if (isGeoJsonFeatureCollection(raw)) {
    return extractGeoJsonFeatures(raw);
  }
  if (!isRecord(raw)) {
    throw new Error('Invalid map response format.');
  }
  if (isGeoJsonFeatureCollection(raw.geojson ?? raw.geoJson ?? raw.featureCollection)) {
    const fc = (raw.geojson ?? raw.geoJson ?? raw.featureCollection) as GeoJsonFeatureCollection;
    return extractGeoJsonFeatures(fc);
  }
  const wells = Array.isArray(raw.wells)
    ? raw.wells.map(normalizeWell).filter((w): w is WellSite => w !== null)
    : [];
  const wasteSites = Array.isArray(raw.wasteSites ?? raw.waste_sites)
    ? ((raw.wasteSites ?? raw.waste_sites) as unknown[])
        .map(normalizeWasteSite)
        .filter((s): s is WasteSite => s !== null)
    : [];
  const zones = Array.isArray(raw.zones)
    ? raw.zones.map(normalizeZone).filter((z): z is AquiferZone => z !== null)
    : [];
  return { wells, wasteSites, zones };
}

function buildDemoForecastPayload(well: WellSite, horizonDays: number): ForecastPayload {
  const approxMonths: 6 | 12 | 24 = horizonDays <= 180 ? 6 : horizonDays <= 365 ? 12 : 24;
  const full = generateDemoForecast(well, approxMonths);
  const slopePerDay = Number((well.annualChangeM / 365).toFixed(4));
  const projected = Number((well.depthMBgl + slopePerDay * horizonDays).toFixed(2));
  const spread = Number((0.25 + horizonDays * 0.008).toFixed(2));
  const target = new Date();
  target.setDate(target.getDate() + horizonDays);
  return {
    wellId: well.id,
    horizonDays,
    projectedLevelMBgl: projected,
    lowerMBgl: Number((projected - spread).toFixed(2)),
    upperMBgl: Number((projected + spread).toFixed(2)),
    targetDate: target.toISOString().slice(0, 10),
    slopeMPerDay: slopePerDay,
    dataStatus: 'SIMULATED',
    series: full,
  };
}

function normalizeForecast(raw: unknown, well: WellSite, horizonDays: number): ForecastPayload {
  if (!isRecord(raw) && !Array.isArray(raw)) {
    throw new Error('Invalid forecast response format.');
  }

  const obj = isRecord(raw) ? raw : {};
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(obj.series ?? obj.forecast ?? obj.points)
    ? ((obj.series ?? obj.forecast ?? obj.points) as unknown[])
    : [];

  const series: ForecastPoint[] = list
    .filter(isRecord)
    .map((p, idx) => ({
      month: toString(p.month ?? p.target_date ?? p.date ?? p.label, `T+${idx}`),
      targetDate: p.target_date ? toString(p.target_date) : undefined,
      historical: toOptionalNumber(p.historical ?? p.actual),
      projected: toOptionalNumber(p.projected_level_m_bgl ?? p.projected ?? p.forecast ?? p.predicted),
      upper: toOptionalNumber(p.upper_m_bgl ?? p.upper ?? p.upper_bound),
      lower: toOptionalNumber(p.lower_m_bgl ?? p.lower ?? p.lower_bound),
      baseline: toOptionalNumber(p.baseline),
    }));

  const projectedLevelMBgl = toOptionalNumber(
    obj.projected_level_m_bgl ?? series[series.length - 1]?.projected,
  );
  const lowerMBgl = toOptionalNumber(obj.lower_m_bgl ?? series[series.length - 1]?.lower);
  const upperMBgl = toOptionalNumber(obj.upper_m_bgl ?? series[series.length - 1]?.upper);
  const targetDate = toString(obj.target_date ?? series[series.length - 1]?.targetDate, '');
  const slopeMPerDay = toOptionalNumber(obj.slope_m_per_day);
  const dataStatus = toString(obj.data_status ?? obj.dataStatus, 'SIMULATED');

  // If backend returns a single forecast snapshot object without a series array,
  // plot the current level to the projected target point transparently.
  const finalSeries: ForecastPoint[] =
    series.length > 0
      ? series
      : projectedLevelMBgl !== undefined
      ? [
          {
            month: 'Today',
            historical: well.depthMBgl,
            projected: well.depthMBgl,
            lower: well.depthMBgl,
            upper: well.depthMBgl,
          },
          {
            month: targetDate || `+${horizonDays}d`,
            targetDate: targetDate || undefined,
            projected: projectedLevelMBgl,
            lower: lowerMBgl,
            upper: upperMBgl,
          },
        ]
      : [];

  if (finalSeries.length === 0 && projectedLevelMBgl === undefined) {
    throw new Error('Forecast response contained no projected_level_m_bgl or series data.');
  }

  return {
    wellId: toString(obj.well_id ?? well.id),
    horizonDays: toNumber(obj.horizon_days, horizonDays),
    projectedLevelMBgl,
    lowerMBgl,
    upperMBgl,
    targetDate: targetDate || undefined,
    slopeMPerDay,
    dataStatus,
    series: finalSeries,
  };
}

function buildDemoSimulationPayload(params: SimulationParams): SimulationPayload {
  const series = generateDemoSimulation(params);
  const first = series[0];
  const last = series[series.length - 1];
  const baselineLevelMBgl = last?.baselineDepth ?? 0;
  const scenarioLevelMBgl = last?.simulatedDepth ?? 0;
  const differenceM = Number((scenarioLevelMBgl - baselineLevelMBgl).toFixed(2));
  const days = Math.max(1, params.horizon_days);
  return {
    baselineLevelMBgl,
    scenarioLevelMBgl,
    differenceM,
    baselineSlopeMPerDay: Number((((last?.baselineDepth ?? 0) - (first?.baselineDepth ?? 0)) / days).toFixed(4)),
    scenarioSlopeMPerDay: Number((((last?.simulatedDepth ?? 0) - (first?.simulatedDepth ?? 0)) / days).toFixed(4)),
    baselineSalinityPpm: last?.baselineSalinity,
    scenarioSalinityPpm: last?.simulatedSalinity,
    dataStatus: 'SIMULATED HEURISTIC',
    series,
  };
}

function normalizeSimulation(raw: unknown, params: SimulationParams): SimulationPayload {
  if (!isRecord(raw) && !Array.isArray(raw)) {
    throw new Error('Invalid simulation response format.');
  }
  const obj = isRecord(raw) ? raw : {};
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(obj.series ?? obj.results ?? obj.points)
    ? ((obj.series ?? obj.results ?? obj.points) as unknown[])
    : [];

  const series = list
    .filter(isRecord)
    .map((p, idx) => ({
      month: toString(p.month ?? p.date ?? p.label, `P${idx + 1}`),
      baselineDepth: toNumber(p.baseline_level_m_bgl ?? p.baselineDepth ?? p.baseline_depth, 0),
      simulatedDepth: toNumber(p.scenario_level_m_bgl ?? p.simulatedDepth ?? p.simulated_depth, 0),
      baselineSalinity: toNumber(p.baseline_salinity_ppm ?? p.baselineSalinity ?? p.baseline_salinity, 0),
      simulatedSalinity: toNumber(p.scenario_salinity_ppm ?? p.simulatedSalinity ?? p.simulated_salinity, 0),
    }));

  const baselineLevelMBgl = toOptionalNumber(
    obj.baseline_level_m_bgl ?? series[series.length - 1]?.baselineDepth,
  );
  const scenarioLevelMBgl = toOptionalNumber(
    obj.scenario_level_m_bgl ?? series[series.length - 1]?.simulatedDepth,
  );
  if (baselineLevelMBgl === undefined || scenarioLevelMBgl === undefined) {
    throw new Error('Simulation response missing baseline_level_m_bgl or scenario_level_m_bgl.');
  }

  const differenceM = toNumber(
    obj.difference_m,
    Number((scenarioLevelMBgl - baselineLevelMBgl).toFixed(2)),
  );
  const baselineSalinityPpm = toOptionalNumber(
    obj.baseline_salinity_ppm ?? obj.baseline_salinity ?? series[series.length - 1]?.baselineSalinity,
  );
  const scenarioSalinityPpm = toOptionalNumber(
    obj.scenario_salinity_ppm ?? obj.scenario_salinity ?? series[series.length - 1]?.simulatedSalinity,
  );

  const finalSeries =
    series.length > 0
      ? series
      : [
          {
            month: 'Baseline',
            baselineDepth: baselineLevelMBgl,
            simulatedDepth: baselineLevelMBgl,
            baselineSalinity: baselineSalinityPpm ?? 0,
            simulatedSalinity: baselineSalinityPpm ?? 0,
          },
          {
            month: `+${params.horizon_days}d`,
            baselineDepth: baselineLevelMBgl,
            simulatedDepth: scenarioLevelMBgl,
            baselineSalinity: baselineSalinityPpm ?? 0,
            simulatedSalinity: scenarioSalinityPpm ?? baselineSalinityPpm ?? 0,
          },
        ];

  return {
    baselineLevelMBgl,
    scenarioLevelMBgl,
    differenceM,
    baselineSlopeMPerDay: toOptionalNumber(obj.baseline_slope_m_per_day ?? obj.baseline_slope),
    scenarioSlopeMPerDay: toOptionalNumber(obj.scenario_slope_m_per_day ?? obj.scenario_slope),
    baselineSalinityPpm,
    scenarioSalinityPpm,
    dataStatus: toString(obj.data_status ?? obj.dataStatus, 'SIMULATED'),
    series: finalSeries,
  };
}

function normalizeContamination(raw: unknown): WasteSite[] {
  const list = Array.isArray(raw)
    ? raw
    : isRecord(raw) && Array.isArray(raw.sites ?? raw.wasteSites ?? raw.waste_sites ?? raw.results)
    ? ((raw.sites ?? raw.wasteSites ?? raw.waste_sites ?? raw.results) as unknown[])
    : isRecord(raw) && (raw.site_id || raw.name)
    ? [raw]
    : null;
  if (!list) {
    throw new Error('Invalid contamination response format.');
  }
  return list.map(normalizeWasteSite).filter((s): s is WasteSite => s !== null);
}

function normalizeAlertsResponse(raw: unknown): AlertsResponsePayload {
  if (Array.isArray(raw)) {
    const alerts = raw.map(normalizeAlert).filter((a): a is AlertItem => a !== null);
    return { count: alerts.length, alerts };
  }
  if (!isRecord(raw)) {
    throw new Error('Invalid alerts response format.');
  }
  const list = Array.isArray(raw.alerts ?? raw.items)
    ? ((raw.alerts ?? raw.items) as unknown[])
    : [];
  const alerts = list.map(normalizeAlert).filter((a): a is AlertItem => a !== null);
  return {
    count: toNumber(raw.count, alerts.length),
    alerts,
  };
}

function buildDemoReportPayload(): ReportPayload {
  const openCount = DEMO_ALERTS.filter((a) => !a.acknowledged).length;
  return {
    summary:
      'Demonstration environmental intelligence briefing for Al Dhafra covering 10 synthetic monitoring wells, 6 screening sites, and 4 sample alerts. Not verified real-world measurements.',
    severityCounts: {
      critical: DEMO_WELLS.filter((w) => w.status === 'critical').length,
      watch: DEMO_WELLS.filter((w) => w.status === 'watch').length,
      nominal: DEMO_WELLS.filter((w) => w.status === 'nominal').length,
    },
    openAlertCount: openCount,
    wellsOfConcern: DEMO_WELLS.filter((w) => w.status === 'critical').map((w) => `${w.id} (${w.name})`),
    rainfallSummary: `${DEMO_DASHBOARD.metrics.annualRainfallMm} mm synthetic annual rainfall index`,
    deliveryStatus: 'SIMULATED / Demo Preview',
    reports: DEMO_REPORTS,
  };
}

function normalizeReportPayload(raw: unknown): ReportPayload {
  if (!isRecord(raw)) {
    throw new Error('Invalid report response format.');
  }
  const sev = toSeverityCounts(raw.severity_counts ?? raw.severityCounts);
  const concernRaw = Array.isArray(raw.wells_of_concern ?? raw.wellsOfConcern)
    ? ((raw.wells_of_concern ?? raw.wellsOfConcern) as unknown[])
    : [];
  const wellsOfConcern = concernRaw
    .map((item) => {
      if (typeof item === 'string') return item;
      if (isRecord(item)) return toString(item.well_id ?? item.id ?? item.name);
      return '';
    })
    .filter(Boolean);

  const rainfallSummary =
    typeof raw.rainfall === 'string'
      ? raw.rainfall
      : isRecord(raw.rainfall)
      ? toString(raw.rainfall.summary ?? `${toNumber(raw.rainfall.total_mm, 0)} mm`)
      : '';

  const deliveryStatus =
    typeof raw.delivery_status === 'string'
      ? raw.delivery_status
      : typeof raw.delivery === 'string'
      ? raw.delivery
      : isRecord(raw.delivery)
      ? toString(raw.delivery.status, 'Not reported')
      : toString(raw.deliveryStatus, 'Not reported');

  const reportsRaw = Array.isArray(raw.reports ?? raw.items)
    ? ((raw.reports ?? raw.items) as unknown[])
    : [];
  const reports = reportsRaw
    .map(normalizeReportSummary)
    .filter((r): r is ReportSummary => r !== null);

  return {
    summary: toString(raw.summary, ''),
    severityCounts: sev,
    openAlertCount: toNumber(raw.open_alert_count ?? raw.openAlertCount, 0),
    wellsOfConcern,
    rainfallSummary,
    deliveryStatus,
    reports,
  };
}

function normalizeAssistantReply(raw: unknown): {
  reply: string;
  disclaimer?: string;
  sources: string[];
} {
  // n8n Respond-to-Webhook / AI Agent nodes sometimes wrap objects in a single-element array
  const target = Array.isArray(raw) ? raw[0] : raw;
  if (!isRecord(target)) {
    throw new Error('Invalid AI response format.');
  }
  if (target.error) {
    const errText =
      typeof target.error === 'string'
        ? target.error
        : isRecord(target.error) && typeof target.error.message === 'string'
        ? target.error.message
        : 'AI workflow returned an error payload.';
    throw new Error(errText);
  }
  const reply = toString(
    target.reply ?? target.output ?? target.answer ?? target.response ?? target.text ?? target.message,
  );
  if (!reply.trim()) {
    throw new Error('AI response did not include reply text.');
  }
  const disclaimer = toString(target.disclaimer, '') || undefined;
  const sourcesRaw = Array.isArray(target.sources ?? target.citations)
    ? ((target.sources ?? target.citations) as unknown[])
    : [];
  const sources = sourcesRaw.map((s) => toString(s)).filter(Boolean);
  return {
    reply,
    disclaimer,
    sources: sources.length > 0 ? sources : ['WF05 /voice · WF04 Central Assistant'],
  };
}

function formatBackendError(err: unknown, path: string, timeoutMs: number): string {
  if (err instanceof DOMException && err.name === 'AbortError') {
    return `Request to ${path} timed out after ${Math.round(timeoutMs / 1000)}s.`;
  }
  if (err instanceof Error) {
    if (err.message.includes('HTTP 401') || err.message.includes('HTTP 403')) {
      return `${err.message} — Verify VITE_N8N_API_KEY matches the n8n X-AQUIFER-API-KEY credential.`;
    }
    if (err.message.includes('HTTP 404')) {
      return `${err.message} — Check that the n8n workflow for ${path} is published/active.`;
    }
    if (err.name === 'TypeError' && /fetch|network/i.test(err.message)) {
      return `Network or CORS block reaching ${path}. Ensure the n8n webhook allows OPTIONS preflight, your origin, and the X-AQUIFER-API-KEY header.`;
    }
    return err.message;
  }
  return `Unable to reach ${path}.`;
}

// ---------------------------------------------------------------------------
// HTTP Request Helper (header merging + timeout + HTTP-200 error payload check)
// ---------------------------------------------------------------------------

async function requestJson<T>(
  path: string,
  options?: RequestInit,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  const mergedHeaders = new Headers(options?.headers);
  if (!mergedHeaders.has('Content-Type') && options?.body !== undefined) {
    mergedHeaders.set('Content-Type', 'application/json');
  }
  if (!mergedHeaders.has('Accept')) {
    mergedHeaders.set('Accept', 'application/json');
  }
  if (N8N_API_KEY && !mergedHeaders.has('X-AQUIFER-API-KEY')) {
    mergedHeaders.set('X-AQUIFER-API-KEY', N8N_API_KEY);
  }

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: mergedHeaders,
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from ${path}`);
    }

    const parsed = (await res.json()) as unknown;

    // Handle JSON payloads carrying an error field even when HTTP status is 200
    if (isRecord(parsed) && parsed.error) {
      const msg =
        typeof parsed.error === 'string'
          ? parsed.error
          : isRecord(parsed.error) && typeof parsed.error.message === 'string'
          ? parsed.error.message
          : `Backend reported an error from ${path}.`;
      throw new Error(msg);
    }

    return parsed as T;
  } catch (err) {
    throw new Error(formatBackendError(err, path, timeoutMs));
  } finally {
    window.clearTimeout(timer);
  }
}

export function isLiveApiConfigured(): boolean {
  return USE_LIVE_API;
}

// ---------------------------------------------------------------------------
// Exported API Functions (all 9 confirmed endpoints)
// ---------------------------------------------------------------------------

export async function fetchDashboard(wellId?: string): Promise<ApiResult<DashboardPayload>> {
  if (!USE_LIVE_API) {
    return { data: DEMO_DASHBOARD, isDemo: true };
  }
  try {
    const query = wellId ? `?well_id=${encodeURIComponent(wellId)}` : '';
    const raw = await requestJson<unknown>(`${API_ENDPOINTS.dashboard}${query}`);
    return { data: normalizeDashboard(raw), isDemo: false };
  } catch (err) {
    return {
      data: DEMO_DASHBOARD,
      isDemo: true,
      error: err instanceof Error ? err.message : 'Unable to reach live backend proxy.',
    };
  }
}

export async function fetchMapData(): Promise<ApiResult<MapDataPayload>> {
  if (!USE_LIVE_API) {
    return {
      data: { wells: DEMO_WELLS, wasteSites: DEMO_WASTE_SITES, zones: DEMO_ZONES },
      isDemo: true,
    };
  }
  try {
    const raw = await requestJson<unknown>(API_ENDPOINTS.map);
    return { data: normalizeMapData(raw), isDemo: false };
  } catch (err) {
    return {
      data: { wells: DEMO_WELLS, wasteSites: DEMO_WASTE_SITES, zones: DEMO_ZONES },
      isDemo: true,
      error: err instanceof Error ? err.message : 'Map endpoint unavailable.',
    };
  }
}

export async function fetchForecast(
  well: WellSite,
  horizonDays = 15,
): Promise<ApiResult<ForecastPayload>> {
  if (!USE_LIVE_API) {
    return { data: buildDemoForecastPayload(well, horizonDays), isDemo: true };
  }
  try {
    const params = new URLSearchParams({
      well_id: well.id,
      horizon_days: String(horizonDays),
    });
    const raw = await requestJson<unknown>(`${API_ENDPOINTS.forecast}?${params.toString()}`);
    return { data: normalizeForecast(raw, well, horizonDays), isDemo: false };
  } catch (err) {
    return {
      data: buildDemoForecastPayload(well, horizonDays),
      isDemo: true,
      error: err instanceof Error ? err.message : 'Forecast endpoint unavailable.',
    };
  }
}

export async function runSimulation(
  params: SimulationParams,
): Promise<ApiResult<SimulationPayload>> {
  if (!USE_LIVE_API) {
    return { data: buildDemoSimulationPayload(params), isDemo: true };
  }
  try {
    const raw = await requestJson<unknown>(API_ENDPOINTS.simulate, {
      method: 'POST',
      body: JSON.stringify(params),
    });
    return { data: normalizeSimulation(raw, params), isDemo: false };
  } catch (err) {
    return {
      data: buildDemoSimulationPayload(params),
      isDemo: true,
      error: err instanceof Error ? err.message : 'Simulation endpoint unavailable.',
    };
  }
}

export async function fetchContamination(siteId?: string): Promise<ApiResult<WasteSite[]>> {
  if (!USE_LIVE_API) {
    const list = siteId ? DEMO_WASTE_SITES.filter((s) => s.id === siteId) : DEMO_WASTE_SITES;
    return { data: list, isDemo: true };
  }
  try {
    const query = siteId ? `?site_id=${encodeURIComponent(siteId)}` : '';
    const raw = await requestJson<unknown>(`${API_ENDPOINTS.contamination}${query}`);
    return { data: normalizeContamination(raw), isDemo: false };
  } catch (err) {
    return {
      data: DEMO_WASTE_SITES,
      isDemo: true,
      error: err instanceof Error ? err.message : 'Contamination endpoint unavailable.',
    };
  }
}

export async function sendChatMessage(
  prompt: string,
): Promise<ApiResult<{ reply: string; disclaimer?: string; sources: string[]; sessionId: string }>> {
  const session_id = getChatSessionId();
  if (!USE_LIVE_API) {
    await new Promise((r) => setTimeout(r, 500));
    const local = generateLocalAssistantReply(prompt);
    return {
      data: {
        reply: local.text,
        disclaimer: 'SIMULATED demonstration reply — not verified real-world guidance.',
        sources: local.sources,
        sessionId: session_id,
      },
      isDemo: true,
    };
  }
  try {
    const raw = await requestJson<unknown>(
      API_ENDPOINTS.chat,
      {
        method: 'POST',
        body: JSON.stringify({
          message: prompt,
          session_id,
          language: 'auto',
          channel: 'website',
        }),
      },
      AI_TIMEOUT_MS,
    );
    const normalized = normalizeAssistantReply(raw);
    return { data: { ...normalized, sessionId: session_id }, isDemo: false };
  } catch (err) {
    const local = generateLocalAssistantReply(prompt);
    return {
      data: {
        reply: local.text,
        disclaimer: 'SIMULATED fallback reply — backend request failed.',
        sources: local.sources,
        sessionId: session_id,
      },
      isDemo: true,
      error: err instanceof Error ? err.message : 'Chat backend unavailable.',
    };
  }
}

export function getDemoVoiceReply(transcript: string): {
  reply: string;
  disclaimer: string;
  sources: string[];
  sessionId: string;
} {
  const local = generateLocalAssistantReply(transcript);
  return {
    reply: local.text,
    disclaimer: 'SIMULATED demo reply — not generated by the live WF04/WF05 AI model.',
    sources: local.sources,
    sessionId: getVoiceSessionId(),
  };
}

export interface VoiceApiResult {
  data: { reply: string; disclaimer?: string; sources: string[]; sessionId: string } | null;
  isDemo: boolean;
  error?: string;
}

export async function sendVoiceTranscript(transcript: string): Promise<VoiceApiResult> {
  const session_id = getVoiceSessionId();
  if (!USE_LIVE_API) {
    await new Promise((r) => setTimeout(r, 350));
    return {
      data: getDemoVoiceReply(transcript),
      isDemo: true,
    };
  }
  try {
    const raw = await requestJson<unknown>(
      API_ENDPOINTS.voice,
      {
        method: 'POST',
        body: JSON.stringify({
          message: transcript,
          session_id,
          language: 'auto',
        }),
      },
      AI_TIMEOUT_MS,
    );
    const normalized = normalizeAssistantReply(raw);
    return { data: { ...normalized, sessionId: session_id }, isDemo: false };
  } catch (err) {
    // Do NOT fabricate or silently substitute mock AI answers when live mode fails
    return {
      data: null,
      isDemo: false,
      error: err instanceof Error ? err.message : 'WF05 /voice request failed.',
    };
  }
}

export async function fetchAlerts(): Promise<ApiResult<AlertsResponsePayload>> {
  if (!USE_LIVE_API) {
    return { data: { count: DEMO_ALERTS.length, alerts: DEMO_ALERTS }, isDemo: true };
  }
  try {
    const raw = await requestJson<unknown>(API_ENDPOINTS.alerts);
    return { data: normalizeAlertsResponse(raw), isDemo: false };
  } catch (err) {
    return {
      data: { count: DEMO_ALERTS.length, alerts: DEMO_ALERTS },
      isDemo: true,
      error: err instanceof Error ? err.message : 'Alerts endpoint unavailable.',
    };
  }
}

export async function fetchReports(): Promise<ApiResult<ReportPayload>> {
  if (!USE_LIVE_API) {
    return { data: buildDemoReportPayload(), isDemo: true };
  }
  try {
    const raw = await requestJson<unknown>(API_ENDPOINTS.report);
    return { data: normalizeReportPayload(raw), isDemo: false };
  } catch (err) {
    return {
      data: buildDemoReportPayload(),
      isDemo: true,
      error: err instanceof Error ? err.message : 'Reports endpoint unavailable.',
    };
  }
}
