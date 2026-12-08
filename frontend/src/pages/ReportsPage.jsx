import { useState } from 'react';
import { Database, Download, FileBarChart2, FileJson } from 'lucide-react';
import { useAsyncData } from '../hooks/useAsyncData';
import { useToast } from '../context/ToastContext';
import { reportsService } from '../services/reportsService';
import PageHeader from '../components/common/PageHeader';
import FilterBar from '../components/common/FilterBar';
import ChartCard from '../components/common/ChartCard';
import KpiCard from '../components/common/KpiCard';
import RiskBadge from '../components/common/RiskBadge';
import EmptyState from '../components/common/EmptyState';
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
  const [reportScope, setReportScope] = useState('all'); // 'historical' | 'predictions' | 'all'
  const [moduleFilter, setModuleFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [exporting, setExporting] = useState(false);

  const { data, loading, error, refetch } = useAsyncData(
    async () => {
      const [summary, prov] = await Promise.all([
        reportsService.getSummary({
          module: moduleFilter,
          report_type: reportScope,
          from: fromDate,
          to: toDate,
        }),
        reportsService.getProvenance().catch(() => ({ results: [] })),
      ]);
      return { summary, prov };
    },
    [moduleFilter, reportScope, fromDate, toDate]
  );

  if (loading && !data) return <LoadingSkeleton rows={3} />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  const summary = data?.summary || {};
  const datasets = data?.prov?.results || [];
  const isMock = Boolean(summary.is_mock);

  const histRows = (summary.historical_observations || []).filter((item) => {
    if (moduleFilter !== 'all' && item.module !== moduleFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        item.location_name.toLowerCase().includes(q) ||
        item.module.toLowerCase().includes(q) ||
        (item.dataset_source || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const predRows = (summary.historical_vs_predicted || []).filter((item) => {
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

  const activeRows =
    reportScope === 'predictions' || (histRows.length === 0 && predRows.length > 0)
      ? predRows
      : histRows;
  const showingPredictionsTable = activeRows === predRows && predRows.length > 0;

  const triggerDownload = async (format) => {
    setExporting(true);
    try {
      const result = await reportsService.exportReport({
        format,
        reportType: showingPredictionsTable && histRows.length === 0 ? 'predictions' : reportScope,
        module: moduleFilter,
        from: fromDate,
        to: toDate,
      });

      const blob =
        result instanceof Blob
          ? result
          : new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `jalnetra-chennai-${reportScope}-report.${format}`;
      a.click();
      URL.revokeObjectURL(url);
      pushToast({
        title: `${format.toUpperCase()} export downloaded`,
        description: 'Exported with verified provenance metadata.',
        tone: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Export failed',
        description: err?.message || 'Unable to generate report export.',
        tone: 'error',
      });
    } finally {
      setExporting(false);
    }
  };

  const historicalColumns = [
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
      key: 'spatial_resolution',
      label: 'Resolution',
      render: (r) => <span className="font-mono">{r.spatial_resolution}</span>,
    },
    {
      key: 'observation_date',
      label: 'Observed Date',
      sortable: true,
      render: (r) => <span className="font-mono text-[#A8BCD6]">{r.observation_date}</span>,
    },
    {
      key: 'metric_summary',
      label: 'Observed Metric',
      render: (r) => <span className="font-mono font-medium text-[#F4F8FF]">{r.metric_summary}</span>,
    },
    {
      key: 'dataset_source',
      label: 'Source Organization',
      sortable: true,
      render: (r) => <span className="text-xs text-[#C8D6E8]">{r.dataset_source}</span>,
    },
    {
      key: 'licence',
      label: 'Licence',
      render: (r) => <span className="font-mono text-[10px] text-[#7E95B3]">{r.licence}</span>,
    },
  ];

  const predictionColumns = [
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
        <span className="font-mono font-medium text-[#F4F8FF]">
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
      render: (r) => <span className="text-[#A8BCD6]">{formatDateTime(r.created_at)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytical Reports & Provenance Export"
        subtitle="Verified Chennai historical observations separated cleanly from registered ML predictions, backed by full DatasetSource provenance."
        badge="Chennai · CSV / JSON"
        breadcrumbs={[{ label: 'JALNETRA', to: '/' }, { label: 'Operations' }, { label: 'Reports' }]}
        actions={
          <>
            <Button
              variant="secondary"
              disabled={exporting || (histRows.length === 0 && predRows.length === 0)}
              onClick={() => triggerDownload('json')}
            >
              <FileJson className="h-3.5 w-3.5" aria-hidden="true" />
              Export JSON
            </Button>
            <Button
              variant="primary"
              disabled={exporting || (histRows.length === 0 && predRows.length === 0)}
              onClick={() => triggerDownload('csv')}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export CSV
            </Button>
          </>
        }
      />

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard
          title="Historical Report Rows"
          value={histRows.length}
          subtitle={`${predRows.length} separate ML prediction rows`}
        />
        <KpiCard
          title="Verified Dataset Sources"
          value={datasets.length || summary.dataset_count || 1}
          subtitle={`${summary.study_city || 'Chennai'} Provenance Registry`}
        />
        <KpiCard
          title="Confidence & Isolation Policy"
          value="Null Default"
          subtitle="Observations strictly separate from ML predictions"
        />
      </section>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Filter by location, module, or source..."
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
        <Select
          ariaLabel="Report record type scope"
          value={reportScope}
          onChange={setReportScope}
          options={[
            { value: 'all', label: 'Historical + Predictions (Separated)' },
            { value: 'historical', label: 'Historical Observations Only' },
            { value: 'predictions', label: 'ML Prediction Ledger Only' },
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
          {
            key: 'comparison',
            label: showingPredictionsTable ? 'ML Prediction Ledger' : 'Historical Observations',
            count: activeRows.length,
          },
          { key: 'provenance', label: 'Dataset Provenance Audit', count: datasets.length || 1 },
        ]}
      />

      {activeTab === 'comparison' ? (
        activeRows.length === 0 ? (
          <EmptyState
            title="No report records match these filters"
            description="Clear date bounds or switch between Historical Observations and ML Predictions."
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setModuleFilter('all');
                  setFromDate('');
                  setToDate('');
                  setSearch('');
                }}
              >
                Reset Filters
              </Button>
            }
          />
        ) : (
          <ChartCard
            title={
              showingPredictionsTable
                ? 'Historical Baseline vs. Model Prediction Summary'
                : 'Verified Historical Environmental Observations Ledger'
            }
            subtitle={`Primary Source: ${summary.provenance?.source || 'PostGIS Registry'}`}
            badge={isMock ? 'is_mock: true' : 'Verified PostGIS'}
          >
            <DataTable
              columns={showingPredictionsTable ? predictionColumns : historicalColumns}
              rows={activeRows}
              rowKey="id"
              pageSize={10}
            />
          </ChartCard>
        )
      ) : (
        <ChartCard
          title="Dataset & Model Provenance Ledger"
          subtitle="Complete DatasetSource audit tracking source organization, snapshot date, resolution, licence, and row counts"
          badge={`${datasets.length || 1} source(s)`}
        >
          {datasets.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 text-xs md:grid-cols-2">
              {datasets.map((ds) => (
                <article key={ds.id} className="space-y-2 rounded border border-white/10 bg-[#050C1A] p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Database className="h-4 w-4 shrink-0 text-[#28D7FF]" />
                      <h3 className="font-medium text-[#F4F8FF]">{ds.name}</h3>
                    </div>
                    <span className="shrink-0 rounded border border-white/10 bg-[#0B172C] px-2 py-0.5 font-mono text-[10px] text-[#28D7FF]">
                      res: {ds.spatial_resolution}
                    </span>
                  </div>
                  <p className="text-[#C8D6E8]">{ds.source_organization}</p>
                  <div className="flex flex-wrap gap-3 font-mono text-[11px] text-[#7E95B3]">
                    <span>Date: {ds.dataset_date}</span>
                    <span>Module: {ds.module}</span>
                    <span>Licence: {ds.licence}</span>
                  </div>
                  {ds.record_counts && (
                    <div className="flex flex-wrap gap-2 border-t border-white/10 pt-2 font-mono text-[10px] text-emerald-300">
                      <span>Locations: {ds.record_counts.locations}</span>
                      <span>GW: {ds.record_counts.groundwater}</span>
                      <span>Env: {ds.record_counts.environmental}</span>
                      <span>WQ: {ds.record_counts.water_quality}</span>
                    </div>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <dl className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
              <div className="rounded border border-white/10 bg-[#050C1A] p-3.5">
                <dt className="font-mono text-[10px] uppercase text-[#7E95B3]">Source</dt>
                <dd className="mt-1 font-medium text-[#F4F8FF]">{summary.provenance?.source}</dd>
              </div>
              <div className="rounded border border-white/10 bg-[#050C1A] p-3.5">
                <dt className="font-mono text-[10px] uppercase text-[#7E95B3]">Date</dt>
                <dd className="mt-1 font-mono text-[#F4F8FF]">{summary.provenance?.date}</dd>
              </div>
              <div className="rounded border border-white/10 bg-[#050C1A] p-3.5">
                <dt className="font-mono text-[10px] uppercase text-[#7E95B3]">Licence</dt>
                <dd className="mt-1 text-[#F4F8FF]">{summary.provenance?.licence}</dd>
              </div>
              <div className="rounded border border-white/10 bg-[#050C1A] p-3.5">
                <dt className="font-mono text-[10px] uppercase text-[#7E95B3]">Mock Tag Status</dt>
                <dd className="mt-1 font-mono text-[#28D7FF]">
                  {isMock ? 'is_mock: true (Offline / Mock Mode)' : 'Verified Database'}
                </dd>
              </div>
            </dl>
          )}
        </ChartCard>
      )}
    </div>
  );
}
