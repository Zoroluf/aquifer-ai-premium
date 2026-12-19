export type ViewMode = 'landing' | 'dashboard';

export type DashboardTab =
  | 'overview'
  | 'map'
  | 'forecast'
  | 'simulator'
  | 'contamination'
  | 'assistant'
  | 'reports';

export type RiskLevel = 'low' | 'moderate' | 'high' | 'critical';

export interface WellSite {
  id: string;
  name: string;
  zone: string;
  lat: number;
  lng: number;
  depthMBgl?: number; // metres below ground level (higher = deeper water table)
  annualChangeM?: number; // positive = deepening / falling water table (m/yr)
  slopeMPerDay?: number; // metres per day (positive = deepening)
  salinityPpm?: number; // TDS mg/L (field kept as salinityPpm internally for compat)
  salinityTrend: 'stable' | 'rising' | 'declining' | 'unknown';
  ph?: number;
  tempC?: number;
  status: 'nominal' | 'watch' | 'critical' | 'unknown';
  riskLevel?: RiskLevel;
  lastUpdated: string;
  formation: string;
  yieldLps?: number;
  dataStatus?: string;
  series?: { date: string; levelMBgl?: number; salinityPpm?: number }[];
  extraction?: number | string;
}

export interface WasteSite {
  id: string;
  name: string;
  type: string;
  zone: string;
  location?: string;
  lat?: number;
  lng?: number;
  screeningScore?: number; // 0-100
  category?: string;
  riskLevel?: RiskLevel;
  nearestWellId: string;
  distanceKm?: number;
  contaminants?: string[];
  nearbyWells?: string[];
  indicators: {
    label: string;
    score?: number;
    weight: string;
    note: string;
  }[];
  recommendation: string;
}

export interface AquiferZone {
  id: string;
  name: string;
  polygon: [number, number][];
  status: 'protected' | 'stressed' | 'monitoring';
  avgDepthMBgl?: number;
  avgSalinityPpm?: number;
  areaKm2?: number;
  description: string;
}

export interface GeoJsonFeature {
  type: 'Feature';
  id?: string | number;
  geometry: {
    type: string;
    coordinates: unknown;
  };
  properties?: Record<string, unknown> | null;
}

export interface GeoJsonFeatureCollection {
  type: 'FeatureCollection';
  features: GeoJsonFeature[];
}

export interface MapDataPayload {
  wells: WellSite[];
  wasteSites: WasteSite[];
  zones: AquiferZone[];
  geoJson?: GeoJsonFeatureCollection;
}

export interface RainfallPoint {
  month: string;
  rainfallMm?: number;
  rechargeIndex?: number;
  avgDepthMBgl?: number;
  avgSalinityPpm?: number;
}

export interface AlertItem {
  id: string;
  title: string;
  zone: string;
  wellId?: string;
  severity: 'info' | 'warning' | 'critical';
  timestamp: string;
  summary: string;
  metric: string;
  acknowledged: boolean;
}

export interface AlertsResponsePayload {
  count: number;
  alerts: AlertItem[];
}

export interface ReportSummary {
  id: string;
  title: string;
  period: string;
  category: string;
  status: 'Ready' | 'Draft';
  pages?: number;
  generatedAt: string;
  summary: string;
  highlights: string[];
}

export interface ReportPayload {
  summary: string;
  severityCounts: Record<string, number>;
  openAlertCount?: number;
  wellsOfConcern: string[];
  rainfallSummary: string;
  deliveryStatus: string;
  reports: ReportSummary[];
}

export interface ForecastPoint {
  month: string;
  targetDate?: string;
  historical?: number;
  projected?: number;
  upper?: number;
  lower?: number;
  baseline?: number;
}

export interface ForecastPayload {
  wellId?: string;
  horizonDays: number;
  projectedLevelMBgl?: number;
  lowerMBgl?: number;
  upperMBgl?: number;
  targetDate?: string;
  slopeMPerDay?: number;
  dataStatus: string;
  insufficientData?: boolean;
  message?: string;
  series: ForecastPoint[];
}

export interface SimulationParams {
  well_id: string;
  horizon_days: number;
  rainfall_change_pct: number;
  extraction_change_pct: number;
  demand_change_pct: number;
  salinity_change_pct: number;
}

export interface SimulationResultPoint {
  month: string;
  baselineDepth?: number;
  simulatedDepth?: number;
  baselineSalinity?: number;
  simulatedSalinity?: number;
}

export interface SimulationPayload {
  baselineLevelMBgl: number;
  scenarioLevelMBgl: number;
  differenceM: number;
  baselineSlopeMPerDay?: number;
  scenarioSlopeMPerDay?: number;
  baselineSalinityPpm?: number;
  scenarioSalinityPpm?: number;
  dataStatus: string;
  series: SimulationResultPoint[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  sources?: string[];
  disclaimer?: string;
  mode?: 'text' | 'voice';
  isDemo?: boolean;
  isError?: boolean;
}

export interface DashboardPayload {
  isDemo: boolean;
  lastSynced?: string;
  region: string;
  severityCounts?: Record<string, number>;
  metrics: {
    totalWells: number;
    criticalWells?: number;
    watchWells?: number;
    screeningSites?: number;
    avgDepthMBgl?: number;
    avgSalinityPpm?: number;
    annualRainfallMm?: number;
    activeAlerts?: number;
  };
  wells: WellSite[];
  wasteSites: WasteSite[];
  zones: AquiferZone[];
  rainfallTrend: RainfallPoint[];
  alerts: AlertItem[];
  reports: ReportSummary[];
}
