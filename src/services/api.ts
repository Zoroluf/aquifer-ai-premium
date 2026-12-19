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
  SimulationResultPoint,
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
 * Scientific Integrity Rules:
 * - Missing numeric values stay `undefined` — never coerced to `0`.
 * - Missing waste-site coordinates stay `undefined` — never placed at (0, 0).
 * - When VITE_USE_LIVE_API === 'true', live failures NEVER silently substitute
 *   mock/demo data — they return `{ data: null, isDemo: false, error }`.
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
  data: T | null;
  isDemo: boolean;
  error?: string;
}

// ---------------------------------------------------------------------------
// Safe runtime validators & envelope unwrappers
// ---------------------------------------------------------------------------

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function unwrapSingleObject(raw: unknown): unknown {
  let curr = raw;
  // Unwrap n8n single-element array wrapping: [{ ... }]
  if (Array.isArray(curr) && curr.length === 1 && isRecord(curr[0])) {
    curr = curr[0];
  }
  return curr;
}

function toString(value: unknown, fallback = ''): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return fallback;
}

function toOptionalNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const cleaned = value.replace(/,/g, '').trim();
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

function toCount(value: unknown, fallback: number): number {
  const n = toOptionalNumber(value);
  return n !== undefined ? Math.max(0, Math.round(n)) : fallback;
}

function toOptionalBool(value: unknown): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const s = value.trim().toLowerCase();
    if (s === 'true' || s === '1' || s === 'yes') return true;
    if (s === 'false' || s === '0' || s === 'no') return false;
  }
  if (typeof value === 'number') return value !== 0;
  return false;
}

function toOptionalRiskLevel(value: unknown): RiskLevel | undefined {
  const s = toString(value).toLowerCase();
  if (s === 'critical' || s === 'severe') return 'critical';
  if (s === 'high' || s === 'watch' || s === 'warning') return 'high';
  if (s === 'moderate' || s === 'medium') return 'moderate';
  if (s === 'low' || s === 'nominal' || s === 'normal' || s === 'ok') return 'low';
  return undefined;
}

function toWellStatus(value: unknown, risk?: RiskLevel): WellSite['status'] {
  const s = toString(value).toLowerCase();
  if (s === 'critical' || s === 'severe') return 'critical';
  if (s === 'watch' || s === 'high' || s === 'warning') return 'watch';
  if (s === 'nominal' || s === 'low' || s === 'normal' || s === 'ok') return 'nominal';
  if (risk === 'critical') return 'critical';
  if (risk === 'high') return 'watch';
  if (risk === 'low' || risk === 'moderate') return 'nominal';
  return 'unknown';
}

function toAlertSeverity(value: unknown): AlertItem['severity'] {
  const s = toString(value).toLowerCase();
  if (s === 'critical' || s === 'high' || s === 'severe') return 'critical';
  if (s === 'warning' || s === 'moderate' || s === 'medium' || s === 'watch') return 'warning';
  return 'info';
}

function toSalinityTrend(value: unknown): WellSite['salinityTrend'] {
  const s = toString(value).toLowerCase();
  if (s.includes('ris') || s.includes('up') || s.includes('increas')) return 'rising';
  if (s.includes('declin') || s.includes('down') || s.includes('decreas') || s.includes('improv')) {
    return 'declining';
  }
  if (s.includes('stab') || s.includes('flat')) return 'stable';
  return 'unknown';
}

function toSeverityCounts(raw: unknown): Record<string, number> {
  if (!isRecord(raw)) return {};
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw)) {
    const n = toOptionalNumber(v);
    if (n !== undefined) out[k] = n;
  }
  return out;
}

function averageDefined(values: (number | undefined)[], decimals = 1): number | undefined {
  const valid = values.filter((v): v is number => v !== undefined && Number.isFinite(v));
  if (valid.length === 0) return undefined;
  const mean = valid.reduce((a, b) => a + b, 0) / valid.length;
  return Number(mean.toFixed(decimals));
}

function sumDefined(values: (number | undefined)[], decimals = 1): number | undefined {
  const valid = values.filter((v): v is number => v !== undefined && Number.isFinite(v));
  if (valid.length === 0) return undefined;
  return Number(valid.reduce((a, b) => a + b, 0).toFixed(decimals));
}

// ---------------------------------------------------------------------------
// Entity normalizers (strictly preserving missing values as undefined)
// ---------------------------------------------------------------------------

