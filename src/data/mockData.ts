import type {
  AlertItem,
  AquiferZone,
  DashboardPayload,
  ForecastPoint,
  RainfallPoint,
  ReportSummary,
  SimulationParams,
  SimulationResultPoint,
  WasteSite,
  WellSite,
} from '../types/aquifer';

// Demonstration dataset anchored around real Al Dhafra geography (Liwa Oasis,
// Madinat Zayed, Ruwais, Ghayathi, Mirfa, Sila, Al Ain corridor boundary).
// ALL VALUES ARE CLEARLY LABELED DEMONSTRATION / SYNTHETIC DATA FOR HACKATHON PREVIEW.

export const DEMO_WELLS: WellSite[] = [
  {
    id: 'AD-LW-014',
    name: 'Liwa Crescent Deep 14',
    zone: 'Liwa Basin',
    lat: 23.133,
    lng: 53.783,
    depthMBgl: 48.2,
    annualChangeM: 1.4,
    salinityPpm: 4250,
    salinityTrend: 'rising',
    ph: 7.4,
    tempC: 31.2,
    status: 'critical',
    riskLevel: 'critical',
    lastUpdated: 'Demo snapshot · 14m ago',
    formation: 'Miocene Sandstone / Quaternary Dune',
    yieldLps: 6.4,
  },
  {
    id: 'AD-MZ-007',
    name: 'Madinat Zayed North 07',
    zone: 'Central Al Dhafra',
    lat: 23.656,
    lng: 53.704,
    depthMBgl: 39.6,
    annualChangeM: 0.9,
    salinityPpm: 3680,
    salinityTrend: 'rising',
    ph: 7.5,
    tempC: 30.8,
    status: 'watch',
    riskLevel: 'high',
    lastUpdated: 'Demo snapshot · 22m ago',
    formation: 'Quaternary Alluvial Aquifer',
    yieldLps: 8.1,
  },
  {
    id: 'AD-RW-022',
    name: 'Ruwais Coastal Buffer 22',
    zone: 'Coastal Sabkha Belt',
    lat: 24.095,
    lng: 52.735,
    depthMBgl: 14.8,
    annualChangeM: 0.4,
    salinityPpm: 6840,
    salinityTrend: 'rising',
    ph: 7.1,
    tempC: 29.7,
    status: 'critical',
    riskLevel: 'critical',
    lastUpdated: 'Demo snapshot · 9m ago',
    formation: 'Coastal Sabkha Carbonate',
    yieldLps: 4.9,
  },
  {
    id: 'AD-GH-019',
    name: 'Ghayathi Oasis West 19',
    zone: 'Western Recharge Zone',
    lat: 23.843,
    lng: 52.808,
    depthMBgl: 33.4,
    annualChangeM: 0.5,
    salinityPpm: 2940,
    salinityTrend: 'stable',
    ph: 7.6,
    tempC: 30.1,
    status: 'nominal',
    riskLevel: 'moderate',
    lastUpdated: 'Demo snapshot · 31m ago',
    formation: 'Upper Fars Calcarenite',
    yieldLps: 9.2,
  },
  {
    id: 'AD-MF-003',
    name: 'Al Mirfa Monitoring 03',
    zone: 'Coastal Sabkha Belt',
    lat: 24.088,
    lng: 53.492,
    depthMBgl: 19.2,
    annualChangeM: 0.6,
    salinityPpm: 5120,
    salinityTrend: 'rising',
    ph: 7.2,
    tempC: 29.9,
    status: 'watch',
    riskLevel: 'high',
    lastUpdated: 'Demo snapshot · 18m ago',
    formation: 'Sabkha Evaporite Margin',
    yieldLps: 5.5,
  },
  {
    id: 'AD-SL-011',
    name: 'Al Sila Border Array 11',
    zone: 'Western Recharge Zone',
    lat: 24.063,
    lng: 51.771,
    depthMBgl: 28.7,
    annualChangeM: 0.2,
    salinityPpm: 3180,
    salinityTrend: 'stable',
    ph: 7.7,
    tempC: 30.4,
    status: 'nominal',
    riskLevel: 'low',
    lastUpdated: 'Demo snapshot · 41m ago',
    formation: 'Pleistocene Aeolianite',
    yieldLps: 7.8,
  },
  {
    id: 'AD-LW-031',
    name: 'Liwa East Reserve 31',
    zone: 'Liwa Basin',
    lat: 23.168,
    lng: 54.072,
    depthMBgl: 44.1,
    annualChangeM: 0.3,
    salinityPpm: 2150,
    salinityTrend: 'declining',
    ph: 7.6,
    tempC: 31.0,
    status: 'nominal',
    riskLevel: 'low',
    lastUpdated: 'Demo snapshot · 11m ago',
    formation: 'Freshwater Lens — Liwa Mega Dune',
    yieldLps: 11.4,
  },
  {
    id: 'AD-BY-009',
    name: 'Baynunah Ridge 09',
    zone: 'Central Al Dhafra',
    lat: 23.792,
    lng: 53.241,
    depthMBgl: 41.9,
    annualChangeM: 1.1,
    salinityPpm: 3890,
    salinityTrend: 'rising',
    ph: 7.3,
    tempC: 30.6,
    status: 'watch',
    riskLevel: 'high',
    lastUpdated: 'Demo snapshot · 27m ago',
    formation: 'Baynunah Clastic Horizon',
    yieldLps: 6.9,
  },
  {
    id: 'AD-MZ-042',
    name: 'Hameem Corridor 42',
    zone: 'Liwa Basin',
    lat: 23.432,
    lng: 54.281,
    depthMBgl: 36.8,
    annualChangeM: 0.25,
    salinityPpm: 2490,
    salinityTrend: 'stable',
    ph: 7.5,
    tempC: 30.9,
    status: 'nominal',
    riskLevel: 'low',
    lastUpdated: 'Demo snapshot · 35m ago',
    formation: 'Freshwater Lens Margin',
    yieldLps: 10.1,
  },
  {
    id: 'AD-DH-055',
    name: 'Habshan Perimeter 55',
    zone: 'Central Al Dhafra',
    lat: 23.861,
    lng: 53.635,
    depthMBgl: 45.7,
    annualChangeM: 1.35,
    salinityPpm: 4780,
    salinityTrend: 'rising',
    ph: 7.1,
    tempC: 31.4,
    status: 'critical',
    riskLevel: 'critical',
    lastUpdated: 'Demo snapshot · 7m ago',
    formation: 'Fractured Carbonate / Alluvium',
    yieldLps: 5.2,
  },
];

