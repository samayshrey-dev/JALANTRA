import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Info, Layers, MapPin, Search } from 'lucide-react';
import { useFilters } from '../context/FilterContext';
import { useAsyncData } from '../hooks/useAsyncData';
import { dashboardService } from '../services/dashboardService';
import PageHeader from '../components/common/PageHeader';
import ChennaiRiskMap from '../components/map/ChennaiRiskMap';
import RiskBadge from '../components/common/RiskBadge';
import KpiCard from '../components/common/KpiCard';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import ErrorState from '../components/common/ErrorState';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Button from '../components/ui/Button';
import Tooltip from '../components/ui/Tooltip';
import { PROVISIONAL_RISK_BANDS, PROVISIONAL_THRESHOLD_NOTICE, RISK_STYLES } from '../utils/riskHelpers';

const MODULE_OPTIONS = [
  { key: 'groundwater', label: 'Groundwater', resolution: 'station', route: '/groundwater' },
  { key: 'scarcity', label: 'Water Scarcity', resolution: 'zone', route: '/scarcity' },
  { key: 'flooding', label: 'Flood Susceptibility', resolution: 'zone', route: '/flooding' },
  { key: 'contamination', label: 'Water Quality', resolution: 'station', route: '/contamination' },
];

export default function RiskMapPage() {
  const navigate = useNavigate();
  const { locations, selectedLocationId, setSelectedLocationId, selectedLocation } = useFilters();
  const [activeModule, setActiveModule] = useState('groundwater');
  const [mapSearch, setMapSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  const { data, loading, error, refetch } = useAsyncData(
    () => dashboardService.getSummary(),
    []
  );

  if (loading) return <LoadingSkeleton rows={4} />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  const matchingLocations = locations.filter((loc) => {
    if (typeFilter !== 'all' && loc.location_type !== typeFilter) return false;
    if (!mapSearch.trim()) return true;
    const q = mapSearch.toLowerCase();
    return loc.name.toLowerCase().includes(q) || loc.code.toLowerCase().includes(q);
  });

  const activeModuleInfo = data.summary.module_statuses[activeModule];
  const activeOption = MODULE_OPTIONS.find((m) => m.key === activeModule) || MODULE_OPTIONS[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Chennai Spatial Risk Map"
        subtitle="Interactive React Leaflet base map with layer switching, viewport controls, and location inspection."
        badge="EPSG:4326 · Placeholder Base Map"
        breadcrumbs={[{ label: 'JALNETRA', to: '/' }, { label: 'Intelligence' }, { label: 'Risk Map' }]}
      />

      {/* Layer Selector + Type Filter + Search */}
      <div className="tech-panel flex flex-col gap-3 rounded p-3.5 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Risk map layer selector">
          <span className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#91A4BC]">
            <Layers className="h-3.5 w-3.5 text-[#28D7FF]" aria-hidden="true" />
            Layer:
          </span>
          {MODULE_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setActiveModule(opt.key)}
              className={`rounded border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                activeModule === opt.key
                  ? 'border-[#28D7FF]/50 bg-[#1677FF]/15 text-[#28D7FF]'
                  : 'border-[#183052] bg-[#050B16] text-[#91A4BC] hover:border-[#24466D] hover:text-[#F5F8FF]'
              }`}
            >
              {opt.label}{' '}
              <span className="font-mono text-[10px] opacity-75">({opt.resolution})</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Select
            ariaLabel="Filter by location granularity"
            value={typeFilter}
            onChange={setTypeFilter}
            options={[
              { value: 'all', label: 'All Granularities' },
              { value: 'zone', label: 'GCC Zones (Mock)' },
              { value: 'station', label: 'Stations (Mock)' },
            ]}
          />
          <div className="w-full sm:w-56">
            <Input
              type="search"
              icon={Search}
              value={mapSearch}
              onChange={(e) => setMapSearch(e.target.value)}
              placeholder="Find zone or station..."
              aria-label="Search map locations"
            />
          </div>
        </div>
      </div>

      {/* Map + Selected Location Inspector */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <ChennaiRiskMap
            activeModule={activeModule}
            selectedLocation={selectedLocation}
            heightClass="h-[440px]"
          />

          {/* Provisional Legend */}
          <div className="tech-panel rounded p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-[#F5F8FF]">
                  Provisional Risk Legend (0.00–1.00)
                </span>
                <Tooltip content={PROVISIONAL_THRESHOLD_NOTICE}>
                  <button
                    type="button"
                    aria-label="About provisional risk legend"
                    className="text-[#91A4BC] hover:text-[#28D7FF]"
                  >
                    <Info className="h-3.5 w-3.5" />
                  </button>
                </Tooltip>
              </div>
              <span className="font-mono text-[10px] text-[#91A4BC]">
                No fabricated ward boundaries
              </span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-4">
              {PROVISIONAL_RISK_BANDS.map((band) => {
                const style = RISK_STYLES[band.key];
                return (
                  <div key={band.key} className="flex items-center gap-1.5 text-xs text-[#C8D6E8]">
                    <span
                      className="h-2.5 w-2.5 rounded-sm"
                      style={{ backgroundColor: style.hex }}
                      aria-hidden="true"
                    />
                    <span className="font-medium">{band.label}</span>
                    <span className="font-mono text-[11px] text-[#91A4BC]">
                      ({band.min.toFixed(2)}–{band.max.toFixed(2)})
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Selected Location Inspector + Location List */}
        <aside className="space-y-3">
          <div className="tech-panel rounded p-4">
            <div className="flex items-center justify-between border-b border-[#183052] pb-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#28D7FF]">
                Selected Location
              </span>
              <span className="rounded border border-[#24466D] bg-[#1677FF]/15 px-1.5 py-0.5 font-mono text-[10px] text-[#28D7FF]">
                MOCK
              </span>
            </div>

            {selectedLocation ? (
              <div className="mt-3 space-y-3">
                <h3 className="font-display text-sm font-semibold text-[#F5F8FF]">
                  {selectedLocation.name}
                </h3>
                <dl className="grid grid-cols-2 gap-2.5 text-xs">
                  <div>
                    <dt className="text-[#91A4BC]">Code</dt>
                    <dd className="font-mono text-[#F5F8FF]">{selectedLocation.code}</dd>
                  </div>
                  <div>
                    <dt className="text-[#91A4BC]">Granularity</dt>
                    <dd className="font-mono text-[#F5F8FF]">{selectedLocation.location_type}</dd>
                  </div>
                  <div>
                    <dt className="text-[#91A4BC]">Elevation</dt>
                    <dd className="font-mono text-[#F5F8FF]">{selectedLocation.elevation_m} m MSL</dd>
                  </div>
                  <div>
                    <dt className="text-[#91A4BC]">Active Layer Status</dt>
                    <dd className="mt-0.5">
                      <RiskBadge
                        level={activeModuleInfo.risk_level}
                        score={activeModuleInfo.risk_score}
                        showScore
                      />
                    </dd>
                  </div>
                </dl>
                <Button
                  variant="secondary"
                  size="sm"
                  className="w-full"
                  onClick={() => navigate(activeOption.route)}
                >
                  Open {activeOption.label} Analytics
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>
            ) : (
              <p className="mt-2 text-xs text-[#91A4BC]">Select a location below to inspect.</p>
            )}
          </div>

          <div className="tech-panel rounded p-3.5">
            <h3 className="mb-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#91A4BC]">
              Reference Locations ({matchingLocations.length})
            </h3>
            {matchingLocations.length === 0 ? (
              <p className="py-4 text-center text-xs text-[#647A96]">
                No locations match the current filter.
              </p>
            ) : (
              <ul className="max-h-[245px] space-y-1.5 overflow-y-auto pr-1">
                {matchingLocations.map((loc) => (
                  <li key={loc.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedLocationId(loc.id)}
                      className={`flex w-full items-center justify-between rounded border px-2.5 py-2 text-left text-xs transition-colors ${
                        loc.id === selectedLocationId
                          ? 'border-[#28D7FF]/50 bg-[#1677FF]/15 text-[#28D7FF]'
                          : 'border-[#183052] bg-[#050B16] text-[#C8D6E8] hover:border-[#24466D]'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#28D7FF]" aria-hidden="true" />
                        <span className="truncate">{loc.name}</span>
                      </span>
                      <span className="ml-2 shrink-0 font-mono text-[10px] text-[#91A4BC]">
                        {loc.location_type}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>

      {/* Risk Summary Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