function normalizeWell(raw: unknown, idx: number): WellSite | null {
  if (!isRecord(raw)) return null;
  const lat = toOptionalNumber(raw.lat ?? raw.latitude);
  const lng = toOptionalNumber(raw.lng ?? raw.lon ?? raw.longitude);
  if (lat === undefined || lng === undefined) return null;

  const latest = isRecord(raw.latest) ? raw.latest : isRecord(raw.current) ? raw.current : {};
  const riskLevel = toOptionalRiskLevel(
    raw.riskLevel ?? raw.risk_level ?? raw.severity ?? raw.risk ?? raw.alert_level ?? raw.status,
  );

  const seriesRaw = Array.isArray(raw.series)
    ? raw.series
    : Array.isArray(raw.history)
    ? raw.history
    : [];
  const series = seriesRaw
    .filter(isRecord)
    .map((pt, i) => ({
      date: toString(pt.date ?? pt.recorded_at ?? pt.timestamp ?? pt.target_date ?? pt.month, `T${i + 1}`),
      levelMBgl: toOptionalNumber(
        pt.level_m_bgl ?? pt.water_level_m_bgl ?? pt.groundwater_level_m_bgl ?? pt.levelMBgl ?? pt.depth_m_bgl ?? pt.depth ?? pt.value,
      ),
      salinityPpm: toOptionalNumber(
        pt.tds_mg_l ?? pt.salinity_mg_l ?? pt.salinity_ppm ?? pt.salinityPpm ?? pt.tds_ppm ?? pt.tds ?? pt.salinity,
      ),
    }));

  const latestSeriesPoint = series.length > 0 ? series[series.length - 1] : undefined;

  const slopeMPerDay = toOptionalNumber(
    raw.slope_m_per_day ??
      raw.level_slope_m_per_day ??
      raw.trend_m_per_day ??
      raw.slopeMPerDay ??
      latest.slope_m_per_day,
  );
  const rawAnnualChange = toOptionalNumber(
    raw.annualChangeM ??
      raw.annual_change_m ??
      raw.trend_m_yr ??
      raw.level_trend_m_yr ??
      raw.depth_change_m_yr,
  );
  const annualChangeM =
    rawAnnualChange !== undefined
      ? rawAnnualChange
      : slopeMPerDay !== undefined
      ? Number((slopeMPerDay * 365).toFixed(2))
      : undefined;

  const depthMBgl = toOptionalNumber(
    raw.latest_level_m_bgl ??
      raw.current_level_m_bgl ??
      raw.water_level_m_bgl ??
      raw.groundwater_level_m_bgl ??
      raw.level_m_bgl ??
      raw.depth_m_bgl ??
      raw.latest_depth_m ??
      raw.depthMBgl ??
      raw.depth ??
      raw.level ??
      latest.level_m_bgl ??
      latest.water_level_m_bgl ??
      latest.depth_m_bgl ??
      latestSeriesPoint?.levelMBgl,
  );

  const salinityPpm = toOptionalNumber(
    raw.latest_tds_mg_l ??
      raw.latest_salinity_mg_l ??
      raw.tds_mg_l ??
      raw.salinity_mg_l ??
      raw.ec_tds_mg_l ??
      raw.latest_tds ??
      raw.salinity_ppm ??
      raw.salinityPpm ??
      raw.tds_ppm ??
      raw.tds ??
      raw.salinity ??
      latest.tds_mg_l ??
      latest.salinity_mg_l ??
      latest.salinity_ppm ??
      latest.tds ??
      latestSeriesPoint?.salinityPpm,
  );

  return {
    id: toString(raw.well_id ?? raw.station_id ?? raw.id ?? raw.wellId, `WELL-${idx + 1}`),
    name: toString(raw.name ?? raw.well_name ?? raw.station_name, `Well ${idx + 1}`),
    zone: toString(raw.zone ?? raw.basin ?? raw.region ?? raw.area, 'Unspecified zone'),
    lat,
    lng,
    depthMBgl,
    annualChangeM,
    slopeMPerDay,
    salinityPpm,
    salinityTrend: toSalinityTrend(
      raw.salinityTrend ?? raw.salinity_trend ?? raw.tds_trend ?? raw.tds_trend_status,
    ),
    ph: toOptionalNumber(raw.ph ?? latest.ph),
    tempC: toOptionalNumber(raw.tempC ?? raw.temp_c ?? raw.temperature_c ?? raw.temperature ?? latest.temp_c),
    status: toWellStatus(raw.status ?? raw.severity, riskLevel),
    riskLevel,
    lastUpdated: toString(
      raw.lastUpdated ?? raw.last_updated ?? raw.latest_date ?? raw.recorded_at ?? raw.updated_at,
      'Timestamp unavailable',
    ),
    formation: toString(raw.formation ?? raw.aquifer ?? raw.aquifer_type, 'Unspecified formation'),
    yieldLps: toOptionalNumber(raw.yieldLps ?? raw.yield_lps),
    dataStatus: toString(raw.data_status ?? raw.dataStatus, ''),
    series: series.length ? series : undefined,
    extraction:
      typeof raw.extraction === 'number' || typeof raw.extraction === 'string'
        ? raw.extraction
        : undefined,
  };
}