export const DEMO_WASTE_SITES: WasteSite[] = [
  {
    id: 'WS-RW-01',
    name: 'Ruwais Industrial Containment Cell',
    type: 'Industrial Landfill',
    zone: 'Coastal Sabkha Belt',
    lat: 24.132,
    lng: 52.815,
    screeningScore: 84,
    riskLevel: 'critical',
    nearestWellId: 'AD-RW-022',
    distanceKm: 2.8,
    indicators: [
      { label: 'Proximity to Shallow Table', score: 91, weight: '30%', note: 'Water table at 14.8 m bgl inside sabkha belt.' },
      { label: 'Salinity / TDS Anomaly', score: 86, weight: '25%', note: '+18% TDS deviation above regional coastal baseline (demo).' },
      { label: 'Down-Gradient Well Alignment', score: 78, weight: '25%', note: 'AD-RW-022 lies along modeled coastal discharge corridor.' },
      { label: 'Surface Permeability Index', score: 74, weight: '20%', note: 'Moderate-high sand/carbonate infiltration potential.' },
    ],
    recommendation: 'Prioritize quarterly hydrocarbon & heavy-metal lab sampling at AD-RW-022 and inspect liner integrity logs.',
  },
  {
    id: 'WS-DH-02',
    name: 'Habshan Brine Evaporation Basin',
    type: 'Brine Evaporation Basin',
    zone: 'Central Al Dhafra',
    lat: 23.828,
    lng: 53.589,
    screeningScore: 76,
    riskLevel: 'high',
    nearestWellId: 'AD-DH-055',
    distanceKm: 3.4,
    indicators: [
      { label: 'Salinity / TDS Anomaly', score: 88, weight: '25%', note: 'Elevated chloride signature in adjacent synthetic series.' },
      { label: 'Hydraulic Gradient Exposure', score: 79, weight: '25%', note: 'Extraction cone around AD-DH-055 increases draw-in risk.' },
      { label: 'Liner Age Heuristic', score: 69, weight: '25%', note: 'Scheduled inspection interval flagged for review.' },
      { label: 'Surface Permeability Index', score: 64, weight: '25%', note: 'Caliche barrier partially discontinuous in transect model.' },
    ],
    recommendation: 'Install continuous EC (electrical conductivity) telemetry down-gradient and verify basin freeboard sensors.',
  },
  {
    id: 'WS-LW-03',
    name: 'Liwa Agricultural Return Zone',
    type: 'Agricultural Runoff Zone',
    zone: 'Liwa Basin',
    lat: 23.162,
    lng: 53.812,
    screeningScore: 68,
    riskLevel: 'high',
    nearestWellId: 'AD-LW-014',
    distanceKm: 4.1,
    indicators: [
      { label: 'Nitrate Proxy Index', score: 74, weight: '30%', note: 'Seasonal irrigation pulse correlates with elevated conductivity.' },
      { label: 'Extraction Pressure', score: 81, weight: '30%', note: 'High summer pumping lowers freshwater lens thickness.' },
      { label: 'Soil Drainage Rate', score: 63, weight: '20%', note: 'Aeolian dune sand promotes rapid vertical percolation.' },
      { label: 'Buffer Compliance', score: 49, weight: '20%', note: 'Partially overlaps advisory monitoring perimeter.' },
    ],
    recommendation: 'Promote precision drip-irrigation scheduling and run bi-annual nitrate/phosphate screening at AD-LW-014.',
  },
  {
    id: 'WS-MZ-04',
    name: 'Madinat Zayed Municipal Transfer Site',
    type: 'Municipal Waste Facility',
    zone: 'Central Al Dhafra',
    lat: 23.694,
    lng: 53.758,
    screeningScore: 46,
    riskLevel: 'moderate',
    nearestWellId: 'AD-MZ-007',
    distanceKm: 5.9,
    indicators: [
      { label: 'Proximity to Well', score: 52, weight: '30%', note: 'Outside immediate 5 km protection radius.' },
      { label: 'Salinity / TDS Anomaly', score: 44, weight: '25%', note: 'Slight seasonal drift within expected variance.' },
      { label: 'Down-Gradient Alignment', score: 48, weight: '25%', note: 'Oblique to dominant subsurface flow direction.' },
      { label: 'Containment Controls', score: 38, weight: '20%', note: 'Modern double-liner design assumed in demo profile.' },
    ],
    recommendation: 'Maintain standard semi-annual monitoring cadence and log leachate-well level ratios.',
  },
  {
    id: 'WS-MF-05',
    name: 'Al Mirfa Coastal Desal Brine Outfall',
    type: 'Brine Evaporation Basin',
    zone: 'Coastal Sabkha Belt',
    lat: 24.115,
    lng: 53.442,
    screeningScore: 58,
    riskLevel: 'moderate',
    nearestWellId: 'AD-MF-003',
    distanceKm: 4.7,
    indicators: [
      { label: 'Salinity / TDS Anomaly', score: 71, weight: '30%', note: 'Consistent with natural coastal seawater intrusion band.' },
      { label: 'Table Depth Sensitivity', score: 66, weight: '25%', note: 'Shallow sabkha horizon responds quickly to tide/extraction.' },
      { label: 'Historical Trend Slope', score: 51, weight: '25%', note: 'Gradual upward salinity trend over 36 demo months.' },
      { label: 'Surface Permeability', score: 42, weight: '20%', note: 'Low-permeability silt cap buffers direct vertical entry.' },
    ],
    recommendation: 'Correlate well EC spikes with tidal cycles to separate natural intrusion from industrial influence.',
  },
  {
    id: 'WS-GH-06',
    name: 'Ghayathi Compost & Green Waste Yard',
    type: 'Municipal Waste Facility',
    zone: 'Western Recharge Zone',
    lat: 23.875,
    lng: 52.862,
    screeningScore: 29,
    riskLevel: 'low',
    nearestWellId: 'AD-GH-019',
    distanceKm: 6.8,
    indicators: [
      { label: 'Proximity to Well', score: 26, weight: '30%', note: 'Adequate separation distance inside low-density corridor.' },
      { label: 'Salinity / TDS Anomaly', score: 31, weight: '25%', note: 'No anomalous drift observed in demo series.' },
      { label: 'Leachate Volume Risk', score: 32, weight: '25%', note: 'Arid climate limits runoff generation.' },
      { label: 'Soil Buffering', score: 28, weight: '20%', note: 'Thick unsaturated zone above 33 m water table.' },
    ],
    recommendation: 'Routine annual inspection sufficient unless site footprint expands.',
  },
];

