import 'leaflet/dist/leaflet.css';
import { useEffect, useMemo, useState } from 'react';
import {
  CircleMarker,
  GeoJSON,
  MapContainer,
  Popup,
  TileLayer,
  Tooltip as LeafletTooltip,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import { AlertTriangle, Compass, Layers, Loader2, Minus, Navigation, Plus } from 'lucide-react';
import { mapService } from '../../services/mapService';
import { getRiskStyle } from '../../utils/riskHelpers';

const CHENNAI_VIEWPORT_CENTER = [13.0827, 80.2707];

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const BASEMAPS = {
  satellite: {
    label: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri World Imagery',
  },
  voyager: {
    label: 'Map',
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap &copy; CARTO',
  },
  osm: {
    label: 'Streets',
    url:
      import.meta.env.VITE_MAP_TILE_URL ||
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  },
  dark: {
    label: 'Night',
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap &copy; CARTO',
  },
};

// Demo placeholder viewport pins strictly retained as labeled synthetic fallback (`is_mock: true`)
const DEMO_VIEWPORT_MARKERS = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    label: 'North Chennai Reference (Mock Placeholder)',
    coords: [13.128, 80.285],
    groundwater: 0.45,
    scarcity: 0.42,
    flooding: 0.64,
    contamination: 0.51,
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    label: 'Central Chennai Reference (Mock Placeholder)',
    coords: [13.052, 80.25],
    groundwater: 0.58,
    scarcity: 0.51,
    flooding: 0.42,
    contamination: 0.36,
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    label: 'Adyar Basin Reference (Mock Placeholder)',
    coords: [13.005, 80.256],
    groundwater: 0.41,
    scarcity: 0.22,
    flooding: 0.54,
    contamination: 0.38,
  },
  {
    id: '11111111-1111-4111-8111-111111111104',
    label: 'South Coastal Reference (Mock Placeholder)',
    coords: [12.912, 80.228],
    groundwater: 0.49,
    scarcity: 0.44,
    flooding: 0.78,
    contamination: 0.46,
  },
];

function MapLifecycleAndTelemetry({ onTelemetryChange }) {
  const map = useMap();

  useEffect(() => {
    const refreshSize = () => map?.invalidateSize?.();
    const timer = setTimeout(refreshSize, 120);
    window.addEventListener('resize', refreshSize);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', refreshSize);
    };
  }, [map]);

  useMapEvents({
    mousemove(e) {
      onTelemetryChange?.({
        lat: e.latlng.lat.toFixed(4),
        lng: e.latlng.lng.toFixed(4),
        zoom: map.getZoom(),
      });
    },
    zoomend() {
      onTelemetryChange?.((prev) => ({
        ...prev,
        zoom: map.getZoom(),
      }));
    },
  });

  return null;
}