function normalizeWasteSite(raw: unknown, idx: number): WasteSite | null {
  if (!isRecord(raw)) return null;
  const locObj = isRecord(raw.location) ? raw.location : undefined;
  const locStr =
    typeof raw.location === 'string'
      ? raw.location
      : locObj
      ? toString(locObj.name ?? locObj.label ?? locObj.area)
      : undefined;

  const lat = toOptionalNumber(raw.lat ?? raw.latitude ?? locObj?.lat ?? locObj?.latitude);
  const lng = toOptionalNumber(
    raw.lng ?? raw.lon ?? raw.longitude ?? locObj?.lng ?? locObj?.lon ?? locObj?.longitude,
  );

  const indicatorsRaw = Array.isArray(raw.indicators) ? raw.indicators : [];
  const indicators = indicatorsRaw
    .filter(isRecord)
    .map((ind) => {
      const score = toOptionalNumber(ind.score);
      return {
        label: toString(ind.label ?? ind.name, 'Indicator'),
        score: score !== undefined ? Math.max(0, Math.min(100, score)) : undefined,
        weight: toString(ind.weight, '—'),
        note: toString(ind.note ?? ind.description, ''),
      };
    });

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
  const riskLevel = toOptionalRiskLevel(category || raw.risk);
  const rawScore = toOptionalNumber(raw.score ?? raw.screeningScore ?? raw.screening_score);

  return {
    id: toString(raw.site_id ?? raw.id ?? raw.siteId, `SITE-${idx + 1}`),
    name: toString(raw.name ?? raw.site_name, `Screening Site ${idx + 1}`),
    type: toString(raw.type ?? raw.site_type ?? category, 'Screening Site'),
    zone: toString(raw.zone ?? raw.region ?? locStr, 'Unspecified zone'),
    location: locStr || toString(raw.zone, ''),
    lat,
    lng,
    screeningScore: rawScore !== undefined ? Math.max(0, Math.min(100, rawScore)) : undefined,
    category: category || undefined,
    riskLevel,
    nearestWellId: toString(raw.nearestWellId ?? raw.nearest_well_id ?? nearbyWells[0], '—'),
    distanceKm: toOptionalNumber(raw.nearest_well_km ?? raw.distanceKm ?? raw.distance_km),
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
      const a = toOptionalNumber(pt[0]);
      const b = toOptionalNumber(pt[1]);
      if (a !== undefined && b !== undefined) polygon.push([a, b]);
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
    avgDepthMBgl: toOptionalNumber(raw.avgDepthMBgl ?? raw.avg_depth_m_bgl),
    avgSalinityPpm: toOptionalNumber(raw.avgSalinityPpm ?? raw.avg_salinity_mg_l ?? raw.avg_salinity_ppm),
    areaKm2: toOptionalNumber(raw.areaKm2 ?? raw.area_km2),
    description: toString(raw.description, ''),
  };
}

function normalizeRainfallPoint(raw: unknown, idx: number): RainfallPoint | null {
  if (!isRecord(raw)) return null;
  return {
    month: toString(raw.month ?? raw.date ?? raw.period ?? raw.label, `M${idx + 1}`),
    rainfallMm: toOptionalNumber(raw.rainfallMm ?? raw.rainfall_mm ?? raw.rainfall ?? raw.mm ?? raw.total_mm),
    rechargeIndex: toOptionalNumber(raw.rechargeIndex ?? raw.recharge_index),
    avgDepthMBgl: toOptionalNumber(raw.avgDepthMBgl ?? raw.avg_depth_m_bgl ?? raw.depth),
    avgSalinityPpm: toOptionalNumber(
      raw.avgSalinityPpm ?? raw.avg_salinity_mg_l ?? raw.avg_salinity_ppm ?? raw.tds_mg_l ?? raw.salinity,
    ),
  };
}

function normalizeAlert(raw: unknown, idx: number): AlertItem | null {
  if (!isRecord(raw)) return null;
  return {
    id: toString(raw.id ?? raw.alert_id, `ALT-${idx + 1}`),
    title: toString(raw.title ?? raw.message, 'Environmental Alert'),
    zone: toString(raw.zone ?? raw.region, 'Unspecified zone'),
    wellId: raw.wellId || raw.well_id ? toString(raw.wellId ?? raw.well_id) : undefined,
    severity: toAlertSeverity(raw.severity ?? raw.level),
    timestamp: toString(raw.timestamp ?? raw.created_at, 'Timestamp unavailable'),
    summary: toString(raw.summary ?? raw.description ?? raw.details, ''),
    metric: toString(raw.metric ?? raw.value, '—'),
    acknowledged: toOptionalBool(raw.acknowledged) || toString(raw.status).toLowerCase() === 'resolved',
  };
}

function normalizeReportSummary(raw: unknown, idx: number): ReportSummary | null {
  if (!isRecord(raw)) return null;
  const highlightsRaw = Array.isArray(raw.highlights) ? raw.highlights : [];
  const statusStr = toString(raw.status).toLowerCase();
  const pagesRaw = toOptionalNumber(raw.pages);
  return {
    id: toString(raw.id ?? raw.report_id, `RPT-${idx + 1}`),
    title: toString(raw.title ?? raw.name, `Monitoring Report ${idx + 1}`),
    period: toString(raw.period ?? raw.date_range, 'Current Period'),
    category: toString(raw.category ?? raw.type, 'Monitoring Report'),
    status: statusStr === 'draft' ? 'Draft' : 'Ready',
    pages: pagesRaw !== undefined ? Math.max(1, Math.round(pagesRaw)) : undefined,
    generatedAt: toString(raw.generatedAt ?? raw.generated_at ?? raw.created_at, 'Timestamp unavailable'),
    summary: toString(raw.summary ?? raw.description, ''),
    highlights: highlightsRaw.map((h) => toString(h)).filter(Boolean),
  };
}

