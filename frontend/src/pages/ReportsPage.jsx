import { useState } from 'react';
import { Download, FileBarChart2, FileJson, ShieldCheck } from 'lucide-react';
import { useAsyncData } from '../hooks/useAsyncData';
import { useToast } from '../context/ToastContext';
import { reportsService } from '../services/reportsService';
import PageHeader from '../components/common/PageHeader';
import FilterBar from '../components/common/FilterBar';
import ChartCard from '../components/common/ChartCard';
import KpiCard from '../components/common/KpiCard';
import RiskBadge from '../components/common/RiskBadge';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import ErrorState from '../components/common/ErrorState';
import Select from '../components/ui/Select';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import DataTable from '../components/ui/DataTable';
import Tabs from '../components/ui/Tabs';
import { formatConfidence, formatDateTime, formatUnitValue } from '../utils/formatters';

export default function ReportsPage() {
  const { pushToast } = useToast();
  const [activeTab, setActiveTab] = useState('comparison');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('2026-07-01');
  const [toDate, setToDate] = useState('2026-12-31');

  const { data, loading, error, refetch } = useAsyncData(
    () => reportsService.getSummary({ from: fromDate, to: toDate }),
    [fromDate, toDate]
  );

  if (loading) return <LoadingSkeleton rows={3} />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  const rows = (data.historical_vs_predicted || []).filter((item) => {
    if (moduleFilter !== 'all' && item.module !== moduleFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        item.location_name.toLowerCase().includes(q) ||
        item.module.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleExportCsv = () => {
    const header = [
      'ID',
      'City',
      'Module',
      'Location',
      'Resolution',
      'Historical Baseline',
      'Predicted Value',
      'Unit',
      'Risk Score',
      'Risk Level',
      'Confidence Score',
      'Model Version',
      'Is Mock',
      'Created At',
    ];
    const csvLines = [
      header.join(','),
      ...rows.map((r) =>
        [
          r.id,
          r.city,
          r.module,
          `"${r.location_name}"`,
          r.analysis_resolution,
          `"${r.historical_baseline}"`,
          r.predicted_value ?? '',
          r.unit,
          r.risk_score,
          r.risk_level,
          r.confidence_score ?? 'null',
          r.model_version,
          r.is_mock,
          r.created_at,
        ].join(',')
      ),
    ];
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jalnetra-chennai-report-${fromDate}-to-${toDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({
      title: 'CSV export downloaded',
      description: `${rows.length} rows exported with provenance tags.`,
      tone: 'success',
    });
  };

  const handleExportJson = () => {
    const payload = {
      study_city: data.study_city,
      exported_at: new Date().toISOString(),
      is_mock: data.is_mock,
      provenance: data.provenance,
      records: rows,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jalnetra-chennai-report-${fromDate}-to-${toDate}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({
      title: 'JSON export downloaded',
      description: `${rows.length} records saved in contract format.`,
      tone: 'success',
    });
  };

  const columns = [
    {
      key: 'module',
      label: 'Module',
      sortable: true,
      render: (r) => (
        <span className="inline-flex items-center gap-1.5 font-mono uppercase text-[#28D7FF]">
          <FileBarChart2 className="h-3.5 w-3.5" aria-hidden="true" />
          {r.module}
        </span>
      ),
    },
    { key: 'location_name', label: 'Location', sortable: true },
    {
      key: 'analysis_resolution',
      label: 'Resolution',
      render: (r) => <span className="font-mono">{r.analysis_resolution}</span>,
    },
    {
      key: 'historical_baseline',
      label: 'Historical Baseline',
      render: (r) => <span className="font-mono">{r.historical_baseline}</span>,
    },
    {
      key: 'predicted_value',
      label: 'Predicted Output',
      sortable: true,
      render: (r) => (
        <span className="font-mono text-[#F5F8FF]">
          {formatUnitValue(r.predicted_value, r.unit)}
        </span>
      ),
    },
    {
      key: 'risk_score',
      label: 'Risk Band',
      sortable: true,
      render: (r) => <RiskBadge level={r.risk_level} score={r.risk_score} showScore />,
    },
    {
      key: 'confidence_score',
      label: 'Confidence',
      render: (r) => <span>{formatConfidence(r.confidence_score)}</span>,
    },
    {
      key: 'created_at',
      label: 'Generated',
      sortable: true,
      render: (r) => <span className="text-[#91A4BC]">{formatDateTime(r.created_at)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytical Reports & Provenance Export"
        subtitle="Historical baseline versus mock prediction comparison with explicit provenance metadata."
        badge="Chennai · CSV / JSON"
        breadcrumbs={[{ label: 'JALNETRA', to: '/' }, { label: 'Operations' }, { label: 'Reports' }]}
        actions={
          <>
            <Button
              variant="secondary"
              disabled={rows.length === 0}
              onClick={handleExportJson}
            >
              <FileJson className="h-3.5 w-3.5" aria-hidden="true" />
              Export JSON
            </Button>
            <Button
              variant="primary"
              disabled={rows.length === 0}
              onClick={handleExportCsv}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export CSV
            </Button>
          </>
        }
      />

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard title="Filtered Report Rows" value={rows.length} icon={FileBarChart2} />
        <KpiCard title="Study Jurisdiction" value={data.study_city} subtitle="GCC Reference" />
        <KpiCard
          title="Confidence Validation"
          value="Null Policy"
          subtitle="Never hardcoded without model proof"
          icon={ShieldCheck}
        />
      </section>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Filter by location or module..."
      >
        <Select
          ariaLabel="Filter report by module"
          value={moduleFilter}
          onChange={setModuleFilter}
          options={[
            { value: 'all', label: 'All Modules' },
            { value: 'groundwater', label: 'Groundwater' },
            { value: 'scarcity', label: 'Water Scarcity' },
            { value: 'flooding', label: 'Flood Intelligence' },
            { value: 'contamination', label: 'Water Quality' },
          ]}
        />
        <Input
          type="date"
          aria-label="From date"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
        />
        <Input
          type="date"
          aria-label="To date"
          value={toDate}
          onChange={(e) => setToDate(e.target.value)}
        />
      </FilterBar>

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { key: 'comparison', label: 'Historical vs. Predicted', count: rows.length },
          { key: 'provenance', label: 'Dataset Provenance Audit' },
        ]}
      />

      {activeTab === 'comparison' ? (
        <ChartCard
          title="Historical Baseline vs. Model Prediction Summary"
          subtitle={`Source: ${data.provenance.source}`}
          badge="is_mock: true"
        >
          <DataTable columns={columns} rows={rows} rowKey="id" pageSize={6} />
        </ChartCard>
      ) : (
        <ChartCard
          title="Dataset & Model Provenance Ledger"
          subtitle="Tracks source, snapshot date, resolution, and licence per AGENTS.md"
          badge="audit"
        >
          <dl className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
            <div className="rounded border border-[#183052] bg-[#050B16] p-3.5">
              <dt className="font-mono text-[10px] uppercase text-[#91A4BC]">Source</dt>
              <dd className="mt-1 font-medium text-[#F5F8FF]">{data.provenance.source}</dd>
            </div>
            <div className="rounded border border-[#183052] bg-[#050B16] p-3.5">
              <dt className="font-mono text-[10px] uppercase text-[#91A4BC]">Date</dt>
              <dd className="mt-1 font-mono text-[#F5F8FF]">{data.provenance.date}</dd>
            </div>
            <div className="rounded border border-[#183052] bg-[#050B16] p-3.5">
              <dt className="font-mono text-[10px] uppercase text-[#91A4BC]">Licence</dt>
              <dd className="mt-1 text-[#F5F8FF]">{data.provenance.licence}</dd>
            </div>
            <div className="rounded border border-[#183052] bg-[#050B16] p-3.5">
              <dt className="font-mono text-[10px] uppercase text-[#91A4BC]">Mock Tag Status</dt>
              <dd className="mt-1 font-mono text-[#28D7FF]">is_mock: true (Phase 2)</dd>
            </div>
          </dl>
        </ChartCard>
      )}
    </div>
  );
}
