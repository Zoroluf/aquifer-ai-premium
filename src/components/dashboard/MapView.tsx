import { useCallback, useEffect, useMemo, useState } from 'react';
import { GeoJSON, MapContainer, Polygon, Popup, TileLayer, Marker } from 'react-leaflet';
import type { GeoJsonObject } from 'geojson';
import L from 'leaflet';
import { Layers, Filter, Droplets, Factory, Compass } from 'lucide-react';
import { fetchMapData } from '../../services/api';
import { DataStatusPill } from '../common/DataStatusPill';
import { ErrorState } from '../common/ErrorState';
import { LoadingState } from '../common/LoadingState';
import { cn, escapeHtml, formatNumber, formatSigned, getRiskColors } from '../../utils/cn';
import type { AquiferZone, GeoJsonFeatureCollection, WasteSite, WellSite } from '../../types/aquifer';

interface MapViewProps {
  wells: WellSite[];
  wasteSites: WasteSite[];
  zones: AquiferZone[];
}

function createWellIcon(color: string, critical: boolean) {
  return L.divIcon({
    className: '',
    html: `<div class="${critical ? 'well-marker-pulse' : ''}" style="color:${color};width:18px;height:18px;">
      <span style="display:block;width:12px;height:12px;border-radius:9999px;background:${color};border:2px solid #02060d;box-shadow:0 0 14px ${color};"></span>
    </div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

function createWasteIcon(color: string) {
  return L.divIcon({
    className: '',
    html: `<div style="width:16px;height:16px;transform:rotate(45deg);background:${color};border:2px solid #02060d;box-shadow:0 0 14px ${color};border-radius:3px;"></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
}

export function MapView({
  wells: initialWells,
  wasteSites: initialWasteSites,
  zones: initialZones,
}: MapViewProps) {
  const [wells, setWells] = useState<WellSite[]>(initialWells);
  const [wasteSites, setWasteSites] = useState<WasteSite[]>(initialWasteSites);
  const [zones, setZones] = useState<AquiferZone[]>(initialZones);
  const [geoJson, setGeoJson] = useState<GeoJsonFeatureCollection | undefined>();
  const [loading, setLoading] = useState(true);
  const [isDemo, setIsDemo] = useState(false);
  const [apiError, setApiError] = useState<string | undefined>();

  const [showWells, setShowWells] = useState(true);
  const [showWaste, setShowWaste] = useState(true);
  const [showZones, setShowZones] = useState(true);
  const [showGeoJson, setShowGeoJson] = useState(true);
  const [riskFilter, setRiskFilter] = useState<'all' | 'critical' | 'high' | 'moderate' | 'low'>('all');
  const [selectedZone, setSelectedZone] = useState<string>('all');

  const loadMap = useCallback(async () => {
    setLoading(true);
    setApiError(undefined);
    const res = await fetchMapData();
    if (res.data) {
      setWells(res.data.wells);
      setWasteSites(res.data.wasteSites);
      setZones(res.data.zones);
      setGeoJson(res.data.geoJson);
    } else {
      setWells([]);
      setWasteSites([]);
      setZones([]);
      setGeoJson(undefined);
    }
    setIsDemo(res.isDemo);
    setApiError(res.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadMap();
  }, [loadMap]);

  const filteredWells = useMemo(
    () =>
      wells.filter((w) => {
        const matchRisk = riskFilter === 'all' || w.riskLevel === riskFilter;
        const matchZone = selectedZone === 'all' || w.zone === selectedZone;
        return matchRisk && matchZone;
      }),
    [wells, riskFilter, selectedZone],
  );

  // Only plot waste sites that have valid non-missing coordinates (never Null Island 0,0)
  const filteredWaste = useMemo(
    () =>
      wasteSites.filter((s) => {
        const hasCoords = s.lat !== undefined && s.lng !== undefined && Number.isFinite(s.lat) && Number.isFinite(s.lng);
        const matchRisk = riskFilter === 'all' || s.riskLevel === riskFilter;
        const matchZone = selectedZone === 'all' || s.zone === selectedZone;
        return hasCoords && matchRisk && matchZone;
      }),
    [wasteSites, riskFilter, selectedZone],
  );

  const zoneOptions = useMemo(() => {
    const names = new Set<string>();
    wells.forEach((w) => w.zone && names.add(w.zone));
    wasteSites.forEach((s) => s.zone && names.add(s.zone));
    zones.forEach((z) => z.name && names.add(z.name));
    return ['all', ...Array.from(names)];
  }, [wells, wasteSites, zones]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="eyebrow mb-1.5">Spatial Telemetry · React Leaflet</p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ice">
            Al Dhafra Groundwater Map
          </h1>
          <p className="mt-1 text-sm text-mist">
            Interactive monitoring wells, waste-site screening locations, and aquifer zone boundaries.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowWells((v) => !v)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-[10px] tracking-[0.14em] uppercase transition',
              showWells
                ? 'border-cyanElectric/50 bg-cyanElectric/15 text-cyanElectric'
                : 'border-white/10 text-mist',
            )}
          >
            <Droplets className="h-3.5 w-3.5" /> Wells ({filteredWells.length})
          </button>
          <button
            onClick={() => setShowWaste((v) => !v)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-[10px] tracking-[0.14em] uppercase transition',
              showWaste
                ? 'border-rose-400/50 bg-rose-500/15 text-rose-200'
                : 'border-white/10 text-mist',
            )}
          >
            <Factory className="h-3.5 w-3.5" /> Waste Sites ({filteredWaste.length})
          </button>
          {zones.length > 0 && (
            <button
              onClick={() => setShowZones((v) => !v)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-[10px] tracking-[0.14em] uppercase transition',
                showZones
                  ? 'border-emeraldGlow/50 bg-emerald-500/15 text-emerald-200'
                  : 'border-white/10 text-mist',
              )}
            >
              <Layers className="h-3.5 w-3.5" /> Zones ({zones.length})
            </button>
          )}
          {geoJson && geoJson.features.length > 0 && (
            <button
              onClick={() => setShowGeoJson((v) => !v)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-[10px] tracking-[0.14em] uppercase transition',
                showGeoJson
                  ? 'border-cyanElectric/50 bg-cyanElectric/15 text-cyanElectric'
                  : 'border-white/10 text-mist',
              )}
            >
              GeoJSON ({geoJson.features.length})
            </button>
          )}
        </div>
      </div>

      <DataStatusPill
        isDemo={isDemo}
        error={apiError}
        endpointLabel="GET /map"
        onRetry={() => void loadMap()}
      />

      {apiError ? (
        <ErrorState
          title="Live Map Data Unavailable"
          message={apiError}
          onRetry={() => void loadMap()}
        />
      ) : (
        <>
          <div className="glass-panel flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.16em] text-dim uppercase">
                <Filter className="h-3.5 w-3.5" /> Risk:
              </span>
              {(['all', 'critical', 'high', 'moderate', 'low'] as const).map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setRiskFilter(lvl)}
                  className={cn(
                    'rounded-full border px-3 py-1 font-mono text-[10px] uppercase transition',
                    riskFilter === lvl
                      ? 'border-cyanElectric/50 bg-cyanElectric/15 text-cyanElectric'
                      : 'border-white/10 text-mist hover:text-ice',
                  )}
                >
                  {lvl}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-dim" />
              <select
                value={selectedZone}
                onChange={(e) => setSelectedZone(e.target.value)}
                aria-label="Filter by aquifer zone"
                className="rounded-xl border border-white/15 bg-midnight/90 px-3 py-1.5 text-xs text-ice outline-none focus:border-cyanElectric"
              >
                {zoneOptions.map((z) => (
                  <option key={z} value={z}>
                    {z === 'all' ? 'All Al Dhafra Zones' : z}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="relative h-[560px] w-full overflow-hidden rounded-3xl border border-white/15 shadow-2xl">
            {loading && (
              <div className="absolute inset-0 z-[500] flex items-center justify-center bg-midnight/70 backdrop-blur-sm">
                <LoadingState label="Loading /map GeoJSON layers..." />
              </div>
            )}
            <MapContainer
              center={[23.66, 53.35]}
              zoom={8}
              scrollWheelZoom
              className="h-full w-full"
            >
              <TileLayer
                attribution='&copy; Esri &mdash; Esri, DeLorme, NAVTEQ'
                url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}"
              />
              <TileLayer
                url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}"
                opacity={0.78}
              />

              {showGeoJson && geoJson && geoJson.features.length > 0 && (
                <GeoJSON
                  key={`gj-${geoJson.features.length}-${isDemo ? 'demo' : 'live'}`}
                  data={geoJson as unknown as GeoJsonObject}
                  style={() => ({
                    color: '#22d3ee',
                    weight: 1.5,
                    fillColor: '#14b8a6',
                    fillOpacity: 0.12,
                  })}
                  onEachFeature={(feature, layer) => {
                    const props = feature.properties as Record<string, unknown> | null | undefined;
                    if (!props) return;
                    const label = escapeHtml(String(props.name ?? props.title ?? props.id ?? 'GeoJSON Feature'));
                    const detail = props.zone ? ` · ${escapeHtml(String(props.zone))}` : '';
                    layer.bindPopup(`<div class="font-sans text-xs"><strong>${label}</strong>${detail}</div>`);
                  }}
                />
              )}

              {showZones &&
                zones.map((zone) => {
                  const color =
                    zone.status === 'protected'
                      ? '#10b981'
                      : zone.status === 'stressed'
                      ? '#f59e0b'
                      : '#22d3ee';
                  return (
                    <Polygon
                      key={zone.id}
                      positions={zone.polygon}
                      pathOptions={{
                        color,
                        weight: 1.5,
                        dashArray: '5 5',
                        fillColor: color,
                        fillOpacity: 0.11,
                      }}
                    >
                      <Popup>
                        <div className="min-w-[220px] space-y-1.5">
                          <div className="font-mono text-[10px] tracking-wider uppercase text-cyanElectric">
                            Aquifer Zone · {zone.status}
                          </div>
                          <h3 className="font-display text-base font-medium text-ice">{zone.name}</h3>
                          {zone.description && <p className="text-xs text-mist leading-relaxed">{zone.description}</p>}
                          <div className="grid grid-cols-2 gap-2 border-t border-white/10 pt-2 font-mono text-[10px]">
                            <div>
                              <span className="text-dim">Avg Depth:</span>{' '}
                              {zone.avgDepthMBgl !== undefined ? `${zone.avgDepthMBgl} m bgl` : '—'}
                            </div>
                            <div>
                              <span className="text-dim">Avg TDS:</span>{' '}
                              {zone.avgSalinityPpm !== undefined ? `${formatNumber(zone.avgSalinityPpm)} mg/L` : '—'}
                            </div>
                          </div>
                        </div>
                      </Popup>
                    </Polygon>
                  );
                })}

              {showWells &&
                filteredWells.map((well) => {
                  const rc = getRiskColors(well.riskLevel);
                  return (
                    <Marker
                      key={well.id}
                      position={[well.lat, well.lng]}
                      icon={createWellIcon(rc.dot, well.status === 'critical')}
                    >
                      <Popup>
                        <div className="min-w-[230px] space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[10px] text-cyanElectric">{well.id}</span>
                            <span
                              className={`rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase ${rc.bg} ${rc.border} ${rc.text}`}
                            >
                              {well.status}
                            </span>
                          </div>
                          <h3 className="font-display text-base font-medium text-ice">{well.name}</h3>
                          <p className="text-[11px] text-mist">{well.formation}</p>
                          <div className="grid grid-cols-2 gap-2 border-t border-white/10 pt-2 font-mono text-[11px]">
                            <div>
                              <div className="text-[9px] text-dim uppercase">Depth</div>
                              <div className="text-ice">
                                {well.depthMBgl !== undefined ? `${well.depthMBgl.toFixed(1)} m bgl` : '—'}
                              </div>
                            </div>
                            <div>
                              <div className="text-[9px] text-dim uppercase">Salinity</div>
                              <div className="text-ice">
                                {well.salinityPpm !== undefined ? `${formatNumber(well.salinityPpm)} mg/L` : '—'}
                              </div>
                            </div>
                            <div>
                              <div className="text-[9px] text-dim uppercase">Trend (+ = deeper)</div>
                              <div className="text-amber-200">
                                {formatSigned(well.annualChangeM, 2, 'm/yr')}
                              </div>
                            </div>
                            <div>
                              <div className="text-[9px] text-dim uppercase">pH / Temp</div>
                              <div className="text-ice">
                                {well.ph !== undefined ? well.ph : '—'} · {well.tempC !== undefined ? `${well.tempC}°C` : '—'}
                              </div>
                            </div>
                          </div>
                          <div className="font-mono text-[9px] text-dim">
                            {well.lastUpdated}{well.dataStatus ? ` · ${well.dataStatus}` : ''}
                          </div>
                        </div>
                      </Popup>
                    </Marker>
                  );
                })}

              {showWaste &&
                filteredWaste.map((site) => {
                  const rc = getRiskColors(site.riskLevel);
                  return (
                    <Marker
                      key={site.id}
                      position={[site.lat!, site.lng!]}
                      icon={createWasteIcon(rc.dot)}
                    >
                      <Popup>
                        <div className="min-w-[235px] space-y-2">
                          <div className="font-mono text-[10px] tracking-wider text-rose-300 uppercase">
                            Preliminary Screening · {site.type}
                          </div>
                          <h3 className="font-display text-base font-medium text-ice">{site.name}</h3>
                          <div className="flex items-center justify-between border-t border-white/10 pt-2 font-mono text-[11px]">
                            <span>
                              Score: {site.screeningScore !== undefined ? `${site.screeningScore}/100` : '—'}
                            </span>
                            <span className={rc.text}>{(site.riskLevel ?? 'unknown').toUpperCase()}</span>
                          </div>
                          <p className="text-[11px] text-mist">
                            Nearest well: <span className="font-mono text-ice">{site.nearestWellId}</span>{' '}
                            ({site.distanceKm !== undefined ? `${site.distanceKm} km` : 'distance unavailable'})
                          </p>
                          {site.recommendation && (
                            <p className="text-[11px] leading-relaxed text-teal-100/90">
                              {site.recommendation}
                            </p>
                          )}
                          <p className="font-mono text-[9px] text-amber-200/80">
                            Potential vulnerability screening — not confirmed contamination.
                          </p>
                        </div>
                      </Popup>
                    </Marker>
                  );
                })}
            </MapContainer>

            <div className="glass-panel pointer-events-auto absolute bottom-5 left-5 z-[400] rounded-2xl p-4 text-[11px]">
              <div className="mb-2 font-mono text-[9px] tracking-[0.2em] text-mist uppercase">
                Map Legend {isDemo ? '(Simulated)' : '(Live Backend)'}
              </div>
              <div className="space-y-1.5 text-mist">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400 shadow-[0_0_8px_#f43f5e]" />
                  Critical Monitoring Well
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  Watch / Elevated Salinity Well
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  Nominal Well
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rotate-45 rounded-[2px] bg-rose-400" />
                  Waste / Screening Site (Unconfirmed)
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
