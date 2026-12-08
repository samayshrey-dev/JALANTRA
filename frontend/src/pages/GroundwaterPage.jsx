import { useState } from 'react';
import { Play } from 'lucide-react';
import { useFilters } from '../context/FilterContext';
import { useToast } from '../context/ToastContext';
import { useAsyncData } from '../hooks/useAsyncData';
import { usePrediction } from '../hooks/usePrediction';
import { groundwaterService } from '../services/groundwaterService';
import PageHeader from '../components/common/PageHeader';
import LocationSelector from '../components/common/LocationSelector';
import KpiCard from '../components/common/KpiCard';
import ChartCard from '../components/common/ChartCard';
import TrendChart from '../components/charts/TrendChart';
import PredictionCard from '../components/common/PredictionCard';
import RiskBadge from '../components/common/RiskBadge';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import ErrorState from '../components/common/ErrorState';
import Tabs from '../components/ui/Tabs';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import DataTable from '../components/ui/DataTable';
import RevealOnScroll from '../components/effects/RevealOnScroll';
import groundwaterImg from '../assets/images/module-groundwater.jpg';

export default function GroundwaterPage() {
  const { selectedLocationId, selectedLocation } = useFilters();
  const { pushToast } = useToast();
  const [activeTab, setActiveTab] = useState('trends');
  const [horizonDays, setHorizonDays] = useState('30');
  const [currentDepth, setCurrentDepth] = useState('10.6');
  const [rainfallMm, setRainfallMm] = useState('140');
  const [extractionMld, setExtractionMld] = useState('12.5');

  const { data, loading, error, refetch } = useAsyncData(
    () => groundwaterService.getMeasurements(selectedLocationId),
    [selectedLocationId]
  );

  const prediction = usePrediction('groundwater', groundwaterService.predict);

  const handlePredict = async (e) => {
    e.preventDefault();
    const res = await prediction.submit({
      location_id: selectedLocationId,
      horizon_days: Number(horizonDays),
      overrides: {
        current_depth_m: Number(currentDepth),
        rainfall_mm: Number(rainfallMm),
        extraction_rate_mld: Number(extractionMld),
      },
    });
    if (res) {
      pushToast({
        title: 'Groundwater forecast completed (Mock)',
        description: `Projected depth: ${res.predicted_value} ${res.unit}`,
        tone: 'info',
      });
    }
  };

  if (loading && !data) return <LoadingSkeleton rows={3} />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  const comparisonColumns = [
    { key: 'location_name', label: 'Location', sortable: true },
    {
      key: 'resolution',
      label: 'Resolution',
      render: (r) => <span className="font-mono text-[#28D7FF]">{r.resolution}</span>,
    },
    {
      key: 'latest_depth_m',
      label: 'Latest (m bgl)',
      sortable: true,
      render: (r) => <span className="font-mono">{r.latest_depth_m}</span>,
    },
    {
      key: 'pre_monsoon_m',
      label: 'Pre-Monsoon (m)',
      sortable: true,
      render: (r) => <span className="font-mono">{r.pre_monsoon_m}</span>,
    },
    {
      key: 'post_monsoon_m',
      label: 'Post-Monsoon (m)',
      sortable: true,
      render: (r) => <span className="font-mono">{r.post_monsoon_m}</span>,
    },
    {
      key: 'risk_score',
      label: 'Provisional Band',
      sortable: true,
      render: (r) => <RiskBadge level={r.risk_level} score={r.risk_score} showScore />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Groundwater Depletion Analytics"
        subtitle="Borewell/piezometer depth analysis (m bgl), seasonal comparison, and horizon estimation."
        badge="Unit: m bgl · res: station"
        breadcrumbs={[
          { label: 'JALNETRA', to: '/' },
          { label: 'Intelligence' },
          { label: 'Groundwater' },
        ]}
        actions={<LocationSelector filterModule="groundwater" />}
      />

      <RevealOnScroll>
        <section className="ocean-panel relative overflow-hidden rounded">
          <img
            src={groundwaterImg}
            alt="Subsurface groundwater recharge monitoring station"
            className="absolute inset-0 h-full w-full object-cover opacity-20"
          />
          <div className="relative z-10 bg-gradient-to-r from-[#050C1A]/95 via-[#081529]/85 to-[#0B172C]/70 p-4 sm:px-5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#28D7FF]">
              Plain-English Guide · What does m bgl mean?
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#C8D6E8]">
              <strong className="text-[#F4F8FF]">Metres below ground level (m bgl)</strong> measures
              how far down you must drill to hit water. A <em>higher</em> number means the water
              table dropped deeper; monsoon recharge brings numbers back down toward the surface.
            </p>
          </div>
        </section>
      </RevealOnScroll>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard
          title="Latest Water Table Depth"
          value={data.latest_depth_m}
          unit="m bgl"
          subtitle={selectedLocation?.name || 'Selected location'}
          resolution={data.spatial_resolution}
        />
        <KpiCard
          title="6-Month Net Depth Change"
          value={data.seasonal_change_m > 0 ? `+${data.seasonal_change_m}` : data.seasonal_change_m}
          unit="m bgl"
          subtitle="Negative indicates water-table recovery"
          riskLevel={data.seasonal_change_m > 0.5 ? 'high' : 'low'}
        />
        <KpiCard
          title="Latest Rainfall Context"
          value={data.trend[data.trend.length - 1]?.rainfall_mm ?? '—'}
          unit="mm"
          subtitle="Paired monthly observation"
        />
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          activeTab={activeTab}
          onChange={setActiveTab}
          tabs={[
            { key: 'trends', label: 'Depth & Seasonal Trends' },
            { key: 'comparisons', label: 'Location Comparison', count: data.comparisons?.length },
          ]}
        />
      </div>

      {activeTab === 'trends' ? (
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <ChartCard
            title="Historical Groundwater Depth Trend"
            subtitle="Metres below ground level (m bgl) — higher values indicate deeper water table"
            badge="is_mock: true"
          >
            <TrendChart
              data={data.trend}
              xKey="month"
              yUnit="m"
              series={[{ dataKey: 'depth_m_bgl', name: 'Observed Depth (m bgl)', color: '#1677FF' }]}
            />
          </ChartCard>

          <ChartCard
            title="Seasonal Comparison (Pre-Monsoon vs. Post-Monsoon)"
            subtitle="Seasonal baseline comparison in m bgl"
            badge="is_mock: true"
          >
            <TrendChart
              type="bar"
              data={data.trend}
              xKey="month"
              yUnit="m"
              series={[
                { dataKey: 'pre_monsoon', name: 'Pre-Monsoon (m bgl)', color: '#D97706' },
                { dataKey: 'post_monsoon', name: 'Post-Monsoon (m bgl)', color: '#0EA5E9' },
              ]}
            />
          </ChartCard>
        </section>
      ) : (
        <ChartCard
          title="Cross-Location Depth Comparison (Mock)"
          subtitle="Compare station-level groundwater depth across Chennai reference locations"
          badge="res: station"
        >
          <DataTable
            columns={comparisonColumns}
            rows={data.comparisons || []}
            rowKey="location_id"
          />
        </ChartCard>
      )}

      {/* Prediction Interface */}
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
            disabled={prediction.submitting || !selectedLocationId}
            className="w-full"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            {prediction.submitting ? 'Running Inference...' : 'Run Groundwater Forecast'}
          </Button>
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