function normalizeDashboard(raw: unknown): DashboardPayload {
  const unwrapped = unwrapSingleObject(raw);
  const obj = isRecord(unwrapped) && isRecord(unwrapped.data) ? unwrapped.data : unwrapped;
  if (!isRecord(obj)) {
    throw new Error('Invalid dashboard response format.');
  }

  const wells = Array.isArray(obj.wells)
    ? obj.wells.map(normalizeWell).filter((w): w is WellSite => w !== null)
    : [];
  const wasteSites = Array.isArray(obj.wasteSites ?? obj.waste_sites)
    ? ((obj.wasteSites ?? obj.waste_sites) as unknown[])
        .map(normalizeWasteSite)
        .filter((s): s is WasteSite => s !== null)
    : [];
  const zones = Array.isArray(obj.zones)
    ? obj.zones.map(normalizeZone).filter((z): z is AquiferZone => z !== null)
    : [];

  let rainfallTrend: RainfallPoint[] = [];
  let rainfallObjTotal: number | undefined;
  if (Array.isArray(obj.rainfall)) {
    rainfallTrend = obj.rainfall
      .map(normalizeRainfallPoint)
      .filter((r): r is RainfallPoint => r !== null);
  } else if (isRecord(obj.rainfall)) {
    rainfallObjTotal = toOptionalNumber(
      obj.rainfall.total_mm ?? obj.rainfall.annual_mm ?? obj.rainfall.sum_mm,
    );
    const nestedRain = obj.rainfall.series ?? obj.rainfall.monthly ?? obj.rainfall.records;
    if (Array.isArray(nestedRain)) {
      rainfallTrend = nestedRain
        .map(normalizeRainfallPoint)
        .filter((r): r is RainfallPoint => r !== null);
    }
  } else if (Array.isArray(obj.rainfallTrend ?? obj.rainfall_trend)) {
    rainfallTrend = ((obj.rainfallTrend ?? obj.rainfall_trend) as unknown[])
      .map(normalizeRainfallPoint)
      .filter((r): r is RainfallPoint => r !== null);
  }

  const alerts = Array.isArray(obj.alerts)
    ? obj.alerts.map(normalizeAlert).filter((a): a is AlertItem => a !== null)
    : [];
  const reports = Array.isArray(obj.reports)
    ? obj.reports.map(normalizeReportSummary).filter((r): r is ReportSummary => r !== null)
    : [];

  const sev = toSeverityCounts(obj.severity_counts ?? obj.severityCounts);
  const m = isRecord(obj.metrics) ? obj.metrics : isRecord(obj.kpis) ? obj.kpis : {};

  // Case-insensitive lookup inside severity_counts
  const sevLookup = (keys: string[]): number | undefined => {
    for (const [k, v] of Object.entries(sev)) {
      if (keys.includes(k.toLowerCase())) return v;
    }
    return undefined;
  };

  const criticalCount =
    sevLookup(['critical', 'severe']) ??
    toOptionalNumber(m.criticalWells ?? m.critical_wells) ??
    (wells.length ? wells.filter((w) => w.status === 'critical').length : undefined);

  const watchCount =
    sevLookup(['watch']) ??
    (sevLookup(['high']) !== undefined || sevLookup(['moderate']) !== undefined
      ? (sevLookup(['high']) ?? 0) + (sevLookup(['moderate']) ?? 0)
      : undefined) ??
    toOptionalNumber(m.watchWells ?? m.watch_wells) ??
    (wells.length ? wells.filter((w) => w.status === 'watch').length : undefined);

  const screeningSites =
    toOptionalNumber(obj.waste_site_count ?? obj.site_count ?? m.screeningSites ?? m.screening_sites) ??
    (wasteSites.length > 0 ? wasteSites.length : undefined);

  const avgDepthMBgl =
    toOptionalNumber(m.avgDepthMBgl ?? m.avg_depth_m_bgl ?? obj.avg_level_m_bgl) ??
    averageDefined(wells.map((w) => w.depthMBgl), 1);

  const avgSalinityPpm =
    toOptionalNumber(m.avgSalinityPpm ?? m.avg_salinity_mg_l ?? m.avg_salinity_ppm ?? obj.avg_tds_mg_l) ??
    averageDefined(wells.map((w) => w.salinityPpm), 0);

  const annualRainfallMm =
    rainfallObjTotal ??
    toOptionalNumber(m.annualRainfallMm ?? m.annual_rainfall_mm) ??
    sumDefined(rainfallTrend.map((r) => r.rainfallMm), 1);

  const activeAlerts =
    toOptionalNumber(obj.open_alert_count ?? m.activeAlerts ?? m.active_alerts) ??
    (alerts.length > 0 ? alerts.filter((a) => !a.acknowledged).length : undefined);

  if (
    wells.length === 0 &&
    obj.well_count === undefined &&
    !isRecord(obj.severity_counts) &&
    !isRecord(obj.severityCounts)
  ) {
    throw new Error('Dashboard payload did not contain wells, well_count, or severity_counts.');
  }

  return {
    isDemo: false,
    lastSynced: toString(obj.generated_at ?? obj.lastSynced ?? obj.last_synced, '') || undefined,
    region: toString(obj.region, 'Al Dhafra, Abu Dhabi, UAE'),
    severityCounts: Object.keys(sev).length ? sev : undefined,
    metrics: {
      totalWells: toCount(obj.well_count ?? m.totalWells ?? m.total_wells, wells.length),
      criticalWells: criticalCount,
      watchWells: watchCount,
      screeningSites,
      avgDepthMBgl,
      avgSalinityPpm,
      annualRainfallMm,
      activeAlerts,
    },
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
      const lng = toOptionalNumber(feat.geometry.coordinates[0]);
      const lat = toOptionalNumber(feat.geometry.coordinates[1]);
      if (lat === undefined || lng === undefined) return;

      if (
        kind.includes('waste') ||
        kind.includes('landfill') ||
        kind.includes('brine') ||
        kind.includes('screening') ||
        kind.includes('contamination') ||
        kind.includes('industrial') ||
        kind.includes('runoff') ||
        kind.includes('site')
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
            const lng = toOptionalNumber(coord[0]);
            const lat = toOptionalNumber(coord[1]);
            if (lat !== undefined && lng !== undefined) polygon.push([lat, lng]);
          }
        }
        const z = normalizeZone({ ...props, id: props.id ?? feat.id, polygon }, idx);
        if (z) zones.push(z);
      }
    } else if (geomType === 'MultiPolygon' && Array.isArray(feat.geometry.coordinates)) {
      feat.geometry.coordinates.forEach((poly, polyIdx) => {
        if (!Array.isArray(poly) || !Array.isArray(poly[0])) return;
        const polygon: [number, number][] = [];
        for (const coord of poly[0]) {
          if (Array.isArray(coord) && coord.length >= 2) {
            const lng = toOptionalNumber(coord[0]);
            const lat = toOptionalNumber(coord[1]);
            if (lat !== undefined && lng !== undefined) polygon.push([lat, lng]);
          }
        }
        const z = normalizeZone(
          { ...props, id: `${toString(props.id ?? feat.id, `zone-${idx}`)}-${polyIdx}`, polygon },
          idx,
        );
        if (z) zones.push(z);
      });
    }
  });

  return { wells, wasteSites, zones, geoJson: raw };
}

