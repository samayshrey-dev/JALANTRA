import { useState } from 'react';
import { Gauge, Play, Scale } from 'lucide-react';
import { useFilters } from '../context/FilterContext';
import { useAsyncData } from '../hooks/useAsyncData';
import { usePrediction } from '../hooks/usePrediction';
import { scarcityService } from '../services/scarcityService';
import PageHeader from '../components/common/PageHeader';
import LocationSelector from '../components/common/LocationSelector';
import KpiCard from '../components/common/KpiCard';
import ChartCard from '../components/common/ChartCard';
import TrendChart from '../components/charts/TrendChart';
import PredictionCard from '../components/common/PredictionCard';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import ErrorState from '../components/common/ErrorState';

export default function ScarcityPage() {
  const { selectedLocationId, selectedLocation } = useFilters();
  const [supplyMld, setSupplyMld] = useState('925');
  const [demandMld, setDemandMld] = useState('965');
  const [horizonDays, setHorizonDays] = useState(30);

  const { data, loading, error, refetch } = useAsyncData(
    () => scarcityService.getAssessments(selectedLocationId),
    [selectedLocationId]
  );

  const prediction = usePrediction('scarcity', scarcityService.predict);

  const handleAssess = async (e) => {
    e.preventDefault();
    await prediction.submit({
      location_id: selectedLocationId,
      horizon_days: Number(horizonDays),
      overrides: {
        water_supply_mld: Number(supplyMld),
        water_demand_mld: Number(demandMld),
      },
    });
  };

  if (loading) return <LoadingSkeleton rows={3} />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Water Scarcity Analytics"
        subtitle="Urban water availability, supply-versus-demand balance, and shortage gap analysis (MLD)."
        badge="Unit: MLD · res: zone"
        actions={<LocationSelector filterModule="scarcity" />}
      />

      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <KpiCard
          title="Available Supply"
          value={data.latest_supply_mld}
          unit="MLD"
          icon={Gauge}
          resolution={data.spatial_resolution}
          isMock={data.is_mock}
        />
        <KpiCard
          title="Estimated Demand"
          value={data.latest_demand_mld}
          unit="MLD"
          icon={Scale}
          resolution={data.spatial_resolution}
          isMock={data.is_mock}
        />
        <KpiCard
          title="Current Shortage Gap"
          value={data.latest_gap_mld}
          unit="MLD"
          riskLevel={data.latest_gap_mld > 100 ? 'high' : 'moderate'}
          resolution={data.spatial_resolution}
          isMock={data.is_mock}
        />
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard
          title="Supply vs. Demand Comparison (Mock)"
          subtitle="Million litres per day (MLD)"
          badge="is_mock: true"
        >
          <TrendChart
            type="bar"
            data={data.trend}
            xKey="period"
            yUnit="MLD"
            series={[
              { dataKey: 'supply_mld', name: 'Supply (MLD)', color: '#22D3EE' },
              { dataKey: 'demand_mld', name: 'Demand (MLD)', color: '#3B82F6' },
            ]}
          />
        </ChartCard>

        <ChartCard
          title="Water Shortage Gap Trend (Mock)"
          subtitle="Net deficit (Demand minus Supply in MLD)"
          badge="is_mock: true"
        >
          <TrendChart
            data={data.trend}
            xKey="period"
            yUnit="MLD"
            series={[{ dataKey: 'gap_mld', name: 'Shortage Gap (MLD)', color: '#F59E0B' }]}
          />
        </ChartCard>
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <form
          onSubmit={handleAssess}
          className="space-y-3 rounded-lg border border-slate-800 bg-[#0B1528] p-4 lg:col-span-2"
        >
          <h2 className="text-sm font-semibold text-slate-100">Scarcity Assessment Input</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="text-xs">
              <span className="text-slate-300">Supply (MLD)</span>
              <input
                type="number"
                min="0"
                step="1"
                value={supplyMld}
                onChange={(e) => setSupplyMld(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-700 bg-[#091326] px-2.5 py-1.5 font-mono text-xs text-slate-100"
              />
            </label>
            <label className="text-xs">
              <span className="text-slate-300">Demand (MLD)</span>
              <input
                type="number"
                min="0"
                step="1"
                value={demandMld}
                onChange={(e) => setDemandMld(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-700 bg-[#091326] px-2.5 py-1.5 font-mono text-xs text-slate-100"
              />
            </label>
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
            </label>
          </div>
          <button
            type="submit"
            disabled={prediction.submitting || !selectedLocationId}
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-cyan-600 px-3 py-2 text-xs font-semibold text-white hover:bg-cyan-500 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            {prediction.submitting ? 'Assessing...' : 'Run Scarcity Assessment'}
          </button>
        </form>

        <div className="lg:col-span-3">
          {prediction.result ? (
            <PredictionCard
              prediction={prediction.result}
              title={`Scarcity Output — ${selectedLocation?.name || 'Zone'}`}
            />
          ) : (
            <div className="flex h-full min-h-[160px] items-center justify-center rounded-lg border border-dashed border-slate-800 bg-[#091326] p-6 text-center text-xs text-slate-400">
              Run an assessment to inspect projected shortage gap and provisional scarcity band.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
