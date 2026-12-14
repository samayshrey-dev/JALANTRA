import { useMemo, useState } from 'react';
import { CloudRain, Play } from 'lucide-react';
import { useFilters } from '../context/FilterContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useAsyncData } from '../hooks/useAsyncData';
import { usePrediction } from '../hooks/usePrediction';
import { groundwaterService } from '../services/groundwaterService';
import DomainIntroBanner from '../components/common/DomainIntroBanner';
import LocationSelector from '../components/common/LocationSelector';
import KpiCard from '../components/common/KpiCard';
import ChartCard from '../components/common/ChartCard';
import TrendChart from '../components/charts/TrendChart';
import PredictionCard from '../components/common/PredictionCard';
import EmptyState from '../components/common/EmptyState';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import ErrorState from '../components/common/ErrorState';
import DomainDisclaimer from '../components/common/DomainDisclaimer';
import Tabs from '../components/ui/Tabs';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import DataTable from '../components/ui/DataTable';
import DomainMapStage from '../components/map/DomainMapStage';
import { VERIFIED_PHOTOS } from '../data/storyMedia';

const RANGE_OPTIONS = [
  { key: '1y', label: '1Y' },
  { key: '5y', label: '5Y' },
  { key: '10y', label: '10Y' },
  { key: 'all', label: 'All' },
];

const SERIES_COLORS = ['#62B6C9', '#31566B', '#D8A338', '#2E9E6B'];

