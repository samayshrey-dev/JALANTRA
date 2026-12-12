import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Compass, Cpu } from 'lucide-react';
import { useAsyncData } from '../hooks/useAsyncData';
import { dashboardService } from '../services/dashboardService';
import { usePreferences } from '../context/PreferencesContext';
import { useFilters } from '../context/FilterContext';
import DomainIntroBanner from '../components/common/DomainIntroBanner';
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
import { VERIFIED_PHOTOS } from '../data/storyMedia';
import { PROVISIONAL_THRESHOLD_NOTICE } from '../utils/riskHelpers';

const MODULE_ROUTES = {
  groundwater: '/groundwater',
  scarcity: '/scarcity',
  flooding: '/flooding',
  contamination: '/contamination',
};

const MODULE_PLAIN_EXPLANATIONS = {
  groundwater: 'How far groundwater rests below ground at CGWB stations (metres below ground level).',
  scarcity: 'Combined storage and outflow across Chennai’s six major drinking-water reservoirs.',
  flooding: 'Static terrain elevation, storm drains and past flood hotspots (not live forecasts).',
  contamination: 'Laboratory water-quality parameters checked against Indian reference limits.',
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
    recent_alerts = [],
    recent_predictions = [],
  } = data;

  const hasPredictions = recent_predictions.length > 0;
  const activeStatus = summary.module_statuses?.[mapModule] || {};

  return (
    <div className="space-y-6">
      <DomainIntroBanner
        eyebrow="Operational Console · Chennai"
        title="Chennai Water Overview"
        description="A unified workspace bringing together Chennai's groundwater depths, six-reservoir water supply, static urban flood susceptibility, and station water-quality records."
        badge={isMock ? 'GCC Reference · Mock Mode' : 'GCC Reference · Verified PostGIS'}
        photo={VERIFIED_PHOTOS.coastAerial}
        metaItems={[
          { label: 'Mapped Entities', value: `${summary.locations_monitored} sites & wards` },
          { label: 'Active Screening Alerts', value: String(summary.active_alerts ?? 0) },
          { label: 'Spatial Reference', value: 'EPSG:4326 · GCC 2022' },
        ]}
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => navigate('/reports')}>
              Reports &amp; Provenance
            </Button>
            <Button variant="primary" size="sm" onClick={() => navigate('/map')}>
              Open Spatial Map
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </>
        }
      />

      {/* Large Prominent Chennai Spatial Map */}
      <RevealOnScroll>
        <section
          aria-label="Chennai primary map workspace"
          className="grid grid-cols-1 gap-5 lg:grid-cols-12"
        >
          <ChartCard
            title="Chennai Water Map"
            subtitle="Switch layers to explore CGWB wells, reservoirs, drain zones and quality stations."
            badge="EPSG:4326"
            className="lg:col-span-8"
            actions={
              <div className="flex flex-wrap items-center gap-1.5">
                {['groundwater', 'scarcity', 'flooding', 'contamination'].map((layerKey) => (
                  <button
                    key={layerKey}
                    type="button"
                    onClick={() => setMapModule(layerKey)}
                    className={`rounded-sm border px-2.5 py-1 text-[11px] capitalize transition-colors ${
                      mapModule === layerKey
                        ? 'border-[#62B6C9] bg-[#31566B] text-white'
                        : 'border-white/15 bg-[#071725] text-[#A6AFB5] hover:text-white'
                    }`}
                  >
                    {layerKey}
                  </button>
                ))}
              </div>
            }
          >
            <ChennaiRiskMap
              activeModule={mapModule}
              visibleModules={[mapModule, 'rivers']}
              heightPx={400}
              onSelectLocationId={(id) => {
                setSelectedLocationId(id);
                navigate('/map');
              }}
            />
          </ChartCard>

          <aside className="ocean-panel flex flex-col justify-between rounded-sm p-6 lg:col-span-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2 text-xs font-medium text-[#62B6C9]">
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Active Map Focus</span>
                </div>
                <span className="text-[11px] text-[#A6AFB5]">
                  {isMock ? 'Mock mode' : 'Verified records'}
                </span>
              </div>

              <div>
                <h2 className="font-display text-xl font-normal text-white">
                  {activeStatus.title}
                </h2>
                <p className="mt-2 font-display text-3xl font-normal text-[#62B6C9] tabular-nums">
                  {activeStatus.metric}
                </p>
                <p className="mt-2.5 text-xs leading-relaxed text-[#A6AFB5]">
                  {MODULE_PLAIN_EXPLANATIONS[mapModule]}
                </p>
              </div>

              <dl className="grid grid-cols-2 gap-3 border-t border-white/10 pt-3 text-xs">
                <div>
                  <dt className="text-[11px] text-[#A6AFB5]">Spatial scale</dt>
                  <dd className="mt-0.5 font-medium text-white">
                    {activeStatus.spatial_resolution || 'city'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[#A6AFB5]">Data source</dt>
                  <dd className="mt-0.5 truncate font-medium text-white">
                    {provenance.source || 'PostGIS Registry'}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-6 flex flex-wrap gap-2 border-t border-white/10 pt-4">
              <Button
                variant="primary"
                size="sm"
                className="flex-1"
                onClick={() => navigate(MODULE_ROUTES[mapModule])}
              >
                Open {mapModule} workspace
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </aside>
        </section>
      </RevealOnScroll>

      {/* Four Clear Domain Links */}
      <RevealOnScroll delay={40}>
        <section aria-label="Chennai water modules" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(summary.module_statuses || {}).map(([key, mod]) => (
            <button
              key={key}
              type="button"
              onClick={() => navigate(MODULE_ROUTES[key])}
              className="ocean-panel group flex flex-col justify-between rounded-sm p-5 text-left transition-colors hover:border-[#62B6C9]/60"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#62B6C9]">{mod.title}</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 text-[#A6AFB5] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-white"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-2 font-display text-2xl font-normal text-white tabular-nums">
                  {mod.metric}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-[#A6AFB5]">
                  {MODULE_PLAIN_EXPLANATIONS[key]}
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                <RiskBadge
                  level={mod.risk_level}
                  score={mod.risk_score}
                  showScore
                  observationOnly={mod.observation_only}
                />
                <span className="text-[10px] text-[#A6AFB5]">
                  res: {mod.spatial_resolution}
                </span>
              </div>
            </button>
          ))}
        </section>
      </RevealOnScroll>

      {prefs.showProvisionalNotice && (
        <DomainDisclaimer title="Methodological & Resolution Integrity Notice">
          {PROVISIONAL_THRESHOLD_NOTICE} Historical observation summaries present agency measurements only; predictive scoring awaits trained ML model validation.
        </DomainDisclaimer>
      )}

      {/* Concise Historical Trends */}
      <RevealOnScroll delay={80}>
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <ChartCard
            title={isMock ? 'Groundwater Depth Trend (Mock)' : 'Recorded Groundwater Depths'}
            subtitle="Metres below ground level at observed CGWB dates"
            badge={`res: ${summary.module_statuses?.groundwater?.spatial_resolution || 'station'}`}
          >
            <TrendChart
              data={groundwater_trend}
              xKey="month"
              yUnit="m"
              series={[{ dataKey: 'depth_m_bgl', name: 'Depth (m bgl)', color: '#62B6C9' }]}
            />
          </ChartCard>

          <ChartCard
            title={isMock ? 'Urban Water Supply vs. Demand (Mock)' : 'Reservoir Outflow vs. City Reference'}
            subtitle="Citywide comparison in million litres per day (MLD)"
            badge={`res: ${summary.module_statuses?.scarcity?.spatial_resolution || 'city'}`}
          >
            <TrendChart
              type="bar"
              data={supply_demand_trend}
              xKey="period"
              yUnit="MLD"
              series={[
                { dataKey: 'supply_mld', name: 'Supply / Outflow (MLD)', color: '#62B6C9' },
                { dataKey: 'demand_mld', name: 'Demand Ref (MLD)', color: '#31566B' },
              ]}
            />
          </ChartCard>
        </section>
      </RevealOnScroll>

      {/* Recent Screening Alerts + Model Status */}
      <RevealOnScroll delay={110}>
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <ChartCard
            title={isMock ? 'Recent Alerts (Mock)' : 'Recent Screening Alerts'}
            subtitle="Latest active and resolved screening flags"
            className="lg:col-span-6"
            actions={
              <button
                type="button"
                onClick={() => navigate('/alerts')}
                className="text-xs font-medium text-[#62B6C9] hover:underline"
              >
                Review All Alerts
              </button>
            }
          >
            {recent_alerts.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#A6AFB5]">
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

          <ChartCard
            title="Prediction Activity & Data Exports"
            subtitle="Historical observations remain isolated from ML stub predictions"
            className="lg:col-span-6"
            actions={
              <button
                type="button"
                onClick={() => navigate('/reports')}
                className="text-xs font-medium text-[#62B6C9] hover:underline"
              >
                Open Reports →
              </button>
            }
          >
            {hasPredictions ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {recent_predictions.map((pred) => (
                  <PredictionCard key={pred.id} prediction={pred} />
                ))}
              </div>
            ) : (
              <div className="flex min-h-[180px] flex-col items-center justify-center rounded-sm border border-dashed border-white/15 bg-[#071725] p-6 text-center">
                <Cpu className="h-6 w-6 text-[#62B6C9]" aria-hidden="true" />
                <p className="mt-3 text-sm font-medium text-white">
                  ML Inference Pending Member 1 Models
                </p>
                <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#A6AFB5]">
                  All charts above reflect recorded historical datasets. Use Reports to export CSV/JSON records or run explicit scenario stubs inside module workspaces.
                </p>
              </div>
            )}
          </ChartCard>
        </section>
      </RevealOnScroll>
    </div>
  );
}
