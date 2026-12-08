import 'leaflet/dist/leaflet.css';
import { useEffect, useState } from 'react';
import { CircleMarker, MapContainer, Popup, TileLayer, Tooltip as LeafletTooltip, useMap, useMapEvents } from 'react-leaflet';
import { Compass, Layers, Minus, Navigation, Plus } from 'lucide-react';
import { getRiskStyle } from '../../utils/riskHelpers';

// Viewport initialization for Chennai study area (base map centering only; no fabricated ward boundaries).
const CHENNAI_VIEWPORT_CENTER = [13.0827, 80.2707];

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

// Demo placeholder viewport pins strictly tagged as synthetic placeholders (NOT real survey coordinates or ward polygons).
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
    const timer = setTimeout(() => {
      map?.invalidateSize?.();
    }, 120);
    return () => clearTimeout(timer);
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
  heightPx = 420,
  heightClass = '',
  selectedLocation,
  onSelectLocationId,
  interactive = true,
}) {
  const [basemap, setBasemap] = useState('satellite');
  const [tileErrorCount, setTileErrorCount] = useState(0);
  const [telemetry, setTelemetry] = useState({
    lat: CHENNAI_VIEWPORT_CENTER[0].toFixed(4),
    lng: CHENNAI_VIEWPORT_CENTER[1].toFixed(4),
    zoom: 11,
  });

  const activeTile = BASEMAPS[basemap] || BASEMAPS.satellite;
  const moduleKey = ['groundwater', 'scarcity', 'flooding', 'contamination'].includes(
    activeModule
  )
    ? activeModule
    : 'groundwater';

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

          {DEMO_VIEWPORT_MARKERS.map((marker) => {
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

      {/* Top-Left Basemap Style Switcher */}
      <div className="pointer-events-auto absolute left-3 top-3 z-[400] flex flex-wrap items-center gap-1 rounded border border-white/15 bg-[#071326]/90 p-1 text-[11px] shadow-lg backdrop-blur-md">
        {Object.entries(BASEMAPS).map(([key, cfg]) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setTileErrorCount(0);
              setBasemap(key);
            }}
            className={`rounded px-2.5 py-1 font-medium transition-colors ${basemap === key
                ? 'bg-[#1677FF] text-white'
                : 'text-[#A8BCD6] hover:bg-white/5 hover:text-white'
              }`}
          >
            {cfg.label}
          </button>
        ))}
      </div>

      {tileErrorCount > 3 && (
        <div className="pointer-events-none absolute inset-x-3 top-14 z-[400] rounded border border-amber-400/40 bg-[#071326]/95 px-3 py-1.5 text-xs text-amber-200">
          Tiles from {activeTile.label} could not load. Switch basemap above or verify network connectivity.
        </div>
      )}

      {/* Live Map Telemetry & Honesty Strip */}
      <div className="pointer-events-none absolute inset-x-3 bottom-3 z-[400] flex flex-wrap items-center justify-between gap-2 rounded border border-white/15 bg-[#071326]/90 px-3 py-2 text-xs text-[#F4F8FF] backdrop-blur-md">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 shrink-0 text-[#28D7FF]" aria-hidden="true" />
          <span>
            <strong className="font-medium text-[#28D7FF]">Chennai Live Viewport:</strong>{' '}
            <span className="text-[#C8D6E8]">
              Demo pins (`is_mock: true`); real GCC ward GeoJSON loads in Phase 4.
            </span>
          </span>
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
