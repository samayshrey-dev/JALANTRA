import { useState } from 'react';
import { Layers, MapPin, Search } from 'lucide-react';
import { useFilters } from '../context/FilterContext';
import { useAsyncData } from '../hooks/useAsyncData';
import { dashboardService } from '../services/dashboardService';
import PageHeader from '../components/common/PageHeader';
import ChennaiRiskMap from '../components/map/ChennaiRiskMap';
import RiskBadge from '../components/common/RiskBadge';
import KpiCard from '../components/common/KpiCard';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import ErrorState from '../components/common/ErrorState';
import { PROVISIONAL_RISK_BANDS, PROVISIONAL_THRESHOLD_NOTICE, RISK_STYLES } from '../utils/riskHelpers';

const MODULE_OPTIONS = [
  { key: 'groundwater', label: 'Groundwater Depletion', resolution: 'station' },
  { key: 'scarcity', label: 'Water Scarcity', resolution: 'zone' },
  { key: 'flooding', label: 'Flood Susceptibility', resolution: 'zone' },
  { key: 'contamination', label: 'Water Contamination', resolution: 'station' },
];

export default function RiskMapPage() {
  const { locations, selectedLocationId, setSelectedLocationId, selectedLocation } = useFilters();
  const [activeModule, setActiveModule] = useState('groundwater');
  const [mapSearch, setMapSearch] = useState('');

  const { data, loading, error, refetch } = useAsyncData(
    () => dashboardService.getSummary(),
    []
  );

  if (loading) return <LoadingSkeleton rows={4} />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  const matchingLocations = locations.filter((loc) => {
    if (!mapSearch.trim()) return true;
    const q = mapSearch.toLowerCase();
    return loc.name.toLowerCase().includes(q) || loc.code.toLowerCase().includes(q);
  });

  const activeModuleInfo = data.summary.module_statuses[activeModule];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Chennai Spatial Risk Map"
        subtitle="Interactive React Leaflet base map with layer switching. Verified GCC EPSG:4326 GeoJSON overlays connect in Phase 4."
        badge="EPSG:4326 · Placeholder Base Map"
      />

      {/* Layer Selector + Search */}
      <div className="flex flex-col gap-3 rounded-lg border border-slate-800 bg-[#0B1528] p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Risk map layer selector">
          <span className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
            <Layers className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
            Layer:
          </span>
          {MODULE_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setActiveModule(opt.key)}
              className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                activeModule === opt.key
                  ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-300'
                  : 'border-slate-700 bg-[#091326] text-slate-300 hover:border-slate-600'
              }`}
            >
              {opt.label}{' '}
              <span className="font-mono text-[10px] opacity-75">({opt.resolution})</span>
            </button>
          ))}
        </div>

        <label className="relative w-full lg:w-64">
          <span className="sr-only">Search map locations</span>
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={mapSearch}
            onChange={(e) => setMapSearch(e.target.value)}
            placeholder="Find zone or station..."
            className="w-full rounded-md border border-slate-700 bg-[#091326] py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
          />
        </label>
      </div>

      {/* Map + Selected Location Inspector */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <ChennaiRiskMap
            activeModule={activeModule}
            selectedLocation={selectedLocation}
            heightClass="h-[430px]"
          />

          {/* Provisional Legend */}
          <div className="rounded-lg border border-slate-800 bg-[#0B1528] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-200">
                Provisional Risk Legend (0.00–1.00)
              </span>
              <span className="text-[11px] text-slate-400">{PROVISIONAL_THRESHOLD_NOTICE}</span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-3">
              {PROVISIONAL_RISK_BANDS.map((band) => {
                const style = RISK_STYLES[band.key];
                return (
                  <div key={band.key} className="flex items-center gap-1.5 text-xs text-slate-300">
                    <span
                      className="h-2.5 w-2.5 rounded-sm"
                      style={{ backgroundColor: style.hex }}
                      aria-hidden="true"
                    />
                    <span className="font-medium">{band.label}</span>
                    <span className="font-mono text-[11px] text-slate-400">
                      ({band.min.toFixed(2)}–{band.max.toFixed(2)})
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Selected Location Info + Location List */}
        <aside className="space-y-3">
          <div className="rounded-lg border border-slate-800 bg-[#0B1528] p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-cyan-400">
                Selected Location
              </span>
              <span className="rounded border border-cyan-500/30 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                MOCK
              </span>
            </div>

            {selectedLocation ? (
              <div className="mt-2 space-y-2.5">
                <h3 className="text-sm font-semibold text-slate-100">{selectedLocation.name}</h3>
                <dl className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <dt className="text-slate-400">Code</dt>
                    <dd className="font-mono text-slate-200">{selectedLocation.code}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Granularity</dt>
                    <dd className="font-mono text-slate-200">{selectedLocation.location_type}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Elevation</dt>
                    <dd className="font-mono text-slate-200">{selectedLocation.elevation_m} m MSL</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Active Layer Status</dt>
                    <dd className="mt-0.5">
                      <RiskBadge
                        level={activeModuleInfo.risk_level}
                        score={activeModuleInfo.risk_score}
                        showScore
                      />
                    </dd>
                  </div>
                </dl>
              </div>
            ) : (
              <p className="mt-2 text-xs text-slate-400">Select a location below to inspect.</p>
            )}
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#0B1528] p-3">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Reference Locations ({matchingLocations.length})
            </h3>
            <ul className="max-h-[240px] space-y-1.5 overflow-y-auto pr-1">
              {matchingLocations.map((loc) => (
                <li key={loc.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedLocationId(loc.id)}
                    className={`flex w-full items-center justify-between rounded-md border px-2.5 py-2 text-left text-xs transition-colors ${
                      loc.id === selectedLocationId
                        ? 'border-cyan-500/40 bg-cyan-500/10 text-cyan-200'
                        : 'border-slate-800 bg-[#091326] text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-cyan-400" aria-hidden="true" />
                      <span className="truncate">{loc.name}</span>
                    </span>
                    <span className="ml-2 shrink-0 font-mono text-[10px] text-slate-400">
                      {loc.location_type}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>

      {/* Risk Summary Cards */}
      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {Object.entries(data.summary.module_statuses).map(([key, mod]) => (
          <KpiCard
            key={key}
            title={mod.title}
            value={mod.metric}
            riskLevel={mod.risk_level}
            riskScore={mod.risk_score}
            resolution={mod.spatial_resolution}
            isMock={data.is_mock}
            onClick={() => setActiveModule(key)}
          />
        ))}
      </section>
    </div>
  );
}

