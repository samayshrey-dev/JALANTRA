import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Info } from 'lucide-react';
import { useFilters } from '../context/FilterContext';
import { useAsyncData } from '../hooks/useAsyncData';
import { contaminationService } from '../services/contaminationService';
import PageHeader from '../components/common/PageHeader';
import LocationSelector from '../components/common/LocationSelector';
import DomainDisclaimer from '../components/common/DomainDisclaimer';
import KpiCard from '../components/common/KpiCard';
import ChartCard from '../components/common/ChartCard';
import TrendChart from '../components/charts/TrendChart';
import EmptyState from '../components/common/EmptyState';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import ErrorState from '../components/common/ErrorState';
import DataTable from '../components/ui/DataTable';
import Select from '../components/ui/Select';
import Tabs from '../components/ui/Tabs';
import Button from '../components/ui/Button';
import Tooltip from '../components/ui/Tooltip';
import RevealOnScroll from '../components/effects/RevealOnScroll';
import waterQualityImg from '../assets/images/module-water-quality.jpg';
import { formatDateTime } from '../utils/formatters';

const SOURCE_OPTIONS = [
  { value: 'all', label: 'All Verified Sources' },
  { value: 'groundwater_tn', label: 'TN SW GW Groundwater (2,138)' },
  { value: 'surface_cpcb', label: 'CPCB Surface River (169)' },
];

const PARAM_OPTIONS = [
  { value: 'tds_mg_l', label: 'TDS (mg/L)', unit: 'mg/L' },
  { value: 'nitrate_mg_l', label: 'Nitrate NO3 (mg/L)', unit: 'mg/L' },
  { value: 'ph', label: 'pH', unit: 'pH' },
  { value: 'turbidity_ntu', label: 'Turbidity (NTU)', unit: 'NTU' },
  { value: 'dissolved_oxygen_mg_l', label: 'Dissolved Oxygen (mg/L)', unit: 'mg/L' },
  { value: 'fecal_coliform_cfu', label: 'Fecal Coliform (MPN/100mL)', unit: 'MPN' },
];

const EXCEEDANCE_LABELS = {
  ph_outside_6_5_8_5: 'pH outside 6.5–8.5',
  tds_above_500_mg_l: 'TDS > 500 mg/L',
  turbidity_above_5_ntu: 'Turbidity > 5 NTU',
  nitrate_above_45_mg_l: 'NO₃⁻ > 45 mg/L',
  fecal_coliform_present: 'Fecal coliform > 0',
};

