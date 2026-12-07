import { FlaskConical, Info } from 'lucide-react';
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
      render: (s) => <span className="text-[#91A4BC]">{formatDateTime(s.sampled_at)}</span>,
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
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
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

      {/* Latest Parameter Indicators */}
      <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <KpiCard
          title="pH Level"
          value={activeSample.ph}
          unit="pH"
          subtitle="Reference: 6.5–8.5"
          icon={FlaskConical}
          isMock={activeSample.is_mock}
        />
        <KpiCard
          title="Total Dissolved Solids"
          value={activeSample.tds_mg_l}
          unit="mg/L"
          subtitle="BIS acceptable: 500"
          isMock={activeSample.is_mock}
        />
        <KpiCard
          title="Turbidity"
          value={activeSample.turbidity_ntu}
          unit="NTU"
          subtitle="Reference limit: 1–5"
          isMock={activeSample.is_mock}
        />
        <KpiCard
          title="Dissolved Oxygen"
          value={activeSample.dissolved_oxygen_mg_l}
          unit="mg/L"
          subtitle="Higher supports aquatic health"
          isMock={activeSample.is_mock}
        />
        <KpiCard
          title="Nitrate (NO₃⁻)"
          value={activeSample.nitrate_mg_l}
          unit="mg/L"
          subtitle="BIS limit: 45 mg/L"
          riskLevel={activeSample.nitrate_mg_l > 45 ? 'high' : 'low'}
          isMock={activeSample.is_mock}
        />
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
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
              { dataKey: 'tds_mg_l', name: 'TDS (mg/L)', color: '#28D7FF' },
              { dataKey: 'nitrate_mg_l', name: 'Nitrate (mg/L)', color: '#F59E0B' },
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
              { dataKey: 'ph', name: 'pH', color: '#1677FF' },
              { dataKey: 'turbidity_ntu', name: 'Turbidity (NTU)', color: '#FB923C' },
              { dataKey: 'dissolved_oxygen_mg_l', name: 'DO (mg/L)', color: '#34D399' },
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
              className="text-[#91A4BC] hover:text-[#28D7FF]"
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