export const DEMO_ZONES: AquiferZone[] = [
  {
    id: 'zone-liwa',
    name: 'Liwa Strategic Freshwater Lens',
    polygon: [
      [23.38, 53.55],
      [23.48, 54.35],
      [23.02, 54.28],
      [22.98, 53.48],
    ],
    status: 'protected',
    avgDepthMBgl: 43.0,
    avgSalinityPpm: 2963,
    areaKm2: 3420,
    description: 'Primary freshwater reserve supporting oasis ecology and strategic water security (demo boundary).',
  },
  {
    id: 'zone-central',
    name: 'Central Al Dhafra Transition Zone',
    polygon: [
      [23.95, 53.1],
      [23.96, 53.92],
      [23.52, 53.88],
      [23.55, 53.08],
    ],
    status: 'stressed',
    avgDepthMBgl: 42.4,
    avgSalinityPpm: 4117,
    areaKm2: 4180,
    description: 'Mixed agricultural and infrastructure corridor showing deepening drawdown trends in demo data.',
  },
  {
    id: 'zone-coastal',
    name: 'Coastal Sabkha Intrusion Belt',
    polygon: [
      [24.22, 52.52],
      [24.21, 53.62],
      [23.98, 53.61],
      [23.99, 52.54],
    ],
    status: 'monitoring',
    avgDepthMBgl: 17.0,
    avgSalinityPpm: 5980,
    areaKm2: 2640,
    description: 'Shallow saline belt sensitive to coastal brine movement and industrial containment.',
  },
];

