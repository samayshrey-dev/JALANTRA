import 'leaflet/dist/leaflet.css';
import { useState } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import { Compass, Layers, Minus, Plus } from 'lucide-react';

// Viewport initialization for Chennai study area (base map centering only; no fabricated ward boundaries).
const CHENNAI_VIEWPORT_CENTER = [13.0827, 80.2707];
const BASEMAPS = {
  dark: {
    label: 'Dark Atlas',
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap &copy; CARTO',
  },
  osm: {
    label: 'OpenStreetMap',
    url:
      import.meta.env.VITE_MAP_TILE_URL ||
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  },
};

function MapViewportControls() {
  const map = useMap();

  return (
    <div className="pointer-events-auto absolute right-3 top-3 z-[400] flex flex-col gap-1 rounded border border-[#24466D] bg-[#050B16]/90 p-1 shadow-lg backdrop-blur-sm">
      <button
        type="button"
        onClick={() => map.zoomIn()}
        aria-label="Zoom in map"
        className="rounded p-1.5 text-[#C8D6E8] transition-colors hover:bg-[#0B1F3A] hover:text-[#28D7FF]"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={() => map.zoomOut()}
        aria-label="Zoom out map"
        className="rounded p-1.5 text-[#C8D6E8] transition-colors hover:bg-[#0B1F3A] hover:text-[#28D7FF]"
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={() => map.setView(CHENNAI_VIEWPORT_CENTER, 11)}
        aria-label="Reset Chennai viewport"
        title="Reset Chennai viewport"
        className="border-t border-[#183052] p-1.5 text-[#C8D6E8] transition-colors hover:bg-[#0B1F3A] hover:text-[#28D7FF]"
      >
        <Compass className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export default function ChennaiRiskMap({
  activeModule = 'groundwater',
  heightClass = 'h-[420px]',
  selectedLocation,
  interactive = true,
}) {
  const [basemap, setBasemap] = useState('dark');
  const activeTile = BASEMAPS[basemap] || BASEMAPS.dark;

  return (
    <div className="relative overflow-hidden rounded border border-[#183052] bg-[#091426]">
      <div className={`w-full ${heightClass}`}>
        <MapContainer
          center={CHENNAI_VIEWPORT_CENTER}
          zoom={11}
          zoomControl={false}
          scrollWheelZoom={false}
          dragging={interactive}
          className="h-full w-full"
        >
          <TileLayer attribution={activeTile.attribution} url={activeTile.url} />
          {interactive && <MapViewportControls />}
        </MapContainer>
      </div>

      {/* Top-Left Basemap Style Switcher */}
      <div className="pointer-events-auto absolute left-3 top-3 z-[400] inline-flex rounded border border-[#24466D] bg-[#050B16]/90 p-0.5 text-[11px] backdrop-blur-sm">
        {Object.entries(BASEMAPS).map(([key, cfg]) => (
          <button
            key={key}
            type="button"
            onClick={() => setBasemap(key)}
            className={`rounded px-2 py-1 font-mono transition-colors ${
              basemap === key
                ? 'bg-[#1677FF]/20 text-[#28D7FF]'
                : 'text-[#91A4BC] hover:text-[#F5F8FF]'
            }`}
          >
            {cfg.label}
          </button>
        ))}
      </div>

      {/* Explicit placeholder overlay notice: prevents fabricating ward polygons prior to Phase 4 */}
      <div className="pointer-events-none absolute inset-x-3 bottom-3 z-[400] flex flex-wrap items-center justify-between gap-2 rounded border border-[#24466D] bg-[#050B16]/92 px-3 py-2 text-xs backdrop-blur-sm">
        <div className="flex items-center gap-2 text-[#F5F8FF]">
          <Layers className="h-4 w-4 shrink-0 text-[#28D7FF]" aria-hidden="true" />
          <span>
            <strong className="text-[#28D7FF]">Placeholder Base Map ({activeModule}):</strong>{' '}
            Verified GCC EPSG:4326 ward/zone GeoJSON layers will load from PostGIS in Phase 4.
          </span>
        </div>
        {selectedLocation && (
          <span className="font-mono text-[11px] text-[#91A4BC]">
            Selected: {selectedLocation.code}
          </span>
        )}
      </div>
    </div>
  );
}
