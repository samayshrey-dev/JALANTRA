import { Info } from 'lucide-react';
import { useFilters } from '../context/FilterContext';
import { useAsyncData } from '../hooks/useAsyncData';
import { contaminationService } from '../services/contaminationService';
import PageHeader from '../components/common/PageHeader';
import LocationSelector from '../components/common/LocationSelector';
import DomainDisclaimer from '../components/common/DomainDisclaimer';
import KpiCard from '../components/common/KpiCard';
import ChartCard from '../components/common/ChartCard';
import TrendChart from '../components/charts/TrendChart';
import RiskBadge from '../components/common/RiskBadge';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import ErrorState from '../components/common/ErrorState';
import DataTable from '../components/ui/DataTable';
import Tooltip from '../components/ui/Tooltip';
import RevealOnScroll from '../components/effects/RevealOnScroll';
import waterQualityImg from '../assets/images/module-water-quality.jpg';
import { formatDateTime } from '../utils/formatters';

export default function ContaminationPage() {
  const { selectedLocationId } = useFilters();
  const { data, loading, error, refetch } = useAsyncData(
    () => contaminationService.getMeasurements(selectedLocationId),
    [selectedLocationId]
  );

  if (loading && !data) return <LoadingSkeleton rows={4} />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  const activeSample =
    data.samples.find((s) => s.location_id === selectedLocationId) || data.samples[0];

  const sampleColumns = [
    { key: 'location_name', label: 'Location', sortable: true },
    {
      key: 'sampled_at',
      label: 'Sampled At',
      sortable: true,
      render: (s) => <span className="text-[#A8BCD6]">{formatDateTime(s.sampled_at)}</span>,
    },
    { key: 'ph', label: 'pH', sortable: true, render: (s) => <span className="font-mono">{s.ph}</span> },
    {
      key: 'tds_mg_l',
      label: 'TDS (mg/L)',
      sortable: true,
      render: (s) => <span className="font-mono">{s.tds_mg_l}</span>,
    },
    {
      key: 'turbidity_ntu',
      label: 'Turbidity (NTU)',
      sortable: true,
      render: (s) => <span className="font-mono">{s.turbidity_ntu}</span>,
    },
    {
      key: 'dissolved_oxygen_mg_l',
      label: 'DO (mg/L)',
      sortable: true,
      render: (s) => <span className="font-mono">{s.dissolved_oxygen_mg_l}</span>,
    },
    {
      key: 'nitrate_mg_l',
      label: 'Nitrate (mg/L)',
      sortable: true,
      render: (s) => <span className="font-mono">{s.nitrate_mg_l}</span>,
    },
    {
      key: 'lab_verified',
      label: 'Evidence',
      render: (s) => (
        <span
          className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${
            s.lab_verified
              ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-300'
              : 'border-amber-400/30 bg-amber-500/15 text-amber-300'
          }`}
        >
          {s.lab_verified ? 'Lab Verified' : 'Unverified Mock'}
        </span>
      ),
    },
    {
      key: 'risk_score',
      label: 'Indicator Band',
      sortable: true,
      render: (s) => <RiskBadge level={s.risk_level} score={s.risk_score} showScore />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Water Quality & Contamination Analytics"
        subtitle="Physicochemical and biological water-quality indicators with laboratory verification tracking."
        badge="res: station · Evidence-Backed"
        breadcrumbs={[
          { label: 'JALNETRA', to: '/' },
          { label: 'Intelligence' },
          { label: 'Water Quality' },
        ]}
        actions={<LocationSelector filterModule="contamination" />}
      />

      <DomainDisclaimer title="Evidence Integrity Guardrail" tone="warning">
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
              Plain-English Guide · Reading Water Quality Indicators
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#C8D6E8]">
              <strong className="text-[#F4F8FF]">TDS</strong> measures dissolved minerals/salts;{' '}
              <strong className="text-[#F4F8FF]">Turbidity (NTU)</strong> measures cloudiness;{' '}
              <strong className="text-[#F4F8FF]">pH</strong> checks acidity (ideal ~6.5–8.5). Only
              certified laboratory tests (`lab_verified`) can confirm potability.
            </p>
          </div>
        </section>
      </RevealOnScroll>

      {/* Latest Parameter Indicators */}
      <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <KpiCard
          title="pH Level"
          value={activeSample.ph}
          unit="pH"
          subtitle="Reference: 6.5–8.5"
        />
        <KpiCard
          title="Total Dissolved Solids"
          value={activeSample.tds_mg_l}
          unit="mg/L"
          subtitle="BIS acceptable: 500"
        />
        <KpiCard
          title="Turbidity"
          value={activeSample.turbidity_ntu}
          unit="NTU"
          subtitle="Reference limit: 1–5"
        />
        <KpiCard
          title="Dissolved Oxygen"
          value={activeSample.dissolved_oxygen_mg_l}
          unit="mg/L"
          subtitle="Higher supports aquatic health"
        />
        <KpiCard
          title="Nitrate (NO₃⁻)"
          value={activeSample.nitrate_mg_l}
          unit="mg/L"
          subtitle="BIS limit: 45 mg/L"
          riskLevel={activeSample.nitrate_mg_l > 45 ? 'high' : 'low'}
        />
      </section>

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <ChartCard
          title="Historical TDS & Nitrate Trends (Mock)"
          subtitle="Concentration in mg/L"
          badge="is_mock: true"
        >
          <TrendChart
            data={data.trends}
            xKey="month"
            yUnit="mg/L"
            series={[
              { dataKey: 'tds_mg_l', name: 'TDS (mg/L)', color: '#1677FF' },
              { dataKey: 'nitrate_mg_l', name: 'Nitrate (mg/L)', color: '#D97706' },
            ]}
          />
        </ChartCard>

        <ChartCard
          title="pH, Turbidity & Dissolved Oxygen Trends (Mock)"
          subtitle="pH units, NTU, and DO (mg/L)"
          badge="is_mock: true"
        >
          <TrendChart
            data={data.trends}
            xKey="month"
            series={[
              { dataKey: 'ph', name: 'pH', color: '#28D7FF' },
              { dataKey: 'turbidity_ntu', name: 'Turbidity (NTU)', color: '#F97316' },
              { dataKey: 'dissolved_oxygen_mg_l', name: 'DO (mg/L)', color: '#10B981' },
            ]}
          />
        </ChartCard>
      </section>

      <ChartCard
        title="Station Sample Log (Mock)"
        subtitle="Shows lab_verified status alongside measured indicators — never auto-labels water safe/unsafe"
        badge="samples"
        actions={
          <Tooltip content="Potability determinations require verified laboratory records (lab_verified: true).">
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
        <DataTable columns={sampleColumns} rows={data.samples} rowKey="id" />
      </ChartCard>
    </div>
  );
}
