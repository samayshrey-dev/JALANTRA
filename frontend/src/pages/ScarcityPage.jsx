import { useState } from 'react';
import { Play } from 'lucide-react';
import { useFilters } from '../context/FilterContext';
import { useToast } from '../context/ToastContext';
import { useAsyncData } from '../hooks/useAsyncData';
import { usePrediction } from '../hooks/usePrediction';
import { scarcityService } from '../services/scarcityService';
import PageHeader from '../components/common/PageHeader';
import LocationSelector from '../components/common/LocationSelector';
import KpiCard from '../components/common/KpiCard';
import ChartCard from '../components/common/ChartCard';
import TrendChart from '../components/charts/TrendChart';
import PredictionCard from '../components/common/PredictionCard';
import RiskBadge from '../components/common/RiskBadge';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import ErrorState from '../components/common/ErrorState';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import DataTable from '../components/ui/DataTable';
import RevealOnScroll from '../components/effects/RevealOnScroll';
import scarcityFloodImg from '../assets/images/module-scarcity-flood.jpg';

export default function ScarcityPage() {
  const { selectedLocationId, selectedLocation } = useFilters();
  const { pushToast } = useToast();
  const [supplyMld, setSupplyMld] = useState('925');
  const [demandMld, setDemandMld] = useState('965');
  const [horizonDays, setHorizonDays] = useState('30');

  const { data, loading, error, refetch } = useAsyncData(
    () => scarcityService.getAssessments(selectedLocationId),
    [selectedLocationId]
  );

  const prediction = usePrediction('scarcity', scarcityService.predict);

  const handleAssess = async (e) => {
    e.preventDefault();
    const res = await prediction.submit({
      location_id: selectedLocationId,
      horizon_days: Number(horizonDays),
      overrides: {
        water_supply_mld: Number(supplyMld),
        water_demand_mld: Number(demandMld),
      },
    });
    if (res) {
      pushToast({
        title: 'Scarcity assessment completed (Mock)',
        description: `Shortage gap: ${res.predicted_value} ${res.unit}`,
      });
    }
  };

  if (loading && !data) return <LoadingSkeleton rows={3} />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  const zoneColumns = [
    { key: 'location_name', label: 'Zone', sortable: true },
    {
      key: 'supply_mld',
      label: 'Supply (MLD)',
      sortable: true,
      render: (r) => <span className="font-mono">{r.supply_mld}</span>,
    },
    {
      key: 'demand_mld',
      label: 'Demand (MLD)',
      sortable: true,
      render: (r) => <span className="font-mono">{r.demand_mld}</span>,
    },
    {
      key: 'gap_mld',
      label: 'Deficit Gap (MLD)',
      sortable: true,
      render: (r) => <span className="font-mono text-amber-300">{r.gap_mld}</span>,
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
        title="Water Scarcity Analytics"
        subtitle="Urban water availability, supply-versus-demand balance, and shortage gap analysis (MLD)."
        badge="Unit: MLD · res: zone"
        breadcrumbs={[
          { label: 'JALNETRA', to: '/' },
          { label: 'Intelligence' },
          { label: 'Water Scarcity' },
        ]}
        actions={<LocationSelector filterModule="scarcity" />}
      />

      <RevealOnScroll>
        <section className="ocean-panel relative overflow-hidden rounded">
          <img
            src={scarcityFloodImg}
            alt="Chennai municipal reservoir and water supply balance infrastructure"
            className="absolute inset-0 h-full w-full object-cover opacity-20"
          />
          <div className="relative z-10 bg-gradient-to-r from-[#050C1A]/95 via-[#081529]/85 to-[#0B172C]/70 p-4 sm:px-5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#28D7FF]">
              Plain-English Guide · What does MLD mean?
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#C8D6E8]">
              <strong className="text-[#F4F8FF]">Million Litres per Day (MLD)</strong> shows how much
              treated water enters city pipes compared with what homes and businesses need daily.
              When demand passes supply, the gap triggers tanker demand and scarcity stress.
            </p>
          </div>
        </section>
      </RevealOnScroll>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard
          title="Available Supply"
          value={data.latest_supply_mld}
          unit="MLD"
          resolution={data.spatial_resolution}
        />
        <KpiCard
          title="Estimated Demand"
          value={data.latest_demand_mld}
          unit="MLD"
          resolution={data.spatial_resolution}
        />
        <KpiCard
          title="Current Shortage Gap"
          value={data.latest_gap_mld}
          unit="MLD"
          riskLevel={data.latest_gap_mld > 100 ? 'high' : 'moderate'}
          resolution={data.spatial_resolution}
        />
      </section>

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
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
              { dataKey: 'supply_mld', name: 'Supply (MLD)', color: '#28D7FF' },
              { dataKey: 'demand_mld', name: 'Demand (MLD)', color: '#1677FF' },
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
            series={[{ dataKey: 'gap_mld', name: 'Shortage Gap (MLD)', color: '#D97706' }]}
          />
        </ChartCard>
      </section>

      <ChartCard
        title="Zone Supply–Demand Breakdown (Mock)"
        subtitle="Comparative urban zone balance in MLD"
        badge="res: zone"
      >
        <DataTable columns={zoneColumns} rows={data.zone_breakdown || []} rowKey="location_id" />
      </ChartCard>

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <form
          onSubmit={handleAssess}
          className="ocean-panel space-y-4 rounded p-5 lg:col-span-2"
        >
          <div>
            <h2 className="text-sm font-medium text-[#F4F8FF]">
              Scarcity Assessment Input
            </h2>
            <p className="mt-0.5 text-xs text-[#A8BCD6]">
              Estimate shortage gap for the selected Chennai zone.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              label="Supply"
              unit="MLD"
              type="number"
              min="0"
              step="1"
              value={supplyMld}
              onChange={(e) => setSupplyMld(e.target.value)}
              error={prediction.validationErrors.water_supply_mld}
            />
            <Input
              label="Demand"
              unit="MLD"
              type="number"
              min="0"
              step="1"
              value={demandMld}
              onChange={(e) => setDemandMld(e.target.value)}
              error={prediction.validationErrors.water_demand_mld}
            />
            <Input
              label="Horizon"
              unit="days"
              type="number"
              min="1"
              max="365"
              value={horizonDays}
              onChange={(e) => setHorizonDays(e.target.value)}
              error={prediction.validationErrors.horizon_days}
            />
          </div>
          <Button
            type="submit"
            variant="primary"
            disabled={prediction.submitting || !selectedLocationId}
            className="w-full"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            {prediction.submitting ? 'Assessing...' : 'Run Scarcity Assessment'}
          </Button>
        </form>

        <div className="lg:col-span-3">
          {prediction.result ? (
            <PredictionCard
              prediction={prediction.result}
              title={`Scarcity Output — ${selectedLocation?.name || 'Zone'}`}
            />
          ) : (
            <div className="ocean-panel flex h-full min-h-[175px] items-center justify-center rounded border-dashed p-6 text-center text-xs text-[#A8BCD6]">
              Run an assessment to inspect projected shortage gap and provisional scarcity band.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
