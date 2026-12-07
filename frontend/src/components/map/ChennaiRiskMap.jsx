import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer } from 'react-leaflet';
import { Layers } from 'lucide-react';

// Viewport initialization for Chennai study area (base map centering only; no fabricated ward boundaries).
const CHENNAI_VIEWPORT_CENTER = [13.0827, 80.2707];
const TILE_URL =
  import.meta.env.VITE_MAP_TILE_URL ||
  'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

export default function ChennaiRiskMap({
  activeModule = 'groundwater',
  heightClass = 'h-[420px]',
  selectedLocation,
}) {
  return (
    <div className="relative overflow-hidden rounded-lg border border-slate-800 bg-[#091326]">
      <div className={`w-full ${heightClass}`}>
        <MapContainer
          center={CHENNAI_VIEWPORT_CENTER}
          zoom={11}
          scrollWheelZoom={false}
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url={TILE_URL}
          />
        </MapContainer>
      </div>

      {/* Explicit placeholder overlay notice: prevents fabricating ward polygons prior to Phase 4 */}
      <div className="pointer-events-none absolute inset-x-3 bottom-3 z-[400] flex flex-wrap items-center justify-between gap-2 rounded-md border border-cyan-500/30 bg-[#050B16]/90 px-3 py-2 text-xs backdrop-blur-sm">
        <div className="flex items-center gap-2 text-slate-200">
          <Layers className="h-4 w-4 text-cyan-400" aria-hidden="true" />
          <span>
            <strong className="text-cyan-300">Placeholder Base Map ({activeModule}):</strong>{' '}
            Verified GCC EPSG:4326 ward/zone GeoJSON layers will load from PostGIS in Phase 4.
          </span>
        </div>
        {selectedLocation && (
          <span className="font-mono text-[11px] text-slate-300">
            Focus: {selectedLocation.code}
          </span>
        )}
      </div>
    </div>
  );
}
