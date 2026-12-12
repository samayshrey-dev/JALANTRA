import { useMemo, useState } from 'react';
import { Play } from 'lucide-react';
import { useFilters } from '../context/FilterContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useAsyncData } from '../hooks/useAsyncData';
import { usePrediction } from '../hooks/usePrediction';
import { floodService } from '../services/floodService';
import DomainIntroBanner from '../components/common/DomainIntroBanner';
import LocationSelector from '../components/common/LocationSelector';
import DomainDisclaimer from '../components/common/DomainDisclaimer';
import KpiCard from '../components/common/KpiCard';
import ChartCard from '../components/common/ChartCard';
import TrendChart from '../components/charts/TrendChart';
import RiskBadge from '../components/common/RiskBadge';
import DomainMapStage from '../components/map/DomainMapStage';
import PredictionCard from '../components/common/PredictionCard';
import EmptyState from '../components/common/EmptyState';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import ErrorState from '../components/common/ErrorState';
import DataTable from '../components/ui/DataTable';
import Accordion from '../components/ui/Accordion';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import { VERIFIED_PHOTOS } from '../data/storyMedia';

export default function FloodingPage() {
  const { selectedLocationId, selectedLocation, setSelectedLocationId } = useFilters();
  const { canWriteOperational } = useAuth();
  const { pushToast } = useToast();
  const [resolution, setResolution] = useState('zone');
  const [filterByLocation, setFilterByLocation] = useState(false);
  const [rainfallMm, setRainfallMm] = useState('165');
  const [drainageIdx, setDrainageIdx] = useState('0.45');
  const [imperviousPct, setImperviousPct] = useState('74');

  const { data, loading, error, refetch } = useAsyncData(
    () =>
      floodService.getFactors({
        resolution,
        locationId: filterByLocation ? selectedLocationId : undefined,
      }),
    [resolution, filterByLocation, selectedLocationId]
  );

  const prediction = usePrediction('flooding', floodService.assessSusceptibility);

  const handleAssess = async (e) => {
    e.preventDefault();
    const res = await prediction.submit({
      location_id: selectedLocationId,
      overrides: {
        rainfall_mm: Number(rainfallMm),
        drainage_capacity_index: Number(drainageIdx),
        impervious_surface_pct: Number(imperviousPct),
      },
    });
    if (res) {
      pushToast({
        title: 'Flood susceptibility evaluated (Mock Stub)',
        description: `Provisional score: ${res.risk_score} (${res.risk_level})`,
      });
    }
  };

  const factors = data?.factors || [];
  const topHazardChartRows = useMemo(
    () =>
      [...factors]
        .sort(
          (a, b) =>
            (b.cflows_hazard_overlap_pct ?? b.drainage_density_km_per_sq_km ?? 0) -
            (a.cflows_hazard_overlap_pct ?? a.drainage_density_km_per_sq_km ?? 0)
        )
        .slice(0, 12),
    [factors]
  );

  if (loading && !data) return <LoadingSkeleton rows={3} />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  const isMock = Boolean(data?.is_mock);
  const summary = data?.susceptibility_summary || {};
  const distribution = data?.distribution || [];

  const columns = isMock
    ? [
      { key: 'location_name', label: 'Location', sortable: true },
      { key: 'elevation_m', label: 'Elevation (m)', sortable: true, render: (r) => <span className="font-mono">{r.elevation_m ?? '—'}</span> },
      { key: 'slope_deg', label: 'Slope (°)', sortable: true, render: (r) => <span className="font-mono">{r.slope_deg ?? '—'}</span> },
      { key: 'drainage_capacity_index', label: 'Drainage Index', sortable: true, render: (r) => <span className="font-mono">{r.drainage_capacity_index}</span> },
      { key: 'rainfall_mm', label: 'Rainfall (mm)', sortable: true, render: (r) => <span className="font-mono">{r.rainfall_mm ?? '—'}</span> },
      {
        key: 'susceptibility_score',
        label: 'Status',
        render: (r) => <RiskBadge level={r.risk_level} score={r.susceptibility_score} showScore observationOnly={r.observation_only} />,
      },
    ]
    : [
      { key: 'location_name', label: resolution === 'ward' ? 'GCC Ward' : 'GCC Zone', sortable: true },
      {
        key: 'elevation_m',
        label: 'Elevation (m MSL)',
        sortable: true,
        render: (r) => <span className="font-mono text-white">{r.elevation_m ?? '—'}</span>,
      },
      {
        key: 'drainage_density_km_per_sq_km',
        label: 'SWD Density (km/km²)',
        sortable: true,
        render: (r) => <span className="font-mono text-[#62B6C9]">{r.drainage_density_km_per_sq_km ?? '—'}</span>,
      },
      {
        key: 'drainage_capacity_index',
        label: 'Drainage Index (0–1)',
        sortable: true,
        render: (r) => <span className="font-mono">{r.drainage_capacity_index}</span>,
      },
      {
        key: 'cflows_hazard_overlap_pct',
        label: 'CFLOWS Overlap (%)',
        sortable: true,
        render: (r) => (
          <span className={`font-mono ${(r.cflows_hazard_overlap_pct || 0) >= 15 ? 'text-amber-300' : 'text-[#F4F1EA]'}`}>
            {r.cflows_hazard_overlap_pct !== null && r.cflows_hazard_overlap_pct !== undefined
              ? `${r.cflows_hazard_overlap_pct}%`
              : '—'}
          </span>
        ),
      },
      {
        key: 'historical_hotspot_count',
        label: '2015/20 Hotspots',
        sortable: true,
        render: (r) => <span className="font-mono text-amber-200">{r.historical_hotspot_count ?? '—'}</span>,
      },
    ];

  return (
    <div className="space-y-6">
      <DomainIntroBanner
        eyebrow="Terrain, Drainage & CFLOWS Geography"
        title="Understanding Urban Flood Risk"
        description="Explore how Chennai's landscape, drainage and water bodies relate to areas exposed to flooding."
        badge={`Static Susceptibility · res: ${data?.resolution || resolution}`}
        photo={VERIFIED_PHOTOS.flooding}
        metaItems={[
          { label: 'Units Analyzed', value: String(summary.unit_count ?? factors.length) },
          { label: 'Stormwater Segments', value: '10,308 GCC lines' },
          { label: 'Historical Archives', value: '2015 & 2020 hotspots' },
        ]}
        actions={
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-[#A6AFB5]">Spatial Granularity</span>
              <div className="inline-flex rounded-sm border border-white/15 bg-[#071725] p-0.5" role="group" aria-label="Flood spatial resolution">
                <button
                  type="button"
                  onClick={() => {
                    setResolution('zone');
                    setFilterByLocation(false);
                  }}
                  className={`rounded-sm px-2.5 py-1.5 text-xs font-medium transition-colors ${resolution === 'zone' ? 'bg-[#31566B] text-white' : 'text-[#A6AFB5] hover:text-white'
                    }`}
                >
                  GCC Zones (15)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setResolution('ward');
                    setFilterByLocation(false);
                  }}
                  className={`rounded-sm px-2.5 py-1.5 text-xs font-medium transition-colors ${resolution === 'ward' ? 'bg-[#31566B] text-white' : 'text-[#A6AFB5] hover:text-white'
                    }`}
                >
                  GCC Wards (200)
                </button>
              </div>
            </div>
            <LocationSelector
              locationTypeFilter={resolution}
              label={`Focus ${resolution === 'ward' ? 'Ward' : 'Zone'}`}
              onChange={(id) => {
                setSelectedLocationId(id);
                setFilterByLocation(true);
              }}
            />
            {filterByLocation && (
              <Button variant="ghost" size="sm" onClick={() => setFilterByLocation(false)}>
                Show All {resolution === 'ward' ? '200 Wards' : '15 Zones'}
              </Button>
            )}
          </div>
        }
      />

      <DomainDisclaimer title="Methodological Scope — Static Susceptibility Only (Not Real-Time Forecasting)" tone="warning">
        {data.disclaimer}
      </DomainDisclaimer>

      <DomainMapStage
        activeModule="flooding"
        visibleModules={['flooding', 'rivers', 'hotspots']}
        locationType={resolution}
        selectedLocation={selectedLocation}
        onSelectLocationId={(id) => {
          setSelectedLocationId(id);
          setFilterByLocation(true);
        }}
        eyebrow={`GCC ${resolution === 'ward' ? '200 Wards' : '15 Zones'} · Terrain, SWD & CFLOWS`}
        title="Static Flood Susceptibility Geography"
        explanation="Overlays FABDEM bare-earth elevation, GCC stormwater drain density, CFLOWS hazard areas, and recorded 2015/2020 inundation hotspots across Greater Chennai."
        metrics={[
          { label: 'Units Analyzed', value: summary.unit_count ?? factors.length },
          { label: 'Median Elevation', value: summary.median_elevation_m != null ? `${summary.median_elevation_m} m` : '—' },
          { label: 'SWD Density', value: summary.mean_drainage_density_km_per_sq_km != null ? `${summary.mean_drainage_density_km_per_sq_km} km/km²` : '—' },
          { label: 'CFLOWS High-Hazard', value: summary.total_cflows_high_hazard_sq_km != null ? `${summary.total_cflows_high_hazard_sq_km} km²` : '—' },
        ]}
        sourceText="GCC SWD + FABDEM + CFLOWS"
        resolutionText={data?.resolution || resolution}
        isMock={isMock}
        caution="Static structural vulnerability only; NOT real-time storm forecasting or live inundation monitoring."
      />

      {!isMock && (
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <KpiCard
            title="Spatial Units Analyzed"
            value={summary.unit_count}
            unit={resolution === 'ward' ? 'wards' : 'zones'}
            resolution={resolution}
          />
          <KpiCard
            title="Median Bare-Earth Elevation"
            value={summary.median_elevation_m}
            unit="m MSL"
            subtitle="FABDEM terrain baseline"
          />
          <KpiCard
            title="Mean SWD Drainage Density"
            value={summary.mean_drainage_density_km_per_sq_km}
            unit="km/km²"
            subtitle="GCC 2023 surveyed drains"
          />
          <KpiCard
            title="CFLOWS Overlap & Hotspots"
            value={summary.total_historical_hotspots}
            unit={`pts (${summary.total_cflows_high_hazard_sq_km} km²)`}
            subtitle="2015/2020 hotspots & high hazard"
          />
        </section>
      )}

      {factors.length === 0 ? (
        <EmptyState
          title="No flood susceptibility units match current filter"
          description="Clear the single location focus to inspect all GCC zones or wards."
          action={
            <Button variant="secondary" size="sm" onClick={() => setFilterByLocation(false)}>
              Show All Units
            </Button>
          }
        />
      ) : (
        <>
          <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <ChartCard
              title={isMock ? 'Susceptibility Distribution by Band (Mock)' : 'Elevation Distribution Across Units'}
              subtitle="Count of GCC zones/wards grouped by FABDEM mean elevation (m MSL)"
              badge={isMock ? 'is_mock: true' : 'FABDEM MSL'}
            >
              <TrendChart
                type="bar"
                data={distribution}
                xKey="band"
                series={[{ dataKey: 'zones', name: resolution === 'ward' ? 'Wards' : 'Zones', color: '#62B6C9' }]}
              />
            </ChartCard>

            {isMock ? (
              <ChartCard
                title="Rainfall vs. Impervious Surface Factors (Mock)"
                subtitle="Scenario rainfall (mm) and impervious cover (%)"
                badge="is_mock: true"
              >
                <TrendChart
                  type="bar"
                  data={factors}
                  xKey="location_name"
                  series={[
                    { dataKey: 'rainfall_mm', name: 'Rainfall (mm)', color: '#62B6C9' },
                    { dataKey: 'impervious_surface_pct', name: 'Impervious (%)', color: '#D8A338' },
                  ]}
                />
              </ChartCard>
            ) : (
              <ChartCard
                title={`Top ${topHazardChartRows.length} by CFLOWS High-Hazard Overlap & SWD Density`}
                subtitle="Verified CFLOWS high/very-high area share (%) and stormwater drain density (km/km²)"
                badge={`res: ${resolution}`}
              >
                <TrendChart
                  type="bar"
                  data={topHazardChartRows}
                  xKey="location_name"
                  series={[
                    { dataKey: 'cflows_hazard_overlap_pct', name: 'CFLOWS Overlap (%)', color: '#D8A338' },
                    { dataKey: 'drainage_density_km_per_sq_km', name: 'SWD Density (km/km²)', color: '#62B6C9' },
                  ]}
                />
              </ChartCard>
            )}
          </section>

          <ChartCard
            title={
              isMock
                ? 'Terrain & Drainage Indicators by Zone (Mock)'
                : `Verified Static Terrain, SWD Drainage & CFLOWS Table (${factors.length} ${resolution}s)`
            }
            subtitle="Descriptive structural indicators only — no fabricated ML susceptibility probabilities"
            badge={isMock ? 'is_mock: true' : 'no ML probability'}
          >
            <DataTable columns={columns} rows={factors} rowKey="location_id" pageSize={10} />
          </ChartCard>
        </>
      )}

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <form
          onSubmit={handleAssess}
          className="ocean-panel space-y-4 rounded p-5 lg:col-span-2"
        >
          <div>
            <h2 className="text-sm font-medium text-[#F4F8FF]">
              Scenario Susceptibility Evaluator (Mock Stub)
            </h2>
            <p className="mt-0.5 text-xs text-[#A8BCD6]">
              Test terrain sensitivity under hypothetical rainfall scenarios (not a live forecast).
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              label="Rainfall"
              unit="mm"
              type="number"
              min="0"
              value={rainfallMm}
              onChange={(e) => setRainfallMm(e.target.value)}
              error={prediction.validationErrors.rainfall_mm}
            />
            <Input
              label="Drainage"
              unit="0–1"
              type="number"
              min="0"
              max="1"
              step="0.01"
              value={drainageIdx}
              onChange={(e) => setDrainageIdx(e.target.value)}
              error={prediction.validationErrors.drainage_capacity_index}
            />
            <Input
              label="Impervious"
              unit="%"
              type="number"
              min="0"
              max="100"
              value={imperviousPct}
              onChange={(e) => setImperviousPct(e.target.value)}
              error={prediction.validationErrors.impervious_surface_pct}
            />
          </div>
          <Button
            type="submit"
            variant="primary"
            disabled={!canWriteOperational || prediction.submitting || !selectedLocationId}
            className="w-full"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            {prediction.submitting ? 'Evaluating...' : 'Evaluate Susceptibility'}
          </Button>
          {!canWriteOperational && (
            <p className="mt-2 text-[11px] text-amber-300">
              Viewer role is read-only. Sign in as Analyst or Admin to evaluate susceptibility.
            </p>
          )}
        </form>

        <div className="lg:col-span-3">
          {prediction.result ? (
            <PredictionCard
              prediction={prediction.result}
              title={`Susceptibility Output — ${selectedLocation?.name || 'Zone'}`}
            />
          ) : (
            <Accordion
              items={[
                {
                  title: 'Why Susceptibility Mapping Is Not Real-Time Flood Forecasting',
                  content:
                    'Flood susceptibility ranks structural vulnerability from FABDEM elevation, surveyed SWD drainage density, CFLOWS hazard zones, and 2015/2020 hotspot history. Live forecasting requires real-time tide/gauge telemetry and hydrodynamic routing.',
                },
                {
                  title: 'Chennai Verified GIS Layers in PostGIS',
                  content:
                    'All 200 GCC 2022 wards, 15 zones, 10,308 SWD segments, 15,524 CFLOWS hazard polygons, and 380 historical inundation hotspots are processed in EPSG:32644 and exchanged in EPSG:4326.',
                },
              ]}
            />
          )}
        </div>
      </section>
    </div>
  );
}