function normalizeMapData(raw: unknown): MapDataPayload {
  const unwrapped = unwrapSingleObject(raw);
  if (isGeoJsonFeatureCollection(unwrapped)) {
    return extractGeoJsonFeatures(unwrapped);
  }
  if (!isRecord(unwrapped)) {
    throw new Error('Invalid map response format.');
  }
  const inner = isRecord(unwrapped.data) ? unwrapped.data : unwrapped;
  if (isGeoJsonFeatureCollection(inner.geojson ?? inner.geoJson ?? inner.featureCollection ?? inner)) {
    const fc = (inner.geojson ?? inner.geoJson ?? inner.featureCollection ?? inner) as GeoJsonFeatureCollection;
    return extractGeoJsonFeatures(fc);
  }
  const wells = Array.isArray(inner.wells)
    ? inner.wells.map(normalizeWell).filter((w): w is WellSite => w !== null)
    : [];
  const wasteSites = Array.isArray(inner.wasteSites ?? inner.waste_sites)
    ? ((inner.wasteSites ?? inner.waste_sites) as unknown[])
        .map(normalizeWasteSite)
        .filter((s): s is WasteSite => s !== null)
    : [];
  const zones = Array.isArray(inner.zones)
    ? inner.zones.map(normalizeZone).filter((z): z is AquiferZone => z !== null)
    : [];
  return { wells, wasteSites, zones };
}

