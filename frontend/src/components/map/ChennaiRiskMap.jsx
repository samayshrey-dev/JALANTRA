import 'leaflet/dist/leaflet.css';
import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import { Compass, Layers, Minus, Plus } from 'lucide-react';

// Viewport initialization for Chennai study area (base map centering only; no fabricated ward boundaries).
const CHENNAI_VIEWPORT_CENTER = [13.0827, 80.2707];
const BASEMAPS = {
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

function MapLifecycleFix() {
  const map = useMap();
  useEffect(() => {
    const timer = setTimeout(() => {
      map?.invalidateSize?.();
    }, 120);
    return () => clearTimeout(timer);
  }, [map]);
  return null;
}

function MapViewportControls() {
  const map = useMap();

  return (
    <div className="pointer-events-auto absolute right-3 top-3 z-[400] flex flex-col overflow-hidden rounded border border-[#CBD5E1] bg-white/95 shadow-sm backdrop-blur-sm">
      <button
        type="button"
        onClick={() => map.zoomIn()}
        aria-label="Zoom in map"
        className="p-2 text-[#0B1F3A] transition-colors hover:bg-[#F1F5F9] hover:text-[#1677FF]"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={() => map.zoomOut()}
        aria-label="Zoom out map"
        className="border-t border-[#E2E8F0] p-2 text-[#0B1F3A] transition-colors hover:bg-[#F1F5F9] hover:text-[#1677FF]"
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={() => map.setView(CHENNAI_VIEWPORT_CENTER, 11)}
        aria-label="Reset Chennai viewport"
        title="Reset Chennai viewport"
        className="border-t border-[#E2E8F0] p-2 text-[#0B1F3A] transition-colors hover:bg-[#F1F5F9] hover:text-[#1677FF]"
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
  interactive = true,
}) {
  const [basemap, setBasemap] = useState('voyager');
  const [tileErrorCount, setTileErrorCount] = useState(0);
  const activeTile = BASEMAPS[basemap] || BASEMAPS.voyager;

  return (
    <div className="relative overflow-hidden rounded border border-[#CBD5E1] bg-[#E8EFF7]">
      <div
        className={`w-full ${heightClass}`}
        style={{ height: `${heightPx}px`, minHeight: `${Math.min(heightPx, 240)}px` }}
      >
        <MapContainer
          center={CHENNAI_VIEWPORT_CENTER}
          zoom={11}
          zoomControl={false}
          scrollWheelZoom={false}
          dragging={interactive}
          style={{ height: '100%', width: '100%' }}
        >
          <MapLifecycleFix />
          <TileLayer
            attribution={activeTile.attribution}
            url={activeTile.url}
            eventHandlers={{
              tileerror: () => setTileErrorCount((c) => c + 1),
              load: () => setTileErrorCount(0),
            }}
          />
          {interactive && <MapViewportControls />}
        </MapContainer>
      </div>

      {/* Top-Left Basemap Style Switcher */}
      <div className="pointer-events-auto absolute left-3 top-3 z-[400] inline-flex rounded border border-[#CBD5E1] bg-white/95 p-0.5 text-[11px] shadow-sm backdrop-blur-sm">
        {Object.entries(BASEMAPS).map(([key, cfg]) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setTileErrorCount(0);
              setBasemap(key);
            }}
            className={`rounded-sm px-2.5 py-1 font-medium transition-colors ${
              basemap === key
                ? 'bg-[#0B1F3A] text-white'
                : 'text-[#475569] hover:text-[#0B1F3A]'
            }`}
          >
            {cfg.label}
          </button>
        ))}
      </div>

      {tileErrorCount > 3 && (
        <div className="pointer-events-none absolute inset-x-3 top-14 z-[400] rounded border border-amber-300 bg-amber-50/95 px-3 py-1.5 text-xs text-amber-900">
          Map tiles could not load from {activeTile.label}. Try switching basemap above or check network access.
        </div>
      )}

      {/* Explicit placeholder overlay notice: prevents fabricating ward polygons prior to Phase 4 */}
      <div className="pointer-events-none absolute inset-x-3 bottom-3 z-[400] flex flex-wrap items-center justify-between gap-2 rounded border border-[#CBD5E1] bg-white/95 px-3 py-2 text-xs text-[#0B1F3A] shadow-sm backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 shrink-0 text-[#1677FF]" aria-hidden="true" />
          <span>
            <strong className="font-medium">Chennai Viewport ({activeModule}):</strong>{' '}
            <span className="text-[#475569]">
              Verified GCC EPSG:4326 ward/zone GeoJSON layers load in Phase 4.
            </span>
          </span>
        </div>
        {selectedLocation && (
          <span className="font-mono text-[11px] text-[#475569]">
            {selectedLocation.code}
          </span>
        )}
      </div>
    </div>
  );
}