export default function ContaminationPage() {
  const { selectedLocationId, setSelectedLocationId } = useFilters();
  const [sourceType, setSourceType] = useState('all');
  const [focusParam, setFocusParam] = useState('tds_mg_l');
  const [page, setPage] = useState(1);
  const [activeTab, setActiveTab] = useState('samples');
  const [filterByStation, setFilterByStation] = useState(false);

  const { data, loading, error, refetch } = useAsyncData(
    () =>
      contaminationService.getMeasurements({
        locationId: filterByStation ? selectedLocationId : undefined,
        sourceType,
        page,
        pageSize: 25,
      }),
    [filterByStation, selectedLocationId, sourceType, page]
  );

  const activeParamMeta = useMemo(
    () => PARAM_OPTIONS.find((p) => p.value === focusParam) || PARAM_OPTIONS[0],
    [focusParam]
  );

  if (loading && !data) return <LoadingSkeleton rows={4} />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  const samples = data?.samples || data?.results || [];
  const trends = data?.trends || [];
  const completeness = data?.completeness || {};
  const stationStats = data?.station_stats || [];
  const refStandards = data?.reference_standards || {};
  const isMock = Boolean(data?.is_mock);
  const totalPages = data?.total_pages || 1;
  const totalCount = data?.count ?? samples.length;

  const activeSample =
    (filterByStation && samples.find((s) => s.location_id === selectedLocationId)) ||
    samples[0] ||
    null;

  const sampleColumns = [
    { key: 'location_name', label: 'Station', sortable: true },
    {
      key: 'sampled_at',
      label: 'Sampled At',
      sortable: true,
      render: (s) => <span className="text-[#A8BCD6]">{formatDateTime(s.sampled_at)}</span>,
    },
    { key: 'ph', label: 'pH', sortable: true, render: (s) => <span className="font-mono">{s.ph ?? '—'}</span> },
    {
      key: 'tds_mg_l',
      label: 'TDS (mg/L)',
      sortable: true,
      render: (s) => <span className="font-mono">{s.tds_mg_l ?? '—'}</span>,
    },
    {
      key: 'turbidity_ntu',
      label: 'Turbidity (NTU)',
      sortable: true,
      render: (s) => <span className="font-mono">{s.turbidity_ntu ?? '—'}</span>,
    },
    {
      key: 'dissolved_oxygen_mg_l',
      label: 'DO (mg/L)',
      sortable: true,
      render: (s) => <span className="font-mono">{s.dissolved_oxygen_mg_l ?? '—'}</span>,
    },
    {
      key: 'nitrate_mg_l',
      label: 'Nitrate (mg/L)',
      sortable: true,
      render: (s) => <span className="font-mono">{s.nitrate_mg_l ?? '—'}</span>,
    },
    {
      key: 'bis_reference_exceedances',
      label: 'Reference Flags',
      render: (s) => {
        const flags = s.bis_reference_exceedances || [];
        if (flags.length === 0) {
          return <span className="font-mono text-[10px] text-[#7E95B3]">Within checked limits</span>;
        }
        return (
          <div className="flex flex-wrap gap-1">
            {flags.map((flag) => (
              <span
                key={flag}
                className="rounded border border-amber-400/30 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] text-amber-300"
              >
                {EXCEEDANCE_LABELS[flag] || flag}
              </span>
            ))}
          </div>
        );
      },
    },
    {
      key: 'potability_status',
      label: 'Evidence Scope',
      render: (s) => (
        <span
          className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${
            s.is_mock
              ? 'border-amber-400/30 bg-amber-500/15 text-amber-300'
              : 'border-white/15 bg-[#050C1A] text-[#C8D6E8]'
          }`}
        >
          {s.is_mock
            ? 'Unverified Mock'
            : s.lab_verified
              ? 'Partial Params Only'
              : 'Potability Unverified'}
        </span>
      ),
    },
  ];

  const stationColumns = [
    { key: 'location_name', label: 'Station', sortable: true },
    { key: 'dataset_name', label: 'Dataset Source', sortable: true },
    {
      key: 'sample_count',
      label: 'Samples',
      sortable: true,
      render: (st) => <span className="font-mono text-[#28D7FF]">{st.sample_count}</span>,
    },
    {
      key: 'min',
      label: `${activeParamMeta.label} Min`,
      render: (st) => (
        <span className="font-mono">{st.parameters?.[focusParam]?.min ?? '—'}</span>
      ),
    },
    {
      key: 'median',
      label: `${activeParamMeta.label} Median`,
      render: (st) => (
        <span className="font-mono font-medium text-[#28D7FF]">
          {st.parameters?.[focusParam]?.median ?? '—'}
        </span>
      ),
    },
    {
      key: 'max',
      label: `${activeParamMeta.label} Max`,
      render: (st) => (
        <span className="font-mono">{st.parameters?.[focusParam]?.max ?? '—'}</span>
      ),
    },
    {
      key: 'latest',
      label: 'Latest',
      render: (st) => (
        <span className="font-mono text-[#F4F8FF]">
          {st.parameters?.[focusParam]?.latest ?? '—'}
        </span>
      ),
    },
    {
      key: 'latest_sample',
      label: 'Latest Sample Date',
      sortable: true,
      render: (st) => <span className="font-mono text-[11px] text-[#7E95B3]">{st.latest_sample}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Water Quality & Contamination Analytics"
        subtitle="Station-level physicochemical and biological measurements across TN SW GW and CPCB NWMP monitoring stations."
        badge={`res: station · ${isMock ? 'Mock Adapter' : 'Evidence-Backed'}`}
        breadcrumbs={[
          { label: 'JALNETRA', to: '/' },
          { label: 'Intelligence' },
          { label: 'Water Quality' },
        ]}
        actions={
          <div className="flex flex-wrap items-end gap-2.5">
            <Select
              label="Dataset Source"
              value={sourceType}
              onChange={(val) => {
                setSourceType(val);
                setPage(1);
              }}
              options={SOURCE_OPTIONS}
            />
            <Select
              label="Inspect Parameter"
              value={focusParam}
              onChange={setFocusParam}
              options={PARAM_OPTIONS}
            />
            <LocationSelector
              filterModule="contamination"
              label="Focus Station"
              onChange={(id) => {
                setSelectedLocationId(id);
                setFilterByStation(true);
                setPage(1);
              }}
            />
            {filterByStation && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setFilterByStation(false);
                  setPage(1);
                }}
              >
                All Stations
              </Button>
            )}
          </div>
        }
      />

      <DomainDisclaimer title="Evidence Integrity Guardrail — Never Claims Safe/Unsafe Without Lab Proof" tone="warning">
        {data.evidence_notice}
      </DomainDisclaimer>

      <RevealOnScroll>
        <section className="ocean-panel relative overflow-hidden rounded">
          <img
            src={waterQualityImg}
            alt="Water quality clarity screening and physicochemical parameter testing"
            className="absolute inset-0 h-full w-full object-cover opacity-20"
          />
          <div className="relative z-10 bg-gradient-to-r from-[#050C1A]/95 via-[#081529]/85 to-[#0B172C]/70 p-4 sm:px-5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#28D7FF]">
              Plain-English Guide · BIS IS 10500:2012 &amp; CPCB Reference Benchmarks
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#C8D6E8]">
              <strong className="text-[#F4F8FF]">TDS</strong> measures dissolved minerals/salts (BIS acceptable: 500 mg/L);{' '}
              <strong className="text-[#F4F8FF]">Nitrate</strong> tracks nutrient runoff (BIS max: 45 mg/L);{' '}
              <strong className="text-[#F4F8FF]">DO</strong> only applies to surface river stations (CPCB Class C reference &ge; 4.0 mg/L). Missing parameters are left blank rather than interpolated.
            </p>
          </div>
        </section>
      </RevealOnScroll>

      {/* Guarded KPI Strip (zero crash on empty samples) */}
      <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <KpiCard
          title="pH Level"
          value={activeSample?.ph ?? '—'}
          unit="pH"
          subtitle={refStandards?.ph?.standard || 'Ref: 6.5–8.5'}
        />
        <KpiCard
          title="Total Dissolved Solids"
          value={activeSample?.tds_mg_l ?? '—'}
          unit="mg/L"
          subtitle="BIS acceptable: 500"
        />
        <KpiCard
          title="Turbidity"
          value={activeSample?.turbidity_ntu ?? '—'}
          unit="NTU"
          subtitle="BIS permissible: 5"
        />
        <KpiCard
          title="Dissolved Oxygen"
          value={activeSample?.dissolved_oxygen_mg_l ?? '—'}
          unit="mg/L"
          subtitle="CPCB surface ref: ≥ 4.0"
        />
        <KpiCard
          title="Nitrate (NO₃⁻)"
          value={activeSample?.nitrate_mg_l ?? '—'}
          unit="mg/L"
          subtitle="BIS max acceptable: 45"
        />
      </section>

      {/* Parameter Completeness Bar */}
      {Object.keys(completeness).length > 0 && (
        <section className="ocean-panel rounded p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-medium uppercase tracking-wider text-[#7E95B3]">
              Parameter Completeness Across {totalCount} Filtered Sample(s)
            </h2>
            <span className="font-mono text-[11px] text-[#28D7FF]">
              Null values preserved honestly (not interpolated)
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {PARAM_OPTIONS.map((p) => {
              const info = completeness[p.value] || { completeness_pct: 0, non_null_count: 0, total_count: 0 };
              return (
                <div key={p.value} className="rounded border border-white/10 bg-[#050C1A] p-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[#C8D6E8]">{p.label.split(' ')[0]}</span>
                    <span className="font-mono text-[#28D7FF]">{info.completeness_pct}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-[#28D7FF]"
                      style={{ width: `${info.completeness_pct}%` }}
                    />
                  </div>
                  <span className="mt-1 block font-mono text-[10px] text-[#7E95B3]">
                    {info.non_null_count} / {info.total_count}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {samples.length === 0 ? (
        <EmptyState
          title="No water-quality samples match the active filter"
          description="Try switching dataset source back to All Verified Sources or clearing station focus."
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSourceType('all');
                setFilterByStation(false);
                setPage(1);
              }}
            >
              Reset Water-Quality Filters
            </Button>
          }
        />
      ) : (
        <>
          <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <ChartCard
              title={isMock ? 'Historical TDS & Nitrate Trends (Mock)' : 'TDS & Nitrate Concentration Trend'}
              subtitle="Concentration in mg/L (connects non-null readings honestly)"
              badge={isMock ? 'is_mock: true' : sourceType}
            >
              <TrendChart
                data={trends}
                xKey="month"
                yUnit="mg/L"
                connectNulls
                series={[
                  { dataKey: 'tds_mg_l', name: 'TDS (mg/L)', color: '#1677FF' },
                  { dataKey: 'nitrate_mg_l', name: 'Nitrate (mg/L)', color: '#D97706' },
                ]}
              />
            </ChartCard>

            <ChartCard
              title={isMock ? 'pH, Turbidity & DO Trends (Mock)' : 'pH, Turbidity & Dissolved Oxygen Trend'}
              subtitle="pH units, NTU, and DO (mg/L) — nulls skipped without filling"
              badge={isMock ? 'is_mock: true' : 'connectNulls'}
            >
              <TrendChart
                data={trends}
                xKey="month"
                connectNulls
                series={[
                  { dataKey: 'ph', name: 'pH', color: '#28D7FF' },
                  { dataKey: 'turbidity_ntu', name: 'Turbidity (NTU)', color: '#F97316' },
                  { dataKey: 'dissolved_oxygen_mg_l', name: 'DO (mg/L)', color: '#10B981' },
                ]}
              />
            </ChartCard>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Tabs
              activeTab={activeTab}
              onChange={setActiveTab}
              tabs={[
                { key: 'samples', label: 'Sample Log', count: totalCount },
                { key: 'stations', label: 'Station Parameter Summary', count: stationStats.length },
              ]}
            />
            {totalPages > 1 && activeTab === 'samples' && (
              <div className="flex items-center gap-2 text-xs text-[#C8D6E8]">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </Button>
                <span className="font-mono text-[11px]">
                  Page {page} of {totalPages}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </div>

          {activeTab === 'samples' ? (
            <ChartCard
              title={isMock ? 'Station Sample Log (Mock)' : 'Verified Station Sample Log'}
              subtitle="Shows measured indicators and BIS/CPCB reference checks — never auto-labels water safe or unsafe"
              badge={`${totalCount} samples`}
              actions={
                <Tooltip content="Potability determinations require complete certified laboratory testing covering microbial and chemical standards.">
                  <button
                    type="button"
                    aria-label="Evidence verification info"
                    className="text-[#7E95B3] hover:text-[#28D7FF]"
                  >
                    <Info className="h-4 w-4" />
                  </button>
                </Tooltip>
              }
            >
              <DataTable columns={sampleColumns} rows={samples} rowKey="id" pageSize={25} />
            </ChartCard>
          ) : (
            <ChartCard
              title="Station-Level Parameter Statistics"
              subtitle={`Min, Median, Max, and Latest reading for ${activeParamMeta.label} across stations`}
              badge={`${stationStats.length} stations`}
            >
              <DataTable
                columns={stationColumns}
                rows={stationStats}
                rowKey="location_id"
                pageSize={15}
              />
            </ChartCard>
          )}
        </>
      )}
    </div>
  );
}