export const DEMO_RAINFALL: RainfallPoint[] = [
  { month: 'Jan', rainfallMm: 11.4, rechargeIndex: 62, avgDepthMBgl: 34.4, avgSalinityPpm: 3820 },
  { month: 'Feb', rainfallMm: 14.8, rechargeIndex: 74, avgDepthMBgl: 34.1, avgSalinityPpm: 3790 },
  { month: 'Mar', rainfallMm: 8.2, rechargeIndex: 55, avgDepthMBgl: 34.2, avgSalinityPpm: 3810 },
  { month: 'Apr', rainfallMm: 3.1, rechargeIndex: 38, avgDepthMBgl: 34.5, avgSalinityPpm: 3855 },
  { month: 'May', rainfallMm: 0.4, rechargeIndex: 22, avgDepthMBgl: 34.9, avgSalinityPpm: 3910 },
  { month: 'Jun', rainfallMm: 0.0, rechargeIndex: 14, avgDepthMBgl: 35.4, avgSalinityPpm: 3960 },
  { month: 'Jul', rainfallMm: 0.2, rechargeIndex: 12, avgDepthMBgl: 35.8, avgSalinityPpm: 4015 },
  { month: 'Aug', rainfallMm: 0.5, rechargeIndex: 16, avgDepthMBgl: 36.1, avgSalinityPpm: 4040 },
  { month: 'Sep', rainfallMm: 0.1, rechargeIndex: 18, avgDepthMBgl: 36.0, avgSalinityPpm: 4020 },
  { month: 'Oct', rainfallMm: 1.9, rechargeIndex: 28, avgDepthMBgl: 35.7, avgSalinityPpm: 3975 },
  { month: 'Nov', rainfallMm: 5.6, rechargeIndex: 44, avgDepthMBgl: 35.4, avgSalinityPpm: 3930 },
  { month: 'Dec', rainfallMm: 9.8, rechargeIndex: 59, avgDepthMBgl: 35.1, avgSalinityPpm: 3885 },
];

