import { useState } from 'react';
import { Play } from 'lucide-react';
import { useFilters } from '../context/FilterContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useAsyncData } from '../hooks/useAsyncData';
import { usePrediction } from '../hooks/usePrediction';
import { scarcityService } from '../services/scarcityService';
import DomainIntroBanner from '../components/common/DomainIntroBanner';
import LocationSelector from '../components/common/LocationSelector';
import DomainDisclaimer from '../components/common/DomainDisclaimer';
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
import DomainMapStage from '../components/map/DomainMapStage';
import { VERIFIED_PHOTOS } from '../data/storyMedia';

export default function ScarcityPage() {
  const { selectedLocationId, setSelectedLocationId, selectedLocation } = useFilters();
  const { canWriteOperational } = useAuth();
  const { pushToast } = useToast();
  const [supplyMld, setSupplyMld] = useState('925');
  const [demandMld, setDemandMld] = useState('965');
  const [horizonDays, setHorizonDays] = useState('30');

  const { data, loading, error, refetch } = useAsyncData(
    async () => {
      const [assess, resv] = await Promise.all([
        scarcityService.getAssessments(selectedLocationId),
        scarcityService.getReservoirs().catch(() => null),
      ]);
      return { assess, resv };
    },
    [selectedLocationId]
  );

  const prediction = usePrediction('scarcity', scarcityService.predict);

  const handleAssess = async (e) => {
    e.preventDefault();
    const res = await prediction.submit({
      location_id: selectedLocationId || data?.assess?.location_id,
      horizon_days: Number(horizonDays),
      overrides: {
        water_supply_mld: Number(supplyMld),
        water_demand_mld: Number(demandMld),
      },
    });
    if (res) {
      pushToast({
        title: 'Scarcity assessment completed (Mock Stub)',
        description: `Shortage gap: ${res.predicted_value} ${res.unit}`,
      });
    }
  };

  if (loading && !data) return <LoadingSkeleton rows={3} />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  const assess = data?.assess || {};
  const isMock = Boolean(assess.is_mock);
  const reservoirs = (data?.resv?.reservoirs?.length ? data.resv.reservoirs : assess.reservoirs) || [];
  const resSummary =
    (data?.resv?.summary?.reservoir_count ? data.resv.summary : assess.reservoir_summary) || {};
  const hasRealReservoirs = !isMock && reservoirs.length > 0;
  const limitationText =
    assess.resolution_limitation || assess.resolution_notice || data?.resv?.resolution_limitation;

  const reservoirColumns = [
    { key: 'reservoir', label: 'Chennai Reservoir', sortable: true },
    {
      key: 'storage_mcft',
      label: 'Current Storage (mcft)',
      sortable: true,
      render: (r) => <span className="font-mono text-white">{r.storage_mcft}</span>,
    },
    {
      key: 'full_capacity_mcft',
      label: 'Full Capacity (mcft)',
      sortable: true,
      render: (r) => <span className="font-mono">{r.full_capacity_mcft}</span>,
    },
    {
      key: 'storage_pct',
      label: '% Full',
      sortable: true,
      render: (r) => (
        <span className={`font-mono ${r.storage_pct < 25 ? 'text-amber-300' : 'text-[#62B6C9]'}`}>
          {r.storage_pct}%
        </span>
      ),
    },
    {
      key: 'storage_share_pct',
      label: 'Share of Storage',
      sortable: true,
      render: (r) => <span className="font-mono">{r.storage_share_pct ?? '—'}%</span>,
    },
    {
      key: 'inflow_cusecs',
      label: 'Inflow (cusecs)',
      sortable: true,
      render: (r) => <span className="font-mono">{r.inflow_cusecs}</span>,
    },
    {
      key: 'outflow_mld',
      label: 'Outflow (MLD)',
      sortable: true,
      render: (r) => <span className="font-mono text-emerald-300">{r.outflow_mld}</span>,
    },
    {
      key: 'rainfall_mm',
      label: 'Rainfall (mm)',
      sortable: true,
      render: (r) => <span className="font-mono">{r.rainfall_mm}</span>,
    },
  ];

  const zoneColumns = [
    { key: 'location_name', label: 'Zone (Mock Fixture)', sortable: true },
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
      label: 'Status',
      sortable: true,
      render: (r) => (
        <RiskBadge level={r.risk_level} score={r.risk_score} showScore observationOnly={r.observation_only} />
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <DomainIntroBanner
        eyebrow="CMWSSB Six-Reservoir Network"
        title="Understanding Chennai's Water Supply"
        description="Explore the city's major reservoirs and the information available about their water levels."
        badge={`Unit: MLD · res: ${assess.spatial_resolution || 'city'}`}
        photo={VERIFIED_PHOTOS.reservoir}
        metaItems={[
          { label: 'Reservoirs Tracked', value: `${resSummary.reservoir_count ?? 6} metropolitan lakes` },
          { label: 'Combined Storage', value: resSummary.storage_pct != null ? `${resSummary.storage_pct}%` : '—' },
          { label: 'Source', value: 'CMWSSB Records' },
        ]}
        actions={<LocationSelector filterModule="scarcity" />}
      />

      {limitationText && (
        <DomainDisclaimer title="Spatial Resolution Scope Notice — City / 6-Reservoir Level Only" tone="warning">
          {limitationText}
        </DomainDisclaimer>
      )}

      <DomainMapStage
        activeModule="scarcity"
        visibleModules={['scarcity', 'rivers']}
        selectedLocation={selectedLocation}
        onSelectLocationId={setSelectedLocationId}
        eyebrow="CMWSSB Six-Reservoir Supply Basin"
        title="Chennai Metropolitan Supply & Reservoirs"
        explanation="Chennai relies on 6 major surface reservoirs measured in mcft (million cubic feet), treated for municipal supply in MLD (million litres per day)."
        metrics={[
          { label: 'Reservoirs Tracked', value: resSummary.reservoir_count ?? reservoirs.length ?? 6 },
          { label: 'Combined Storage', value: resSummary.total_storage_mcft != null ? `${Number(resSummary.total_storage_mcft).toLocaleString()} mcft` : '—' },
          { label: 'Fill Percentage', value: resSummary.storage_pct != null ? `${resSummary.storage_pct}%` : '—' },
          { label: 'Total Outflow', value: resSummary.total_outflow_mld != null ? `${resSummary.total_outflow_mld} MLD` : '—' },
        ]}
        sourceText="CMWSSB Reservoir Registry"
        resolutionText={assess.spatial_resolution || 'city / six-reservoir'}
        isMock={isMock}
        caution="City-level reservoir balance only; household demand is never fabricated per ward."
      />

      {hasRealReservoirs ? (
        <>
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              title="6-Reservoir Combined Storage"
              value={resSummary.total_storage_mcft}
              unit={`mcft (${resSummary.storage_pct}%)`}
              subtitle={`Capacity ${resSummary.total_capacity_mcft} mcft · ${resSummary.observation_date}`}
              resolution="city"
            />
            <KpiCard
              title="Outflow vs. Demand Reference"
              value={`${resSummary.reservoir_outflow_mld} / ${resSummary.city_demand_reference_mld}`}
              unit="MLD"
              subtitle={`Net balance: +${resSummary.net_supply_balance_mld} MLD vs 2027 ref`}
              resolution="city"
            />
            <KpiCard
              title="WTP Installed Capacity"
              value={resSummary.wtp_total_installed_capacity_mld}
              unit={`MLD (${resSummary.wtp_utilization_pct}% eq.)`}
              subtitle={`Inflow ${resSummary.total_inflow_cusecs} cusecs · Outflow ${resSummary.total_outflow_cusecs} cusecs`}
              resolution="city"
            />
            <KpiCard
              title="Est. Storage Duration"
              value={resSummary.estimated_days_of_storage_at_current_outflow ?? '—'}
              unit="days"
              subtitle="Static outflow basis; excludes evaporation & future inflow"
              resolution="city"
            />
          </section>

          <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <ChartCard
              title="Six-Reservoir Storage vs. Full Capacity"
              subtitle={`Verified CMWSSB snapshot (${resSummary.observation_date}) in mcft`}
              badge="res: city"
            >
              <TrendChart
                type="bar"
                data={reservoirs}
                xKey="reservoir"
                yUnit="mcft"
                series={[
                  { dataKey: 'storage_mcft', name: 'Current Storage (mcft)', color: '#62B6C9' },
                  { dataKey: 'full_capacity_mcft', name: 'Full Capacity (mcft)', color: '#31566B' },
                ]}
              />
            </ChartCard>

            <ChartCard
              title="Reservoir Daily Outflow Contribution"
              subtitle="Released water converted to Million Litres per Day (MLD)"
              badge="6 reservoirs"
            >
              <TrendChart
                type="bar"
                data={reservoirs}
                xKey="reservoir"
                yUnit="MLD"
                series={[
                  { dataKey: 'outflow_mld', name: 'Outflow (MLD)', color: '#2E9E6B' },
                  { dataKey: 'storage_pct', name: 'Storage (%)', color: '#D8A338' },
                ]}
              />
            </ChartCard>
          </section>

          <ChartCard
            title="Verified CMWSSB Six-Reservoir Inventory"
            subtitle={`Assumptions: ${resSummary.days_of_storage_basis || 'CMWSSB daily lake-level report'}`}
            badge="is_mock: false"
          >
            <DataTable
              columns={reservoirColumns}
              rows={reservoirs}
              rowKey="reservoir"
              pageSize={6}
            />
          </ChartCard>
        </>
      ) : (
        <>
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <KpiCard
              title="Available Supply"
              value={assess.latest_supply_mld}
              unit="MLD"
              resolution={assess.spatial_resolution}
            />
            <KpiCard
              title="Estimated Demand"
              value={assess.latest_demand_mld}
              unit="MLD"
              resolution={assess.spatial_resolution}
            />
            <KpiCard
              title="Current Shortage Gap"
              value={assess.latest_gap_mld}
              unit="MLD"
              riskLevel={assess.latest_gap_mld > 100 ? 'high' : 'moderate'}
              resolution={assess.spatial_resolution}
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
                data={assess.trend || []}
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
                data={assess.trend || []}
                xKey="period"
                yUnit="MLD"
                series={[{ dataKey: 'gap_mld', name: 'Shortage Gap (MLD)', color: '#D97706' }]}
              />
            </ChartCard>
          </section>

          {assess.zone_breakdown?.length > 0 && (
            <ChartCard
              title="Zone Supply–Demand Breakdown (Mock)"
              subtitle="Mock fixture preview only — unavailable for real Chennai city-resolution datasets"
              badge="is_mock: true"
            >
              <DataTable columns={zoneColumns} rows={assess.zone_breakdown} rowKey="location_id" />
            </ChartCard>
          )}
        </>
      )}

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <form
          onSubmit={handleAssess}
          className="ocean-panel space-y-4 rounded p-5 lg:col-span-2"
        >
          <div>
            <h2 className="text-sm font-medium text-[#F4F8FF]">
              Scarcity Assessment Input (Mock Stub Sandbox)
            </h2>
            <p className="mt-0.5 text-xs text-[#A8BCD6]">
              Preview Member 1’s macro scarcity contract (`mock-stub-v0`).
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
            disabled={!canWriteOperational || prediction.submitting || !(selectedLocationId || assess.location_id)}
            className="w-full"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            {prediction.submitting ? 'Assessing...' : 'Run Scarcity Assessment'}
          </Button>
          {!canWriteOperational && (
            <p className="mt-2 text-[11px] text-amber-300">
              Viewer role is read-only. Sign in as Analyst or Admin to run scarcity assessments.
            </p>
          )}
        </form>

        <div className="lg:col-span-3">
          {prediction.result ? (
            <PredictionCard
              prediction={prediction.result}
              title={`Scarcity Output — ${selectedLocation?.name || 'Chennai'}`}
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
