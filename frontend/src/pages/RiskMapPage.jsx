import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Info, Layers, MapPin, Search } from 'lucide-react';
import { useFilters } from '../context/FilterContext';
import { useAsyncData } from '../hooks/useAsyncData';
import { dashboardService } from '../services/dashboardService';
import { locationService } from '../services/locationService';
import PageHeader from '../components/common/PageHeader';
import ChennaiRiskMap from '../components/map/ChennaiRiskMap';
import WardProfileDrawer from '../components/map/WardProfileDrawer';
import RiskBadge from '../components/common/RiskBadge';
import KpiCard from '../components/common/KpiCard';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import ErrorState from '../components/common/ErrorState';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Button from '../components/ui/Button';
import Tooltip from '../components/ui/Tooltip';
import RevealOnScroll from '../components/effects/RevealOnScroll';
import { PROVISIONAL_RISK_BANDS, PROVISIONAL_THRESHOLD_NOTICE, RISK_STYLES } from '../utils/riskHelpers';

const MODULE_OPTIONS = [
  { key: 'groundwater', label: 'Groundwater', resolution: 'station', route: '/groundwater' },
  { key: 'scarcity', label: 'Water Scarcity', resolution: 'city / 6-lake', route: '/scarcity' },
  { key: 'flooding', label: 'Flood Susceptibility', resolution: 'zone / ward', route: '/flooding' },
  { key: 'contamination', label: 'Water Quality', resolution: 'station', route: '/contamination' },
  { key: 'gwr_blocks', label: 'CGWB GWR Blocks (16)', resolution: 'block', route: '/groundwater' },
  { key: 'hotspots', label: 'Flood Hotspots (2015/20)', resolution: 'point', route: '/flooding' },
  { key: 'rivers', label: 'Chennai Rivers', resolution: 'line', route: '/flooding' },
];