export const DEMO_ALERTS: AlertItem[] = [
  {
    id: 'ALT-2026-01',
    title: 'Accelerated Water-Table Deepening',
    zone: 'Liwa Basin',
    wellId: 'AD-LW-014',
    severity: 'critical',
    timestamp: '2026-12-19 18:40 GST',
    summary: 'Demo signal indicates depth increased to 48.2 m bgl (+1.4 m/yr), exceeding the 1.0 m/yr advisory threshold.',
    metric: '48.2 m bgl · +1.4 m/yr',
    acknowledged: false,
  },
  {
    id: 'ALT-2026-02',
    title: 'Coastal Salinity Spike Detected',
    zone: 'Coastal Sabkha Belt',
    wellId: 'AD-RW-022',
    severity: 'critical',
    timestamp: '2026-12-19 17:15 GST',
    summary: 'TDS reading reached 6,840 ppm in the synthetic series near Ruwais Industrial Containment Cell.',
    metric: '6,840 ppm TDS',
    acknowledged: false,
  },
  {
    id: 'ALT-2026-03',
    title: 'Priority Screening Escalation',
    zone: 'Central Al Dhafra',
    wellId: 'AD-DH-055',
    severity: 'warning',
    timestamp: '2026-12-19 14:22 GST',
    summary: 'Habshan Brine Evaporation Basin composite risk score crossed 75/100; lab verification advised.',
    metric: 'Score 76 / 100',
    acknowledged: false,
  },
  {
    id: 'ALT-2026-04',
    title: 'Seasonal Recharge Window Open',
    zone: 'Western Recharge Zone',
    wellId: 'AD-GH-019',
    severity: 'info',
    timestamp: '2026-12-18 09:05 GST',
    summary: 'Winter rainfall pulse (9.8 mm Dec demo avg) supports shallow percolation monitoring at Ghayathi.',
    metric: '+14% recharge idx',
    acknowledged: true,
  },
];

