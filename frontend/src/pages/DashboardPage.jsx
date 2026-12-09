import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Compass, Cpu } from 'lucide-react';
import { useAsyncData } from '../hooks/useAsyncData';
import { dashboardService } from '../services/dashboardService';
import { usePreferences } from '../context/PreferencesContext';
import { useFilters } from '../context/FilterContext';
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
import RevealOnScroll from '../components/effects/RevealOnScroll';
import { PROVISIONAL_THRESHOLD_NOTICE } from '../utils/riskHelpers';

const MODULE_ROUTES = {
  groundwater: '/groundwater',
  scarcity: '/scarcity',
  flooding: '/flooding',
  contamination: '/contamination',
};

const MODULE_PLAIN_EXPLANATIONS = {
  groundwater: 'CGWB borewell depth in metres below ground level (deeper m bgl = lower water table).',
  scarcity: 'CMWSSB six-reservoir macro outflow versus Chennai city demand benchmark in MLD.',
  flooding: 'Static GCC SWD drainage density, FABDEM elevation & CFLOWS susceptibility (not live forecasts).',
  contamination: 'TN SW GW & CPCB station indicator monitoring — never potability certified without lab proof.',
};

export default function DashboardPage() {
  const navigate = useNavigate();
  const { prefs } = usePreferences();
  const { setSelectedLocationId } = useFilters();
  const [mapModule, setMapModule] = useState('groundwater');

  const { data, loading, error, refetch } = useAsyncData(
    () => dashboardService.getSummary(),
    []
  );

  if (loading) return <LoadingSkeleton rows={4} />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  const {
    is_mock: isMock = false,
    provenance = {},
    summary,
    groundwater_trend = [],
    supply_demand_trend = [],
    risk_distribution = [],
    recent_alerts = [],
    recent_predictions = [],
  } = data;

  const hasPredictions = recent_predictions.length > 0;
  const totalPredDistribution = risk_distribution.reduce((acc, r) => acc + (r.count || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Chennai Urban Water Overview"
        subtitle="Verified descriptive analytics across Groundwater, City Reservoir Supply, Static Flood Susceptibility, and Station Water Quality."
        badge={isMock ? 'GCC Reference · Mock Mode' : 'GCC Reference · Live PostGIS'}
        breadcrumbs={[{ label: 'JALNETRA', to: '/' }, { label: 'Overview' }, { label: 'Dashboard' }]}
        actions={
          <Button variant="secondary" onClick={() => navigate('/map')}>
            Open Spatial Map
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        }
      />

      {/* Map-First Chennai Operational Stage */}
      <RevealOnScroll>
        <section
          aria-label="Chennai primary map workspace"
          className="grid grid-cols-1 gap-5 lg:grid-cols-12"
        >
          <ChartCard
            title="Live Chennai Geographical Intelligence"
            subtitle="Verified EPSG:4326 boundaries, CGWB/CPCB stations, six reservoirs & 2015/2020 flood hotspots"
            badge="EPSG:4326 · Map-First"
            className="lg:col-span-8"
            actions={
              <div className="flex flex-wrap items-center gap-1.5">
                {['groundwater', 'scarcity', 'flooding', 'contamination'].map((layerKey) => (
                  <button
                    key={layerKey}
                    type="button"
                    onClick={() => setMapModule(layerKey)}
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] capitalize transition-colors ${
                      mapModule === layerKey
                        ? 'border-[#28D7FF] bg-[#1677FF]/25 text-[#28D7FF]'
                        : 'border-white/15 text-[#8DA3C0] hover:text-[#F4F8FF]'
                    }`}
                  >
                    {layerKey}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => navigate('/map')}
                  className="ml-1 text-xs font-medium text-[#28D7FF] hover:underline"
                >
                  Full Map ↗
                </button>
              </div>
            }
          >
            <ChennaiRiskMap
              activeModule={mapModule}
              visibleModules={[mapModule, 'rivers']}
              heightPx={360}
              onSelectLocationId={(id) => {
                setSelectedLocationId(id);
                navigate('/map');
              }}
            />
          </ChartCard>

          <aside className="ocean-panel flex flex-col justify-between rounded p-5 lg:col-span-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-[#28D7FF]">
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Active Spatial Focus</span>
                </div>
                <span className="text-[11px] text-[#8DA3C0]">
                  {summary.locations_monitored} entities
                </span>
              </div>

              <div>
                <h2 className="text-lg font-medium text-[#F4F8FF]">
                  {summary.module_statuses[mapModule]?.title}
                </h2>
                <p className="mt-1 text-2xl font-medium text-[#28D7FF] tabular-nums">
                  {summary.module_statuses[mapModule]?.metric}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-[#C8D6E8]">
                  {MODULE_PLAIN_EXPLANATIONS[mapModule]}
                </p>
              </div>

              <dl className="grid grid-cols-2 gap-2 border-t border-white/10 pt-3 text-xs">
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-[#7E95B3]">Resolution</dt>
                  <dd className="mt-0.5 text-[#F4F8FF]">
                    {summary.module_statuses[mapModule]?.spatial_resolution}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-[#7E95B3]">Provenance</dt>
                  <dd className="mt-0.5 truncate text-[#F4F8FF]">
                    {provenance.source || 'PostGIS Registry'}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-4 flex flex-wrap gap-2 border-t border-white/10 pt-3">
              <Button
                variant="secondary"
                size="sm"
                className="flex-1"
                onClick={() => navigate(MODULE_ROUTES[mapModule])}
              >
                Open {mapModule} Workspace
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => navigate('/reports')}>
                Provenance
              </Button>
            </div>
          </aside>
        </section>
      </RevealOnScroll>

      {prefs.showProvisionalNotice && (
        <DomainDisclaimer title="Methodological & Resolution Integrity Notice">
          {PROVISIONAL_THRESHOLD_NOTICE} Historical observation summaries display measured statistics without synthetic prediction scores; ML inference activates when Member 1 registers models.
        </DomainDisclaimer>
      )}

      {/* Editorial Horizontal Key Figures Strip */}
      <RevealOnScroll delay={40}>
        <section
          aria-label="Overview metrics"
          className="ocean-panel grid grid-cols-1 divide-y divide-white/10 rounded sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x"
        >
          <button
            type="button"
            onClick={() => navigate('/map')}
            className="p-5 text-left transition-colors hover:bg-white/[0.04]"
          >
            <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#7E95B3]">
              Monitored Locations
            </span>
            <p className="mt-2 text-3xl font-normal tracking-[-0.03em] text-[#F4F8FF] tabular-nums">
              {summary.locations_monitored}
            </p>
            <p className="mt-1.5 text-xs text-[#A8BCD6]">GCC zones, wards &amp; stations</p>
          </button>

          <button
            type="button"
            onClick={() => navigate('/alerts')}
            className="p-5 text-left transition-colors hover:bg-white/[0.04]"
          >
            <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#7E95B3]">
              Active Alerts
            </span>
            <p className="mt-2 text-3xl font-normal tracking-[-0.03em] text-[#F4F8FF] tabular-nums">
              {summary.active_alerts}
            </p>
            <p className="mt-1.5 text-xs text-[#28D7FF]">Review screening queue →</p>
          </button>

          <button
            type="button"
            onClick={() => navigate('/groundwater')}
            className="p-5 text-left transition-colors hover:bg-white/[0.04]"
          >
            <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#7E95B3]">
              Latest Groundwater Reading
            </span>
            <p className="mt-2 text-3xl font-normal tracking-[-0.03em] text-[#F4F8FF] tabular-nums">
              {summary.module_statuses.groundwater.metric}
            </p>
            <div className="mt-1.5 flex items-center gap-2">
              <RiskBadge
                level={summary.module_statuses.groundwater.risk_level}
                score={summary.module_statuses.groundwater.risk_score}
                observationOnly={summary.module_statuses.groundwater.observation_only}
              />
              <span className="font-mono text-[10px] text-[#7E95B3]">
                res: {summary.module_statuses.groundwater.spatial_resolution}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('/scarcity')}
            className="p-5 text-left transition-colors hover:bg-white/[0.04]"
          >
            <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#7E95B3]">
              Macro Reservoir Outflow vs. Ref
            </span>
            <p className="mt-2 text-3xl font-normal tracking-[-0.03em] text-[#F4F8FF] tabular-nums">
              {summary.module_statuses.scarcity.metric}
            </p>
            <div className="mt-1.5 flex items-center gap-2">
              <RiskBadge
                level={summary.module_statuses.scarcity.risk_level}
                score={summary.module_statuses.scarcity.risk_score}
                observationOnly={summary.module_statuses.scarcity.observation_only}
              />
              <span className="font-mono text-[10px] text-[#7E95B3]">
                res: {summary.module_statuses.scarcity.spatial_resolution}
              </span>
            </div>
          </button>
        </section>
      </RevealOnScroll>

      {/* Module Directory + Prediction Band Distribution */}
      <RevealOnScroll delay={80}>
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="ocean-panel rounded lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-3.5">
              <div>
                <h2 className="text-sm font-medium text-[#F4F8FF]">
                  Risk Module Statuses (Observed Resolution &amp; Latest Metric)
                </h2>
                <p className="mt-0.5 text-xs text-[#7E95B3]">
                  Click any domain to open historical telemetry, station comparisons &amp; layer views.
                </p>
              </div>
              <span className="text-[11px] text-[#28D7FF]">
                {isMock ? 'is_mock: true' : 'Verified PostGIS'}
              </span>
            </div>
            <div className="divide-y divide-white/10">
              {Object.entries(summary.module_statuses).map(([key, mod]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => navigate(MODULE_ROUTES[key])}
                  className="grid w-full grid-cols-1 items-center gap-3 px-5 py-3.5 text-left transition-colors hover:bg-white/[0.04] sm:grid-cols-12"
                >
                  <div className="sm:col-span-5">
                    <span className="block text-sm font-medium text-[#F4F8FF]">{mod.title}</span>
                    <span className="mt-0.5 block text-xs text-[#7E95B3]">
                      {MODULE_PLAIN_EXPLANATIONS[key]}
                    </span>
                  </div>
                  <span className="text-xs font-medium text-[#C8D6E8] sm:col-span-2">{mod.metric}</span>
                  <span className="sm:col-span-3">
                    <RiskBadge
                      level={mod.risk_level}
                      score={mod.risk_score}
                      showScore
                      observationOnly={mod.observation_only}
                    />
                  </span>
                  <span className="flex items-center justify-between gap-2 text-[11px] text-[#7E95B3] sm:col-span-2 sm:justify-end">
                    <span>res: {mod.spatial_resolution}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#28D7FF]" aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>
          </div>

          <ChartCard
            title="Registered ML Prediction Distribution"
            subtitle="Populated solely from persisted Prediction records (0.00–1.00)"
            badge={totalPredDistribution > 0 ? 'predictions' : 'awaiting ML'}
            className="lg:col-span-5"
          >
            {totalPredDistribution > 0 ? (
              <TrendChart
                type="bar"
                data={risk_distribution}
                xKey="band"
                series={[{ dataKey: 'count', name: 'Predictions', color: '#28D7FF' }]}
                height={260}
              />
            ) : (
              <div className="flex h-[260px] flex-col items-center justify-center rounded border border-dashed border-white/10 bg-[#050C1A]/60 px-6 text-center">
                <Cpu className="h-7 w-7 text-[#28D7FF]" aria-hidden="true" />
                <p className="mt-3 text-sm font-medium text-[#F4F8FF]">
                  ML Inference Pending Member 1 Models
                </p>
                <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[#A8BCD6]">
                  Zero synthetic risk scores are fabricated for verified historical datasets. Run explicit scenario stubs inside any module to preview ML contracts.
                </p>
              </div>
            )}
          </ChartCard>
        </section>
      </RevealOnScroll>

      {/* Primary Historical Charts */}
      <RevealOnScroll delay={120}>
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <ChartCard
            title={isMock ? 'Groundwater Depth Trend (Mock)' : 'Recent Groundwater Station Readings'}
            subtitle="Observed borewell depth below ground level (lower numbers = closer to surface)"
            badge={`res: ${summary.module_statuses.groundwater.spatial_resolution}`}
          >
            <TrendChart
              data={groundwater_trend}
              xKey="month"
              yUnit="m"
              series={[{ dataKey: 'depth_m_bgl', name: 'Depth (m bgl)', color: '#28D7FF' }]}
            />
          </ChartCard>

          <ChartCard
            title={isMock ? 'Urban Water Supply vs. Demand (Mock)' : 'Macro Reservoir Outflow vs. Demand Reference'}
            subtitle="Citywide comparison in million litres per day (MLD)"
            badge={`res: ${summary.module_statuses.scarcity.spatial_resolution}`}
          >
            <TrendChart
              type="bar"
              data={supply_demand_trend}
              xKey="period"
              yUnit="MLD"
              series={[
                { dataKey: 'supply_mld', name: 'Supply / Outflow (MLD)', color: '#28D7FF' },
                { dataKey: 'demand_mld', name: 'Demand Ref (MLD)', color: '#1677FF' },
              ]}
            />
          </ChartCard>
        </section>
      </RevealOnScroll>

      {/* Recent Alerts + Persisted Predictions */}
      <RevealOnScroll delay={140}>
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-5">
          <ChartCard
            title={isMock ? 'Recent Alerts (Mock)' : 'Recent Screening Alerts'}
            subtitle="Latest active and resolved screening flags"
            className="lg:col-span-2"
            actions={
              <button
                type="button"
                onClick={() => navigate('/alerts')}
                className="text-xs font-medium text-[#28D7FF] hover:underline"
              >
                View Queue
              </button>
            }
          >
            {recent_alerts.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#7E95B3]">
                No alerts recorded in current dataset scope.
              </p>
            ) : (
              <div className="space-y-3">
                {recent_alerts.map((alert) => (
                  <AlertCard key={alert.id} alert={alert} compact />
                ))}
              </div>
            )}
          </ChartCard>

          <div className="space-y-3 lg:col-span-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-[#F4F8FF]">
                Recent Prediction Activity
              </h2>
              <button
                type="button"
                onClick={() => navigate('/reports')}
                className="text-xs font-medium text-[#28D7FF] hover:underline"
              >
                Export Reports →
              </button>
            </div>

            {hasPredictions ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {recent_predictions.map((pred) => (
                  <PredictionCard key={pred.id} prediction={pred} />
                ))}
              </div>
            ) : (
              <div className="ocean-panel flex min-h-[160px] flex-col items-center justify-center rounded border-dashed p-6 text-center text-xs text-[#A8BCD6]">
                <p className="font-medium text-[#F4F8FF]">No ML Predictions Stored Yet</p>
                <p className="mt-1 max-w-md text-[#7E95B3]">
                  Historical reports and CSV/JSON exports are live under Reports. ML forecasts await Member 1’s trained models.
                </p>
              </div>
            )}
          </div>
        </section>
      </RevealOnScroll>
    </div>
  );
}
