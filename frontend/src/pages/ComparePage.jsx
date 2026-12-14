import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeftRight, AlertTriangle, CheckCircle2, Layers } from 'lucide-react';
import { useFilters } from '../context/FilterContext';
import { useAsyncData } from '../hooks/useAsyncData';
import { locationService } from '../services/locationService';
import PageHeader from '../components/common/PageHeader';
import ChartCard from '../components/common/ChartCard';
import TrendChart from '../components/charts/TrendChart';
import EmptyState from '../components/common/EmptyState';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import ErrorState from '../components/common/ErrorState';
import Select from '../components/ui/Select';
import Button from '../components/ui/Button';

const GRANULARITY_FILTERS = [
  { key: 'ward', label: 'GCC Wards' },
  { key: 'zone', label: 'GCC Zones' },
  { key: 'station', label: 'Monitoring Stations' },
  { key: 'all', label: 'All Granularities' },
];

function ProfileSummaryCard({ title, profile }) {
  if (!profile?.location) return null;
  const loc = profile.location;
  const terrain = profile.terrain_and_infrastructure;
  const gw = profile.groundwater_station;
  const wq = profile.water_quality_station;

  return (
    <article className="ocean-panel space-y-3 rounded-sm p-5">
      <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-3">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#62B6C9]">
            {title} · {loc.location_type}
          </span>
          <h2 className="mt-0.5 font-display text-lg font-normal text-white">{loc.name}</h2>
          <p className="font-mono text-[11px] text-[#A6AFB5]">
            {loc.code}
            {loc.parent ? ` · ${loc.parent.name}` : ''}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-sm border px-2 py-0.5 font-mono text-[10px] ${
            loc.is_mock
              ? 'border-amber-400/40 bg-amber-950/40 text-amber-200'
              : 'border-[#62B6C9]/40 bg-[#102A3A] text-[#62B6C9]'
          }`}
        >
          {loc.is_mock ? 'MOCK' : 'VERIFIED'}
        </span>
      </div>

      <dl className="grid grid-cols-2 gap-3 text-xs">
        <div>
          <dt className="text-[#A6AFB5]">Elevation</dt>
          <dd className="font-mono text-white">
            {loc.elevation_m != null ? `${loc.elevation_m} m MSL` : '—'}
          </dd>
        </div>
        <div>
          <dt className="text-[#A6AFB5]">Area</dt>
          <dd className="font-mono text-white">
            {loc.area_sq_km != null ? `${loc.area_sq_km} km²` : '—'}
          </dd>
        </div>
        {terrain && (
          <>
            <div>
              <dt className="text-[#A6AFB5]">SWD Drainage Density</dt>
              <dd className="font-mono text-white">
                {terrain.drainage_density_km_per_sq_km != null
                  ? `${terrain.drainage_density_km_per_sq_km} km/km²`
                  : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[#A6AFB5]">2015/2020 Hotspots</dt>
              <dd className="font-mono text-amber-200">
                {terrain.historical_hotspot_count ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[#A6AFB5]">CFLOWS Overlap</dt>
              <dd className="font-mono text-white">
                {terrain.cflows_hazard_overlap_pct != null
                  ? `${terrain.cflows_hazard_overlap_pct}%`
                  : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[#A6AFB5]">Drainage Index</dt>
              <dd className="font-mono text-white">{terrain.drainage_capacity_index ?? '—'}</dd>
            </div>
          </>
        )}
        {gw && (
          <>
            <div>
              <dt className="text-[#A6AFB5]">Latest Depth</dt>
              <dd className="font-mono text-[#62B6C9]">{gw.latest_depth_m} m bgl</dd>
            </div>
            <div>
              <dt className="text-[#A6AFB5]">Median Depth ({gw.observation_count} obs)</dt>
              <dd className="font-mono text-white">{gw.median_depth_m} m bgl</dd>
            </div>
          </>
        )}
        {wq && (
          <>
            <div>
              <dt className="text-[#A6AFB5]">Water-Quality Samples</dt>
              <dd className="font-mono text-[#62B6C9]">{wq.sample_count}</dd>
            </div>
            <div>
              <dt className="text-[#A6AFB5]">Median TDS / pH</dt>
              <dd className="font-mono text-white">
                {wq.parameters?.tds_mg_l?.median ?? '—'} mg/L ·{' '}
                {wq.parameters?.ph?.median ?? '—'} pH
              </dd>
            </div>
          </>
        )}
      </dl>

      <p className="border-t border-white/10 pt-2 text-[11px] text-[#A6AFB5]">
        Source: {loc.dataset_source || 'PostGIS Registry'} ({loc.dataset_date || 'Archived'})
      </p>
    </article>
  );
}

export default function ComparePage() {
  const { locations } = useFilters();
  const [searchParams, setSearchParams] = useSearchParams();
  const [granularity, setGranularity] = useState('all');

  const filteredLocations = useMemo(() => {
    if (granularity === 'all') return locations;
    return locations.filter((l) => l.location_type === granularity);
  }, [locations, granularity]);

  const paramA = searchParams.get('a') || '';
  const paramB = searchParams.get('b') || '';

  const [locationAId, setLocationAId] = useState(paramA);
  const [locationBId, setLocationBId] = useState(paramB);

  useEffect(() => {
    if (filteredLocations.length === 0) return;
    if (!locationAId || !filteredLocations.some((l) => l.id === locationAId)) {
      const preferred =
        filteredLocations.find((l) => l.location_type === 'ward') || filteredLocations[0];
      setLocationAId(preferred?.id || '');
    }
    if (!locationBId || !filteredLocations.some((l) => l.id === locationBId)) {
      const targetType =
        filteredLocations.find((l) => l.id === (locationAId || filteredLocations[0]?.id))
          ?.location_type || filteredLocations[0]?.location_type;
      const candidate =
        filteredLocations.find(
          (l) => l.location_type === targetType && l.id !== locationAId
        ) || filteredLocations[1] || filteredLocations[0];
      setLocationBId(candidate?.id || '');
    }
  }, [filteredLocations, locationAId, locationBId]);

  const locationOptions = useMemo(
    () =>
      filteredLocations.map((loc) => ({
        value: loc.id,
        label: loc.name,
        meta: `${loc.location_type} · ${loc.code}`,
      })),
    [filteredLocations]
  );

  const { data, loading, error, refetch } = useAsyncData(
    () => {
      if (!locationAId || !locationBId) return Promise.resolve(null);
      return locationService.compareLocations(locationAId, locationBId);
    },
    [locationAId, locationBId]
  );

  const handleSelectA = (id) => {
    setLocationAId(id);
    setSearchParams({ a: id, b: locationBId });
  };

  const handleSelectB = (id) => {
    setLocationBId(id);
    setSearchParams({ a: locationAId, b: id });
  };

  const handleSwap = () => {
    setLocationAId(locationBId);
    setLocationBId(locationAId);
    setSearchParams({ a: locationBId, b: locationAId });
  };

  const gwSeriesComparison = useMemo(() => {
    const sA = data?.location_a?.groundwater_station?.series || [];
    const sB = data?.location_b?.groundwater_station?.series || [];
    if (sA.length === 0 || sB.length === 0) return [];
    const map = new Map();
    sA.forEach((pt) => {
      map.set(pt.recorded_at, { recorded_at: pt.recorded_at, a: pt.depth_m_bgl });
    });
    sB.forEach((pt) => {
      const prev = map.get(pt.recorded_at) || { recorded_at: pt.recorded_at };
      map.set(pt.recorded_at, { ...prev, b: pt.depth_m_bgl });
    });
    return Array.from(map.values()).sort((x, y) => x.recorded_at.localeCompare(y.recorded_at));
  }, [data]);

  const comparableBarRows = useMemo(() => {
    const metrics = data?.comparable_metrics || [];
    return metrics
      .filter((m) => m.value_a != null || m.value_b != null)
      .slice(0, 6)
      .map((m) => ({
        metric: m.label.replace('Surveyed ', '').replace('Historical Flood ', ''),
        a: m.value_a,
        b: m.value_b,
      }));
  }, [data]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Two-Location Comparison"
        subtitle="Compare any two verified Chennai wards, zones, or monitoring stations side-by-side without interpolating across differing spatial scales."
        badge="Chennai PostGIS · Honest Scale Check"
        breadcrumbs={[{ label: 'JALNETRA', to: '/' }, { label: 'Intelligence' }, { label: 'Compare' }]}
      />

      <section className="ocean-panel space-y-4 rounded-sm p-5">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Granularity scope">
          <span className="flex items-center gap-1.5 text-xs font-medium text-[#A6AFB5]">
            <Layers className="h-3.5 w-3.5 text-[#62B6C9]" aria-hidden="true" />
            Filter Scope:
          </span>
          {GRANULARITY_FILTERS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setGranularity(opt.key)}
              className={`rounded-sm border px-3 py-1 text-xs transition-colors ${
                granularity === opt.key
                  ? 'border-[#62B6C9] bg-[#31566B] text-white'
                  : 'border-white/15 bg-[#071725] text-[#A6AFB5] hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-[1fr_auto_1fr]">
          <Select
            label="Location A"
            searchable
            ariaLabel="Select Location A"
            value={locationAId}
            onChange={handleSelectA}
            options={locationOptions}
            searchPlaceholder="Search ward, zone, station..."
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            aria-label="Swap locations"
            onClick={handleSwap}
            disabled={!locationAId || !locationBId}
          >
            <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
            Swap
          </Button>
          <Select
            label="Location B"
            searchable
            ariaLabel="Select Location B"
            value={locationBId}
            onChange={handleSelectB}
            options={locationOptions}
            searchPlaceholder="Search ward, zone, station..."
          />
        </div>
      </section>

      {loading && !data ? (
        <LoadingSkeleton rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={refetch} />
      ) : !data ? (
        <EmptyState
          title="Select two locations to compare"
          description="Pick Location A and Location B above to inspect their verified terrain, drainage, groundwater, or water-quality metrics."
        />
      ) : (
        <div className="space-y-6">
          <div
            className={`flex items-start gap-3 rounded-sm border p-4 text-xs ${
              data.comparability?.is_scientifically_comparable
                ? 'border-[#62B6C9]/40 bg-[#102A3A] text-[#F4F1EA]'
                : 'border-amber-400/40 bg-amber-950/30 text-amber-100'
            }`}
          >
            {data.comparability?.is_scientifically_comparable ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#62B6C9]" aria-hidden="true" />
            ) : (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
            )}
            <div className="space-y-1.5">
              <p className="font-medium text-white">
                {data.comparability?.is_scientifically_comparable
                  ? `Comparable Spatial Granularity (${data.comparability.granularity_a} vs ${data.comparability.granularity_b})`
                  : `Comparability Constraint (${data.comparability?.granularity_a} vs ${data.comparability?.granularity_b})`}
              </p>
              <p className="text-[#A6AFB5]">{data.comparability?.note}</p>
              {data.comparability?.incompatibility_reasons?.length > 0 && (
                <ul className="list-disc space-y-0.5 pl-4 text-[11px] text-amber-200/90">
                  {data.comparability.incompatibility_reasons.map((reason, idx) => (
                    <li key={idx}>{reason}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <ProfileSummaryCard title="Location A" profile={data.location_a} />
            <ProfileSummaryCard title="Location B" profile={data.location_b} />
          </section>

          {data.comparable_metrics?.length > 0 && (
            <ChartCard
              title="Verified Side-by-Side Metric Comparison"
              subtitle="Direct PostGIS & historical telemetry comparisons across matching units, granularity, and observation windows"
              badge={data.is_mock ? 'is_mock: true' : `${data.comparable_metrics.length} metrics`}
            >
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-[#A6AFB5]">
                      <th className="py-2 pr-4">Metric</th>
                      <th className="py-2 pr-4">Unit</th>
                      <th className="py-2 pr-4">{data.location_a?.location?.name}</th>
                      <th className="py-2 pr-4">{data.location_b?.location?.name}</th>
                      <th className="py-2 pr-4">Δ (B − A)</th>
                      <th className="py-2">Windows</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {data.comparable_metrics.map((row) => (
                      <tr key={row.key}>
                        <td className="py-2.5 pr-4 font-medium text-white">{row.label}</td>
                        <td className="py-2.5 pr-4 font-mono text-[#A6AFB5]">{row.unit}</td>
                        <td className="py-2.5 pr-4 font-mono text-[#F4F1EA]">
                          {row.value_a ?? '—'}
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-[#F4F1EA]">
                          {row.value_b ?? '—'}
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-[#62B6C9]">
                          {row.delta_b_minus_a != null
                            ? `${row.delta_b_minus_a > 0 ? '+' : ''}${row.delta_b_minus_a}`
                            : '—'}
                        </td>
                        <td className="py-2.5 font-mono text-[10px] text-[#A6AFB5]">
                          {row.period_a || '—'} vs {row.period_b || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </ChartCard>
          )}

          {data.comparability?.skipped_comparisons?.length > 0 && (
            <ChartCard
              title="Skipped / Non-Comparable Domains"
              subtitle="Differences intentionally withheld because periods, units, media, or spatial scales are incompatible"
              badge={`${data.comparability.skipped_comparisons.length} omitted`}
            >
              <ul className="space-y-2 text-xs">
                {data.comparability.skipped_comparisons.map((item, idx) => (
                  <li
                    key={`${item.domain}-${idx}`}
                    className="rounded-sm border border-amber-400/25 bg-[#071725] p-3"
                  >
                    <span className="font-mono text-[11px] uppercase text-amber-200">
                      {item.domain}
                    </span>
                    <p className="mt-0.5 text-[#F4F1EA]">{item.reason}</p>
                  </li>
                ))}
              </ul>
            </ChartCard>
          )}

          {gwSeriesComparison.length > 0 ? (
            <ChartCard
              title="Groundwater Depth Timeline Comparison (m bgl)"
              subtitle="Observed CGWB well timelines overlaid without filling missing dates"
              badge="station · m bgl"
            >
              <TrendChart
                data={gwSeriesComparison}
                xKey="recorded_at"
                yUnit="m"
                series={[
                  {
                    dataKey: 'a',
                    name: `${data.location_a?.location?.name} (m bgl)`,
                    color: '#62B6C9',
                  },
                  {
                    dataKey: 'b',
                    name: `${data.location_b?.location?.name} (m bgl)`,
                    color: '#D8A338',
                  },
                ]}
              />
            </ChartCard>
          ) : comparableBarRows.length > 0 ? (
            <ChartCard
              title="Comparable Indicators Overview"
              subtitle="Side-by-side metric magnitude comparison"
              badge={data.comparability?.granularity_a}
            >
              <TrendChart
                type="bar"
                data={comparableBarRows}
                xKey="metric"
                series={[
                  { dataKey: 'a', name: data.location_a?.location?.name || 'Location A', color: '#62B6C9' },
                  { dataKey: 'b', name: data.location_b?.location?.name || 'Location B', color: '#D8A338' },
                ]}
              />
            </ChartCard>
          ) : null}
        </div>
      )}
    </div>
  );
}