export const DEMO_REPORTS: ReportSummary[] = [
  {
    id: 'RPT-2026-12',
    title: 'Al Dhafra Groundwater Intelligence Brief — Dec 2026',
    period: 'Dec 2026 (Demo)',
    category: 'Monthly Assessment',
    status: 'Ready',
    pages: 14,
    generatedAt: '2026-12-19 16:00 GST',
    summary: 'Comprehensive overview across 10 representative monitoring wells, 3 aquifer zones, and 6 contamination screening sites.',
    highlights: [
      '3 wells in critical threshold requiring priority monitoring (AD-LW-014, AD-RW-022, AD-DH-055).',
      'Mean groundwater depth deepened by +0.72 m/yr across the synthetic baseline.',
      'Liwa East Reserve remains stable with declining salinity trend (-2.1% YoY demo).',
    ],
  },
  {
    id: 'RPT-2026-CS4',
    title: 'Waste-Site Proximity & Contamination Screening Matrix',
    period: 'Q4 2026 (Demo)',
    category: 'Contamination Screening',
    status: 'Ready',
    pages: 9,
    generatedAt: '2026-12-15 11:30 GST',
    summary: 'Multi-factor heuristic scoring of containment cells, brine basins, and runoff corridors relative to down-gradient wells.',
    highlights: [
      'Ruwais Industrial Containment Cell scored 84/100 (Critical priority).',
      'Explainable 4-factor weighting highlights proximity to shallow coastal water tables.',
      'Recommended quarterly targeted lab sampling rather than broad unprioritized sweeps.',
    ],
  },
  {
    id: 'RPT-2026-SB2',
    title: 'Salinity & Coastal Intrusion Trend Report',
    period: 'H2 2026 (Demo)',
    category: 'Salinity Brief',
    status: 'Ready',
    pages: 11,
    generatedAt: '2026-12-08 08:45 GST',
    summary: 'Evaluation of TDS drift along the Coastal Sabkha Belt versus interior freshwater lenses.',
    highlights: [
      'Coastal wells average 5,980 ppm TDS vs 2,963 ppm inside Liwa Strategic Lens.',
      'Dry summer months (Jun–Aug) align with peak extraction and salinity elevation.',
    ],
  },
  {
    id: 'RPT-2027-F1',
    title: '12-Month Drawdown Forecast Bulletin (2027 Horizon)',
    period: 'Jan–Dec 2027 (Demo)',
    category: 'Forecast Bulletin',
    status: 'Draft',
    pages: 7,
    generatedAt: '2026-12-19 18:10 GST',
    summary: 'Projected metres below ground level (m bgl) with uncertainty bands for decision-support planning.',
    highlights: [
      'Baseline projection expects +0.9 m to +1.5 m deeper water table in stressed central wells.',
      'Demand reduction of 15% could meaningfully flatten drawdown slope in heuristic scenarios.',
    ],
  },
];

export const DEMO_DASHBOARD: DashboardPayload = {
  isDemo: true,
  lastSynced: '2026-12-19T19:00:00+04:00',
  region: 'Al Dhafra, Abu Dhabi, UAE',
  metrics: {
    totalWells: DEMO_WELLS.length,
    criticalWells: DEMO_WELLS.filter((w) => w.status === 'critical').length,
    watchWells: DEMO_WELLS.filter((w) => w.status === 'watch').length,
    screeningSites: DEMO_WASTE_SITES.length,
    avgDepthMBgl: Number(
      (DEMO_WELLS.reduce((s, w) => s + (w.depthMBgl ?? 0), 0) / DEMO_WELLS.length).toFixed(1),
    ),
    avgSalinityPpm: Math.round(
      DEMO_WELLS.reduce((s, w) => s + (w.salinityPpm ?? 0), 0) / DEMO_WELLS.length,
    ),
    annualRainfallMm: Number(
      DEMO_RAINFALL.reduce((s, r) => s + (r.rainfallMm ?? 0), 0).toFixed(1),
    ),
    activeAlerts: DEMO_ALERTS.filter((a) => !a.acknowledged).length,
  },
  wells: DEMO_WELLS,
  wasteSites: DEMO_WASTE_SITES,
  zones: DEMO_ZONES,
  rainfallTrend: DEMO_RAINFALL,
  alerts: DEMO_ALERTS,
  reports: DEMO_REPORTS,
};

const MONTHS_HIST = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FUTURE_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  'Jan+1', 'Feb+1', 'Mar+1', 'Apr+1', 'May+1', 'Jun+1',
  'Jul+1', 'Aug+1', 'Sep+1', 'Oct+1', 'Nov+1', 'Dec+1',
];