export default function GroundwaterPage() {
  const { selectedLocationId, setSelectedLocationId, selectedLocation, dateRange, setDateRange } = useFilters();
  const { canWriteOperational } = useAuth();
  const { pushToast } = useToast();
  const [activeTab, setActiveTab] = useState('trends');
  const [compareIds, setCompareIds] = useState([]);
  const [horizonDays, setHorizonDays] = useState('30');
  const [currentDepth, setCurrentDepth] = useState('10.6');
  const [rainfallMm, setRainfallMm] = useState('140');
  const [extractionMld, setExtractionMld] = useState('12.5');

  const { data, loading, error, refetch } = useAsyncData(
    () =>
      groundwaterService.getMeasurements({
        locationId: selectedLocationId,
        range: dateRange,
        locationIds: compareIds,
      }),
    [selectedLocationId, dateRange, compareIds]
  );

  const prediction = usePrediction('groundwater', groundwaterService.predict);

  const handlePredict = async (e) => {
    e.preventDefault();
    const res = await prediction.submit({
      location_id: selectedLocationId || data?.location_id,
      horizon_days: Number(horizonDays),
      overrides: {
        current_depth_m: Number(currentDepth),
        rainfall_mm: Number(rainfallMm),
        extraction_rate_mld: Number(extractionMld),
      },
    });
    if (res) {
      pushToast({
        title: 'Groundwater forecast completed (Mock Stub)',
        description: `Projected depth: ${res.predicted_value} ${res.unit}`,
        tone: 'info',
      });
    }
  };

  // Merge multi-station series cleanly into date-indexed rows without interpolation
  const multiStationChart = useMemo(() => {
    const list = data?.station_series || [];
    if (list.length === 0) return { rows: [], series: [] };
    const dateMap = new Map();
    list.forEach((st, idx) => {
      const key = `st_${idx}`;
      (st.series || []).forEach((pt) => {
        if (!dateMap.has(pt.recorded_at)) {
          dateMap.set(pt.recorded_at, { recorded_at: pt.recorded_at });
        }
        dateMap.get(pt.recorded_at)[key] = pt.depth_m_bgl;
      });
    });
    const rows = Array.from(dateMap.values()).sort((a, b) =>
      a.recorded_at.localeCompare(b.recorded_at)
    );
    const series = list.map((st, idx) => ({
      dataKey: `st_${idx}`,
      name: `${st.location_name} (m bgl)`,
      color: SERIES_COLORS[idx % SERIES_COLORS.length],
    }));
    return { rows, series };
  }, [data?.station_series]);

  const toggleCompareStation = (locId) => {
    setCompareIds((prev) => {
      if (prev.includes(locId)) return prev.filter((id) => id !== locId);
      if (prev.length >= 4) {
        pushToast({
          title: 'Maximum 4 comparison stations',
          description: 'Deselect a station before adding another overlay.',
          tone: 'info',
        });
        return prev;
      }
      return [...prev, locId];
    });
  };

  if (loading && !data) return <LoadingSkeleton rows={3} />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  const isMock = Boolean(data?.is_mock);
  const stats = data?.descriptive_stats || {};
  const rainCorr = data?.rainfall_correlation || {};
  const comparisons = data?.comparisons || [];
  const aliasGroups = (data?.alias_groups || []).filter((g) => g.is_aliased_group);
  const unverifiedPairs = data?.unverified_name_pairs || [];
  const trend = data?.trend || [];
  const rainOverlapTrend = trend.filter((t) => t.rainfall_mm !== null && t.rainfall_mm !== undefined);

  const comparisonColumns = [
    {
      key: 'location_name',
      label: 'Station',
      sortable: true,
      render: (r) => (
        <div>
          <span className="text-white">{r.location_name}</span>
          {r.is_aliased_group && r.canonical_station_name && (
            <span className="block font-mono text-[10px] text-[#62B6C9]">
              Cluster: {r.canonical_station_name}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'latest_depth_m',
      label: 'Latest (m bgl)',
      sortable: true,
      render: (r) => <span className="font-mono text-white">{r.latest_depth_m}</span>,
    },
    {
      key: 'min_depth_m',
      label: 'Min (m)',
      sortable: true,
      render: (r) => <span className="font-mono">{r.min_depth_m ?? '—'}</span>,
    },
    {
      key: 'median_depth_m',
      label: 'Median (m)',
      sortable: true,
      render: (r) => <span className="font-mono text-[#62B6C9]">{r.median_depth_m ?? '—'}</span>,
    },
    {
      key: 'max_depth_m',
      label: 'Max (m)',
      sortable: true,
      render: (r) => <span className="font-mono">{r.max_depth_m ?? '—'}</span>,
    },
    {
      key: 'net_observed_change_m',
      label: 'Net Change',
      sortable: true,
      render: (r) => {
        const val = r.net_observed_change_m;
        if (val === null || val === undefined) return '—';
        return (
          <span className={`font-mono ${val > 0 ? 'text-amber-300' : 'text-emerald-300'}`}>
            {val > 0 ? `+${val}` : val} m
          </span>
        );
      },
    },
    {
      key: 'pre_monsoon_m',
      label: 'Pre-Monsoon',
      sortable: true,
      render: (r) => <span className="font-mono">{r.pre_monsoon_m ?? '—'}</span>,
    },
    {
      key: 'post_monsoon_m',
      label: 'Post-Monsoon',
      sortable: true,
      render: (r) => <span className="font-mono">{r.post_monsoon_m ?? '—'}</span>,
    },
    {
      key: 'record_count',
      label: 'Readings',
      sortable: true,
      render: (r) => <span className="font-mono text-[#A6AFB5]">{r.record_count ?? '—'}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <DomainIntroBanner
        eyebrow="CGWB Monitoring Network"
        title="Groundwater Across Chennai"
        description="Explore recorded groundwater measurements and understand how levels change across monitoring locations."
        badge={`Unit: m bgl · res: ${data?.spatial_resolution || 'station'}`}
        photo={VERIFIED_PHOTOS.groundwaterWell}
        metaItems={[
          { label: 'Latest Depth', value: data.latest_depth_m != null ? `${data.latest_depth_m} m bgl` : '—' },
          { label: 'Stations Loaded', value: String(stats.station_count ?? comparisons.length) },
          { label: 'Source', value: data.provenance?.source || 'CGWB via NWIC' },
        ]}
        actions={
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-[#A6AFB5]">Observation Window</span>
              <div className="inline-flex rounded-sm border border-white/15 bg-[#071725] p-0.5" role="group" aria-label="Groundwater timeframe filter">
                {RANGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setDateRange(opt.key)}
                    className={`rounded-sm px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      dateRange === opt.key
                        ? 'bg-[#31566B] text-white'
                        : 'text-[#A6AFB5] hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <LocationSelector filterModule="groundwater" locationTypeFilter="station" />
          </div>
        }
      />

      <DomainMapStage
        activeModule="groundwater"
        visibleModules={['groundwater', 'gwr_blocks']}
        locationType="station"
        selectedLocation={selectedLocation}
        onSelectLocationId={setSelectedLocationId}
        eyebrow="CGWB Monitoring Network & GWR Blocks"
        title="Groundwater Level (m bgl)"
        explanation="Higher metres below ground level (m bgl) mean water rests deeper underground. Select any CGWB monitoring pin on the map to focus its historical depth record."
        metrics={[
          { label: 'Latest Depth', value: data.latest_depth_m != null ? `${data.latest_depth_m} m bgl` : '—' },
          { label: 'Median Depth', value: stats.median_depth_m != null ? `${stats.median_depth_m} m bgl` : '—' },
          { label: 'Stations Loaded', value: stats.station_count ?? comparisons.length },
          { label: 'Window', value: stats.observation_start_date && stats.observation_end_date ? `${stats.observation_start_date} – ${stats.observation_end_date}` : dateRange.toUpperCase() },
        ]}
        sourceText={data.provenance?.source || 'CGWB via NWIC'}
        resolutionText={data.spatial_resolution || 'station'}
        isMock={isMock}
        caution="Measured historical telemetry only; future projections require Member 1 trained ML models."
      />

      {/* Descriptive Statistics KPIs */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Latest Water Table Depth"
          value={data.latest_depth_m}
          unit="m bgl"
          subtitle={selectedLocation?.name || 'Active CGWB Station'}
          resolution={data.spatial_resolution}
        />
        <KpiCard
          title="Median / Range (Min–Max)"
          value={stats.median_depth_m ?? data.latest_depth_m}
          unit="m bgl"
          subtitle={
            stats.min_depth_m != null && stats.max_depth_m != null
              ? `Min ${stats.min_depth_m} m · Max ${stats.max_depth_m} m`
              : 'No range statistics available'
          }
          resolution={data.spatial_resolution}
        />
        <KpiCard
          title="Net Observed Change"
          value={
            (stats.net_observed_change_m ?? data.seasonal_change_m) > 0
              ? `+${stats.net_observed_change_m ?? data.seasonal_change_m}`
              : (stats.net_observed_change_m ?? data.seasonal_change_m)
          }
          unit="m bgl"
          subtitle="Observed change across selected window"
          riskLevel={null}
        />
        <KpiCard
          title="Paired Rainfall Corr. (2021–25)"
          value={rainCorr.pearson_r !== null && rainCorr.pearson_r !== undefined ? rainCorr.pearson_r : '—'}
          unit={rainCorr.paired_months ? `r (${rainCorr.paired_months} mo)` : ''}
          subtitle={rainCorr.pearson_r !== null ? 'Co-occurring TN gauge months only' : 'Need >= 6 paired months'}
        />
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          activeTab={activeTab}
          onChange={setActiveTab}
          tabs={[
            { key: 'trends', label: 'Depth & Seasonal Trends' },
            { key: 'multi', label: 'Multi-Station Overlay', count: compareIds.length || multiStationChart.series.length },
            { key: 'comparisons', label: 'Station Statistics Table', count: comparisons.length },
            { key: 'aliases', label: 'Alias & Pair Audit', count: aliasGroups.length + unverifiedPairs.length },
          ]}
        />
        {data.provenance?.source && (
          <span className="font-mono text-[11px] text-[#7E95B3]">
            Source: {data.provenance.source} ({data.provenance.date || 'Archived'})
          </span>
        )}
      </div>

      {trend.length === 0 && comparisons.length === 0 ? (
        <EmptyState
          title="No groundwater observations in this timeframe"
          description="Try selecting All or 10Y observation window, or pick a different CGWB well."
          action={
            <Button variant="secondary" size="sm" onClick={() => setDateRange('all')}>
              Reset to All History
            </Button>
          }
        />
      ) : activeTab === 'trends' ? (
        <div className="space-y-5">
          <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <ChartCard
              title={isMock ? 'Historical Groundwater Depth Trend (Mock)' : 'Observed Groundwater Depth (m bgl)'}
              subtitle="Recorded station observations — higher values indicate deeper water table (never extrapolated)"
              badge={isMock ? 'is_mock: true' : `${dateRange.toUpperCase()} · CGWB`}
            >
              <TrendChart
                data={trend}
                xKey="month"
                yUnit="m"
                series={[{ dataKey: 'depth_m_bgl', name: 'Observed Depth (m bgl)', color: '#1677FF' }]}
              />
            </ChartCard>

            <ChartCard
              title={isMock ? 'Seasonal Comparison (Mock)' : 'Seasonal Depth Readings (Pre- vs Post-Monsoon)'}
              subtitle="Measured seasonal split (Jan–Jun vs Jul–Dec) in m bgl"
              badge={isMock ? 'is_mock: true' : 'seasonal'}
            >
              <TrendChart
                type="bar"
                data={trend}
                xKey="month"
                yUnit="m"
                series={[
                  { dataKey: 'pre_monsoon', name: 'Pre-Monsoon (m bgl)', color: '#D97706' },
                  { dataKey: 'post_monsoon', name: 'Post-Monsoon (m bgl)', color: '#0EA5E9' },
                ]}
              />
            </ChartCard>
          </section>

          {rainOverlapTrend.length > 0 && (
            <ChartCard
              title="Co-Occurring Monthly Rainfall Pairing (2021–2025)"
              subtitle={rainCorr.note || 'TN SW GW telemetry monthly precipitation paired solely across overlapping months.'}
              badge={`${rainOverlapTrend.length} paired pts`}
              actions={<CloudRain className="h-4 w-4 text-[#28D7FF]" />}
            >
              <TrendChart
                type="bar"
                data={rainOverlapTrend}
                xKey="month"
                yUnit="mm"
                series={[
                  { dataKey: 'rainfall_mm', name: 'Monthly Rainfall (mm)', color: '#28D7FF' },
                  { dataKey: 'depth_m_bgl', name: 'Water Depth (m bgl)', color: '#FBBF24' },
                ]}
              />
            </ChartCard>
          )}
        </div>
      ) : activeTab === 'multi' ? (
        <div className="space-y-4">
          <div className="ocean-panel rounded p-4">
            <p className="mb-2.5 text-xs font-medium text-[#F4F8FF]">
              Compare Stations Side-by-Side (Select up to 4):
            </p>
            <div className="flex flex-wrap gap-2">
              {comparisons.slice(0, 16).map((st) => {
                const active = compareIds.includes(st.location_id);
                return (
                  <button
                    key={st.location_id}
                    type="button"
                    onClick={() => toggleCompareStation(st.location_id)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                      active
                        ? 'border-[#28D7FF] bg-[#1677FF]/25 text-[#28D7FF]'
                        : 'border-white/10 bg-[#050C1A] text-[#A8BCD6] hover:text-white'
                    }`}
                  >
                    {st.location_name} ({st.latest_depth_m}m)
                  </button>
                );
              })}
            </div>
          </div>

          <ChartCard
            title="Multi-Station Observed Depth Comparison"
            subtitle="Direct measured m bgl timelines across selected Chennai stations"
            badge={`${multiStationChart.series.length} station(s)`}
          >
            <TrendChart
              data={multiStationChart.rows}
              xKey="recorded_at"
              yUnit="m"
              series={multiStationChart.series}
            />
          </ChartCard>
        </div>
      ) : activeTab === 'aliases' ? (
        <ChartCard
          title="CGWB Station Alias &amp; Distinct-Well Audit"
          subtitle={
            data?.alias_policy ||
            'Original station IDs and observations remain untouched. Pairs are merged only when spatial proximity and non-conflicting depths verify one borehole.'
          }
          badge={`${aliasGroups.length} verified · ${unverifiedPairs.length} kept separate`}
        >
          <div className="space-y-6">
            {aliasGroups.length === 0 && unverifiedPairs.length === 0 ? (
              <EmptyState
                title="No candidate alias pairs in this window"
                description="Switch to the All timeframe to inspect CGWB station continuity and unmerged well pairs."
              />
            ) : (
              <>
                {aliasGroups.length > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#62B6C9]">
                      Verified Co-Located Aliases ({aliasGroups.length})
                    </h3>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      {aliasGroups.map((grp) => (
                        <article
                          key={grp.alias_group_id}
                          className="space-y-3 rounded-sm border border-[#62B6C9]/30 bg-[#071725] p-4 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-2">
                            <div>
                              <h4 className="font-medium text-white">{grp.canonical_station_name}</h4>
                              <p className="font-mono text-[10px] text-[#A6AFB5]">
                                {grp.earliest_recorded_at} → {grp.latest_recorded_at} · {grp.observation_count} readings
                              </p>
                            </div>
                            <span className="rounded-sm border border-[#62B6C9]/40 bg-[#102A3A] px-2 py-0.5 font-mono text-[10px] text-[#62B6C9]">
                              {grp.member_station_count} raw IDs
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {grp.member_stations.map((st) => (
                              <button
                                key={st.location_id}
                                type="button"
                                onClick={() => setSelectedLocationId(st.location_id)}
                                className="rounded-sm border border-white/15 bg-[#102A3A] px-2 py-1 font-mono text-[10px] text-[#F4F1EA] hover:border-[#62B6C9]"
                              >
                                {st.raw_station_label} ({st.code})
                              </button>
                            ))}
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>
                )}

                {unverifiedPairs.length > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="font-mono text-[11px] uppercase tracking-wider text-amber-200">
                      Name-Similar Wells Kept Strictly Separate ({unverifiedPairs.length})
                    </h3>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      {unverifiedPairs.map((pair) => (
                        <article
                          key={pair.candidate_key}
                          className="space-y-2.5 rounded-sm border border-amber-400/25 bg-[#071725] p-4 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-2">
                            <h4 className="font-medium text-white">{pair.candidate_label}</h4>
                            <span className="rounded-sm border border-amber-400/40 bg-amber-950/30 px-2 py-0.5 font-mono text-[10px] text-amber-200">
                              NOT MERGED
                            </span>
                          </div>
                          <p className="text-[11px] text-[#A6AFB5]">{pair.reason}</p>
                          <div className="flex flex-wrap gap-1.5">
                            {(pair.stations || []).map((st) => (
                              <button
                                key={st.location_id}
                                type="button"
                                onClick={() => setSelectedLocationId(st.location_id)}
                                className="rounded-sm border border-white/15 bg-[#102A3A] px-2 py-1 font-mono text-[10px] text-[#F4F1EA] hover:border-[#62B6C9]"
                              >
                                {st.raw_station_label} ({st.code} · {st.observation_count ?? 0} obs)
                              </button>
                            ))}
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </ChartCard>
      ) : (
        <ChartCard
          title={isMock ? 'Cross-Location Depth Comparison (Mock)' : 'CGWB Station Descriptive Statistics'}
          subtitle="Observed min, median, max, net change, and seasonal averages (no uncalibrated risk scores)"
          badge="res: station"
        >
          <DataTable
            columns={comparisonColumns}
            rows={comparisons}
            rowKey="location_id"
            pageSize={10}
          />
        </ChartCard>
      )}

      {/* Explicit Pre-Integration ML Prediction Contract Sandbox */}
      <DomainDisclaimer title="ML Prediction Sandbox (Pre-Integration Mock Adapter)">
        Historical observation charts above contain zero extrapolated forecasts. The form below lets you preview Member 1’s future JSON ML contract (`model_version: "mock-stub-v0"`, `confidence_score: null`).
      </DomainDisclaimer>

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <form
          onSubmit={handlePredict}
          className="ocean-panel space-y-4 rounded p-5 lg:col-span-2"
        >
          <div>
            <h2 className="text-sm font-medium text-[#F4F8FF]">
              Groundwater Depletion Forecast Input
            </h2>
            <p className="mt-0.5 text-xs text-[#A8BCD6]">
              Location-first request with optional scenario feature overrides.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Horizon"
              unit="days (1–365)"
              type="number"
              min="1"
              max="365"
              value={horizonDays}
              onChange={(e) => setHorizonDays(e.target.value)}
              error={prediction.validationErrors.horizon_days}
            />
            <Input
              label="Current Depth"
              unit="m bgl"
              type="number"
              step="0.1"
              min="0"
              value={currentDepth}
              onChange={(e) => setCurrentDepth(e.target.value)}
              error={prediction.validationErrors.current_depth_m}
            />
            <Input
              label="Rainfall"
              unit="mm"
              type="number"
              step="0.1"
              min="0"
              value={rainfallMm}
              onChange={(e) => setRainfallMm(e.target.value)}
              error={prediction.validationErrors.rainfall_mm}
            />
            <Input
              label="Extraction Rate"
              unit="MLD"
              type="number"
              step="0.1"
              min="0"
              value={extractionMld}
              onChange={(e) => setExtractionMld(e.target.value)}
              error={prediction.validationErrors.extraction_rate_mld}
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            disabled={!canWriteOperational || prediction.submitting || !(selectedLocationId || data?.location_id)}
            className="w-full"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            {prediction.submitting ? 'Running Inference...' : 'Run Groundwater Forecast'}
          </Button>
          {!canWriteOperational && (
            <p className="mt-2 text-[11px] text-amber-300">
              Viewer role is read-only. Sign in as Analyst or Admin to execute forecasts.
            </p>
          )}
        </form>

        <div className="lg:col-span-3">
          {prediction.result ? (
            <PredictionCard
              prediction={prediction.result}
              title={`Forecast for ${selectedLocation?.name || 'Selected Location'} (+${prediction.result.horizon_days}d)`}
            />
          ) : (
            <div className="ocean-panel flex h-full min-h-[190px] items-center justify-center rounded border-dashed p-6 text-center text-xs text-[#A8BCD6]">
              Submit location features on the left to inspect the mock groundwater forecast contract output.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