export default function RiskMapPage() {
  const navigate = useNavigate();
  const { locations, selectedLocationId, setSelectedLocationId, selectedLocation } = useFilters();
  const [activeModule, setActiveModule] = useState('groundwater');
  const [overlayLayers, setOverlayLayers] = useState(['rivers']);
  const [mapSearch, setMapSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [drillZoneId, setDrillZoneId] = useState('');

  const visibleModules = useMemo(
    () => Array.from(new Set([activeModule, ...overlayLayers])),
    [activeModule, overlayLayers]
  );

  const toggleOverlay = (layerKey) => {
    setOverlayLayers((prev) =>
      prev.includes(layerKey) ? prev.filter((k) => k !== layerKey) : [...prev, layerKey]
    );
  };

  const { data, loading, error, refetch } = useAsyncData(
    () => dashboardService.getSummary(),
    []
  );

  const { data: profileData, loading: profileLoading } = useAsyncData(
    () =>
      selectedLocation?.id
        ? locationService.getProfile(selectedLocation.id).catch(() => null)
        : Promise.resolve(null),
    [selectedLocation?.id]
  );

  const zones = useMemo(
    () => locations.filter((l) => l.location_type === 'zone'),
    [locations]
  );

  const matchingLocations = useMemo(
    () =>
      locations.filter((loc) => {
        if (drillZoneId && loc.parent_id !== drillZoneId && loc.id !== drillZoneId) return false;
        if (typeFilter !== 'all' && loc.location_type !== typeFilter) return false;
        if (!mapSearch.trim()) return true;
        const q = mapSearch.toLowerCase();
        return loc.name.toLowerCase().includes(q) || loc.code.toLowerCase().includes(q);
      }),
    [locations, drillZoneId, typeFilter, mapSearch]
  );

  if (loading) return <LoadingSkeleton rows={4} />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  const activeModuleInfo =
    data.summary.module_statuses[activeModule] || data.summary.module_statuses.flooding;
  const activeOption = MODULE_OPTIONS.find((m) => m.key === activeModule) || MODULE_OPTIONS[0];

  const zoneOptions = [
    { value: '', label: 'All GCC Zones (No Drilldown)' },
    ...zones.map((z) => ({ value: z.id, label: z.name, meta: z.code })),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Chennai Spatial Risk Map"
        subtitle="Verified EPSG:4326 PostGIS spatial layers with zone-to-ward drilldown, CGWB blocks, 2015/2020 hotspots, and explicit mock fallback."
        badge="EPSG:4326 · Verified GIS + Mock Toggle"
        breadcrumbs={[{ label: 'JALNETRA', to: '/' }, { label: 'Intelligence' }, { label: 'Risk Map' }]}
      />

      {/* Layer Selector + Drilldown + Type Filter + Search */}
      <RevealOnScroll>
        <div className="ocean-panel flex flex-col gap-3 rounded-sm p-4">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Risk map layer selector">
            <span className="flex items-center gap-1.5 text-xs font-medium text-[#A6AFB5]">
              <Layers className="h-3.5 w-3.5 text-[#62B6C9]" aria-hidden="true" />
              Layer:
            </span>
            {MODULE_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setActiveModule(opt.key)}
                className={`rounded-sm border px-3 py-1.5 text-xs font-medium transition-colors ${activeModule === opt.key
                  ? 'border-[#62B6C9] bg-[#31566B] text-white'
                  : 'border-white/15 bg-[#071725] text-[#A6AFB5] hover:border-[#62B6C9]/60 hover:text-white'
                  }`}
              >
                {opt.label}{' '}
                <span className="font-mono text-[10px] opacity-80">({opt.resolution})</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-white/10 pt-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <Select
                ariaLabel="Filter by location granularity"
                value={typeFilter}
                onChange={setTypeFilter}
                options={[
                  { value: 'all', label: 'All Granularities' },
                  { value: 'zone', label: 'GCC Zones (15)' },
                  { value: 'ward', label: 'GCC Wards (200)' },
                  { value: 'station', label: 'Monitoring Stations' },
                  { value: 'city', label: 'City Level' },
                ]}
              />
              <Select
                ariaLabel="Drilldown Zone to Child Wards"
                value={drillZoneId}
                searchable
                onChange={(zId) => {
                  setDrillZoneId(zId);
                  if (zId) {
                    setActiveModule('flooding');
                    setTypeFilter('ward');
                  }
                }}
                options={zoneOptions}
              />
              <div className="w-full sm:w-56">
                <Input
                  type="search"
                  icon={Search}
                  value={mapSearch}
                  onChange={(e) => setMapSearch(e.target.value)}
                  placeholder="Search ward, zone, station..."
                  aria-label="Search map locations"
                />
              </div>
              {drillZoneId && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setDrillZoneId('');
                    setTypeFilter('all');
                  }}
                >
                  Clear Drilldown
                </Button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="text-[#A6AFB5]">Context Overlays:</span>
              {[
                { key: 'rivers', label: 'Rivers' },
                { key: 'hotspots', label: 'Hotspots' },
                { key: 'gwr_blocks', label: 'GWR Blocks' },
              ].map((ov) => {
                const enabled = overlayLayers.includes(ov.key) || activeModule === ov.key;
                return (
                  <button
                    key={ov.key}
                    type="button"
                    onClick={() => toggleOverlay(ov.key)}
                    className={`rounded-sm border px-2.5 py-0.5 transition-colors ${enabled
                      ? 'border-[#62B6C9] bg-[#31566B] text-white'
                      : 'border-white/15 bg-[#071725] text-[#A6AFB5] hover:text-white'
                      }`}
                  >
                    + {ov.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </RevealOnScroll>

      {/* Map + Selected Location Inspector */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <ChennaiRiskMap
            activeModule={activeModule}
            visibleModules={visibleModules}
            locationType={typeFilter}
            parentId={drillZoneId}
            selectedLocation={selectedLocation}
            onSelectLocationId={setSelectedLocationId}
            heightPx={560}
          />

          {/* Provenance & Provisional Legend */}
          <div className="ocean-panel rounded-sm p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-medium text-white">
                  ML Prediction Display Tiers (0.00–1.00)
                </span>
                <Tooltip content={PROVISIONAL_THRESHOLD_NOTICE}>
                  <button
                    type="button"
                    aria-label="About provisional risk legend"
                    className="text-[#A6AFB5] hover:text-[#62B6C9]"
                  >
                    <Info className="h-3.5 w-3.5" />
                  </button>
                </Tooltip>
              </div>
              <span className="text-[11px] text-[#A6AFB5]">
                Verified observations render as clean outlines (`EPSG:4326`)
              </span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-4">
              {PROVISIONAL_RISK_BANDS.map((band) => {
                const style = RISK_STYLES[band.key];
                return (
                  <div key={band.key} className="flex items-center gap-1.5 text-xs text-[#F4F1EA]">
                    <span
                      className="h-2.5 w-2.5 rounded-sm"
                      style={{ backgroundColor: style.hex }}
                      aria-hidden="true"
                    />
                    <span className="font-medium">{band.label}</span>
                    <span className="font-mono text-[11px] text-[#A6AFB5]">
                      ({band.min.toFixed(2)}–{band.max.toFixed(2)})
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Selected Location Inspector + Location List */}
        <aside className="space-y-4">
          <div className="ocean-panel rounded-sm p-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[#62B6C9]">
                Selected Location
              </span>
              <span
                className={`font-mono text-[10px] ${selectedLocation?.is_mock ? 'text-amber-200' : 'text-[#62B6C9]'
                  }`}
              >
                {selectedLocation?.is_mock ? 'MOCK' : 'VERIFIED GIS'}
              </span>
            </div>

            {selectedLocation ? (
              <div className="mt-3 space-y-3">
                <h3 className="font-display text-base font-medium text-white">
                  {selectedLocation.name}
                </h3>
                <dl className="grid grid-cols-2 gap-2.5 text-xs">
                  <div>
                    <dt className="text-[#A6AFB5]">Code</dt>
                    <dd className="font-mono text-white">{selectedLocation.code}</dd>
                  </div>
                  <div>
                    <dt className="text-[#A6AFB5]">Granularity</dt>
                    <dd className="font-mono text-white">{selectedLocation.location_type}</dd>
                  </div>
                  <div>
                    <dt className="text-[#A6AFB5]">Elevation</dt>
                    <dd className="font-mono text-white">
                      {selectedLocation.elevation_m !== null && selectedLocation.elevation_m !== undefined
                        ? `${selectedLocation.elevation_m} m MSL`
                        : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#A6AFB5]">Measured Metric</dt>
                    <dd className="mt-0.5 text-white">
                      {activeModuleInfo?.metric || 'Observed Inventory'}
                    </dd>
                  </div>
                </dl>
                {selectedLocation.data_source && (
                  <p className="border-t border-white/10 pt-2 text-[11px] text-[#A6AFB5]">
                    Source: {selectedLocation.data_source} · Date: {selectedLocation.dataset_date || 'Archived'}
                  </p>
                )}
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
              <p className="mt-2 text-xs text-[#A6AFB5]">Select a pin or list item below to inspect.</p>
            )}
          </div>

          <WardProfileDrawer
            profile={profileData}
            loading={profileLoading}
            onSelectLocationId={setSelectedLocationId}
            onCompare={(locId) => navigate(`/compare?a=${encodeURIComponent(locId)}`)}
          />

          <div className="ocean-panel rounded-sm p-4">
            <h3 className="mb-2.5 text-xs font-medium uppercase tracking-wider text-[#A6AFB5]">
              Locations ({matchingLocations.length})
            </h3>
            {matchingLocations.length === 0 ? (
              <p className="py-4 text-center text-xs text-[#A6AFB5]">
                No locations match the current filter.
              </p>
            ) : (
              <ul className="max-h-[260px] space-y-1.5 overflow-y-auto pr-1">
                {matchingLocations.slice(0, 80).map((loc) => (
                  <li key={loc.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedLocationId(loc.id)}
                      className={`flex w-full items-center justify-between rounded-sm border px-2.5 py-2 text-left text-xs transition-colors ${loc.id === selectedLocationId
                        ? 'border-[#62B6C9] bg-[#31566B] text-white'
                        : 'border-white/10 bg-[#071725] text-[#F4F1EA] hover:border-[#62B6C9]/50 hover:text-white'
                        }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#62B6C9]" aria-hidden="true" />
                        <span className="truncate">{loc.name}</span>
                      </span>
                      <span className="ml-2 shrink-0 font-mono text-[10px] text-[#A6AFB5]">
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

      {/* Summary Cards */}
      <RevealOnScroll delay={60}>
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(data.summary.module_statuses).map(([key, mod]) => (
            <KpiCard
              key={key}
              title={mod.title}
              value={mod.metric}
              riskLevel={mod.risk_level}
              riskScore={mod.risk_score}
              resolution={mod.spatial_resolution}
              onClick={() => setActiveModule(key)}
            />
          ))}
        </section>
      </RevealOnScroll>
    </div>
  );
}