export function generateDemoForecast(well: WellSite, horizonMonths: 6 | 12 | 24): ForecastPoint[] {
  const startDepth = well.depthMBgl ?? 35.0;
  const annualChange = well.annualChangeM ?? 0.5;
  const monthlySlope = annualChange / 12;
  const hist: ForecastPoint[] = MONTHS_HIST.map((month, idx) => {
    const seasonal = Math.sin((idx + 6) * 0.55) * 0.32;
    const val = Number((startDepth - (MONTHS_HIST.length - 1 - idx) * monthlySlope + seasonal).toFixed(2));
    return {
      month,
      historical: val,
      projected: idx === MONTHS_HIST.length - 1 ? val : undefined,
      upper: idx === MONTHS_HIST.length - 1 ? val : undefined,
      lower: idx === MONTHS_HIST.length - 1 ? val : undefined,
      baseline: val,
    };
  });

  const proj: ForecastPoint[] = [];
  for (let i = 0; i < horizonMonths; i++) {
    const seasonal = Math.sin((i + 1) * 0.52) * 0.36;
    const drift = (i + 1) * monthlySlope;
    const center = Number((startDepth + drift + seasonal).toFixed(2));
    const uncertainty = Number((0.28 + i * 0.085 + (well.riskLevel === 'critical' ? 0.14 : 0)).toFixed(2));
    proj.push({
      month: FUTURE_MONTHS[i],
      projected: center,
      upper: Number((center + uncertainty).toFixed(2)),
      lower: Number((center - uncertainty).toFixed(2)),
      baseline: Number((startDepth + (i + 1) * (monthlySlope * 0.72)).toFixed(2)),
    });
  }

  return [...hist, ...proj];
}

export function generateDemoSimulation(params: SimulationParams): SimulationResultPoint[] {
  const well = DEMO_WELLS.find((w) => w.id === params.well_id);
  const baseDepth = well?.depthMBgl ?? DEMO_DASHBOARD.metrics.avgDepthMBgl ?? 35.2;
  const baseSalinity = well?.salinityPpm ?? DEMO_DASHBOARD.metrics.avgSalinityPpm ?? 3932;
  const steps = Math.max(4, Math.min(12, Math.round(params.horizon_days / 30) || 4));
  const horizonYears = params.horizon_days / 365;

  // Heuristic demonstration model (explicitly NOT a calibrated hydrogeological model)
  const netStress =
    params.extraction_change_pct * 0.045 +
    params.demand_change_pct * 0.032 -
    params.rainfall_change_pct * 0.028;

  const salinityFactor =
    1 +
    params.salinity_change_pct / 100 +
    params.extraction_change_pct * 0.0022 -
    params.rainfall_change_pct * 0.0014;

  return Array.from({ length: steps }, (_, idx) => {
    const progress = (idx + 1) / steps;
    const day = Math.round(params.horizon_days * progress);
    const seasonal = Math.sin((idx + 2) * 0.52) * 0.25;
    const baselineDepth = Number((baseDepth + progress * 0.72 * horizonYears + seasonal).toFixed(2));
    const simulatedDepth = Number(Math.max(5, baselineDepth + progress * netStress * horizonYears).toFixed(2));

    const baselineSalinity = Math.round(baseSalinity + progress * 95 * horizonYears + seasonal * 40);
    const simulatedSalinity = Math.max(
      800,
      Math.round(baselineSalinity * (1 + (salinityFactor - 1) * (0.35 + progress * 0.65))),
    );

    return {
      month: `D${day}`,
      baselineDepth,
      simulatedDepth,
      baselineSalinity,
      simulatedSalinity,
    };
  });
}