function buildDemoForecastPayload(well: WellSite, horizonDays: number): ForecastPayload {
  const approxMonths: 6 | 12 | 24 = horizonDays <= 180 ? 6 : horizonDays <= 365 ? 12 : 24;
  const full = generateDemoForecast(well, approxMonths);
  const startDepth = well.depthMBgl ?? 35.0;
  const slopePerDay = Number(((well.annualChangeM ?? 0.5) / 365).toFixed(4));
  const projected = Number((startDepth + slopePerDay * horizonDays).toFixed(2));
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
  const unwrapped = unwrapSingleObject(raw);
  if (!isRecord(unwrapped) && !Array.isArray(unwrapped)) {
    throw new Error('Invalid forecast response format.');
  }

  // Unwrap { data: ... } / { result: ... } / { forecast: { ... } } envelopes
  let obj: Record<string, unknown> = isRecord(unwrapped) ? unwrapped : {};
  if (isRecord(obj.data)) obj = obj.data;
  else if (isRecord(obj.result)) obj = obj.result;
  else if (isRecord(obj.forecast)) obj = { ...obj, ...obj.forecast };

  // Check if backend returned a multi-well list (pick matching well_id if found)
  const multiList = Array.isArray(obj.forecasts)
    ? obj.forecasts
    : Array.isArray(obj.wells)
    ? obj.wells
    : null;
  if (multiList && multiList.length > 0 && multiList.every(isRecord)) {
    const matched = multiList.find(
      (item) => toString(item.well_id ?? item.wellId ?? item.station_id ?? item.id) === well.id,
    );
    if (matched && (matched.projected_level_m_bgl !== undefined || matched.forecast || matched.series)) {
      obj = { ...obj, ...matched };
    }
  }

  const candidateList = Array.isArray(unwrapped)
    ? unwrapped
    : Array.isArray(obj.series)
    ? obj.series
    : Array.isArray(obj.points)
    ? obj.points
    : Array.isArray(obj.predictions)
    ? obj.predictions
    : Array.isArray(obj.timeline)
    ? obj.timeline
    : Array.isArray(obj.results)
    ? obj.results
    : Array.isArray(obj.items)
    ? obj.items
    : Array.isArray(obj.forecast)
    ? obj.forecast
    : Array.isArray(obj.forecasts)
    ? obj.forecasts
    : [];

  const historicalRaw = Array.isArray(obj.historical ?? obj.history)
    ? ((obj.historical ?? obj.history) as unknown[])
    : [];

  const histPoints: ForecastPoint[] = historicalRaw
    .filter(isRecord)
    .map((p, idx) => ({
      month: toString(p.date ?? p.recorded_at ?? p.target_date ?? p.month ?? p.label, `H${idx + 1}`),
      targetDate: p.date || p.recorded_at ? toString(p.date ?? p.recorded_at) : undefined,
      historical: toOptionalNumber(
        p.level_m_bgl ?? p.water_level_m_bgl ?? p.historical ?? p.actual ?? p.depth ?? p.value,
      ),
    }));

  const projPoints: ForecastPoint[] = candidateList
    .filter(isRecord)
    .map((p, idx) => ({
      month: toString(p.target_date ?? p.targetDate ?? p.forecast_date ?? p.date ?? p.month ?? p.label, `T+${idx + 1}`),
      targetDate: toString(p.target_date ?? p.targetDate ?? p.forecast_date ?? p.date, '') || undefined,
      historical: toOptionalNumber(p.historical ?? p.actual),
      projected: toOptionalNumber(
        p.projected_level_m_bgl ??
          p.projectedLevelMBgl ??
          p.projected_m_bgl ??
          p.forecast_level_m_bgl ??
          p.predicted_level_m_bgl ??
          p.projected ??
          p.forecast ??
          p.predicted ??
          p.yhat ??
          p.level_m_bgl ??
          p.value,
      ),
      upper: toOptionalNumber(p.upper_m_bgl ?? p.upperMBgl ?? p.upper_bound ?? p.upperBound ?? p.upper ?? p.yhat_upper),
      lower: toOptionalNumber(p.lower_m_bgl ?? p.lowerMBgl ?? p.lower_bound ?? p.lowerBound ?? p.lower ?? p.yhat_lower),
      baseline: toOptionalNumber(p.baseline),
    }));

  const combinedSeries: ForecastPoint[] = [...histPoints, ...projPoints].filter(
    (p) => p.historical !== undefined || p.projected !== undefined,
  );

  const lastProj = [...combinedSeries].reverse().find((p) => p.projected !== undefined);

  const projectedLevelMBgl = toOptionalNumber(
    obj.projected_level_m_bgl ??
      obj.projectedLevelMBgl ??
      obj.projected_m_bgl ??
      obj.projected_level ??
      obj.forecast_level_m_bgl ??
      obj.predicted_level_m_bgl ??
      obj.projected ??
      lastProj?.projected,
  );
  const lowerMBgl = toOptionalNumber(
    obj.lower_m_bgl ?? obj.lowerMBgl ?? obj.lower_bound ?? obj.lowerBound ?? obj.lower ?? lastProj?.lower,
  );
  const upperMBgl = toOptionalNumber(
    obj.upper_m_bgl ?? obj.upperMBgl ?? obj.upper_bound ?? obj.upperBound ?? obj.upper ?? lastProj?.upper,
  );
  const targetDate = toString(
    obj.target_date ?? obj.targetDate ?? obj.forecast_date ?? lastProj?.targetDate,
    '',
  );
  const slopeMPerDay = toOptionalNumber(
    obj.slope_m_per_day ?? obj.slopeMPerDay ?? obj.trend_m_per_day ?? obj.slope,
  );
  const dataStatus = toString(obj.data_status ?? obj.dataStatus ?? obj.status, '');
  const message = toString(obj.message ?? obj.reason ?? obj.note, '') || undefined;

  // Recognize explicit insufficient-data backend responses cleanly instead of throwing
  const looksInsufficient =
    /insufficient|not enough|no data|unavailable/i.test(dataStatus) ||
    /insufficient|not enough/i.test(message || '');

  if (looksInsufficient && projectedLevelMBgl === undefined && combinedSeries.length === 0) {
    return {
      wellId: toString(obj.well_id ?? obj.wellId ?? well.id),
      horizonDays: toCount(obj.horizon_days ?? obj.horizonDays, horizonDays),
      dataStatus: dataStatus || 'INSUFFICIENT_DATA',
      insufficientData: true,
      message: message || 'Backend reported insufficient historical records to generate a forecast.',
      series: [],
    };
  }

  // If backend returns a single forecast snapshot without a series array,
  // only anchor to Today when the well has a real non-missing depth measurement.
  const finalSeries: ForecastPoint[] =
    combinedSeries.length > 0
      ? combinedSeries
      : projectedLevelMBgl !== undefined
      ? [
          ...(well.depthMBgl !== undefined
            ? [
                {
                  month: 'Current',
                  historical: well.depthMBgl,
                  projected: well.depthMBgl,
                  lower: well.depthMBgl,
                  upper: well.depthMBgl,
                },
              ]
            : []),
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
    const keys = Object.keys(obj).slice(0, 14).join(', ');
    throw new Error(
      `Forecast response contained no projected_level_m_bgl or series data (keys: ${keys || 'none'}).`,
    );
  }

  return {
    wellId: toString(obj.well_id ?? obj.wellId ?? well.id),
    horizonDays: toCount(obj.horizon_days ?? obj.horizonDays, horizonDays),
    projectedLevelMBgl,
    lowerMBgl,
    upperMBgl,
    targetDate: targetDate || undefined,
    slopeMPerDay,
    dataStatus: dataStatus || 'UNSPECIFIED',
    message,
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
  const unwrapped = unwrapSingleObject(raw);
  if (!isRecord(unwrapped) && !Array.isArray(unwrapped)) {
    throw new Error('Invalid simulation response format.');
  }
  let obj: Record<string, unknown> = isRecord(unwrapped) ? unwrapped : {};
  if (isRecord(obj.data)) obj = obj.data;
  else if (isRecord(obj.result)) obj = obj.result;
  else if (isRecord(obj.simulation)) obj = { ...obj, ...obj.simulation };

  const list = Array.isArray(unwrapped)
    ? unwrapped
    : Array.isArray(obj.series ?? obj.results ?? obj.points)
    ? ((obj.series ?? obj.results ?? obj.points) as unknown[])
    : [];

  const series: SimulationResultPoint[] = list
    .filter(isRecord)
    .map((p, idx) => ({
      month: toString(p.month ?? p.date ?? p.label, `P${idx + 1}`),
      baselineDepth: toOptionalNumber(p.baseline_level_m_bgl ?? p.baselineDepth ?? p.baseline_depth),
      simulatedDepth: toOptionalNumber(p.scenario_level_m_bgl ?? p.simulatedDepth ?? p.simulated_depth),
      baselineSalinity: toOptionalNumber(
        p.baseline_salinity_mg_l ??
          p.baseline_tds_mg_l ??
          p.baseline_salinity_ppm ??
          p.baselineSalinity ??
          p.baseline_salinity,
      ),
      simulatedSalinity: toOptionalNumber(
        p.scenario_salinity_mg_l ??
          p.scenario_tds_mg_l ??
          p.scenario_salinity_ppm ??
          p.simulatedSalinity ??
          p.simulated_salinity,
      ),
    }));

  const lastPoint = series.length > 0 ? series[series.length - 1] : undefined;

  const baselineLevelMBgl = toOptionalNumber(
    obj.baseline_level_m_bgl ?? obj.baselineLevelMBgl ?? lastPoint?.baselineDepth,
  );
  const scenarioLevelMBgl = toOptionalNumber(
    obj.scenario_level_m_bgl ?? obj.scenarioLevelMBgl ?? lastPoint?.simulatedDepth,
  );
  if (baselineLevelMBgl === undefined || scenarioLevelMBgl === undefined) {
    throw new Error('Simulation response missing baseline_level_m_bgl or scenario_level_m_bgl.');
  }

  const differenceM =
    toOptionalNumber(obj.difference_m ?? obj.differenceM) ??
    Number((scenarioLevelMBgl - baselineLevelMBgl).toFixed(2));

  const baselineSalinityPpm = toOptionalNumber(
    obj.baseline_salinity_mg_l ??
      obj.baseline_tds_mg_l ??
      obj.baseline_salinity_ppm ??
      obj.baselineSalinityPpm ??
      obj.baseline_salinity ??
      lastPoint?.baselineSalinity,
  );
  const scenarioSalinityPpm = toOptionalNumber(
    obj.scenario_salinity_mg_l ??
      obj.scenario_tds_mg_l ??
      obj.scenario_salinity_ppm ??
      obj.scenarioSalinityPpm ??
      obj.scenario_salinity ??
      lastPoint?.simulatedSalinity,
  );

  const finalSeries: SimulationResultPoint[] =
    series.length > 0
      ? series
      : [
          {
            month: 'Baseline',
            baselineDepth: baselineLevelMBgl,
            simulatedDepth: baselineLevelMBgl,
            baselineSalinity: baselineSalinityPpm,
            simulatedSalinity: baselineSalinityPpm,
          },
          {
            month: `+${params.horizon_days}d`,
            baselineDepth: baselineLevelMBgl,
            simulatedDepth: scenarioLevelMBgl,
            baselineSalinity: baselineSalinityPpm,
            simulatedSalinity: scenarioSalinityPpm,
          },
        ];

  return {
    baselineLevelMBgl,
    scenarioLevelMBgl,
    differenceM,
    baselineSlopeMPerDay: toOptionalNumber(
      obj.baseline_slope_m_per_day ?? obj.baselineSlopeMPerDay ?? obj.baseline_slope,
    ),
    scenarioSlopeMPerDay: toOptionalNumber(
      obj.scenario_slope_m_per_day ?? obj.scenarioSlopeMPerDay ?? obj.scenario_slope,
    ),
    baselineSalinityPpm,
    scenarioSalinityPpm,
    dataStatus: toString(obj.data_status ?? obj.dataStatus, 'UNSPECIFIED'),
    series: finalSeries,
  };
}

function normalizeContamination(raw: unknown): WasteSite[] {
  const unwrapped = unwrapSingleObject(raw);
  const list = Array.isArray(unwrapped)
    ? unwrapped
    : isRecord(unwrapped) &&
      Array.isArray(
        unwrapped.sites ?? unwrapped.wasteSites ?? unwrapped.waste_sites ?? unwrapped.results ?? unwrapped.data,
      )
    ? ((unwrapped.sites ??
        unwrapped.wasteSites ??
        unwrapped.waste_sites ??
        unwrapped.results ??
        unwrapped.data) as unknown[])
    : isRecord(unwrapped) &&
      (unwrapped.site_id || unwrapped.siteId || unwrapped.id || unwrapped.name || unwrapped.site_name)
    ? [unwrapped]
    : null;
  if (!list) {
    throw new Error('Invalid contamination response format.');
  }
  return list.map(normalizeWasteSite).filter((s): s is WasteSite => s !== null);
}

function normalizeAlertsResponse(raw: unknown): AlertsResponsePayload {
  const unwrapped = unwrapSingleObject(raw);
  if (Array.isArray(unwrapped)) {
    const alerts = unwrapped.map(normalizeAlert).filter((a): a is AlertItem => a !== null);
    return { count: alerts.length, alerts };
  }
  if (!isRecord(unwrapped)) {
    throw new Error('Invalid alerts response format.');
  }
  const inner = isRecord(unwrapped.data) ? unwrapped.data : unwrapped;
  const list = Array.isArray(inner.alerts ?? inner.items ?? inner.results)
    ? ((inner.alerts ?? inner.items ?? inner.results) as unknown[])
    : [];
  const alerts = list.map(normalizeAlert).filter((a): a is AlertItem => a !== null);
  return {
    count: toCount(inner.count, alerts.length),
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
  const unwrapped = unwrapSingleObject(raw);
  if (!isRecord(unwrapped)) {
    throw new Error('Invalid report response format.');
  }
  const obj = isRecord(unwrapped.data) ? unwrapped.data : unwrapped;
  const sev = toSeverityCounts(obj.severity_counts ?? obj.severityCounts);
  const concernRaw = Array.isArray(obj.wells_of_concern ?? obj.wellsOfConcern)
    ? ((obj.wells_of_concern ?? obj.wellsOfConcern) as unknown[])
    : [];
  const wellsOfConcern = concernRaw
    .map((item) => {
      if (typeof item === 'string') return item;
      if (isRecord(item)) return toString(item.well_id ?? item.id ?? item.name);
      return '';
    })
    .filter(Boolean);

  let rainfallSummary = '';
  if (typeof obj.rainfall === 'string') {
    rainfallSummary = obj.rainfall;
  } else if (isRecord(obj.rainfall)) {
    const mm = toOptionalNumber(obj.rainfall.total_mm ?? obj.rainfall.annual_mm);
    rainfallSummary = toString(obj.rainfall.summary, mm !== undefined ? `${mm} mm` : '');
  }

  const deliveryStatus =
    typeof obj.delivery_status === 'string'
      ? obj.delivery_status
      : typeof obj.delivery === 'string'
      ? obj.delivery
      : isRecord(obj.delivery)
      ? toString(obj.delivery.status, 'Not reported')
      : toString(obj.deliveryStatus, 'Not reported');

  const reportsRaw = Array.isArray(obj.reports ?? obj.items)
    ? ((obj.reports ?? obj.items) as unknown[])
    : [];
  const reports = reportsRaw
    .map(normalizeReportSummary)
    .filter((r): r is ReportSummary => r !== null);

  return {
    summary: toString(obj.summary, ''),
    severityCounts: sev,
    openAlertCount: toOptionalNumber(obj.open_alert_count ?? obj.openAlertCount),
    wellsOfConcern,
    rainfallSummary,
    deliveryStatus,
    reports,
  };
}

function normalizeAssistantReply(
  raw: unknown,
  defaultSource: string,
): {
  reply: string;
  disclaimer?: string;
  sources: string[];
} {
  const unwrapped = unwrapSingleObject(raw);
  const target = isRecord(unwrapped) && isRecord(unwrapped.data) ? unwrapped.data : unwrapped;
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
    sources: sources.length > 0 ? sources : [defaultSource],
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
// HTTP Request Helper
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

    // Handle HTTP-200 error payloads (both object and single-element array wrapped)
    const head = unwrapSingleObject(parsed);
    if (isRecord(head) && head.error) {
      const msg =
        typeof head.error === 'string'
          ? head.error
          : isRecord(head.error) && typeof head.error.message === 'string'
          ? head.error.message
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
// Exported API Functions (NO silent mock fallback when USE_LIVE_API === true)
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
      data: null,
      isDemo: false,
      error: err instanceof Error ? err.message : 'Unable to reach /dashboard.',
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
      data: null,
      isDemo: false,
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
      data: null,
      isDemo: false,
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
      data: null,
      isDemo: false,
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
      data: null,
      isDemo: false,
      error: err instanceof Error ? err.message : 'Contamination endpoint unavailable.',
    };
  }
}

export async function sendChatMessage(
  prompt: string,
): Promise<ApiResult<{ reply: string; disclaimer?: string; sources: string[]; sessionId: string }>> {
  const session_id = getChatSessionId();
  if (!USE_LIVE_API) {
    await new Promise((r) => setTimeout(r, 450));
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
    const normalized = normalizeAssistantReply(raw, 'WF04 Central Assistant');
    return { data: { ...normalized, sessionId: session_id }, isDemo: false };
  } catch (err) {
    return {
      data: null,
      isDemo: false,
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

export async function sendVoiceTranscript(
  transcript: string,
): Promise<ApiResult<{ reply: string; disclaimer?: string; sources: string[]; sessionId: string }>> {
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
    const normalized = normalizeAssistantReply(raw, 'WF05 /voice → WF04');
    return { data: { ...normalized, sessionId: session_id }, isDemo: false };
  } catch (err) {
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
      data: null,
      isDemo: false,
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
      data: null,
      isDemo: false,
      error: err instanceof Error ? err.message : 'Reports endpoint unavailable.',
    };
  }
}
