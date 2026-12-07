import { useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useAsyncData } from '../hooks/useAsyncData';
import { dashboardService } from '../services/dashboardService';
import { usePreferences } from '../context/PreferencesContext';
import PageHeader from '../components/common/PageHeader';
import ChartCard from '../components/common/ChartCard';
import TrendChart from '../components/charts/TrendChart';
import AlertCard from '../components/common/AlertCard';
import PredictionCard from '../components/common/PredictionCard';
import RiskBadge from '../components/common/RiskBadge';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import ErrorState from '../components/common/ErrorState';
import DomainDisclaimer from '../components/common/DomainDisclaimer';
import Button from '../components/ui/Button';
import ChennaiRiskMap from '../components/map/ChennaiRiskMap';
import { PROVISIONAL_THRESHOLD_NOTICE } from '../utils/riskHelpers';

const MODULE_ROUTES = {
  groundwater: '/groundwater',
  scarcity: '/scarcity',
  flooding: '/flooding',
  contamination: '/contamination',
};

export default function DashboardPage() {
  const navigate = useNavigate();
  const { prefs } = usePreferences();
  const { data, loading, error, refetch } = useAsyncData(
    () => dashboardService.getSummary(),
    []
  );

  if (loading) return <LoadingSkeleton rows={4} />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  const {
    summary,
    groundwater_trend,
    supply_demand_trend,
    risk_distribution,
    recent_alerts,
    recent_predictions,
  } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Chennai Urban Water Overview"
        subtitle="Unified synthesis across Groundwater, Water Scarcity, Flood Susceptibility, and Water Quality."
        badge="GCC Reference · Mock Mode"
        breadcrumbs={[{ label: 'JALNETRA', to: '/' }, { label: 'Overview' }, { label: 'Dashboard' }]}
        actions={
          <Button variant="secondary" onClick={() => navigate('/map')}>
            Open Spatial Map
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        }
      />

      {prefs.showProvisionalNotice && (
        <DomainDisclaimer title="Provisional Risk Scale Notice">
          {PROVISIONAL_THRESHOLD_NOTICE} Spatial resolutions differ across datasets (station vs. zone) and are displayed explicitly.
        </DomainDisclaimer>
      )}

      {/* Editorial Horizontal Key Figures Strip (replaces generic boxy KPI grids) */}
      <section
        aria-label="Overview metrics"
        className="grid grid-cols-1 divide-y divide-[#E2E8F0] rounded border border-[#E2E8F0] bg-white sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x"
      >
        <button
          type="button"
          onClick={() => navigate('/map')}
          className="p-5 text-left transition-colors hover:bg-[#F8FAFC]"
        >
          <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#64748B]">
            Monitored Locations
          </span>
          <p className="mt-2 text-3xl font-normal tracking-[-0.03em] text-[#0B1F3A] tabular-nums">
            {summary.locations_monitored}
          </p>
          <p className="mt-1.5 text-xs text-[#64748B]">Chennai reference zones &amp; stations</p>
        </button>

        <button
          type="button"
          onClick={() => navigate('/alerts')}
          className="p-5 text-left transition-colors hover:bg-[#F8FAFC]"
        >
          <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#64748B]">
            Active Alerts
          </span>
          <p className="mt-2 text-3xl font-normal tracking-[-0.03em] text-[#0B1F3A] tabular-nums">
            {summary.active_alerts}
          </p>
          <p className="mt-1.5 text-xs text-[#1677FF]">Review screening queue →</p>
        </button>

        <button
          type="button"
          onClick={() => navigate('/groundwater')}
          className="p-5 text-left transition-colors hover:bg-[#F8FAFC]"
        >
          <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#64748B]">
            Groundwater Baseline
          </span>
          <p className="mt-2 text-3xl font-normal tracking-[-0.03em] text-[#0B1F3A] tabular-nums">
            {summary.module_statuses.groundwater.metric}
          </p>
          <div className="mt-1.5 flex items-center gap-2">
            <RiskBadge
              level={summary.module_statuses.groundwater.risk_level}
              score={summary.module_statuses.groundwater.risk_score}
            />
            <span className="font-mono text-[10px] text-[#64748B]">res: station</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/scarcity')}
          className="p-5 text-left transition-colors hover:bg-[#F8FAFC]"
        >
          <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#64748B]">
            Supply–Demand Deficit
          </span>
          <p className="mt-2 text-3xl font-normal tracking-[-0.03em] text-[#0B1F3A] tabular-nums">
            {summary.module_statuses.scarcity.metric}
          </p>
          <div className="mt-1.5 flex items-center gap-2">
            <RiskBadge
              level={summary.module_statuses.scarcity.risk_level}
              score={summary.module_statuses.scarcity.risk_score}
            />
            <span className="font-mono text-[10px] text-[#64748B]">res: zone</span>
          </div>
        </button>
      </section>

      {/* Editorial Module Summary Directory */}
      <section className="rounded border border-[#E2E8F0] bg-white">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-3.5">
          <h2 className="text-sm font-medium text-[#0B1F3A]">Risk Module Statuses</h2>
          <span className="font-mono text-[11px] text-[#64748B]">Provisional 0.00–1.00</span>
        </div>
        <div className="divide-y divide-[#E2E8F0]">
          {Object.entries(summary.module_statuses).map(([key, mod]) => (
            <button
              key={key}
              type="button"
              onClick={() => navigate(MODULE_ROUTES[key])}
              className="grid w-full grid-cols-1 items-center gap-3 px-5 py-3.5 text-left transition-colors hover:bg-[#F8FAFC] sm:grid-cols-12"
            >
              <span className="text-sm font-medium text-[#0B1F3A] sm:col-span-4">{mod.title}</span>
              <span className="font-mono text-xs text-[#334155] sm:col-span-3">{mod.metric}</span>
              <span className="sm:col-span-3">
                <RiskBadge level={mod.risk_level} score={mod.risk_score} showScore />
              </span>
              <span className="flex items-center justify-between gap-2 font-mono text-[11px] text-[#64748B] sm:col-span-2 sm:justify-end">
                <span>res: {mod.spatial_resolution}</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#1677FF]" aria-hidden="true" />
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Geographical Intelligence + Risk Band Distribution */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <ChartCard
          title="Chennai Geographical Intelligence"
          subtitle="Base map viewport centered on Greater Chennai Corporation"
          badge="EPSG:4326"
          className="lg:col-span-7"
          actions={
            <button
              type="button"
              onClick={() => navigate('/map')}
              className="text-xs font-medium text-[#1677FF] hover:underline"
            >
              Full Map ↗
            </button>
          }
        >
          <ChennaiRiskMap activeModule="all modules" heightPx={260} interactive={false} />
        </ChartCard>

        <ChartCard
          title="Provisional Risk Distribution (Mock)"
          subtitle="Grouped across 0.00–1.00 provisional bands"
          badge="0.00–1.00"
          className="lg:col-span-5"
        >
          <TrendChart
            type="bar"
            data={risk_distribution}
            xKey="band"
            series={[{ dataKey: 'count', name: 'Locations / Samples', color: '#1677FF' }]}
            height={260}
          />
        </ChartCard>
      </section>

      {/* Primary Historical Charts */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <ChartCard
          title="Groundwater Depth Trend (Mock)"
          subtitle="Monthly depth below ground level (m bgl)"
          badge="res: station"
        >
          <TrendChart
            data={groundwater_trend}
            xKey="month"
            yUnit="m"
            series={[{ dataKey: 'depth_m_bgl', name: 'Depth (m bgl)', color: '#1677FF' }]}
          />
        </ChartCard>

        <ChartCard
          title="Urban Water Supply vs. Demand (Mock)"
          subtitle="Monthly comparison in million litres per day (MLD)"
          badge="res: zone"
        >
          <TrendChart
            type="bar"
            data={supply_demand_trend}
            xKey="period"
            yUnit="MLD"
            series={[
              { dataKey: 'supply_mld', name: 'Supply (MLD)', color: '#0EA5E9' },
              { dataKey: 'demand_mld', name: 'Demand (MLD)', color: '#0B1F3A' },
            ]}
          />
        </ChartCard>
      </section>

      {/* Recent Alerts + Recent Prediction Activity */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <ChartCard
          title="Recent Alerts (Mock)"
          subtitle="Latest threshold and screening flags"
          className="lg:col-span-2"
          actions={
            <button
              type="button"
              onClick={() => navigate('/alerts')}
              className="text-xs font-medium text-[#1677FF] hover:underline"
            >
              View Queue
            </button>
          }
        >
          <div className="space-y-3">
            {recent_alerts.map((alert) => (
              <AlertCard key={alert.id} alert={alert} compact />
            ))}
          </div>
        </ChartCard>

        <div className="space-y-3 lg:col-span-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-[#0B1F3A]">
              Recent Prediction Activity (Mock Stubs)
            </h2>
            <button
              type="button"
              onClick={() => navigate('/reports')}
              className="text-xs font-medium text-[#1677FF] hover:underline"
            >
              Export Reports →
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {recent_predictions.map((pred) => (
              <PredictionCard key={pred.id} prediction={pred} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