export function generateLocalAssistantReply(prompt: string): { text: string; sources: string[] } {
  const q = prompt.toLowerCase();

  if (q.includes('summar') || q.includes('condition') || q.includes('overview')) {
    return {
      text:
        'In the current Al Dhafra demonstration dataset, 10 representative monitoring wells show an average water-table depth of 35.2 m bgl and average salinity of 3,932 mg/L TDS. Three wells are flagged Critical — Liwa Crescent Deep 14 (48.2 m bgl, +1.4 m/yr), Ruwais Coastal Buffer 22 (6,840 mg/L TDS), and Habshan Perimeter 55 (45.7 m bgl). The Liwa East Reserve remains the healthiest freshwater lens at 2,150 mg/L TDS. Reminder: these figures are SIMULATED demonstration signals.',
      sources: ['DEMO_WELLS (10 stations)', 'DEMO_ALERTS (4 events)', 'Al Dhafra Regional Snapshot'],
    };
  }

  if (q.includes('priority') || q.includes('critical') || q.includes('which well')) {
    return {
      text:
        'Three wells require immediate priority monitoring based on combined depth-change and salinity screening: 1) AD-LW-014 (Liwa Crescent Deep 14) for rapid deepening (+1.4 m/yr) near an agricultural return zone; 2) AD-RW-022 (Ruwais Coastal Buffer 22) for elevated 6,840 mg/L TDS just 2.8 km from the Ruwais Industrial Containment Cell (score 84/100); and 3) AD-DH-055 (Habshan Perimeter 55) near the brine evaporation basin (score 76/100). Recommended action: verify electrical conductivity telemetry and schedule targeted lab sampling.',
      sources: ['Contamination Screening Matrix', 'AD-LW-014 / AD-RW-022 / AD-DH-055'],
    };
  }

  if (q.includes('salinity') || q.includes('tds') || q.includes('salt')) {
    return {
      text:
        'Salinity across Al Dhafra follows a sharp coast-to-interior gradient in our demonstration series. The Coastal Sabkha Belt averages 5,980 mg/L TDS due to shallow water tables (14–19 m bgl) and seawater/brine proximity, while the Central Transition Zone averages 4,117 mg/L and the Liwa Freshwater Lens remains significantly fresher (2,150–2,490 mg/L on the eastern reserve). Summer peaks (June–August) coincide with lower rainfall recharge and higher extraction.',
      sources: ['Coastal Sabkha Belt Telemetry', 'DEMO_RAINFALL 12-Month Series'],
    };
  }

  if (q.includes('extract') || q.includes('pumping') || q.includes('what happens') || q.includes('simulat')) {
    return {
      text:
        'Under the What-If heuristic model, increasing groundwater extraction by +25% while keeping rainfall unchanged pushes the projected 12-month water table approximately +1.1 m deeper (remember: higher metres below ground level means a deeper, depleted water table) and nudges salinity upward by roughly +5–6% as deeper saline water is drawn upward. Pair extraction cuts with demand management inside the What-If Simulator to inspect mitigation pathways.',
      sources: ['What-If Heuristic Engine (Demo)', '12-Month Drawdown Projection'],
    };
  }

  if (q.includes('contaminat') || q.includes('waste') || q.includes('plume')) {
    return {
      text:
        'Screening ranks 6 sites across Al Dhafra using four explainable factors: proximity to shallow water tables, salinity/TDS anomaly, down-gradient well alignment, and surface permeability. The highest-priority site is Ruwais Industrial Containment Cell (84/100, Critical), followed by Habshan Brine Evaporation Basin (76/100, High) and Liwa Agricultural Return Zone (68/100, High). Use the Contamination Intelligence tab to inspect full factor weights and field recommendations.',
      sources: ['WS-RW-01 / WS-DH-02 / WS-LW-03', 'Screening Factor Breakdown'],
    };
  }

  return {
    text:
      `Here is a demonstration environmental briefing for "${prompt}": Across Al Dhafra's synthetic monitoring grid, mean groundwater depth sits at 35.2 m bgl with 3 critical alerts active. You can drill deeper into specific wells in the Forecasting Lab, test extraction or rainfall shifts inside the What-If Simulator, or inspect site risk scores in Contamination Intelligence. Connect your secure server-side proxy in .env to route queries to the live AQUIFER AI backend.`,
    sources: ['AQUIFER AI Demo Knowledge Layer'],
  };
}