function MapViewportControls() {
  const map = useMap();

  return (
    <div className="pointer-events-auto absolute right-3 top-3 z-[400] flex flex-col overflow-hidden rounded border border-white/15 bg-[#071326]/90 shadow-lg backdrop-blur-md">
      <button
        type="button"
        onClick={() => map.zoomIn()}
        aria-label="Zoom in map"
        className="p-2 text-[#E2ECFA] transition-colors hover:bg-[#12284A] hover:text-[#28D7FF]"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={() => map.zoomOut()}
        aria-label="Zoom out map"
        className="border-t border-white/10 p-2 text-[#E2ECFA] transition-colors hover:bg-[#12284A] hover:text-[#28D7FF]"
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={() => map.setView(CHENNAI_VIEWPORT_CENTER, 11)}
        aria-label="Reset Chennai viewport"
        title="Reset Chennai viewport"
        className="border-t border-white/10 p-2 text-[#E2ECFA] transition-colors hover:bg-[#12284A] hover:text-[#28D7FF]"
      >
        <Compass className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export default function ChennaiRiskMap({
  activeModule = 'groundwater',
  locationType = 'all',
  parentId = '',
  heightPx = 420,
  heightClass = '',
  selectedLocation,
  onSelectLocationId,
  interactive = true,
  allowDataModeSwitch = true,
}) {
  const [basemap, setBasemap] = useState('satellite');
  const [tileErrorCount, setTileErrorCount] = useState(0);
  const [forceDemoFallback, setForceDemoFallback] = useState(false);
  const [loadingLayer, setLoadingLayer] = useState(false);
  const [layerResponse, setLayerResponse] = useState(null);
  const [telemetry, setTelemetry] = useState({
    lat: CHENNAI_VIEWPORT_CENTER[0].toFixed(4),
    lng: CHENNAI_VIEWPORT_CENTER[1].toFixed(4),
    zoom: 11,
  });

  const normalizedModule = [
    'groundwater',
    'scarcity',
    'flooding',
    'contamination',
    'hotspots',
    'rivers',
    'gwr_blocks',
  ].includes(activeModule)
    ? activeModule
    : 'groundwater';

  useEffect(() => {
    let cancelled = false;
    if (forceDemoFallback) {
      setLayerResponse(null);
      return undefined;
    }
    setLoadingLayer(true);
    mapService
      .getRiskMapLayer({ module: normalizedModule, locationType, parentId })
      .then((res) => {
        if (!cancelled) {
          setLayerResponse(res);
          setLoadingLayer(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoadingLayer(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [normalizedModule, locationType, parentId, forceDemoFallback]);

  const realFeatures = useMemo(
    () => (layerResponse && !layerResponse.is_mock ? layerResponse.features || [] : []),
    [layerResponse]
  );

  const shapeFeatures = useMemo(
    () =>
      realFeatures.filter((f) =>
        ['Polygon', 'MultiPolygon', 'LineString', 'MultiLineString'].includes(f?.geometry?.type)
      ),
    [realFeatures]
  );

  const pointFeatures = useMemo(
    () => realFeatures.filter((f) => f?.geometry?.type === 'Point'),
    [realFeatures]
  );

  const showingRealData = !forceDemoFallback && realFeatures.length > 0;
  const activeTile = BASEMAPS[basemap] || BASEMAPS.satellite;
  const moduleKey = ['groundwater', 'scarcity', 'flooding', 'contamination'].includes(
    normalizedModule
  )
    ? normalizedModule
    : 'groundwater';

  const firstRealProps = realFeatures[0]?.properties || {};
  const realSourceSummary = firstRealProps.dataset_source || 'Verified PostGIS Dataset';
  const realDateSummary = firstRealProps.dataset_date || 'Archived';
  const realResSummary = firstRealProps.analysis_resolution || firstRealProps.spatial_resolution || locationType;

  return (
    <div className="relative overflow-hidden rounded border border-white/15 bg-[#071326] shadow-2xl">
      <div
        className={`w-full ${heightClass}`}
        style={{ height: `${heightPx}px`, minHeight: `${Math.min(heightPx, 240)}px` }}
      >
        <MapContainer
          center={CHENNAI_VIEWPORT_CENTER}
          zoom={11}
          zoomControl={false}
          scrollWheelZoom={interactive}
          dragging={interactive}
          style={{ height: '100%', width: '100%' }}
        >
          <MapLifecycleAndTelemetry onTelemetryChange={setTelemetry} />
          <TileLayer
            attribution={activeTile.attribution}
            url={activeTile.url}
            eventHandlers={{
              tileerror: () => setTileErrorCount((c) => c + 1),
              load: () => setTileErrorCount(0),
            }}
          />

          {/* Real Verified GeoJSON Polygons & Rivers from PostGIS */}
          {showingRealData && shapeFeatures.length > 0 && (
            <GeoJSON
              key={`${normalizedModule}-${locationType}-${parentId}-${shapeFeatures.length}`}
              data={{ type: 'FeatureCollection', features: shapeFeatures }}
              style={(feature) => {
                if (normalizedModule === 'rivers') {
                  return {
                    color: '#28D7FF',
                    weight: 2.5,
                    opacity: 0.85,
                  };
                }
                if (normalizedModule === 'gwr_blocks') {
                  return {
                    color: '#34D399',
                    weight: 1.8,
                    fillColor: '#10B981',
                    fillOpacity: 0.2,
                  };
                }
                const props = feature?.properties || {};
                const style = props.risk_score != null ? getRiskStyle(props.risk_score) : { hex: '#1677FF' };
                const isSelected = selectedLocation?.id === props.location_id;
                return {
                  color: isSelected ? '#FFFFFF' : style.hex,
                  weight: isSelected ? 2.5 : 1.4,
                  fillColor: style.hex,
                  fillOpacity: isSelected ? 0.42 : 0.22,
                };
              }}
              onEachFeature={(feature, layer) => {
                const props = feature?.properties || {};
                const title = escapeHtml(props.name || props.river_name || 'Chennai Spatial Feature');
                const extra = [
                  props.metric_label ? escapeHtml(props.metric_label) : null,
                  props.area_sq_km ? `${escapeHtml(props.area_sq_km)} km²` : null,
                  props.dataset_source ? `Source: ${escapeHtml(props.dataset_source)}` : null,
                ]
                  .filter(Boolean)
                  .join(' · ');
                layer.bindTooltip(`<strong>${title}</strong>${extra ? `<br/>${extra}` : ''}`, {
                  sticky: true,
                });
                if (props.location_id) {
                  layer.on('click', () => onSelectLocationId?.(props.location_id));
                }
              }}
            />
          )}

          {/* Real Verified Stations & Flood Hotspot Points from PostGIS */}
          {showingRealData &&
            pointFeatures.map((feat, idx) => {
              const [lon, lat] = feat.geometry.coordinates;
              const props = feat.properties || {};
              const isHotspot = normalizedModule === 'hotspots';
              const hasNumericRisk = props.risk_score != null;
              const markerColor = isHotspot
                ? '#F97316'
                : hasNumericRisk
                  ? getRiskStyle(props.risk_score).hex
                  : '#28D7FF';
              const isSelected = props.location_id && selectedLocation?.id === props.location_id;

              return (
                <CircleMarker
                  key={feat.id || `${normalizedModule}-${idx}`}
                  center={[lat, lon]}
                  radius={isSelected ? 11 : isHotspot ? 5 : 7}
                  pathOptions={{
                    color: isSelected ? '#FFFFFF' : markerColor,
                    weight: isSelected ? 2.5 : 1.5,
                    fillColor: markerColor,
                    fillOpacity: 0.72,
                  }}
                  eventHandlers={{
                    click: () => {
                      if (props.location_id) onSelectLocationId?.(props.location_id);
                    },
                  }}
                >
                  <LeafletTooltip direction="top" offset={[0, -6]}>
                    <span className="text-xs font-medium">
                      {props.name || props.location || 'Chennai Observation Point'}
                    </span>
                  </LeafletTooltip>
                  <Popup>
                    <div className="space-y-1 text-xs">
                      <p className="font-semibold text-[#F4F8FF]">
                        {props.name || props.location}
                      </p>
                      {props.metric_label && (
                        <p className="font-mono text-[11px] text-[#28D7FF]">
                          {props.metric_label}
                        </p>
                      )}
                      {props.vulnerability && (
                        <p className="text-[11px] text-amber-300">
                          {props.event_year} Event · {props.vulnerability}
                        </p>
                      )}
                      <p className="font-mono text-[10px] text-emerald-300">
                        Verified GIS · res: {props.analysis_resolution || props.spatial_resolution || 'point'} · {props.dataset_source}
                      </p>
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}

          {/* Explicit Mock Demo Viewport Pins (rendered ONLY when Demo Mode is active or backend unreachable) */}
          {!showingRealData &&
            DEMO_VIEWPORT_MARKERS.map((marker) => {
              const score = marker[moduleKey] ?? 0.5;
              const style = getRiskStyle(score);
              const isSelected = selectedLocation?.id === marker.id;

              return (
                <CircleMarker
                  key={marker.id}
                  center={marker.coords}
                  radius={isSelected ? 13 : 9}
                  pathOptions={{
                    color: isSelected ? '#FFFFFF' : style.hex,
                    weight: isSelected ? 2.5 : 1.8,
                    fillColor: style.hex,
                    fillOpacity: 0.45,
                  }}
                  eventHandlers={{
                    click: () => onSelectLocationId?.(marker.id),
                  }}
                >
                  <LeafletTooltip direction="top" offset={[0, -8]}>
                    <span className="text-xs font-medium">{marker.label}</span>
                  </LeafletTooltip>
                  <Popup>
                    <div className="space-y-1.5 text-xs">
                      <p className="font-semibold text-[#F4F8FF]">{marker.label}</p>
                      <p className="text-[11px] text-[#A8BCD6]">
                        {activeModule} provisional score:{' '}
                        <span className="font-mono font-semibold text-[#28D7FF]">
                          {score.toFixed(2)} ({style.label})
                        </span>
                      </p>
                      <p className="font-mono text-[10px] text-amber-300">
                        is_mock: true · Demo viewport marker only
                      </p>
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}

          {interactive && <MapViewportControls />}
        </MapContainer>
      </div>

      {/* Top-Left Basemap Style & Real/Mock Source Toggle */}
      <div className="pointer-events-auto absolute left-3 top-3 z-[400] flex flex-wrap items-center gap-1.5">
        <div className="flex items-center gap-1 rounded border border-white/15 bg-[#071326]/90 p-1 text-[11px] shadow-lg backdrop-blur-md">
          {Object.entries(BASEMAPS).map(([key, cfg]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setTileErrorCount(0);
                setBasemap(key);
              }}
              className={`rounded px-2.5 py-1 font-medium transition-colors ${
                basemap === key
                  ? 'bg-[#1677FF] text-white'
                  : 'text-[#A8BCD6] hover:bg-white/5 hover:text-white'
              }`}
            >
              {cfg.label}
            </button>
          ))}
        </div>

        {allowDataModeSwitch && (
          <button
            type="button"
            onClick={() => setForceDemoFallback((prev) => !prev)}
            className={`rounded border px-2.5 py-1.5 font-mono text-[10px] backdrop-blur-md transition-colors ${
              showingRealData
                ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                : 'border-amber-400/40 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
            }`}
            title="Switch between Verified Chennai PostGIS GIS layers and Demo Mock pins"
          >
            {showingRealData ? 'VERIFIED GIS · Click for Demo' : 'DEMO MOCK · Try Verified GIS'}
          </button>
        )}

        {loadingLayer && (
          <span className="inline-flex items-center gap-1 rounded border border-white/15 bg-[#071326]/90 px-2 py-1 text-[10px] text-[#28D7FF]">
            <Loader2 className="h-3 w-3 animate-spin" />
            Loading layer...
          </span>
        )}
      </div>

      {tileErrorCount > 3 && (
        <div className="pointer-events-none absolute inset-x-3 top-14 z-[400] flex items-center gap-2 rounded border border-amber-400/40 bg-[#071326]/95 px-3 py-1.5 text-xs text-amber-200">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span>Tiles from {activeTile.label} could not load. Switch basemap above.</span>
        </div>
      )}

      {/* Live Map Provenance, Resolution & Telemetry Strip */}
      <div className="pointer-events-none absolute inset-x-3 bottom-3 z-[400] flex flex-wrap items-center justify-between gap-2 rounded border border-white/15 bg-[#071326]/90 px-3 py-2 text-xs text-[#F4F8FF] backdrop-blur-md">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 shrink-0 text-[#28D7FF]" aria-hidden="true" />
          {showingRealData ? (
            <span>
              <strong className="font-medium text-emerald-300">
                Verified Chennai GIS ({realFeatures.length} features):
              </strong>{' '}
              <span className="text-[#C8D6E8]">
                res: {realResSummary} · {realSourceSummary} ({realDateSummary}) · Not live sensors
              </span>
            </span>
          ) : (
            <span>
              <strong className="font-medium text-amber-300">Demo Mock Viewport (`is_mock: true`):</strong>{' '}
              <span className="text-[#C8D6E8]">
                {layerResponse?._fallback_reason ||
                  layerResponse?.fallback_reason ||
                  'Synthetic placeholder pins shown'}
              </span>
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px] text-[#A8BCD6] tabular-nums">
          <Navigation className="h-3 w-3 text-[#28D7FF]" aria-hidden="true" />
          <span>
            {telemetry.lat}°, {telemetry.lng}° · z{telemetry.zoom}
          </span>
        </div>
      </div>
    </div>
  );
}
