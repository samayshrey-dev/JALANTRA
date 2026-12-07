import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowUpRight,
  Bell,
  CloudRain,
  Droplets,
  FlaskConical,
  Gauge,
  MapPin,
} from 'lucide-react';
import { useAsyncData } from '../hooks/useAsyncData';
import { dashboardService } from '../services/dashboardService';
import { usePreferences } from '../context/PreferencesContext';
import PageHeader from '../components/common/PageHeader';
import KpiCard from '../components/common/KpiCard';
import ChartCard from '../components/common/ChartCard';
import TrendChart from '../components/charts/TrendChart';
import AlertCard from '../components/common/AlertCard';
import PredictionCard from '../components/common/PredictionCard';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import ErrorState from '../components/common/ErrorState';
import DomainDisclaimer from '../components/common/DomainDisclaimer';
import Button from '../components/ui/Button';
import ChennaiRiskMap from '../components/map/ChennaiRiskMap';
import { PROVISIONAL_THRESHOLD_NOTICE } from '../utils/riskHelpers';

const MODULE_LINKS = [
  { key: 'groundwater', path: '/groundwater', icon: Droplets },
  { key: 'scarcity', path: '/scarcity', icon: Gauge },
  { key: 'flooding', path: '/flooding', icon: CloudRain },
  { key: 'contamination', path: '/contamination', icon: FlaskConical },
];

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
        title="Chennai Urban Water Risk Overview"
        subtitle="Executive synthesis across Groundwater, Water Scarcity, Flood Susceptibility, and Water Quality modules."
        badge="GCC Reference · Mock Adapter"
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
          {PROVISIONAL_THRESHOLD_NOTICE} Module spatial resolutions vary (station vs. zone) and are displayed explicitly on each card.
        </DomainDisclaimer>
      )}

      {/* Top KPI Row */}
      <section
        aria-label="Overview metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        <KpiCard
          title="Total Monitored Locations"
          value={summary.locations_monitored}
          unit="mock zones/stations"
          subtitle="Chennai reference registry"
          icon={MapPin}
          isMock={data.is_mock}
          onClick={() => navigate('/map')}
        />
        <KpiCard
          title="Active Alerts"
          value={summary.active_alerts}
          unit="open"
          subtitle="Click to review alert queue"
          icon={Bell}
          riskLevel={summary.active_alerts > 0 ? 'high' : 'low'}
          isMock={data.is_mock}
          onClick={() => navigate('/alerts')}
        />
        {MODULE_LINKS.map(({ key, path, icon }) => {
          const mod = summary.module_statuses[key];
          return (
            <KpiCard
              key={key}
              title={mod.title}
              value={mod.metric}
              icon={icon}
              riskLevel={mod.risk_level}
              riskScore={mod.risk_score}
              resolution={mod.spatial_resolution}
              isMock={data.is_mock}
              onClick={() => navigate(path)}
            />
          );
        })}
      </section>

      {/* Primary Charts */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard
          title="Groundwater Depth Trend (Mock)"
          subtitle="Monthly depth below ground level (m bgl)"
          badge="res: station"
        >
          <TrendChart
            data={groundwater_trend}
            xKey="month"
            yUnit="m"
            series={[{ dataKey: 'depth_m_bgl', name: 'Depth (m bgl)', color: '#28D7FF' }]}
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
              { dataKey: 'supply_mld', name: 'Supply (MLD)', color: '#28D7FF' },
              { dataKey: 'demand_mld', name: 'Demand (MLD)', color: '#1677FF' },
            ]}
          />
        </ChartCard>
      </section>

      {/* Geographical Context + Risk Distribution */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <ChartCard
          title="Chennai Geographical Intelligence"
          subtitle="Base map viewport centered on Greater Chennai Corporation"
          badge="EPSG:4326"
          className="lg:col-span-3"
          actions={
            <button
              type="button"
              onClick={() => navigate('/map')}
              className="font-mono text-[11px] text-[#28D7FF] hover:underline"
            >
              Full Map ↗
            </button>
          }
        >
          <ChennaiRiskMap activeModule="all modules" heightClass="h-[245px]" interactive={false} />
        </ChartCard>

        <ChartCard
          title="Provisional Risk Band Distribution (Mock)"
          subtitle="Counts grouped using provisional 0.00–1.00 thresholds"
          badge="0.00–1.00"
          className="lg:col-span-2"
        >
          <TrendChart
            type="bar"
            data={risk_distribution}
            xKey="band"
            series={[{ dataKey: 'count', name: 'Locations / Samples', color: '#1677FF' }]}
            height={245}
          />
        </ChartCard>
      </section>

      {/* Recent Alerts + Recent Prediction Activity */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <ChartCard
          title="Recent Alerts (Mock)"
          subtitle="Latest threshold and model screening flags"
          badge="alerts"
          className="lg:col-span-2"
          actions={
            <button
              type="button"
              onClick={() => navigate('/alerts')}
              className="font-mono text-[11px] text-[#28D7FF] hover:underline"
            >
              View Queue
            </button>
          }
        >
          <div className="space-y-2.5">
            {recent_alerts.map((alert) => (
              <AlertCard key={alert.id} alert={alert} compact />
            ))}
          </div>
        </ChartCard>

        <div className="space-y-3 lg:col-span-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#28D7FF]" aria-hidden="true" />
              <h2 className="font-display text-sm font-semibold text-[#F5F8FF]">
                Recent Prediction Activity (Mock Stubs)
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/reports')}
              className="font-mono text-[11px] text-[#28D7FF] hover:underline"
            >
              Export Reports
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {recent_predictions.map((pred) => (
              <PredictionCard key={pred.id} prediction={pred} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
