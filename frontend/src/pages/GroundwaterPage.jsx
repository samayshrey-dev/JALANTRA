import { useState } from 'react';
import { Droplets, Play, TrendingDown } from 'lucide-react';
import { useFilters } from '../context/FilterContext';
import { useAsyncData } from '../hooks/useAsyncData';
import { usePrediction } from '../hooks/usePrediction';
import { groundwaterService } from '../services/groundwaterService';
import PageHeader from '../components/common/PageHeader';
import LocationSelector from '../components/common/LocationSelector';
import KpiCard from '../components/common/KpiCard';
import ChartCard from '../components/common/ChartCard';
import TrendChart from '../components/charts/TrendChart';
import PredictionCard from '../components/common/PredictionCard';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import ErrorState from '../components/common/ErrorState';

export default function GroundwaterPage() {
  const { selectedLocationId, selectedLocation } = useFilters();
  const [horizonDays, setHorizonDays] = useState(30);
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
    await prediction.submit({
      location_id: selectedLocationId,
      horizon_days: Number(horizonDays),
      overrides: {
        current_depth_m: Number(currentDepth),
        rainfall_mm: Number(rainfallMm),
        extraction_rate_mld: Number(extractionMld),
      },
    });
  };

  if (loading) return <LoadingSkeleton rows={3} />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Groundwater Depletion Analytics"
        subtitle="Borewell/piezometer depth analysis (m bgl), seasonal comparison, and horizon estimation."
        badge="Unit: m bgl · res: station"
        actions={<LocationSelector filterModule="groundwater" />}
      />

      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <KpiCard
          title="Latest Water Table Depth"
          value={data.latest_depth_m}
          unit="m bgl"
          subtitle={selectedLocation?.name || 'Selected location'}
          icon={Droplets}
          resolution={data.spatial_resolution}
          isMock={data.is_mock}
        />
        <KpiCard
          title="6-Month Net Depth Change"
          value={data.seasonal_change_m > 0 ? `+${data.seasonal_change_m}` : data.seasonal_change_m}
          unit="m bgl"
          subtitle="Negative indicates water-table recovery"
          icon={TrendingDown}
          riskLevel={data.seasonal_change_m > 0.5 ? 'high' : 'low'}
          isMock={data.is_mock}
        />
        <KpiCard
          title="Latest Rainfall Context"
          value={data.trend[data.trend.length - 1]?.rainfall_mm ?? '—'}
          unit="mm"
          subtitle="Paired monthly observation"
          isMock={data.is_mock}
        />
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard
          title="Historical Groundwater Depth Trend"
          subtitle="Metres below ground level (m bgl) — higher values indicate deeper water table"
          badge="is_mock: true"
        >
          <TrendChart
            data={data.trend}
            xKey="month"
            yUnit="m"
            series={[{ dataKey: 'depth_m_bgl', name: 'Observed Depth (m bgl)', color: '#22D3EE' }]}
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
              { dataKey: 'pre_monsoon', name: 'Pre-Monsoon (m bgl)', color: '#F59E0B' },
              { dataKey: 'post_monsoon', name: 'Post-Monsoon (m bgl)', color: '#38BDF8' },
            ]}
          />
        </ChartCard>
      </section>

      {/* Prediction Interface */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <form
          onSubmit={handlePredict}
          className="space-y-3 rounded-lg border border-slate-800 bg-[#0B1528] p-4 lg:col-span-2"
        >
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              Groundwater Depletion Forecast Input
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Location-first request with optional scenario feature overrides.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="text-xs">
              <span className="text-slate-300">Horizon (days)</span>
              <input
                type="number"
                min="1"
                max="365"
                value={horizonDays}
                onChange={(e) => setHorizonDays(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-700 bg-[#091326] px-2.5 py-1.5 font-mono text-xs text-slate-100"
              />
              {prediction.validationErrors.horizon_days && (
                <span className="text-[11px] text-rose-400">
                  {prediction.validationErrors.horizon_days}
                </span>
              )}
            </label>

            <label className="text-xs">
              <span className="text-slate-300">Current Depth (m bgl)</span>
              <input
                type="number"
                step="0.1"
                min="0"
                value={currentDepth}
                onChange={(e) => setCurrentDepth(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-700 bg-[#091326] px-2.5 py-1.5 font-mono text-xs text-slate-100"
              />
              {prediction.validationErrors.current_depth_m && (
                <span className="text-[11px] text-rose-400">
                  {prediction.validationErrors.current_depth_m}
                </span>
              )}
            </label>

            <label className="text-xs">
              <span className="text-slate-300">Rainfall (mm)</span>
              <input
                type="number"
                step="0.1"
                min="0"
                value={rainfallMm}
                onChange={(e) => setRainfallMm(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-700 bg-[#091326] px-2.5 py-1.5 font-mono text-xs text-slate-100"
              />
            </label>

            <label className="text-xs">
              <span className="text-slate-300">Extraction Rate (MLD)</span>
              <input
                type="number"
                step="0.1"
                min="0"
                value={extractionMld}
                onChange={(e) => setExtractionMld(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-700 bg-[#091326] px-2.5 py-1.5 font-mono text-xs text-slate-100"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={prediction.submitting || !selectedLocationId}
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-cyan-600 px-3 py-2 text-xs font-semibold text-white hover:bg-cyan-500 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            {prediction.submitting ? 'Running Inference...' : 'Run Groundwater Forecast'}
          </button>
        </form>

        <div className="lg:col-span-3">
          {prediction.result ? (
            <PredictionCard
              prediction={prediction.result}
              title={`Forecast for ${selectedLocation?.name || 'Selected Location'} (+${prediction.result.horizon_days}d)`}
            />
          ) : (
            <div className="flex h-full min-h-[180px] items-center justify-center rounded-lg border border-dashed border-slate-800 bg-[#091326] p-6 text-center text-xs text-slate-400">
              Submit location features on the left to inspect the mock groundwater forecast contract output.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
